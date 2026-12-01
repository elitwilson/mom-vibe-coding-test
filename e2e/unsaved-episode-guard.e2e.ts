import { test, expect, type Page } from '@playwright/test';
import type { Episode, Student } from '../src/lib/domain/model.ts';
import { STORAGE_KEY } from '../src/lib/domain/storage.ts';
import { SCREEN_WIDTHS, checkScreen, openApp } from './support/app.ts';

const saved: Episode = {
  id: 'a',
  setting: 'recess',
  justBefore: 'P',
  hit: true,
  skill: '',
  localDateTime: '2026-03-01T09:00',
};
const sam: Student = {
  id: 'sam',
  label: 'Sam',
  skills: ['Use words', 'Ask for a break'],
  episodeDescription: 'd',
  episodes: [saved],
};

const STUDENT = '#/students/sam';
const RECORD = '#/students/sam/record';
const EDIT = '#/students/sam/episodes/a';

const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true });
const hit = (page: Page) => page.getByRole('checkbox', { name: 'Hit' });
const guard = (page: Page) => page.getByRole('dialog', { name: 'Leave without saving?' });
const backLink = (page: Page) => page.getByRole('link', { name: 'Back to Sam' });
// The dialog's answer reaches the router on the dialog's close event, a task after it disappears.
const guardAnswered = (page: Page) =>
  page.evaluate(() => new Promise<void>((r) => setTimeout(() => setTimeout(r, 0), 0)));
const hash = (page: Page) => page.evaluate(() => location.hash);

async function storedEpisodeCount(page: Page): Promise<number> {
  return page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}').students[0].episodes.length,
    STORAGE_KEY,
  );
}

async function startUnsavedDraft(page: Page) {
  await radio(page, 'Recess').click();
  await radio(page, 'Unknown').click();
  await hit(page).click();
}

test.describe('leaving the Record screen with an unsaved episode on a phone', () => {
  test.beforeEach(async ({ page, context }) => {
    await openApp(page, context, { width: 390, students: [sam], hash: STUDENT });
    await page.evaluate((h) => (location.hash = h), RECORD);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Record an episode for Sam' }),
    ).toBeVisible();
  });

  test('the back link asks first; Keep recording keeps the draft and Discard episode leaves without saving', async ({
    page,
  }) => {
    await startUnsavedDraft(page);
    await backLink(page).click();
    await expect(guard(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Keep recording' })).toBeFocused();
    await page.getByRole('button', { name: 'Keep recording' }).click();
    await expect(guard(page)).toBeHidden();
    expect(await hash(page)).toBe(RECORD);
    await expect(page.getByRole('group', { name: 'What did the student do?' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'What was happening?' })).toBeHidden();
    await expect(hit(page)).toBeChecked();

    await backLink(page).click();
    await page.getByRole('button', { name: 'Discard episode' }).click();
    await expect(page).toHaveURL(new RegExp(`${STUDENT}$`));
    expect(await storedEpisodeCount(page)).toBe(1);
  });

  test('the browser Back button asks first, and Escape keeps the draft on the record route', async ({
    page,
  }) => {
    await startUnsavedDraft(page);
    await page.goBack();
    await expect(guard(page)).toBeVisible();
    expect(await hash(page)).toBe(RECORD);
    await page.keyboard.press('Escape');
    await expect(guard(page)).toBeHidden();
    expect(await hash(page)).toBe(RECORD);
    await expect(hit(page)).toBeChecked();
  });

  test('the browser Back button leaves the Record screen once Discard episode is chosen', async ({
    page,
  }) => {
    await startUnsavedDraft(page);
    await page.goBack();
    await page.getByRole('button', { name: 'Discard episode' }).click();
    await expect(page).toHaveURL(new RegExp(`${STUDENT}$`));
    expect(await storedEpisodeCount(page)).toBe(1);
  });

  test('one more Back press after Keep recording leaves the Record screen once Discard episode is chosen', async ({
    page,
  }) => {
    await startUnsavedDraft(page);
    await page.goBack();
    await page.getByRole('button', { name: 'Keep recording' }).click();
    await expect(guard(page)).toBeHidden();
    await guardAnswered(page);

    await page.goBack();
    await expect(guard(page)).toBeVisible();
    await page.getByRole('button', { name: 'Discard episode' }).click();
    await expect(page).toHaveURL(new RegExp(`${STUDENT}$`));
    expect(await storedEpisodeCount(page)).toBe(1);
  });

  test('Back still takes a single press to leave after refusing twice in a row', async ({
    page,
  }) => {
    await startUnsavedDraft(page);
    await page.goBack();
    await page.getByRole('button', { name: 'Keep recording' }).click();
    await expect(guard(page)).toBeHidden();
    await guardAnswered(page);
    await page.goBack();
    await expect(guard(page)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(guard(page)).toBeHidden();
    await guardAnswered(page);
    expect(await hash(page)).toBe(RECORD);

    await page.goBack();
    await page.getByRole('button', { name: 'Discard episode' }).click();
    await expect(page).toHaveURL(new RegExp(`${STUDENT}$`));
  });

  test('Forward and Back step through the entries one press at a time after leaving by Back', async ({
    page,
  }) => {
    await startUnsavedDraft(page);
    await page.goBack();
    await page.getByRole('button', { name: 'Discard episode' }).click();
    await expect(page).toHaveURL(new RegExp(`${STUDENT}$`));

    await page.goForward();
    await expect(page).toHaveURL(new RegExp(`${RECORD}$`));
    await expect(guard(page)).toBeHidden();
    await expect(radio(page, 'Recess')).not.toBeChecked();

    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`${STUDENT}$`));
    await expect(guard(page)).toBeHidden();
  });

  test('a typed hash asks first', async ({ page }) => {
    await startUnsavedDraft(page);
    await page.evaluate(() => (location.hash = '#/'));
    await expect(guard(page)).toBeVisible();
    expect(await hash(page)).toBe(RECORD);
  });

  test('a fresh form and a just-saved form let the back link through without asking', async ({
    page,
  }) => {
    await backLink(page).click();
    await expect(page).toHaveURL(new RegExp(`${STUDENT}$`));
    await expect(guard(page)).toBeHidden();

    await page.evaluate((h) => (location.hash = h), RECORD);
    await startUnsavedDraft(page);
    await page.getByRole('button', { name: 'Save episode' }).click();
    await expect(page.getByRole('link', { name: 'Done recording' })).toBeVisible();
    await backLink(page).click();
    await expect(page).toHaveURL(new RegExp(`${STUDENT}$`));
    await expect(guard(page)).toBeHidden();
  });
});

