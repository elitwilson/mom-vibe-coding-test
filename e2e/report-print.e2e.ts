import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { test, expect, type Page } from '@playwright/test';
import type { Episode, Student } from '../src/lib/domain/model.ts';
import { JUST_BEFORE_CODES, SETTING_CODES } from '../src/lib/domain/model.ts';
import { CHART_NOTE, CHART_TITLES, PRINT_TITLE } from '../src/lib/screens/report/report-text.ts';
import { SCREEN_WIDTHS, checkScreen, expectNoNetwork, openApp } from './support/app.ts';
import { pageString, printToPdf, type PrintedPdf } from './support/print.ts';

const OUTPUT_DIR = resolve(import.meta.dirname, '../e2e-output');
const SAMPLE = '#/sample-report';
const LETTER = { width: 612, height: 792 };
const MARGIN_PT = 0.52 * 72;
const HELP_BEFORE = 'If the print window doesn’t open, click Save printable copy.';
const HELP_UNAVAILABLE = 'Printing is unavailable here. Click Save printable copy.';
const CHART_TITLE_LIST = Object.values(CHART_TITLES);
// Letter minus 0.52in margins, as CSS px.
const PRINT_VIEWPORT_WIDTH = 716;

const skills = ['Use words', 'Ask for a break', 'Walk away', 'Count to ten'];
const longEpisodes: Episode[] = Array.from({ length: 96 }, (_, i) => {
  const day = new Date(Date.UTC(2026, 8, 1 + (i % 32)));
  const date = day.toISOString().slice(0, 10);
  const hour = String(8 + (i % 7)).padStart(2, '0');
  const hit = i % 3 !== 1;
  return {
    id: `e${i}`,
    setting: SETTING_CODES[i % SETTING_CODES.length],
    justBefore: JUST_BEFORE_CODES[(i * 3) % JUST_BEFORE_CODES.length],
    hit,
    skill: !hit || i % 2 === 0 ? skills[i % skills.length] : '',
    localDateTime: `${date}T${hour}:${String((i * 7) % 60).padStart(2, '0')}`,
  };
});
const longStudent: Student = {
  id: 'long',
  label: 'Jordan',
  skills,
  episodeDescription: 'Hitting, kicking or pushing another person.',
  episodes: longEpisodes,
};
const LONG = '#/students/long/report';

const printButton = (page: Page) => page.getByRole('button', { name: 'Print report' });
const entriesBox = (page: Page) =>
  page.getByRole('checkbox', { name: 'Include individual entries in print' });
const entriesDetails = (page: Page) => page.locator('details', { hasText: 'Individual entries' });
const helpLine = (page: Page) => page.getByRole('status').nth(1);

/** Items of a page in reading order: top to bottom, then left to right within a line. */
function reading(pdf: PrintedPdf, index: number) {
  return [...pdf.pageText[index]].sort((a, b) => (Math.abs(a.y - b.y) > 2 ? a.y - b.y : a.x - b.x));
}
const readingString = (pdf: PrintedPdf, index: number) =>
  reading(pdf, index)
    .map((i) => i.text)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
function lastLine(pdf: PrintedPdf, index: number): string {
  const items = reading(pdf, index);
  const bottom = items[items.length - 1].y;
  return items
    .filter((i) => Math.abs(i.y - bottom) <= 2)
    .map((i) => i.text)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}
// Glyph runs around punctuation (the typographic apostrophe) arrive split and respaced from the PDF,
// so snippets are compared as letters and digits only.
const letters = (text: string) => text.replace(/[\s\p{P}\p{Lm}\p{Sk}]+/gu, '');
const firstPageWith = (pdf: PrintedPdf, text: string) =>
  Array.from({ length: pdf.pageCount }, (_, i) => i).find((i) =>
    letters(pageString(pdf, i)).includes(letters(text)),
  ) ?? -1;

function expectLetterPages(pdf: PrintedPdf) {
  expect(pdf.pageSizesPt).toHaveLength(pdf.pageCount);
  for (const size of pdf.pageSizesPt) expect(size).toEqual(LETTER);
}

