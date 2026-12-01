import { describe, it, expect } from 'vitest';
import type { Episode, SettingCode } from './model';
import { SKILLS_TABLE_HEADERS, skillsSection } from './report-skills';

function episode(localDateTime: string, setting: SettingCode, hit: boolean, skill = ''): Episode {
  return {
    id: `${localDateTime}-${setting}-${skill}`,
    setting,
    justBefore: 'U',
    hit,
    skill,
    localDateTime,
  };
}

const PRACTICE =
  'Each time a child tries a skill in a challenging situation, they get practice using it. If hitting also happens, the child still had a chance to practice the skill.';
const THREE = ['Ask for help', 'Walk away', 'Ask for a break'];

describe('skillsSection heading and teaching list', () => {
  it('uses the singular heading for one current skill', () => {
    expect(skillsSection([], ['Ask for help'], 'Sam').heading).toBe('Skill Sam is working on');
  });

  it('uses the plural heading for several current skills', () => {
    expect(skillsSection([], THREE, 'Sam').heading).toBe('Skills Sam is working on');
  });

  it('lists one, two and three current skills as an English list', () => {
    expect(skillsSection([], ['Ask for help'], 'Sam').teaching).toBe('Ask for help');
    expect(skillsSection([], ['Ask for help', 'Walk away'], 'Sam').teaching).toBe(
      'Ask for help and Walk away',
    );
    expect(skillsSection([], THREE, 'Sam').teaching).toBe(
      'Ask for help, Walk away, and Ask for a break',
    );
  });
});

describe('skillsSection observed skill use', () => {
  it('builds rows, effort, practice and no-attempts text from observed episodes', () => {
    const result = skillsSection(
      [
        episode('2026-11-16T09:05', 'recess', false, 'Ask for help'),
        episode('2026-11-16T09:40', 'recess', true, 'Ask for help'),
        episode('2026-11-17T12:10', 'lunch', false, 'Walk away'),
        episode('2026-11-18T09:15', 'recess', false, 'Ask for help'),
        episode('2026-11-18T10:00', 'arrival', true),
      ],
      THREE,
      'Sam',
    );
    expect(result.rows).toEqual([
      {
        skill: 'Ask for help',
        whereAndWhen: 'Recess, 9–10 a.m.',
        usedWithoutHitting: 2,
        hitAndAlsoTried: 1,
      },
      {
        skill: 'Walk away',
        whereAndWhen: 'Lunch, Noon–1 p.m.',
        usedWithoutHitting: 1,
        hitAndAlsoTried: 0,
      },
    ]);
    expect(result.effort).toBe(
      'Sam used a skill without hitting in 3 episodes. Sam also tried a skill in 1 episode where hitting occurred.',
    );
    expect(result.practice).toBe(PRACTICE);
    expect(result.noAttempts).toBe(
      'No attempts to use “Ask for a break” were recorded during the dates shown.',
    );
  });

  it('keeps one skill in separate rows when the setting or the time of day differs', () => {
    const result = skillsSection(
      [
        episode('2026-11-16T09:05', 'recess', false, 'Ask for help'),
        episode('2026-11-16T10:05', 'recess', true, 'Ask for help'),
        episode('2026-11-17T09:10', 'lunch', false, 'Ask for help'),
      ],
      THREE,
      'Sam',
    );
    expect(result.rows).toEqual([
      {
        skill: 'Ask for help',
        whereAndWhen: 'Recess, 9–10 a.m.',
        usedWithoutHitting: 1,
        hitAndAlsoTried: 0,
      },
      {
        skill: 'Ask for help',
        whereAndWhen: 'Recess, 10–11 a.m.',
        usedWithoutHitting: 0,
        hitAndAlsoTried: 1,
      },
      {
        skill: 'Ask for help',
        whereAndWhen: 'Lunch, 9–10 a.m.',
        usedWithoutHitting: 1,
        hitAndAlsoTried: 0,
      },
    ]);
  });

  it('drops "also" from the effort when skills were only tried during hitting', () => {
    const result = skillsSection(
      [
        episode('2026-11-16T09:05', 'recess', true, 'Ask for help'),
        episode('2026-11-17T09:05', 'recess', true, 'Walk away'),
      ],
      THREE,
      'Sam',
    );
    expect(result.effort).toBe('Sam tried a skill in 2 episodes where hitting occurred.');
  });

  it('uses the singular episode count when one episode had a skill without hitting', () => {
    const result = skillsSection(
      [episode('2026-11-16T09:05', 'recess', false, 'Ask for help')],
      THREE,
      'Sam',
    );
    expect(result.effort).toBe('Sam used a skill without hitting in 1 episode.');
  });
});

describe('skillsSection with no observed skill use', () => {
  it('returns no rows, effort or practice and lists every skill as unattempted', () => {
    const result = skillsSection(
      [episode('2026-11-16T09:05', 'recess', true), episode('2026-11-17T09:05', 'lunch', true)],
      THREE,
      'Sam',
    );
    expect(result.rows).toEqual([]);
    expect(result.effort).toBeNull();
    expect(result.practice).toBeNull();
    expect(result.noAttempts).toBe(
      'No attempts to use “Ask for help”, “Walk away”, and “Ask for a break” were recorded during the dates shown.',
    );
  });
});

describe('skillsSection no-attempts text', () => {
  it('lists two unobserved skills without a serial comma', () => {
    const result = skillsSection(
      [episode('2026-11-16T09:05', 'recess', false, 'Ask for help')],
      THREE,
      'Sam',
    );
    expect(result.noAttempts).toBe(
      'No attempts to use “Walk away” and “Ask for a break” were recorded during the dates shown.',
    );
  });

  it('is null when every current skill was observed', () => {
    const result = skillsSection(
      [
        episode('2026-11-16T09:05', 'recess', false, 'Ask for help'),
        episode('2026-11-16T09:15', 'recess', false, 'Walk away'),
        episode('2026-11-16T09:25', 'recess', false, 'Ask for a break'),
      ],
      THREE,
      'Sam',
    );
    expect(result.noAttempts).toBeNull();
  });

  it('counts a skill recorded only during hitting as observed', () => {
    const result = skillsSection(
      [episode('2026-11-16T09:05', 'recess', true, 'Ask for help')],
      ['Ask for help'],
      'Sam',
    );
    expect(result.noAttempts).toBeNull();
  });

  it('keeps a renamed skill under its recorded wording and still flags the current skill as unattempted', () => {
    const result = skillsSection(
      [episode('2026-11-16T09:05', 'recess', false, 'Ask for help')],
      ['Ask an adult for help'],
      'Sam',
    );
    expect(result.heading).toBe('Skill Sam is working on');
    expect(result.teaching).toBe('Ask an adult for help');
    expect(result.rows).toEqual([
      {
        skill: 'Ask for help',
        whereAndWhen: 'Recess, 9–10 a.m.',
        usedWithoutHitting: 1,
        hitAndAlsoTried: 0,
      },
    ]);
    expect(result.noAttempts).toBe(
      'No attempts to use “Ask an adult for help” were recorded during the dates shown.',
    );
  });
});

describe('SKILLS_TABLE_HEADERS', () => {
  it('lists the skills table column headers in order', () => {
    expect([...SKILLS_TABLE_HEADERS]).toEqual([
      'Skill',
      'Where and when',
      'Used without hitting',
      'Hit and also tried the skill',
    ]);
  });
});
