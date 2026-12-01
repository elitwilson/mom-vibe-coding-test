import { describe, it, expect } from 'vitest';
import type { Episode, Student } from './model';
import {
  sortStudentsByLabel,
  episodeCountText,
  lastEpisodeDateTime,
  formatLocalDateTime,
  lastEpisodeText,
} from './student-summary';

function episode(id: string, localDateTime: string): Episode {
  return { id, setting: 'recess', justBefore: 'U', hit: true, skill: '', localDateTime };
}
function student(label: string, episodes: Episode[] = []): Student {
  return { id: label, label, skills: ['Use words'], episodeDescription: 'd', episodes };
}
const plain = (s: string) => s.replace(/[\u202f\u00a0]/g, ' ');

describe('sortStudentsByLabel', () => {
  it('orders labels alphabetically ignoring case without mutating the input', () => {
    const input = [student('carl'), student('Ben'), student('amy')];
    const sorted = sortStudentsByLabel(input);
    expect(sorted.map((s) => s.label)).toEqual(['amy', 'Ben', 'carl']);
    expect(input.map((s) => s.label)).toEqual(['carl', 'Ben', 'amy']);
  });

  it('orders numbers inside labels by value', () => {
    const sorted = sortStudentsByLabel([student('Student 10'), student('Student 2')]);
    expect(sorted.map((s) => s.label)).toEqual(['Student 2', 'Student 10']);
  });

  it('gives labels differing only by case a stable, deterministic order', () => {
    const a = sortStudentsByLabel([student('sam'), student('Sam')]).map((s) => s.label);
    const b = sortStudentsByLabel([student('Sam'), student('sam')]).map((s) => s.label);
    expect(a).toEqual(b);
  });
});

describe('episodeCountText', () => {
  it('uses the singular only for exactly one episode', () => {
    expect(episodeCountText(0)).toBe('0 episodes');
    expect(episodeCountText(1)).toBe('1 episode');
    expect(episodeCountText(5)).toBe('5 episodes');
  });
});

describe('lastEpisodeDateTime', () => {
  it('returns the latest localDateTime regardless of array order', () => {
    const s = student('a', [
      episode('1', '2026-11-28T10:15'),
      episode('2', '2026-11-30T08:00'),
      episode('3', '2026-11-29T23:59'),
    ]);
    expect(lastEpisodeDateTime(s)).toBe('2026-11-30T08:00');
  });

  it('returns null when the student has no episodes', () => {
    expect(lastEpisodeDateTime(student('a'))).toBeNull();
  });
});

describe('formatLocalDateTime', () => {
  it('formats short weekday, short month, date and short time from the stored wall-clock fields', () => {
    expect(plain(formatLocalDateTime('2026-11-28T10:15', 'en-US'))).toBe(
      'Sat, Nov 28, 2026, 10:15 AM',
    );
    expect(plain(formatLocalDateTime('2026-03-08T02:30', 'en-US'))).toBe(
      'Sun, Mar 8, 2026, 2:30 AM',
    );
  });
});

describe('lastEpisodeText', () => {
  it('says "No episodes yet" for a student without episodes', () => {
    expect(lastEpisodeText(student('a'), 'en-US')).toBe('No episodes yet');
  });

  it('formats the latest episode for a student with episodes', () => {
    const s = student('a', [episode('1', '2026-11-30T08:00'), episode('2', '2026-11-28T10:15')]);
    expect(plain(lastEpisodeText(s, 'en-US'))).toBe('Mon, Nov 30, 2026, 8:00 AM');
  });
});
