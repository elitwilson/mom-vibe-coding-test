import { describe, expect, it } from 'vitest';
import {
  DELETE_EPISODE_REFUSED,
  EPISODE_DELETED_MESSAGE,
  EPISODE_NOT_FOUND_MESSAGE,
  episodeResultMessage,
  episodeSummary,
  outcomeText,
} from './episode-text';
import { formatLocalDateTime } from './student-summary';
import type { Episode } from './model';

const episode: Episode = {
  id: 'e1',
  setting: 'recess',
  justBefore: 'W',
  hit: true,
  skill: 'Use words',
  localDateTime: '2026-03-05T09:07',
};
const when = formatLocalDateTime('2026-03-05T09:07', 'en-US');
const summary = `Recess · Waiting for a turn · Hit + used skill: Use words · ${when}`;

describe('outcomeText', () => {
  it.each([
    [{ hit: true, skill: '' }, 'Hit'],
    [{ hit: false, skill: 'Use words' }, 'Used skill: Use words'],
    [{ hit: true, skill: 'Use words' }, 'Hit + used skill: Use words'],
  ])('words the outcome of %o as %s', (input, expected) => {
    expect(outcomeText(input)).toBe(expected);
  });
});

describe('episodeSummary', () => {
  it('joins setting, just-before, outcome and formatted time with middle dots', () => {
    expect(episodeSummary(episode, 'en-US')).toBe(summary);
  });
});

describe('episodeResultMessage', () => {
  it.each([
    ['new', 'saved', `Saved for Sam · ${summary}`],
    [
      'new',
      'kept-for-session',
      `Added for this session. Download the log before closing. · ${summary}`,
    ],
    ['edit', 'saved', `Changes saved for Sam · ${summary}`],
    [
      'edit',
      'kept-for-session',
      `Changes kept for this session. Download the log before closing. · ${summary}`,
    ],
  ] as const)('words a %s episode that was %s', (kind, outcome, expected) => {
    expect(episodeResultMessage(kind, outcome, 'Sam', episode, 'en-US')).toBe(expected);
  });
});

describe('fixed episode messages', () => {
  it('uses the exact wording for not-found, refused delete and deleted', () => {
    expect(EPISODE_NOT_FOUND_MESSAGE).toBe('That episode is no longer in this log.');
    expect(DELETE_EPISODE_REFUSED).toBe(
      'This browser could not save the change. No episode was deleted.',
    );
    expect(EPISODE_DELETED_MESSAGE).toBe('Episode deleted.');
  });
});
