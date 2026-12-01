import type { Browser, BrowserContext, Locator, Page } from '@playwright/test';
import type { Student } from '../../src/lib/domain/model.ts';
import { openApp, type ScreenWidth } from './app.ts';
import type { GuardRecord } from './network-guard.ts';
import { STUDENT_A } from './student-a.ts';

export interface GuideScreen {
  /** Route hash, e.g. '#/students/student-a/record'. */
  hash: string;
  width: ScreenWidth;
  /** Viewport height; defaults to openApp's 900. */
  height?: number;
  /** Students seeded before the app script runs; [] for an empty app. */
  students: Student[];
  /** Steps after the route loads, e.g. opening a dialog. Must leave the screen as pictured. */
  setup?: (page: Page) => Promise<void>;
  /** Element the screenshot is cropped to; whole page when absent. */
  crop?: (page: Page) => Locator;
}

/** Every screen a guide can mark or picture. Keys are the names used in data-screen and screenshot filenames. */
export const GUIDE_SCREENS = {
  'students-empty': { hash: '#/', width: 1280, students: [] },
  'add-student-dialog': {
    hash: '#/',
    width: 1280,
    students: [],
    setup: async (page) => {
      await page.getByRole('button', { name: 'Add your first student' }).click();
    },
    crop: (page) => page.getByRole('dialog', { name: 'Add a student' }),
  },
  students: { hash: '#/', width: 1280, students: [STUDENT_A] },
  student: { hash: '#/students/student-a', width: 1280, students: [STUDENT_A] },
  record: { hash: '#/students/student-a/record', width: 390, height: 664, students: [STUDENT_A] },
  report: { hash: '#/students/student-a/report', width: 1280, students: [STUDENT_A] },
  skills: { hash: '#/students/student-a/skills', width: 1280, students: [STUDENT_A] },
  'record-computer': {
    hash: '#/students/student-a/record',
    width: 1280,
    students: [STUDENT_A],
    setup: async (page) => {
      await page
        .getByRole('group', { name: 'What was happening?' })
        .getByRole('radio')
        .first()
        .check();
      await page.getByRole('button', { name: 'Change time' }).waitFor({ state: 'visible' });
    },
  },
  'record-saved': {
    hash: '#/students/student-a/record',
    width: 1280,
    students: [STUDENT_A],
    setup: async (page) => {
      await page
        .getByRole('group', { name: 'What was happening?' })
        .getByRole('radio')
        .first()
        .check();
      await page
        .getByRole('group', { name: 'What happened just before?' })
        .getByRole('radio')
        .first()
        .check();
      await page.getByRole('checkbox', { name: 'Hit' }).check();
      await page.getByRole('button', { name: 'Save episode' }).click();
      await page.getByRole('link', { name: 'Done recording' }).waitFor({ state: 'visible' });
    },
  },
  'student-downloaded': {
    hash: '#/students/student-a',
    width: 1280,
    students: [STUDENT_A],
    setup: async (page) => {
      await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'Download log for Excel (.csv)' }).click(),
      ]);
      await page.getByRole('status').filter({ hasText: 'Saved as' }).waitFor({ state: 'visible' });
    },
  },
} satisfies Record<string, GuideScreen>;

export type GuideScreenName = keyof typeof GUIDE_SCREENS;

/** Opens a screen in a fresh context (seeding and the network guard are per context). The caller closes the context. */
export async function openGuideScreen(
  browser: Browser,
  screen: GuideScreen,
): Promise<{ context: BrowserContext; page: Page; record: GuardRecord }> {
  const context = await browser.newContext();
  const page = await context.newPage();
  const record = await openApp(page, context, {
    width: screen.width,
    height: screen.height,
    hash: screen.hash,
    students: screen.students,
  });
  await screen.setup?.(page);
  return { context, page, record };
}
