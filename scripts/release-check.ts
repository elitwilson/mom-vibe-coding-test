import { unzipSync, zipSync } from 'fflate';
import { BUILT_FILE_NAME } from './build-output-check.ts';

export const RELEASE_DIR = 'release';
export const RELEASE_FOLDER_NAME = 'Safe Hands Log';
export const RELEASE_ZIP_NAME = 'Safe-Hands-Log.zip';

export interface GuideSource {
  source: string;
  pdf: string;
  title: string;
  exactPageCount?: number;
}

export const GUIDES: readonly GuideSource[] = [
  {
    source: 'guides/quick-start.html',
    pdf: 'Safe-Hands-Log-Quick-Start.pdf',
    title: 'Quick Start',
    exactPageCount: 1,
  },
  {
    source: 'guides/teacher-guide.html',
    pdf: 'Safe-Hands-Log-Teacher-Guide.pdf',
    title: 'Teacher Guide',
  },
  { source: 'guides/faq.html', pdf: 'Safe-Hands-Log-FAQ.pdf', title: 'Frequently asked questions' },
  {
    source: 'guides/illustrated-instructions.html',
    pdf: 'Safe-Hands-Log-Illustrated-Instructions.pdf',
    title: 'Illustrated Instructions',
  },
];

/** The built file, then the four PDF names, in GUIDES order. */
export const RELEASE_FILE_NAMES: readonly string[] = [BUILT_FILE_NAME, ...GUIDES.map((g) => g.pdf)];

export interface PdfPages {
  pageCount: number;
  pageSizesPt: { width: number; height: number }[];
}

const LETTER_PT = { width: 612, height: 792 };
const FOLDER_ENTRY = `${RELEASE_FOLDER_NAME}/`;

export function pdfProblems(
  fileName: string,
  pdf: PdfPages,
  options?: { exactPageCount?: number },
): string[] {
  if (pdf.pageCount === 0) return [`${fileName} has no pages`];
  const problems: string[] = [];
  const expected = options?.exactPageCount;
  if (expected !== undefined && pdf.pageCount !== expected) {
    problems.push(`${fileName} has ${pdf.pageCount} pages; it must have exactly ${expected}`);
  }
  pdf.pageSizesPt.forEach((size, i) => {
    if (size.width !== LETTER_PT.width || size.height !== LETTER_PT.height) {
      problems.push(
        `${fileName} page ${i + 1} is ${size.width} x ${size.height} pt; it must be ${LETTER_PT.width} x ${LETTER_PT.height} pt (US letter)`,
      );
    }
  });
  return problems;
}

function diffNames(actual: string[], expected: readonly string[], where: string): string[] {
  return [
    ...expected.filter((n) => !actual.includes(n)).map((n) => `${where} is missing ${n}`),
    ...actual
      .filter((n) => !expected.includes(n))
      .map((n) => `${where} has an unexpected entry ${n}`),
  ];
}

export function folderProblems(fileNames: string[]): string[] {
  return diffNames(fileNames, RELEASE_FILE_NAMES, `The ${RELEASE_FOLDER_NAME} folder`);
}

export function zipEntryProblems(entryNames: string[]): string[] {
  const expected = [FOLDER_ENTRY, ...RELEASE_FILE_NAMES.map((n) => `${FOLDER_ENTRY}${n}`)];
  return diffNames(entryNames, expected, 'The zip');
}

/** Keys are bare file names. fflate emits no directory entry for nested objects, so the flat map adds one. */
export function buildReleaseZip(files: Record<string, Uint8Array>): Uint8Array {
  const entries: Record<string, Uint8Array> = { [FOLDER_ENTRY]: new Uint8Array(0) };
  for (const [name, bytes] of Object.entries(files)) entries[`${FOLDER_ENTRY}${name}`] = bytes;
  return zipSync(entries);
}

export function zipEntryNames(zip: Uint8Array): string[] {
  return Object.keys(unzipSync(zip));
}
