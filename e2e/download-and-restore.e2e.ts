import { test, expect, type Page } from '@playwright/test';
import { exportStudentCsv, studentCsvFilename } from '../src/lib/domain/csv.ts';
import type { Episode, Student } from '../src/lib/domain/model.ts';
import { SCREEN_WIDTHS, checkScreen, expectNoNetwork, openApp } from './support/app.ts';
import { downloadFrom } from './support/download.ts';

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

const sam: Student = {
  id: 'sam',
  label: 'Sam',
  skills: ['Use words'],
  episodeDescription: 'd',
  episodes: [episode('e1', '20')],
};
const empty: Student = { ...sam, id: 'zed', label: 'Zed Z', episodes: [] };

const NOTE =
  "The download includes recorded episodes, the teaching skills you've saved for this student, and the episode description from their staff recording sheet.";

const SAVED = (name: string) =>
  `Saved as ${name}. Your browser usually puts downloads in your Downloads folder.`;

async function chooseFile(page: Page, text: string) {
  const chooser = page.waitForEvent('filechooser');
  await page.getByRole('button', { name: 'Restore from a downloaded file' }).click();
  await (
    await chooser
  ).setFiles({
    name: 'log.csv',
    mimeType: 'text/csv',
    buffer: Buffer.from(text, 'utf-8'),
  });
}

test.describe('downloading a log', () => {
  test('from a row More menu saves the CSV and names the file', async ({ page, context }) => {
    const record = await openApp(page, context, { width: 1280, students: [sam, empty] });
    const got = await downloadFrom(page, async () => {
      await page.getByRole('button', { name: 'More actions for Sam' }).click();
      await page.getByRole('menuitem', { name: 'Download log for Excel (.csv)' }).click();
    });
    expect(got.name).toBe(studentCsvFilename('Sam'));
    expect(got.text).toBe(exportStudentCsv(sam));
    await expect(page.getByText(SAVED(got.name))).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: SAVED(got.name) })).toContainText(NOTE);
    expectNoNetwork(record);
  });

  test('from the Student page saves the CSV and names the file', async ({ page, context }) => {
    await openApp(page, context, { width: 390, students: [sam], hash: '#/students/sam' });
    const got = await downloadFrom(page, () =>
      page.getByRole('button', { name: 'Download log for Excel (.csv)' }).click(),
    );
    expect(got.name).toBe(studentCsvFilename('Sam'));
    expect(got.text).toBe(exportStudentCsv(sam));
    await expect(page.getByText(SAVED(got.name))).toBeVisible();
  });

  test('for a student with no episodes holds their label and skills', async ({ page, context }) => {
    await openApp(page, context, { width: 1280, students: [empty] });
    const got = await downloadFrom(page, async () => {
      await page.getByRole('button', { name: 'More actions for Zed Z' }).click();
      await page.getByRole('menuitem', { name: 'Download log for Excel (.csv)' }).click();
    });
    expect(got.text).toContain('Zed Z');
    expect(got.text).toContain('Use words');
  });
});

test.describe('restoring from a downloaded file', () => {
  test('adds a student the device does not have', async ({ page, context }) => {
    const record = await openApp(page, context, { width: 1280 });
    await chooseFile(page, exportStudentCsv({ ...sam, id: 'fresh', label: 'Fresh' }));
    await expect(page.getByText('Fresh added.')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Fresh', exact: true })).toBeVisible();
    expectNoNetwork(record);
  });

  test('shows the plain-language error for a file that is not a log and changes nothing', async ({
    page,
    context,
  }) => {
    await openApp(page, context, { width: 1280, students: [sam] });
    await chooseFile(page, 'hello,world');
    await expect(page.getByText('Choose a log downloaded from Safe Hands Log.')).toBeVisible();
    await expect(page.getByRole('link', { name: /^Record an episode for / })).toHaveCount(1);
  });

  for (const width of SCREEN_WIDTHS) {
    test(`asks before replacing, at ${width}px`, async ({ page, context }) => {
      const record = await openApp(page, context, { width, students: [sam] });
      const incoming = { ...sam, episodes: [episode('e1', '20'), episode('e2', '21')] };
      await chooseFile(page, exportStudentCsv(incoming));
      await expect(page.getByRole('dialog', { name: 'Replace Sam?' })).toBeVisible();
      await checkScreen(page, 'restore-replace-dialog', width);

      await page.getByRole('button', { name: 'Cancel' }).click();
      await expect(page.getByText('1 episode', { exact: true })).toBeVisible();

      await chooseFile(page, exportStudentCsv(incoming));
      await page.getByRole('button', { name: 'Replace Sam' }).click();
      await expect(page.getByText('Sam restored from the downloaded file.')).toBeVisible();
      await expect(page.getByText('2 episodes', { exact: true })).toBeVisible();
      expectNoNetwork(record);
    });

    test(`asks for a different label on a clash, at ${width}px`, async ({ page, context }) => {
      const record = await openApp(page, context, { width, students: [sam] });
      await chooseFile(page, exportStudentCsv({ ...sam, id: 'other', label: 'SAM' }));
      await expect(page.getByRole('dialog', { name: 'Choose a different label' })).toBeVisible();
      await checkScreen(page, 'restore-label-dialog', width);

      await page.getByRole('button', { name: 'Restore', exact: true }).click();
      await expect(page.getByText('Enter a different student label.')).toBeVisible();

      await page
        .getByRole('dialog', { name: 'Choose a different label' })
        .getByLabel('New student label')
        .fill('Sam Two');
      await page.getByRole('button', { name: 'Restore', exact: true }).click();
      await expect(page.getByText('Sam Two added.')).toBeVisible();
      await expect(page.getByRole('link', { name: 'Sam Two', exact: true })).toBeVisible();
      expectNoNetwork(record);
    });
  }
});
