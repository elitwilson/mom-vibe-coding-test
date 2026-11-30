import { describe, it, expect } from 'vitest';
import {
  DEFAULT_EPISODE_DESCRIPTION,
  JUST_BEFORE_CODES,
  JUST_BEFORE_LABELS,
  SCHEMA_VERSION,
  SETTING_CODES,
  SETTING_LABELS,
  isLocalDateTime,
  isStudent,
  parseStoredRecord,
  type Episode,
  type Student,
} from './model';

function episode(overrides: Partial<Episode> = {}): Episode {
  return {
    id: 'e1',
    setting: 'recess',
    justBefore: 'T',
    hit: true,
    skill: '',
    localDateTime: '2026-03-04T09:30',
    ...overrides,
  };
}

function student(overrides: Partial<Student> = {}): Student {
  return {
    id: 's1',
    label: 'Student A',
    skills: ['Use words'],
    episodeDescription: 'desc',
    episodes: [episode()],
    ...overrides,
  };
}

function record(students: unknown[], schemaVersion: unknown = 1) {
  return { schemaVersion, students };
}

describe('domain constants', () => {
  it('hold the original log codes, order and wording exactly', () => {
    expect(SCHEMA_VERSION).toBe(1);
    expect(SETTING_CODES).toEqual([
      'arrival',
      'whole',
      'independent',
      'small',
      'partner',
      'transition',
      'centers',
      'recess',
      'lunch',
    ]);
    expect(JUST_BEFORE_CODES).toEqual(['T', 'W', 'L', 'P', 'O', 'U', 'D']);
    expect(SETTING_LABELS).toEqual({
      arrival: 'Arrival',
      whole: 'Whole-group instruction',
      independent: 'Independent work',
      small: 'Small group',
      partner: 'Partner / group work',
      transition: 'Hallway / transition',
      centers: 'Centers / free play',
      recess: 'Recess',
      lunch: 'Lunch',
    });
    expect(JUST_BEFORE_LABELS).toEqual({
      T: 'Peer took an item',
      W: 'Waiting for a turn',
      L: 'Lost a game or turn',
      P: 'Peer teased, bumped or crowded',
      O: 'Other peer interaction',
      U: 'Unknown',
      D: 'Adult gave a direction or correction',
    });
    expect(DEFAULT_EPISODE_DESCRIPTION).toBe(
      'Record hitting or skill use during a difficult moment. Use one row for the whole situation, even if the student hits more than once. Start a new row when that situation ends and another begins.',
    );
  });
});

describe('isLocalDateTime', () => {
  it.each(['2026-03-04T09:30', '2026-01-01T00:00', '2026-12-31T23:59', '2024-02-29T10:00'])(
    'accepts %s',
    (value) => {
      expect(isLocalDateTime(value)).toBe(true);
    },
  );

  it.each([
    '2026-02-30T10:00',
    '2026-02-29T10:00',
    '2026-01-01T24:00',
    '2026-01-01T10:60',
    '2026-01-01 10:00',
    '2026-01-01T10:00:00',
    '2026-13-01T10:00',
    '',
  ])('rejects %j', (value) => {
    expect(isLocalDateTime(value)).toBe(false);
  });

  it('rejects non-strings', () => {
    expect(isLocalDateTime(null)).toBe(false);
    expect(isLocalDateTime(20260304)).toBe(false);
  });
});

describe('isStudent', () => {
  it('accepts a well-formed student, including an episode with no skill', () => {
    expect(isStudent(student())).toBe(true);
    expect(isStudent(student({ episodes: [] }))).toBe(true);
  });

  it('accepts one to four skills and rejects zero or five', () => {
    expect(isStudent(student({ skills: ['a', 'b', 'c', 'd'] }))).toBe(true);
    expect(isStudent(student({ skills: [] }))).toBe(false);
    expect(isStudent(student({ skills: ['a', 'b', 'c', 'd', 'e'] }))).toBe(false);
  });

  it('rejects non-string skills', () => {
    expect(isStudent({ ...student(), skills: [1] })).toBe(false);
  });

  it('rejects an empty label or a missing id', () => {
    expect(isStudent(student({ label: '' }))).toBe(false);
    expect(isStudent({ ...student(), id: undefined })).toBe(false);
  });

  it('rejects an unknown setting or just-before code in an episode', () => {
    expect(isStudent(student({ episodes: [episode({ setting: 'gym' as never })] }))).toBe(false);
    expect(isStudent(student({ episodes: [episode({ justBefore: 'Z' as never })] }))).toBe(false);
  });

  it('rejects an episode with a non-boolean hit or invalid date', () => {
    expect(isStudent(student({ episodes: [{ ...episode(), hit: 'yes' as never }] }))).toBe(false);
    expect(isStudent(student({ episodes: [episode({ localDateTime: '2026-02-30T10:00' })] }))).toBe(
      false,
    );
  });

  it('does not check cross-student rules', () => {
    expect(isStudent(student({ episodes: [episode(), episode()] }))).toBe(true);
  });

  it('rejects non-objects', () => {
    expect(isStudent(null)).toBe(false);
    expect(isStudent('x')).toBe(false);
  });
});

describe('parseStoredRecord', () => {
  it('accepts a valid record and returns it unchanged', () => {
    const value = record([student(), student({ id: 's2', label: 'Student B' })]);
    expect(parseStoredRecord(value)).toEqual({ ok: true, record: value });
  });

  it('accepts a record with no students', () => {
    expect(parseStoredRecord(record([])).ok).toBe(true);
  });

  it('reports newer-version for an integer schema version above the current one', () => {
    expect(parseStoredRecord(record([], 2))).toEqual({ ok: false, reason: 'newer-version' });
  });

  it.each([
    ['null', null],
    ['an array', []],
    ['a missing schemaVersion', { students: [] }],
    ['schemaVersion 0', record([], 0)],
    ['a fractional schemaVersion', record([], 1.5)],
    ['a string schemaVersion', record([], '1')],
    ['students that is not an array', record('x' as never)],
    ['a malformed student', record([{ id: 's1' }])],
    [
      'an unknown setting code',
      record([student({ episodes: [episode({ setting: 'gym' as never })] })]),
    ],
    ['zero skills', record([student({ skills: [] })])],
    ['five skills', record([student({ skills: ['a', 'b', 'c', 'd', 'e'] })])],
    [
      'a bad date',
      record([student({ episodes: [episode({ localDateTime: '2026-01-01T24:00' })] })]),
    ],
    ['duplicate student ids', record([student(), student({ label: 'Other' })])],
    [
      'labels that clash ignoring case',
      record([student({ id: 'a', label: 'Ab' }), student({ id: 'b', label: 'aB' })]),
    ],
    [
      'duplicate episode ids within a student',
      record([student({ episodes: [episode(), episode()] })]),
    ],
  ])('rejects %s as invalid', (_name, value) => {
    expect(parseStoredRecord(value)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('allows the same episode id in different students', () => {
    const value = record([student(), student({ id: 's2', label: 'Student B' })]);
    expect(parseStoredRecord(value).ok).toBe(true);
  });
});
