import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { test, expect, type Page } from '@playwright/test';
import { STORAGE_KEY } from '../src/lib/domain/storage.ts';
import { expectNoNetwork, openApp } from './support/app.ts';
import { isLabelOnScreen, type LabelMatch } from './support/guide-labels.ts';

interface WalkCtx {
  filename: string;
  filePath: string;
  skill: string;
}

interface Step {
  label: string;
  match: LabelMatch;
  act: (page: Page, ctx: WalkCtx) => Promise<void>;
}

const choiceGroup = (page: Page, label: string) => page.getByRole('group', { name: label });

const STEPS: Step[] = [
  {
    label: 'Add your first student',
    match: 'exact',
    act: async (page) => {
      await page.getByRole('button', { name: 'Add your first student' }).click();
      await expect(page.getByRole('dialog', { name: 'Add a student' })).toBeVisible();
    },
  },
  {
    label: 'New student label',
    match: 'exact',
    act: async (page) => {
      await page.getByLabel('New student label', { exact: true }).fill('Student A');
    },
  },
  {
    label: 'Add student',
    match: 'exact',
    act: async (page) => {
      await page
        .getByRole('dialog', { name: 'Add a student' })
        .getByRole('button', { name: 'Add student', exact: true })
        .click();
      await expect(
        page.getByRole('heading', { level: 1, name: 'Skills for Student A' }),
      ).toBeVisible();
    },
  },
  {
    label: 'Save skill labels',
    match: 'exact',
    act: async (page) => {
      await page.getByRole('button', { name: 'Save skill labels', exact: true }).click();
      await expect(
        page.getByRole('status').filter({ hasText: 'Skill labels saved for Student A.' }),
      ).toBeVisible();
    },
  },
  {
    label: 'Back to Student A',
    match: 'exact',
    act: async (page) => {
      await page.getByRole('link', { name: 'Back to Student A', exact: true }).click();
      await expect(
        page.getByRole('heading', { level: 1, name: 'Student A', exact: true }),
      ).toBeVisible();
    },
  },
  {
    label: 'Record an episode',
    match: 'exact',
    act: async (page) => {
      await page.getByRole('link', { name: 'Record an episode', exact: true }).click();
      await expect(
        page.getByRole('heading', { level: 1, name: 'Record an episode for Student A' }),
      ).toBeVisible();
    },
  },
  {
    label: 'What was happening?',
    match: 'exact',
    act: async (page) => {
      await choiceGroup(page, 'What was happening?').getByRole('radio').first().check();
    },
  },
  {
    label: 'What happened just before?',
    match: 'exact',
    act: async (page) => {
      await choiceGroup(page, 'What happened just before?').getByRole('radio').first().check();
    },
  },
  {
    label: 'What did the student do?',
    match: 'exact',
    act: async (page) => {
      await expect(choiceGroup(page, 'What did the student do?')).toBeVisible();
    },
  },
  {
    label: 'Hit',
    match: 'exact',
    act: async (page) => {
      await page.getByRole('checkbox', { name: 'Hit', exact: true }).check();
    },
  },
  {
    label: 'Used a skill',
    match: 'exact',
    act: async (page) => {
      await page.getByRole('button', { name: 'Used a skill', exact: true }).click();
      await expect(
        page.getByRole('dialog', { name: 'Which skill did the student use?' }),
      ).toBeVisible();
    },
  },
  {
    label: 'Used a skill',
    match: 'exact',
    act: async (page, ctx) => {
      const dialog = page.getByRole('dialog', { name: 'Which skill did the student use?' });
      const first = dialog.getByRole('button', { pressed: false }).first();
      ctx.skill = ((await first.textContent()) ?? '').trim();
      await first.click();
      await expect(dialog).toBeHidden();
      await expect(page.getByRole('button', { name: ctx.skill, pressed: true })).toBeVisible();
    },
  },
  {
    label: 'Change time',
    match: 'exact',
    act: async (page) => {
      await page.getByRole('button', { name: 'Change time', exact: true }).click();
      await expect(page.getByRole('textbox', { name: 'Episode date and time' })).toBeVisible();
    },
  },
  {
    label: 'Save episode',
    match: 'exact',
    act: async (page) => {
      await page.getByRole('button', { name: 'Save episode', exact: true }).click();
    },
  },
  {
    label: 'Saved for',
    match: 'contains',
    act: async (page) => {
      await expect(
        page.getByRole('status').filter({ hasText: 'Saved for Student A' }),
      ).toBeVisible();
    },
  },
  {
    label: 'Done recording',
    match: 'exact',
    act: async (page) => {
      await page.getByRole('link', { name: 'Done recording', exact: true }).click();
      await expect(
        page.getByRole('heading', { level: 1, name: 'Student A', exact: true }),
      ).toBeVisible();
    },
  },
  {
    label: 'Download log for Excel (.csv)',
    match: 'exact',
    act: async (page, ctx) => {
      const downloading = page.waitForEvent('download');
      await page
        .getByRole('button', { name: 'Download log for Excel (.csv)', exact: true })
        .click();
      const download = await downloading;
      ctx.filename = download.suggestedFilename();
      expect(ctx.filename).toMatch(/^Safe-Hands-Log-Student-A-\d{4}-\d{2}-\d{2}\.csv$/);
      ctx.filePath = await download.path();
    },
  },
  {
    label: 'Saved as',
    match: 'contains',
    act: async (page, ctx) => {
      await expect(
        page.getByRole('status').filter({ hasText: `Saved as ${ctx.filename}` }),
      ).toBeVisible();
    },
  },
  {
    label: 'Report',
    match: 'exact',
    act: async (page) => {
      await page.getByRole('link', { name: 'Report', exact: true }).click();
      await expect(
        page.getByRole('heading', { level: 1, name: 'Report for Student A' }),
      ).toBeVisible();
    },
  },
  {
    label: 'From',
    match: 'exact',
    act: async (page) => {
      await expect(page.getByLabel('From', { exact: true })).toBeVisible();
    },
  },
  {
    label: 'Through',
    match: 'exact',
    act: async (page) => {
      await expect(page.getByLabel('Through', { exact: true })).toBeVisible();
    },
  },
];

