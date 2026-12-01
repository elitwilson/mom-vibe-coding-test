import { describe, expect, it } from 'vitest';
import {
  PRINTABLE_COPY_CSP,
  PRINTABLE_HINT,
  PRINTABLE_TITLE,
  printableDocumentHtml,
  printableReportFilename,
} from './printable-report';

describe('printableReportFilename', () => {
  it('names the file with the sanitized label and the local date', () => {
    expect(printableReportFilename('Pretend student', new Date(2026, 0, 5, 23, 30))).toBe(
      'Safe-Hands-Log-Printable-Report-Pretend-student-2026-01-05.html',
    );
  });

  it('collapses each run of unsafe characters in the label to one hyphen', () => {
    expect(printableReportFilename('P.L. / Room 4', new Date(2026, 10, 30))).toBe(
      'Safe-Hands-Log-Printable-Report-P-L-Room-4-2026-11-30.html',
    );
  });

  it('uses the current date when no time is supplied', () => {
    expect(printableReportFilename('x')).toMatch(
      /^Safe-Hands-Log-Printable-Report-x-\d{4}-\d{2}-\d{2}\.html$/,
    );
  });
});

describe('printableDocumentHtml', () => {
  const html = printableDocumentHtml('body{color:red}', '<div data-print-root>R</div>');

  it('is a complete html5 document with charset, viewport and title', () => {
    expect(html.startsWith('<!doctype html>')).toBe(true);
    expect(html).toContain('<html lang="en">');
    expect(html).toContain('<meta charset="utf-8">');
    expect(html).toMatch(/<meta name="viewport" content="[^"]*width=device-width/);
    expect(html).toContain(`<title>${PRINTABLE_TITLE}</title>`);
    expect(PRINTABLE_TITLE).toBe('Safe Hands Log · Printable report');
  });

  it('carries a content security policy that allows no script source', () => {
    expect(html).toContain(
      `<meta http-equiv="Content-Security-Policy" content="${PRINTABLE_COPY_CSP}">`,
    );
    expect(PRINTABLE_COPY_CSP).toContain("default-src 'none'");
    expect(PRINTABLE_COPY_CSP).not.toContain('script-src');
  });

  it('inlines the css verbatim in one style element', () => {
    expect(html).toContain('<style>body{color:red}</style>');
  });

  it('puts the print hint before the report inside the printable main element', () => {
    expect(PRINTABLE_HINT).toBe('To print, press Ctrl+P on Windows or Command+P on a Mac.');
    expect(html).toContain(
      '<main data-printable-copy><p data-save-hint>To print, press Ctrl+P on Windows or Command+P on a Mac.</p><div data-print-root>R</div></main>',
    );
  });

  it('contains no script element', () => {
    expect(html).not.toContain('<script');
  });
});
