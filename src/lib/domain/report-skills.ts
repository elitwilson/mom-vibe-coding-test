import type { Episode } from './model';
import { SETTING_LABELS } from './model';
import { formatEnglishList, sortEpisodesOldestFirst, timeGroupOf } from './report-categories';
import { groupInOrder } from './report-grouping';

export const SKILLS_TABLE_HEADERS = [
  'Skill',
  'Where and when',
  'Used without hitting',
  'Hit and also tried the skill',
] as const;

export interface SkillsTableRow {
  skill: string;
  whereAndWhen: string;
  usedWithoutHitting: number;
  hitAndAlsoTried: number;
}

export interface SkillsSection {
  heading: string;
  teaching: string;
  rows: SkillsTableRow[];
  effort: string | null;
  practice: string | null;
  noAttempts: string | null;
}

const episodeCount = (n: number): string => n + (n === 1 ? ' episode' : ' episodes');

const PRACTICE =
  'Each time a child tries a skill in a challenging situation, they get practice using it. If hitting also happens, the child still had a chance to practice the skill.';

/**
 * The original's `skillsSection`. `skills` is the student's current skills (1-4);
 * `name` is the display name chosen by the caller. Episodes in any order. Pure.
 */
export function skillsSection(
  episodes: readonly Episode[],
  skills: readonly string[],
  name: string,
): SkillsSection {
  const observed = sortEpisodesOldestFirst(episodes).filter((e) => e.skill);
  const heading = `${skills.length === 1 ? 'Skill' : 'Skills'} ${name} is working on`;
  const teaching = formatEnglishList(skills);

  const unobserved = skills.filter((skill) => !observed.some((e) => e.skill === skill));
  const noAttempts = unobserved.length
    ? `No attempts to use ${formatEnglishList(unobserved.map((s) => `“${s}”`))} were recorded during the dates shown.`
    : null;

  if (!observed.length) {
    return { heading, teaching, rows: [], effort: null, practice: null, noAttempts };
  }

  const rows = groupInOrder(observed, (e) =>
    JSON.stringify([e.skill, e.setting, timeGroupOf(e)]),
  ).map(([, group]): SkillsTableRow => {
    const [first] = group;
    const hits = group.filter((e) => e.hit).length;
    return {
      skill: first.skill,
      whereAndWhen: `${SETTING_LABELS[first.setting]}, ${timeGroupOf(first)}`,
      usedWithoutHitting: group.length - hits,
      hitAndAlsoTried: hits,
    };
  });

  const withoutHitting = observed.filter((e) => !e.hit).length;
  const withHitting = observed.length - withoutHitting;
  const effort: string[] = [];
  if (withoutHitting) {
    effort.push(`${name} used a skill without hitting in ${episodeCount(withoutHitting)}.`);
  }
  if (withHitting) {
    effort.push(
      `${name}${withoutHitting ? ' also' : ''} tried a skill in ${episodeCount(withHitting)} where hitting occurred.`,
    );
  }

  return { heading, teaching, rows, effort: effort.join(' '), practice: PRACTICE, noAttempts };
}
