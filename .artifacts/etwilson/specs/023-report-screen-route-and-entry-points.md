---
number: 023
story: STR-022
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-021]
scope_files:
  - src/lib/domain/report-view.ts
  - src/lib/domain/report-view.test.ts
  - src/lib/screens/ReportScreen.svelte
  - src/lib/screens/ReportScreen.svelte.test.ts
  - src/lib/navigation/routes.ts
  - src/lib/navigation/routes.test.ts
  - src/App.svelte
  - src/App.svelte.test.ts
  - src/lib/screens/StudentsScreen.svelte
  - src/lib/screens/StudentsScreen.svelte.test.ts
  - src/lib/screens/StudentScreen.svelte
  - src/lib/screens/StudentScreen.svelte.test.ts
  - e2e/report.e2e.ts
  - docs/ui.md
---

# Feature: Report screen, route and entry points

## Summary
A new route, `#/students/<id>/report`, shows one student's report on screen. The screen is `ReportScreen.svelte`. It takes a `Student`, an optional status line and an optional back link. STR-023 renders the sample report through this same screen by passing a pretend student, the status "Showing a pretend log." and a back link to the Students screen. The teacher can type an optional first and last name and choose From and Through dates, or press "Show all dates". The report renders the STR-021 section components (spec 022) in the original's order, from domain output that a new pure module, `report-view.ts`, assembles from the merged report rules. The student comes from the live snapshot that `App.svelte` already passes down, so a change made in another window re-renders the open report. The teacher reaches the screen from a "Report" button on each Students row and a "Report" link on the Student page.

---

## Requirements

### Route and entry points
- `#/students/<id>/report` opens the report for that student. An unknown id redirects to `#/` (home), as the other student routes do.
- Each Students row shows a "Report" button directly after "Record an episode". Its accessible name is "Report for <label>".
- The Student page's links area shows "Report" before "Staff recording sheet".
- Both entry points navigate by link (`href`), so the browser's Back returns to where the teacher came from.
- The document title is "Report for <label> – Safe Hands Log".

### Page header and status line
- The `h1` is "Report for <label>".
- The default back link is "Back to <label>", pointing to the Student page. A `back` prop replaces it.
- An always-present `<p role="status">` sits under the header and shows the `status` prop, or nothing.

### Students with no episodes
- When the student has no episodes, the screen shows the header, the status line, the paragraph "No episodes have been recorded for <label> yet." and a primary "Record an episode" button linking to that student's Record screen.
- It shows no name fields, no date fields and no report.

### Controls (students with episodes)
- Two text fields, "First name (optional)" and "Last name (optional)", start empty every time the screen mounts. They use `autocomplete="off"`.
- Two date fields, "From" and "Through", use native date inputs. A "Show all dates" button sits with them.
- When the screen opens, From and Through hold the student's first and last episode dates (local calendar dates).
- Changing From or Through re-renders the report for the new range. Clearing a date field leaves that side unbounded, as in the original.
- "Show all dates" sets From and Through back to the first and last episode dates.
- **The range follows the data until the teacher changes it.** Until the teacher edits From or Through, the range tracks the student's first through last episode dates as the data changes, so an episode added in another window on a new date appears. After an edit, the teacher's range stays fixed until "Show all dates" is pressed, and from then on it follows the data again.

### Names
- Typing in either name field re-renders the report on every input. Values are trimmed before use.
- The summary heading's name is `[first, last].filter(Boolean).join(' ')`, or the student's label when both are empty.
- The display name is the first name, or the label when the first name is empty. It is used in the skills heading and the effort sentences.
- Names live only in component state. They never reach storage, the URL hash, a filename, the document title or the console.

### Report area
- With at least one episode in range, the report area renders, top to bottom:
  1. `ReportSummary`
  2. `ReportSkills`, when the student has at least one current skill
  3. `ReportNextWeek`
  4. `ReportChartNote`
  5. The four `ReportChart`s, in order: day, time, setting, before
  6. `ReportSettingJustBefore`
  7. `ReportEntries`
