import { describe, expect, it } from 'vitest';
import {
  chooseJustBefore,
  chooseSetting,
  chooseSkill,
  draftFromEpisode,
  draftToEpisode,
  hasUnsavedChanges,
  isDraftComplete,
  newDraft,
  setHit,
  setTime,
  toLocalDateTime,
  type EpisodeDraft,
} from './episode-draft';
import type { Episode } from './model';

const now = () => new Date(2026, 2, 5, 9, 7, 42);
const later = () => new Date(2026, 2, 6, 15, 30, 0);

const saved: Episode = {
  id: 'e1',
  setting: 'recess',
  justBefore: 'W',
  hit: true,
  skill: 'Old wording',
  localDateTime: '2026-03-05T09:07',
};

function complete(): EpisodeDraft {
  return setTime(
    chooseJustBefore(chooseSetting(setHit(newDraft(), true), 'recess'), 'W'),
    '2026-03-05T09:07',
  );
}

describe('toLocalDateTime', () => {
  it('gives local wall-clock time to the minute, zero-padded', () => {
    expect(toLocalDateTime(new Date(2026, 0, 2, 3, 4, 59))).toBe('2026-01-02T03:04');
    expect(toLocalDateTime(new Date(2026, 11, 31, 23, 59, 0))).toBe('2026-12-31T23:59');
  });
});

describe('episode draft time stamping', () => {
  it('has no time on a new draft', () => {
    expect(newDraft().localDateTime).toBeNull();
  });

  it('stamps the clock time on the first setting choice', () => {
    expect(chooseSetting(newDraft(), 'recess', now).localDateTime).toBe('2026-03-05T09:07');
  });

  it('stamps the clock time on the first just-before choice', () => {
    expect(chooseJustBefore(newDraft(), 'W', now).localDateTime).toBe('2026-03-05T09:07');
  });

  it('does not stamp when Hit or a skill is chosen', () => {
    expect(setHit(newDraft(), true).localDateTime).toBeNull();
    expect(chooseSkill(newDraft(), 'Use words').localDateTime).toBeNull();
  });

  it('keeps the first stamp on a later choice', () => {
    const d = chooseJustBefore(chooseSetting(newDraft(), 'recess', now), 'W', later);
    expect(d.localDateTime).toBe('2026-03-05T09:07');
  });

  it('replaces the time when it is set explicitly', () => {
    const d = setTime(chooseSetting(newDraft(), 'recess', now), '2026-03-01T14:30');
    expect(d.localDateTime).toBe('2026-03-01T14:30');
  });

  it('does not re-stamp after the teacher clears the time', () => {
    const cleared = setTime(chooseSetting(newDraft(), 'recess', now), '');
    expect(chooseJustBefore(cleared, 'W', later).localDateTime).toBe('');
  });

  it('does not mutate the draft it was given', () => {
    const d = newDraft();
    chooseSetting(d, 'recess', now);
    expect(d).toEqual(newDraft());
  });
});

describe('isDraftComplete', () => {
  it('is true with hit only and true with skill only', () => {
    expect(isDraftComplete(complete())).toBe(true);
    expect(isDraftComplete(chooseSkill(setHit(complete(), false), 'Use words'))).toBe(true);
  });

  it('is false when the setting is missing', () => {
    expect(isDraftComplete({ ...complete(), setting: null })).toBe(false);
  });

  it('is false when the just-before answer is missing', () => {
    expect(isDraftComplete({ ...complete(), justBefore: null })).toBe(false);
  });

  it.each([[null], [''], ['2026-02-30T10:00']])('is false when the time is %j', (time) => {
    expect(isDraftComplete({ ...complete(), localDateTime: time })).toBe(false);
  });

  it('is false when neither Hit nor a skill is recorded', () => {
    expect(isDraftComplete(setHit(complete(), false))).toBe(false);
  });
});

describe('hasUnsavedChanges', () => {
  it('is false for a new draft with nothing entered', () => {
    expect(hasUnsavedChanges(newDraft())).toBe(false);
  });

  it.each([
    ['a setting', (d: EpisodeDraft) => chooseSetting(d, 'recess', now)],
    ['a just-before answer', (d: EpisodeDraft) => chooseJustBefore(d, 'W', now)],
    ['Hit on', (d: EpisodeDraft) => setHit(d, true)],
    ['a skill', (d: EpisodeDraft) => chooseSkill(d, 'Use words')],
    ['a time alone', (d: EpisodeDraft) => setTime(d, '2026-03-01T14:30')],
  ])('is true for a new draft with %s', (_n, change) => {
    expect(hasUnsavedChanges(change(newDraft()))).toBe(true);
  });

  it('is false for an edit draft that matches the saved episode', () => {
    expect(hasUnsavedChanges(draftFromEpisode(saved))).toBe(false);
  });

  it.each([
    [
      'setting',
      (d: EpisodeDraft) => chooseSetting(d, 'lunch'),
      (d: EpisodeDraft) => chooseSetting(d, 'recess'),
    ],
    [
      'just-before',
      (d: EpisodeDraft) => chooseJustBefore(d, 'T'),
      (d: EpisodeDraft) => chooseJustBefore(d, 'W'),
    ],
    ['hit', (d: EpisodeDraft) => setHit(d, false), (d: EpisodeDraft) => setHit(d, true)],
    [
      'skill',
      (d: EpisodeDraft) => chooseSkill(d, 'Other'),
      (d: EpisodeDraft) => chooseSkill(d, 'Old wording'),
    ],
    [
      'time',
      (d: EpisodeDraft) => setTime(d, '2026-03-06T10:00'),
      (d: EpisodeDraft) => setTime(d, '2026-03-05T09:07'),
    ],
  ])('tracks the %s of an edit draft and clears when it is changed back', (_n, change, back) => {
    const changed = change(draftFromEpisode(saved));
    expect(hasUnsavedChanges(changed)).toBe(true);
    expect(hasUnsavedChanges(back(changed))).toBe(false);
  });
});

describe('draftToEpisode', () => {
  it('gives a complete new draft the generated id and the draft values', () => {
    const d = chooseSkill(complete(), 'Use words');
    expect(draftToEpisode(d, () => 'fresh')).toEqual({
      id: 'fresh',
      setting: 'recess',
      justBefore: 'W',
      hit: true,
      skill: 'Use words',
      localDateTime: '2026-03-05T09:07',
    });
  });

  it('keeps the original id for an edit draft', () => {
    const d = chooseSkill(draftFromEpisode(saved), 'New');
    expect(draftToEpisode(d, () => 'ignored').id).toBe('e1');
  });

  it('throws RangeError for an incomplete draft', () => {
    expect(() => draftToEpisode(newDraft())).toThrow(RangeError);
  });
});

describe('draftFromEpisode', () => {
  it('holds exactly the episode values, including skill wording no longer offered', () => {
    const d = draftFromEpisode(saved);
    expect(d.skill).toBe('Old wording');
    expect(d.setting).toBe('recess');
    expect(d.justBefore).toBe('W');
    expect(d.hit).toBe(true);
    expect(d.localDateTime).toBe('2026-03-05T09:07');
  });

  it('converts straight back to an episode deep-equal to the original', () => {
    expect(draftToEpisode(draftFromEpisode(saved))).toEqual(saved);
  });
});
