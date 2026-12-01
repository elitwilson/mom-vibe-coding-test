import { test, expect } from '@playwright/test';
import type { Episode, JustBeforeCode, SettingCode, Student } from '../src/lib/domain/model.ts';
import { STORAGE_KEY } from '../src/lib/domain/storage.ts';
import { SCREEN_WIDTHS, checkScreen, expectNoNetwork, openApp } from './support/app.ts';

function episode(
  id: string,
  localDateTime: string,
  setting: SettingCode,
  justBefore: JustBeforeCode,
  hit: boolean,
  skill = '',
): Episode {
  return { id, setting, justBefore, hit, skill, localDateTime };
}

const episodes = [
  episode('1', '2026-11-16T09:05', 'recess', 'D', true),
  episode('2', '2026-11-16T12:10', 'lunch', 'D', true, 'Use words'),
  episode('3', '2026-11-17T09:30', 'recess', 'W', false, 'Use words'),
  episode('4', '2026-11-18T13:45', 'lunch', 'D', true),
  episode('5', '2026-11-19T10:15', 'recess', 'T', false, 'Use words'),
  episode('6', '2026-11-20T09:50', 'recess', 'D', true),
];
const sam: Student = {
  id: 's1',
  label: 'Sam',
  skills: ['Use words'],
  episodeDescription: 'd',
  episodes,
};
const noEpisodes: Student = { ...sam, id: 's2', label: 'Ned', episodes: [] };

const REVERSED = 'Choose an end date on or after the start date';

for (const width of SCREEN_WIDTHS) {
  test.describe(`report at ${width}px`, () => {
    test('passes the checks with the tables closed and then open', async ({ page, context }) => {
      const record = await openApp(page, context, {
        width,
        students: [sam],
        hash: '#/students/s1/report',
      });
      await expect(page.getByRole('heading', { level: 1, name: 'Report for Sam' })).toBeVisible();
      await expect(page.getByRole('list', { name: 'What happened just before' })).toContainText(
        'Adult gave a direction or correction',
      );
      await checkScreen(page, 'report', width);
      await page.locator('summary', { hasText: 'Setting and what happened just before' }).click();
      await page.locator('summary', { hasText: 'Individual entries' }).click();
      await checkScreen(page, 'report-tables-open', width);
      expectNoNetwork(record);
    });
  });
}

test.describe('report entry points', () => {
  test('opens from the Students row and Back returns to the Students screen', async ({
    page,
    context,
  }) => {
    await openApp(page, context, { width: 1280, students: [sam] });
    await page.getByRole('link', { name: 'Report for Sam', exact: true }).click();
    await expect(page).toHaveURL(/#\/students\/s1\/report$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Report for Sam' })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1, name: 'Students' })).toBeVisible();
  });

  test('opens from the Student page and Back returns to the Student page', async ({
    page,
    context,
  }) => {
    await openApp(page, context, { width: 1280, students: [sam], hash: '#/students/s1' });
    await page.getByRole('link', { name: 'Report', exact: true }).click();
    await expect(page).toHaveURL(/#\/students\/s1\/report$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Report for Sam' })).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('heading', { level: 1, name: 'Sam', exact: true })).toBeVisible();
  });
});

test.describe('report behaviour', () => {
  test('keeps typed names out of storage, the address and the console', async ({
    page,
    context,
  }) => {
    const messages: string[] = [];
    page.on('console', (message) => messages.push(message.text()));
    await openApp(page, context, {
      width: 1280,
      students: [sam],
      hash: '#/students/s1/report',
    });
    await page.getByLabel('First name (optional)').fill('Pat');
    await page.getByLabel('Last name (optional)').fill('Lee');
    await expect(page.getByRole('heading', { level: 2, name: 'Pat Lee · Summary' })).toBeVisible();
    const stored = await page.evaluate(() =>
      Object.keys(localStorage).map((key) => localStorage.getItem(key) ?? ''),
    );
    for (const text of [...stored, page.url(), ...messages]) {
      expect(text).not.toMatch(/Pat|Lee/);
    }
  });

  test('asks for a later end date when From is after Through and Show all dates restores the report', async ({
    page,
    context,
  }) => {
    await openApp(page, context, {
      width: 1280,
      students: [sam],
      hash: '#/students/s1/report',
    });
    await page.getByLabel('From').fill('2026-11-20');
    await page.getByLabel('Through').fill('2026-11-16');
    await expect(page.getByText(REVERSED)).toBeVisible();
    await page.getByRole('button', { name: 'Show all dates' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Sam · Summary' })).toBeVisible();
  });

  test('redirects an unknown student to the Students screen', async ({ page, context }) => {
    await openApp(page, context, {
      width: 1280,
      students: [sam],
      hash: '#/students/missing/report',
    });
    await expect(page.getByRole('heading', { level: 1, name: 'Students' })).toBeVisible();
    await expect(page).toHaveURL(/#\/$/);
  });

  test('shows an episode saved in another window without a reload', async ({ page, context }) => {
    await openApp(page, context, {
      width: 1280,
      students: [sam],
      hash: '#/students/s1/report',
    });
    const logged = page.locator('li', { hasText: 'Logged episodes' });
    await expect(logged).toContainText('6');
    const other = await context.newPage();
    await other.goto(page.url());
    const changed = [
      {
        ...sam,
        episodes: [...episodes, episode('7', '2026-11-23T09:05', 'recess', 'D', true)],
      },
    ];
    await other.evaluate(({ key, value }) => localStorage.setItem(key, value), {
      key: STORAGE_KEY,
      value: JSON.stringify({ schemaVersion: 1, students: changed }),
    });
    await expect(logged).toContainText('7');
  });

  test('offers to record the first episode for a student with none', async ({ page, context }) => {
    await openApp(page, context, {
      width: 1280,
      students: [noEpisodes],
      hash: '#/students/s2/report',
    });
    await expect(page.getByText('No episodes have been recorded for Ned yet.')).toBeVisible();
    await page.getByRole('link', { name: 'Record an episode' }).click();
    await expect(page).toHaveURL(/#\/students\/s2\/record$/);
  });
});