- With no episodes in range, the report area shows only "No entries in this date range". When From is after Through, it shows "Choose an end date on or after the start date" instead. The controls stay visible in both cases.
- At 390px nothing scrolls the page horizontally, including a chart whose labels include "Adult gave a direction or correction", and both open tables.

---

## Scope

### In Scope
- `src/lib/domain/report-view.ts`, a pure assembler and the name rule, with unit tests.
- `src/lib/screens/ReportScreen.svelte`, with component tests.
- The route, `App.svelte` branch, document title and redirect.
- The "Report" row action and Student page link, with tests.
- `e2e/report.e2e.ts`, with axe, screenshots and no-horizontal-scroll checks at 390px and 1280px, run once with the tables closed and once with them open.
- A `docs/ui.md` entry for the report screen, plus updates to the row-actions and Student page entries.

### Out of Scope
- The sample report, its route and its link on the empty Students screen (STR-023). This story only provides the `status` and `back` props STR-023 uses.
- Printing, teacher comments, the appendix option and the saved copy ("The report on paper").
- The storage statement (`StorageStatus`). The screen collects no stored data.
- Opening a CSV on this screen.
- Any change to the section components in `src/lib/screens/report/` or to the existing `report-*.ts` domain files.

---

## Technical Approach

### Entry points / interfaces
- `routes.ts`: add `{ name: 'report'; studentId: string }` to `Route`. Add `report` to `StudentSubRoute`, to the `STUDENT_HASH` alternation (`skills|record|staff-sheet|report`) and to `SUB_ROUTE_SUFFIX` (`report: '/report'`). `parseHash` and `hrefFor` then work with no new branches.
- `App.svelte`:
  - Add `case 'report': return { name: 'report', student: routeStudent } as const;` to `view`.
  - Add the document-title branch "Report for <label> – Safe Hands Log".
  - Add `{:else if view.name === 'report'}<ReportScreen student={view.student} />`.
  - The existing unknown-student `$effect` and the focus-on-route-change effect already cover the new route, because the view key is `report:<id>`.
- `StudentsScreen.svelte`, `directActions` snippet: after the Record button, add `<Button href={hrefFor({ name: 'report', studentId: student.id })} aria-label="Report for {student.label}">Report</Button>`.
- `StudentScreen.svelte`, `links` snippet: add `<Button href={hrefFor({ name: 'report', studentId: student.id })}>Report</Button>` before the "Staff recording sheet" button, in the same flex row.

### Key modules
- **`src/lib/domain/report-view.ts`** (plain TypeScript, no Svelte). It applies the name rule and calls the merged domain functions in report order. It contains no rule logic of its own.
- **`src/lib/screens/ReportScreen.svelte`** (route-level screen, in `src/lib/screens/` beside the other screens). It owns the name and range state, derives `reportView(...)`, and lays out the spec 022 components.

### Consumed contracts (merged on `main`; exact)
From `src/lib/domain/report-range.ts`:
```ts
export interface ReportRange { from: string; through: string } // 'YYYY-MM-DD'; '' = unbounded
export function episodesInRange(episodes: readonly Episode[], range: ReportRange): Episode[];
export function defaultRange(episodes: readonly Episode[]): ReportRange;
export function emptyRangeMessage(range: ReportRange): string;
export function displayedRange(range: ReportRange, inRange: readonly Episode[]): { from: string; through: string };
```
From `report-figures.ts`: `summaryCounts(episodes): SummaryCount[]`, `CHART_KINDS: readonly ChartKind[]`, `chartBuckets(episodes, kind): ChartBucket[]`, `settingJustBeforeRows(episodes): SettingJustBeforeRow[]`, `entryRows(episodes, locale?): EntryRow[]`.
From `report-charts.ts`: `chartText(episodes, kind): ChartText`. It must only be called with a non-empty episode list.
From `report-findings.ts`: `findingAndSuggestion(episodes): { finding: string; suggestion: string }`.
From `report-skills.ts`: `skillsSection(episodes, skills: readonly string[], name: string): SkillsSection`.

