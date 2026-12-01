import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import type { Episode, Student } from '../src/lib/domain/model.ts';
import { STORAGE_KEY } from '../src/lib/domain/storage.ts';
import { CHART_TITLES } from '../src/lib/screens/report/report-text.ts';
import { SCREEN_WIDTHS, checkScreen, expectNoNetwork, openApp } from './support/app.ts';
import { pageString, printToPdf, type PrintedPdf } from './support/print.ts';

const OUTPUT_DIR = resolve(import.meta.dirname, '../e2e-output');
const SAMPLE = '#/sample-report';
const REAL_REPORT = '#/students/s1/report';
const PLACEHOLDER = 'Type comments to share with the family';
const LONG_WORD = 'Supercalifragilisticexpialidocious'.repeat(2);
const COMMENT = `Great week.\nUsed words at recess twice.\n${LONG_WORD}`;

function episode(id: string, localDateTime: string, hit: boolean, skill = ''): Episode {
  return { id, setting: 'recess', justBefore: 'D', hit, skill, localDateTime };
}
const sam: Student = {
  id: 's1',
  label: 'Sam',
  skills: ['Use words'],
  episodeDescription: 'd',
  episodes: [
    episode('1', '2026-11-16T09:05', true),
    episode('2', '2026-11-17T09:30', false, 'Use words'),
    episode('3', '2026-11-18T13:45', true, 'Use words'),
  ],
};

const commentsBox = (page: Page) =>
  page.getByRole('checkbox', { name: 'Include teacher comments' });
const entriesBox = (page: Page) =>
  page.getByRole('checkbox', { name: 'Include individual entries in print' });
const field = (page: Page) => page.getByRole('textbox', { name: 'Teacher comments' });
const heading = (page: Page) => page.getByRole('heading', { level: 2, name: 'Teacher comments' });
const allText = (pdf: PrintedPdf) =>
  Array.from({ length: pdf.pageCount }, (_, i) => pageString(pdf, i)).join(' ');
const sorted = (pdf: PrintedPdf, i: number) =>
  [...pdf.pageText[i]].sort((a, b) => (Math.abs(a.y - b.y) > 2 ? a.y - b.y : a.x - b.x));
const sortedString = (pdf: PrintedPdf, i: number) =>
  sorted(pdf, i)
    .map((t) => t.text)
    .join(' ')
    .replace(/\s+/g, ' ');
const joinedInOrder = (pdf: PrintedPdf) =>
  Array.from({ length: pdf.pageCount }, (_, i) => sortedString(pdf, i)).join(' ');
function expectInOrder(text: string, parts: string[]) {
  let from = 0;
  for (const part of parts) {
    const at = text.indexOf(part, from);
    expect(at, `"${part}" in order`).toBeGreaterThanOrEqual(from);
    from = at + part.length;
  }
}

test.describe('teacher comments option', () => {
  test('starts unchecked on the sample and on a real report, and resets after leaving the screen', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, {
      width: 1280,
      hash: SAMPLE,
      students: [sam],
    });
    await expect(commentsBox(page)).not.toBeChecked();
    await expect(heading(page)).toHaveCount(0);
    await page.goto(page.url().split('#')[0] + REAL_REPORT);
    await expect(commentsBox(page)).not.toBeChecked();
    await expect(heading(page)).toHaveCount(0);
    await commentsBox(page).check();
    await field(page).fill('Remember this');
    await page.goto(page.url().split('#')[0] + '#/students/s1');
    await page.goto(page.url().split('#')[0] + REAL_REPORT);
    await expect(commentsBox(page)).not.toBeChecked();
    await commentsBox(page).check();
    await expect(field(page)).toHaveValue('');
    expectNoNetwork(record);
  });

  test('checking it moves focus into the comments field on the sample', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, { width: 1280, hash: SAMPLE });
    await commentsBox(page).click();
    await expect(field(page)).toBeFocused();
    expectNoNetwork(record);
  });

  for (const width of SCREEN_WIDTHS) {
    test(`blank and typed comments pass the screen checks at ${width}px`, async ({
      page,
      context,
    }) => {
      const record = await openApp(page, context, { width, hash: SAMPLE });
      await commentsBox(page).check();
      await checkScreen(page, 'report-comments-blank', width);
      await field(page).fill(COMMENT);
      await expect(page.locator('[data-comment-text]')).toBeVisible();
      await checkScreen(page, 'report-comments-text', width);
      expectNoNetwork(record);
    });
  }
});

test.describe('teacher comments on paper', () => {
  test('a blank comment prints a heading and three black ruled lines with no field', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, { width: 1280, hash: SAMPLE });
    await commentsBox(page).check();
    await page.emulateMedia({ media: 'print' });
    await expect(heading(page)).toBeVisible();
    await expect(field(page)).toBeHidden();
    const lines = page.locator('[data-comment-line]');
    await expect(lines).toHaveCount(3);
    for (const line of await lines.all()) {
      await expect(line).toBeVisible();
      const style = await line.evaluate((el) => {
        const s = getComputedStyle(el);
        return { height: parseFloat(s.height), border: s.borderBottom };
      });
      expect(style.height).toBeGreaterThan(0);
      expect(style.border).toBe('1px solid rgb(0, 0, 0)');
    }
    expect(
      await page
        .locator('[data-report-comments]')
        .evaluate((el) => getComputedStyle(el).borderTopWidth),
    ).toBe('0px');
    expectNoNetwork(record);
  });

  test('a typed comment prints as black pre-wrapped text with no lines', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, { width: 1280, hash: SAMPLE });
    await commentsBox(page).check();
    await field(page).fill(COMMENT);
    await page.emulateMedia({ media: 'print' });
    const text = page.locator('[data-comment-text]');
    await expect(text).toBeVisible();
    expect(
      await text.evaluate((el) => {
        const s = getComputedStyle(el);
        return { whiteSpace: s.whiteSpace, color: s.color };
      }),
    ).toEqual({ whiteSpace: 'pre-wrap', color: 'rgb(0, 0, 0)' });
    await expect(page.locator('[data-comment-line]')).toHaveCount(0);
    expectNoNetwork(record);
  });
});

