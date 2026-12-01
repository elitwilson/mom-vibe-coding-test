import { test, expect } from '@playwright/test';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  GUIDES,
  RELEASE_DIR,
  RELEASE_FOLDER_NAME,
  footerProblems,
  pdfProblems,
} from '../../scripts/release-check.ts';
import { ANCHORS_FILE, type CapturedScreens } from '../../scripts/illustration-layout.ts';
import { expectNoNetwork } from '../support/app.ts';
import { captureScreen, layOutIllustrations } from '../support/illustrations.ts';
import { printToPdf } from '../support/print.ts';
import { GUIDE_SCREENS, openGuideScreen, type GuideScreen } from '../support/screens.ts';

const ROOT = resolve(import.meta.dirname, '../..');
const SCREENSHOT_DIR = join(ROOT, 'guides/screenshots');
const RELEASE_FOLDER = join(ROOT, RELEASE_DIR, RELEASE_FOLDER_NAME);

test.describe.configure({ mode: 'serial' });

test('captures every screen in the screen list', async ({ browser }) => {
  mkdirSync(SCREENSHOT_DIR, { recursive: true });
  const captured: CapturedScreens = {};
  for (const [name, screen] of Object.entries<GuideScreen>(GUIDE_SCREENS)) {
    const { context, page, record } = await openGuideScreen(browser, screen);
    try {
      captured[name] = await captureScreen(page, screen, join(SCREENSHOT_DIR, `${name}.png`));
      expectNoNetwork(record);
    } finally {
      await context.close();
    }
  }
  writeFileSync(join(ROOT, ANCHORS_FILE), JSON.stringify(captured, null, 2));
});

test('prints every guide to a letter PDF', async ({ browser }) => {
  mkdirSync(RELEASE_FOLDER, { recursive: true });
  for (const guide of GUIDES) {
    const context = await browser.newContext();
    try {
      const page = await context.newPage();
      const outside: string[] = [];
      page.on('request', (request) => {
        const url = request.url();
        if (!url.startsWith('file:') && !url.startsWith('data:')) outside.push(url);
      });
      await page.goto(pathToFileURL(join(ROOT, guide.source)).href, { waitUntil: 'load' });

      const broken = await page.$$eval('img', (images) =>
        images.filter((img) => img.naturalWidth === 0).map((img) => img.getAttribute('src') ?? ''),
      );
      expect(
        broken.map((src) => `${guide.source} shows an image that did not load: ${src}`),
      ).toEqual([]);
      expect(outside, `${guide.source} requests outside the file: ${outside.join(', ')}`).toEqual(
        [],
      );

      const illustrated = (await page.locator('figure.illus').count()) > 0;
      if (illustrated) {
        const anchors = JSON.parse(
          readFileSync(join(ROOT, ANCHORS_FILE), 'utf8'),
        ) as CapturedScreens;
        const layoutProblems = await layOutIllustrations(page, anchors);
        expect(layoutProblems, `${guide.source}: ${layoutProblems.join('\n')}`).toEqual([]);
      }

      const printed = await printToPdf(page, join(RELEASE_FOLDER, guide.pdf), {
        printBackground: true,
      });
      const sections = await page.locator('.illus-page').count();
      if (sections > 0) {
        expect(printed.pageCount, `${guide.source} has ${sections} illustrated pages`).toBe(
          sections,
        );
      }
      const problems = pdfProblems(guide.pdf, printed, { exactPageCount: guide.exactPageCount });
      expect(problems, problems.join('\n')).toEqual([]);
      if (guide.footer !== undefined) {
        const footerIssues = footerProblems(guide.pdf, printed.pageText, guide.footer);
        expect(footerIssues, footerIssues.join('\n')).toEqual([]);
      }
    } finally {
      await context.close();
    }
  }
});
