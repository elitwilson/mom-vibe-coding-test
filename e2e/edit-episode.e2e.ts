import { test, expect, type Page } from '@playwright/test';
import type { Episode, Student } from '../src/lib/domain/model.ts';
import { SCREEN_WIDTHS, checkScreen, expectNoNetwork, openApp } from './support/app.ts';

const episodes: Episode[] = [
  {
    id: 'a',
    setting: 'recess',
    justBefore: 'P',
    hit: true,
    skill: '',
    localDateTime: '2026-03-01T09:00',
  },
  {
    id: 'b',
    setting: 'lunch',
    justBefore: 'D',
    hit: true,
    skill: 'Use words',
    localDateTime: '2026-03-05T10:00',
  },
  {
    // Entered last but back-dated, so it sorts between the other two.
    id: 'c',
    setting: 'arrival',
    justBefore: 'T',
    hit: false,
    skill: 'Ask for a break',
    localDateTime: '2026-03-03T08:00',
  },
];
const sam: Student = {
  id: 'sam',
  label: 'Sam',
  skills: ['Use words', 'Ask for a break'],
  episodeDescription: 'd',
  episodes,
};
const amy: Student = { ...sam, id: 'amy', label: 'Amy', episodes: [] };

const STUDENT = '#/students/sam';
const NEWEST = '#/students/sam/episodes/b';
const REFUSED = 'This browser could not save the change. No episode was deleted.';

const editLinks = (page: Page) => page.getByRole('link', { name: /^Edit episode from / });

async function openNewestFromTable(page: Page) {
  await editLinks(page).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Edit episode for Sam' })).toBeVisible();
}

for (const width of SCREEN_WIDTHS) {
  test.describe(`editing and deleting an episode at ${width}px`, () => {
    test('the student page lists episodes newest first with an Edit link on each', async ({
      page,
      context,
    }) => {
      const record = await openApp(page, context, { width, students: [sam, amy], hash: STUDENT });
      await expect(page.getByRole('heading', { level: 2, name: 'Episodes' })).toBeVisible();
      await expect(editLinks(page)).toHaveCount(3);
      const hrefs = await editLinks(page).evaluateAll((links) =>
        links.map((l) => l.getAttribute('href')),
      );
      expect(hrefs).toEqual([
        '#/students/sam/episodes/b',
        '#/students/sam/episodes/c',
        '#/students/sam/episodes/a',
      ]);
      await checkScreen(page, 'student-episodes', width);
      expectNoNetwork(record);
    });

    test('a student with no episodes says so', async ({ page, context }) => {
      await openApp(page, context, { width, students: [sam, amy], hash: '#/students/amy' });
      await expect(page.getByText('No episodes recorded yet.')).toBeVisible();
      await expect(editLinks(page)).toHaveCount(0);
      await checkScreen(page, 'student-no-episodes', width);
    });

    test('opening an episode to edit shows its date and time field while the page heading keeps focus', async ({
      page,
      context,
    }) => {
      await openApp(page, context, { width, students: [sam], hash: STUDENT });
      await openNewestFromTable(page);
      const heading = page.getByRole('heading', { level: 1, name: 'Edit episode for Sam' });
      await expect(heading).toBeFocused();
      await expect(page.getByRole('textbox', { name: 'Episode date and time' })).toHaveValue(
        '2026-03-05T10:00',
      );
    });

    test('changing Hit saves the change and shows it on the student page with a notice', async ({
      page,
      context,
    }) => {
      const record = await openApp(page, context, { width, students: [sam], hash: STUDENT });
      await openNewestFromTable(page);
      await expect(page.getByRole('checkbox', { name: 'Hit' })).toBeChecked();
      await checkScreen(page, 'edit-episode', width);
      await page.getByRole('checkbox', { name: 'Hit' }).uncheck();
      await page.getByRole('button', { name: 'Save changes' }).click();
      await expect(page.getByText(/^Changes saved for Sam · /)).toBeVisible();
      await expect(page.getByRole('heading', { level: 1, name: 'Sam' })).toBeVisible();
      await expect(page.getByText('Used skill: Use words', { exact: true })).toBeVisible();
      expectNoNetwork(record);
    });

    test('changing the skill saves the change and shows it on the student page', async ({
      page,
      context,
    }) => {
      await openApp(page, context, { width, students: [sam], hash: STUDENT });
      await openNewestFromTable(page);
      await page.getByRole('button', { name: 'Use words', exact: true }).click();
      await page
        .getByRole('dialog')
        .getByRole('button', { name: 'Ask for a break', exact: true })
        .click();
      await page.getByRole('button', { name: 'Save changes' }).click();
      await expect(page.getByText(/^Changes saved for Sam · /)).toBeVisible();
      await expect(
        page.getByText('Hit + used skill: Ask for a break', { exact: true }),
      ).toBeVisible();
    });

    test('Cancel edit returns to the student page without a notice', async ({ page, context }) => {
      await openApp(page, context, { width, students: [sam], hash: NEWEST });
      await page.getByRole('button', { name: 'Cancel edit' }).click();
      await expect(page.getByRole('heading', { level: 1, name: 'Sam' })).toBeVisible();
      await expect(page.getByText(/^Changes saved/)).toHaveCount(0);
    });

    test('Delete episode asks first, then removes the row and says so', async ({
      page,
      context,
    }) => {
      const record = await openApp(page, context, { width, students: [sam], hash: STUDENT });
      await openNewestFromTable(page);
      await page.getByRole('button', { name: 'Delete episode' }).click();
      const dialog = page.getByRole('dialog', { name: 'Delete this episode?' });
      await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused();
      await checkScreen(page, 'delete-episode-dialog', width);
      await dialog.getByRole('button', { name: 'Delete episode' }).click();
      await expect(page.getByText('Episode deleted.')).toBeVisible();
      await expect(page.getByRole('heading', { level: 1, name: 'Sam' })).toBeVisible();
      await expect(editLinks(page)).toHaveCount(2);
      expectNoNetwork(record);
    });

    test('keeps the dialog open and the episode when the browser cannot save', async ({
      page,
      context,
    }) => {
      await openApp(page, context, { width, students: [sam], hash: NEWEST });
      await page.getByRole('button', { name: 'Delete episode' }).click();
      await page.evaluate(() => {
        Storage.prototype.setItem = () => {
          throw new Error('quota');
        };
      });
      const dialog = page.getByRole('dialog', { name: 'Delete this episode?' });
      await dialog.getByRole('button', { name: 'Delete episode' }).click();
      await expect(dialog.getByRole('status')).toHaveText(REFUSED);
      await dialog.getByRole('button', { name: 'Cancel' }).click();
      await page.getByRole('link', { name: 'Back to Sam' }).click();
      await expect(editLinks(page)).toHaveCount(3);
    });
  });
}

test.describe('editing an episode on a phone', () => {
  test('opens on the outcome step: Hit visible and no setting radios', async ({
    page,
    context,
  }) => {
    await openApp(page, context, { width: 390, students: [sam], hash: NEWEST });
    await expect(page.getByRole('checkbox', { name: 'Hit' })).toBeVisible();
    await expect(page.getByRole('radio')).toHaveCount(0);
  });
});
