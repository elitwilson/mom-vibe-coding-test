import { describe, expect, it } from 'vitest';
import {
  CSV_COLUMNS,
  IMPORT_MESSAGES,
  checkRowMessage,
  exportStudentCsv,
  filenameLabel,
  importStudentCsv,
  localDateStamp,
  studentCsvFilename,
} from './csv';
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

  it('writes the weekday that each episode date falls on in the Day column', () => {
    const text = exportStudentCsv(
      student({
        episodes: [
          episode({ id: 'e1', localDateTime: '2026-11-29T09:05' }),
          episode({ id: 'e2', localDateTime: '2026-12-02T09:05' }),
          episode({ id: 'e3', localDateTime: '2026-12-05T09:05' }),
        ],
      }),
    );
    const [, sunday, wednesday, saturday] = lines(text);
    expect(sunday).toContain('"2026-11-29","Sunday","09:05"');
    expect(wednesday).toContain('"2026-12-02","Wednesday","09:05"');
    expect(saturday).toContain('"2026-12-05","Saturday","09:05"');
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

describe('filenameLabel', () => {
  it('turns each run of characters outside letters, digits, underscore and hyphen into one hyphen', () => {
    expect(filenameLabel('P.L. / Room 4')).toBe('P-L-Room-4');
    expect(filenameLabel('ok_name-1')).toBe('ok_name-1');
  });
});

describe('localDateStamp', () => {
  it('formats the local date as zero-padded YYYY-MM-DD regardless of the time of day', () => {
    expect(localDateStamp(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
    expect(localDateStamp(new Date(2026, 10, 30, 0, 1))).toBe('2026-11-30');
  });
});

const COL = {
  date: 0,
  day: 1,
  time: 2,
  setting: 3,
  before: 4,
  hit: 5,
  skill: 6,
  label: 7,
  skill1: 8,
  skill2: 9,
  desc: 12,
  sid: 13,
  eid: 14,
};

function threeEpisodeStudent(): Student {
  return student({
    episodes: [
      episode({ id: 'e1' }),
      episode({ id: 'e2', hit: false, skill: 'Step away', localDateTime: '2026-12-01T10:00' }),
      episode({ id: 'e3', skill: 'Ask for help', localDateTime: '2026-12-02T11:15' }),
    ],
  });
}

/** Header plus data rows of a valid file, as cell arrays ready to edit. */
function validRows(): string[][] {
  const text = exportStudentCsv(threeEpisodeStudent());
  return parseQuoted(text);
}

/** Reads text written by exportStudentCsv; fixtures here contain no embedded newlines or quotes. */
function parseQuoted(text: string): string[][] {
  return text
    .slice(1)
    .split('\r\n')
    .filter((l) => l !== '')
    .map((l) => l.slice(1, -1).split('","'));
}

function fileOf(rows: string[][], sep = '\r\n'): string {
  return '\uFEFF' + rows.map((r) => r.map((c) => `"${c}"`).join(',')).join(sep) + sep;
}

/** Returns the rows with one cell of data row `row` (1-based, after the header) replaced. */
function edit(row: number, col: number, value: string): string[][] {
  const rows = validRows();
  rows[row][col] = value;
  return rows;
}

describe('importStudentCsv rejections', () => {
  const notALog = 'Choose a log downloaded from Safe Hands Log.';

  it('exposes the exact plain-language messages', () => {
    expect(IMPORT_MESSAGES).toEqual({
      notALog: 'Choose a log downloaded from Safe Hands Log.',
      oneStudent: 'Choose a downloaded log for one student.',
      skills: 'Check the skill columns of the downloaded log.',
      unfinished: 'The downloaded log has an unfinished row.',
      damaged: 'The downloaded log has a damaged row.',
    });
    expect(checkRowMessage(3)).toBe('Check row 3 of the downloaded log.');
  });

  it('rejects a header whose column names differ', () => {
    const rows = validRows();
    rows[0][COL.label] = 'Student code';
    expect(importStudentCsv(fileOf(rows))).toEqual({ ok: false, message: notALog });
  });

  it('rejects a header with a different number of columns', () => {
    const rows = validRows().map((r) => r.slice(0, 14));
    expect(importStudentCsv(fileOf(rows))).toEqual({ ok: false, message: notALog });
  });

  it('rejects empty text', () => {
    expect(importStudentCsv('')).toEqual({ ok: false, message: notALog });
  });

  it('rejects a file with a header and no data rows', () => {
    expect(importStudentCsv(fileOf([validRows()[0]]))).toEqual({ ok: false, message: notALog });
  });

  it('rejects a row with the wrong number of cells, naming its spreadsheet row', () => {
    const rows = validRows();
    rows[2] = rows[2].slice(0, 14);
    expect(importStudentCsv(fileOf(rows))).toEqual({ ok: false, message: checkRowMessage(3) });
  });

  it.each([
    ['a date that does not exist', COL.date, '2026-02-30'],
    ['a date in the wrong format', COL.date, '30/11/2026'],
    ['a time of 24:00', COL.time, '24:00'],
    ['a time that is not HH:MM', COL.time, '9:05'],
    ['a setting that is not a known wording', COL.setting, 'Playground'],
    ['a setting given as its code', COL.setting, 'small'],
    ['a just-before given as its code rather than its wording', COL.before, 'D'],
    ['a Hit value other than Yes or No', COL.hit, 'yes'],
    ['an empty episode id', COL.eid, ''],
    ['an empty student id', COL.sid, ''],
    ['a blank student label', COL.label, '   '],
  ])('rejects %s and names row 2', (_name, col, value) => {
    expect(importStudentCsv(fileOf(edit(1, col, value)))).toEqual({
      ok: false,
      message: checkRowMessage(2),
    });
  });

  it('rejects a miss with no replacement skill (Hit No and a whitespace-only skill)', () => {
    const rows = edit(2, COL.skill, '  ');
    expect(importStudentCsv(fileOf(rows))).toEqual({ ok: false, message: checkRowMessage(3) });
  });

  it('rejects an episode id repeated from an earlier row', () => {
    const rows = validRows();
    rows[3][COL.eid] = rows[1][COL.eid];
    expect(importStudentCsv(fileOf(rows))).toEqual({ ok: false, message: checkRowMessage(4) });
  });

  it('rejects an empty-episode row that sits alongside episode rows', () => {
    const rows = validRows();
    for (const c of [0, 1, 2, 3, 4, 5, 6, 14]) rows[2][c] = '';
    expect(importStudentCsv(fileOf(rows))).toEqual({ ok: false, message: checkRowMessage(3) });
  });

  it('rejects rows for more than one student', () => {
    expect(importStudentCsv(fileOf(edit(2, COL.sid, 's2')))).toEqual({
      ok: false,
      message: IMPORT_MESSAGES.oneStudent,
    });
  });

  it('reports a per-row problem before a multiple-students problem', () => {
    const rows = edit(1, COL.date, 'nope');
    rows[2][COL.sid] = 's2';
    expect(importStudentCsv(fileOf(rows))).toEqual({ ok: false, message: checkRowMessage(2) });
  });

  it('rejects skill columns that differ between rows', () => {
    expect(importStudentCsv(fileOf(edit(2, COL.skill2, 'Other')))).toEqual({
      ok: false,
      message: IMPORT_MESSAGES.skills,
    });
  });

  it.each([
    ['no skills at all', ['', '', '', '']],
    ['a blank skill column before a filled one', ['', 'B', '', '']],
    ['a whitespace-only skill', ['A', '  ', '', '']],
  ])('rejects %s', (_name, skills) => {
    const rows = validRows();
    for (const r of rows.slice(1)) r.splice(COL.skill1, 4, ...skills);
    expect(importStudentCsv(fileOf(rows))).toEqual({ ok: false, message: IMPORT_MESSAGES.skills });
  });

  it('rejects an episode description that differs in a later row, naming that row', () => {
    expect(importStudentCsv(fileOf(edit(2, COL.desc, 'different')))).toEqual({
      ok: false,
      message: checkRowMessage(3),
    });
  });

  it('rejects a student label that differs in a later row, naming that row', () => {
    expect(importStudentCsv(fileOf(edit(3, COL.label, 'Other')))).toEqual({
      ok: false,
      message: checkRowMessage(4),
    });
  });

  it('rejects a file that ends inside a quoted cell as unfinished', () => {
    const text = fileOf(validRows()).slice(0, -2) + ',"unterminated';
    expect(importStudentCsv(text)).toEqual({ ok: false, message: IMPORT_MESSAGES.unfinished });
  });

  it('rejects a quote in the middle of an unquoted cell as damaged', () => {
    const text = fileOf(validRows()).replace('"Room 4"', 'ab"c');
    expect(importStudentCsv(text)).toEqual({ ok: false, message: IMPORT_MESSAGES.damaged });
  });

  it('rejects text after a closing quote as damaged', () => {
    const text = fileOf(validRows()).replace('"Room 4"', '"Room 4"x');
    expect(importStudentCsv(text)).toEqual({ ok: false, message: IMPORT_MESSAGES.damaged });
  });
});

describe('importStudentCsv acceptance', () => {
  it('builds the student with codes looked up from wording, in file order', () => {
    const result = importStudentCsv(fileOf(validRows()));
    expect(result).toEqual({ ok: true, student: threeEpisodeStudent() });
  });

  it('accepts LF and lone CR row separators and a missing BOM', () => {
    const lf = importStudentCsv(fileOf(validRows(), '\n'));
    const cr = importStudentCsv(fileOf(validRows(), '\r').slice(1));
    expect(lf).toEqual({ ok: true, student: threeEpisodeStudent() });
    expect(cr).toEqual({ ok: true, student: threeEpisodeStudent() });
  });

  it('skips a blank line between data rows but counts it in later row numbers', () => {
    const rows = validRows();
    rows[3][COL.date] = 'bad';
    const lines = fileOf(rows).split('\r\n');
    lines.splice(3, 0, ''); // blank line becomes spreadsheet row 3; the bad row moves to row 5
    expect(importStudentCsv(lines.join('\r\n'))).toEqual({
      ok: false,
      message: checkRowMessage(5),
    });
    const ok = fileOf(validRows()).split('\r\n');
    ok.splice(3, 0, '');
    expect(importStudentCsv(ok.join('\r\n'))).toEqual({ ok: true, student: threeEpisodeStudent() });
  });

  it('truncates a time with seconds to minutes', () => {
    const result = importStudentCsv(fileOf(edit(1, COL.time, '09:05:59')));
    expect(result.ok && result.student.episodes[0].localDateTime).toBe('2026-11-30T09:05');
  });

  it('ignores the Day column', () => {
    const result = importStudentCsv(fileOf(edit(1, COL.day, 'Friday')));
    expect(result).toEqual({ ok: true, student: threeEpisodeStudent() });
  });

  it('accepts a hit with no replacement skill as skill empty', () => {
    const result = importStudentCsv(fileOf(validRows()));
    expect(result.ok && result.student.episodes[0].skill).toBe('');
    expect(result.ok && result.student.episodes[0].hit).toBe(true);
  });

  it('accepts a single empty-episode row as a student with no episodes', () => {
    const text = exportStudentCsv(student({ episodes: [] }));
    expect(importStudentCsv(text)).toEqual({ ok: true, student: student({ episodes: [] }) });
  });

  it('removes one leading apostrophe from cells the export would have prefixed, and nothing else', () => {
    const rows = validRows();
    rows[1][COL.desc] = "'=x";
    rows.slice(1).forEach((r) => (r[COL.desc] = "'=x"));
    rows[1][COL.skill] = "'plain";
    rows[1][COL.hit] = 'No';
    const result = importStudentCsv(fileOf(rows));
    expect(result.ok && result.student.episodeDescription).toBe('=x');
    expect(result.ok && result.student.episodes[0].skill).toBe("'plain");
  });

  it('does not trim cell text', () => {
    const rows = validRows();
    rows.slice(1).forEach((r) => (r[COL.label] = '  Room 4 '));
    const result = importStudentCsv(fileOf(rows));
    expect(result.ok && result.student.label).toBe('  Room 4 ');
  });
});
