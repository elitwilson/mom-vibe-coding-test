import { test, expect } from '@playwright/test';
import type { Episode, Student } from '../src/lib/domain/model.ts';
import { STORAGE_KEY } from '../src/lib/domain/storage.ts';
import { SCREEN_WIDTHS, checkScreen, expectNoNetwork, openApp } from './support/app.ts';

function episode(id: string, localDateTime: string): Episode {
  return { id, setting: 'recess', justBefore: 'U', hit: true, skill: '', localDateTime };
}
function student(id: string, label: string, episodes: Episode[] = []): Student {
  return { id, label, skills: ['Use words'], episodeDescription: 'd', episodes };
}
const roster = [
  student('c', 'carl'),
  student('a', 'amy', [episode('1', '2026-11-28T10:15'), episode('2', '2026-11-01T09:00')]),
  student('b', 'Ben', [episode('3', '2026-11-20T08:00')]),
];

for (const width of SCREEN_WIDTHS) {
  test.describe(`at ${width}px`, () => {
    test('empty home screen passes the accessibility and layout checks', async ({
      page,
      context,
    }) => {
      const record = await openApp(page, context, { width });
      await expect(page.getByRole('heading', { level: 1, name: 'Students' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Add your first student' })).toBeVisible();
      await checkScreen(page, 'home-empty', width);
      expectNoNetwork(record);
    });

    test('home screen with students passes the checks and uses the right list form', async ({
      page,
      context,
    }) => {
      const record = await openApp(page, context, { width, students: roster });
      await expect(page.getByRole('link', { name: 'amy', exact: true })).toBeVisible();
      if (width === 1280) {
        const table = page.getByRole('table', { name: 'Students' });
        await expect(table.getByRole('columnheader')).toHaveText([
          'Student',
          'Episodes',
          'Last episode',
          'Actions',
        ]);
      } else {
        await expect(page.getByRole('table')).toHaveCount(0);
        await expect(page.getByRole('list', { name: 'Students' })).toBeVisible();
      }
      await checkScreen(page, 'home-students', width);
      expectNoNetwork(record);
    });

    test('student page passes the checks', async ({ page, context }) => {
      const record = await openApp(page, context, {
        width,
        students: roster,
        hash: '#/students/a',
      });
      await expect(page.getByRole('heading', { level: 1, name: 'amy' })).toBeVisible();
      await checkScreen(page, 'student', width);
      expectNoNetwork(record);
    });
  });
}

test.describe('navigation', () => {
  test('lists students alphabetically with count and last episode text', async ({
    page,
    context,
  }) => {
    await openApp(page, context, { width: 1280, students: roster });
    const rows = page.getByRole('table', { name: 'Students' }).getByRole('row');
    await expect(rows.nth(1)).toContainText('amy');
    await expect(rows.nth(1)).toContainText('2 episodes');
    await expect(rows.nth(2)).toContainText('Ben');
    await expect(rows.nth(2)).toContainText('1 episode');
    await expect(rows.nth(3)).toContainText('carl');
    await expect(rows.nth(3)).toContainText('No episodes yet');
    const expected = await page.evaluate(() =>
      new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(2026, 10, 28, 10, 15),
      ),
    );
    await expect(rows.nth(1)).toContainText(expected);
  });

  test('a row link opens the student, Back returns to the list, and reload stays on the student', async ({
    page,
    context,
  }) => {
    await openApp(page, context, { width: 1280, students: roster });
    await page.getByRole('link', { name: 'Ben', exact: true }).click();
    await expect(page).toHaveURL(/#\/students\/b$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Ben' })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { level: 1, name: 'Ben' })).toBeVisible();

    await page.goBack();
    await expect(page.getByRole('heading', { level: 1, name: 'Students' })).toBeVisible();
  });

  test('Enter on a focused row link opens the student', async ({ page, context }) => {
    await openApp(page, context, { width: 1280, students: roster });
    await page.getByRole('link', { name: 'carl', exact: true }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 1, name: 'carl' })).toBeVisible();
  });

  test('the back link returns to the list', async ({ page, context }) => {
    await openApp(page, context, { width: 1280, students: roster, hash: '#/students/a' });
    await page.getByRole('link', { name: 'Back to students' }).click();
    await expect(page.getByRole('heading', { level: 1, name: 'Students' })).toBeVisible();
    await expect(page).toHaveURL(/#\/$/);
  });

  for (const hash of ['#/nope', '#/students/missing']) {
    test(`${hash} shows the list`, async ({ page, context }) => {
      await openApp(page, context, { width: 1280, students: roster, hash });
      await expect(page.getByRole('heading', { level: 1, name: 'Students' })).toBeVisible();
      await expect(page).toHaveURL(/#\/$/);
    });
  }
});

test('saving in one window shows the banner in another, and Dismiss removes it', async ({
  page,
  context,
}) => {
  await openApp(page, context, { width: 1280, students: roster });
  const other = await context.newPage();
  await other.goto(page.url());
  await expect(other.getByRole('link', { name: 'amy', exact: true })).toBeVisible();

  const changed = [...roster, student('d', 'dana')];
  await other.evaluate(({ key, value }) => localStorage.setItem(key, value), {
    key: STORAGE_KEY,
    value: JSON.stringify({ schemaVersion: 1, students: changed }),
  });

  await expect(page.getByRole('link', { name: 'dana', exact: true })).toBeVisible();
  const banner = page.getByText(
    'Changes made in another Safe Hands Log window are now shown here.',
  );
  await expect(banner).toBeVisible();
  await page.getByRole('button', { name: 'Dismiss' }).click();
  await expect(banner).toHaveCount(0);
});
