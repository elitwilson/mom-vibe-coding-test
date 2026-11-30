---
number: 013
story: STR-012
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: []
scope_files:
  - src/lib/domain/student-log.ts
  - src/lib/domain/student-log.test.ts
  - src/lib/domain/model.ts
  - src/lib/domain/model.test.ts
  - src/lib/domain/episode-text.ts
  - src/lib/domain/episode-text.test.ts
  - src/lib/domain/episode-order.ts
  - src/lib/domain/episode-order.test.ts
  - src/lib/domain/episode-draft.ts
  - src/lib/domain/episode-draft.test.ts
---

# Feature: Episode operations and recording rules

## Summary
This adds the plain-TypeScript domain layer that the recording screens (Record, the episode table, edit and delete) are built on. `StudentLog` gains add, update and delete for a single episode, following the existing commit semantics. New modules give the original's wording for outcomes, summaries and result messages, the order of the episode table, and a pure model of an episode being drafted: when the time stamps, when Save is enabled, whether there is unsaved work, and conversion between a draft and an `Episode`. The screens in STR-013 to STR-015 only wire these up. They never re-derive the rules.

---

## Exposed contract

Stories STR-013 to STR-015 build against these exact names, signatures and paths. Everything lives under `src/lib/domain/` and has no Svelte imports.

### `src/lib/domain/model.ts` (one change)
```ts
// Was module-private; now exported so StudentLog can refuse to write an unloadable episode.
export function isEpisode(value: unknown): value is Episode;
```

### `src/lib/domain/student-log.ts`
```ts
export type CommitResult =
  | { outcome: 'saved' }
  | { outcome: 'kept-for-session' }
  | {
      outcome: 'refused';
      reason: 'save-failed' | 'label-in-use' | 'id-in-use' | 'student-not-found' | 'episode-not-found';
    };

class StudentLog {
  /** Non-destructive. Appends to the student's episodes (array end = most recently entered). */
  addEpisode(studentId: string, episode: Episode): CommitResult;
  /** Non-destructive. Replaces in place the episode with episode.id; position is unchanged. */
  updateEpisode(studentId: string, episode: Episode): CommitResult;
  /** Destructive. */
  deleteEpisode(studentId: string, episodeId: string): CommitResult;
}
```
Possible results:
- `addEpisode`: `saved`, `kept-for-session`, or refused with `student-not-found` or `id-in-use`.
- `updateEpisode`: `saved`, `kept-for-session`, or refused with `student-not-found` or `episode-not-found`.
- `deleteEpisode`: `saved`, or refused with `student-not-found`, `episode-not-found` or `save-failed`.

`addEpisode` and `updateEpisode` throw `RangeError` when `isEpisode(episode)` is false. This is a programming error, never a user path. It mirrors `setSkills`, so an unloadable record is never written.

### `src/lib/domain/episode-text.ts`
```ts
export function outcomeText(episode: Pick<Episode, 'hit' | 'skill'>): string;
export function episodeSummary(episode: Episode, locale?: string): string;
export function episodeResultMessage(
  kind: 'new' | 'edit',
  outcome: 'saved' | 'kept-for-session',
  label: string,
  episode: Episode,
  locale?: string,
): string;
export const EPISODE_NOT_FOUND_MESSAGE = 'That episode is no longer in this log.';
export const DELETE_EPISODE_REFUSED = 'This browser could not save the change. No episode was deleted.';
export const EPISODE_DELETED_MESSAGE = 'Episode deleted.';
```

### `src/lib/domain/episode-order.ts`
```ts
/** New array; newest localDateTime first; ties: later array position (entered later) first. */
export function sortEpisodesNewestFirst(episodes: readonly Episode[]): Episode[];
```

