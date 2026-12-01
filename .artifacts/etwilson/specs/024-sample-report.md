---
number: 024
story: STR-023
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-022]
scope_files:
  - src/lib/domain/sample-student.ts
  - src/lib/domain/sample-student.test.ts
  - src/lib/navigation/routes.ts
  - src/lib/navigation/routes.test.ts
  - src/App.svelte
  - src/App.svelte.test.ts
  - src/lib/screens/StudentsScreen.svelte
  - src/lib/screens/StudentsScreen.svelte.test.ts
  - e2e/sample-report.e2e.ts
  - docs/ui.md
---

# Feature: Sample report

## Summary
A teacher with no students yet can open a sample report built from the original's pretend data and see what the app produces before recording anything. The empty Students screen gets a "See a sample report" link next to "Add your first student". It opens `#/sample-report`. That route renders the same `ReportScreen` a real report uses, with a pretend `Student` defined as a code constant, the status line "Showing a pretend log." and a back link to the Students screen. The pretend student is never stored: it never goes into the student log, storage or a CSV.

---

## Requirements

### Pretend student
- The pretend student is a constant `Student` with id `'sample'`, label `'Pretend student'`, skills `['Ask for help', 'Walk away', 'Ask for a break']` and `episodeDescription` set to `DEFAULT_EPISODE_DESCRIPTION`.
- It has exactly the original's eight episodes, all in November 2026. They come verbatim from the `sample` array in `reference/No-Hitting-Report.html`, which the original loads with the year and month `2026-11-`:

  | localDateTime | setting | justBefore | hit | skill |
  |---|---|---|---|---|
  | `2026-11-16T10:38` | `recess` | `W` | true | `''` |
  | `2026-11-16T11:42` | `lunch` | `U` | true | `''` |
  | `2026-11-17T10:44` | `recess` | `W` | false | `'Ask for help'` |
  | `2026-11-19T09:16` | `independent` | `D` | true | `''` |
  | `2026-11-19T10:41` | `recess` | `W` | true | `'Ask for help'` |
  | `2026-11-19T10:49` | `recess` | `W` | true | `''` |
  | `2026-11-20T11:08` | `recess` | `P` | true | `''` |
  | `2026-11-20T12:55` | `centers` | `T` | false | `'Walk away'` |

- Episode ids are `'sample-1'` through `'sample-8'`, in the table's order. They are unique and none is a generated UUID.
- The pretend student passes `isStudent`.

### Route
- `#/sample-report` opens the sample report. It does not depend on the student log, so it works whether or not real students exist. The link to it appears only on the empty Students screen.
- The screen is `ReportScreen` with `student` = the pretend student, `status` = `"Showing a pretend log."` and `back` = `{ href: '#/', label: 'Back to students' }`.
- The page `h1` is "Report for Pretend student", which comes from `ReportScreen`. The document title is "Report for Pretend student – Safe Hands Log".
- The From and Through dates start at 2026-11-16 and 2026-11-20. The controls, sections, name fields and range behavior are exactly those of a real report, because they are the same screen.
- Back ("Back to students", or the browser Back after following the link) returns to the Students screen.
- Viewing the sample writes nothing. Stored data is byte-for-byte unchanged, and the Students screen is still empty afterwards.

### Entry point
- The empty Students screen shows a secondary link button "See a sample report" (`href="#/sample-report"`) beside the primary "Add your first student" button, in the same wrapping row.
- When at least one student exists, the link is not shown.

---

## Scope

### In Scope
- `src/lib/domain/sample-student.ts` (the constant), with a unit test.
- The `sample-report` route variant, the `parseHash` and `hrefFor` cases, and the `App.svelte` branch, title, redirect exemption and focus key.
- The empty-state link on `StudentsScreen.svelte`.
- `e2e/sample-report.e2e.ts`.
- A `docs/ui.md` entry for the sample report and the empty Students screen.

