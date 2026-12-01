// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { studentCsvFilename } from '../src/lib/domain/csv';

const html = readFileSync(resolve(import.meta.dirname, '../guides/faq.html'), 'utf8');
const doc = new DOMParser().parseFromString(html, 'text/html');
const normalise = (value: string) => value.replace(/\s+/g, ' ').replace(/’/g, "'").trim();
const text = normalise(doc.body.textContent ?? '');

describe('FAQ guide', () => {
  it('has the title block and the six questions in order', () => {
    expect(normalise(doc.querySelector('h1')?.textContent ?? '')).toBe('Safe Hands Log');
    expect([...doc.querySelectorAll('h2')].map((h) => normalise(h.textContent ?? ''))).toEqual([
      'Which file do I send from my phone to my computer?',
      'Where is the Downloads folder on my phone?',
      'Can I show the report right on my phone?',
      'What if I need reports for several students?',
      'Do I need Excel? Can I do everything on my computer?',
      'Where should I run Safe Hands Log and keep my student files?',
    ]);
    expect(normalise(doc.querySelector('.guide-subtitle')?.textContent ?? '')).toBe(
      'Frequently asked questions',
    );
  });

  it('opts into the FAQ running footer through its body class', () => {
    expect(doc.body.classList.contains('guide-faq')).toBe(true);
  });

  it.each([
    'Samsung Galaxy. Open My Files on your phone and tap Downloads.',
    'If Safari saves downloads on the phone itself, look under Browse → On My iPhone → Downloads.',
    "Use your school's recommended method to send a student's file, such as school email if your school allows it.",
    'If you download more than once on the same date, your browser may add a number such as (1) or (2) to the filename.',
    "If you're unsure which is newest, sort the files by Date modified, newest first.",
    "ask your school's tech department which device to use and where to keep student files.",
  ])('keeps the original sentence: %s', (sentence) => {
    expect(text).toContain(sentence);
  });

  it('names the exact file the app downloads for Student A', () => {
    expect(studentCsvFilename('Student A', new Date(2026, 2, 14))).toBe(
      'Safe-Hands-Log-Student-A-2026-03-14.csv',
    );
    expect(text).toContain(studentCsvFilename('Student A', new Date(2026, 2, 14)));
  });

  it.each(['Open a downloaded log', 'No-Hitting-Report.html', 'Logging for', 'Save incident'])(
    'never mentions the retired phrase "%s"',
    (phrase) => {
      expect(text).not.toContain(phrase);
    },
  );

  it('explains download then restore, and the replace prompt, in the first answer', () => {
    const answer: string[] = [];
    const marks: string[] = [];
    for (
      let el = doc.querySelectorAll('h2')[0].nextElementSibling;
      el && el.tagName !== 'H2';
      el = el.nextElementSibling
    ) {
      answer.push(el.textContent ?? '');
      el.querySelectorAll('[data-ui]').forEach((m) => marks.push(normalise(m.textContent ?? '')));
    }
    expect(marks).toContain('Download log for Excel (.csv)');
    expect(marks.indexOf('Restore from a downloaded file')).toBeGreaterThan(
      marks.indexOf('Download log for Excel (.csv)'),
    );
    expect(normalise(answer.join(' '))).toContain('asks before it replaces anything');
  });

  it('marks exactly the on-screen labels it names, each on its screen', () => {
    const marks = [...doc.querySelectorAll('[data-ui]')].map((el) => [
      normalise(el.textContent ?? ''),
      el.getAttribute('data-ui') === 'contains' ? 'contains' : 'exact',
      el.closest('[data-screen]')?.getAttribute('data-screen') ?? null,
    ]);
    expect(marks).toEqual([
      ['Download log for Excel (.csv)', 'exact', 'student'],
      ['Restore from a downloaded file', 'exact', 'students'],
      ['Report', 'exact', 'student'],
      ['Print report', 'exact', 'report'],
      ['Save printable copy', 'exact', 'report'],
      ['Restore from a downloaded file', 'exact', 'students'],
      ['From', 'exact', 'report'],
      ['Through', 'exact', 'report'],
      ['Download log for Excel (.csv)', 'exact', 'student'],
      ['Restore from a downloaded file', 'exact', 'students'],
    ]);
  });
});
