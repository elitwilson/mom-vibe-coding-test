import { mkdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test, expect, type Browser, type Page } from '@playwright/test';
import type { Episode, Student } from '../src/lib/domain/model.ts';
import { printableReportFilename } from '../src/lib/domain/printable-report.ts';
import { STORAGE_KEY } from '../src/lib/domain/storage.ts';
import { SCREEN_WIDTHS, checkScreen, expectNoNetwork, openApp } from './support/app.ts';
import { guardNetwork } from './support/network-guard.ts';
import { printToPdf } from './support/print.ts';
import { printableCopyProblems } from './support/printable-copy-check.ts';
import { expectReportPaperProofs, paperText } from './support/report-paper.ts';

const OUTPUT_DIR = resolve(import.meta.dirname, '../e2e-output');
const SAMPLE = '#/sample-report';
const REAL_REPORT = '#/students/s1/report';
const DOWNLOADS_HELP = (name: string) =>
  `Look in Downloads for ${name}. Open it in your browser and press Ctrl+P on Windows or Command+P on a Mac.`;
const HINT = 'To print, press Ctrl+P on Windows or Command+P on a Mac.';
const COMMENT = 'Line one\n<script>alert(1)</script>';
const DESCRIPTION = 'Distinctive-episode-description-qz81';

function episode(id: string, localDateTime: string, hit: boolean, skill = ''): Episode {
  return { id, setting: 'recess', justBefore: 'D', hit, skill, localDateTime };
}
const episodes = [
  episode('ep-save-7f3a-1', '2026-11-16T09:05', true),
  episode('ep-save-7f3a-2', '2026-11-17T09:30', false, 'Use words'),
  episode('ep-save-7f3a-3', '2026-11-18T13:45', true, 'Use words'),
];
const sam: Student = {
  id: 's1',
  label: 'Sam',
  skills: ['Use words'],
  episodeDescription: DESCRIPTION,
  episodes,
};

const saveButton = (page: Page) => page.getByRole('button', { name: 'Save printable copy' });
const commentsBox = (page: Page) =>
  page.getByRole('checkbox', { name: 'Include teacher comments' });
const entriesBox = (page: Page) =>
  page.getByRole('checkbox', { name: 'Include individual entries in print' });
const helpLine = (page: Page) => page.getByRole('status').nth(1);

async function typeNames(page: Page) {
  await page.getByLabel('First name (optional)').fill('Pat');
  await page.getByLabel('Last name (optional)').fill('Lee');
}

async function chooseOptions(page: Page, options: { comments: boolean; entries: boolean }) {
  if (options.comments) {
    await commentsBox(page).check();
    await page.getByRole('textbox', { name: 'Teacher comments' }).fill(COMMENT);
  }
  if (options.entries) await entriesBox(page).check();
}

/** Clicks Save printable copy and keeps the downloaded file in e2e-output under its own name. */
async function saveCopy(page: Page) {
  const downloading = page.waitForEvent('download');
  await saveButton(page).click();
  const download = await downloading;
  const filename = download.suggestedFilename();
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const path = resolve(OUTPUT_DIR, filename);
  await download.saveAs(path);
  return { filename, path, text: readFileSync(path, 'utf8') };
}

/** Opens a saved file in its own context: the network guard can only be registered once per context. */
async function openCopy(browser: Browser, path: string, width: 390 | 1280) {
  const context = await browser.newContext();
  const url = pathToFileURL(path).href;
  const record = await guardNetwork(context, url);
  const page = await context.newPage();
  await page.setViewportSize({ width, height: 900 });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle');
  return { page, record, context };
}

