import { printableDocumentHtml, printableReportFilename } from '../domain/printable-report';
import { downloadFile } from './download';

/**
 * The report's paper content as markup: teacher-only and screen-only parts are removed and
 * paper-only parts are revealed by dropping their marker. The print root keeps its own
 * attributes, so the app's static print CSS applies to the copy unchanged.
 */
export function printableReportHtml(root: Element): string {
  const clone = root.cloneNode(true) as Element;
  clone.querySelectorAll('[data-teacher-only], [data-screen-only]').forEach((el) => el.remove());
  clone
    .querySelectorAll('[data-paper-only]')
    .forEach((el) => el.removeAttribute('data-paper-only'));
  return clone.outerHTML;
}

// Reads <style> text rather than document.styleSheets: some engines drop at-rules such as @page there.
export function documentCss(doc: Document = document): string {
  return Array.from(doc.head.querySelectorAll('style'))
    .map((style) => style.textContent ?? '')
    .join('\n');
}

/** Downloads the printable copy of the report and returns its filename. */
export function downloadPrintableCopy(root: Element, label: string, now?: Date): string {
  const filename = printableReportFilename(label, now);
  downloadFile(
    printableDocumentHtml(documentCss(), printableReportHtml(root)),
    'text/html;charset=utf-8',
    filename,
  );
  return filename;
}
