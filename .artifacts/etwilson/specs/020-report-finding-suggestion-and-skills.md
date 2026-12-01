---
number: 020
story: STR-019
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-018]
scope_files:
  - src/lib/domain/report-grouping.ts
  - src/lib/domain/report-findings.ts
  - src/lib/domain/report-findings.test.ts
  - src/lib/domain/report-skills.ts
  - src/lib/domain/report-skills.test.ts
---

# Feature: Report finding, suggestion and skills section

## Summary
Port the original report's teacher-only finding and "What to try next week" suggestion (`findings`, lines 201–256 of `reference/No-Hitting-Report.html`) and the skills section content (`skillsSection`, lines 363–391, with `listFormat` and `episodeCount`, lines 269–270) into plain TypeScript under `src/lib/domain/`. Given the in-range episodes (and, for skills, the student's current skills and a display name), the functions return the exact strings and rows the original produces. Nothing here renders; STR-021 renders these outputs and adds the teacher-only marker, STR-022 chooses the display name. Every rule branch is pinned by an example test whose expected text is derived from the original's code, never from running the new code.

---

## Exposed contract

Binding for STR-021 (renders) and STR-022 (wires). Do not rename without updating dependents.

### `src/lib/domain/report-findings.ts`
```ts
import type { Episode } from './model';

export interface FindingAndSuggestion {
  /** Teacher-only finding shown in the summary. */
  finding: string;
  /** Teacher-only text for the "What to try next week" section. */
  suggestion: string;
}
/** The original's `findings`. Input: the in-range episodes, any order (sorted oldest first internally). Pure. */
export function findingAndSuggestion(episodes: readonly Episode[]): FindingAndSuggestion;
```

### `src/lib/domain/report-skills.ts`
```ts
import type { Episode } from './model';

export const SKILLS_TABLE_HEADERS: readonly [
  'Skill', 'Where and when', 'Used without hitting', 'Hit and also tried the skill'
];

export interface SkillsTableRow {
  skill: string;              // recorded wording
  whereAndWhen: string;       // '<Setting label>, <TimeGroup>'
  usedWithoutHitting: number;
  hitAndAlsoTried: number;
}

export interface SkillsSection {
  heading: string;            // 'Skill <name> is working on' | 'Skills <name> is working on'
  teaching: string;           // current skills as an English list
  rows: SkillsTableRow[];     // [] when nothing observed
  effort: string | null;      // the effort sentence(s), joined with ' ' as one paragraph; null when nothing observed
  practice: string | null;    // fixed practice sentence; null when nothing observed
  noAttempts: string | null;  // null when every current skill was observed
}
/**
 * The original's `skillsSection`. `skills` is the student's current skills (1–4, the app's invariant);
 * `name` is the display name chosen by the caller. Episodes in any order (sorted oldest first internally). Pure.
 */
export function skillsSection(episodes: readonly Episode[], skills: readonly string[], name: string): SkillsSection;
```

### `src/lib/domain/report-grouping.ts` (internal helper, shared by the two files above)
```ts
/** Groups in first-appearance order of key; each group keeps input order. */
export function groupInOrder<T>(items: readonly T[], key: (item: T) => string): Array<[string, T[]]>;
/** New array, stable-sorted by group size descending (ties keep first-appearance order). */
export function sortByCountDesc<T>(groups: readonly [string, T[]][]): Array<[string, T[]]>;
```

### Consumed from STR-018 (spec 019, `report-categories.ts`) — exact signatures
```ts
export function localDateOf(episode: Episode): string;
export function timeGroupOf(episode: Episode): TimeGroup;
export function sortEpisodesOldestFirst(episodes: readonly Episode[]): Episode[];
export function formatEnglishList(items: readonly string[]): string;
```
Labels come from `SETTING_LABELS` / `JUST_BEFORE_LABELS` in `model.ts`. Do not edit STR-018's files.

---

## Requirements

