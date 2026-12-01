import { test, expect, type Page } from '@playwright/test';
import { SCREEN_WIDTHS, checkScreen, expectNoNetwork, openApp } from './support/app.ts';

const storedEntries = (page: Page) =>
  page.evaluate(() =>
    Object.keys(localStorage)
      .sort()
      .map((key) => [key, localStorage.getItem(key)]),
  );

async function expectStudentsScreen(page: Page) {
  await expect(page.getByRole('heading', { level: 1, name: 'Students' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add your first student' })).toBeVisible();
  await expect(page).toHaveURL(/#\/$/);
}

for (const width of SCREEN_WIDTHS) {
  test.describe(`sample report at ${width}px`, () => {
    test('shows the pretend log report from the empty Students screen without storing anything', async ({
      page,
      context,
    }) => {
      const record = await openApp(page, context, { width });
      const before = await storedEntries(page);

      await page.getByRole('link', { name: 'See a sample report' }).click();
      await expect(page).toHaveURL(/#\/sample-report$/);
      await expect(
        page.getByRole('heading', { level: 1, name: 'Report for Pretend student' }),
      ).toBeVisible();
      await expect(
        page.getByRole('status').filter({ hasText: 'Showing a pretend log.' }),
      ).toBeVisible();

      const summary = page.locator('section', {
        has: page.getByRole('heading', { level: 2, name: /Summary/ }),
      });
      for (const [label, count] of [
        ['Logged episodes', '8'],
        ['Hit only', '5'],
        ['Used a skill without hitting', '2'],
        ['Hit and also tried a skill', '1'],
      ]) {
        await expect(summary.locator('li', { hasText: label })).toContainText(count);
      }
      await expect(summary).toContainText(
        'Recess · Waiting for a turn appeared in 3 logged episodes with hitting, across 2 day(s).',
      );
      await expect(summary).toContainText(
        '“Ask for help” was recorded without hitting in 1 episode(s) in that same situation.',
      );

      await checkScreen(page, 'sample-report', width);

      await page.getByRole('link', { name: 'Back to students' }).click();
      await expectStudentsScreen(page);
      expect(await storedEntries(page)).toEqual(before);
      await expect(page.locator('a[href^="#/students/"]')).toHaveCount(0);
      expectNoNetwork(record);
    });
  });
}

test('returns to the Students screen with the browser Back button', async ({ page, context }) => {
  await openApp(page, context, { width: 1280 });
  await page.getByRole('link', { name: 'See a sample report' }).click();
  await expect(page).toHaveURL(/#\/sample-report$/);
  await page.goBack();
  await expectStudentsScreen(page);
});
