import { describe, it, expect } from 'vitest';
import {
  GUIDES,
  RELEASE_FILE_NAMES,
  RELEASE_FOLDER_NAME,
  buildReleaseZip,
  folderProblems,
  pdfProblems,
  zipEntryNames,
  zipEntryProblems,
} from './release-check.ts';

const LETTER = { width: 612, height: 792 };
const FOLDER_ENTRY = `${RELEASE_FOLDER_NAME}/`;
const EXPECTED_ZIP_ENTRIES = [
  FOLDER_ENTRY,
  ...RELEASE_FILE_NAMES.map((n) => `${RELEASE_FOLDER_NAME}/${n}`),
];

describe('release file list', () => {
  it('lists the built file then one PDF per guide, in guide order', () => {
    expect(RELEASE_FILE_NAMES).toEqual([
      'Safe-Hands-Log.html',
      'Safe-Hands-Log-Quick-Start.pdf',
      'Safe-Hands-Log-Teacher-Guide.pdf',
      'Safe-Hands-Log-FAQ.pdf',
      'Safe-Hands-Log-Illustrated-Instructions.pdf',
    ]);
    expect(RELEASE_FILE_NAMES.slice(1)).toEqual(GUIDES.map((g) => g.pdf));
  });

  it('requires a single page of the Quick Start only', () => {
    expect(GUIDES.filter((g) => g.exactPageCount !== undefined).map((g) => g.source)).toEqual([
      'guides/quick-start.html',
    ]);
    expect(GUIDES[0].exactPageCount).toBe(1);
  });
});

describe('pdfProblems', () => {
  it('accepts a PDF whose pages are all US letter', () => {
    const pdf = { pageCount: 2, pageSizesPt: [LETTER, LETTER] };
    expect(pdfProblems('a.pdf', pdf)).toEqual([]);
  });

  it('names the file when a page is not letter size', () => {
    const pdf = { pageCount: 2, pageSizesPt: [LETTER, { width: 595, height: 842 }] };
    const problems = pdfProblems('Safe-Hands-Log-FAQ.pdf', pdf);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('Safe-Hands-Log-FAQ.pdf');
    expect(problems[0]).toContain('595');
    expect(problems[0]).toContain('842');
  });

  it('reports a PDF with no pages', () => {
    const problems = pdfProblems('empty.pdf', { pageCount: 0, pageSizesPt: [] });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('empty.pdf');
    expect(problems[0]).toMatch(/no pages/i);
  });

  it('reports a two-page PDF when exactly one page is required', () => {
    const pdf = { pageCount: 2, pageSizesPt: [LETTER, LETTER] };
    const problems = pdfProblems('quick.pdf', pdf, { exactPageCount: 1 });
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('quick.pdf');
    expect(problems[0]).toContain('2');
  });

  it('accepts a one-page PDF when exactly one page is required', () => {
    const pdf = { pageCount: 1, pageSizesPt: [LETTER] };
    expect(pdfProblems('quick.pdf', pdf, { exactPageCount: 1 })).toEqual([]);
  });
});

describe('folderProblems', () => {
  it('accepts exactly the five release files, in any order', () => {
    expect(folderProblems([...RELEASE_FILE_NAMES].reverse())).toEqual([]);
  });

  it('names a missing file', () => {
    const problems = folderProblems(RELEASE_FILE_NAMES.filter((n) => !n.includes('FAQ')));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('Safe-Hands-Log-FAQ.pdf');
  });

  it('names an extra file', () => {
    const problems = folderProblems([...RELEASE_FILE_NAMES, 'notes.txt']);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('notes.txt');
  });
});

describe('zipEntryProblems', () => {
  it('accepts the folder entry plus the five files under it', () => {
    expect(zipEntryProblems(EXPECTED_ZIP_ENTRIES)).toEqual([]);
  });

  it('names a missing entry', () => {
    const entries = EXPECTED_ZIP_ENTRIES.filter((n) => !n.endsWith('Quick-Start.pdf'));
    const problems = zipEntryProblems(entries);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('Safe-Hands-Log-Quick-Start.pdf');
  });

  it('names the missing folder entry', () => {
    const problems = zipEntryProblems(EXPECTED_ZIP_ENTRIES.slice(1));
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(FOLDER_ENTRY);
  });

  it('names an extra entry inside the folder', () => {
    const problems = zipEntryProblems([
      ...EXPECTED_ZIP_ENTRIES,
      `${RELEASE_FOLDER_NAME}/extra.txt`,
    ]);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('extra.txt');
  });

  it('names an entry outside the folder', () => {
    const problems = zipEntryProblems([...EXPECTED_ZIP_ENTRIES, 'stray.pdf']);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('stray.pdf');
  });
});

describe('buildReleaseZip', () => {
  it('round-trips to the folder entry and the five files under it', () => {
    const files = Object.fromEntries(
      RELEASE_FILE_NAMES.map((n) => [n, new TextEncoder().encode(`content of ${n}`)]),
    );
    const names = zipEntryNames(buildReleaseZip(files));
    expect([...names].sort()).toEqual([...EXPECTED_ZIP_ENTRIES].sort());
    expect(zipEntryProblems(names)).toEqual([]);
  });

  it('stores file bytes unchanged', async () => {
    const { unzipSync } = await import('fflate');
    const bytes = new Uint8Array([0, 1, 2, 250, 251, 252]);
    const files = Object.fromEntries(RELEASE_FILE_NAMES.map((n) => [n, bytes]));
    const unzipped = unzipSync(buildReleaseZip(files));
    expect(unzipped[`${RELEASE_FOLDER_NAME}/Safe-Hands-Log.html`]).toEqual(bytes);
  });
});
