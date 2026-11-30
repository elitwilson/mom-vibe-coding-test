export const SCHEMA_VERSION = 1;

export type SettingCode =
  | 'arrival'
  | 'whole'
  | 'independent'
  | 'small'
  | 'partner'
  | 'transition'
  | 'centers'
  | 'recess'
  | 'lunch';
export type JustBeforeCode = 'T' | 'W' | 'L' | 'P' | 'O' | 'U' | 'D';

/** Codes in the original log's order. */
export const SETTING_CODES: readonly SettingCode[] = [
  'arrival',
  'whole',
  'independent',
  'small',
  'partner',
  'transition',
  'centers',
  'recess',
  'lunch',
];
export const JUST_BEFORE_CODES: readonly JustBeforeCode[] = ['T', 'W', 'L', 'P', 'O', 'U', 'D'];

/** The original's wording, keyed by code. */
export const SETTING_LABELS: Readonly<Record<SettingCode, string>> = {
  arrival: 'Arrival',
  whole: 'Whole-group instruction',
  independent: 'Independent work',
  small: 'Small group',
  partner: 'Partner / group work',
  transition: 'Hallway / transition',
  centers: 'Centers / free play',
  recess: 'Recess',
  lunch: 'Lunch',
};
export const JUST_BEFORE_LABELS: Readonly<Record<JustBeforeCode, string>> = {
  T: 'Peer took an item',
  W: 'Waiting for a turn',
  L: 'Lost a game or turn',
  P: 'Peer teased, bumped or crowded',
  O: 'Other peer interaction',
  U: 'Unknown',
  D: 'Adult gave a direction or correction',
};

export const DEFAULT_EPISODE_DESCRIPTION =
  'Record hitting or skill use during a difficult moment. Use one row for the whole situation, even if the student hits more than once. Start a new row when that situation ends and another begins.';
export const MAX_SKILLS = 4;

/** Local wall-clock date and time, no time zone: 'YYYY-MM-DDTHH:MM'. */
export type LocalDateTime = string;

export interface Episode {
  id: string;
  setting: SettingCode;
  justBefore: JustBeforeCode;
  hit: boolean;
  /** Skill wording as recorded at the time; '' when no skill was used. */
  skill: string;
  localDateTime: LocalDateTime;
}

export interface Student {
  id: string;
  label: string;
  /** One to four skill names. */
  skills: string[];
  episodeDescription: string;
  episodes: Episode[];
}

export interface StoredRecord {
  schemaVersion: typeof SCHEMA_VERSION;
  students: Student[];
}

const LOCAL_DATE_TIME = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/** 'YYYY-MM-DDTHH:MM' naming a real calendar date and a time 00:00–23:59. */
export function isLocalDateTime(value: unknown): value is LocalDateTime {
  if (typeof value !== 'string') return false;
  const m = LOCAL_DATE_TIME.exec(value);
  if (!m) return false;
  const [year, month, day, hour, minute] = m.slice(1).map(Number);
  if (hour > 23 || minute > 59 || month < 1 || month > 12 || day < 1) return false;
  // Day 0 of the next month is the last day of this one; handles leap years.
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return day <= lastDay;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Structural check of one episode; also the guard that keeps an unloadable record from being written. */
export function isEpisode(value: unknown): value is Episode {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    (SETTING_CODES as readonly unknown[]).includes(value.setting) &&
    (JUST_BEFORE_CODES as readonly unknown[]).includes(value.justBefore) &&
    typeof value.hit === 'boolean' &&
    typeof value.skill === 'string' &&
    isLocalDateTime(value.localDateTime)
  );
}

/** Structural check of one student (types, codes, 1–4 string skills, valid episodes). */
export function isStudent(value: unknown): value is Student {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.label === 'string' &&
    value.label !== '' &&
    Array.isArray(value.skills) &&
    value.skills.length >= 1 &&
    value.skills.length <= MAX_SKILLS &&
    value.skills.every((s) => typeof s === 'string') &&
    typeof value.episodeDescription === 'string' &&
    Array.isArray(value.episodes) &&
    value.episodes.every(isEpisode)
  );
}

/**
 * Validates parsed JSON as a StoredRecord.
 * 'newer-version' when schemaVersion is an integer > SCHEMA_VERSION;
 * 'invalid' for any other mismatch, including duplicate student ids,
 * labels that clash ignoring case, or duplicate episode ids within a student.
 */
export function parseStoredRecord(
  value: unknown,
): { ok: true; record: StoredRecord } | { ok: false; reason: 'invalid' | 'newer-version' } {
  if (!isRecord(value)) return { ok: false, reason: 'invalid' };
  const version = value.schemaVersion;
  if (typeof version === 'number' && Number.isInteger(version) && version > SCHEMA_VERSION) {
    return { ok: false, reason: 'newer-version' };
  }
  if (version !== SCHEMA_VERSION) return { ok: false, reason: 'invalid' };
  if (!Array.isArray(value.students) || !value.students.every(isStudent)) {
    return { ok: false, reason: 'invalid' };
  }
  const students: Student[] = value.students;
  const ids = new Set(students.map((s) => s.id));
  const labels = new Set(students.map((s) => s.label.toLowerCase()));
  if (ids.size !== students.length || labels.size !== students.length) {
    return { ok: false, reason: 'invalid' };
  }
  for (const s of students) {
    if (new Set(s.episodes.map((e) => e.id)).size !== s.episodes.length) {
      return { ok: false, reason: 'invalid' };
    }
  }
  return { ok: true, record: { schemaVersion: SCHEMA_VERSION, students } };
}
