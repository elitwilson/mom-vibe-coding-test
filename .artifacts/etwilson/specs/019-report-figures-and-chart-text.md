---
number: 019
story: STR-018
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: []
scope_files:
  - src/lib/domain/report-categories.ts
  - src/lib/domain/report-categories.test.ts
  - src/lib/domain/report-range.ts
  - src/lib/domain/report-range.test.ts
  - src/lib/domain/report-figures.ts
  - src/lib/domain/report-figures.test.ts
  - src/lib/domain/report-charts.ts
  - src/lib/domain/report-charts.test.ts
---

# Feature: Report figures and chart text

## Summary
Port the original report's counting and chart-text rules (`reference/No-Hitting-Report.html`) into plain TypeScript under `src/lib/domain/`: the report's category constants, time-of-day groups, weekday, outcome classification, date-range filtering and messages, the four summary counts, per-chart buckets, each chart's caption / purpose / conditional guidance, the "Setting and what happened just before" rows and the "Individual entries" rows. Nothing here renders. STR-019 (findings and skills) imports the constants, time groups, outcome classification, ordering and list formatter; STR-021 (sections) and STR-022 (screen) render and wire these outputs. Every string is the original's, verbatim.

---

## Exposed contract

This is the surface sibling specs consume. Names, files and types are binding; do not rename without updating dependents.

### `src/lib/domain/report-categories.ts`
```ts
import type { Episode, JustBeforeCode, SettingCode } from './model';

export type ReportDay =
  | 'Monday' | 'Tuesday' | 'Wednesday' | 'Thursday' | 'Friday' | 'Saturday' | 'Sunday';
export const REPORT_DAYS: readonly ReportDay[];            // Monday → Sunday

export type TimeGroup =
  | 'Before 9 a.m.' | '9–10 a.m.' | '10–11 a.m.' | '11 a.m.–noon' | 'Noon–1 p.m.' | '1 p.m. or later';
export const TIME_GROUPS: readonly TimeGroup[];            // in that order (en dashes U+2013)

export const REPORT_SETTING_CODES: readonly SettingCode[]; // the original's settingNames order (same as SETTING_CODES)
export const REPORT_JUST_BEFORE_CODES: readonly JustBeforeCode[]; // ['T','W','L','P','O','D','U'] — Adult before Unknown

export type ReportOutcome = 'Hit only' | 'Used a skill without hitting' | 'Hit and also tried a skill';
export const REPORT_OUTCOMES: readonly ReportOutcome[];    // in that order

export function localDateOf(episode: Episode): string;     // 'YYYY-MM-DD' (localDateTime.slice(0, 10))
export function timeGroupOf(episode: Episode): TimeGroup;
export function weekdayOf(episode: Episode): ReportDay;    // en-US name from the calendar date, no zone shift
export function outcomeOf(episode: Episode): ReportOutcome;
/** New array, oldest localDateTime first; equal times keep input order (stable). */
export function sortEpisodesOldestFirst(episodes: readonly Episode[]): Episode[];
/** en-US conjunction list: 'A', 'A and B', 'A, B, and C'. */
export function formatEnglishList(items: readonly string[]): string;
```

### `src/lib/domain/report-range.ts`
```ts
import type { Episode, LocalDateTime } from './model';

/** Inclusive local calendar dates 'YYYY-MM-DD'; '' means unbounded on that side. */
export interface ReportRange { from: string; through: string; }

/** In-range episodes, oldest first. */
export function episodesInRange(episodes: readonly Episode[], range: ReportRange): Episode[];
/** First through last episode date; { from: '', through: '' } when there are no episodes. */
export function defaultRange(episodes: readonly Episode[]): ReportRange;
/** Message shown when episodesInRange is empty. */
export function emptyRangeMessage(range: ReportRange): string;
/** Dates for the "<from> through <through>" line: each bound, or the first/last in-range date when that bound is ''. Requires a non-empty inRange. */
export function displayedRange(range: ReportRange, inRange: readonly Episode[]): { from: string; through: string };
/** 'YYYY-MM-DD' → medium localized date, formatted in UTC (e.g. en-US 'Nov 16, 2026'). */
export function formatLocalDate(date: string, locale?: string): string;
/** LocalDateTime → short localized time, formatted in UTC (e.g. en-US '9:05 AM'). */
export function formatLocalTime(value: LocalDateTime, locale?: string): string;
```

