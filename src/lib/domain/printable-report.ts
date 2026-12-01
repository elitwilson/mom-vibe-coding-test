import { filenameLabel, localDateStamp } from './csv';

export const PRINTABLE_TITLE = 'Safe Hands Log · Printable report';
export const PRINTABLE_HINT = 'To print, press Ctrl+P on Windows or Command+P on a Mac.';

// No script-src: even markup that slipped past the clone could not run.
export const PRINTABLE_COPY_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'";

export function printableReportFilename(label: string, now: Date = new Date()): string {
  return `Safe-Hands-Log-Printable-Report-${filenameLabel(label)}-${localDateStamp(now)}.html`;
}

/** The whole saved document. `css` and `reportHtml` are inserted verbatim. */
export function printableDocumentHtml(css: string, reportHtml: string): string {
  return (
    '<!doctype html>' +
    '<html lang="en"><head>' +
    '<meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1">' +
    `<meta http-equiv="Content-Security-Policy" content="${PRINTABLE_COPY_CSP}">` +
    `<title>${PRINTABLE_TITLE}</title>` +
    `<style>${css}</style>` +
    '</head><body>' +
    `<main data-printable-copy><p data-save-hint>${PRINTABLE_HINT}</p>${reportHtml}</main>` +
    '</body></html>'
  );
}