### `src/lib/domain/episode-draft.ts`
```ts
export type Clock = () => Date;

export interface EpisodeDraft {
  readonly setting: SettingCode | null;
  readonly justBefore: JustBeforeCode | null;
  readonly hit: boolean;
  /** '' when no skill is chosen. */
  readonly skill: string;
  /** null = not stamped yet. Otherwise the stamped or typed value, which may be invalid (e.g. '' after the teacher clears the field). */
  readonly localDateTime: string | null;
  /** The saved episode this draft edits; null for a new episode. */
  readonly original: Episode | null;
}

export function newDraft(): EpisodeDraft;
export function draftFromEpisode(episode: Episode): EpisodeDraft;
export function chooseSetting(draft: EpisodeDraft, setting: SettingCode, now?: Clock): EpisodeDraft;
export function chooseJustBefore(draft: EpisodeDraft, justBefore: JustBeforeCode, now?: Clock): EpisodeDraft;
export function setHit(draft: EpisodeDraft, hit: boolean): EpisodeDraft;
/** '' clears the skill. Not checked against the student's current skills. */
export function chooseSkill(draft: EpisodeDraft, skill: string): EpisodeDraft;
/** Explicit time from the "Episode date and time" field; stored as given. */
export function setTime(draft: EpisodeDraft, value: string): EpisodeDraft;
export function isDraftComplete(draft: EpisodeDraft): boolean;
/** New draft: anything entered. Edit draft: any value differs from `original`. Drives the leave guard. */
export function hasUnsavedChanges(draft: EpisodeDraft): boolean;
/** Throws RangeError when !isDraftComplete(draft). New id from makeId for a new draft; original.id for an edit. */
export function draftToEpisode(draft: EpisodeDraft, makeId?: () => string): Episode;
/** Local wall-clock time of `date`, truncated to the minute: 'YYYY-MM-DDTHH:MM'. */
export function toLocalDateTime(date: Date): LocalDateTime;
```
Defaults: `now = () => new Date()` and `makeId = createId` (from `./id`). All draft functions are pure: they return a new draft and never mutate their input.

---

## Requirements
- Adding an episode to a known student, with an id that student does not already have, puts it in memory. The result is `saved` when storage saved and `kept-for-session` when it did not.
- Adding to an unknown student is refused `student-not-found`. Adding with an id the student already has is refused `id-in-use`. Neither changes memory, writes to storage or notifies.
- Updating replaces the student's episode with the same id at the same position. The result is `saved` or `kept-for-session`, as for adding.
- Updating for an unknown student is refused `student-not-found`. Updating an id the student lacks is refused `episode-not-found`. Neither writes nor notifies.
- Deleting removes the episode and returns `saved` when storage saves.
- When the delete's save fails, the delete is refused `save-failed` and the episode stays in memory.
- Deleting for an unknown student or an unknown id is refused before any save attempt.
- Every successful or kept-for-session commit notifies subscribers once. The student's other episodes and every other student stay deep-equal to before.
- The log stores a copy of the episode passed in. Mutating the caller's object afterwards does not change the log.
- Outcome text is one of:
  - `Hit` (hit only)
  - `Used skill: <skill>` (skill only)
  - `Hit + used skill: <skill>` (both)
- The episode summary is `<setting label> · <just-before label> · <outcome text> · <formatLocalDateTime(localDateTime)>`.
- Result messages, where `<summary>` is the episode summary:
  - new + saved: `Saved for <label> · <summary>`
  - new + kept-for-session: `Added for this session. Download the log before closing. · <summary>`
  - edit + saved: `Changes saved for <label> · <summary>`
  - edit + kept-for-session: `Changes kept for this session. Download the log before closing. · <summary>`
- The fixed messages are:
  - `That episode is no longer in this log.`
  - `This browser could not save the change. No episode was deleted.`
  - `Episode deleted.`
- Table order is newest `localDateTime` first. Equal times put the one entered later first. A back-dated episode added last sorts by its date and time, not to the top.
- A new draft has no time.
  - The first `chooseSetting` or `chooseJustBefore` stamps the clock's local time, to the minute.
  - `setHit` and `chooseSkill` never stamp.
  - Once `localDateTime` is non-null, later choices never re-stamp. This includes after the teacher clears the field to `''`, as in the original.
  - `setTime` replaces whatever is there.
- A draft is complete only when all of these hold:
  - it has a setting
  - it has a just-before answer
  - `isLocalDateTime(localDateTime)` is true
  - `hit` is true or `skill !== ''`
- A new draft has unsaved changes when any of these holds:
  - a setting is chosen
  - a just-before answer is chosen
  - Hit is on
  - a skill is non-empty
  - the time is non-null
- An edit draft has unsaved changes only while one of setting, justBefore, hit, skill or localDateTime differs from `original`. Changing a value back clears it.
- A complete new draft converts to an `Episode` with a fresh id. A complete edit draft keeps `original.id`.
- A saved episode converts to a draft holding exactly its values, including skill wording that is not among the student's current skills.

---

## Scope

### In Scope
- `addEpisode`, `updateEpisode`, `deleteEpisode` on `StudentLog`, plus the `episode-not-found` reason.
- Exporting `isEpisode` from `model.ts`.
- `episode-text.ts`, `episode-order.ts`, `episode-draft.ts` and their unit tests.

### Out of Scope
- Any screen, route, component, notice or leave-guard wiring (STR-013 to STR-015).
- Dialog wording such as "Delete this episode?" and the "Edit episode from <time>" accessible name. Those are screen strings and belong to the stories that build them.
- CSV format and restore changes.
- Multiple skills per episode.
- Checking a chosen skill against the student's current skills.

---