### Out of Scope
- A sample link anywhere other than the empty Students screen.
- Printing the sample. "The report on paper" will cover it, and it applies to this screen the same way it applies to real reports.
- Any change to `ReportScreen.svelte`, `report-view.ts` or the report section components and domain files.
- A "sample mode" flag or a separate sample renderer.

---

## Technical Approach

### Consumed contract (STR-022, spec 023; built against its declared contract, not yet on `main`)
`src/lib/screens/ReportScreen.svelte`:
```ts
type Props = {
  student: Student;
  status?: string;
  back?: { href: string; label: string };
};
```
The screen takes no `log`, `router` or `notices`. It only reads the student and cannot write. Its `h1` is `Report for ${student.label}`, and it renders an always-present `<p role="status">` showing `status`. This spec renders it exactly as spec 023 states:
`<ReportScreen student={SAMPLE_STUDENT} status="Showing a pretend log." back={{ href: '#/', label: 'Back to students' }} />`
(`href` may be written as `hrefFor({ name: 'home' })`, which returns `'#/'`.)

Other contracts already on `main`: `Student`, `Episode`, `DEFAULT_EPISODE_DESCRIPTION` and `isStudent` from `src/lib/domain/model.ts`. The test cross-checks use `summaryCounts` from `report-figures.ts` and `findingAndSuggestion` from `report-findings.ts`.

### Exposed contract
`src/lib/domain/sample-student.ts` (plain TypeScript, no Svelte):
```ts
import type { Student } from './model';
/** The original's pretend log, used only by the sample report. Never stored. */
export const SAMPLE_STUDENT: Student;
export const SAMPLE_STATUS = 'Showing a pretend log.';
```
`src/lib/navigation/routes.ts`: `Route` gains `| { name: 'sample-report' }`. `hrefFor({ name: 'sample-report' })` → `'#/sample-report'`.

### Changes
- **`routes.ts`**
  - Add the variant.
  - In `parseHash`, return `{ name: 'sample-report' }` when `hash === '#/sample-report'`. Do this after the home check and before `STUDENT_HASH`.
  - In `hrefFor`, return `'#/sample-report'` for that variant before the student branch. `route.studentId` is then only accessed on student variants, which keeps type-checking clean.
  - Update the `hrefFor` doc comment.
- **`App.svelte`**
  - Import `ReportScreen`, `SAMPLE_STUDENT`, `SAMPLE_STATUS` and `hrefFor`. (`ReportScreen` may already be imported by STR-022.)
  - `routeStudent`: return `undefined` for both `'home'` and `'sample-report'`. A route with no `studentId` must not be looked up.
  - `view`: before the `!routeStudent` check, add `if (route.name === 'sample-report') return { name: 'sample-report' } as const;`.
  - Redirect `$effect`: exempt `sample-report`, for example `route.name !== 'home' && route.name !== 'sample-report' && !routeStudent`.
  - Title: for `view.name === 'sample-report'`, use `` `Report for ${SAMPLE_STUDENT.label} – Safe Hands Log` ``.
  - Focus key: `view.name === 'sample-report'` maps to `'sample-report'`. The existing focus-on-change effect then focuses the `h1`.
  - Screen switch: add `{:else if view.name === 'sample-report'}<ReportScreen student={SAMPLE_STUDENT} status={SAMPLE_STATUS} back={{ href: hrefFor({ name: 'home' }), label: 'Back to students' }} />`.
- **`StudentsScreen.svelte`** (empty-state block, around line 116): change the `<div>` that wraps "Add your first student" to `<div class="flex flex-wrap gap-3">`, and add `<Button href={hrefFor({ name: 'sample-report' })}>See a sample report</Button>` after the primary button.

