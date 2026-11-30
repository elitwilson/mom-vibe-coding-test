import { JUST_BEFORE_LABELS, SETTING_LABELS, type Student } from './model';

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

export function studentCsvFilename(label: string, now: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  const date = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
  return `Safe-Hands-Log-${label.replace(/[^a-zA-Z0-9_-]+/g, '-')}-${date}.csv`;
}
