import { test, expect } from '@playwright/test';
import { mkdtempSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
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

  test('prints background colours only when printBackground is requested', async ({ page }) => {
    await page.setContent(
      '<body style="margin:0"><div style="height:5in;background:#1f6b43">filled</div></body>',
    );
    const dir = mkdtempSync(join(tmpdir(), 'print-bg-'));
    try {
      const plain = join(dir, 'plain.pdf');
      const filled = join(dir, 'filled.pdf');
      await printToPdf(page, plain);
      await printToPdf(page, filled, { printBackground: true });
      expect(statSync(filled).size).toBeGreaterThan(statSync(plain).size);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