### Key design decisions
- **The constant lives in the domain** (`src/lib/domain/sample-student.ts`). It is data from the original, and the unit test can cross-check it against the merged report rules in Node. `App.svelte` imports it directly, with no prop threading.
- **The id `'sample'` and the ids `'sample-N'`** cannot collide with `createId()` output (RFC 4122 UUIDs). The sample route never looks a student up by id anyway.
- **Route-level, not log-level.** `App` never passes `log` to the sample. Because `ReportScreen` cannot write, "never stored" holds by construction. The tests still prove it at both levels.
- **The route works with real students present.** Only the link is limited to the empty screen, as the story says. Redirecting a typed or bookmarked `#/sample-report` away when students exist would add a rule the original never had. Recorded as an assumption.
- **Link wording "See a sample report".** The original's button said "Try a pretend log". On this screen the destination is a report, and the design brief says "a way to see the sample report from pretend data", so the link names the destination. The status line on arrival still uses the original's "Showing a pretend log." Recorded as an assumption.
- **Document title follows the `h1`** ("Report for Pretend student – Safe Hands Log"), consistent with every other screen's title.

---

## Success Criteria

**`sample-student.test.ts` (Node)**
- [ ] `SAMPLE_STUDENT` has `id: 'sample'`, `label: 'Pretend student'`, `skills: ['Ask for help', 'Walk away', 'Ask for a break']`, and `episodes` deep-equal to the eight literal episodes in the Requirements table, with ids `sample-1`…`sample-8`.
- [ ] `isStudent(SAMPLE_STUDENT)` is true. `SAMPLE_STATUS` is `'Showing a pretend log.'`.
- [ ] Cross-check against the report rules: `summaryCounts(SAMPLE_STUDENT.episodes)` gives counts `[8, 5, 2, 1]` for "Logged episodes", "Hit only", "Used a skill without hitting" and "Hit and also tried a skill". `findingAndSuggestion(SAMPLE_STUDENT.episodes).finding` is exactly `Recess · Waiting for a turn appeared in 3 logged episodes with hitting, across 2 day(s). “Ask for help” was recorded without hitting in 1 episode(s) in that same situation.` If the ported rules disagree, stop and report it. Do not change the data or the rules to make it pass.

**Routes (Node)**
- [ ] `parseHash('#/sample-report')` → `{ name: 'sample-report' }`. `hrefFor({ name: 'sample-report' })` → `'#/sample-report'`. `parseHash('#/sample-report/x')` → `null`.

**App (component tests, `src/App.svelte.test.ts`)**
- [ ] With no students, at `#/sample-report`: the `h1` is "Report for Pretend student", the `role="status"` element under it reads "Showing a pretend log.", the link "Back to students" has `href="#/"`, `document.title` is "Report for Pretend student – Safe Hands Log", and the hash stays `#/sample-report` (no redirect).
- [ ] At `#/sample-report` with one real student seeded: the sample still renders (no redirect).
- [ ] At `#/sample-report`, "8 Logged episodes" is shown and the From field's value is `2026-11-16`. This proves the pretend student reaches the real screen.
- [ ] After rendering `#/sample-report` with an empty seeded store, `store.raw(STORAGE_KEY)` equals the seeded text, and `log`'s current snapshot has no students.

**StudentsScreen (component tests, extend the existing empty-state tests)**
- [ ] With no students, a link named "See a sample report" with `href="#/sample-report"` is present alongside the "Add your first student" button.
- [ ] With at least one student, there is no "See a sample report" link.

**End-to-end (`e2e/sample-report.e2e.ts`; built file over `file://`; runs at 390 and 1280)**
- [ ] Open with no students and record every `localStorage` key and value. Click "See a sample report". The URL ends `#/sample-report`, and the page shows the `h1` "Report for Pretend student" and the status "Showing a pretend log.".
- [ ] The summary counts read 8 Logged episodes, 5 Hit only, 2 Used a skill without hitting, 1 Hit and also tried a skill.
- [ ] The finding text contains "Recess · Waiting for a turn appeared in 3 logged episodes with hitting, across 2 day(s)." and "“Ask for help” was recorded without hitting in 1 episode(s) in that same situation."
- [ ] `checkScreen(page, 'sample-report', width)` passes (axe with no violations, no horizontal scroll, 44px targets).
- [ ] Clicking "Back to students" shows the Students `h1` and the "Add your first student" button, with the URL ending `#/`. A second pass that uses `page.goBack()` from the sample does the same (one width is enough).
- [ ] After returning, every `localStorage` key and value equals the recorded set, and no student link (`a[href^="#/students/"]`) exists.
- [ ] The empty home screen with the new link still passes `checkScreen` (the existing `home-empty` check in `students.e2e.ts` covers this; it must still pass).
- [ ] No network requests or CSP violations (`expectNoNetwork`).

