import { describe, it, expect } from 'vitest';
import type { Episode, JustBeforeCode, SettingCode } from './model';
import { findingAndSuggestion } from './report-findings';

function episode(
  localDateTime: string,
  setting: SettingCode,
  justBefore: JustBeforeCode,
  hit: boolean,
  skill = '',
): Episode {
  return {
    id: `${localDateTime}-${setting}-${justBefore}-${skill}`,
    setting,
    justBefore,
    hit,
    skill,
    localDateTime,
  };
}

const NO_HIT_SUGGESTION =
  'Next week, watch during an activity where the student has already used a skill. When you see the skill again, tell the student exactly what you noticed. For example, “You asked for help while you were waiting for a turn.” Keep recording when the student tries a skill and any time hitting happens.';
const NO_RECURRING_SUGGESTION =
  'Next week, choose one activity to watch, such as lining up for lunch or taking turns at recess. If hitting happens during that activity, record what happened just before. Also record any time the student tries a skill they’re working on, even if there’s no hitting.';

describe('findingAndSuggestion without a recurring situation', () => {
  it('reports skill use without hitting when no episode involved hitting', () => {
    const result = findingAndSuggestion([
      episode('2026-11-16T09:05', 'recess', 'W', false, 'Ask for help'),
      episode('2026-11-17T09:05', 'recess', 'W', false, 'Ask for help'),
      episode('2026-11-18T09:05', 'lunch', 'T', false, 'Walk away'),
    ]);
    expect(result).toEqual({
      finding: 'The selected dates show skill use without hitting in all 3 logged episodes.',
      suggestion: NO_HIT_SUGGESTION,
    });
  });

  it('reports no single recurring situation when the top situation has fewer than 2 hits', () => {
    const result = findingAndSuggestion([
      episode('2026-11-16T09:05', 'recess', 'W', true),
      episode('2026-11-17T09:05', 'lunch', 'T', false, 'Walk away'),
    ]);
    expect(result).toEqual({
      finding: 'The hitting entries show no single recurring situation above the others.',
      suggestion: NO_RECURRING_SUGGESTION,
    });
  });

  it('reports no single recurring situation when the top two situations tie', () => {
    const result = findingAndSuggestion([
      episode('2026-11-16T09:05', 'recess', 'W', true),
      episode('2026-11-16T09:30', 'recess', 'W', true),
      episode('2026-11-17T12:05', 'lunch', 'L', true),
      episode('2026-11-17T12:30', 'lunch', 'L', true),
    ]);
    expect(result).toEqual({
      finding: 'The hitting entries show no single recurring situation above the others.',
      suggestion: NO_RECURRING_SUGGESTION,
    });
  });

  it('reports no single recurring situation for an empty episode list', () => {
    expect(findingAndSuggestion([]).finding).toBe(
      'The hitting entries show no single recurring situation above the others.',
    );
  });
});

