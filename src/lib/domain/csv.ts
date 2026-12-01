import {
  JUST_BEFORE_CODES,
  JUST_BEFORE_LABELS,
  SETTING_CODES,
  SETTING_LABELS,
  isLocalDateTime,
  type Episode,
  type JustBeforeCode,
  type SettingCode,
  type Student,
} from './model';

export const CSV_COLUMNS: readonly string[] = [
  'Date',
  'Day',
  'Time',
  'Setting',
  'What happened just before',
  'Hit',
  'Replacement skill',
  'Student label',
  'Skill 1',
  'Skill 2',
  'Skill 3',
  'Skill 4',
  'Episode description',
  'Student id',
  'Episode id',
];

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Computed from the date's parts so it never depends on time zone or locale. */
function weekdayName(date: string): string {
  const [y, m, d] = date.split('-').map(Number);
  return WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

// Spreadsheets run text starting with these as formulas. Leading apostrophes
// are matched too so the guard is exactly reversible on import.
function csvCell(text: string): string {
  const safe = /^'*\s*[=+@-]/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function exportStudentCsv(student: Student): string {
  const skills = Array.from({ length: 4 }, (_, i) => student.skills[i] ?? '');
  const studentCells = [student.label, ...skills, student.episodeDescription, student.id];
  const rows: string[][] = [[...CSV_COLUMNS]];
  if (student.episodes.length === 0) {
    rows.push(['', '', '', '', '', '', '', ...studentCells, '']);
  }
  for (const e of student.episodes) {
    const [date, time] = e.localDateTime.split('T');
    rows.push([
      date,
      weekdayName(date),
      time,
      SETTING_LABELS[e.setting],
      JUST_BEFORE_LABELS[e.justBefore],
      e.hit ? 'Yes' : 'No',
      e.skill,
      ...studentCells,
      e.id,
    ]);
  }
  return '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

/** Makes a student label safe for a filename: each run of other characters becomes one hyphen. */
export function filenameLabel(label: string): string {
  return label.replace(/[^a-zA-Z0-9_-]+/g, '-');
}

/** The local calendar date as YYYY-MM-DD. */
export function localDateStamp(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function studentCsvFilename(label: string, now: Date = new Date()): string {
  return `Safe-Hands-Log-${filenameLabel(label)}-${localDateStamp(now)}.csv`;
}

export const IMPORT_MESSAGES = {
  notALog: 'Choose a log downloaded from Safe Hands Log.',
  oneStudent: 'Choose a downloaded log for one student.',
  skills: 'Check the skill columns of the downloaded log.',
  unfinished: 'The downloaded log has an unfinished row.',
  damaged: 'The downloaded log has a damaged row.',
} as const;

export function checkRowMessage(row: number): string {
  return `Check row ${row} of the downloaded log.`;
}

export type CsvImportResult = { ok: true; student: Student } | { ok: false; message: string };

class CsvParseError extends Error {}

/**
 * Returns every record, blank ones included, so record positions match the
 * spreadsheet's row numbers.
 */
function parseCsvRecords(source: string): string[][] {
  const text = source.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let value = '';
  let state: 'start' | 'plain' | 'quoted' | 'closed' = 'start';
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (state === 'quoted') {
      if (char !== '"') value += char;
      else if (text[i + 1] === '"') {
        value += '"';
        i++;
      } else state = 'closed';
      continue;
    }
    if (char === ',' || char === '\n' || char === '\r') {
      row.push(value);
      value = '';
      state = 'start';
      if (char !== ',') {
        if (char === '\r' && text[i + 1] === '\n') i++;
        rows.push(row);
        row = [];
      }
    } else if (char === '"' && state === 'start') state = 'quoted';
    else if (char === '"' || state === 'closed') throw new CsvParseError(IMPORT_MESSAGES.damaged);
    else {
      value += char;
      state = 'plain';
    }
  }
  if (state === 'quoted') throw new CsvParseError(IMPORT_MESSAGES.unfinished);
  if (row.length || state !== 'start') rows.push([...row, value]);
  return rows;
}

/** Exact inverse of the export's formula guard. */
function undoFormulaGuard(text: string): string {
  return /^''*\s*[=+@-]/.test(text) ? text.slice(1) : text;
}

function reverseLookup<C extends string>(
  codes: readonly C[],
  labels: Readonly<Record<C, string>>,
): Map<string, C> {
  return new Map(codes.map((code) => [labels[code], code]));
}

const SETTING_BY_LABEL = reverseLookup<SettingCode>(SETTING_CODES, SETTING_LABELS);
const JUST_BEFORE_BY_LABEL = reverseLookup<JustBeforeCode>(JUST_BEFORE_CODES, JUST_BEFORE_LABELS);

const TIME_PATTERN = /^\d{2}:\d{2}(:[0-5]\d)?$/;
const EPISODE_CELLS = [0, 1, 2, 3, 4, 5, 6, 14];

export function importStudentCsv(text: string): CsvImportResult {
  const fail = (message: string): CsvImportResult => ({ ok: false, message });
  let records: string[][];
  try {
    records = parseCsvRecords(text);
  } catch (error) {
    if (error instanceof CsvParseError) return fail(error.message);
    throw error;
  }

  const isBlank = (cells: string[]) => cells.every((c) => !c.trim());
  const headerAt = records.findIndex((r) => !isBlank(r));
  const header = records[headerAt];
  if (
    !header ||
    header.length !== CSV_COLUMNS.length ||
    header.some((n, i) => n !== CSV_COLUMNS[i])
  ) {
    return fail(IMPORT_MESSAGES.notALog);
  }
  const data = records
    .map((cells, index) => ({ cells: cells.map(undoFormulaGuard), number: index + 1 }))
    .slice(headerAt + 1)
    .filter((r) => !isBlank(r.cells));
  if (data.length === 0) return fail(IMPORT_MESSAGES.notALog);

  const episodes: Episode[] = [];
  const seenEpisodeIds = new Set<string>();
  for (const { cells, number } of data) {
    const bad = fail(checkRowMessage(number));
    if (cells.length !== CSV_COLUMNS.length) return bad;
    const [date, , time, setting, before, hit, skill, label, , , , , , studentId, episodeId] =
      cells;
    const hasEpisode = EPISODE_CELLS.some((c) => cells[c] !== '');
    if (hasEpisode) {
      const setCode = SETTING_BY_LABEL.get(setting);
      const beforeCode = JUST_BEFORE_BY_LABEL.get(before);
      const localDateTime = `${date}T${time.slice(0, 5)}`;
      if (
        !TIME_PATTERN.test(time) ||
        !isLocalDateTime(localDateTime) ||
        !setCode ||
        !beforeCode ||
        (hit !== 'Yes' && hit !== 'No') ||
        (hit === 'No' && !skill.trim()) ||
        episodeId === '' ||
        seenEpisodeIds.has(episodeId)
      ) {
        return bad;
      }
      seenEpisodeIds.add(episodeId);
      episodes.push({
        id: episodeId,
        setting: setCode,
        justBefore: beforeCode,
        hit: hit === 'Yes',
        skill,
        localDateTime,
      });
    } else if (data.length > 1) {
      return bad;
    }
    if (studentId === '' || !label.trim()) return bad;
  }

  const first = data[0].cells;
  if (data.some(({ cells }) => cells[13] !== first[13])) return fail(IMPORT_MESSAGES.oneStudent);

  const skillCells = first.slice(8, 12);
  let seenEmpty = false;
  const skills: string[] = [];
  for (const cell of skillCells) {
    if (cell === '') seenEmpty = true;
    else if (seenEmpty || !cell.trim()) return fail(IMPORT_MESSAGES.skills);
    else skills.push(cell);
  }
  const sameSkills = data.every(({ cells }) => skillCells.every((c, i) => cells[8 + i] === c));
  if (skills.length === 0 || !sameSkills) return fail(IMPORT_MESSAGES.skills);

  const differing = data.find(({ cells }) => cells[7] !== first[7] || cells[12] !== first[12]);
  if (differing) return fail(checkRowMessage(differing.number));

  return {
    ok: true,
    student: {
      id: first[13],
      label: first[7],
      skills,
      episodeDescription: first[12],
      episodes,
    },
  };
}
