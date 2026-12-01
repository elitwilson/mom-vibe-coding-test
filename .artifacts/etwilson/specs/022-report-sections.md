---
number: 022
story: STR-021
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-018, STR-019, STR-020]
scope_files:
  - src/lib/screens/report/report-text.ts
  - src/lib/screens/report/TeacherOnly.svelte
  - src/lib/screens/report/TeacherOnly.svelte.test.ts
  - src/lib/screens/report/ReportTable.svelte
  - src/lib/screens/report/ReportTable.svelte.test.ts
  - src/lib/screens/report/ReportSummary.svelte
  - src/lib/screens/report/ReportSummary.svelte.test.ts
  - src/lib/screens/report/ReportSkills.svelte
  - src/lib/screens/report/ReportSkills.svelte.test.ts
  - src/lib/screens/report/ReportNextWeek.svelte
  - src/lib/screens/report/ReportNextWeek.svelte.test.ts
  - src/lib/screens/report/ReportChartNote.svelte
  - src/lib/screens/report/ReportChartNote.svelte.test.ts
  - src/lib/screens/report/ReportChart.svelte
  - src/lib/screens/report/ReportChart.svelte.test.ts
  - src/lib/screens/report/ReportSettingJustBefore.svelte
  - src/lib/screens/report/ReportSettingJustBefore.svelte.test.ts
  - src/lib/screens/report/ReportEntries.svelte
  - src/lib/screens/report/ReportEntries.svelte.test.ts
  - tests/component-tokens.test.ts
  - docs/ui.md
---

# Feature: Report sections

## Summary
Presentational Svelte components, one per report section, under `src/lib/screens/report/`. Each takes domain output from STR-018 (spec 019, merged), STR-019 (spec 020) and the STR-020 bar chart (spec 021, merged) as props. It renders the section with the original's headings and fixed sentences (`render`, `section`, `graph`, `reportTable`, `detailsTable`, `skillsSection` in `reference/No-Hitting-Report.html`, lines 258–452), restyled in the app's identity. The teacher-only finding and "What to try next week" share one wrapper component. That wrapper carries a visible label and a single marker attribute, `data-teacher-only`, which the paper epic will select to exclude both blocks. The components compute nothing: no counting, ranking or classification. STR-022 composes them in report order on the report screen.

---

## Requirements

### Teacher-only block
- One wrapper renders the label "Only you see this. It is not part of the report families receive." followed by its content.
- The wrapper's root element carries the attribute `data-teacher-only`. That attribute is the only marker, and both teacher-only uses go through this wrapper.
- It looks visibly different from the family-facing content around it and from the app's `Banner`.

### Summary
- An `h2` "<fullName> · Summary". The separator is space, U+00B7, space.
- Then the date-range line "<from> through <through>". Each date is the `YYYY-MM-DD` bound formatted with `formatLocalDate(date, locale)`, for example en-US "Nov 16, 2026 through Nov 20, 2026".
- Then the fixed paragraph (exact text under Success Criteria).
- Then the finding, inside the teacher-only block.
- Then the four counts, in the order given. Each shows its number above its label. The layout is four across from the `sm` breakpoint (40rem) up and two by two below it.

### Skills section
- An `h2` with `section.heading`, then a paragraph with `section.teaching`.
- When `section.rows` is non-empty, a table with the column headers `SKILLS_TABLE_HEADERS` and one row per item: skill, whereAndWhen, usedWithoutHitting, hitAndAlsoTried.
- Then the paragraphs for `effort`, `practice` and `noAttempts`, in that order. Each is rendered only when it is non-null.
- An empty `rows` renders no table.

### What to try next week
- Inside the teacher-only block: an `h2` "What to try next week" and a paragraph with the suggestion.

### Chart note
- One paragraph: "A zero means no episodes were logged for that category. The log reflects what people noticed and recorded."

### Chart block
- An `h2` with the title for its `kind`: day → "Day of the week", time → "Time of day", setting → "Setting or activity", before → "What happened just before".
- Then a `BarChart` whose `label` is that title and whose `items` are the given buckets, in the given order.
- Then the caption, emphasised (semibold).
- Then the purpose sentence.
- Then the guidance sentence, only when `text.guidance` is non-null.

