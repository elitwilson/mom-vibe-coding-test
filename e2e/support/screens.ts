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
  /** Locator for the crop region. It may match several elements; the crop is their union. Whole page when absent. */
  crop?: (page: Page) => Locator;
  /** CSS px of context around the crop union, clamped to the page. Default 8. */
  cropPadding?: number;
  /** Named elements a guide can point a callout at. Each must match exactly one visible element inside the crop. Requires `crop`. */
  anchors?: Record<string, (page: Page) => Locator>;
}

// Phone-width record screens share one walk through the three questions.
async function chooseSetting(page: Page): Promise<void> {
  await page.getByRole('radio', { name: 'Recess' }).click();
  await page.getByRole('group', { name: 'What happened just before?' }).waitFor();
}

async function chooseJustBefore(page: Page): Promise<void> {
  await chooseSetting(page);
  await page.getByRole('radio', { name: 'Waiting for a turn' }).click();
  await page.getByRole('group', { name: 'What did the student do?' }).waitFor();
}

const RECORD_PHONE: GuideScreen = {
  hash: '#/students/student-a/record',
  width: 390,
  height: 664,
  students: [STUDENT_A],
};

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
    anchors: {
      'label-field': (page) => page.getByLabel('New student label'),
      'add-button': (page) =>
        page
          .getByRole('dialog', { name: 'Add a student' })
          .getByRole('button', { name: 'Add student' }),
    },
  },
  'students-list': {
    hash: '#/',
    width: 1280,
    students: [STUDENT_A],
    setup: async (page) => {
      await page.getByRole('button', { name: 'More actions for Student A' }).click();
      await page.getByRole('menu').waitFor();
    },
    crop: (page) => page.locator('main').or(page.getByRole('menu')),
    anchors: {
      'add-student': (page) => page.getByRole('button', { name: 'Add student' }),
      restore: (page) => page.getByRole('button', { name: 'Restore from a downloaded file' }),
      'student-link': (page) => page.getByRole('link', { name: 'Student A', exact: true }),
      'row-buttons': (page) => page.getByRole('link', { name: 'Record an episode for Student A' }),
      'more-menu': (page) => page.getByRole('menu'),
    },
  },
  'record-just-before': {
    ...RECORD_PHONE,
    setup: chooseSetting,
    crop: (page) =>
      page
        .getByRole('list')
        .filter({ hasText: 'Outcome' })
        .or(page.getByRole('group', { name: 'What happened just before?' })),
    anchors: {
      // The whole steps indicator: an arrow to the Setting cell would run across the other two.
      'setting-step': (page) => page.getByRole('list').filter({ hasText: 'Outcome' }),
      'just-before': (page) => page.getByRole('group', { name: 'What happened just before?' }),
    },
  },
  'record-outcome': {
    ...RECORD_PHONE,
    setup: chooseJustBefore,
    crop: (page) =>
      page
        .getByRole('group', { name: 'What did the student do?' })
        .or(page.getByRole('button', { name: 'Clear episode' })),
    anchors: {
      outcome: (page) => page.getByRole('group', { name: 'What did the student do?' }),
      'change-time': (page) => page.getByRole('button', { name: 'Change time' }),
      save: (page) => page.getByRole('button', { name: 'Save episode' }),
    },
  },
  'record-skill-dialog': {
    ...RECORD_PHONE,
    setup: async (page) => {
      await chooseJustBefore(page);
      await page.getByRole('button', { name: 'Used a skill' }).click();
      await page.getByRole('dialog', { name: 'Which skill did the student use?' }).waitFor();
    },
    crop: (page) => page.getByRole('dialog', { name: 'Which skill did the student use?' }),
    anchors: {
      skills: (page) =>
        page
          .getByRole('dialog', { name: 'Which skill did the student use?' })
          .getByRole('button', { name: 'Ask for help' }),
    },
  },
  'record-saved-phone': {
    ...RECORD_PHONE,
    setup: async (page) => {
      await chooseJustBefore(page);
      await page.getByRole('checkbox', { name: 'Hit' }).check();
      await page.getByRole('button', { name: 'Save episode' }).click();
      await page.getByRole('link', { name: 'Done recording' }).waitFor({ state: 'visible' });
    },
    crop: (page) =>
      page
        .getByRole('status')
        .filter({ hasText: 'Saved for Student A' })
        .or(page.getByRole('link', { name: 'Done recording' })),
    anchors: {
      saved: (page) => page.getByRole('status').filter({ hasText: 'Saved for Student A' }),
      done: (page) => page.getByRole('link', { name: 'Done recording' }),
    },
  },
  'staff-sheet': {
    hash: '#/students/student-a/staff-sheet',
    width: 1280,
    students: [STUDENT_A],
    crop: (page) => page.locator('[data-staff-sheet-layout] > :first-child'),
    anchors: {
      description: (page) => page.getByLabel('What counts as one episode?'),
      setting: (page) => page.getByLabel('Setting or activity for this sheet (optional)'),
      print: (page) => page.getByRole('button', { name: 'Print staff sheet' }),
    },
  },
  'delete-student-dialog': {
    hash: '#/students/student-a',
    width: 1280,
    students: [STUDENT_A],
    setup: async (page) => {
      await page.getByRole('button', { name: 'Delete student' }).click();
      await page.getByRole('dialog', { name: 'Delete Student A?' }).waitFor();
    },
    crop: (page) => page.getByRole('dialog', { name: 'Delete Student A?' }),
    anchors: {
      download: (page) =>
        page
          .getByRole('dialog', { name: 'Delete Student A?' })
          .getByRole('button', { name: 'Download log for Excel' }),
      delete: (page) => page.getByRole('button', { name: 'Delete Student A' }),
    },
  },
  students: { hash: '#/', width: 1280, students: [STUDENT_A] },
  student: {
    hash: '#/students/student-a',
    width: 1280,
    students: [STUDENT_A],
    crop: (page) => page.getByRole('table', { name: 'Episodes' }),
    anchors: {
      episodes: (page) => page.getByRole('table', { name: 'Episodes' }),
      // The last row, so an arrow from below does not run up through the other rows' Edit buttons.
      edit: (page) => page.getByRole('link', { name: /^Edit episode from / }).last(),
    },
  },
  'student-actions': {
    hash: '#/students/student-a',
    width: 1280,
    students: [STUDENT_A],
    crop: (page) =>
      page
        .getByRole('link', { name: 'Record an episode' })
        .or(page.getByRole('link', { name: 'Report', exact: true }))
        .or(page.getByRole('link', { name: 'Staff recording sheet' }))
        .or(page.getByRole('link', { name: 'Skills' }))
        .or(page.getByRole('button', { name: 'Download log for Excel (.csv)' }))
        .or(page.getByRole('button', { name: 'Delete student' })),
    // The rightmost control in each row, so callouts on the right point across free space.
    anchors: {
      record: (page) => page.getByRole('link', { name: 'Record an episode' }),
      'staff-sheet': (page) => page.getByRole('link', { name: 'Staff recording sheet' }),
      delete: (page) => page.getByRole('button', { name: 'Delete student' }),
    },
  },
  record: { hash: '#/students/student-a/record', width: 390, height: 664, students: [STUDENT_A] },
  report: { hash: '#/students/student-a/report', width: 1280, students: [STUDENT_A] },
  skills: {
    hash: '#/students/student-a/skills',
    width: 1280,
    students: [STUDENT_A],
    // The form alone: the paragraph above it spans the full page width, which would make the
    // picture too wide to print readably beside callouts.
    crop: (page) => page.locator('main form'),
    anchors: {
      'skill-1': (page) => page.getByLabel('Skill 1'),
      'skill-3': (page) => page.getByLabel('Skill 3'),
      save: (page) => page.getByRole('button', { name: 'Save skill labels' }),
    },
  },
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
  // Teacher Guide: the report with the teacher comments box showing.
  'report-comments': {
    hash: '#/students/student-a/report',
    width: 1280,
    students: [STUDENT_A],
    setup: async (page) => {
      await page.getByRole('checkbox', { name: 'Include teacher comments' }).check();
      await page.getByRole('textbox', { name: 'Teacher comments' }).waitFor();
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
    crop: (page) =>
      page
        .getByRole('link', { name: 'Skills' })
        .or(page.getByRole('button', { name: 'Delete student' }))
        .or(page.getByRole('status').filter({ hasText: 'Saved as' })),
    anchors: {
      download: (page) => page.getByRole('button', { name: 'Download log for Excel (.csv)' }),
      'saved-as': (page) => page.getByRole('status').filter({ hasText: 'Saved as' }),
    },
  },
  'report-open': {
    hash: '#/students/student-a/report',
    width: 1280,
    students: [STUDENT_A],
    crop: (page) =>
      page
        .getByRole('link', { name: /^Back to/ })
        .or(page.getByRole('heading', { name: 'Report for Student A' }))
        .or(page.getByLabel('Last name (optional)'))
        .or(page.getByRole('button', { name: 'Show all dates' })),
    anchors: {
      title: (page) => page.getByRole('heading', { name: 'Report for Student A' }),
      // The rightmost control in each row, so a callout on the right points across free space.
      names: (page) => page.getByLabel('Last name (optional)'),
      dates: (page) => page.getByRole('button', { name: 'Show all dates' }),
    },
  },
  'report-paper': {
    hash: '#/students/student-a/report',
    width: 390,
    students: [STUDENT_A],
    setup: async (page) => {
      await page.getByRole('checkbox', { name: 'Include teacher comments' }).check();
      await page
        .getByRole('textbox', { name: 'Teacher comments' })
        .fill('Used words to ask for help at recess twice this week.');
      await page.getByRole('checkbox', { name: 'Include individual entries in print' }).check();
      await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', { name: 'Save printable copy' }).click(),
      ]);
      await page
        .getByRole('status')
        .filter({ hasText: 'Look in Downloads for' })
        .waitFor({ state: 'visible' });
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    },
    crop: (page) =>
      page
        .getByRole('button', { name: 'Print report' })
        .or(page.getByRole('textbox', { name: 'Teacher comments' }))
        .or(page.getByRole('status').filter({ hasText: 'Look in Downloads for' }))
        .or(page.getByRole('checkbox', { name: 'Include individual entries in print' })),
    anchors: {
      'save-copy': (page) => page.getByRole('button', { name: 'Save printable copy' }),
      comments: (page) => page.getByRole('checkbox', { name: 'Include teacher comments' }),
      entries: (page) =>
        page.getByRole('checkbox', { name: 'Include individual entries in print' }),
      'comments-field': (page) => page.getByRole('textbox', { name: 'Teacher comments' }),
      help: (page) => page.getByRole('status').filter({ hasText: 'Look in Downloads for' }),
    },
  },
} satisfies Record<string, GuideScreen>;

export type GuideScreenName = keyof typeof GUIDE_SCREENS;

/** Opens a screen in a fresh context (seeding and the network guard are per context). The caller closes the context. */
export async function openGuideScreen(
  browser: Browser,
  screen: GuideScreen,
): Promise<{ context: BrowserContext; page: Page; record: GuardRecord }> {
  const context = await browser.newContext({ deviceScaleFactor: 2 });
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