### `src/lib/domain/report-figures.ts`
```ts
import type { Episode } from './model';
import type { ReportDay, ReportOutcome } from './report-categories';

export type SummaryCountLabel =
  | 'Logged episodes' | 'Hit only' | 'Used a skill without hitting' | 'Hit and also tried a skill';
export interface SummaryCount { label: SummaryCountLabel; count: number; }
/** Exactly four items, in the label order above. */
export function summaryCounts(episodes: readonly Episode[]): SummaryCount[];

export type ChartKind = 'day' | 'time' | 'setting' | 'before';
export const CHART_KINDS: readonly ChartKind[];            // ['day', 'time', 'setting', 'before'] — report order
export interface ChartBucket { label: string; count: number; }
/** Every category of the chart, category order, zeros included. */
export function chartBuckets(episodes: readonly Episode[], kind: ChartKind): ChartBucket[];

export interface SettingJustBeforeRow {
  setting: string; justBefore: string;  // labels
  hitOnly: number; skillOnly: number; both: number; total: number;
}
export function settingJustBeforeRows(episodes: readonly Episode[]): SettingJustBeforeRow[];

export interface EntryRow {
  date: string;          // formatLocalDate
  weekday: ReportDay;
  time: string;          // formatLocalTime
  setting: string;       // label
  justBefore: string;    // label
  outcome: ReportOutcome;
  skill: string;         // '' when none
}
export function entryRows(episodes: readonly Episode[], locale?: string): EntryRow[];
```

### `src/lib/domain/report-charts.ts`
```ts
import type { Episode } from './model';
import type { ChartKind } from './report-figures';

export interface ChartText { caption: string; purpose: string; guidance: string | null; }
export const CHART_PURPOSE: Readonly<Record<ChartKind, string>>;
export const CHART_GUIDANCE: Readonly<Record<ChartKind, string>>;
/** Requires at least one episode (the report shows no charts for an empty range). */
export function chartText(episodes: readonly Episode[], kind: ChartKind): ChartText;
```

**Input convention for every figure/chart function:** the caller passes the in-range episodes (normally the output of `episodesInRange`). Each function orders its input oldest first itself (via `sortEpisodesOldestFirst`), so it never depends on caller order, and is pure (does not mutate input).

---