describe('findingAndSuggestion for a recurring situation with successes', () => {
  it('names a lone success skill as the single top skill', () => {
    const result = findingAndSuggestion([
      episode('2026-11-16T09:05', 'recess', 'W', true),
      episode('2026-11-17T09:05', 'recess', 'W', true),
      episode('2026-11-17T09:40', 'recess', 'W', false, 'Ask for help'),
    ]);
    expect(result).toEqual({
      finding:
        'Recess · Waiting for a turn appeared in 2 logged episodes with hitting, across 2 day(s). “Ask for help” was recorded without hitting in 1 episode(s) in that same situation.',
      suggestion:
        'Before the activity (Recess), remind the student of the skill you’ve been teaching: “Ask for help.” When you see the student use it in that situation, acknowledge what they did and help them follow through. Keep logging what happens in similar situations.',
    });
  });

  it('names the most frequent success skill when it beats the second', () => {
    const result = findingAndSuggestion([
      episode('2026-11-16T09:05', 'recess', 'W', true),
      episode('2026-11-17T09:05', 'recess', 'W', true),
      episode('2026-11-17T09:40', 'recess', 'W', false, 'Walk away'),
      episode('2026-11-18T09:40', 'recess', 'W', false, 'Ask for help'),
      episode('2026-11-19T09:40', 'recess', 'W', false, 'Ask for help'),
    ]);
    expect(
      result.finding.endsWith(
        '“Ask for help” was recorded without hitting in 2 episode(s) in that same situation.',
      ),
    ).toBe(true);
  });

  it('lists tied success skills in appearance order with a short follow-up', () => {
    const result = findingAndSuggestion(severalSkillsEpisodes());
    expect(result).toEqual({
      finding:
        'Lunch · Peer took an item appeared in 2 logged episodes with hitting, across 1 day(s). Skills recorded without hitting in that situation include “Walk away”, “Ask for a break”.',
      suggestion:
        'Choose one of the skills listed above. Before the activity starts, remind the student of the skill you chose. When they use it, tell them what you noticed. Keep recording when the student tries the skill and any time hitting happens during that activity.',
    });
  });

  it('lists every success skill in count order, not only the tied ones', () => {
    const result = findingAndSuggestion([
      episode('2026-11-16T12:05', 'lunch', 'T', true),
      episode('2026-11-16T12:10', 'lunch', 'T', true),
      episode('2026-11-17T12:05', 'lunch', 'T', false, 'C'),
      episode('2026-11-17T12:10', 'lunch', 'T', false, 'A'),
      episode('2026-11-17T12:15', 'lunch', 'T', false, 'B'),
      episode('2026-11-17T12:20', 'lunch', 'T', false, 'A'),
      episode('2026-11-17T12:25', 'lunch', 'T', false, 'B'),
    ]);
    expect(result.finding.endsWith('include “A”, “B”, “C”.')).toBe(true);
  });

  it('gives the same finding regardless of input order', () => {
    const forward = findingAndSuggestion(severalSkillsEpisodes());
    const reversed = findingAndSuggestion([...severalSkillsEpisodes()].reverse());
    expect(reversed).toEqual(forward);
  });

  it('prefers the single-top-skill pair over the attempted pair', () => {
    const result = findingAndSuggestion([
      episode('2026-11-16T09:05', 'recess', 'W', true, 'Walk away'),
      episode('2026-11-17T09:05', 'recess', 'W', true),
      episode('2026-11-17T09:40', 'recess', 'W', false, 'Ask for help'),
    ]);
    expect(result.finding).toContain('“Ask for help” was recorded without hitting in 1 episode(s)');
    expect(result.suggestion.startsWith('Before the activity (Recess), remind')).toBe(true);
  });
});

function severalSkillsEpisodes(): Episode[] {
  return [
    episode('2026-11-18T12:05', 'lunch', 'T', true),
    episode('2026-11-18T12:20', 'lunch', 'T', true),
    episode('2026-11-19T12:05', 'lunch', 'T', false, 'Walk away'),
    episode('2026-11-19T12:30', 'lunch', 'T', false, 'Ask for a break'),
  ];
}

describe('findingAndSuggestion for skills attempted during hitting', () => {
  it('names a single attempted skill and practices it before an activity', () => {
    const result = findingAndSuggestion([
      episode('2026-11-16T10:05', 'small', 'P', true, 'Ask for help'),
      episode('2026-11-17T10:05', 'small', 'P', true),
    ]);
    expect(result).toEqual({
      finding:
        'Small group · Peer teased, bumped or crowded appeared in 2 logged episodes with hitting, across 2 day(s). The student also tried “Ask for help” during episodes that included hitting.',
      suggestion:
        'Practice “Ask for help” briefly before the activity starts next time (Small group). Give a short reminder when that situation comes up, and tell the student what you noticed when they try the skill. Keep recording skill attempts and any hitting.',
    });
  });

  it('joins tied attempted skills as a list and practices before the next recess', () => {
    const result = findingAndSuggestion([
      episode('2026-11-16T09:05', 'recess', 'O', true, 'Walk away'),
      episode('2026-11-17T09:05', 'recess', 'O', true, 'Ask for help'),
      episode('2026-11-18T09:05', 'recess', 'O', true),
    ]);
    expect(
      result.finding.endsWith(
        'The student also tried “Walk away” and “Ask for help” during episodes that included hitting.',
      ),
    ).toBe(true);
    expect(result.suggestion).toBe(
      'Practice one of the skills listed above briefly before the next recess. Give a short reminder when that situation comes up, and tell the student what you noticed when they try the skill. Keep recording skill attempts and any hitting.',
    );
  });

  it('prefers the attempted pair over turn-taking for a waiting situation', () => {
    const result = findingAndSuggestion([
      episode('2026-11-16T09:05', 'arrival', 'W', true, 'Ask for help'),
      episode('2026-11-17T09:05', 'arrival', 'W', true),
    ]);
    expect(result.finding).toContain('The student also tried “Ask for help”');
    expect(result.suggestion.startsWith('Practice “Ask for help” briefly')).toBe(true);
  });
});

