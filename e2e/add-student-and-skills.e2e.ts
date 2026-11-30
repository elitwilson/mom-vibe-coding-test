import { test, expect, type Page } from '@playwright/test';
import type { Student } from '../src/lib/domain/model.ts';
import { SCREEN_WIDTHS, checkScreen, expectNoNetwork, openApp } from './support/app.ts';

const seeded: Student = {
  id: 'sam',
  label: 'Sam',
  skills: ['Use words'],
  episodeDescription: 'd',
  episodes: [],
};

const DEFAULTS = ['Use words', 'Take deep breaths', 'Walk away', 'Ask for help'];

async function addStudent(page: Page, label: string) {
  await page.getByLabel('New student label').fill(label);
  await page.getByRole('dialog').getByRole('button', { name: 'Add student' }).click();
}

async function skillValues(page: Page) {
  return Promise.all([1, 2, 3, 4].map((n) => page.getByLabel(`Skill ${n}`).inputValue()));
}

for (const width of SCREEN_WIDTHS) {
  test.describe(`at ${width}px`, () => {
    test('adding a student from the empty home lands on the Skills screen with the defaults', async ({
      page,
      context,
    }) => {
      const record = await openApp(page, context, { width });
      await page.getByRole('button', { name: 'Add your first student' }).click();
      await expect(page.getByRole('dialog', { name: 'Add a student' })).toBeVisible();
      await checkScreen(page, 'add-student-dialog', width);

      await addStudent(page, 'Sam');
      await page.waitForURL(/#\/students\/[^/]+\/skills$/);
      await expect(page.getByText('Sam added.')).toBeVisible();
      expect(await skillValues(page)).toEqual(DEFAULTS);
      await checkScreen(page, 'skills', width);
      expectNoNetwork(record);
    });
  });
}

test.describe('add student and skills flows', () => {
  test('a duplicate label shows the field error and the dialog stays open', async ({
    page,
    context,
  }) => {
    await openApp(page, context, { width: 390, students: [seeded] });
    await page.getByRole('button', { name: 'Add student' }).click();
    await addStudent(page, 'sam');
    await expect(page.getByText('Enter a different student label.')).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'Add a student' })).toBeVisible();
    await expect(page).toHaveURL(/#\/$/);
  });

  test('saving edited skills shows the message and survives a reload', async ({
    page,
    context,
  }) => {
    await openApp(page, context, { width: 1280 });
    await page.getByRole('button', { name: 'Add your first student' }).click();
    await addStudent(page, 'Student A');
    await page.waitForURL(/#\/students\/[^/]+\/skills$/);

    await page.getByLabel('Skill 1').fill('');
    await page.getByLabel('Skill 2').fill('Step away');
    await page.getByLabel('Skill 3').fill('');
    await page.getByRole('button', { name: 'Save skill labels' }).click();
    await expect(page.getByText('Skill labels saved for Student A.')).toBeVisible();
    await expect(page.getByText('Student A added.')).toHaveCount(0);

    await page.reload();
    expect(await skillValues(page)).toEqual(['Step away', 'Ask for help', '', '']);
  });

  test('Skills opens from a row More menu', async ({ page, context }) => {
    await openApp(page, context, { width: 1280, students: [seeded] });
    await page.getByRole('button', { name: 'More actions for Sam' }).click();
    await page.getByRole('menuitem', { name: 'Skills' }).click();
    await expect(page).toHaveURL(/#\/students\/sam\/skills$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Skills for Sam' })).toBeVisible();
  });

  test('Skills opens from the Student page link', async ({ page, context }) => {
    await openApp(page, context, { width: 390, students: [seeded], hash: '#/students/sam' });
    await page.getByRole('link', { name: 'Skills' }).click();
    await expect(page).toHaveURL(/#\/students\/sam\/skills$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Skills for Sam' })).toBeVisible();
  });
});
