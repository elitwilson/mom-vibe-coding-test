// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { documentCss, downloadPrintableCopy, printableReportHtml } from './printable-copy';

function buildRoot(): HTMLElement {
  const root = document.createElement('div');
  root.setAttribute('data-print-root', '');
  root.setAttribute('data-report-paper', '');
  root.innerHTML = `
    <h2 data-paper-only>Safe Hands Log · Student report</h2>
    <section id="summary">
      <p>Summary for Pat Lee</p>
      <p data-teacher-only>Teacher finding</p>
    </section>
    <div data-teacher-only><h3>What to try next week</h3></div>
    <section id="charts"><h3>Day of the week</h3><h3>Time of day</h3></section>
    <div data-screen-only><details><summary>Individual entries</summary>Entry table</details></div>
    <section data-paper-only id="appendix"><h2>Episode details · Pat Lee</h2></section>`;
  return root;
}

describe('printableReportHtml', () => {
  it('keeps the paper content in order and drops teacher-only and screen-only parts', () => {
    const html = printableReportHtml(buildRoot());
    const order = [
      'Safe Hands Log · Student report',
      'Summary for Pat Lee',
      'Day of the week',
      'Time of day',
      'Episode details · Pat Lee',
    ].map((text) => html.indexOf(text));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect(order).toEqual([...order].sort((a, b) => a - b));
    for (const gone of [
      'Teacher finding',
      'What to try next week',
      'Individual entries',
      'Entry table',
    ]) {
      expect(html).not.toContain(gone);
    }
  });

  it('reveals paper-only parts by dropping the marker and keeps the print root attributes', () => {
    const html = printableReportHtml(buildRoot());
    expect(html).not.toContain('data-paper-only');
    expect(html).not.toContain('data-teacher-only');
    expect(html).not.toContain('data-screen-only');
    expect(html).toContain('data-print-root');
    expect(html).toContain('data-report-paper');
  });

  it('leaves the live root unchanged', () => {
    const root = buildRoot();
    const before = root.outerHTML;
    printableReportHtml(root);
    expect(root.outerHTML).toBe(before);
  });

  it('serializes typed text as escaped text, never as an element', () => {
    const root = document.createElement('div');
    root.append(document.createTextNode('<script>alert(1)</script>'));
    expect(printableReportHtml(root)).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });
});

describe('documentCss', () => {
  it('joins the text of every style element in the document head', () => {
    const doc = document.implementation.createHTMLDocument('t');
    for (const css of ['a{color:red}', '@page{size:letter}']) {
      const style = doc.createElement('style');
      style.textContent = css;
      doc.head.append(style);
    }
    expect(documentCss(doc)).toBe('a{color:red}\n@page{size:letter}');
  });
});

describe('downloadPrintableCopy', () => {
  let createObjectURL: ReturnType<typeof vi.fn>;
  let revokeObjectURL: ReturnType<typeof vi.fn>;
  let clicked: HTMLAnchorElement[];

  beforeEach(() => {
    vi.useFakeTimers();
    createObjectURL = vi.fn(() => 'blob:fake');
    revokeObjectURL = vi.fn();
    URL.createObjectURL = createObjectURL as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = revokeObjectURL as unknown as typeof URL.revokeObjectURL;
    clicked = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(this);
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    document.head.innerHTML = '';
  });

  it('returns the dated filename and downloads a link carrying it', () => {
    const name = downloadPrintableCopy(buildRoot(), 'Sam', new Date(2026, 10, 30));
    expect(name).toBe('Safe-Hands-Log-Printable-Report-Sam-2026-11-30.html');
    expect(clicked).toHaveLength(1);
    expect(clicked[0].download).toBe(name);
  });

  it('downloads a utf-8 html document holding the app css and the cloned report', async () => {
    const style = document.createElement('style');
    style.textContent = 'body{color:red}';
    document.head.append(style);
    downloadPrintableCopy(buildRoot(), 'Sam', new Date(2026, 10, 30));
    const blob = createObjectURL.mock.calls[0][0] as Blob;
    expect(blob.type).toBe('text/html;charset=utf-8');
    const text = await blob.text();
    expect(text.startsWith('<!doctype html>')).toBe(true);
    expect(text).toContain('<style>body{color:red}</style>');
    expect(text).toContain('Summary for Pat Lee');
    expect(text).not.toContain('Teacher finding');
  });

  it('revokes the object URL only after a delay', () => {
    downloadPrintableCopy(buildRoot(), 'Sam', new Date(2026, 10, 30));
    expect(revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(30_000);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:fake');
  });
});
