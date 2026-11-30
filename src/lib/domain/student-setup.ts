import { createId } from './id';
import { DEFAULT_EPISODE_DESCRIPTION, MAX_SKILLS, type Student } from './model';

export const DEFAULT_SKILLS: readonly string[] = [
  'Use words',
  'Take deep breaths',
  'Walk away',
  'Ask for help',
];

export const SUGGESTED_SKILLS: readonly string[] = [
  'Ask for help',
  'Ask for a turn',
  'Ask for a break',
  'Say “Please stop”',
  'Say “I need space”',
  'Step away',
  'Take three slow breaths',
  'Show a help or break card',
];

export const MAX_SKILL_LENGTH = 40;

/** New student with defaults; label is used as given (callers pass a checked label). */
export function createNewStudent(label: string, id: string = createId()): Student {
  return {
    id,
    label,
    skills: [...DEFAULT_SKILLS],
    episodeDescription: DEFAULT_EPISODE_DESCRIPTION,
    episodes: [],
  };
}

export type SkillsCheck =
  { ok: true; skills: string[] } | { ok: false; reason: 'none' | 'duplicate' | 'too-many' };

/** Checks in this order: none, duplicate (ignoring case), too-many. */
export function checkSkills(values: readonly string[]): SkillsCheck {
  const skills = values.map((v) => v.trim()).filter((v) => v !== '');
  if (skills.length === 0) return { ok: false, reason: 'none' };
  const seen = new Set(skills.map((s) => s.toLowerCase()));
  if (seen.size !== skills.length) return { ok: false, reason: 'duplicate' };
  if (skills.length > MAX_SKILLS) return { ok: false, reason: 'too-many' };
  return { ok: true, skills };
}

/** Skills padded with '' to MAX_SKILLS entries: the field values. */
export function skillFieldValues(skills: readonly string[]): string[] {
  return Array.from({ length: MAX_SKILLS }, (_, i) => skills[i] ?? '');
}