function expectMargins(pdf: PrintedPdf) {
  for (let i = 0; i < pdf.pageCount; i++) {
    const items = pdf.pageText[i];
    expect(Math.min(...items.map((t) => t.x)), `page ${i + 1} left margin`).toBeGreaterThanOrEqual(
      MARGIN_PT - 0.5,
    );
    expect(Math.min(...items.map((t) => t.y)), `page ${i + 1} top margin`).toBeGreaterThanOrEqual(
      MARGIN_PT - 0.5,
    );
  }
  const left = Math.min(...pdf.pageText[0].map((t) => t.x));
  expect(Math.abs(left - MARGIN_PT)).toBeLessThanOrEqual(3);
}

async function chartBlocks(page: Page) {
  return page.$$eval('[data-report-charts] section', (sections) =>
    sections.map((s) => ({
      title: s.querySelector('h2')!.textContent!.trim(),
      paragraphs: Array.from(s.querySelectorAll('p')).map((p) =>
        p.textContent!.replace(/\s+/g, ' ').trim(),
      ),
    })),
  );
}

async function expectBreaksHold(page: Page, pdf: PrintedPdf, headings: string[]) {
  for (const block of await chartBlocks(page)) {
    const titlePage = firstPageWith(pdf, block.title);
    expect(titlePage, `${block.title} printed`).toBeGreaterThanOrEqual(0);
    for (const p of block.paragraphs) {
      expect(
        firstPageWith(pdf, p.slice(0, 40)),
        `${block.title}: start of "${p.slice(0, 20)}"`,
      ).toBe(titlePage);
      expect(firstPageWith(pdf, p.slice(-30)), `${block.title}: end of "${p.slice(-20)}"`).toBe(
        titlePage,
      );
    }
  }
  for (let i = 0; i < pdf.pageCount - 1; i++) {
    const line = lastLine(pdf, i);
    const heading = headings.find((h) => h === line || (line.length > 3 && h.endsWith(line)));
    expect(heading, `page ${i + 1} ends with a heading`).toBeUndefined();
  }
}

test.describe('report paper controls', () => {
  for (const width of SCREEN_WIDTHS) {
    test(`paper controls pass the screen checks at ${width}px`, async ({ page, context }) => {
      const record = await openApp(page, context, { width, hash: SAMPLE });
      await expect(printButton(page)).toBeVisible();
      await expect(entriesBox(page)).not.toBeChecked();
      await checkScreen(page, 'report-paper-controls', width);
      await entriesBox(page).check();
      await expect(entriesBox(page)).toBeChecked();
      await expect(helpLine(page)).toHaveText('');
      await checkScreen(page, 'report-paper-controls-checked', width);
      expectNoNetwork(record);
    });
  }

  test('Print report calls the browser print and explains what to do if no window opens', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, { width: 1280, hash: SAMPLE });
    await page.evaluate(() => {
      (window as unknown as { printCalls: number }).printCalls = 0;
      window.print = () => {
        (window as unknown as { printCalls: number }).printCalls++;
      };
    });
    await printButton(page).click();
    expect(
      await page.evaluate(() => (window as unknown as { printCalls: number }).printCalls),
    ).toBe(1);
    await expect(helpLine(page)).toHaveText(HELP_BEFORE);
    await page.evaluate(() => {
      window.print = () => {
        throw new Error('blocked');
      };
    });
    await printButton(page).click();
    await expect(helpLine(page)).toHaveText(HELP_UNAVAILABLE);
    expectNoNetwork(record);
  });

  test('Print report is disabled when From is after Through', async ({ page, context }) => {
    const record = await openApp(page, context, { width: 1280, hash: SAMPLE });
    await page.getByLabel('From').fill('2026-12-31');
    await page.getByLabel('Through').fill('2026-01-01');
    await expect(printButton(page)).toBeDisabled();
    await expect(entriesBox(page)).toBeEnabled();
    expectNoNetwork(record);
  });
});