### Collapsible tables
- "Setting and what happened just before" and "Individual entries" are each a `<details>`, closed by default, with a `<summary>` carrying the section title.
- Setting and just before columns: Setting, What happened just before, Hit only, Skill only, Both, Total. Values come from `setting, justBefore, hitOnly, skillOnly, both, total`.
- Individual entries columns: Date, Day, Time, Setting, What happened just before, Outcome, Replacement skill. Values come from `date, weekday, time, setting, justBefore, outcome, skill`.

### All tables (skills, setting and just before, entries)
- Real `<table>` markup: a `<thead>` of `th scope="col"`, and a visually hidden `<caption>` naming the table.
- Each table sits in its own horizontally scrollable container. At 390px a wide table scrolls inside that container, and the page never scrolls horizontally.
- That container can be reached with the keyboard and has an accessible name, so a keyboard user can scroll it.

### General
- Every heading and fixed sentence is the original's string. None of this story's strings contain "incident". The original's "Incident details · …" appendix heading belongs to the paper epic.
- Only theme tokens and standard Tailwind utilities are used: no hex colours and no arbitrary values.

---

## Scope

### In Scope
- The nine files under `src/lib/screens/report/` listed in `scope_files`, with a component test file for each `.svelte` file.
- `report-text.ts`, which holds this story's fixed strings and the chart-title map.
- Extending `tests/component-tokens.test.ts` so it also scans `src/lib/screens/report/*.svelte`.
- A `docs/ui.md` addition naming the report section components, their props and the `data-teacher-only` marker.

### Out of Scope
- Composing sections in report order, the grid that lays out the four charts, the page `h1`, controls, the route and entry points (STR-022).
- Choosing the full name or display name, and calling the domain functions (STR-022).
- Print CSS, removing teacher-only blocks from a clone, teacher comments, the appendix heading ("The report on paper").
- Any counting, ranking, formatting of entry rows, or chart-text logic (specs 019 and 020).
- Changes to `BarChart.svelte` or to any domain file.

---

## Technical Approach

- **Location.** These are report-specific screen parts, so they go in `src/lib/screens/report/`, following the `ui.md` rule that screen-specific parts live under `src/lib/screens/`. Import paths: `../../components/BarChart.svelte` and `../../domain/report-figures`.
- **Fixed wording lives in the report folder, not in shared components.** The `ui.md` rule "Wording is passed in" governs `src/lib/components/`. These are report parts whose wording is fixed by the original, and spec 019 assigns the summary paragraph and the chart note to this story. They are exported from `report-text.ts` (plain TypeScript, no Svelte) so the paper epic can reuse them. Tests assert the literal strings and do not import these constants.

### Consumed contracts (exact; do not paraphrase)
From `src/lib/domain/report-figures.ts` (merged):
```ts
export type SummaryCountLabel =
  | 'Logged episodes' | 'Hit only' | 'Used a skill without hitting' | 'Hit and also tried a skill';
export interface SummaryCount { label: SummaryCountLabel; count: number; }
export type ChartKind = 'day' | 'time' | 'setting' | 'before';
export interface ChartBucket { label: string; count: number; }
export interface SettingJustBeforeRow {
  setting: string; justBefore: string;
  hitOnly: number; skillOnly: number; both: number; total: number;
}
export interface EntryRow {
  date: string; weekday: ReportDay; time: string; setting: string;
  justBefore: string; outcome: ReportOutcome; skill: string;
}
```
From `src/lib/domain/report-charts.ts` (merged): `export interface ChartText { caption: string; purpose: string; guidance: string | null; }`
From `src/lib/domain/report-range.ts` (merged): `export function formatLocalDate(date: string, locale?: string): string;`
From `src/lib/domain/report-skills.ts` (spec 020, being built; contract declared there):
```ts
export const SKILLS_TABLE_HEADERS: readonly ['Skill', 'Where and when', 'Used without hitting', 'Hit and also tried the skill'];
export interface SkillsTableRow { skill: string; whereAndWhen: string; usedWithoutHitting: number; hitAndAlsoTried: number; }
export interface SkillsSection {
  heading: string; teaching: string; rows: SkillsTableRow[];
  effort: string | null; practice: string | null; noAttempts: string | null;
}
```
From `src/lib/components/BarChart.svelte` (merged): `Props = { label: string; items: readonly BarChartItem[] }`. `ChartBucket` is structurally a `BarChartItem`, so pass the buckets straight through.

### Exposed contract (STR-022 composes; the paper epic targets)
All files are in `src/lib/screens/report/`. Every section root is a `<section aria-labelledby={id}>` (id from `$props.id()`, the pattern in `StudentScreen.svelte`), so each one is a named region. The exceptions are `TeacherOnly`, `ReportChartNote` and the two `<details>` components.

