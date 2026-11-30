import { describe, expect, it } from 'vitest';
import { sortEpisodesNewestFirst } from './episode-order';
import type { Episode } from './model';

function at(id: string, localDateTime: string): Episode {
  return { id, setting: 'recess', justBefore: 'W', hit: true, skill: '', localDateTime };
}

describe('sortEpisodesNewestFirst', () => {
  it('orders by date and time, newest first', () => {
    const sorted = sortEpisodesNewestFirst([
      at('a', '2026-03-01T08:00'),
      at('b', '2026-03-03T08:00'),
      at('c', '2026-03-02T08:00'),
    ]);
    expect(sorted.map((e) => e.id)).toEqual(['b', 'c', 'a']);
  });

  it('puts the episode entered later (later array position) first when times are equal', () => {
    const sorted = sortEpisodesNewestFirst([
      at('first', '2026-03-01T08:00'),
      at('second', '2026-03-01T08:00'),
    ]);
    expect(sorted.map((e) => e.id)).toEqual(['second', 'first']);
  });

  it('sorts a back-dated episode added last by its date, not to the top', () => {
    const sorted = sortEpisodesNewestFirst([
      at('old', '2026-03-01T08:00'),
      at('new', '2026-03-05T08:00'),
      at('backdated', '2026-03-02T08:00'),
    ]);
    expect(sorted.map((e) => e.id)).toEqual(['new', 'backdated', 'old']);
  });

  it('returns a new array and leaves the input order alone', () => {
    const input = [at('a', '2026-03-01T08:00'), at('b', '2026-03-03T08:00')];
    const sorted = sortEpisodesNewestFirst(input);
    expect(sorted).not.toBe(input);
    expect(input.map((e) => e.id)).toEqual(['a', 'b']);
  });
});