## Requirements
- Time-of-day group index is the clock hour minus 8, clamped to 0–5: 08:59 → "Before 9 a.m.", 09:00 → "9–10 a.m.", 12:59 → "Noon–1 p.m.", 13:00 and 23:59 → "1 p.m. or later", 00:00 → "Before 9 a.m.".
- The weekday is the en-US weekday name of the episode's calendar date, never shifted by time zone (e.g. `2026-11-16T00:00` and `2026-11-16T23:59` are both "Monday").
- The report's just-before order is Peer took an item, Waiting for a turn, Lost a game or turn, Peer teased, bumped or crowded, Other peer interaction, Adult gave a direction or correction, Unknown. `JUST_BEFORE_CODES` in `model.ts` is not changed.
- Settings appear in the original's order: Arrival, Whole-group instruction, Independent work, Small group, Partner / group work, Hallway / transition, Centers / free play, Recess, Lunch.
- Range filtering keeps episodes whose local date is ≥ From and ≤ Through (inclusive, string comparison of `YYYY-MM-DD`); an empty bound is unbounded on that side. The result is oldest first.
- The default range is the first through the last episode date (by `localDateTime`, regardless of array order).
- The empty-range message is "Choose an end date on or after the start date" when both bounds are set and From is after Through, and "No entries in this date range" otherwise.
- Outcome: hit with a skill → "Hit and also tried a skill"; hit with no skill → "Hit only"; otherwise "Used a skill without hitting".
- Summary counts are, in order, Logged episodes (all in range), Hit only, Used a skill without hitting, Hit and also tried a skill — each present even when zero.
- Chart buckets: day → the 7 days; time → the 6 groups; setting → the 9 setting labels; before → the 7 just-before labels in report order. Every category present with its count, zeros included.
- The caption follows the original's `graphCaption` (reference lines 271–297) exactly; see Technical Approach for the ranking rule and branches.
- The purpose sentence is always the original's `graphPurpose` string for the chart.
- Guidance (the original's `graphGuidance`) is present for the before chart when some known (non-Unknown) choice has ≥ 2 episodes; for the other charts when the top count is ≥ 2 and strictly greater than the second-highest count among categories with episodes (0 if there is only one). Otherwise `guidance` is `null`.
- "Setting and what happened just before" rows: one per setting/just-before pair present; columns setting, just-before, Hit only, Skill only (= "Used a skill without hitting"), Both (= "Hit and also tried a skill"), Total; sorted by total descending, ties in first-appearance order over oldest-first episodes.
- "Individual entries" rows: one per in-range episode, oldest first; date (localized medium), weekday (en-US), time (localized short), setting label, just-before label, report outcome, skill ('' when none).

---

## Scope

### In Scope
- The four domain modules and their unit tests listed in `scope_files`.
- Localized date/time helpers for the report (date-only, time-only) with `formatLocalDateTime`'s conventions.
- `displayedRange`, so the date-range line's dates come from tested logic (STR-021 formats and renders the line).

### Out of Scope
- The finding, the suggestion and the skills section (STR-019).
- Any rendering, chart titles, section headings and table column headers (STR-020, STR-021).
- The summary's fixed explanatory paragraph and the chart note (static strings owned by STR-021).
- Screen wiring, the date inputs and "Show all dates" (STR-022).
- Any change to `model.ts`, `student-summary.ts`, `episode-order.ts` or `episode-text.ts`.

---

## Technical Approach
- **Entry points:** pure functions in four new files under `src/lib/domain/` (contract above). No Svelte imports (lint-enforced layering rule).
- **Labels** come from `SETTING_LABELS` and `JUST_BEFORE_LABELS` in `model.ts`; their values equal the original's `settingNames` / `eventNames`. `REPORT_SETTING_CODES` can be `SETTING_CODES` re-exported under the report name (same order as the original); `REPORT_JUST_BEFORE_CODES` is its own literal `['T','W','L','P','O','D','U']`.
- **Weekday:** build `new Date(Date.UTC(y, m - 1, d))`, take `getUTCDay()`, map to the en-US name (or `Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: 'UTC' })`). Never format with the host zone.
- **Time group:** `TIME_GROUPS[Math.min(5, Math.max(0, Number(localDateTime.slice(11, 13)) - 8))]`.
- **Date/time helpers:** same construction as `formatLocalDateTime` in `student-summary.ts` (wall-clock fields → `Date.UTC`, format with `timeZone: 'UTC'`), with `{ dateStyle: 'medium' }` and `{ timeStyle: 'short' }` respectively. `formatLocalDate` takes a bare `YYYY-MM-DD` (also used by STR-021 for the range line); `formatLocalTime` takes a `LocalDateTime`.
- **`episodeCountText`** in `student-summary.ts` already yields "1 episode" / "N episodes" — reuse it for the original's `episodeCount`; do not duplicate.
- **List format:** `new Intl.ListFormat('en-US')` (style long, type conjunction), wrapped by `formatEnglishList`.
- **Ranking for captions/guidance (reproduces the original's `groups` + stable sort):** over the oldest-first episodes, collect categories with ≥ 1 episode in the order each first appears; then stable-sort by count descending. Call this `ranked` (each item `{label, count}`). Zero-count categories never appear in `ranked`. `Array.prototype.sort` is stable, so a plain `sort((a, b) => b.count - a.count)` over the first-appearance list is correct.
- **Caption algorithm** (port of `graphCaption`; `count = ranked[0].count`, `label = ranked[0].label`, `leaders` = ranked items with `count`, `names = formatEnglishList(leaders labels)`, `total` = sum of counts):
  1. **before:** `unknown` = count of "Unknown" (0 if absent); `known` = ranked without "Unknown" (keeps ranked order). `note` = `unknown ? "What happened just before was unknown in " + episodeCountText(unknown) + "." : ""`. If `known` is empty → return `note`. Else for each known item whose count equals `known[0].count`: `"<label> was recorded just before " + episodeCountText(count) + "."`; join those plus `note` (if non-empty) with a single space. The before chart always returns from this branch — it never uses the "One episode was recorded" or "had n of the total" forms.
  2. **day, every ranked item tied (`leaders.length === ranked.length`) and `leaders.length > 1`:**
     - exactly 5 leaders and they are Monday–Friday → `episodeCountText(count) + (count === 1 ? " was" : " were") + " recorded each school day. No single day stood out."`
     - otherwise → `names + " each had " + episodeCountText(count) + " recorded. No single day stood out."`
  3. **total === 1** → `"One episode was recorded (" + label + ")."`
  4. **leaders.length > 1** → `names + " each had " + episodeCountText(count) + " recorded."`
  5. **otherwise** → `label + " had " + count + " of the " + total + " recorded episodes."` (bare number, not `episodeCountText`).
- **Guidance condition** (port of lines 329–333): before → `ranked.some(i => i.label !== 'Unknown' && i.count >= 2)`; others → `ranked[0].count >= 2 && ranked[0].count > (ranked[1]?.count ?? 0)`.
- **Purpose and guidance strings** — copy verbatim from the original, preserving the curly apostrophe U+2019 in "they’re":
  - `CHART_PURPOSE.day`: "Looking at episodes across the week helps us see whether they tend to be recorded on particular days or are spread across the week."
  - `CHART_PURPOSE.time`: "Knowing when episodes are recorded helps teachers look for patterns and plan when the student may benefit most from extra support."
  - `CHART_PURPOSE.setting`: "Knowing where episodes are recorded and what the student was doing helps teachers decide where to observe more closely and where extra support may help."
  - `CHART_PURPOSE.before`: "Knowing what happened just before an episode helps teachers look for situations that come up repeatedly and plan when to remind the student about a skill they’re working on."
  - `CHART_GUIDANCE.day`: "If several episodes were recorded on the same day of the week, think about what may be different for the student on that day. Consider the school schedule, activities the student looks forward to or finds difficult, and interactions with classmates. It may also help to talk about recent events or upcoming plans outside school."
  - `CHART_GUIDANCE.time`: "If several episodes were recorded around the same time of day, think about what the student was doing then or getting ready to do. For example, was the student starting independent work, waiting in line for lunch, or coming in from recess?"
  - `CHART_GUIDANCE.setting`: "If more episodes were recorded during one activity, consider how much time the student spends in that activity and what usually happens while they’re there."
  - `CHART_GUIDANCE.before`: "If the same event was recorded before several episodes, think about what was happening at that moment and what about the situation may have felt challenging for the student."
- **Pairs rows:** group oldest-first episodes by `(setting, justBefore)` in first-appearance order, stable-sort by group size descending, then per group count outcomes into hitOnly / skillOnly / both, total = group size.
- **Key design decisions:**
  - Four small files rather than one: categories/classification are imported by STR-019 without pulling in chart text; range logic is consumed by the screen (STR-022).
  - Each function sorts its own input, so tie order (which changes caption wording) can't be broken by a caller passing unsorted episodes.
  - Chart category labels and weekday names stay en-US regardless of locale; only the entries table's date/time display is localized (EPIC-006, lead decision of 2026-12-01).
  - The original's "append unexpected labels" behavior is not ported: codes are closed sets.

---

## Success Criteria

Test helper conventions: build episodes with a local `episode(localDateTime, setting, justBefore, hit, skill)` factory; normalize ` `/` ` to spaces when asserting localized times (as `student-summary.test.ts` does). Pass `'en-US'` explicitly for localized assertions.

**Categories and classification**
- [ ] `TIME_GROUPS` equals exactly `['Before 9 a.m.', '9–10 a.m.', '10–11 a.m.', '11 a.m.–noon', 'Noon–1 p.m.', '1 p.m. or later']` (en dashes U+2013).
- [ ] `timeGroupOf` boundaries: `T08:59` → "Before 9 a.m.", `T09:00` → "9–10 a.m.", `T12:59` → "Noon–1 p.m.", `T13:00` → "1 p.m. or later", `T23:59` → "1 p.m. or later", `T00:00` → "Before 9 a.m.".
- [ ] `REPORT_JUST_BEFORE_CODES.map(c => JUST_BEFORE_LABELS[c])` equals `['Peer took an item', 'Waiting for a turn', 'Lost a game or turn', 'Peer teased, bumped or crowded', 'Other peer interaction', 'Adult gave a direction or correction', 'Unknown']`.
- [ ] `REPORT_SETTING_CODES.map(c => SETTING_LABELS[c])` equals `['Arrival', 'Whole-group instruction', 'Independent work', 'Small group', 'Partner / group work', 'Hallway / transition', 'Centers / free play', 'Recess', 'Lunch']`; `REPORT_DAYS` equals Monday…Sunday.
- [ ] `weekdayOf`: `2026-11-16T00:00` and `2026-11-16T23:59` → "Monday"; `2026-11-22T12:00` → "Sunday".
- [ ] `outcomeOf`: hit + skill → "Hit and also tried a skill"; hit + '' → "Hit only"; no hit + skill → "Used a skill without hitting".
- [ ] `sortEpisodesOldestFirst` returns a new oldest-first array, keeps input order for equal `localDateTime`, and leaves its input unmodified.
- [ ] `formatEnglishList(['A'])` → "A", `(['A','B'])` → "A and B", `(['A','B','C'])` → "A, B, and C".

**Range**
- [ ] `episodesInRange` with From `2026-11-17`, Through `2026-11-19` over episodes on 16, 17, 19, 20 keeps exactly 17 and 19 (both bounds inclusive, including an episode at `T23:59` on the Through date), oldest first even when input is unsorted.
- [ ] Empty From keeps everything up to Through; empty Through keeps everything from From; both empty keeps all.
- [ ] `defaultRange` over unsorted episodes on 18, 16, 20 → `{ from: '2026-11-16', through: '2026-11-20' }`; over `[]` → `{ from: '', through: '' }`.
- [ ] `emptyRangeMessage({ from: '2026-11-20', through: '2026-11-16' })` → "Choose an end date on or after the start date"; `({ from: '2026-12-01', through: '' })` → "No entries in this date range"; `({ from: '2026-11-01', through: '2026-11-05' })` → "No entries in this date range".
- [ ] `displayedRange({ from: '', through: '' }, inRange)` returns the first and last in-range dates; set bounds are returned as given.
- [ ] `formatLocalDate('2026-11-16', 'en-US')` → "Nov 16, 2026"; `formatLocalTime('2026-11-16T09:05', 'en-US')` → "9:05 AM" (after space normalization); `formatLocalTime('2026-11-16T13:30', 'en-US')` → "1:30 PM".

**Figures**
- [ ] `summaryCounts` over 1 hit-only, 2 skill-without-hitting, 1 hit-and-skill → `[{Logged episodes, 4}, {Hit only, 1}, {Used a skill without hitting, 2}, {Hit and also tried a skill, 1}]`; over only hit-only episodes the other two counts are 0 (still present).
- [ ] `chartBuckets` returns 7 / 6 / 9 / 7 buckets for day / time / setting / before, in category order, with zeros; e.g. two Recess and one Lunch episode → setting buckets have Recess 2, Lunch 1, all others 0, in the setting order above.
- [ ] `settingJustBeforeRows`: given (oldest first) Lunch·Waiting hit-only, Recess·Peer took hit+skill, Recess·Peer took no-hit+skill, Lunch·Waiting hit-only, Arrival·Unknown hit-only → rows `[Lunch, Waiting for a turn, 2, 0, 0, 2]`, `[Recess, Peer took an item, 0, 1, 1, 2]`, `[Arrival, Unknown, 1, 0, 0, 1]` (Lunch before Recess because it appeared first).
- [ ] `entryRows(…, 'en-US')` for a no-hit episode `2026-11-16T09:05`, Recess, Waiting, skill "Ask for help" → `{ date: 'Nov 16, 2026', weekday: 'Monday', time: '9:05 AM', setting: 'Recess', justBefore: 'Waiting for a turn', outcome: 'Used a skill without hitting', skill: 'Ask for help' }`; a hit-only episode has `skill: ''`; rows run oldest first from unsorted input.

**Chart captions — one example per branch (expected strings from `graphCaption`)**
- [ ] before, single top known, no Unknown: Waiting×2, Peer took×1 → "Waiting for a turn was recorded just before 2 episodes."
- [ ] before, tied known leaders plus Unknown, first-appearance order: oldest-first Lost×1, Peer took×1, Unknown×1 → "Lost a game or turn was recorded just before 1 episode. Peer took an item was recorded just before 1 episode. What happened just before was unknown in 1 episode."
- [ ] before, only Unknown: Unknown×3 → "What happened just before was unknown in 3 episodes."
- [ ] before, one episode (known) → "Peer took an item was recorded just before 1 episode." (not the "One episode was recorded" form).
- [ ] day, Monday–Friday each 1 → "1 episode was recorded each school day. No single day stood out."; each 2 → "2 episodes were recorded each school day. No single day stood out."
- [ ] day, all days with episodes tied but not Mon–Fri: Wednesday 2026-11-18 then Monday 2026-11-23, one each → "Wednesday and Monday each had 1 episode recorded. No single day stood out." (first-appearance order); Monday, Tuesday, Wednesday, Thursday, Saturday one each → "Monday, Tuesday, Wednesday, Thursday, and Saturday each had 1 episode recorded. No single day stood out."
- [ ] day, one episode on Tuesday → "One episode was recorded (Tuesday)."; time, one episode at 10:15 → "One episode was recorded (10–11 a.m.)."
- [ ] tied leaders, not all tied: setting Recess×2, Lunch×2, Arrival×1 (Recess first) → "Recess and Lunch each had 2 episodes recorded."; day Monday×2, Tuesday×2, Friday×1 → "Monday and Tuesday each had 2 episodes recorded." (no "No single day stood out").
- [ ] otherwise: setting Recess×3, Lunch×2 → "Recess had 3 of the 5 recorded episodes."; day with only Monday×2 → "Monday had 2 of the 2 recorded episodes."

**Purpose and guidance**
- [ ] `chartText(...).purpose` equals the `CHART_PURPOSE` string for each kind (the four literals above, including U+2019 in the before string).
- [ ] before guidance present when a known choice has 2 (Waiting×2, Unknown×1); `null` when only Unknown reaches 2 (Unknown×3, Peer took×1); present when two known choices tie at 2.
- [ ] other charts: guidance present for top 2 vs second 1 (and for a single category with 2); `null` for a 2/2 tie at the top; `null` when the top count is 1.

---

## Tasks
- [ ] **Categories and classification:** `report-categories.ts` + test — constants, `localDateOf`, `timeGroupOf`, `weekdayOf`, `outcomeOf`, `sortEpisodesOldestFirst`, `formatEnglishList`. Fully tested first; everything else imports it.
- [ ] **Range and localized helpers:** `report-range.ts` + test — `ReportRange`, `episodesInRange`, `defaultRange`, `emptyRangeMessage`, `displayedRange`, `formatLocalDate`, `formatLocalTime`.
- [ ] **Figures:** `report-figures.ts` + test — `summaryCounts`, `ChartKind`/`CHART_KINDS`, `chartBuckets`, `settingJustBeforeRows`, `entryRows`. Include the internal first-appearance ranking helper here (exported for `report-charts.ts`, e.g. `rankedCategories(episodes, kind): ChartBucket[]`), tested through `chartText`/rows rather than separately if that avoids duplication.
- [ ] **Chart text:** `report-charts.ts` + test — `CHART_PURPOSE`, `CHART_GUIDANCE`, `chartText` with every caption branch and guidance condition from Success Criteria.
- [ ] **Gate:** `pnpm lint`, `pnpm type-check`, `pnpm test` all pass.

---

## Considerations
- **Tie order is the trap.** Ranking must use first appearance over oldest-first episodes, then a stable count-descending sort — not category order, not alphabetical. Bucket output (for the bar chart) is category order; ranking (for captions/guidance) is first-appearance order. Keep the two separate.
- **The before chart's caption ignores the "One episode" and "had n of the total" forms** and the day all-tied branch; it always returns from its own branch.
- **Day all-tied requires `leaders.length > 1`.** A single day with several episodes falls through to "<day> had n of the n recorded episodes."
- **Guidance second count** is the second item in `ranked` (categories with episodes), or 0 — not the second bucket in category order.
- **Exact characters:** en dashes (U+2013) in time groups; U+2019 in "they’re" (purpose before, guidance setting). Tests should compare full literals so a straight apostrophe fails.
- **Localized time output** from `Intl` uses U+202F before AM/PM in modern ICU; normalize in tests, never in the implementation.
- **Do not reorder `JUST_BEFORE_CODES`**; the Record screen and staff sheet depend on it.
- **`outcomeText` in `episode-text.ts`** is the Record screen's wording; do not reuse it for the report.
- No internal spec/story numbers in code, test names or comments.
