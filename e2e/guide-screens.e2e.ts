import {
  test,
  expect,
  type Browser,
  type Locator,
  type Page,
  type TestInfo,
} from '@playwright/test';
import { expectNoNetwork } from './support/app.ts';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { boxWithin, type Box, type CapturedScreens } from '../scripts/illustration-layout.ts';
import { captureScreen, cropRect, layOutIllustrations } from './support/illustrations.ts';
import { GUIDE_SCREENS, openGuideScreen, type GuideScreen } from './support/screens.ts';

async function pageBox(page: Page, locator: Locator): Promise<Box> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('element has no box');
  const scroll = await page.evaluate(() => ({ x: window.scrollX, y: window.scrollY }));
  return { left: box.x + scroll.x, top: box.y + scroll.y, width: box.width, height: box.height };
}

test.describe('guide screen list', () => {
  test('every screen in the screen list opens offline', async ({ browser }) => {
    for (const [name, screen] of Object.entries<GuideScreen>(GUIDE_SCREENS)) {
      const { context, page, record } = await openGuideScreen(browser, screen);
      try {
        expect(
          !screen.anchors || screen.crop !== undefined,
          `${name} declares anchors but no crop`,
        ).toBe(true);
        if (screen.crop) await expect(screen.crop(page).first(), `${name} crop`).toBeVisible();
        const rect = await cropRect(page, screen);
        for (const [anchorName, anchor] of Object.entries(screen.anchors ?? {})) {
          const locator = anchor(page);
          await expect(locator, `${name} anchor ${anchorName} matches one element`).toHaveCount(1);
          await expect(locator, `${name} anchor ${anchorName} is visible`).toBeVisible();
          const box = await pageBox(page, locator);
          expect(
            rect !== null && boxWithin(rect, box, 1),
            `${name} anchor ${anchorName} lies within the crop`,
          ).toBe(true);
        }
        expectNoNetwork(record);
      } finally {
        await context.close();
      }
    }
  });
});

test.describe('Quick Start screens', () => {
  const states: Record<string, (page: Page) => Locator> = {
    skills: (page) => page.getByRole('heading', { name: 'Skills for Student A' }),
    'record-computer': (page) => page.getByRole('button', { name: 'Change time' }),
    'record-saved': (page) => page.getByRole('link', { name: 'Done recording' }),
    'student-downloaded': (page) => page.getByRole('status').filter({ hasText: 'Saved as' }),
  };

  for (const [name, marker] of Object.entries(states)) {
    test(`${name} opens offline in the state the guide describes`, async ({ browser }) => {
      expect(Object.hasOwn(GUIDE_SCREENS, name), `${name} is in GUIDE_SCREENS`).toBe(true);
      const { context, page, record } = await openGuideScreen(
        browser,
        GUIDE_SCREENS[name as keyof typeof GUIDE_SCREENS],
      );
      try {
        await expect(marker(page)).toBeVisible();
        expectNoNetwork(record);
      } finally {
        await context.close();
      }
    });
  }
});

