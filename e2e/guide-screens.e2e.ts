import { test, expect, type Locator, type Page } from '@playwright/test';
import { expectNoNetwork } from './support/app.ts';
import { readFileSync } from 'node:fs';
import { boxWithin, type Box } from '../scripts/illustration-layout.ts';
import { captureScreen, cropRect } from './support/illustrations.ts';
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
    'student-page': {
      hash: '#/students/student-a',
      width: 1280,
      anchors: ['record', 'report', 'skills', 'episodes', 'edit'],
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
    'student-download': {
      hash: '#/students/student-a',
      width: 1280,
      anchors: ['download', 'saved-as'],
    },
    'delete-student-dialog': {
      hash: '#/students/student-a',
      width: 1280,
      anchors: ['download', 'delete'],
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
    const screen: GuideScreen = GUIDE_SCREENS.skills;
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