## Technical Approach
- **Entry points:** the screens call the draft functions as the teacher taps, use `isDraftComplete` for Save's disabled state and `hasUnsavedChanges` for the guard, then call `draftToEpisode` followed by `log.addEpisode` or `log.updateEpisode`. They map the `CommitResult` to `episodeResultMessage` or `EPISODE_NOT_FOUND_MESSAGE`.
- **`StudentLog` methods** follow the existing pattern exactly:
  - `structuredClone` the input.
  - Locate the student by index and return refusals before any commit.
  - Build a new `students` array in which only the target student is a new object, with a new `episodes` array.
  - Call `this.commit(next, kind)`.
  - `commit` already handles saving, the mode change and notifying. No new commit logic.
- **Array order records entry order.** `addEpisode` appends to the end, so a later index means entered later. This matches `addStudent`'s append. CSV download writes episodes in array order and restore reads them back in file order, so entry order survives a round trip. `updateEpisode` keeps the position. (The original prepended. Our choice is the opposite end but is documented here and in a one-line comment on `addEpisode`.)
- **`sortEpisodesNewestFirst`** pairs each episode with its index and compares `localDateTime` as strings, descending. `'YYYY-MM-DDTHH:MM'` sorts chronologically as text, as `lastEpisodeDateTime` already relies on. Ties go to the higher index first. It returns a new array.
- **`episodeSummary`** uses `SETTING_LABELS`, `JUST_BEFORE_LABELS`, `outcomeText` and `formatLocalDateTime` from `student-summary.ts`. It adds no new date formatter. `locale` passes through so tests can pin `'en-US'`.
- **Draft model:**
  - Every function is an immutable record transform, which suits Svelte `$state` reassignment in the screens.
  - Stamping is a single private helper used by `chooseSetting` and `chooseJustBefore`: `localDateTime ?? toLocalDateTime(now())`.
  - `toLocalDateTime` builds from the Date's local getters (`getFullYear`, `getMonth() + 1`, `getDate`, `getHours`, `getMinutes`), zero-padded, and drops seconds.
- **Key design decisions:**
  - `localDateTime: string | null` rather than a valid-only type. The time field can hold an invalid or empty value mid-edit, and the original's Save simply stays disabled then. Validity lives in one place: `isLocalDateTime` in completeness.
  - `original` is carried on the draft, so `hasUnsavedChanges` and `draftToEpisode` need no extra arguments and the screen cannot pair a draft with the wrong episode.
  - Results are messages built from `(kind, outcome)` rather than four separate functions, so the screens map a `CommitResult` with no branching on wording.

---

## Success Criteria
- [ ] `addEpisode('s1', e)` on a working store returns `{ outcome: 'saved' }`. `log.students` and a fresh `StudentLog` over the same store both have `e` as the last of `s1`'s episodes.
- [ ] With `failWrites = true`, `addEpisode` returns `{ outcome: 'kept-for-session' }`, the episode is in `log.students`, and `log.mode === 'session-only'`.
- [ ] `addEpisode` for an unknown student returns `{ outcome: 'refused', reason: 'student-not-found' }`. With an existing episode id it returns `{ outcome: 'refused', reason: 'id-in-use' }`. In both cases storage text is unchanged and a subscriber is not called again.
- [ ] `addEpisode` and `updateEpisode` throw `RangeError` for an episode whose `localDateTime` is `'2026-02-30T10:00'`. Nothing is written.
- [ ] `updateEpisode` changes the matching episode's fields, keeps its id and array index, and returns `saved`, or `kept-for-session` with `failWrites`.
- [ ] `updateEpisode` refuses `student-not-found` and `episode-not-found` without writing.
- [ ] `deleteEpisode` returns `saved` and the episode is gone in memory and in storage.
- [ ] With `failWrites`, `deleteEpisode` returns `{ outcome: 'refused', reason: 'save-failed' }` and the episode is still in `log.students`.
- [ ] `deleteEpisode` refuses `student-not-found` and `episode-not-found` with no `setItem` call (assert via storage text unchanged and a `failWrites` store not flipping mode).
- [ ] After each kind of commit, other episodes of the student and other students are deep-equal to their previous values, and a subscriber is called exactly once.
- [ ] Mutating the episode object after `addEpisode` does not change `log.students`.
- [ ] `outcomeText` gives:
  - `{hit:true, skill:''}` → `'Hit'`
  - `{hit:false, skill:'Use words'}` → `'Used skill: Use words'`
  - `{hit:true, skill:'Use words'}` → `'Hit + used skill: Use words'`