test.describe('Illustrated Instructions screens', () => {
  const pictured: Record<
    string,
    { hash: string; width: number; height?: number; anchors: string[] }
  > = {
    'add-student-dialog': { hash: '#/', width: 1280, anchors: ['label-field', 'add-button'] },
    'students-list': {
      hash: '#/',
      width: 1280,
      anchors: ['add-student', 'restore', 'student-link', 'row-buttons', 'more-menu'],
    },
    student: {
      hash: '#/students/student-a',
      width: 1280,
      anchors: ['episodes', 'edit'],
    },
    'student-actions': {
      hash: '#/students/student-a',
      width: 1280,
      anchors: ['record', 'staff-sheet', 'delete'],
    },
    'record-just-before': {
      hash: '#/students/student-a/record',
      width: 390,
      height: 664,
      anchors: ['setting-step', 'just-before'],
    },
    'record-outcome': {
      hash: '#/students/student-a/record',
      width: 390,
      height: 664,
      anchors: ['outcome', 'change-time', 'save'],
    },
    'record-skill-dialog': {
      hash: '#/students/student-a/record',
      width: 390,
      height: 664,
      anchors: ['skills'],
    },
    'record-saved-phone': {
      hash: '#/students/student-a/record',
      width: 390,
      height: 664,
      anchors: ['saved', 'done'],
    },
    skills: {
      hash: '#/students/student-a/skills',
      width: 1280,
      anchors: ['skill-1', 'skill-3', 'save'],
    },
    'staff-sheet': {
      hash: '#/students/student-a/staff-sheet',
      width: 1280,
      anchors: ['description', 'setting', 'print'],
    },
    'student-downloaded': {
      hash: '#/students/student-a',
      width: 1280,
      anchors: ['download', 'saved-as'],
    },
    'delete-student-dialog': {
      hash: '#/students/student-a',
      width: 1280,
      anchors: ['download', 'delete'],
    },
    'report-open': {
      hash: '#/students/student-a/report',
      width: 1280,
      anchors: ['title', 'names', 'dates'],
    },
    'report-paper': {
      hash: '#/students/student-a/report',
      width: 390,
      anchors: ['save-copy', 'comments', 'entries', 'comments-field', 'help'],
    },
  };

  for (const [name, expected] of Object.entries(pictured)) {
    test(`${name} is a cropped screen with the anchors the guide points at`, () => {
      expect(Object.hasOwn(GUIDE_SCREENS, name), `${name} is in GUIDE_SCREENS`).toBe(true);
      const screen: GuideScreen = GUIDE_SCREENS[name as keyof typeof GUIDE_SCREENS];
      expect(screen.hash).toBe(expected.hash);
      expect(screen.width).toBe(expected.width);
      expect(screen.height).toBe(expected.height);
      expect(screen.crop).toBeDefined();
      expect(Object.keys(screen.anchors ?? {}).sort()).toEqual([...expected.anchors].sort());
    });
  }
});

test.describe('screen capture', () => {
  test('pads the union of the crop elements by 8 px of context', async ({ browser }) => {
    const screen: GuideScreen = GUIDE_SCREENS['add-student-dialog'];
    const { context, page } = await openGuideScreen(browser, screen);
    try {
      const dialog = await pageBox(page, screen.crop!(page));
      const rect = await cropRect(page, screen);
      expect(rect).toEqual({
        left: dialog.left - 8,
        top: dialog.top - 8,
        width: dialog.width + 16,
        height: dialog.height + 16,
      });
    } finally {
      await context.close();
    }
  });

  test('crops to the union of every element the crop locator matches, padded and kept on the page', async ({
    browser,
  }) => {
    const screen: GuideScreen = GUIDE_SCREENS['students-list'];
    const { context, page } = await openGuideScreen(browser, screen);
    try {
      const locator = screen.crop!(page);
      expect(await locator.count()).toBeGreaterThan(1);
      const boxes = await Promise.all((await locator.all()).map((l) => pageBox(page, l)));
      const size = await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
      }));
      const left = Math.max(0, Math.min(...boxes.map((b) => b.left)) - 8);
      const top = Math.max(0, Math.min(...boxes.map((b) => b.top)) - 8);
      const right = Math.min(size.width, Math.max(...boxes.map((b) => b.left + b.width)) + 8);
      const bottom = Math.min(size.height, Math.max(...boxes.map((b) => b.top + b.height)) + 8);
      expect(await cropRect(page, screen)).toEqual({
        left,
        top,
        width: right - left,
        height: bottom - top,
      });
    } finally {
      await context.close();
    }
  });

  test('saves a PNG at twice the crop size and records anchors as fractions of the crop', async ({
    browser,
  }, testInfo) => {
    const screen: GuideScreen = GUIDE_SCREENS.skills;
    const { context, page } = await openGuideScreen(browser, screen);
    try {
      const path = testInfo.outputPath('skills.png');
      const captured = await captureScreen(page, screen, path);
      const png = readFileSync(path);
      expect(png.readUInt32BE(16)).toBe(Math.round(captured.width * 2));
      expect(png.readUInt32BE(20)).toBe(Math.round(captured.height * 2));
      expect(Object.keys(captured.anchors).sort()).toEqual(['save', 'skill-1', 'skill-3']);
      for (const f of Object.values(captured.anchors)) {
        for (const v of [f.left, f.top, f.right, f.bottom]) {
          expect(v).toBeGreaterThanOrEqual(0);
          expect(v).toBeLessThanOrEqual(1);
        }
        expect(f.right).toBeGreaterThan(f.left);
        expect(f.bottom).toBeGreaterThan(f.top);
      }
    } finally {
      await context.close();
    }
  });

  test('records an empty anchor set for a screen without anchors', async ({
    browser,
  }, testInfo) => {
    const screen: GuideScreen = GUIDE_SCREENS.students;
    const { context, page } = await openGuideScreen(browser, screen);
    try {
      const captured = await captureScreen(page, screen, testInfo.outputPath('students.png'));
      expect(captured.anchors).toEqual({});
      expect(captured.width).toBeGreaterThan(0);
    } finally {
      await context.close();
    }
  });
});

