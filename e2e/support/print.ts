import type { Page } from '@playwright/test';

import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';

/** One run of text, in points, with `y` measured from the top of the page. */
export interface PdfTextItem {
  text: string;
  x: number;
  y: number;
}

export interface PrintedPdf {
  pageCount: number;
  pageSizesPt: { width: number; height: number }[];
  /** Per page, in pdf.js content order. */
  pageText: PdfTextItem[][];
}

/** A page's text as one string: items joined by a space, whitespace collapsed. */
export function pageString(pdf: PrintedPdf, index: number): string {
  return pdf.pageText[index]
    .map((item) => item.text)
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();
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
    // A page's dictionary ends at its own endobj; a fixed window misses MediaBox on pages with long font lists.
    const end = text.indexOf('endobj', start);
    const slice = text.slice(start, end === -1 ? (starts[i + 1] ?? text.length) : end);
    const box = /\/MediaBox\s*\[\s*0\s+0\s+([\d.]+)\s+([\d.]+)\s*\]/.exec(slice);
    return { width: Number(box?.[1]), height: Number(box?.[2]) };
  });
  return { pageCount: starts.length, pageSizesPt, pageText: await readPageText(buffer) };
}

async function readPageText(buffer: Buffer): Promise<PdfTextItem[][]> {
  const task = getDocument({ data: new Uint8Array(buffer) });
  const doc = await task.promise;
  const pages: PdfTextItem[][] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const height = page.view[3] - page.view[1];
    const content = await page.getTextContent();
    pages.push(
      content.items.flatMap((item) =>
        'str' in item && item.str.trim() !== ''
          ? [{ text: item.str, x: item.transform[4], y: height - item.transform[5] }]
          : [],
      ),
    );
  }
  await task.destroy();
  return pages;
}