test.describe('report on paper', () => {
  for (const width of SCREEN_WIDTHS) {
    test(`print media shows only the report at ${width}px`, async ({ page, context }) => {
      const record = await openApp(page, context, { width, hash: SAMPLE });
      const title = page.getByRole('heading', { level: 1, name: PRINT_TITLE });
      await expect(title).toBeHidden();
      await page.emulateMedia({ media: 'print' });
      await expect(title).toBeVisible();
      const hidden = [
        page.locator('header').first(),
        page.getByRole('heading', { level: 1, name: /^Report for/ }),
        page.getByRole('link', { name: 'Back to students' }),
        page.getByRole('status').first(),
        page.getByRole('status').nth(1),
        page.getByLabel('First name (optional)'),
        page.getByLabel('Last name (optional)'),
        page.getByLabel('From'),
        page.getByLabel('Through'),
        page.getByRole('button', { name: 'Show all dates' }),
        printButton(page),
        entriesBox(page),
        page.locator('summary').first(),
        page.locator('summary').nth(1),
      ];
      for (const el of hidden) await expect(el).toBeHidden();
      const teacherOnly = await page.locator('[data-teacher-only]').all();
      expect(teacherOnly.length).toBeGreaterThan(0);
      for (const el of teacherOnly) await expect(el).toBeHidden();
      expectNoNetwork(record);
    });
  }

  test('prints black on white with the accent only on chart bars', async ({ page, context }) => {
    const record = await openApp(page, context, { width: 1280, hash: SAMPLE });
    await page.emulateMedia({ media: 'print' });
    const result = await page.evaluate(() => {
      const ok = (bg: string) => bg === 'rgba(0, 0, 0, 0)' || bg === 'rgb(255, 255, 255)';
      const offenders: string[] = [];
      const root = document.querySelector('[data-print-root]')!;
      for (const el of [root, ...root.querySelectorAll('*')]) {
        if (el.getClientRects().length === 0) continue;
        const s = getComputedStyle(el);
        if (s.color !== 'rgb(0, 0, 0)') offenders.push(`${el.tagName} color ${s.color}`);
        if (!ok(s.backgroundColor)) offenders.push(`${el.tagName} background ${s.backgroundColor}`);
        for (const side of ['Top', 'Right', 'Bottom', 'Left'] as const) {
          const w = parseFloat(s[`border${side}Width`]);
          if (w > 0 && s[`border${side}Color`] !== 'rgb(0, 0, 0)') {
            offenders.push(`${el.tagName} border-${side} ${s[`border${side}Color`]}`);
          }
        }
      }
      const bars = [...root.querySelectorAll('[data-chart-bar]')].map((b) => ({
        fill: getComputedStyle(b).fill,
        exact: getComputedStyle(b.closest('svg')!).getPropertyValue('print-color-adjust'),
      }));
      const tracks = [...root.querySelectorAll('[data-chart-track]')].map((t) => ({
        fill: getComputedStyle(t).fill,
        stroke: getComputedStyle(t).stroke,
      }));
      return { offenders, bars, tracks };
    });
    expect(result.offenders).toEqual([]);
    expect(result.bars.length).toBeGreaterThan(0);
    for (const bar of result.bars) {
      expect(bar).toEqual({ fill: 'rgb(31, 107, 67)', exact: 'exact' });
    }
    expect(result.tracks.length).toBeGreaterThan(0);
    for (const track of result.tracks) {
      expect(track).toEqual({ fill: 'rgb(255, 255, 255)', stroke: 'rgb(0, 0, 0)' });
    }
    // WCAG relative luminance of the bar colour against white.
    const lum = [31, 107, 67]
      .map((c) => c / 255)
      .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      .reduce((sum, c, i) => sum + c * [0.2126, 0.7152, 0.0722][i], 0);
    expect(1.05 / (lum + 0.05)).toBeGreaterThanOrEqual(3);
    expectNoNetwork(record);
  });

  test('saves a greyscale render of the print layout', async ({ page, context }) => {
    const record = await openApp(page, context, { width: 1280, hash: SAMPLE });
    await page.setViewportSize({ width: PRINT_VIEWPORT_WIDTH, height: 900 });
    await entriesBox(page).check();
    await page.emulateMedia({ media: 'print' });
    await page.evaluate(() => (document.documentElement.style.filter = 'grayscale(1)'));
    mkdirSync(OUTPUT_DIR, { recursive: true });
    await page.screenshot({
      path: resolve(OUTPUT_DIR, 'report-print-greyscale.png'),
      fullPage: true,
    });
    expectNoNetwork(record);
  });

  test('does not clip, scale or transform anything in the print root', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, {
      width: 1280,
      hash: LONG,
      students: [longStudent],
    });
    await page.setViewportSize({ width: PRINT_VIEWPORT_WIDTH, height: 900 });
    await entriesBox(page).check();
    await page.emulateMedia({ media: 'print' });
    const problems = await page.evaluate(() => {
      const out: string[] = [];
      const root = document.querySelector('[data-print-root]')!;
      for (const el of [root, ...root.querySelectorAll('*')]) {
        if (el.getClientRects().length === 0) continue;
        // Screen-reader-only text (the table captions) is clipped on purpose.
        const box = el.getBoundingClientRect();
        if (box.width <= 1 && box.height <= 1) continue;
        const s = getComputedStyle(el);
        const clips = s.overflowX !== 'visible' || s.overflowY !== 'visible';
        if (clips && el.scrollWidth > el.clientWidth + 1) out.push(`${el.tagName} clips`);
        if (s.transform !== 'none') out.push(`${el.tagName} transform ${s.transform}`);
        if (s.zoom !== '1') out.push(`${el.tagName} zoom ${s.zoom}`);
      }
      return out;
    });
    expect(problems).toEqual([]);
    expectNoNetwork(record);
  });

  test('keeps table rows and chart blocks whole under print media', async ({ page, context }) => {
    const record = await openApp(page, context, {
      width: 1280,
      hash: LONG,
      students: [longStudent],
    });
    await entriesBox(page).check();
    await page.emulateMedia({ media: 'print' });
    const breaks = await page.evaluate(() => ({
      rows: [...document.querySelectorAll('[data-print-root] tr')].map(
        (r) => getComputedStyle(r).breakInside,
      ),
      charts: [...document.querySelectorAll('[data-report-charts] section')].map(
        (s) => getComputedStyle(s).breakInside,
      ),
    }));
    expect(breaks.rows.length).toBeGreaterThan(0);
    expect(breaks.charts).toHaveLength(4);
    for (const value of [...breaks.rows, ...breaks.charts]) expect(value).toBe('avoid');
    expectNoNetwork(record);
  });
});

