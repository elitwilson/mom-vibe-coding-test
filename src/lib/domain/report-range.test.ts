import { describe, it, expect } from 'vitest';
import type { Episode } from './model';
import {
  episodesInRange,
  defaultRange,
  emptyRangeMessage,
  displayedRange,
  formatLocalDate,
  formatLocalTime,
} from './report-range';

function episode(localDateTime: string): Episode {
  return {
    id: localDateTime,
    setting: 'recess',
    justBefore: 'U',
    hit: true,
    skill: '',
    localDateTime,
  };
}
const plain = (s: string) => s.replace(/[\u202f\u00a0]/g, ' ');
const dates = (list: Episode[]) => list.map((e) => e.localDateTime.slice(0, 10));

describe('episodesInRange', () => {
  const all = [
    episode('2026-11-20T09:00'),
    episode('2026-11-17T09:00'),
    episode('2026-11-19T23:59'),
    episode('2026-11-16T09:00'),
  ];

  it('keeps episodes on both inclusive bounds, oldest first from unsorted input', () => {
    const result = episodesInRange(all, { from: '2026-11-17', through: '2026-11-19' });
    expect(dates(result)).toEqual(['2026-11-17', '2026-11-19']);
  });

  it('treats an empty bound as unbounded on that side', () => {
    expect(dates(episodesInRange(all, { from: '', through: '2026-11-17' }))).toEqual([
      '2026-11-16',
      '2026-11-17',
    ]);
    expect(dates(episodesInRange(all, { from: '2026-11-19', through: '' }))).toEqual([
      '2026-11-19',
      '2026-11-20',
    ]);
    expect(episodesInRange(all, { from: '', through: '' })).toHaveLength(4);
  });
});

describe('defaultRange', () => {
  it('spans the first through last episode date regardless of array order', () => {
    const list = [
      episode('2026-11-18T09:00'),
      episode('2026-11-16T09:00'),
      episode('2026-11-20T09:00'),
    ];
    expect(defaultRange(list)).toEqual({ from: '2026-11-16', through: '2026-11-20' });
  });

  it('is unbounded when there are no episodes', () => {
    expect(defaultRange([])).toEqual({ from: '', through: '' });
  });
});

describe('emptyRangeMessage', () => {
  it('asks for a later end date when From is after Through', () => {
    expect(emptyRangeMessage({ from: '2026-11-20', through: '2026-11-16' })).toBe(
      'Choose an end date on or after the start date',
    );
  });

  it('says there are no entries otherwise', () => {
    expect(emptyRangeMessage({ from: '2026-12-01', through: '' })).toBe(
      'No entries in this date range',
    );
    expect(emptyRangeMessage({ from: '2026-11-01', through: '2026-11-05' })).toBe(
      'No entries in this date range',
    );
  });
});

describe('displayedRange', () => {
  const inRange = [episode('2026-11-16T09:00'), episode('2026-11-18T09:00')];

  it('fills empty bounds from the first and last in-range dates', () => {
    expect(displayedRange({ from: '', through: '' }, inRange)).toEqual({
      from: '2026-11-16',
      through: '2026-11-18',
    });
  });

  it('returns set bounds as given', () => {
    expect(displayedRange({ from: '2026-11-01', through: '2026-11-30' }, inRange)).toEqual({
      from: '2026-11-01',
      through: '2026-11-30',
    });
  });
});

describe('localized report date and time', () => {
  it('formats a calendar date as a medium date', () => {
    expect(formatLocalDate('2026-11-16', 'en-US')).toBe('Nov 16, 2026');
  });

  it('formats a local date-time as a short time', () => {
    expect(plain(formatLocalTime('2026-11-16T09:05', 'en-US'))).toBe('9:05 AM');
    expect(plain(formatLocalTime('2026-11-16T13:30', 'en-US'))).toBe('1:30 PM');
  });
});
