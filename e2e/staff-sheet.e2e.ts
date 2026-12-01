import { test, expect, type Page } from '@playwright/test';
import type { Student } from '../src/lib/domain/model.ts';
import { SCREEN_WIDTHS, checkScreen, expectNoNetwork, openApp } from './support/app.ts';

const sam: Student = {
  id: 'sam',
  label: 'Sam',
  skills: ['Use words'],
  episodeDescription: 'Hitting, kicking or pushing another person.',
  episodes: [],
};

const STUDENT = '#/students/sam';
const STAFF_SHEET = '#/students/sam/staff-sheet';

const heading = (page: Page) =>
  page.getByRole('heading', { level: 1, name: 'Staff recording sheet for Sam' });
const editor = (page: Page) => page.getByLabel('What counts as one episode?');
const hash = (page: Page) => page.evaluate(() => location.hash);

for (const width of SCREEN_WIDTHS) {
  test.describe(`staff sheet screen at ${width}px`, () => {
    test('opens from the row More menu and passes the screen checks', async ({ page, context }) => {
      const record = await openApp(page, context, { width, students: [sam] });
      await page.getByRole('button', { name: 'More actions for Sam' }).click();
      await page.getByRole('menuitem', { name: 'Staff recording sheet' }).click();
      await expect(heading(page)).toBeVisible();
      expect(await hash(page)).toBe(STAFF_SHEET);
      await expect(editor(page)).toHaveValue(sam.episodeDescription);
      await checkScreen(page, 'staff-sheet', width);
      expectNoNetwork(record);
    });

    test('opens from the Student page link, saves a description that survives a reload, and Back returns to the Student page', async ({
      page,
      context,
    }) => {
      await openApp(page, context, { width, students: [sam], hash: STUDENT });
      await page.getByRole('link', { name: 'Staff recording sheet' }).click();
      await expect(heading(page)).toBeVisible();

      await editor(page).fill('  Any hit\nor kick  ');
      await page.getByRole('button', { name: 'Save episode description' }).click();
      await expect(page.getByText('Episode description saved for Sam.')).toBeVisible();
      await expect(editor(page)).toHaveValue('Any hit\nor kick');

      await page.reload();
      await expect(editor(page)).toHaveValue('Any hit\nor kick');

      await page.goBack();
      await page.waitForLoadState('load');
      await expect(page.getByRole('heading', { level: 1, name: 'Sam' })).toBeVisible();
    });

    test('leaves with unsaved editor text through the back link, with no dialog', async ({
      page,
      context,
    }) => {
      await openApp(page, context, { width, students: [sam], hash: STAFF_SHEET });
      await editor(page).fill('Unsaved words');
      page.on('dialog', () => {
        throw new Error('unexpected browser dialog');
      });
      await page.getByRole('link', { name: 'Back to Sam' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Sam' })).toBeVisible();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      expect(await hash(page)).toBe(STUDENT);
    });
  });
}
