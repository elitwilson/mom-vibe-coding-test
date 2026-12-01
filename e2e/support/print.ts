import type { Page } from '@playwright/test';

export interface PrintedPdf {
  pageCount: number;
  pageSizesPt: { width: number; height: number }[];
}

/**
 * Prints the current page to PDF (Chromium print media, CSS page size honoured) and reads its pages.
 * Chromium's PDF writer leaves page dictionaries uncompressed, so they can be read as text.
 * Pass `savePath` to keep the PDF for a human to look at.
 */
export async function printToPdf(
  page: Page,
  savePath?: string,
  options?: { printBackground?: boolean },
): Promise<PrintedPdf> {
  const buffer = await page.pdf({
    format: 'Letter',
    preferCSSPageSize: true,
    printBackground: options?.printBackground ?? false,
    path: savePath,
  });
  const text = buffer.toString('latin1');
  const marker = /\/Type\s*\/Page(?![a-zA-Z])/g;
  const starts = [...text.matchAll(marker)].map((m) => m.index);
  const pageSizesPt = starts.map((start, i) => {
    const slice = text.slice(start, starts[i + 1] ?? start + 500);
    const box = /\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/.exec(slice);
    return { width: Number(box?.[1]), height: Number(box?.[2]) };
  });
  return { pageCount: starts.length, pageSizesPt };
}
