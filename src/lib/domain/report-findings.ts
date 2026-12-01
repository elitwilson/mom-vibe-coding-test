import type { Episode } from './model';
import { JUST_BEFORE_LABELS, SETTING_LABELS } from './model';
import { groupInOrder, sortByCountDesc } from './report-grouping';
import { formatEnglishList, localDateOf, sortEpisodesOldestFirst } from './report-categories';

export interface FindingAndSuggestion {
  /** Teacher-only finding shown in the summary. */
  finding: string;
  /** Teacher-only text for the "What to try next week" section. */
  suggestion: string;
}

const NO_HIT_SUGGESTION =
  'Next week, watch during an activity where the student has already used a skill. When you see the skill again, tell the student exactly what you noticed. For example, “You asked for help while you were waiting for a turn.” Keep recording when the student tries a skill and any time hitting happens.';
const NO_RECURRING_SUGGESTION =
  'Next week, choose one activity to watch, such as lining up for lunch or taking turns at recess. If hitting happens during that activity, record what happened just before. Also record any time the student tries a skill they’re working on, even if there’s no hitting.';

const situationOf = (e: Episode): string => `${e.setting}|${e.justBefore}`;
const quoted = (skill: string): string => `“${skill}”`;

/** The original's `findings`. Input: the in-range episodes, any order (sorted oldest first internally). Pure. */
export function findingAndSuggestion(episodes: readonly Episode[]): FindingAndSuggestion {
  const sorted = sortEpisodesOldestFirst(episodes);
  const recurring = sortByCountDesc(
    groupInOrder(
      sorted.filter((e) => e.hit),
      situationOf,
    ),
  );
  const priority = recurring[0]?.[1];
  if (!priority || priority.length < 2 || priority.length === recurring[1]?.[1].length) {
    if (sorted.length && !priority) {
      return {
        finding: `The selected dates show skill use without hitting in all ${sorted.length} logged episodes.`,
        suggestion: NO_HIT_SUGGESTION,
      };
    }
    return {
      finding: 'The hitting entries show no single recurring situation above the others.',
      suggestion: NO_RECURRING_SUGGESTION,
    };
  }

  const [first] = priority;
  const settingLabel = SETTING_LABELS[first.setting];
  const beforeLabel = JUST_BEFORE_LABELS[first.justBefore];
  const days = new Set(priority.map(localDateOf)).size;
  const summary = `${settingLabel} · ${beforeLabel} appeared in ${priority.length} logged episodes with hitting, across ${days} day(s).`;

  const successes = sortByCountDesc(
    groupInOrder(
      sorted.filter((e) => !e.hit && e.skill && situationOf(e) === situationOf(first)),
      (e) => e.skill,
    ),
  );
  if (successes.length && successes[0][1].length !== successes[1]?.[1].length) {
    const [skill, uses] = successes[0];
    return {
      finding: `${summary} ${quoted(skill)} was recorded without hitting in ${uses.length} episode(s) in that same situation.`,
      suggestion: `Before the activity (${settingLabel}), remind the student of the skill you’ve been teaching: “${skill}.” When you see the student use it in that situation, acknowledge what they did and help them follow through. Keep logging what happens in similar situations.`,
    };
  }
  if (successes.length > 1) {
    const names = successes.map(([skill]) => quoted(skill)).join(', ');
    return {
      finding: `${summary} Skills recorded without hitting in that situation include ${names}.`,
      suggestion:
        'Choose one of the skills listed above. Before the activity starts, remind the student of the skill you chose. When they use it, tell them what you noticed. Keep recording when the student tries the skill and any time hitting happens during that activity.',
    };
  }

  const practiceTime =
    first.setting === 'recess' || first.setting === 'lunch'
      ? `before the next ${first.setting}`
      : `before the activity starts next time (${settingLabel})`;
  const attempted = sortByCountDesc(
    groupInOrder(
      priority.filter((e) => e.skill),
      (e) => e.skill,
    ),
  );
  if (first.justBefore !== 'U' && attempted.length) {
    const top = attempted[0][1].length;
    const names = attempted
      .filter(([, uses]) => uses.length === top)
      .map(([skill]) => quoted(skill));
    return {
      finding: `${summary} The student also tried ${names.length === 1 ? names[0] : formatEnglishList(names)} during episodes that included hitting.`,
      suggestion: `Practice ${names.length === 1 ? names[0] : 'one of the skills listed above'} briefly ${practiceTime}. Give a short reminder when that situation comes up, and tell the student what you noticed when they try the skill. Keep recording skill attempts and any hitting.`,
    };
  }
  if (first.justBefore === 'W' || first.justBefore === 'L') {
    const preparation =
      first.justBefore === 'W'
        ? 'show the student how they’ll know when it’s their turn. Practice a skill they can use while they wait, such as asking for the next turn.'
        : 'practice one skill the student can use if they lose the game or miss a turn. For example, they might ask when they can play again or ask for a short break.';
    return {
      finding: summary,
      suggestion: `Before the next turn-taking activity or the next game, ${preparation} Give a quick reminder before the activity starts. When the student tries the skill, tell them what you noticed. Keep recording skill attempts and any hitting.`,
    };
  }
  if (first.justBefore === 'U') {
    return {
      finding: summary,
      suggestion: `During ${settingLabel.toLowerCase()}, watch what happens just before an episode. If you didn’t see how it began, ask a staff member or student who saw it, “What happened just before?” Record what they saw. If you still don’t know, choose Unknown.`,
    };
  }
  return {
    finding: summary,
    suggestion: `Choose one skill you already teach that fits what happened before the hitting, and practice it briefly ${practiceTime}. Give a brief reminder when that situation comes up, and acknowledge the student when they use the skill.`,
  };
}