test.describe('teacher comments in the PDF', () => {
  test('a typed comment prints after the charts and before the appendix, keeping its line break', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, { width: 1280, hash: SAMPLE });
    await commentsBox(page).check();
    await entriesBox(page).check();
    await field(page).fill('Great week.\nUsed words at recess twice.');
    mkdirSync(OUTPUT_DIR, { recursive: true });
    const pdf = await printToPdf(page, resolve(OUTPUT_DIR, 'report-comments-text.pdf'));
    expectInOrder(joinedInOrder(pdf), [
      CHART_TITLES.before,
      'Teacher comments',
      'Great week.',
      'Episode details · Pretend student',
    ]);
    const items = pdf.pageText.flat();
    const one = items.find((t) => t.text.includes('Great week.'))!;
    const two = items.find((t) => t.text.includes('Used words at recess twice.'))!;
    expect(Math.abs(two.y - one.y)).toBeGreaterThan(2);
    const text = allText(pdf);
    expect(text).not.toContain(PLACEHOLDER);
    expect(text).not.toContain('Include teacher comments');
    expectNoNetwork(record);
  });

  test('a blank comment leaves room for three write-on lines below the heading', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, { width: 1280, hash: SAMPLE });
    await commentsBox(page).check();
    const pdf = await printToPdf(page, resolve(OUTPUT_DIR, 'report-comments-blank.pdf'));
    expectInOrder(joinedInOrder(pdf), [CHART_TITLES.before, 'Teacher comments']);
    for (let i = 0; i < pdf.pageCount; i++) {
      const items = sorted(pdf, i);
      const at = items.findIndex((t) => t.text === 'Teacher comments');
      if (at < 0) continue;
      const next = items.slice(at + 1).find((t) => t.y > items[at].y + 2);
      if (next) expect(next.y - items[at].y).toBeGreaterThanOrEqual(40);
    }
    expectNoNetwork(record);
  });

  test('nothing about comments prints while the option is unchecked', async ({ page, context }) => {
    const record = await openApp(page, context, { width: 1280, hash: SAMPLE });
    const text = allText(await printToPdf(page));
    expect(text).not.toContain('Teacher comments');
    expect(text).not.toContain(PLACEHOLDER);
    expectNoNetwork(record);
  });

  test('a long comment keeps its heading with its first line and prints every line once inside the margins', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, { width: 1280, hash: SAMPLE });
    await commentsBox(page).check();
    const lines = Array.from({ length: 40 }, (_, i) => `Comment line ${i + 1}`);
    await field(page).fill(lines.join('\n'));
    const pdf = await printToPdf(page, resolve(OUTPUT_DIR, 'report-comments-long.pdf'));
    const pageOf = (needle: string) =>
      Array.from({ length: pdf.pageCount }, (_, i) => i).filter((i) =>
        pdf.pageText[i].some((t) => t.text.includes(needle)),
      );
    const headingPage = pageOf('Teacher comments')[0];
    expect(
      pdf.pageText[headingPage].some((t) => /^Comment line 1$/.test(t.text.trim())),
      'heading shares a page with the first line',
    ).toBe(true);
    for (let i = 0; i < pdf.pageCount - 1; i++) {
      const last = sorted(pdf, i).at(-1)!;
      expect(last.text, `page ${i + 1} does not end on the heading`).not.toBe('Teacher comments');
    }
    for (const line of lines) {
      const count = pdf.pageText.flat().filter((t) => t.text.trim() === line).length;
      expect(count, line).toBe(1);
    }
    for (let i = 0; i < pdf.pageCount; i++) {
      expect(Math.min(...pdf.pageText[i].map((t) => t.x))).toBeGreaterThanOrEqual(37);
      expect(Math.min(...pdf.pageText[i].map((t) => t.y))).toBeGreaterThanOrEqual(37);
    }
    expectNoNetwork(record);
  });
});

test.describe('teacher comments are never stored', () => {
  test('typing a comment leaves storage, the address and the console untouched', async ({
    page,
    context,
  }) => {
    const secret = 'Private note 7Q';
    const messages: string[] = [];
    page.on('console', (m) => messages.push(m.text()));
    const record = await openApp(page, context, {
      width: 1280,
      hash: REAL_REPORT,
      students: [sam],
    });
    const snapshot = () => page.evaluate(() => Object.fromEntries(Object.entries(localStorage)));
    const before = await snapshot();
    expect(Object.keys(before)).toContain(STORAGE_KEY);
    await commentsBox(page).check();
    await field(page).fill(secret);
    await expect(page.locator('[data-comment-text]')).toHaveText(secret);
    expect(await page.evaluate(() => location.hash)).toBe(REAL_REPORT);
    await page.goto(page.url().split('#')[0] + '#/students/s1');
    expect(await snapshot()).toEqual(before);
    expect(messages.filter((m) => m.includes(secret))).toEqual([]);
    expectNoNetwork(record);
  });
});