From spec 022 (`src/lib/screens/report/`, being built in parallel; this is its declared component table, used exactly):

| Component | Props |
| --- | --- |
| `ReportSummary.svelte` | `{ fullName: string; range: { from: string; through: string }; finding: string; counts: readonly SummaryCount[]; locale?: string }` |
| `ReportSkills.svelte` | `{ section: SkillsSection }` |
| `ReportNextWeek.svelte` | `{ suggestion: string }` |
| `ReportChartNote.svelte` | none |
| `ReportChart.svelte` | `{ kind: ChartKind; buckets: readonly ChartBucket[]; text: ChartText }` |
| `ReportSettingJustBefore.svelte` | `{ rows: readonly SettingJustBeforeRow[] }` |
| `ReportEntries.svelte` | `{ rows: readonly EntryRow[] }` |

### Exposed contract
`src/lib/domain/report-view.ts`:
```ts
import type { Student } from './model';
import type { ReportRange } from './report-range';
import type { ChartBucket, ChartKind, EntryRow, SettingJustBeforeRow, SummaryCount } from './report-figures';
import type { ChartText } from './report-charts';
import type { SkillsSection } from './report-skills';

export interface ReportNames { fullName: string; displayName: string }
/** Trims both; fullName = [first, last].filter(Boolean).join(' ') || label; displayName = first || label. */
export function reportNames(first: string, last: string, label: string): ReportNames;

export interface ReportChartData { kind: ChartKind; buckets: ChartBucket[]; text: ChartText }
export interface ReportContent {
  range: { from: string; through: string };   // displayedRange output
  counts: SummaryCount[];
  finding: string;
  suggestion: string;
  skills: SkillsSection | null;              // null when student.skills is empty
  charts: ReportChartData[];                 // CHART_KINDS order: day, time, setting, before
  settingJustBefore: SettingJustBeforeRow[];
  entries: EntryRow[];
}
export type ReportView =
  | { kind: 'no-episodes' }                  // student.episodes is empty
  | { kind: 'empty-range'; message: string } // emptyRangeMessage(range)
  | { kind: 'report'; content: ReportContent };
export function reportView(student: Student, range: ReportRange, names: ReportNames, locale?: string): ReportView;
```

`src/lib/screens/ReportScreen.svelte` (STR-023 consumes this):
```ts
type Props = {
  student: Student;
  /** Shown in the screen's status line, e.g. "Showing a pretend log." */
  status?: string;
  /** Defaults to { href: hrefFor({ name: 'student', studentId: student.id }), label: `Back to ${student.label}` }. */
  back?: { href: string; label: string };
};
```
The screen takes no `log`, `router` or `notices`. It only reads the student, so it can never write, and STR-023's pretend student is never stored. `App.svelte` passes only `student`. STR-023 will render `<ReportScreen student={pretend} status="Showing a pretend log." back={{ href: '#/', label: 'Back to students' }} />`.

### Layout and markup
- Root: `<div class="flex min-w-0 flex-col gap-6">`. It holds the `PageHeader`, the status `<p role="status">`, then either the no-episodes block or the controls and report area.
- Controls: `<div class="flex flex-col gap-4">`. Inside it are two rows, `flex flex-wrap items-end gap-4`. The first holds the two name `TextField`s. The second holds the From and Through `TextField type="date"` fields and a secondary `Button` "Show all dates". The rows stay inside the content column and do not stretch to full width at 1280px. Each field wrapper may take a width like `w-full sm:w-auto`.
- Report area: `<div class="flex min-w-0 flex-col gap-6">` holding the sections in order. The four charts sit in `<div class="grid grid-cols-1 gap-4 lg:grid-cols-2">`, with each `ReportChart` wrapped in `<div class="min-w-0">`. That wrapper lets a long label wrap instead of widening the grid track. The original used an auto-fit grid of at least 370px columns, which gives two columns at desktop widths and one column on a phone.
- Empty-range message: `<p class="text-base">{message}</p>` in place of the report area.
- Range-follow state: `let edited = $state(false)`, plus `from`/`through` state. While `!edited`, a `$effect.pre` syncs `from`/`through` to `defaultRange(student.episodes)` whenever the episodes change. An `oninput`/`onchange` handler on either date field sets `edited = true`. "Show all dates" sets `edited = false`, and the effect then restores the default. Pass `oninput` through `TextField`'s rest props, which it spreads onto the `<input>`.
- Locale is omitted everywhere (browser locale), as elsewhere in the app.

