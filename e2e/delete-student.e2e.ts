import { test, expect, type Page } from '@playwright/test';
import type { Episode, Student } from '../src/lib/domain/model.ts';
import { SCREEN_WIDTHS, checkScreen, expectNoNetwork, openApp } from './support/app.ts';

function episode(id: string, day: string): Episode {
  return {
    id,
    setting: 'recess',
    justBefore: 'U',
    hit: true,
    skill: '',
    localDateTime: `2026-11-${day}T10:15`,
  };
}

const studentA: Student = {
  id: 'a',
  label: 'Student A',
  skills: ['Use words'],
  episodeDescription: 'd',
  episodes: [episode('e1', '20'), episode('e2', '21')],
};
const studentB: Student = { ...studentA, id: 'b', label: 'Student B', episodes: [] };

const REFUSED = 'This browser could not save the change. No student was deleted.';
const ENTRIES_BODY =
  'This permanently removes Student A and 2 saved entries from Safe Hands Log. To keep a copy, click Download log for Excel first. Any copies you already downloaded will stay on your device.';

async function chooseDeleteFromRow(page: Page, label: string) {
  await page.getByRole('button', { name: `More actions for ${label}` }).click();
  await page.getByRole('menuitem', { name: 'Delete' }).click();
}

for (const width of SCREEN_WIDTHS) {
  test.describe(`deleting a student at ${width}px`, () => {
    test('from a row: dialog wording, download first, then delete', async ({ page, context }) => {
      const record = await openApp(page, context, { width, students: [studentA, studentB] });
      await chooseDeleteFromRow(page, 'Student A');
      const dialog = page.getByRole('dialog', { name: 'Delete Student A?' });
      await expect(dialog.getByText(ENTRIES_BODY)).toBeVisible();
      await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
      await checkScreen(page, 'delete-dialog', width);

      const download = page.waitForEvent('download');
      await dialog.getByRole('button', { name: 'Download log for Excel' }).click();
      expect((await download).suggestedFilename()).toMatch(
        /^Safe-Hands-Log-Student-A-\d{4}-\d{2}-\d{2}\.csv$/,
      );
      await expect(dialog.getByRole('status')).toContainText('Saved as Safe-Hands-Log-Student-A-');
      await expect(dialog).toBeVisible();

      await dialog.getByRole('button', { name: 'Delete Student A' }).click();
      await expect(dialog).toBeHidden();
      await expect(page.getByRole('link', { name: 'Student A', exact: true })).toHaveCount(0);
      await expect(page.getByText('Student A was deleted.')).toBeVisible();
      expectNoNetwork(record);
    });

    test('a student with no entries has no download, and deleting the last student shows the empty state', async ({
      page,
      context,
    }) => {
      await openApp(page, context, { width, students: [studentB] });
      await chooseDeleteFromRow(page, 'Student B');
      const dialog = page.getByRole('dialog', { name: 'Delete Student B?' });
      await expect(dialog.getByRole('button', { name: 'Download log for Excel' })).toHaveCount(0);
      await dialog.getByRole('button', { name: 'Delete Student B' }).click();
      await expect(page.getByRole('button', { name: 'Add your first student' })).toBeVisible();
      await expect(page.getByText('Student B was deleted.')).toBeVisible();
    });

    test('from the Student page returns to the list, and Back does not show the deleted student', async ({
      page,
      context,
    }) => {
      await openApp(page, context, { width, students: [studentA, studentB] });
      await page.getByRole('link', { name: 'Student A', exact: true }).click();
      await page.getByRole('button', { name: 'Delete student' }).click();
      await page
        .getByRole('dialog', { name: 'Delete Student A?' })
        .getByRole('button', { name: 'Delete Student A' })
        .click();
      await expect(page.getByRole('heading', { level: 1, name: 'Students' })).toBeVisible();
      await expect(page).toHaveURL(/#\/$/);
      await expect(page.getByText('Student A was deleted.')).toBeVisible();
      await page.goBack();
      await expect(page.getByRole('heading', { level: 1, name: 'Students' })).toBeVisible();
      await expect(page).toHaveURL(/#\/$/);
      await expect(page.getByRole('link', { name: 'Student A', exact: true })).toHaveCount(0);
    });

    test('keeps the dialog open and the student listed when the browser cannot save', async ({
      page,
      context,
    }) => {
      await openApp(page, context, { width, students: [studentA] });
      await chooseDeleteFromRow(page, 'Student A');
      await page.evaluate(() => {
        Storage.prototype.setItem = () => {
          throw new Error('quota');
        };
      });
      const dialog = page.getByRole('dialog', { name: 'Delete Student A?' });
      await dialog.getByRole('button', { name: 'Delete Student A' }).click();
      await expect(dialog.getByRole('status')).toHaveText(REFUSED);
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await expect(page.getByRole('link', { name: 'Student A', exact: true })).toBeVisible();
    });

    test('Escape closes the dialog and the student remains', async ({ page, context }) => {
      await openApp(page, context, { width, students: [studentA] });
      await chooseDeleteFromRow(page, 'Student A');
      await page.keyboard.press('Escape');
      await expect(page.getByRole('dialog')).toBeHidden();
      await expect(page.getByRole('link', { name: 'Student A', exact: true })).toBeVisible();
    });
  });
}