describe('findingAndSuggestion without any skill use in the recurring situation', () => {
  it('suggests turn-taking preparation for waiting for a turn', () => {
    const result = findingAndSuggestion([
      episode('2026-11-16T08:30', 'arrival', 'W', true),
      episode('2026-11-16T08:45', 'arrival', 'W', true),
    ]);
    expect(result).toEqual({
      finding:
        'Arrival · Waiting for a turn appeared in 2 logged episodes with hitting, across 1 day(s).',
      suggestion:
        'Before the next turn-taking activity or the next game, show the student how they’ll know when it’s their turn. Practice a skill they can use while they wait, such as asking for the next turn. Give a quick reminder before the activity starts. When the student tries the skill, tell them what you noticed. Keep recording skill attempts and any hitting.',
    });
  });

  it('suggests losing-a-game practice for lost a game or turn', () => {
    const result = findingAndSuggestion([
      episode('2026-11-16T09:05', 'recess', 'L', true),
      episode('2026-11-17T09:05', 'recess', 'L', true),
    ]);
    expect(result).toEqual({
      finding:
        'Recess · Lost a game or turn appeared in 2 logged episodes with hitting, across 2 day(s).',
      suggestion:
        'Before the next turn-taking activity or the next game, practice one skill the student can use if they lose the game or miss a turn. For example, they might ask when they can play again or ask for a short break. Give a quick reminder before the activity starts. When the student tries the skill, tell them what you noticed. Keep recording skill attempts and any hitting.',
    });
  });

  it('skips the attempted pair when what happened just before is unknown', () => {
    const result = findingAndSuggestion([
      episode('2026-11-16T09:05', 'whole', 'U', true, 'Ask for help'),
      episode('2026-11-17T09:05', 'whole', 'U', true),
    ]);
    expect(result).toEqual({
      finding:
        'Whole-group instruction · Unknown appeared in 2 logged episodes with hitting, across 2 day(s).',
      suggestion:
        'During whole-group instruction, watch what happens just before an episode. If you didn’t see how it began, ask a staff member or student who saw it, “What happened just before?” Record what they saw. If you still don’t know, choose Unknown.',
    });
  });

  it('falls back to a generic suggestion practicing before the next lunch', () => {
    const result = findingAndSuggestion([
      episode('2026-11-16T12:05', 'lunch', 'D', true),
      episode('2026-11-17T12:05', 'lunch', 'D', true),
    ]);
    expect(result).toEqual({
      finding:
        'Lunch · Adult gave a direction or correction appeared in 2 logged episodes with hitting, across 2 day(s).',
      suggestion:
        'Choose one skill you already teach that fits what happened before the hitting, and practice it briefly before the next lunch. Give a brief reminder when that situation comes up, and acknowledge the student when they use the skill.',
    });
  });

  it('falls back to a generic suggestion naming the activity for other settings', () => {
    const result = findingAndSuggestion([
      episode('2026-11-16T10:05', 'independent', 'T', true),
      episode('2026-11-17T10:05', 'independent', 'T', true),
    ]);
    expect(result.suggestion).toBe(
      'Choose one skill you already teach that fits what happened before the hitting, and practice it briefly before the activity starts next time (Independent work). Give a brief reminder when that situation comes up, and acknowledge the student when they use the skill.',
    );
  });
});