### Finding and suggestion
Applied to the episodes sorted oldest first. A *situation* is a (setting, justBefore) pair. *Recurring* = hit episodes grouped by situation in first-appearance order, stable-sorted by count descending. *Priority* = `recurring[0]`. Labels are used in all text. Checks run in this exact order (the original's):

1. If there is no priority, or priority has fewer than 2 episodes, or priority's count equals `recurring[1]`'s count:
   - if there are episodes and no priority (no hit episodes): the **no-hitting** pair;
   - otherwise: the **no-single-recurring** pair (this includes the empty-input case, ported faithfully though the report never calls it with no episodes).
2. `summary` = `"<Setting> · <Just before> appeared in <n> logged episodes with hitting, across <d> day(s)."` — separator is space, U+00B7, space; d = distinct `localDateOf` among priority episodes.
3. *Successes* = non-hit episodes with a skill in the priority situation, grouped by skill (first appearance), stable-sorted by count descending. If successes is non-empty and `top count !== second count` (an absent second counts as undefined, so a lone skill qualifies): the **single-top-skill** pair.
4. Else if successes has more than one skill: the **several-skills** pair. It lists **all** success skills in sorted order, each in curly quotes, joined with `", "` (not the list format) — e.g. counts A:2, B:2, C:1 list “A”, “B”, “C”.
5. *Practice time*: setting `recess` → `"before the next recess"`; `lunch` → `"before the next lunch"`; otherwise `"before the activity starts next time (<Setting>)"`.
6. *Attempted* = priority episodes with a skill, grouped by skill, stable-sorted by count descending. If justBefore is not Unknown and attempted is non-empty: the **attempted** pair; names = skills tied at the highest count, in sorted order, each in curly quotes; one name is used as-is, several are joined with `formatEnglishList`.
7. Else if justBefore is Waiting for a turn or Lost a game or turn: the **turn-taking** pair with that preparation.
8. Else if justBefore is Unknown: the **unknown** pair.
9. Else: the **fallback** pair.

Every string is character-for-character the original's: curly quotes U+201C/U+201D, apostrophe U+2019.

### Skills section
*Observed* = episodes (oldest first) with a non-empty skill.
- Heading: `"Skill <name> is working on"` when `skills.length === 1`, else `"Skills <name> is working on"`.
- Teaching: `formatEnglishList(skills)`.
- When anything is observed:
  - Rows: observed grouped by (skill, setting, time group) in first-appearance order; per group `usedWithoutHitting = size − hits`, `hitAndAlsoTried = hits`, `whereAndWhen = "<Setting label>, <timeGroupOf>"`.
  - Effort: `"<name> used a skill without hitting in <N episode(s)>."` if any used without hitting; `"<name> also tried a skill in <N episode(s)> where hitting occurred."` if any were tried during hitting — `" also"` dropped when none without hitting. `<N episode(s)>` is `"1 episode"` / `"<n> episodes"`. Both present → joined with one space.
  - Practice: `"Each time a child tries a skill in a challenging situation, they get practice using it. If hitting also happens, the child still had a chance to practice the skill."`
- When nothing is observed: `rows: []`, `effort: null`, `practice: null`.
- No-attempts: current skills with no observed episode whose skill equals it exactly (any outcome) → `"No attempts to use " + formatEnglishList(each in curly quotes) + " were recorded during the dates shown."`; `null` when there are none.
- A recorded skill wording that is not a current skill appears in rows under its recorded wording; it does not count toward the heading, teaching list, or satisfy any current skill's no-attempts check.

---

## Scope

### In Scope
- `findingAndSuggestion`, every branch above.
- `skillsSection`: heading, teaching list, rows, effort, practice, no-attempts.
- `SKILLS_TABLE_HEADERS` (the original's column headers, so the strings live with the domain).
- The small grouping helper.
- Example tests, one per branch/variation.

### Out of Scope
- Rendering, section titles ("What to try next week"), and the teacher-only marker/label (STR-021).
- Choosing the display name from first name / label (STR-022).
- The original's "Skills used during these dates" heading and the null section for zero current skills — the app always has 1–4 skills.
- Editing STR-018's files.

---

## Technical Approach
- **Entry points:** `findingAndSuggestion` and `skillsSection`, pure functions, no Svelte imports (domain layering rule).
- **Modules:**
  - `report-grouping.ts` — `groupInOrder` (Map-based, insertion order) and `sortByCountDesc` (copy + stable `Array.prototype.sort` by `b[1].length - a[1].length`). Both finding and skills code need first-appearance grouping, so it lives once here.
  - `report-findings.ts` — mirrors the original's control flow line for line. Compare codes, not labels, for branch tests: `justBefore === 'U' | 'W' | 'L'`, `setting === 'recess' | 'lunch'` (equivalent to the original's lower-cased label comparison). The situation key is `setting + '|' + justBefore` (codes; any unambiguous key works). The Unknown suggestion uses `SETTING_LABELS[setting].toLowerCase()`.
  - `report-skills.ts` — private `episodeCount(n)` (`n + (n === 1 ? ' episode' : ' episodes')`); the group key is `JSON.stringify([skill, setting, timeGroupOf(e)])` or equivalent.
- **Data model:** `Episode` from `model.ts` (`skill: ''` means none). Outputs per the Exposed contract.
- **Key design decisions:**
  - Port the original's quirks faithfully: the `!==` against a possibly undefined second count; listing all success skills (not only the tied ones) in the several-skills finding; the attempted branch skipped for Unknown; the attempted branch taking precedence over turn-taking; the success branches taking precedence over attempted.
  - `effort` is one string because the original renders both sentences in a single paragraph.
  - Functions sort their own input oldest first so tie order never depends on the caller.
  - "incident" → "episode" (epic decision) needs no change here: none of these strings contain "incident".

---

## Success Criteria

Test helper: a local `episode(localDateTime, setting, justBefore, hit, skill = '')` factory, as in spec 019's tests. Expected strings below are exact; `“ ” ’` are U+201C, U+201D, U+2019 and `·` is U+00B7.

Fixed suggestion texts (referenced below):
- **NO_HIT_SUGGESTION** = `Next week, watch during an activity where the student has already used a skill. When you see the skill again, tell the student exactly what you noticed. For example, “You asked for help while you were waiting for a turn.” Keep recording when the student tries a skill and any time hitting happens.`
- **NO_RECURRING_SUGGESTION** = `Next week, choose one activity to watch, such as lining up for lunch or taking turns at recess. If hitting happens during that activity, record what happened just before. Also record any time the student tries a skill they’re working on, even if there’s no hitting.`

### Finding and suggestion
- [ ] **No hitting:** three no-hit episodes with skills → finding `The selected dates show skill use without hitting in all 3 logged episodes.`, suggestion NO_HIT_SUGGESTION.
- [ ] **Priority below 2:** a single hit episode (plus any no-hit episodes) → finding `The hitting entries show no single recurring situation above the others.`, suggestion NO_RECURRING_SUGGESTION.
- [ ] **Tied top situations:** 2 hits at Recess · Waiting for a turn and 2 hits at Lunch · Lost a game or turn → the same no-single-recurring pair.
- [ ] **Single top skill (lone skill):** hits at Recess · Waiting on 2026-11-16 and 2026-11-17, plus one no-hit Recess · Waiting "Ask for help" → finding `Recess · Waiting for a turn appeared in 2 logged episodes with hitting, across 2 day(s). “Ask for help” was recorded without hitting in 1 episode(s) in that same situation.`; suggestion `Before the activity (Recess), remind the student of the skill you’ve been teaching: “Ask for help.” When you see the student use it in that situation, acknowledge what they did and help them follow through. Keep logging what happens in similar situations.`
- [ ] **Single top skill over a smaller second:** same situation, successes "Ask for help" ×2 and "Walk away" ×1 → finding ends `“Ask for help” was recorded without hitting in 2 episode(s) in that same situation.`
- [ ] **Several skills tied:** 2 hits at Lunch · Peer took an item, both on 2026-11-18, then no-hit Lunch · Peer took "Walk away" then "Ask for a break" → finding `Lunch · Peer took an item appeared in 2 logged episodes with hitting, across 1 day(s). Skills recorded without hitting in that situation include “Walk away”, “Ask for a break”.`; suggestion `Choose one of the skills listed above. Before the activity starts, remind the student of the skill you chose. When they use it, tell them what you noticed. Keep recording when the student tries the skill and any time hitting happens during that activity.`
- [ ] **Several skills lists all, in count order:** successes in appearance order C, A, B, A, B (counts A:2, B:2, C:1) → finding ends `include “A”, “B”, “C”.`
- [ ] **Attempted, one name, activity practice time:** 2 hits at Small group · Peer teased, bumped or crowded on two dates, one with skill "Ask for help" → finding `Small group · Peer teased, bumped or crowded appeared in 2 logged episodes with hitting, across 2 day(s). The student also tried “Ask for help” during episodes that included hitting.`; suggestion `Practice “Ask for help” briefly before the activity starts next time (Small group). Give a short reminder when that situation comes up, and tell the student what you noticed when they try the skill. Keep recording skill attempts and any hitting.`
- [ ] **Attempted, tied names, recess practice time:** 3 hits at Recess · Other peer interaction with skills "Walk away", "Ask for help", '' → finding ends `The student also tried “Walk away” and “Ask for help” during episodes that included hitting.`; suggestion `Practice one of the skills listed above briefly before the next recess. Give a short reminder when that situation comes up, and tell the student what you noticed when they try the skill. Keep recording skill attempts and any hitting.`
- [ ] **Branch precedence:** a Waiting for a turn priority whose hits include an attempted skill takes the attempted pair, not turn-taking; a priority with both a success and an attempted skill takes the single-top-skill pair.
- [ ] **Waiting for a turn:** 2 hits at Arrival · Waiting for a turn on 2026-11-16, no skills → finding `Arrival · Waiting for a turn appeared in 2 logged episodes with hitting, across 1 day(s).`; suggestion `Before the next turn-taking activity or the next game, show the student how they’ll know when it’s their turn. Practice a skill they can use while they wait, such as asking for the next turn. Give a quick reminder before the activity starts. When the student tries the skill, tell them what you noticed. Keep recording skill attempts and any hitting.`
- [ ] **Lost a game or turn:** 2 hits at Recess · Lost a game or turn, no skills → finding is the summary alone; suggestion `Before the next turn-taking activity or the next game, practice one skill the student can use if they lose the game or miss a turn. For example, they might ask when they can play again or ask for a short break. Give a quick reminder before the activity starts. When the student tries the skill, tell them what you noticed. Keep recording skill attempts and any hitting.`
- [ ] **Unknown (attempted branch skipped):** 2 hits at Whole-group instruction · Unknown on two dates, one with skill "Ask for help" → finding `Whole-group instruction · Unknown appeared in 2 logged episodes with hitting, across 2 day(s).`; suggestion `During whole-group instruction, watch what happens just before an episode. If you didn’t see how it began, ask a staff member or student who saw it, “What happened just before?” Record what they saw. If you still don’t know, choose Unknown.`
- [ ] **Fallback, lunch practice time:** 2 hits at Lunch · Adult gave a direction or correction, no skills → suggestion `Choose one skill you already teach that fits what happened before the hitting, and practice it briefly before the next lunch. Give a brief reminder when that situation comes up, and acknowledge the student when they use the skill.`; finding is the summary alone.
- [ ] **Fallback, activity practice time:** 2 hits at Independent work · Peer took an item → suggestion `Choose one skill you already teach that fits what happened before the hitting, and practice it briefly before the activity starts next time (Independent work). Give a brief reminder when that situation comes up, and acknowledge the student when they use the skill.`
- [ ] **Order independence:** the several-skills example given in reverse array order yields the same finding (input sorted oldest first internally).

### Skills section
Name "Sam" in all examples.
- [ ] **Heading:** skills `['Ask for help']` → `Skill Sam is working on`; three skills → `Skills Sam is working on`.
- [ ] **Teaching list:** `['Ask for help']` → `Ask for help`; two → `Ask for help and Walk away`; three → `Ask for help, Walk away, and Ask for a break`.
- [ ] **Rows, effort, practice, no-attempts:** skills `['Ask for help', 'Walk away', 'Ask for a break']`; episodes `2026-11-16T09:05` Recess no-hit "Ask for help", `2026-11-16T09:40` Recess hit "Ask for help", `2026-11-17T12:10` Lunch no-hit "Walk away", `2026-11-18T09:15` Recess no-hit "Ask for help", `2026-11-18T10:00` Arrival hit '' → rows `[{ skill: 'Ask for help', whereAndWhen: 'Recess, 9–10 a.m.', usedWithoutHitting: 2, hitAndAlsoTried: 1 }, { skill: 'Walk away', whereAndWhen: 'Lunch, Noon–1 p.m.', usedWithoutHitting: 1, hitAndAlsoTried: 0 }]`; effort `Sam used a skill without hitting in 3 episodes. Sam also tried a skill in 1 episode where hitting occurred.`; practice `Each time a child tries a skill in a challenging situation, they get practice using it. If hitting also happens, the child still had a chance to practice the skill.`; noAttempts `No attempts to use “Ask for a break” were recorded during the dates shown.`
- [ ] **Effort, only during hitting:** two hit episodes with skills → effort `Sam tried a skill in 2 episodes where hitting occurred.`
- [ ] **Effort, only without hitting, singular:** one no-hit episode with a skill → effort `Sam used a skill without hitting in 1 episode.`
- [ ] **Nothing observed:** only hit-only episodes, skills `['Ask for help', 'Walk away', 'Ask for a break']` → `rows: []`, `effort: null`, `practice: null`, noAttempts `No attempts to use “Ask for help”, “Walk away”, and “Ask for a break” were recorded during the dates shown.`
- [ ] **Two unobserved:** noAttempts `No attempts to use “Walk away” and “Ask for a break” were recorded during the dates shown.`
- [ ] **All observed:** noAttempts `null`.
- [ ] **Attempt during hitting counts as observed:** a current skill recorded only on a hit episode is not in noAttempts.
- [ ] **Renamed skill:** skills `['Ask an adult for help']`, one no-hit Recess episode at `09:05` with skill "Ask for help" → heading `Skill Sam is working on`, teaching `Ask an adult for help`, rows `[{ skill: 'Ask for help', whereAndWhen: 'Recess, 9–10 a.m.', usedWithoutHitting: 1, hitAndAlsoTried: 0 }]`, noAttempts `No attempts to use “Ask an adult for help” were recorded during the dates shown.`
- [ ] `SKILLS_TABLE_HEADERS` equals `['Skill', 'Where and when', 'Used without hitting', 'Hit and also tried the skill']`.
- [ ] `pnpm test`, `pnpm type-check` and `pnpm lint` pass.

---

## Tasks
- [ ] **Grouping helper:** `src/lib/domain/report-grouping.ts` with `groupInOrder` and `sortByCountDesc`. Covered through the findings/skills tests (tie order cases); no separate test file needed unless the coder finds a behavior not covered there.
- [ ] **Finding and suggestion:** `src/lib/domain/report-findings.ts` + `report-findings.test.ts`, one test per criterion in "Finding and suggestion". Depends on STR-018's `report-categories.ts` existing; if it has not merged yet, wait for it rather than stubbing its functions.
- [ ] **Skills section:** `src/lib/domain/report-skills.ts` + `report-skills.test.ts`, one test per criterion in "Skills section".
- [ ] **Gate:** run `pnpm test`, `pnpm type-check`, `pnpm lint`.

---

## Considerations
- Expected strings in tests must be typed from the original's code (or this spec), never pasted from the new code's output.
- Watch the punctuation in the single-top-skill suggestion: the period is inside the closing quote (`“Ask for help.” When…`), and the finding's skill sentence starts with a space before `“`.
- `formatEnglishList` is the en-US conjunction format, so three names get an Oxford comma; the several-skills finding deliberately does not use it.
- `d` counts distinct local dates (`localDateOf`), not 24-hour windows.
- The no-hitting finding says "the student", not the name; only skills-section sentences use the name.
- Test names describe behavior (e.g. "lists every success skill in count order"), never spec or story numbers.
