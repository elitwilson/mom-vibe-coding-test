import { describe, expect, it } from 'vitest';
import { exportStudentCsv, importStudentCsv } from './csv';
import type { Episode, Student } from './model';

const HOSTILE = [
  '=1+1',
  '+x',
  '@x',
  '-x',
  ' =x',
  '\t+x',
  '\r\n@x',
  "'x",
  "'=x",
  "''-x",
  'a "quoted", value',
  'line one\r\nline two',
  'line\nbreak',
  'cr\ronly',
  'Zoë — 学生 🙂',
];

function episode(overrides: Partial<Episode> = {}): Episode {
  return {
    id: 'e1',
    setting: 'small',
    justBefore: 'D',
    hit: true,
    skill: '',
    localDateTime: '2026-11-30T09:05',
    ...overrides,
  };
}

function student(overrides: Partial<Student> = {}): Student {
  return {
    id: 's1',
    label: 'Room 4',
    skills: ['Ask for help'],
    episodeDescription: 'desc',
    episodes: [],
    ...overrides,
  };
}

function roundTrip(s: Student) {
  return importStudentCsv(exportStudentCsv(s));
}

/** Replaces CRLF row separators that fall outside quoted cells with LF. */
function withLfRowSeparators(text: string): string {
  let inQuotes = false;
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') inQuotes = !inQuotes;
    if (!inQuotes && ch === '\r' && text[i + 1] === '\n') continue;
    out += ch;
  }
  return out;
}

const variedStudent = student({
  skills: ['Ask for help', 'Step away', 'Use words', 'Take a break'],
  episodes: [
    episode({ id: 'e1', hit: true, skill: 'Use words' }),
    episode({ id: 'e2', hit: true, skill: '', setting: 'lunch', justBefore: 'T' }),
    episode({ id: 'e3', hit: false, skill: 'Step away', localDateTime: '2026-12-02T14:45' }),
  ],
});

describe('exporting then importing a student log', () => {
  it('restores a student with no episodes', () => {
    const s = student();
    expect(roundTrip(s)).toEqual({ ok: true, student: s });
  });

  it('restores four skills and a hit with a skill, a hit without one, and a skill without a hit', () => {
    expect(roundTrip(variedStudent)).toEqual({ ok: true, student: variedStudent });
  });

  it.each(HOSTILE.map((value) => [JSON.stringify(value), value]))(
    'restores hostile text %s in every free-text field',
    (_name, value) => {
      const s = student({
        label: value,
        skills: [value, `${value}2`, `${value}3`, `${value}4`],
        episodeDescription: value,
        episodes: [
          episode({ id: 'e1', hit: false, skill: value }),
          episode({ id: 'e2', hit: true, skill: value }),
        ],
      });
      expect(roundTrip(s)).toEqual({ ok: true, student: s });
    },
  );

  it('accepts a file whose row separators were converted to LF', () => {
    const text = withLfRowSeparators(exportStudentCsv(variedStudent));
    expect(text).not.toContain('\r\n"');
    expect(importStudentCsv(text)).toEqual({ ok: true, student: variedStudent });
  });

  it('keeps cell-internal line breaks intact in an LF-converted file', () => {
    const s = student({ episodeDescription: 'line one\r\nline two' });
    expect(importStudentCsv(withLfRowSeparators(exportStudentCsv(s)))).toEqual({
      ok: true,
      student: s,
    });
  });
});