**Cross-cutting**
- [ ] `docs/ui.md`: a "Sample report" entry (route `#/sample-report`, `SAMPLE_STUDENT` in `src/lib/domain/sample-student.ts`, rendered through `ReportScreen` with the status and back props, never given `log`, link only on the empty Students screen). The new route is also listed wherever routes or the empty Students screen are described.
- [ ] `pnpm lint`, `pnpm type-check`, `pnpm test`, `pnpm build` and `pnpm test:e2e` pass.

---

## Tasks

- [ ] **Pretend student (TDD).** Write `src/lib/domain/sample-student.ts` and `sample-student.test.ts`: the literal-data assertion, `isStudent`, and the counts and finding cross-check. This task does not need STR-022.
- [ ] **Route (TDD).** Add the `sample-report` variant and its `parseHash` and `hrefFor` cases in `routes.ts`, and extend `routes.test.ts`. Run `pnpm type-check`: every `route.studentId` access in `App.svelte` and `router.ts` must narrow correctly after the union grows.
- [ ] **App branch (TDD).** Add the `App.svelte` changes and the `App.svelte.test.ts` cases above. This requires STR-022's `ReportScreen.svelte` on the base branch. Do not stub it: the tests read its real heading, status line and counts.
- [ ] **Empty-state link (TDD).** Change `StudentsScreen.svelte` and extend the existing empty-state tests in `StudentsScreen.svelte.test.ts`. Do not add a new describe block.
- [ ] **E2E, docs and gates.** Write `e2e/sample-report.e2e.ts` and update `docs/ui.md`. Run lint, type-check, test, build and test:e2e. Review the `sample-report` screenshots at 390px and 1280px.

---

## Considerations
- **Local dates.** `localDateTime` is wall-clock time with no zone, so the November dates render the same in any time zone. Do not build them with `new Date(...)`.
- **Spec 022 renders a typographic `·` and curly quotes `“ ”`** in the finding. Copy those characters exactly in assertions, not `"` or `-`.
- **The other-window banner** can still appear on the sample if another window writes. That is expected.
- **`router.ts`** uses `hrefFor` for route equality, and `parseHash` returns the new variant, so the router needs no change. Confirm with type-check.
- **E2E locators.** Use `getByRole('link', { name: 'See a sample report' })` and `getByRole('link', { name: 'Back to students' })`. Scope count assertions to the summary section, because entry-table cells and chart counts also contain digits.
- **Snapshot of `localStorage`.** Take it after `openApp` has finished loading, because the app may write its empty record on first load. The claim is that viewing the sample changes nothing, not that the app never writes.
- **`docs/ui.md` had unresolved merge-conflict markers** (from the spec 022 merge in progress) when this spec was drafted. The implementer must start from a resolved file and must not introduce or keep markers.
- **No internal spec or story numbers** in test titles or comments. Name tests by behavior, for example "the sample report shows the pretend log without storing it".
- **Assumptions recorded for the lead:**
  - The link reads "See a sample report", a secondary button beside "Add your first student".
  - `#/sample-report` renders even when real students exist. Only the link is limited to the empty screen.
  - The document title is "Report for Pretend student – Safe Hands Log".
  - The pretend student's id is `'sample'`, its episode ids are `'sample-1'`…`'sample-8'`, and its `episodeDescription` is the default. The report never shows the description.
