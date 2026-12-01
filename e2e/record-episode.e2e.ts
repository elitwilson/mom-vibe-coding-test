import { test, expect, type Locator, type Page } from '@playwright/test';
import type { Episode, Student } from '../src/lib/domain/model.ts';
import { STORAGE_KEY } from '../src/lib/domain/storage.ts';
import { checkScreen, expectNoNetwork, openApp } from './support/app.ts';

const sam: Student = {
  id: 'sam',
  label: 'Sam',
  skills: ['Use words', 'Ask for a break'],
  episodeDescription: 'd',
  episodes: [],
};

const PHONE_HEIGHT = 664;
const RECORD = '#/students/sam/record';
const UNSET = 'Time fills in on your first tap';

const radio = (page: Page, name: string) => page.getByRole('radio', { name, exact: true });

async function storedEpisodes(page: Page): Promise<Episode[]> {
  return page.evaluate((key) => {
    const record = JSON.parse(localStorage.getItem(key) ?? '{}');
    return record.students[0].episodes;
  }, STORAGE_KEY);
}

async function expectInViewport(page: Page, locator: Locator, height: number) {
  const b = await locator.boundingBox();
  if (!b) throw new Error('element has no bounding box');
  expect(b.y, 'top within viewport').toBeGreaterThanOrEqual(0);
  expect(b.y + b.height, 'bottom within viewport').toBeLessThanOrEqual(height);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
}

async function expectAllRadiosInViewport(page: Page, height: number) {
  const radios = await page.getByRole('radio').all();
  expect(radios.length).toBeGreaterThan(0);
  for (const r of radios) await expectInViewport(page, r, height);
}

test.describe('recording an episode on a phone', () => {
  test.beforeEach(async ({ page, context }) => {
    await openApp(page, context, {
      width: 390,
      height: PHONE_HEIGHT,
      students: [sam],
      hash: RECORD,
    });
  });

  test('each step fits the viewport without scrolling', async ({ page }) => {
    await expectAllRadiosInViewport(page, PHONE_HEIGHT);
    await radio(page, 'Recess').click();
    await expectAllRadiosInViewport(page, PHONE_HEIGHT);
    await radio(page, 'Unknown').click();
    for (const name of [
      page.getByRole('checkbox', { name: 'Hit' }),
      page.getByRole('button', { name: 'Used a skill' }),
      page.getByRole('button', { name: 'Save episode' }),
    ]) {
      await expectInViewport(page, name, PHONE_HEIGHT);
    }
  });

  test('the first step still fits straight after a save, with the result showing', async ({
    page,
  }) => {
    await radio(page, 'Recess').click();
    await radio(page, 'Unknown').click();
    await page.getByRole('checkbox', { name: 'Hit' }).click();
    await page.getByRole('button', { name: 'Save episode' }).click();
    await expect(page.getByRole('link', { name: 'Done recording' })).toBeVisible();
    await expectAllRadiosInViewport(page, PHONE_HEIGHT);
  });

  test('a hit takes four taps', async ({ page }) => {
    await radio(page, 'Recess').click();
    await radio(page, 'Unknown').click();
    await page.getByRole('checkbox', { name: 'Hit' }).click();
    await page.getByRole('button', { name: 'Save episode' }).click();
    await expect(page.getByText(/^Saved for Sam · /)).toBeVisible();
    const episodes = await storedEpisodes(page);
    expect(episodes).toHaveLength(1);
    expect(episodes[0]).toMatchObject({ hit: true, skill: '' });
  });

  test('a skill takes five taps', async ({ page }) => {
    await radio(page, 'Recess').click();
    await radio(page, 'Unknown').click();
    await page.getByRole('button', { name: 'Used a skill' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Use words' }).click();
    await page.getByRole('button', { name: 'Save episode' }).click();
    await expect(page.getByText(/^Saved for Sam · /)).toBeVisible();
    const episodes = await storedEpisodes(page);
    expect(episodes).toHaveLength(1);
    expect(episodes[0]).toMatchObject({ hit: false, skill: 'Use words' });
  });

  test('arrow keys move the selection without advancing, and Enter advances', async ({ page }) => {
    await radio(page, 'Arrival').focus();
    await page.keyboard.press('ArrowRight');
    await expect(radio(page, 'Whole-group instruction')).toBeChecked();
    await expect(page.getByRole('group', { name: 'What was happening?' })).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('group', { name: 'What happened just before?' })).toBeVisible();
    await expect(page.getByRole('group', { name: 'What was happening?' })).toHaveCount(0);
  });

  test('the step screens pass the accessibility, overflow and target-size checks', async ({
    page,
  }) => {
    await checkScreen(page, 'record-step-1', 390);
    await radio(page, 'Recess').click();
    await checkScreen(page, 'record-step-2', 390);
    await radio(page, 'Unknown').click();
    await checkScreen(page, 'record-step-3', 390);
    await page.getByRole('button', { name: 'Used a skill' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await checkScreen(page, 'record-skill-dialog', 390);
  });
});

test.describe('recording an episode', () => {
  test('Back after moving between steps asks before leaving the screen', async ({
    page,
    context,
  }) => {
    await openApp(page, context, {
      width: 390,
      height: PHONE_HEIGHT,
      students: [sam],
      hash: '#/students/sam',
    });
    await page.getByRole('link', { name: 'Record an episode' }).click();
    await expect(page).toHaveURL(/#\/students\/sam\/record$/);
    await radio(page, 'Recess').click();
    await expect(page.getByRole('group', { name: 'What happened just before?' })).toBeVisible();
    await page.goBack();
    await page.getByRole('button', { name: 'Discard episode' }).click();
    await expect(page).toHaveURL(/#\/students\/sam$/);
  });

  test('a home row opens the record screen for that student', async ({ page, context }) => {
    await openApp(page, context, { width: 1280, students: [sam] });
    await page.getByRole('link', { name: 'Record an episode for Sam' }).click();
    await expect(page).toHaveURL(/#\/students\/sam\/record$/);
  });

  test('a computer shows all three questions with the time line and actions in view', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, {
      width: 1280,
      height: 900,
      students: [sam],
      hash: RECORD,
    });
    for (const name of [
      'What was happening?',
      'What happened just before?',
      'What did the student do?',
    ]) {
      await expect(page.getByRole('group', { name })).toBeVisible();
    }
    for (const locator of [
      page.getByText(UNSET),
      page.getByRole('button', { name: 'Save episode' }),
      page.getByRole('button', { name: 'Clear episode' }),
    ]) {
      await expectInViewport(page, locator, 900);
    }
    await checkScreen(page, 'record-desktop', 1280);
    await page.getByRole('button', { name: 'Used a skill' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await checkScreen(page, 'record-skill-dialog', 1280);
    expectNoNetwork(record);
  });
});
