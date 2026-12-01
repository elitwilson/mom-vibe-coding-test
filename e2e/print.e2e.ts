import { test, expect } from '@playwright/test';
import { printToPdf } from './support/print.ts';

const LETTER_PORTRAIT = { width: 612, height: 792 };

test.describe('printToPdf', () => {
  test('reports one letter-portrait page for content shorter than a page', async ({ page }) => {
    await page.setContent('<body style="margin:0"><div style="height:1in">short</div></body>');
    const pdf = await printToPdf(page);
    expect(pdf.pageCount).toBe(1);
    expect(pdf.pageSizesPt).toEqual([LETTER_PORTRAIT]);
  });

  test('reports more than one page for content taller than a page', async ({ page }) => {
    await page.setContent('<body style="margin:0"><div style="height:30in">tall</div></body>');
    const pdf = await printToPdf(page);
    expect(pdf.pageCount).toBeGreaterThan(1);
    expect(pdf.pageSizesPt).toHaveLength(pdf.pageCount);
    for (const size of pdf.pageSizesPt) expect(size).toEqual(LETTER_PORTRAIT);
  });
});
