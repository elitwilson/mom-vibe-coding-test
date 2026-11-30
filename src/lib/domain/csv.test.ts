import { describe, expect, it } from 'vitest';
import { CSV_COLUMNS, exportStudentCsv, studentCsvFilename } from './csv';
import type { Episode, Student } from './model';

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
    skills: ['Ask for help', 'Step away'],
    episodeDescription: 'desc',
    episodes: [episode()],
    ...overrides,
  };
}

const BOM = '﻿';

/** Splits exported text into lines of quoted cells; fixtures here have no embedded newlines. */
function lines(text: string): string[] {
  return text.slice(1).split('\r\n');
}

describe('exportStudentCsv file format', () => {
  it('starts with a byte-order mark and ends each row, including the last, with CRLF', () => {
    const text = exportStudentCsv(
      student({ episodes: [episode(), episode({ id: 'e2', hit: false, skill: 'Step away' })] }),
    );
    expect(text.startsWith(BOM)).toBe(true);
    expect(text.endsWith('\r\n')).toBe(true);
    expect(lines(text)).toHaveLength(4); // header, two rows, trailing empty
    expect(text.replaceAll('\r\n', '')).not.toMatch(/\n/);
  });

  it('writes the 15 column names in order as a fully quoted header row', () => {
    expect(CSV_COLUMNS).toHaveLength(15);
    expect(lines(exportStudentCsv(student()))[0]).toBe(
      '"Date","Day","Time","Setting","What happened just before","Hit","Replacement skill","Student label","Skill 1","Skill 2","Skill 3","Skill 4","Episode description","Student id","Episode id"',
    );
  });

  it('writes one row per episode in stored order with wording, weekday and student fields repeated', () => {
    const text = exportStudentCsv(
      student({
        episodes: [
          episode({ id: 'e2', localDateTime: '2026-11-30T09:05' }),
          episode({
            id: 'e1',
            hit: false,
            skill: 'Step away',
            setting: 'lunch',
            justBefore: 'U',
            localDateTime: '2026-01-05T13:30',
          }),
        ],
      }),
    );
    const [, first, second] = lines(text);
    expect(first).toBe(
      '"2026-11-30","Monday","09:05","Small group","Adult gave a direction or correction","Yes","","Room 4","Ask for help","Step away","","","desc","s1","e2"',
    );
    expect(second).toBe(
      '"2026-01-05","Monday","13:30","Lunch","Unknown","No","Step away","Room 4","Ask for help","Step away","","","desc","s1","e1"',
    );
  });

  it('writes a student with no episodes as one row with every episode column empty', () => {
    const text = exportStudentCsv(student({ episodes: [] }));
    const rows = lines(text);
    expect(rows).toHaveLength(3);
    expect(rows[1]).toBe(
      '"","","","","","","","Room 4","Ask for help","Step away","","","desc","s1",""',
    );
  });
});

describe('exportStudentCsv cell text', () => {
  it('doubles embedded double quotes', () => {
    const row = lines(exportStudentCsv(student({ episodeDescription: 'say "hi"' })))[1];
    expect(row).toContain('"say ""hi""",');
  });

  it.each([
    ['=SUM(A1)', "'=SUM(A1)"],
    ['+1', "'+1"],
    ['@x', "'@x"],
    ['-2', "'-2"],
    [' =x', "' =x"],
    ['\t-1', "'\t-1"],
    ["'=x", "''=x"],
    ["''+y", "'''+y"],
  ])('prefixes formula-like text %j with one apostrophe', (input, written) => {
    const row = lines(exportStudentCsv(student({ episodeDescription: input })))[1];
    expect(row).toContain(`,"${written}","s1"`);
  });

  it.each(["'plain", 'a=b'])('leaves non-formula text %j unchanged', (input) => {
    const row = lines(exportStudentCsv(student({ episodeDescription: input })))[1];
    expect(row).toContain(`,"${input}","s1"`);
  });

  it('keeps the guard working on every cell, not only the description', () => {
    const row = lines(exportStudentCsv(student({ label: '=x', skills: ['-y'] })))[1];
    expect(row).toContain(`,"'=x","'-y",`);
  });
});

describe('studentCsvFilename', () => {
  it('replaces each run of unsafe characters with one hyphen and appends the local date', () => {
    expect(studentCsvFilename('Room 4 / A.B', new Date(2026, 0, 5, 23, 30))).toBe(
      'Safe-Hands-Log-Room-4-A-B-2026-01-05.csv',
    );
  });

  it('keeps letters, digits, underscore and hyphen unchanged', () => {
    expect(studentCsvFilename('ok_name-1', new Date(2026, 0, 5))).toBe(
      'Safe-Hands-Log-ok_name-1-2026-01-05.csv',
    );
  });

  it('uses the current date when no time is supplied', () => {
    expect(studentCsvFilename('x')).toMatch(/^Safe-Hands-Log-x-\d{4}-\d{2}-\d{2}\.csv$/);
  });
});
