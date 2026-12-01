import { describe, it, expect } from 'vitest';
import type { Episode, JustBeforeCode, SettingCode } from './model';
import { JUST_BEFORE_LABELS, SETTING_LABELS } from './model';
import {
  REPORT_DAYS,
  TIME_GROUPS,
  REPORT_SETTING_CODES,
  REPORT_JUST_BEFORE_CODES,
  REPORT_OUTCOMES,
  localDateOf,
  timeGroupOf,
  weekdayOf,
  outcomeOf,
  sortEpisodesOldestFirst,
  formatEnglishList,
} from './report-categories';

function episode(
  localDateTime: string,
  hit = true,
  skill = '',
  setting: SettingCode = 'recess',
  justBefore: JustBeforeCode = 'U',
  id = localDateTime,
): Episode {
  return { id, setting, justBefore, hit, skill, localDateTime };
}

describe('report category constants', () => {
  it('lists the time-of-day groups in order with en dashes', () => {
    expect(TIME_GROUPS).toEqual([
      'Before 9 a.m.',
      '9–10 a.m.',
      '10–11 a.m.',
      '11 a.m.–noon',
      'Noon–1 p.m.',
      '1 p.m. or later',
    ]);
  });

  it('lists just-before choices with Adult before Unknown', () => {
    expect(REPORT_JUST_BEFORE_CODES.map((c) => JUST_BEFORE_LABELS[c])).toEqual([
      'Peer took an item',
      'Waiting for a turn',
      'Lost a game or turn',
      'Peer teased, bumped or crowded',
      'Other peer interaction',
      'Adult gave a direction or correction',
      'Unknown',
    ]);
  });

  it('lists settings in the report order and days Monday to Sunday', () => {
    expect(REPORT_SETTING_CODES.map((c) => SETTING_LABELS[c])).toEqual([
      'Arrival',
      'Whole-group instruction',
      'Independent work',
      'Small group',
      'Partner / group work',
      'Hallway / transition',
      'Centers / free play',
      'Recess',
      'Lunch',
    ]);
    expect(REPORT_DAYS).toEqual([
      'Monday',
      'Tuesday',
      'Wednesday',
      'Thursday',
      'Friday',
      'Saturday',
      'Sunday',
    ]);
  });

  it('lists the three outcomes in order', () => {
    expect(REPORT_OUTCOMES).toEqual([
      'Hit only',
      'Used a skill without hitting',
      'Hit and also tried a skill',
    ]);
  });
});

describe('timeGroupOf', () => {
  it.each([
    ['2026-11-16T08:59', 'Before 9 a.m.'],
    ['2026-11-16T09:00', '9–10 a.m.'],
    ['2026-11-16T10:30', '10–11 a.m.'],
    ['2026-11-16T11:00', '11 a.m.–noon'],
    ['2026-11-16T12:59', 'Noon–1 p.m.'],
    ['2026-11-16T13:00', '1 p.m. or later'],
    ['2026-11-16T23:59', '1 p.m. or later'],
    ['2026-11-16T00:00', 'Before 9 a.m.'],
  ])('puts %s in %s', (value, group) => {
    expect(timeGroupOf(episode(value))).toBe(group);
  });
});

describe('weekdayOf and localDateOf', () => {
  it('names the weekday of the calendar date regardless of time of day', () => {
    expect(weekdayOf(episode('2026-11-16T00:00'))).toBe('Monday');
    expect(weekdayOf(episode('2026-11-16T23:59'))).toBe('Monday');
    expect(weekdayOf(episode('2026-11-22T12:00'))).toBe('Sunday');
  });

  it('returns the date part of the local date-time', () => {
    expect(localDateOf(episode('2026-11-16T09:05'))).toBe('2026-11-16');
  });
});

describe('outcomeOf', () => {
  it('classifies hit with skill, hit only, and skill without hitting', () => {
    expect(outcomeOf(episode('2026-11-16T09:00', true, 'Ask'))).toBe('Hit and also tried a skill');
    expect(outcomeOf(episode('2026-11-16T09:00', true, ''))).toBe('Hit only');
    expect(outcomeOf(episode('2026-11-16T09:00', false, 'Ask'))).toBe(
      'Used a skill without hitting',
    );
  });
});

describe('sortEpisodesOldestFirst', () => {
  it('returns a new oldest-first array, stable for equal times, leaving the input alone', () => {
    const a = episode('2026-11-17T09:00', true, '', 'recess', 'U', 'a');
    const b = episode('2026-11-16T09:00', true, '', 'recess', 'U', 'b');
    const c = episode('2026-11-16T09:00', true, '', 'recess', 'U', 'c');
    const input = [a, b, c];
    const sorted = sortEpisodesOldestFirst(input);
    expect(sorted.map((e) => e.id)).toEqual(['b', 'c', 'a']);
    expect(sorted).not.toBe(input);
    expect(input.map((e) => e.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('formatEnglishList', () => {
  it('joins one, two and three items as an English conjunction list', () => {
    expect(formatEnglishList(['A'])).toBe('A');
    expect(formatEnglishList(['A', 'B'])).toBe('A and B');
    expect(formatEnglishList(['A', 'B', 'C'])).toBe('A, B, and C');
  });
});
