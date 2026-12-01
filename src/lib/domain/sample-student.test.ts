import { describe, it, expect } from 'vitest';
import { DEFAULT_EPISODE_DESCRIPTION, isStudent } from './model';
import { summaryCounts } from './report-figures';
import { findingAndSuggestion } from './report-findings';
import { SAMPLE_STATUS, SAMPLE_STUDENT } from './sample-student';

describe('SAMPLE_STUDENT', () => {
  it('is the original pretend log with its eight November episodes', () => {
    expect(SAMPLE_STUDENT.id).toBe('sample');
    expect(SAMPLE_STUDENT.label).toBe('Pretend student');
    expect(SAMPLE_STUDENT.skills).toEqual(['Ask for help', 'Walk away', 'Ask for a break']);
    expect(SAMPLE_STUDENT.episodeDescription).toBe(DEFAULT_EPISODE_DESCRIPTION);
    expect(SAMPLE_STUDENT.episodes).toEqual([
      {
        id: 'sample-1',
        localDateTime: '2026-11-16T10:38',
        setting: 'recess',
        justBefore: 'W',
        hit: true,
        skill: '',
      },
      {
        id: 'sample-2',
        localDateTime: '2026-11-16T11:42',
        setting: 'lunch',
        justBefore: 'U',
        hit: true,
        skill: '',
      },
      {
        id: 'sample-3',
        localDateTime: '2026-11-17T10:44',
        setting: 'recess',
        justBefore: 'W',
        hit: false,
        skill: 'Ask for help',
      },
      {
        id: 'sample-4',
        localDateTime: '2026-11-19T09:16',
        setting: 'independent',
        justBefore: 'D',
        hit: true,
        skill: '',
      },
      {
        id: 'sample-5',
        localDateTime: '2026-11-19T10:41',
        setting: 'recess',
        justBefore: 'W',
        hit: true,
        skill: 'Ask for help',
      },
      {
        id: 'sample-6',
        localDateTime: '2026-11-19T10:49',
        setting: 'recess',
        justBefore: 'W',
        hit: true,
        skill: '',
      },
      {
        id: 'sample-7',
        localDateTime: '2026-11-20T11:08',
        setting: 'recess',
        justBefore: 'P',
        hit: true,
        skill: '',
      },
      {
        id: 'sample-8',
        localDateTime: '2026-11-20T12:55',
        setting: 'centers',
        justBefore: 'T',
        hit: false,
        skill: 'Walk away',
      },
    ]);
  });

  it('is accepted as a stored student', () => {
    expect(isStudent(SAMPLE_STUDENT)).toBe(true);
  });

  it('gives the report summary counts the original shows for its pretend log', () => {
    expect(summaryCounts(SAMPLE_STUDENT.episodes).map((c) => [c.label, c.count])).toEqual([
      ['Logged episodes', 8],
      ['Hit only', 5],
      ['Used a skill without hitting', 2],
      ['Hit and also tried a skill', 1],
    ]);
  });

  it('yields the recess waiting-for-a-turn finding under the report rules', () => {
    expect(findingAndSuggestion(SAMPLE_STUDENT.episodes).finding).toBe(
      'Recess · Waiting for a turn appeared in 3 logged episodes with hitting, across 2 day(s). “Ask for help” was recorded without hitting in 1 episode(s) in that same situation.',
    );
  });
});

describe('SAMPLE_STATUS', () => {
  it('tells the viewer the log is pretend', () => {
    expect(SAMPLE_STATUS).toBe('Showing a pretend log.');
  });
});