| File | Props | Root element |
| --- | --- | --- |
| `TeacherOnly.svelte` | `{ children: Snippet }` | `<div data-teacher-only>` holding the label `<p>`, then `children` |
| `ReportTable.svelte` | `{ caption: string; headers: readonly string[]; rows: readonly (readonly (string \| number)[])[] }` | `<div role="region" aria-label={caption} tabindex="0" class="overflow-x-auto …">` wrapping `<table>` |
| `ReportSummary.svelte` | `{ fullName: string; range: { from: string; through: string }; finding: string; counts: readonly SummaryCount[]; locale?: string }` | `<section>`. `range` is `displayedRange(...)` output, as `YYYY-MM-DD` strings. |
| `ReportSkills.svelte` | `{ section: SkillsSection }` | `<section>` |
| `ReportNextWeek.svelte` | `{ suggestion: string }` | `TeacherOnly` wrapping `<section>` (h2 "What to try next week" and a `<p>`) |
| `ReportChartNote.svelte` | none | `<p>` |
| `ReportChart.svelte` | `{ kind: ChartKind; buckets: readonly ChartBucket[]; text: ChartText }` | `<section>` styled as a card |
| `ReportSettingJustBefore.svelte` | `{ rows: readonly SettingJustBeforeRow[] }` | `<details>` (closed) with `<summary>` |
| `ReportEntries.svelte` | `{ rows: readonly EntryRow[] }` | `<details>` (closed) with `<summary>` |

`report-text.ts` exports:
```ts
export const TEACHER_ONLY_LABEL = 'Only you see this. It is not part of the report families receive.';
export const SUMMARY_PARAGRAPH: string;          // exact text in Success Criteria
export const NEXT_WEEK_TITLE = 'What to try next week';
export const CHART_NOTE = 'A zero means no episodes were logged for that category. The log reflects what people noticed and recorded.';
export const CHART_TITLES: Readonly<Record<ChartKind, string>>; // day/time/setting/before → the four titles
export const SETTING_JUST_BEFORE_TITLE = 'Setting and what happened just before';
export const SETTING_JUST_BEFORE_HEADERS: readonly string[]; // ['Setting','What happened just before','Hit only','Skill only','Both','Total']
export const ENTRIES_TITLE = 'Individual entries';
export const ENTRIES_HEADERS: readonly string[]; // ['Date','Day','Time','Setting','What happened just before','Outcome','Replacement skill']
```

**Teacher-only marker contract:** the selector `[data-teacher-only]` matches exactly the two teacher-only blocks, the finding and "What to try next week". It matches nothing else. Removing every match removes the label, the finding text, and the whole "What to try next week" section, heading included. The family-facing content keeps no empty wrapper.

### Markup and styling
- **Section headings.** `h2 class="text-xl font-semibold"`, matching `StudentScreen`'s "Episodes". Chart blocks use `h2 class="text-lg font-semibold"` because they are cards. Sections are `flex flex-col gap-3`. Body text is `text-base text-ink`.
- **The summary heading is an `h2`.** The page `h1` belongs to STR-022's `PageHeader`.
- **Counts.** A `<ul class="grid grid-cols-2 sm:grid-cols-4 …">` with a top and bottom `border-border` rule, as the original's `.counts` had. Each `<li>` holds `<span class="block text-2xl font-semibold">{count}</span>` then `<span class="text-sm text-ink-muted">{label}</span>`. Read in DOM order, each item is "<n> <label>".
- **TeacherOnly.** `rounded-lg border-2 border-dashed border-info bg-info-soft p-4 flex flex-col gap-2`, with the label as `p class="text-sm font-semibold text-ink"`. A dashed outline reads as "set apart from the document". The design also differs from `Banner`, which uses a solid left accent bar. The pairs `ink`/`info-soft` (text) and `info`/`info-soft` (graphic) are already checked in `tests/theme-contrast.test.ts`.
- **Chart block.** `<section class="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">`. Inside: the h2, the BarChart, `<p class="font-semibold">` for the caption, `<p class="text-sm">` for the purpose, and `<p class="text-sm">` for the guidance. The original's `.graph-result` emphasis becomes semibold, without the navy colour.
- **Chart note.** `<p class="text-sm text-ink-muted">`.
- **ReportTable** reuses `ResponsiveList`'s table classes: `table class="w-full border-collapse bg-surface text-left text-base"`, `thead class="bg-surface-muted text-sm text-ink-muted"`, `th scope="col" class="px-4 py-3 font-semibold"`, body rows `border-t border-border`, cells `px-4 py-3`. The caption is `class="sr-only"`. The wrapper is `overflow-x-auto max-w-full rounded-lg border border-border`. Cells render values as text, and numbers render as their decimal string ("0" for zero).
- **Details.** `<details class="rounded-lg border border-border bg-surface">` has no `open` attribute. The `<summary>` is `class="min-h-target flex items-center px-4 font-semibold cursor-pointer"` (a 44px target), followed by a `ReportTable` with `caption` equal to the title.

