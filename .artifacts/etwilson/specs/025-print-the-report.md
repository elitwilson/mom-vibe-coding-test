---
number: 025
story: STR-024
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-022, STR-023]
scope_files:
  - src/app.css
  - src/lib/components/Checkbox.svelte
  - src/lib/components/Checkbox.svelte.test.ts
  - src/lib/components/Icon.svelte
  - src/lib/components/types.ts
  - src/lib/components/BarChart.svelte
  - src/lib/components/BarChart.svelte.test.ts
  - src/lib/screens/report/report-text.ts
  - src/lib/screens/report/ReportPaperControls.svelte
  - src/lib/screens/report/ReportPaperControls.svelte.test.ts
  - src/lib/screens/report/ReportEntriesAppendix.svelte
  - src/lib/screens/report/ReportEntriesAppendix.svelte.test.ts
  - src/lib/screens/report/ReportEntries.svelte
  - src/lib/screens/report/ReportEntries.svelte.test.ts
  - src/lib/screens/ReportScreen.svelte
  - src/lib/screens/ReportScreen.svelte.test.ts
  - src/App.svelte.test.ts
  - e2e/support/print.ts
  - e2e/print.e2e.ts
  - e2e/report-print.e2e.ts
  - package.json
  - pnpm-lock.yaml
  - docs/ui.md
---

# Feature: Print the report

## Summary
The report screen, and the sample report (the same screen), gets paper controls: a primary "Print report" button, an "Include individual entries in print" checkbox, and the original's print-help line. Print report calls the browser's print. Paper is driven entirely by CSS keyed on markup attributes. The report area becomes the screen's `data-print-root` and prints on a named `@page report` (letter, 0.52in margins), in black on white. It gets a print-only title, "Safe Hands Log · Student report". The teacher-only blocks, the "Setting and what happened just before" table, the on-screen tables and every control stay off paper. When the checkbox is checked, a paper-only appendix, "Episode details · <name>", prints the individual-entries table in full on a new page, whatever the on-screen table's open state. Letter-page PDF proofs read the printed PDF's text to check page breaks, margins and exclusions.

---

## Requirements

### Paper controls
- When the student has episodes, the report screen shows a paper-controls row under the date controls. It holds:
  - a primary button "Print report";
  - a checkbox "Include individual entries in print".
- A student with no episodes shows no paper controls. The no-episodes branch is unchanged.
- The checkbox is unchecked every time the screen mounts. Its value is never written to storage, the URL hash or the console.
- "Print report" is disabled when the chosen range has no entries, including when From is after Through. The checkbox stays enabled, as in the original.
- Under the row there is an always-present print-help line, `<p role="status">`, empty until a print is attempted.
- Clicking "Print report" first sets the help line to `If the print window doesn’t open, click Save printable copy.` (with a typographic apostrophe, U+2019, as in the original). It then calls `window.print()`. If that call throws, the line becomes `Printing is unavailable here. Click Save printable copy.`
- The sample report (`#/sample-report`) has the same controls, because it is the same `ReportScreen`.

### What prints
- Printing shows only the report area (`data-print-root`). The shell header, page header, back link, status lines, name, date and paper controls do not print.
- The printed report contains, in order:
  1. the print-only title "Safe Hands Log · Student report";
  2. the summary: heading, date range, paragraph and counts, without the teacher-only finding;
  3. the skills section, when the student has skills;
  4. the chart note;
  5. the four charts: day, time, setting, before.
- It never contains the teacher-only finding, "What to try next week", the teacher-only label (anything inside `[data-teacher-only]`), the "Setting and what happened just before" table, the on-screen "Individual entries" disclosure, or any control.
- With the checkbox unchecked, no individual entries print.
- With the checkbox checked, an appendix prints after the charts. It starts on a new page under the heading `Episode details · <name>`, where `<name>` is the summary heading's name: the full typed name, or the student's label when both name fields are empty. It contains every in-range entry, with the same columns and rows as the on-screen "Individual entries" table, even when that table is closed on screen.
- Printing never changes the on-screen open or closed state of either `<details>`.
- The on-screen report looks exactly as before. The print title and the appendix are not displayed on screen.