### Key design decisions
- **The assembler lives in the domain, not in the Svelte file.** Choosing the full and display names is a report rule from the original. Keeping the report-order assembly in plain TypeScript lets it be unit-tested in Node, and the paper epic can reuse it for the printable copy. The component stays layout only.
- **Live data comes through the `student` prop.** `App` already re-derives `view.student` from every snapshot, which is how the other student screens stay live. No subscription is added.
- **`back` is an explicit prop.** The sample has no Student page, so a back link derived from the student id would point nowhere. Making the link a prop keeps one rendering path (the lead's decision) without a "sample mode" flag.
- **The range follows the data until it is edited.** This is an assumption, recorded here. The original loaded a fixed file, so it never faced live changes. Without this rule, an episode recorded today in another window would fall outside the opened range, and the story's live-update criterion would fail. Once the teacher picks dates, those dates are respected.
- **"Report" comes before "Staff recording sheet"** on the Student page. The report is the more frequent destination. The design brief lists the report first among the Student page's destinations.

---

## Success Criteria

**report-view.ts (Node unit tests; these test the assembly and name rule, not the merged rules)**
- [ ] `reportNames('  Pat ', ' Lee ', 'P.L.')` → `{ fullName: 'Pat Lee', displayName: 'Pat' }`. `reportNames('Pat', '', 'P.L.')` → `{ fullName: 'Pat', displayName: 'Pat' }`. `reportNames('', 'Lee', 'P.L.')` → `{ fullName: 'Lee', displayName: 'P.L.' }`. `reportNames(' ', '', 'P.L.')` → `{ fullName: 'P.L.', displayName: 'P.L.' }`.
- [ ] A student with `episodes: []` → `{ kind: 'no-episodes' }`.
- [ ] A range with no episodes in it → `{ kind: 'empty-range', message: 'No entries in this date range' }`. `from: '2026-11-20', through: '2026-11-16'` → `message: 'Choose an end date on or after the start date'`.
- [ ] For a report: `charts.map(c => c.kind)` equals `['day','time','setting','before']`. `content.range` equals the `range` argument when both bounds are set. With `from: ''`, `content.range.from` is the first in-range episode date.
- [ ] `content.skills.heading` uses `names.displayName` (for example "Skills Pat is working on" for two skills). `skills` is `null` when `student.skills` is `[]`.
- [ ] Only in-range episodes are counted: given three episodes and a range that includes two, `counts[0]` is `{ label: 'Logged episodes', count: 2 }` and `entries` has two rows.

**ReportScreen (component tests; `render(ReportScreen, { student })`; dates in the fixture fall on distinct days)**
- [ ] The `h1` is "Report for <label>". The link "Back to <label>" points to `#/students/<id>`. Given `back: { href: '#/', label: 'Back to students' }`, that link is shown instead.
- [ ] Given `status: 'Showing a pretend log.'`, the `role="status"` element has that text. Without `status`, the element exists and is empty.
- [ ] A student with no episodes shows "No episodes have been recorded for <label> yet." and a link "Record an episode" to `#/students/<id>/record`. There is no "From" field, no "First name (optional)" field and no "· Summary" heading.
- [ ] On open, "From" has the first episode's date and "Through" has the last episode's date (`YYYY-MM-DD` input values). Both name fields are empty.
- [ ] Section order: the `h2` headings, in document order, are "<label> · Summary", the skills heading, "What to try next week", "Day of the week", "Time of day", "Setting or activity", "What happened just before". These are followed by the summaries "Setting and what happened just before" and "Individual entries". The chart-note text sits between "What to try next week" and "Day of the week".
- [ ] Setting "From" to a date after the last episode shows "No entries in this date range", and no "· Summary" heading. Setting "From" after "Through" shows "Choose an end date on or after the start date". In both cases the From, Through and "Show all dates" controls are still present.
- [ ] After narrowing "From" so that one of three episodes is excluded, the counts show "2 Logged episodes". Pressing "Show all dates" restores both fields to the default dates and "3 Logged episodes".
- [ ] Names: typing "Pat" (first) and "Lee" (last) makes the summary heading "Pat Lee · Summary" and the skills heading use "Pat". With only last name "Lee", the summary heading is "Lee · Summary" and the skills heading uses the label. With neither, both use the label.
- [ ] Live data: re-rendering with the same student plus an episode on a later date (via `rerender({ student })`), with the range untouched, updates "Through" to the new date and the count. After the teacher has edited "From", a re-render with a new later episode leaves both field values unchanged.
- [ ] Unmounting and mounting the screen again starts with empty name fields and the default range.

**Route and App (unit and component tests)**
- [ ] `parseHash('#/students/a%2Fb/report')` → `{ name: 'report', studentId: 'a/b' }`. `hrefFor({ name: 'report', studentId: 'a/b' })` → `'#/students/a%2Fb/report'`.
- [ ] `App` at `#/students/s1/report` for a known student shows the "Report for <label>" `h1` and sets `document.title` to "Report for <label> – Safe Hands Log".
- [ ] `App` at `#/students/missing/report` shows the Students screen and rewrites the hash to `#/`.

**Entry points (component tests)**
- [ ] On `StudentsScreen`, every row has a link named "Report for <label>" with `href` `#/students/<id>/report`. In each row's actions it comes directly after "Record an episode for <label>". Its visible text is "Report".
- [ ] On `StudentScreen`, a link named "Report" has `href` `#/students/<id>/report`. It sits in the same links row as "Staff recording sheet", before it.

**End-to-end (`e2e/report.e2e.ts`; built file over `file://`; runs at both 390 and 1280)**
- [ ] The seeded student has at least six episodes across several days, at least one with `justBefore: 'D'` (so the "What happened just before" chart shows "Adult gave a direction or correction"), at least one hit, and at least one skill use.
- [ ] From the Students row, the "Report for <label>" button opens `#/students/<id>/report`, and `page.goBack()` returns to the Students screen. From the Student page, the "Report" link opens it, and `page.goBack()` returns to the Student page.
- [ ] With the report rendered and both `<details>` closed, `checkScreen(page, 'report', width)` passes (axe with no violations, no horizontal scroll, 44px targets, screenshot saved). After clicking both summaries open, `checkScreen(page, 'report-tables-open', width)` passes.
- [ ] Typing first name "Pat" and last name "Lee" shows the heading "Pat Lee · Summary". Afterwards, `localStorage` (every value), `location.hash` and every console message captured since page load contain neither "Pat" nor "Lee".
- [ ] Setting From after Through shows "Choose an end date on or after the start date". "Show all dates" brings the summary back.
- [ ] `#/students/missing/report` lands on the Students screen with the URL ending `#/` (one width is enough).
- [ ] A second page in the same context writes to `localStorage` a changed log with one more episode on a later date. The open report's "Logged episodes" count rises by one without a reload (one width is enough).
- [ ] A seeded student with no episodes shows "No episodes have been recorded for <label> yet." and the "Record an episode" link, which goes to that student's Record screen (one width is enough).

**Cross-cutting**
- [ ] `docs/ui.md` has a "Report screen" entry (route, props `student`/`status`/`back`, the range-follow rule, names never stored, the `report-view.ts` assembler). The row-actions entry lists "Report" after "Record an episode". The Student page entry says the links row holds "Report" then "Staff recording sheet".
- [ ] `pnpm lint`, `pnpm type-check`, `pnpm test`, `pnpm build` and `pnpm test:e2e` pass.

---

## Tasks

- [ ] **Report assembler (TDD).** Write `src/lib/domain/report-view.ts` and `report-view.test.ts`: the `reportNames` and `reportView` contracts above. Test with literal episodes, and assert the assembly and order, not the merged rules' branches.
- [ ] **Route and App branch (TDD).** Change `routes.ts` and `routes.test.ts`. In `App.svelte`, add the `view` case, the document title and the screen branch. Add App tests for the known and unknown id. A placeholder `ReportScreen` showing only the header is acceptable until the next task, or do this task after it.
- [ ] **ReportScreen (TDD).** Write `src/lib/screens/ReportScreen.svelte` and its tests: header and back prop, status line, no-episodes state, controls, range-follow rule, names, empty-range messages and section order. It requires spec 022's components to be on the base branch. Do not stub them, because the section-order tests read their real headings.
- [ ] **Entry points (TDD).** Add the "Report" direct action in `StudentsScreen.svelte` and the "Report" link in `StudentScreen.svelte`, extending their existing test files (the row direct-action and links describe blocks).
- [ ] **E2E, docs and gates.** Write `e2e/report.e2e.ts` as specified and update `docs/ui.md`. Run lint, type-check, test, build and test:e2e. Review the saved screenshots at 390px and 1280px for both the closed and open table states.

---

## Considerations
- **`chartText` assumes a non-empty list** (it reads `ranked[0]`). `reportView` must return `empty-range` before calling any chart or findings function.
- **`displayedRange` needs a non-empty `inRange`** when a bound is `''`. The same ordering guarantee covers it.
- **Name fields re-render on input, dates on change.** Native date inputs fire `input` once a full date is entered, so binding `value` is enough. A partially typed date reads as `''`, which means unbounded. That is the original's behaviour and is acceptable.
- **No horizontal scroll is a joint duty** (spec 022). Every flex or grid ancestor of a `ReportTable` or `ReportChart` needs `min-w-0`. The root, the report area and each chart wrapper carry it. `main` is a flex column, so the screen root's `min-w-0` matters.
- **Students row width at 390px.** A row now holds "Record an episode", "Report" and "More". The existing `students.e2e.ts` `checkScreen` covers this. If the buttons overflow, the actions container must wrap (`flex-wrap`). Check `ResponsiveList`'s actions cell, but do not change `ResponsiveList` unless the check fails.
- **E2E locators.** Row link names contain the label, so use exact names ("Report for Sam"). On the Student page, use `getByRole('link', { name: 'Report', exact: true })`. The report's tables and sections reuse titles as region names, so scope chart assertions with `getByRole('list', { name: 'What happened just before' })`.
- **Console capture.** Register `page.on('console', …)` before `openApp`'s `goto`, then assert after typing the names.
- **Other-window update in e2e.** Follow `students.e2e.ts`: a second page runs `localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: 1, students: changed }))`. The other-window banner will also appear on the report screen. That is expected and is not a violation, but run `checkScreen` before triggering the update.
- **Focus on route change.** `App`'s focus effect targets `main h1`. The report's `h1` comes from `PageHeader`, so no change is needed.
- **No internal spec or story numbers** in test titles or comments. Describe the behaviour, for example "the range follows new episodes until the teacher edits it".
- **Assumptions recorded for the lead:**
  - The page title is "Report for <label>", following "Staff recording sheet for <label>".
  - "Report" comes before "Staff recording sheet" in the Student page links.
  - The range follows the data until it is edited.
  - `back` is a prop.
  - The empty-range message is a plain paragraph. The original rendered it as a section heading, but on this screen it is a state, not a section.
