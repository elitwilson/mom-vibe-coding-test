import { describe, it, expect } from 'vitest';
import type { Episode, Student } from './model';
import { reportNames, reportView } from './report-view';

function episode(localDateTime: string, hit: boolean, skill = ''): Episode {
  return {
    id: `e-${localDateTime}`,
    setting: 'recess',
    justBefore: 'D',
    hit,
    skill,
    localDateTime,
  };
}

function student(episodes: Episode[], skills: string[] = []): Student {
  return { id: 's1', label: 'P.L.', skills, episodeDescription: '', episodes };
}

const NO_NAMES = { fullName: 'P.L.', displayName: 'P.L.' };

describe('reportNames', () => {
  it('trims both names and joins them for the full name, using the first as display name', () => {
    expect(reportNames('  Pat ', ' Lee ', 'P.L.')).toEqual({
      fullName: 'Pat Lee',
      displayName: 'Pat',
    });
  });

  it('uses the first name alone when the last name is empty', () => {
    expect(reportNames('Pat', '', 'P.L.')).toEqual({ fullName: 'Pat', displayName: 'Pat' });
  });

  it('uses the last name as full name but the label as display name when the first name is empty', () => {
    expect(reportNames('', 'Lee', 'P.L.')).toEqual({ fullName: 'Lee', displayName: 'P.L.' });
  });

  it('falls back to the label for both when the names are blank', () => {
    expect(reportNames(' ', '', 'P.L.')).toEqual({ fullName: 'P.L.', displayName: 'P.L.' });
  });
});

describe('reportView', () => {
  const three = [
    episode('2026-11-16T09:05', true),
    episode('2026-11-17T09:05', false, 'Ask for help'),
    episode('2026-11-18T09:05', true),
  ];

  it('reports no-episodes for a student with no episodes', () => {
    expect(reportView(student([]), { from: '', through: '' }, NO_NAMES)).toEqual({
      kind: 'no-episodes',
    });
  });

  it('reports an empty range when no episode falls in the dates', () => {
    expect(
      reportView(student(three), { from: '2026-12-01', through: '2026-12-05' }, NO_NAMES),
    ).toEqual({ kind: 'empty-range', message: 'No entries in this date range' });
  });

  it('asks for an end date on or after the start when the dates are reversed', () => {
    expect(
      reportView(student(three), { from: '2026-11-20', through: '2026-11-16' }, NO_NAMES),
    ).toEqual({
      kind: 'empty-range',
      message: 'Choose an end date on or after the start date',
    });
  });

  it('assembles charts in day, time, setting, before order', () => {
    const view = reportView(student(three), { from: '', through: '' }, NO_NAMES);
    if (view.kind !== 'report') throw new Error('expected a report');
    expect(view.content.charts.map((c) => c.kind)).toEqual(['day', 'time', 'setting', 'before']);
  });

  it('returns the range as given when both bounds are set', () => {
    const range = { from: '2026-11-16', through: '2026-11-30' };
    const view = reportView(student(three), range, NO_NAMES);
    if (view.kind !== 'report') throw new Error('expected a report');
    expect(view.content.range).toEqual(range);
  });

  it('fills an unbounded side from the first and last in-range episode dates', () => {
    const view = reportView(student(three), { from: '', through: '2026-11-17' }, NO_NAMES);
    if (view.kind !== 'report') throw new Error('expected a report');
    expect(view.content.range).toEqual({ from: '2026-11-16', through: '2026-11-17' });
  });

  it('names the skills heading with the display name', () => {
    const view = reportView(
      student(three, ['Ask for help', 'Walk away']),
      { from: '', through: '' },
      { fullName: 'Pat', displayName: 'Pat' },
    );
    if (view.kind !== 'report') throw new Error('expected a report');
    expect(view.content.skills?.heading).toBe('Skills Pat is working on');
  });

  it('has no skills section when the student has no skills', () => {
    const view = reportView(student(three, []), { from: '', through: '' }, NO_NAMES);
    if (view.kind !== 'report') throw new Error('expected a report');
    expect(view.content.skills).toBeNull();
  });

  it('counts and lists only the episodes in range', () => {
    const view = reportView(
      student(three),
      { from: '2026-11-16', through: '2026-11-17' },
      NO_NAMES,
    );
    if (view.kind !== 'report') throw new Error('expected a report');
    expect(view.content.counts[0]).toEqual({ label: 'Logged episodes', count: 2 });
    expect(view.content.entries).toHaveLength(2);
  });
});