### Printed look
- The page is letter portrait with 0.52in margins (the named `@page report`).
- The page is black on white: text, rules and borders are black, with no background colours. The only colour is the chart bars, which keep the app's accent (`--color-primary`), forced with `print-color-adjust: exact`. Each bar's track prints white with a black outline. Count labels stay as black text.
- No table row is split across pages, and table headers repeat on each page.
- A chart block (title, bars, caption, purpose, guidance) is never split across pages.
- No section heading is left alone at the bottom of a page.
- Nothing is clipped, scaled or hidden to fit. Tables lose their scroll container in print.
- The staff sheet prints exactly as before.

---

## Scope

### In Scope
- A shared `Checkbox` component (44px target), with a `check` icon.
- `ReportPaperControls.svelte`, which holds the Print button, the checkbox and the help line.
- `ReportEntriesAppendix.svelte`, the paper-only appendix.
- `ReportScreen.svelte` wiring: the print root, the print title, the screen-only wrappers, the appendix and the controls.
- Report print CSS and `@page report` in `src/app.css`.
- A `data-chart-track` marker on `BarChart`'s track rect.
- PDF text extraction in `e2e/support/print.ts` (new devDependency `pdfjs-dist`).
- `e2e/report-print.e2e.ts`.
- `docs/ui.md` updates.

### Out of Scope
- Teacher comments: the checkbox, the field and the section (STR-025). See the extension points below.
- Save printable copy and its filename and messages (STR-026). The help text names that button already, as the epic fixes it.
- Any change to the report's on-screen content, order, wording or layout.
- A page cap.
- Printing the setting × just-before table in any mode.
- Clearing the help line when the range or names change. The original did this as a side effect of re-rendering; here the line stays until the next print attempt (recorded assumption).

---

## Technical Approach

### Consumed contracts
**Built on the STR-022 branch** (`feature/023-report-screen-route-and-entry-points-…`, matching spec 023). Follow the merged code where names differ.
- `ReportScreen.svelte` props are `{ student: Student; status?: string; back?: { href: string; label: string } }`. The screen owns `firstName`, `lastName`, `from`, `through` and `edited`. It derives:
  - `names = reportNames(firstName, lastName, student.label)`, which gives `{ fullName, displayName }`;
  - `view = reportView(student, { from, through }, names)`, of type `ReportView`: `{ kind: 'no-episodes' } | { kind: 'empty-range'; message } | { kind: 'report'; content: ReportContent }`.
- The report area is `<div class="flex min-w-0 flex-col gap-6">`, rendered only when `view.kind === 'report'`. `content.entries: EntryRow[]` holds the in-range entry rows.

**Merged on `main`:**
- `src/lib/screens/report/*`, with props as listed in `docs/ui.md` "Report sections".
- `TeacherOnly.svelte`, whose wrapper carries `data-teacher-only`.
- `ReportTable.svelte` (`caption`, `headers`, `rows`).
- `ENTRIES_TITLE` and `ENTRIES_HEADERS` in `report-text.ts`.

**Spec 024 (STR-023):** the `#/sample-report` route renders `<ReportScreen student={SAMPLE_STUDENT} status={SAMPLE_STATUS} back=… />`. This spec makes no change there, so the controls come along for free.

### Exposed contract (for STR-025 and STR-026)
`src/lib/screens/report/report-text.ts` gains:
```ts
export const PRINT_TITLE = 'Safe Hands Log · Student report';
export const PRINT_BUTTON_LABEL = 'Print report';
export const INCLUDE_ENTRIES_LABEL = 'Include individual entries in print';
export const PRINT_HELP_BEFORE = 'If the print window doesn’t open, click Save printable copy.'; // U+2019
export const PRINT_HELP_UNAVAILABLE = 'Printing is unavailable here. Click Save printable copy.';
export function appendixHeading(name: string): string; // `Episode details · ${name}` (U+00B7)
```

`src/lib/components/Checkbox.svelte`:
```ts
type Props = { label: string; checked?: boolean /* $bindable, default false */ }
  & Omit<HTMLInputAttributes, 'type' | 'checked'>; // rest spread onto the <input>
```