const GUIDE = resolve(import.meta.dirname, '../guides/quick-start.html');

test.describe('Quick Start walkthrough', () => {
  test('following the guide marks from an empty browser reaches Student A report', async ({
    browser,
  }) => {
    const readContext = await browser.newContext();
    const guideMarks = await (async () => {
      try {
        const page = await readContext.newPage();
        await page.goto(pathToFileURL(GUIDE).href, { waitUntil: 'load' });
        return await page.$$eval('section[data-walkthrough] [data-ui]', (elements) =>
          elements.map((el) => ({
            label: (el.textContent ?? '').replace(/\s+/g, ' ').trim(),
            match: el.getAttribute('data-ui') === 'contains' ? 'contains' : 'exact',
          })),
        );
      } finally {
        await readContext.close();
      }
    })();
    expect(guideMarks, 'guide walkthrough marks match the step list').toEqual(
      STEPS.map(({ label, match }) => ({ label, match })),
    );

    const context = await browser.newContext();
    const page = await context.newPage();
    try {
      const record = await openApp(page, context, { width: 1280 });
      await expect(page.getByRole('button', { name: 'Add your first student' })).toBeVisible();

      const ctx: WalkCtx = { filename: '', filePath: '', skill: '' };
      for (const [index, step] of STEPS.entries()) {
        const n = index + 1;
        await test.step(`Quick Start step ${n}: ${step.label}`, async () => {
          if (n !== 12) {
            const onScreen = await isLabelOnScreen(page, {
              guide: 'quick-start.html',
              label: step.label,
              match: step.match,
              screen: null,
            });
            expect(onScreen, `Quick Start label "${step.label}" is not on the current screen`).toBe(
              true,
            );
          }
          await step.act(page, ctx);
        });
      }

      const stored = (await page.evaluate(
        (key) => localStorage.getItem(key),
        STORAGE_KEY,
      )) as string;
      const { students } = JSON.parse(stored) as {
        students: { label: string; episodes: { hit: boolean; skill: string }[] }[];
      };
      expect(students).toHaveLength(1);
      expect(students[0]?.label).toBe('Student A');
      expect(students[0]?.episodes).toHaveLength(1);
      expect(students[0]?.episodes[0]?.hit).toBe(true);
      expect(students[0]?.episodes[0]?.skill).not.toBe('');

      const rows = readFileSync(ctx.filePath, 'utf-8').trim().split(/\r?\n/);
      expect(rows, 'header row plus one episode row').toHaveLength(2);
      expect(rows.join('\n')).toContain('Student A');

      await expect(page.getByText('No episodes have been recorded')).toHaveCount(0);
      expectNoNetwork(record);
    } finally {
      await context.close();
    }
  });
});
