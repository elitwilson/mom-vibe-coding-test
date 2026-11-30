import { describe, expect, it } from 'vitest';
import {
  DEFAULT_SKILLS,
  MAX_SKILL_LENGTH,
  SUGGESTED_SKILLS,
  checkSkills,
  createNewStudent,
  skillFieldValues,
} from './student-setup';
import { DEFAULT_EPISODE_DESCRIPTION, isStudent } from './model';

describe('createNewStudent', () => {
  it('builds a student with the default skills, default description and no episodes', () => {
    expect(createNewStudent('Student A', 'id-1')).toEqual({
      id: 'id-1',
      label: 'Student A',
      skills: ['Use words', 'Take deep breaths', 'Walk away', 'Ask for help'],
      episodeDescription: DEFAULT_EPISODE_DESCRIPTION,
      episodes: [],
    });
  });

  it('gives each student its own copy of the default skills', () => {
    const s = createNewStudent('Student A', 'id-1');
    s.skills.push('Extra');
    s.skills[0] = 'Changed';
    expect(DEFAULT_SKILLS).toEqual(['Use words', 'Take deep breaths', 'Walk away', 'Ask for help']);
  });

  it('generates a distinct UUID-shaped id when none is given', () => {
    const a = createNewStudent('A');
    const b = createNewStudent('B');
    expect(a.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(a.id).not.toBe(b.id);
  });

  it('produces a student the stored-record check accepts', () => {
    expect(isStudent(createNewStudent('Student A'))).toBe(true);
  });
});

describe('suggested skills', () => {
  it('lists the eight suggestions in order with curly quotes', () => {
    expect([...SUGGESTED_SKILLS]).toEqual([
      'Ask for help',
      'Ask for a turn',
      'Ask for a break',
      'Say “Please stop”',
      'Say “I need space”',
      'Step away',
      'Take three slow breaths',
      'Show a help or break card',
    ]);
  });

  it('limits a skill to 40 characters', () => {
    expect(MAX_SKILL_LENGTH).toBe(40);
  });
});

describe('checkSkills', () => {
  it('trims values, drops blanks and keeps the order', () => {
    expect(checkSkills(['', ' Walk away ', '', 'Ask for help'])).toEqual({
      ok: true,
      skills: ['Walk away', 'Ask for help'],
    });
  });

  it('refuses when every value is blank', () => {
    expect(checkSkills(['', ' ', '', ''])).toEqual({ ok: false, reason: 'none' });
  });

  it('refuses two values equal ignoring case', () => {
    expect(checkSkills(['Walk away', 'walk AWAY', '', ''])).toEqual({
      ok: false,
      reason: 'duplicate',
    });
  });

  it('refuses more than four values', () => {
    expect(checkSkills(['a', 'b', 'c', 'd', 'e'])).toEqual({ ok: false, reason: 'too-many' });
  });

  it('reports duplicate before too-many', () => {
    expect(checkSkills(['a', 'A', 'c', 'd', 'e'])).toEqual({ ok: false, reason: 'duplicate' });
  });
});

describe('skillFieldValues', () => {
  it('pads the skills with blanks to four field values', () => {
    expect(skillFieldValues(['A', 'B'])).toEqual(['A', 'B', '', '']);
  });

  it('returns four skills unchanged', () => {
    expect(skillFieldValues(['A', 'B', 'C', 'D'])).toEqual(['A', 'B', 'C', 'D']);
  });
});