### Key design decisions
- **Horizontal scroll container rather than `ResponsiveList`.** These are read-only data tables, and several have many numeric columns. The original used `.scroll`, and the paper epic will print them as tables. `ResponsiveList` needs a primary column and an actions column, and it switches markup on a media query. That fits record lists with actions, not report figures.
- **The scroll container is a focusable, named region** (`role="region"`, `aria-label`, `tabindex="0"`). This satisfies axe's `scrollable-region-focusable` rule at 390px, which STR-022's axe checks will run. If `svelte-check` raises `a11y_no_noninteractive_tabindex`, suppress it on that element with a `<!-- svelte-ignore … -->` comment explaining the axe rule.
- **The marker is a data attribute, not a class.** Tailwind does not purge an attribute, it reads as a contract rather than a style, and a print rule (`[data-teacher-only] { display: none }`) or a clone (`querySelectorAll('[data-teacher-only]')`) can both target it.
- **`TeacherOnly` is the outermost element of "What to try next week"**, so removing the marker removes the heading too. The original removed `.next`, which was the whole section.
- **`ReportTable` is shared by the three tables** (the original's `reportTable`). The two `<details>` components are thin and separate, as the story requires.

---

## Success Criteria

Unless a criterion says otherwise, tests construct domain output as literal objects that match the contracts above, so these tests do not depend on domain behaviour. Dates use `locale: 'en-US'`.

**TeacherOnly**
- [ ] Rendered with child text "X", the root element has `data-teacher-only`, and contains first the text "Only you see this. It is not part of the report families receive." and then "X".

**ReportSummary**
- [ ] Given `fullName: 'Pat Lee'` and `range: { from: '2026-11-16', through: '2026-11-20' }`, the heading (`getByRole('heading', { level: 2 })`) is "Pat Lee · Summary" (with U+00B7) and the region named "Pat Lee · Summary" exists.
- [ ] The date line reads "Nov 16, 2026 through Nov 20, 2026".
- [ ] The paragraph text is exactly: "This report summarizes the episodes entered in the Safe Hands Log during the dates shown. It shows when episodes were recorded, what the student was doing, and what happened just before. It also shows how the student responded in challenging situations, including times they used a skill instead of hitting and times they hit and also tried a skill. Seeing where the student is already using these skills helps everyone working with them build on that progress and reduce hitting."
- [ ] The finding text is inside exactly one `[data-teacher-only]` element. Neither the paragraph nor the counts are inside any `[data-teacher-only]` element.
- [ ] DOM order is: heading, date line, paragraph, teacher-only block, counts list.
- [ ] Given counts `[8, 2, 4, 2]` with the four labels, the counts list has four `listitem`s whose text reads "8 Logged episodes", "2 Hit only", "4 Used a skill without hitting", "2 Hit and also tried a skill", in that order. Zero counts render "0".
- [ ] The counts list has the classes `grid-cols-2` and `sm:grid-cols-4`.

**ReportSkills**
- [ ] With rows, effort, practice and noAttempts all present, the section is named by `section.heading` and shows the teaching paragraph. The table has column headers "Skill", "Where and when", "Used without hitting", "Hit and also tried the skill", and one body row per item with its four values in order. The effort, practice and no-attempts paragraphs follow in that order.
- [ ] With `rows: []`, `effort: null`, `practice: null`, the section renders no `table` and neither paragraph. Heading, teaching and no-attempts still render.
- [ ] With `noAttempts: null`, no no-attempts paragraph renders.

**ReportNextWeek**
- [ ] The h2 "What to try next week" and the suggestion text are both inside the same `[data-teacher-only]` element, and that element is the component's root. A test removes the `[data-teacher-only]` element and then asserts the container has no remaining text.

**ReportChartNote**
- [ ] It renders exactly "A zero means no episodes were logged for that category. The log reflects what people noticed and recorded."

**ReportChart** (renders the real `BarChart`, not a stub)
- [ ] For each kind, the h2 and the region name are "Day of the week", "Time of day", "Setting or activity", "What happened just before". A list named with the same title exists.
- [ ] Given buckets `[{Monday,3},{Tuesday,0}]`, the chart list has two items in that order, with "Monday" and "3", and "Tuesday" and "0".
- [ ] The caption paragraph has class `font-semibold` and comes before the purpose paragraph.
- [ ] With `guidance: 'G'`, "G" renders after the purpose. With `guidance: null`, the section has exactly two paragraphs (caption and purpose).
- [ ] Rendering with all-zero buckets does not throw.

**ReportSettingJustBefore / ReportEntries**
- [ ] The `<details>` element has no `open` attribute on first render, and its `<summary>` text is "Setting and what happened just before" (or "Individual entries").
- [ ] The column headers are exactly Setting, What happened just before, Hit only, Skill only, Both, Total (or Date, Day, Time, Setting, What happened just before, Outcome, Replacement skill). Each is a `columnheader`.
- [ ] One body row per input row, with cells in column order. An entry with `skill: ''` renders an empty last cell.

**ReportTable**
- [ ] The table's accessible name is `caption`. The wrapper is a `region` with that name and `tabindex="0"`, and has class `overflow-x-auto`.
- [ ] The number `0` renders as the cell text "0".

**Cross-cutting**
- [ ] `tests/component-tokens.test.ts` also scans every `src/lib/screens/report/*.svelte` file and passes: no hex colour and no arbitrary Tailwind value.
- [ ] `docs/ui.md` has a "Report sections" entry. It lists each component file with its props, states that `[data-teacher-only]` marks both teacher-only blocks and nothing else, and states that STR-022 owns order and layout.
- [ ] `pnpm lint`, `pnpm type-check`, `pnpm test` and `pnpm build` pass.

---

## Tasks

- [ ] **Fixed text, TeacherOnly and ReportTable (TDD).** Create `report-text.ts`. Write tests and implement `TeacherOnly.svelte` and `ReportTable.svelte`. Extend `tests/component-tokens.test.ts` to include `src/lib/screens/report/`. These are the building blocks for every later task.
- [ ] **Summary, Next week and Chart note (TDD).** `ReportSummary.svelte` (uses `TeacherOnly` and `formatLocalDate`), `ReportNextWeek.svelte`, `ReportChartNote.svelte`, each with tests.
- [ ] **Skills section (TDD).** `ReportSkills.svelte` with tests for the present and absent cases. Its types come from `report-skills.ts` (spec 020). That file must exist on the base branch before this task runs.
- [ ] **Chart block (TDD).** `ReportChart.svelte` rendering the real `BarChart`, with tests for the titles, caption emphasis, and guidance on and off.
- [ ] **Collapsible tables, docs, gates.** `ReportSettingJustBefore.svelte` and `ReportEntries.svelte` with tests, then the `docs/ui.md` entry. Run lint, type-check, test and build.

---

## Considerations
- **No horizontal page scroll is a joint duty.** These components keep wide tables inside their own `overflow-x-auto` container. STR-022 must make sure each section's grid or flex parent has `min-w-0`, or a wide table will still stretch the page. The docs entry should say so.
- **Tests must not call the domain functions.** Pass literal objects so a domain change cannot mask a rendering bug. The one exception is `formatLocalDate`, which the summary calls itself.
- **`SkillsSection` and `SKILLS_TABLE_HEADERS`** come from spec 020's `report-skills.ts`, which is not on `main` yet. Do not redefine them locally. Wait for that spec to merge (`depends_on` covers this).
- **Section titles are passed as accessible names.** Two regions with the same name can appear: the skills section and its table both use the skills heading. That is acceptable, because the table's caption is the original's only name for it.
- **No "incident" strings.** The original's appendix heading "Incident details · <student>" belongs to the paper epic, which changes it to "episode" there.
- **Locale.** `ReportSummary` passes `locale` straight to `formatLocalDate`. When it is omitted, the browser's locale is used, the same as elsewhere in the app. The entries table receives rows that `entryRows` has already formatted, so `ReportEntries` takes no locale.
- **Assumption (recorded for the lead).** The teacher-only styling is a dashed `info` outline on `info-soft`, with the label first, above the content. The original had no label and only a left ochre rule on `.next`. The epic adds the label, and this spec places it at the top of the block, so it is the first thing read.