`src/lib/screens/report/ReportPaperControls.svelte`:
```ts
type Props = {
  /** True when the range has no entries: disables Print report (and later Save printable copy). */
  disabled: boolean;
  includeEntries?: boolean; // $bindable, default false
};
```
The component owns the help line as local `$state` (`help: string`) and the print handler. STR-026 adds "Save printable copy" to the same row, right after Print report, and writes the same `help`. STR-025 adds `includeComments` and `comments` bindables, puts its checkbox before the entries checkbox (the original's order), and puts its field under the row.

`src/lib/screens/report/ReportEntriesAppendix.svelte`:
```ts
type Props = { name: string; rows: readonly EntryRow[] };
```
It renders `<section data-paper-only data-report-appendix aria-labelledby=…>` with `<h2>{appendixHeading(name)}</h2>` and `<ReportTable caption={ENTRIES_TITLE} headers={ENTRIES_HEADERS} rows=…>`.

`src/lib/screens/report/ReportEntries.svelte` moves its row mapping into `<script module>`:
```ts
export function entryTableRows(rows: readonly EntryRow[]): (string)[][]; // [date, weekday, time, setting, justBefore, outcome, skill]
```
The appendix reuses it, so the two tables cannot drift.

**Paper markup attributes.** These are the contract STR-025 and STR-026 build on, and the only things the CSS keys on:

| Attribute | Where | Screen | Paper |
| --- | --- | --- | --- |
| `data-print-root` + `data-report-paper` | the report-area `<div>` in `ReportScreen` | normal | the only thing printed; `page: report` |
| `data-print-title` + `data-paper-only` | the `<h1>` print title, first child of the root | hidden | shown |
| `data-paper-only` | the appendix `<section>` | hidden | shown |
| `data-screen-only` | wrappers around `ReportSettingJustBefore` and `ReportEntries` | shown | hidden |
| `data-teacher-only` (existing) | `TeacherOnly` wrapper | shown | hidden |
| `data-chart-track` (new), `data-chart-bar` (existing) | `BarChart` rects | unchanged | track white with black outline; bar accent, exact |

All paper behaviour is static CSS on this markup. Nothing is toggled in `beforeprint`/`afterprint`. A clone of the print root plus the app's stylesheet therefore prints the same. STR-026 can build the standalone copy by cloning the root, removing `[data-teacher-only], [data-screen-only]`, and showing `[data-paper-only]` on screen. STR-025's comments section goes inside the root, after the charts grid and before the first `data-screen-only` wrapper, with no `data-paper-only` (it previews on screen).

### Report-area DOM order (inside `data-print-root`)
1. `<h1 data-print-title data-paper-only>{PRINT_TITLE}</h1>`
2. `ReportSummary`
3. `ReportSkills` (when present)
4. `ReportNextWeek`, which is teacher-only
5. `ReportChartNote`
6. The charts grid
7. *(STR-025 comments go here.)*
8. `<div data-screen-only><ReportSettingJustBefore/></div>`
9. `<div data-screen-only><ReportEntries/></div>`
10. `{#if includeEntries}<ReportEntriesAppendix name={names.fullName} rows={content.entries} />{/if}`

On screen the visible order is unchanged, because items 1 and 10 are hidden on screen.

### ReportScreen changes
- `let includeEntries = $state(false);`, which resets on mount like the names.
- Inside the `{:else}` (has-episodes) branch, after the date row: `<ReportPaperControls disabled={view.kind !== 'report'} bind:includeEntries />`.
- Add the attributes and wrappers above to the report area. Nothing else on screen changes.

### Checkbox component
- It follows the docs/ui.md "Choice tile pattern", so the input is the 44px target that `checkScreen` measures.
- The `<label>` is `relative inline-flex min-h-target items-center gap-3 rounded-md px-2 cursor-pointer`. It also gets `group` and the `has-focus-visible:` outline classes used by `TILE_CLASSES`.
- The `<input type="checkbox">` is transparent (`absolute inset-0 size-full appearance-none opacity-0 cursor-pointer`) and fills the label.
- A decorative `<span aria-hidden="true">` draws the box: `size-5 rounded-sm border-2 border-control-border bg-surface`. With `group-has-checked:`, it fills with primary and shows a `check` Icon in `on-primary`. Then comes the label text.
- Add `'check'` to `IconName` and its path to `Icon.svelte`. Tokens only, so the existing token test applies.

### Print CSS (`src/app.css`)
```css
@page report { size: letter portrait; margin: 0.52in; }
[data-paper-only] { display: none; }
@media print {
  html:has([data-report-paper]) { font-size: 10pt; }  /* rem-based type scale shrinks to the original's 10pt base */
  [data-report-paper] { page: report; display: block; }  /* block flow, so breaks are reliable */
  [data-report-paper] > * + * { margin-top: …; }        /* spacing that replaced flex gap */
  [data-report-paper] [data-paper-only] { display: block; }
  [data-report-paper] [data-screen-only],
  [data-report-paper] [data-teacher-only] { display: none !important; }
  [data-report-paper], [data-report-paper] * { color: black !important; background: transparent !important;
    border-color: black !important; box-shadow: none !important; }
  [data-report-paper] [data-print-title] { font-size: 21pt; line-height: 1.15; padding-bottom: 6pt; border-bottom: 2pt solid black; }
  [data-report-paper] h2 { break-after: avoid; }
  [data-report-paper] section { break-inside: avoid; }   /* chart blocks, summary, skills: as the original */
  [data-report-paper] [data-report-appendix] { break-before: page; break-inside: auto; }
  [data-report-paper] [role=region] { overflow: visible !important; }  /* ReportTable scroll container */
  [data-report-paper] tr { break-inside: avoid; }
  [data-report-paper] thead { display: table-header-group; }
  /* charts: two columns, day and time side by side, setting and before full width (the original's arrangement) */
  /* bars */
  [data-report-paper] svg { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
  [data-report-paper] [data-chart-track] { fill: white; stroke: black; stroke-width: 1px; vector-effect: non-scaling-stroke; }
  [data-report-paper] [data-chart-bar] { fill: var(--color-primary); }
}
```
This is a sketch: tune spacing, but keep every rule scoped under `[data-report-paper]` or `@page report`. Give the charts grid a marker (e.g. `data-report-charts`) so print can set `grid-template-columns: repeat(2, minmax(0, 1fr))`, with the 3rd and 4th chart wrappers spanning both columns. The summary counts list must not rely on `sm:` in print; force four columns there. `break-inside: avoid` on the appendix section would push the whole table to one page or fail, so the appendix overrides it with `auto`.

### PDF text in `e2e/support/print.ts`
Extend `PrintedPdf` without breaking existing callers:
```ts
export interface PdfTextItem { text: string; x: number; y: number } // points; y measured from the page top
export interface PrintedPdf {
  pageCount: number;
  pageSizesPt: { width: number; height: number }[];
  pageText: PdfTextItem[][]; // per page, in pdf.js content order
}
export function pageString(pdf: PrintedPdf, index: number): string; // items joined by ' ', whitespace collapsed
```
Use `pdfjs-dist/legacy/build/pdf.mjs` (`getDocument({ data: new Uint8Array(buffer) })`, `page.getTextContent()`). Take `x = transform[4]` and `y = pageHeight - transform[5]`. Keep the existing MediaBox parsing, or replace it with `page.view`; `print.e2e.ts` must still pass. Add one `print.e2e.ts` case: `setContent` with two known words on two forced pages, then assert `pageText` places each word on its page.

### Key design decisions
- **A separate paper-only appendix, not opening the `<details>` at print time.** The original opens closed entries in `beforeprint` and closes them in `afterprint`. That ties paper to print events, which `emulateMedia` never fires, and it mutates on-screen state. A paper-only copy of the table is static, so it holds in every print path: browser print, Playwright PDF, and STR-026's clone. The on-screen state cannot change. The two tables share `entryTableRows`.
- **Attributes, not Tailwind `print:` utilities.** Components may not use arbitrary values (the token test). STR-026 needs one documented set of selectors to strip and reveal. All paper rules therefore live in `app.css`, keyed on the attributes above.
- **The help line is a second status line.** The original has a separate `#print-help` status. The screen's own status line holds the sample's "Showing a pretend log.", which a print message must not overwrite. This is a recorded exception to docs/ui.md's one-status-line convention.
- **`font-size: 10pt` on `html` in print, scoped with `:has([data-report-paper])`.** It brings the whole rem-based scale down to the original's printed density in one rule, and it cannot touch the staff sheet.
- **`pdfjs-dist` as a devDependency.** The break and exclusion proofs need to know which page text lands on. Emulated print media does not paginate, and Chromium's content streams are compressed, with subset fonts. pdf.js is the conventional reader. It is test-only and never enters the built file.
- **The help text uses the original's typographic apostrophe** (`doesn’t`), as the ported report strings do (`report-charts.ts`, `report-findings.ts`). The epic and story quote it with a straight `'`, which is taken as a typing convenience.

---

## Success Criteria

**Checkbox (component)**
- [ ] `render(Checkbox, { label: 'Include individual entries in print' })` gives a checkbox with that accessible name, unchecked. Clicking the label text checks it, and the bound `checked` becomes `true`. Extra props, for example `disabled`, reach the `<input>`.

**BarChart (component)**
- [ ] Each item row's track `rect` carries `data-chart-track`. The existing `data-chart-bar` behaviour (absent for a zero count) is unchanged.

**ReportPaperControls (component; `window.print` replaced with `vi.fn`)**
- [ ] It renders a button "Print report" and a checkbox "Include individual entries in print", unchecked. The help status line exists and is empty.
- [ ] Clicking "Print report" calls `window.print` once, and the help line reads exactly `If the print window doesn’t open, click Save printable copy.`
- [ ] When `window.print` throws, the help line reads exactly `Printing is unavailable here. Click Save printable copy.`
- [ ] With `disabled: true`, the button is disabled, clicking it does not call `window.print`, and the checkbox is still enabled.
- [ ] Toggling the checkbox updates the bound `includeEntries`.

**ReportEntriesAppendix (component)**
- [ ] Given `name: 'Pat Lee'` and three rows, it renders an `h2` "Episode details · Pat Lee" and a table with headers equal to `ENTRIES_HEADERS` and three body rows whose cells equal `entryTableRows(rows)`. The section carries `data-paper-only`.

**ReportScreen (component; extends the existing test file)**
- [ ] For a student with episodes: "Print report" and "Include individual entries in print" are present, and the checkbox is unchecked. After unmounting and mounting again, it is unchecked.
- [ ] A student with no episodes shows neither control.
- [ ] Setting From after the last episode leaves "Print report" present and disabled. "Show all dates" enables it again.
- [ ] The `[data-print-root]` element carries `data-report-paper`. Its first child is the `h1` "Safe Hands Log · Student report" with `data-print-title`. It contains the summary heading, every `[data-teacher-only]` element, and the two `<details>`, each inside a `[data-screen-only]` ancestor. The name fields, date fields, "Print report" and both status lines are outside it.
- [ ] Unchecked: no "Episode details" heading exists. Checked: `h2` "Episode details · <label>" exists inside the root, after the chart headings, and its table has one body row per in-range episode. The on-screen "Individual entries" `<details>` is still closed (`open === false`).
- [ ] With the checkbox checked and names "Pat" and "Lee" typed, the appendix heading is "Episode details · Pat Lee". With only "Lee", it is "Episode details · Lee".
- [ ] Narrowing From so that one of three episodes is excluded leaves two appendix rows.
- [ ] Existing tests that query `getByRole('status')` on this screen (the status-line tests) are updated to select the screen status line explicitly, because there are now two status regions. Their assertions are unchanged.

**E2E (`e2e/report-print.e2e.ts`; built file over `file://`; `expectNoNetwork` in each test)**

Fixtures:
- **Sample:** `#/sample-report`.
- **Long:** a seeded student with four skills and at least 90 episodes over many days. It includes long labels such as "Adult gave a direction or correction", hits and skill uses, so that the appendix spans at least two pages.

Tests:
- [ ] **Controls at 390 and 1280:** on the sample with the checkbox unchecked, `checkScreen(page, 'report-paper-controls', width)` passes (axe, no horizontal scroll, 44px targets). After checking the box, the help line is empty, and `checkScreen(page, 'report-paper-controls-checked', width)` passes.
- [ ] **Print button:** with `window.print` replaced by a counter via `page.evaluate`, clicking Print report increments it once and shows `If the print window doesn’t open, click Save printable copy.` With a throwing replacement, it shows `Printing is unavailable here. Click Save printable copy.`
- [ ] **Disabled:** setting From after Through makes "Print report" disabled.
- [ ] **Print media at 390 and 1280:** under `emulateMedia({ media: 'print' })`, these are hidden:
  - the shell header;
  - the page `h1`;
  - the back link;
  - both status lines;
  - the name and date fields;
  - "Show all dates", "Print report" and the checkbox;
  - every `[data-teacher-only]` element;
  - both `<summary>` elements.

  "Safe Hands Log · Student report" is visible. On screen media it is hidden.
- [ ] **Black on white (print media):** for every rendered element in the print root (skip elements with no client rects), `color` is `rgb(0, 0, 0)`, the background is transparent or white, and every non-zero border is black. Every `[data-chart-bar]` has computed fill `rgb(31, 107, 67)`, and its `svg` has `print-color-adjust: exact`. Every `[data-chart-track]` has fill white and stroke black. The bar fill's relative luminance gives a contrast of at least 3:1 against white.
- [ ] **Greyscale render:** a full-page screenshot of the print layout (print media, viewport 716px wide, `document.documentElement.style.filter = 'grayscale(1)'`) is saved to `e2e-output/report-print-greyscale.png` for the lead to review.
- [ ] **PDF of the sample without the appendix** (saved to `e2e-output/report-sample.pdf`):
  - every page is `{ width: 612, height: 792 }`;
  - the first page's text starts with "Safe Hands Log · Student report", followed in order by "Pretend student · Summary", the skills heading, the chart-note text, "Day of the week", "Time of day", "Setting or activity" and "What happened just before";
  - the joined text of all pages contains none of: "What to try next week", "Only you see this", the finding sentence ("Recess · Waiting for a turn appeared in"), "Setting and what happened just before", "Individual entries", "Episode details", "Print report", "Show all dates".
- [ ] **PDF of the sample with the appendix, at 390 and 1280:**
  - "Episode details · Pretend student" is on a later page than "What happened just before", and it is the topmost text on its page;
  - that page's text contains "Replacement skill" and all eight entries;
  - the on-screen entries `<details>` keeps its prior state, closed in one run and opened before printing in the other.
- [ ] **PDF of the long fixture with the appendix** (saved to `e2e-output/report-long.pdf`):
  - every page is letter;
  - the appendix covers at least two pages;
  - every page holding appendix rows contains the header text "Replacement skill" above its first row;
  - under print media, computed `break-inside` is `avoid` for every `tr` and for each chart `section`.
- [ ] **Break checks on both PDFs:**
  - for each chart, its title and its purpose text are on the same page;
  - no page other than the last ends (largest-y text) with a section heading: a summary, skills, chart or appendix heading.
- [ ] **Margins:** across all pages, the smallest text `x` and the smallest `y` on each page are at least 37pt (0.52in is 37.44pt, with a 0.5pt tolerance). The leftmost text on page 1 starts within 3pt of 37.44pt.
- [ ] **Not clipped:** under print media at a 716px viewport, no element in the print root has `scrollWidth > clientWidth + 1` with a non-visible `overflow`, and none has a `transform` other than `none` or a `zoom` other than `1`.
- [ ] The existing `e2e/staff-sheet-print.e2e.ts` passes unchanged.

**Cross-cutting**
- [ ] `docs/ui.md`:
  - **Printing** names `@page report` (letter, 0.52in), the 10pt print base, and the attribute table. It states that paper is static CSS, never print events. It describes `pageText`/`pageString` in `printToPdf`.
  - **Report sections** lists `ReportPaperControls` and `ReportEntriesAppendix`.
  - **Components** lists `Checkbox`.
  - **Report screen** mentions the paper-controls row and the second status line.
- [ ] `pnpm lint`, `pnpm type-check`, `pnpm test`, `pnpm build` and `pnpm test:e2e` pass.

---

## Tasks

- [ ] **Shared parts (TDD).** Build `Checkbox.svelte` with its tests, and add the `check` icon. Add `data-chart-track` to `BarChart`'s track rect and extend `BarChart.svelte.test.ts`.
- [ ] **Paper controls and appendix (TDD).** Add the `report-text.ts` constants and `appendixHeading`. Move the row mapping in `ReportEntries.svelte` to an exported `entryTableRows`; its existing tests must still pass. Build `ReportPaperControls.svelte` and `ReportEntriesAppendix.svelte` with their component tests.
- [ ] **ReportScreen wiring (TDD).** Add `includeEntries` state and the controls row, the print-root attributes, the print title, the `data-screen-only` wrappers, the charts-grid marker and the appendix. Extend `ReportScreen.svelte.test.ts`, and update the status-line queries. If spec 024's `App.svelte.test.ts` sample tests use `getByRole('status')`, update them the same way.
- [ ] **Print CSS and PDF reader.** Add `@page report` and the scoped print rules to `src/app.css`. Add `pdfjs-dist` as a devDependency, extend `e2e/support/print.ts` with `pageText`/`pageString`, and add the `print.e2e.ts` case. Run `staff-sheet-print.e2e.ts` to confirm nothing moved.
- [ ] **E2E, docs and gates.** Write `e2e/report-print.e2e.ts` as specified and update `docs/ui.md`. Run lint, type-check, test, build and test:e2e. Review the saved PDFs, the greyscale image, and the `report-paper-controls*` screenshots at 390px and 1280px.

---

## Considerations
- **Build against the built ReportScreen.** STR-022's screen is on `feature/023-report-screen-route-and-entry-points-…`. It must be on the base branch before the wiring task. Where its markup differs from spec 023's text, follow the code.
- **Grid and flex fragmentation.** The print root is set to `display: block` because break rules on flex items are unreliable. If the PDF proof shows a split chart block inside the two-column print grid, change the print chart layout to stacked block flow. Do not weaken the check.
- **`break-inside: avoid` on every `section`** also applies to `ReportSummary` and `ReportSkills`. Both are well under a page. The appendix must override it, or the table could never break.
- **Help-line text references "Save printable copy"**, which arrives with STR-026. That wording is fixed by the epic, so do not soften it.
- **The PDF text order** from pdf.js follows the content stream, which is usually the reading order but not guaranteed. For "in order" and "topmost" checks, sort by `y`, then `x`. Strings may arrive split across items, so match on `pageString`, never on a single item.
- **Typography in assertions:** `·` is U+00B7, and the help line's `’` is U+2019. Copy them exactly.
- **jsdom has no stylesheet,** so component tests see paper-only elements as present. Assert attributes and structure there, and assert visibility only in e2e.
- **The second `role="status"`** must stay outside the print root. The existing screen status line stays first in DOM order.
- **The token test** (`tests/component-tokens.test.ts`) forbids arbitrary values and hex in components. All pt sizes and `black`/`white` belong in `app.css`.
- **Do not use `beforeprint`/`afterprint`** for any paper behaviour. STR-026's copy relies on paper being reproducible from markup plus CSS.
- **No internal spec or story numbers** in test titles or comments. Name tests by behaviour, for example "the appendix prints every in-range entry on a new page".
- **Assumptions recorded for the lead:**
  - The appendix is a separate paper-only table, not the on-screen `<details>` opened at print time.
  - The help line is a second status line, under the paper controls.
  - The help line is not cleared when the range or names change.
  - The print chart layout is the original's: day and time side by side, setting and before full width.
  - Print uses a 10pt rem base.
  - `pdfjs-dist` is added as a devDependency.
  - The help text uses a typographic apostrophe.
  - The checkbox is a new shared `Checkbox`.
  - The greyscale proof is a computed contrast check plus a saved greyscale render of the print layout. Rasterising the PDF itself would need a native canvas dependency, so this check does not do it.