test.describe('report PDF', () => {
  test('sample report prints on two pages with the four charts in an equal two-by-two grid on the second', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, { width: 1280, hash: SAMPLE });
    const pdf = await printToPdf(page);
    expectLetterPages(pdf);
    expect(pdf.pageCount).toBe(2);
    expect(letters(pageString(pdf, 0))).toContain(letters('Pretend student · Summary'));
    for (const title of CHART_TITLE_LIST) {
      expect(firstPageWith(pdf, title), `${title} is on page 2`).toBe(1);
    }
    // Titles of the left column share an x position, as do the right column's.
    const titleX = (title: string) => pdf.pageText[1].find((t) => t.text === title)!.x;
    expect(titleX(CHART_TITLES.setting)).toBeCloseTo(titleX(CHART_TITLES.day), 0);
    expect(titleX(CHART_TITLES.before)).toBeCloseTo(titleX(CHART_TITLES.time), 0);
    expect(titleX(CHART_TITLES.time)).toBeGreaterThan(titleX(CHART_TITLES.day) + 100);

    await page.setViewportSize({ width: PRINT_VIEWPORT_WIDTH, height: 900 });
    await page.emulateMedia({ media: 'print' });
    const widths = await page.$$eval('[data-report-charts] section', (sections) =>
      sections.map((s) => Math.round(s.getBoundingClientRect().width)),
    );
    expect(widths).toHaveLength(4);
    expect(new Set(widths).size, `chart widths ${widths.join(', ')}`).toBe(1);
    expectNoNetwork(record);
  });

  test('sample prints the family report without teacher material or the appendix', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, { width: 1280, hash: SAMPLE });
    mkdirSync(OUTPUT_DIR, { recursive: true });
    const pdf = await printToPdf(page, resolve(OUTPUT_DIR, 'report-sample.pdf'));
    expectLetterPages(pdf);

    expect(readingString(pdf, 0).startsWith(PRINT_TITLE)).toBe(true);
    const text = Array.from({ length: pdf.pageCount }, (_, i) => readingString(pdf, i)).join(' ');
    const expectedOrder = [
      PRINT_TITLE,
      'Pretend student · Summary',
      'Skills Pretend student is working on',
      CHART_NOTE,
      ...CHART_TITLE_LIST,
    ];
    let from = 0;
    for (const heading of expectedOrder) {
      const at = text.indexOf(heading, from);
      expect(at, `"${heading}" in order`).toBeGreaterThanOrEqual(from);
      from = at + heading.length;
    }

    const all = Array.from({ length: pdf.pageCount }, (_, i) => pageString(pdf, i)).join(' ');
    for (const absent of [
      'What to try next week',
      'Only you see this',
      'Recess · Waiting for a turn appeared in',
      'Setting and what happened just before',
      'Individual entries',
      'Episode details',
      'Print report',
      'Show all dates',
    ]) {
      expect(all, `"${absent}" is not printed`).not.toContain(absent);
    }

    await expectBreaksHold(page, pdf, [
      'Pretend student · Summary',
      'Skills Pretend student is working on',
      ...CHART_TITLE_LIST,
    ]);
    expectMargins(pdf);
    expectNoNetwork(record);
  });

  for (const width of SCREEN_WIDTHS) {
    test(`sample appendix starts a new page after the charts at ${width}px`, async ({
      page,
      context,
    }) => {
      const record = await openApp(page, context, { width, hash: SAMPLE });
      const opened = width === 1280;
      if (opened) await entriesDetails(page).locator('summary').click();
      await entriesBox(page).check();
      mkdirSync(OUTPUT_DIR, { recursive: true });
      const pdf = await printToPdf(
        page,
        resolve(OUTPUT_DIR, `report-sample-appendix-${width}.pdf`),
      );
      expectLetterPages(pdf);

      const heading = 'Episode details · Pretend student';
      const headingPage = firstPageWith(pdf, heading);
      expect(headingPage).toBeGreaterThan(firstPageWith(pdf, CHART_TITLES.before));
      expect(readingString(pdf, headingPage).startsWith(heading)).toBe(true);
      expect(pageString(pdf, headingPage)).toContain('Replacement skill');

      const rows = await page.$$eval('[data-report-appendix] tbody tr', (trs) =>
        trs.map((tr) => [...tr.querySelectorAll('td')].map((td) => td.textContent!.trim())),
      );
      expect(rows).toHaveLength(8);
      const appendixText = Array.from({ length: pdf.pageCount - headingPage }, (_, i) =>
        pageString(pdf, headingPage + i),
      ).join(' ');
      for (const row of rows) {
        for (const cell of row.filter(Boolean)) expect(appendixText).toContain(cell);
      }

      expect(await entriesDetails(page).evaluate((d) => (d as HTMLDetailsElement).open)).toBe(
        opened,
      );
      expectNoNetwork(record);
    });
  }

  test('long report paginates its appendix with repeated headers and whole rows', async ({
    page,
    context,
  }) => {
    const record = await openApp(page, context, {
      width: 1280,
      hash: LONG,
      students: [longStudent],
    });
    await entriesBox(page).check();
    mkdirSync(OUTPUT_DIR, { recursive: true });
    const pdf = await printToPdf(page, resolve(OUTPUT_DIR, 'report-long.pdf'));
    expectLetterPages(pdf);

    const heading = 'Episode details · Jordan';
    const headingPage = firstPageWith(pdf, heading);
    expect(headingPage).toBeGreaterThanOrEqual(0);
    const appendixPages = pdf.pageCount - headingPage;
    expect(appendixPages).toBeGreaterThanOrEqual(2);
    for (let i = headingPage; i < pdf.pageCount; i++) {
      expect(pageString(pdf, i), `page ${i + 1} header`).toContain('Replacement skill');
      const dates = pdf.pageText[i].filter((t) => /^[A-Z][a-z]{2} \d{1,2},/.test(t.text));
      const header = pdf.pageText[i].find((t) => t.text.startsWith('Replacement'))!;
      expect(dates.length, `page ${i + 1} has rows`).toBeGreaterThan(0);
      expect(header.y, `page ${i + 1} header above its first row`).toBeLessThan(
        Math.min(...dates.map((t) => t.y)),
      );
    }

    await expectBreaksHold(page, pdf, [
      'Jordan · Summary',
      'Skills Jordan is working on',
      ...CHART_TITLE_LIST,
      heading,
    ]);
    expectMargins(pdf);
    expectNoNetwork(record);
  });
});