test.describe('save printable copy', () => {
  test('the sample downloads a file named for the sample and the help line says where to look', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, { width: 1280, hash: SAMPLE });
    const { filename } = await saveCopy(page);
    const expected = printableReportFilename('Pretend student');
    expect(filename).toBe(expected);
    await expect(helpLine(page)).toHaveText(DOWNLOADS_HELP(expected));
    expectNoNetwork(record);
  });

  test('typed names stay out of the filename but appear in the file', async ({ page, context }) => {
    const record = await openApp(page, context, {
      width: 1280,
      hash: REAL_REPORT,
      students: [sam],
    });
    await typeNames(page);
    const { filename, text } = await saveCopy(page);
    expect(filename).toBe(printableReportFilename('Sam'));
    expect(filename).not.toContain('Pat');
    expect(filename).not.toContain('Lee');
    expect(text).toContain('Pat Lee');
    expectNoNetwork(record);
  });

  test('Save printable copy is disabled when From is after Through', async ({ page, context }) => {
    const record = await openApp(page, context, { width: 1280, hash: SAMPLE });
    await page.getByLabel('From').fill('2026-12-31');
    await page.getByLabel('Through').fill('2026-01-01');
    await expect(saveButton(page)).toBeDisabled();
    expectNoNetwork(record);
  });

  test('the saved file is inert, self-contained and holds only what the printed report shows', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, {
      width: 1280,
      hash: REAL_REPORT,
      students: [sam],
    });
    await typeNames(page);
    const forbidden = [
      'What to try next week',
      'Only you see this',
      'Setting and what happened just before',
      STORAGE_KEY,
      'schemaVersion',
      DESCRIPTION,
      ...episodes.map((e) => e.id),
      ...episodes.map((e) => e.localDateTime),
    ];

    await chooseOptions(page, { comments: true, entries: true });
    const withOptions = await saveCopy(page);
    expect(printableCopyProblems(withOptions.text, forbidden)).toEqual([]);
    expect(withOptions.text).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');

    await commentsBox(page).uncheck();
    await entriesBox(page).uncheck();
    const withoutOptions = await saveCopy(page);
    expect(printableCopyProblems(withoutOptions.text, forbidden)).toEqual([]);
    expect(withoutOptions.text).not.toContain('Teacher comments');
    expect(withoutOptions.text).not.toContain('Episode details');
    expectNoNetwork(record);
  });

  for (const width of SCREEN_WIDTHS) {
    test(`the saved file opens over file:// and reads well at ${width}px`, async ({
      page,
      context,
      browser,
    }) => {
      const record = await openApp(page, context, {
        width: 1280,
        hash: REAL_REPORT,
        students: [sam],
      });
      await typeNames(page);
      await chooseOptions(page, { comments: true, entries: true });
      const { path } = await saveCopy(page);
      expectNoNetwork(record);

      const copy = await openCopy(browser, path, width);
      const p = copy.page;
      await expect(p).toHaveTitle('Safe Hands Log · Printable report');
      await expect(p.getByText(HINT)).toBeVisible();
      await expect(
        p.getByRole('heading', { level: 1, name: 'Safe Hands Log · Student report' }),
      ).toBeVisible();
      await expect(p.getByRole('heading', { name: 'Teacher comments' })).toBeVisible();
      await expect(p.getByText('Line one')).toBeVisible();
      await expect(p.getByText('<script>alert(1)</script>')).toBeVisible();
      await expect(p.getByRole('heading', { name: 'Episode details · Pat Lee' })).toBeVisible();
      expect(await p.locator('script').count()).toBe(0);
      const layout = await p.locator('[data-printable-copy]').evaluate((main) => {
        const box = main.getBoundingClientRect();
        return {
          left: box.left,
          right: window.innerWidth - box.right,
          padding: parseFloat(getComputedStyle(main).paddingLeft),
        };
      });
      expect(layout.padding, 'copy is padded').toBeGreaterThanOrEqual(16);
      expect(Math.abs(layout.left - layout.right), 'copy is centred').toBeLessThanOrEqual(1);
      if (width === 1280) expect(layout.left, 'wide copy has side margins').toBeGreaterThan(0);
      await checkScreen(p, 'printable-copy', width);
      expectNoNetwork(copy.record);
      await copy.context.close();
    });
  }

  test('the saved copy prints the same text and page count as Print report for a real student', async ({
    page,
    context,
    browser,
  }) => {
    const record = await openApp(page, context, {
      width: 1280,
      hash: REAL_REPORT,
      students: [sam],
    });
    await typeNames(page);
    await chooseOptions(page, { comments: true, entries: true });
    const appPdf = await printToPdf(page);
    const { path } = await saveCopy(page);
    expectNoNetwork(record);

    const copy = await openCopy(browser, path, 1280);
    await expect(copy.page.locator('[data-save-hint]')).toBeVisible();
    await copy.page.emulateMedia({ media: 'print' });
    await expect(copy.page.locator('[data-save-hint]')).toBeHidden();
    const copyPdf = await printToPdf(copy.page, resolve(OUTPUT_DIR, 'printable-copy.pdf'));
    await expectReportPaperProofs(copyPdf, copy.page, { appendix: true, name: 'Pat Lee' });
    expect(paperText(copyPdf)).not.toContain('To print, press');
    expect(paperText(copyPdf)).toBe(paperText(appPdf));
    expect(copyPdf.pageCount).toBe(appPdf.pageCount);
    expectNoNetwork(copy.record);
    await copy.context.close();
  });

  test('the saved sample prints the same text and page count as Print report with both options off', async ({
    page,
    context,
    browser,
  }) => {
    const record = await openApp(page, context, { width: 1280, hash: SAMPLE });
    const appPdf = await printToPdf(page);
    const { path } = await saveCopy(page);
    expectNoNetwork(record);
    expectNoNetwork(record);

    const copy = await openCopy(browser, path, 1280);
    const copyPdf = await printToPdf(copy.page);
    await expectReportPaperProofs(copyPdf, copy.page, {
      appendix: false,
      name: 'Pretend student',
    });
    expect(paperText(copyPdf)).toBe(paperText(appPdf));
    expect(copyPdf.pageCount).toBe(appPdf.pageCount);
    expectNoNetwork(copy.record);
    await copy.context.close();
  });

  // Last, so the file left in e2e-output for a person to open is the fullest one.
  test('saves a printable copy of the sample with comments and the appendix included', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, { width: 1280, hash: SAMPLE });
    await chooseOptions(page, { comments: true, entries: true });
    const { text } = await saveCopy(page);
    expect(text).toContain('Episode details · Pretend student');
    expect(text).toContain('Teacher comments');
    expectNoNetwork(record);
  });
});