test.describe('leaving the edit screen', () => {
  test.beforeEach(async ({ page, context }) => {
    await openApp(page, context, { width: 390, students: [sam], hash: EDIT });
    await expect(
      page.getByRole('heading', { level: 1, name: 'Edit episode for Sam' }),
    ).toBeVisible();
  });

  test('a changed value asks before the back link leaves', async ({ page }) => {
    await hit(page).click();
    await backLink(page).click();
    await expect(guard(page)).toBeVisible();
    expect(await hash(page)).toBe(EDIT);
  });

  test('Cancel edit after a change leaves without asking', async ({ page }) => {
    await hit(page).click();
    await page.getByRole('button', { name: 'Cancel edit' }).click();
    await expect(page).toHaveURL(new RegExp(`${STUDENT}$`));
    await expect(guard(page)).toBeHidden();
  });
});

for (const width of SCREEN_WIDTHS) {
  test(`the leave dialog passes the screen checks at ${width}px`, async ({ page, context }) => {
    await openApp(page, context, { width, students: [sam], hash: STUDENT });
    await page.evaluate((h) => (location.hash = h), RECORD);
    await startUnsavedDraft(page);
    await backLink(page).click();
    await expect(guard(page)).toBeVisible();
    await checkScreen(page, 'record-leave-dialog', width);
  });
}

test.describe('reloading with an unsaved episode', () => {
  test('the browser asks before reloading an unsaved draft', async ({ page, context }) => {
    await openApp(page, context, { width: 1280, students: [sam], hash: RECORD });
    await startUnsavedDraft(page);
    const prompt = page.waitForEvent('dialog');
    void page.reload().catch(() => {});
    const dialog = await prompt;
    expect(dialog.type()).toBe('beforeunload');
    await dialog.dismiss();
  });

  test('a fresh Record screen reloads without a prompt', async ({ page, context }) => {
    await openApp(page, context, { width: 1280, students: [sam], hash: RECORD });
    let prompted = false;
    page.on('dialog', (d) => {
      prompted = true;
      void d.dismiss();
    });
    await page.getByRole('heading', { level: 1 }).click();
    await page.reload();
    await page.waitForLoadState('networkidle');
    expect(prompted).toBe(false);
  });
});