- [ ] For `{setting:'recess', justBefore:'W', hit:true, skill:'Use words', localDateTime:'2026-03-05T09:07'}`, with locale `'en-US'`, `episodeSummary` equals `` `Recess · Waiting for a turn · Hit + used skill: Use words · ${formatLocalDateTime('2026-03-05T09:07', 'en-US')}` ``.
- [ ] `episodeResultMessage` returns each of the four exact strings in Requirements for label `Sam` (e.g. `'Saved for Sam · ' + summary`). The three constants equal the exact literals in the Exposed contract.
- [ ] `sortEpisodesNewestFirst` meets each of these:
  - orders `['2026-03-01T08:00', '2026-03-03T08:00', '2026-03-02T08:00']` (array order) as 03, 02, 01
  - two episodes at the same time come out with the later array index first
  - an episode appended last with an earlier date sorts below newer ones
  - the input array is not mutated
- [ ] With `now = () => new Date(2026, 2, 5, 9, 7, 42)`:
  - `chooseSetting(newDraft(), 'recess', now).localDateTime === '2026-03-05T09:07'`
  - the same holds for `chooseJustBefore`
  - `setHit` and `chooseSkill` on a new draft leave `localDateTime === null`
  - a second choice with a later clock leaves the first stamp
  - `setTime(d, '2026-03-01T14:30')` overrides it
  - after `setTime(d, '')`, a further `chooseSetting` does not re-stamp
- [ ] `isDraftComplete`:
  - is false when any one of setting, justBefore or valid time is missing
  - is false when the time is `''` or `'2026-02-30T10:00'`
  - is false when hit is false and skill is `''`
  - is true with hit only, and true with skill only
- [ ] `hasUnsavedChanges`:
  - `newDraft()` → false
  - each one of setting, justBefore, hit on, non-empty skill, or a time alone → true
  - `draftFromEpisode(e)` → false
  - changing any one field → true
  - changing it back → false
- [ ] `draftToEpisode`:
  - for a complete new draft, returns `makeId()`'s id and the draft's values
  - for an edit draft, returns `original.id`
  - throws `RangeError` for an incomplete draft
- [ ] `draftFromEpisode` of an episode with skill `'Old wording'` yields `skill === 'Old wording'` and all other values equal to the episode's. Converting straight back yields an `Episode` deep-equal to the original.
- [ ] `pnpm type-check`, `pnpm lint` and `pnpm test` pass.

---

## Tasks
- [ ] **Episode operations on StudentLog:**
  - Export `isEpisode` from `model.ts`. Its existing coverage is via `parseStoredRecord`, so add tests only if a case is not already proved.
  - Add `'episode-not-found'` to `CommitResult`.
  - Implement `addEpisode`, `updateEpisode` and `deleteEpisode` in `student-log.ts`, with tests extending `student-log.test.ts` in a new `describe('StudentLog episodes', …)` block. Use `MemoryStore` and the existing `student()` helper.
  - Fully tested before the next task.
- [ ] **Episode text:** write `episode-text.ts` and `episode-text.test.ts`, covering `outcomeText`, `episodeSummary`, `episodeResultMessage` and the three constants. Pin the locale to `'en-US'` in tests.
- [ ] **Episode order:** write `episode-order.ts` and `episode-order.test.ts` with `sortEpisodesNewestFirst`.
- [ ] **Draft model:** write `episode-draft.ts` and `episode-draft.test.ts` with every draft function and `toLocalDateTime`, using an injected clock and an injected `makeId`. Do not use fake timers.

---

## Considerations
- **Do not touch `commit()`.** Add and update pass `'non-destructive'` and delete passes `'destructive'`. The read-lock, mode change and notify behaviour come for free and are already tested. Do not re-test them per method beyond the outcome and notify criteria above.
- **Refusals must not notify.** The existing refusals return before `commit`, and the new ones do the same.
- **`isEpisode` guard order:**
  - Throw `RangeError` before the refusal checks. That matches `setSkills`, which validates first.
  - The guard matters. A stored episode with an invalid `localDateTime` makes `parseStoredRecord` fail on the next start, which read-locks the whole log.
- **The `'Hit'` fallback.** `outcomeText` with hit false and skill `''` returns `'Hit'`, as the original's fallback does. A valid episode never reaches it, so it needs no test.
- **The time field's value.** A `datetime-local` input's value is `'YYYY-MM-DDTHH:MM'` by default (step 60). If a browser hands back seconds, `isLocalDateTime` rejects it and Save stays disabled. The screen story should keep the default step. The domain does not normalise.
- **Clock in tests.** Construct the Date with the local-time constructor `new Date(y, m, d, h, min, s)` so `toLocalDateTime` is deterministic in any test-runner time zone.
- **Interpreting "Changing a value back makes it unchanged again".** If an edit draft's time is set to a different string naming the same minute, it is impossible in this format: equal minute means equal string. Compare by strict equality.
- **Messages carry no ids or story references in code or test names.** Follow the doc-patterns rule.
