import { expect, type Page } from '@playwright/test';
import { CHART_TITLES } from '../../src/lib/screens/report/report-text.ts';
import { pageString, type PrintedPdf } from './print.ts';

const LETTER = { width: 612, height: 792 };
const MARGIN_PT = 0.52 * 72;
const CHART_TITLE_LIST = Object.values(CHART_TITLES);

/** All pages' text in PDF content order, joined by a space with whitespace collapsed. */
export function paperText(pdf: PrintedPdf): string {
  return Array.from({ length: pdf.pageCount }, (_, i) => pageString(pdf, i))
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Items of a page in reading order: top to bottom, then left to right within a line. */
function reading(pdf: PrintedPdf, index: number) {
  return [...pdf.pageText[index]].sort((a, b) => (Math.abs(a.y - b.y) > 2 ? a.y - b.y : a.x - b.x));
}

export const readingString = (pdf: PrintedPdf, index: number) =>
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
export const letters = (text: string) => text.replace(/[\s\p{P}\p{Lm}\p{Sk}]+/gu, '');

export const firstPageWith = (pdf: PrintedPdf, text: string) =>
  Array.from({ length: pdf.pageCount }, (_, i) => i).find((i) =>
    letters(pageString(pdf, i)).includes(letters(text)),
  ) ?? -1;

export function expectLetterPages(pdf: PrintedPdf) {
  expect(pdf.pageSizesPt).toHaveLength(pdf.pageCount);
  for (const size of pdf.pageSizesPt) expect(size).toEqual(LETTER);
}

export function expectMargins(pdf: PrintedPdf) {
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

/** Each chart's title and purpose share a page, and no page ends on a heading. */
export async function expectBreaksHold(page: Page, pdf: PrintedPdf, headings: string[]) {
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

/**
 * The letter-page proofs every printed report must pass, whether it is printed from the app or
 * from a saved copy. `page` is the page the PDF was printed from; `name` is the name in the summary.
 */
export async function expectReportPaperProofs(
  pdf: PrintedPdf,
  page: Page,
  options: { appendix: boolean; name: string },
) {
  const { appendix, name } = options;
  expectLetterPages(pdf);
  expectMargins(pdf);

  const text = paperText(pdf);
  const absent = [
    'What to try next week',
    'Only you see this',
    'Setting and what happened just before',
    'Individual entries',
    'Print report',
    'Show all dates',
  ];
  if (!appendix) absent.push('Episode details');
  for (const phrase of absent) expect(text, `"${phrase}" is not printed`).not.toContain(phrase);

  const headings = [`${name} · Summary`, `Skills ${name} is working on`, ...CHART_TITLE_LIST];
  if (appendix) {
    const heading = `Episode details · ${name}`;
    const headingPage = firstPageWith(pdf, heading);
    expect(headingPage, 'appendix heading printed').toBeGreaterThan(
      firstPageWith(pdf, CHART_TITLES.before),
    );
    expect(readingString(pdf, headingPage).startsWith(heading), 'appendix is topmost').toBe(true);
    for (let i = headingPage; i < pdf.pageCount; i++) {
      expect(pageString(pdf, i), `page ${i + 1} header`).toContain('Replacement skill');
      const dates = pdf.pageText[i].filter((t) => /^[A-Z][a-z]{2} \d{1,2},/.test(t.text));
      const header = pdf.pageText[i].find((t) => t.text.startsWith('Replacement'))!;
      expect(dates.length, `page ${i + 1} has rows`).toBeGreaterThan(0);
      expect(header.y, `page ${i + 1} header above its first row`).toBeLessThan(
        Math.min(...dates.map((t) => t.y)),
      );
    }
    headings.push(heading);
  }
  await expectBreaksHold(page, pdf, headings);
}