test.describe('illustration layout', () => {
  const TITLE = 'Skills';
  const GUIDE_CSS = resolve(import.meta.dirname, '../guides/guide.css');

  interface FixtureOptions {
    figureAttrs?: string;
    screen?: string;
    imgSrc?: string;
    callouts?: { anchor: string; side: string }[];
    helpBoxes?: number;
    captured?: 'skills' | 'none';
  }

  /** Writes a one-page guide next to a real capture of the skills screen, opens it and runs the layout. */
  async function layOutFixture(browser: Browser, testInfo: TestInfo, options: FixtureOptions = {}) {
    const dir = testInfo.outputPath('guide');
    mkdirSync(join(dir, 'screenshots'), { recursive: true });
    copyFileSync(GUIDE_CSS, join(dir, 'guide.css'));
    const screen: GuideScreen = GUIDE_SCREENS.skills;
    const shot = await openGuideScreen(browser, screen);
    let captured: CapturedScreens = {};
    try {
      const record = await captureScreen(shot.page, screen, join(dir, 'screenshots/skills.png'));
      if (options.captured !== 'none') captured = { skills: record };
    } finally {
      await shot.context.close();
    }
    const callouts = options.callouts ?? [
      { anchor: 'skill-1', side: 'right' },
      { anchor: 'save', side: 'right' },
    ];
    const help = Array.from(
      { length: options.helpBoxes ?? 1 },
      () => '<aside class="illus-help"><h3>Help</h3><p>Some help text for the family.</p></aside>',
    ).join('');
    writeFileSync(
      join(dir, 'index.html'),
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><link rel="stylesheet" href="guide.css"></head><body>
<h1 class="visually-hidden">Fixture</h1>
<section class="illus-page" data-screen="skills">
<p class="illus-kicker">Safe Hands Log</p><h2 class="illus-title">${TITLE}</h2><p class="illus-intro">An intro.</p>
<figure class="illus ${options.figureAttrs ?? ''}" data-screen="${options.screen ?? 'skills'}">
<img src="${options.imgSrc ?? 'screenshots/skills.png'}" alt="" />
${callouts
  .map(
    (c) =>
      `<div class="callout" data-anchor="${c.anchor}" data-side="${c.side}"><h3 class="callout-title">Title</h3><p>Words that explain the element.</p></div>`,
  )
  .join('\n')}
</figure>${help}
<p class="illus-footnote">Footnote.</p></section></body></html>`,
    );
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto(pathToFileURL(join(dir, 'index.html')).href, { waitUntil: 'load' });
    const problems = await layOutIllustrations(page, captured);
    return { context, page, problems, captured };
  }

  test('lays out a valid figure with an arrow ending inside each element it explains', async ({
    browser,
  }, testInfo) => {
    const { context, page, problems, captured } = await layOutFixture(browser, testInfo);
    try {
      expect(problems).toEqual([]);
      const measured = await page.evaluate(() => {
        const rect = (el: Element) => {
          const r = el.getBoundingClientRect();
          return { left: r.left, top: r.top, width: r.width, height: r.height };
        };
        const svgs = [...document.querySelectorAll('figure.illus svg.illus-connectors')];
        const svg = svgs[0];
        const origin = svg ? rect(svg) : { left: 0, top: 0, width: 0, height: 0 };
        return {
          svgCount: svgs.length,
          ariaHidden: svg?.getAttribute('aria-hidden'),
          image: rect(document.querySelector('figure.illus img')!),
          figure: rect(document.querySelector('figure.illus')!),
          callouts: [...document.querySelectorAll('.callout')].map(rect),
          tips: [...(svg?.querySelectorAll('line') ?? [])].map((line) => ({
            x: origin.left + Number(line.getAttribute('x1')),
            y: origin.top + Number(line.getAttribute('y1')),
          })),
        };
      });
      expect(measured.svgCount).toBe(1);
      expect(measured.ariaHidden).toBe('true');
      expect(measured.tips).toHaveLength(2);
      measured.callouts.forEach((callout, i) => {
        expect(boxWithin(measured.figure, callout, 1), `callout ${i} is in its figure`).toBe(true);
        expect(callout.left, `callout ${i} clears the image`).toBeGreaterThanOrEqual(
          measured.image.left + measured.image.width - 1,
        );
      });
      ['skill-1', 'save'].forEach((name, i) => {
        const f = captured.skills.anchors[name];
        const { image, tips } = measured;
        const anchor = {
          left: image.left + f.left * image.width,
          top: image.top + f.top * image.height,
          width: (f.right - f.left) * image.width,
          height: (f.bottom - f.top) * image.height,
        };
        const tip = { left: tips[i].x, top: tips[i].y, width: 0, height: 0 };
        expect(boxWithin(anchor, tip, 2), `arrow ${name} ends on its element`).toBe(true);
      });
    } finally {
      await context.close();
    }
  });

  test('can be run again without duplicating the arrows', async ({ browser }, testInfo) => {
    const { context, page, problems, captured } = await layOutFixture(browser, testInfo);
    try {
      expect(problems).toEqual([]);
      expect(await layOutIllustrations(page, captured)).toEqual([]);
      expect(await page.locator('svg.illus-connectors').count()).toBe(1);
      expect(await page.locator('svg.illus-connectors line').count()).toBe(2);
    } finally {
      await context.close();
    }
  });

  const failures: [string, FixtureOptions, string[]][] = [
    [
      'a callout that names an anchor the screen does not declare',
      { callouts: [{ anchor: 'no-such-anchor', side: 'right' }] },
      [TITLE, 'skills', 'no-such-anchor'],
    ],
    ['a figure whose screen has no capture', { captured: 'none' }, [TITLE, 'skills', 'capture']],
    [
      'an image that is not the figure screen capture',
      { imgSrc: 'screenshots/other.png' },
      [TITLE, 'skills', 'screenshots/skills.png'],
    ],
    [
      'a callout side outside right, above and below',
      { callouts: [{ anchor: 'save', side: 'left' }] },
      [TITLE, 'save', 'data-side'],
    ],
    [
      'a right callout inside a wide figure',
      { figureAttrs: 'illus--wide', callouts: [{ anchor: 'save', side: 'right' }] },
      [TITLE, 'save', 'wide'],
    ],
  ];
  for (const [what, options, expected] of failures) {
    test(`reports ${what}, naming the page, figure and anchor`, async ({ browser }, testInfo) => {
      const { context, problems } = await layOutFixture(browser, testInfo, options);
      try {
        expect(problems).toHaveLength(1);
        for (const text of expected) expect(problems[0]).toContain(text);
      } finally {
        await context.close();
      }
    });
  }

  test('reports a page whose content does not fit inside it', async ({ browser }, testInfo) => {
    const { context, problems } = await layOutFixture(browser, testInfo, { helpBoxes: 12 });
    try {
      expect(problems.length).toBeGreaterThan(0);
      for (const problem of problems) expect(problem).toContain(TITLE);
    } finally {
      await context.close();
    }
  });
});

test.describe('Teacher Guide screens', () => {
  test('report-comments opens offline with the teacher comments box showing', async ({
    browser,
  }) => {
    expect(
      Object.hasOwn(GUIDE_SCREENS, 'report-comments'),
      'report-comments is in GUIDE_SCREENS',
    ).toBe(true);
    const { context, page, record } = await openGuideScreen(
      browser,
      GUIDE_SCREENS['report-comments' as keyof typeof GUIDE_SCREENS],
    );
    try {
      await expect(page.getByRole('textbox', { name: 'Teacher comments' })).toBeVisible();
      await expect(page.getByRole('checkbox', { name: 'Include teacher comments' })).toBeChecked();
      expectNoNetwork(record);
    } finally {
      await context.close();
    }
  });
});
