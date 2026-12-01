---
number: 027
story: STR-026
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-024, STR-025]
scope_files:
  - src/lib/domain/csv.ts
  - src/lib/domain/csv.test.ts
  - src/lib/domain/printable-report.ts
  - src/lib/domain/printable-report.test.ts
  - src/lib/browser/download.ts
  - src/lib/browser/download.test.ts
  - src/lib/browser/printable-copy.ts
  - src/lib/browser/printable-copy.test.ts
  - src/lib/screens/report/report-text.ts
  - src/lib/screens/report/ReportPaperControls.svelte
  - src/lib/screens/report/ReportPaperControls.svelte.test.ts
  - src/lib/screens/ReportScreen.svelte
  - src/lib/screens/ReportScreen.svelte.test.ts
  - src/App.svelte.test.ts
  - src/app.css
  - e2e/support/report-paper.ts
  - e2e/support/printable-copy-check.ts
  - e2e/report-print.e2e.ts
  - e2e/report-save-copy.e2e.ts
  - docs/ui.md
---

# Feature: Save printable copy

## Summary
The report's paper controls (real report and sample report, both `ReportScreen`) gain a "Save printable copy" button right after "Print report". It downloads `Safe-Hands-Log-Printable-Report-<label>-<YYYY-MM-DD>.html`: one inert, self-contained HTML file holding exactly the paper content for the current choices (print title, summary without the finding, skills, chart note, four charts, comments when included, appendix when included) plus an on-screen line "To print, press Ctrl+P on Windows or Command+P on a Mac." that is hidden in print. The copy is built the way the original's `printableDocument` builds it: clone the report's print root, strip teacher-only and screen-only parts, reveal paper-only parts, and wrap it in a document with the app's own CSS inlined. Because spec 025 makes all paper behaviour static CSS on markup attributes, the clone prints the same as Print report. The help line then reads the original's Downloads message with the new filename.

---

## Requirements

### Button and help line
- The paper-controls row shows a secondary button "Save printable copy" directly after "Print report", on the real report and the sample report.
- It is disabled whenever "Print report" is (the chosen range has no entries, including From after Through). A student with no episodes has no paper controls at all (unchanged).
- Clicking it downloads the copy, then sets the print-help status line to exactly `Look in Downloads for <filename>. Open it in your browser and press Ctrl+P on Windows or Command+P on a Mac.`
- Nothing about the save is stored, put in the URL hash or logged.

### Filename
- `Safe-Hands-Log-Printable-Report-<label>-<YYYY-MM-DD>.html`, where `<label>` is the student's label sanitized exactly as the CSV filename does it (each run of characters outside `[a-zA-Z0-9_-]` becomes `-`), and the date is today's local date, zero-padded.
- The typed first or last name never appears in the filename; only `student.label` is used.
- The sample's file is `Safe-Hands-Log-Printable-Report-Pretend-student-<date>.html`.

### The file's content
- `<!doctype html>`, `<html lang="en">`, `<meta charset="utf-8">`, a viewport meta, a restrictive CSP meta (below), `<title>Safe Hands Log · Printable report</title>` (U+00B7), one `<style>` holding the app's CSS, and a body of `<main data-printable-copy>` containing:
  1. `<p data-save-hint>To print, press Ctrl+P on Windows or Command+P on a Mac.</p>`;
  2. the clone of the print root.
- The clone contains, in order, the same content as the printed report for the current choices: print title "Safe Hands Log · Student report", the summary without the teacher-only finding, the skills section when present, the chart note, the four charts, "Teacher comments" when included (typed text or three blank lines), and "Episode details · <name>" with every in-range entry when included.
- It contains nothing inside `[data-teacher-only]` or `[data-screen-only]`: no "What to try next week", no teacher-only finding, no "Only you see this", no "Setting and what happened just before" table, no on-screen "Individual entries" disclosure.
- Paper-only parts (the print title, the appendix) are visible on screen in the copy.
- On screen the copy is readable at 390px and 1280px: centred, padded, no horizontal page scroll.
- In print the copy produces the same text, in the same order and on the same number of letter pages, as Print report for the same choices, without the Ctrl+P line, and passes spec 025's letter-page proofs.

### Inert and self-contained
- No `<script>`, no inline event-handler attribute, no `<link>`, `<iframe>`, `<object>`, `<embed>` or `<base>`.
- No `src`/`href` to anything outside the file, and no `@import` or `url()` to a remote resource (the build's `findExternalReferences` returns nothing).
- No stored data beyond what the printed report shows: no episode ids, no raw `localDateTime` values, no storage key, no `schemaVersion`, no episode description.
- Typed comment text is serialized as text: a comment of `<script>alert(1)</script>` appears escaped and adds no element.
- Opened over `file://` with the e2e network guard, it makes no requests and has no CSP violations.

---

## Scope

### In Scope
- Shared filename helpers extracted in `csv.ts`; the CSV filename is unchanged.
- `src/lib/domain/printable-report.ts`: filename, document strings, CSP, document wrapper.
- `src/lib/browser/printable-copy.ts`: clone/strip of the print root, CSS collection, download.
- A shared `downloadFile` in `download.ts`.
- "Save printable copy" in `ReportPaperControls`, wired in `ReportScreen`.
- Screen-layout and hint rules for the copy in `app.css`.
- A shared report-paper PDF proof helper, used by spec 025's e2e and this one.
- `e2e/report-save-copy.e2e.ts` and the static check helper.
- `docs/ui.md` updates.

### Out of Scope
- Generating a PDF in the app.
- Any content beyond the printed report; any change to on-screen report content or to print CSS behaviour of the app itself.
- Storing anything about the save, the options or the names.
- A different message when the download itself fails (the original has none).

---

## Technical Approach

### Consumed contracts (build against these; follow built code where names differ)
From spec 025 (STR-024), in `src/lib/screens/report/report-text.ts`: `PRINT_BUTTON_LABEL`, `PRINT_HELP_BEFORE`, `PRINT_HELP_UNAVAILABLE`, `PRINT_TITLE`. `ReportPaperControls.svelte` props `{ disabled: boolean; includeEntries?: boolean }`, owning local `help` state and the print handler; the stated extension point is "Save printable copy goes right after Print report and writes the same `help`". Markup attributes: `data-print-root` + `data-report-paper` on the report-area `<div>` in `ReportScreen`; `data-paper-only` (print title, appendix); `data-screen-only` (wrappers of `ReportSettingJustBefore` and `ReportEntries`); `data-teacher-only` (existing `TeacherOnly`). All paper behaviour is static CSS in `src/app.css`, never print events.

From spec 026 (STR-025): `ReportPaperControls` props add `includeComments?: boolean` and `comments?: string` (both `$bindable`); row order is Print report, *(Save printable copy)*, "Include teacher comments", "Include individual entries in print". `ReportComments` sits inside the print root with no marker, rendered only while included.

Existing on `main`: `src/lib/browser/download.ts` (`downloadStudentLog`, `savedAsMessage`), `studentCsvFilename` in `src/lib/domain/csv.ts`, `findExternalReferences` in `scripts/build-output-check.ts`, `guardNetwork`/`expectNoNetwork`/`checkScreen`/`openApp` in `e2e/support/`, `printToPdf` (extended by spec 025 with `pageText` and `pageString`).

### Exposed contract
`src/lib/domain/csv.ts` (refactor; `studentCsvFilename` output unchanged):
```ts
export function filenameLabel(label: string): string;   // label.replace(/[^a-zA-Z0-9_-]+/g, '-')
export function localDateStamp(now: Date): string;      // YYYY-MM-DD in local time
```

`src/lib/domain/printable-report.ts` (domain layer, no DOM or Svelte):
```ts
export const PRINTABLE_TITLE = 'Safe Hands Log · Printable report';
export const PRINTABLE_HINT = 'To print, press Ctrl+P on Windows or Command+P on a Mac.';
export const PRINTABLE_COPY_CSP =
  "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'";
export function printableReportFilename(label: string, now?: Date): string;
  // `Safe-Hands-Log-Printable-Report-${filenameLabel(label)}-${localDateStamp(now)}.html`
export function printableDocumentHtml(css: string, reportHtml: string): string;
  // the full document described in Requirements; css and reportHtml inserted verbatim
```

`src/lib/browser/download.ts`:
```ts
export function downloadFile(content: string, type: string, filename: string): void;
  // the existing Blob + object URL + temporary <a download> + delayed revoke, now shared
```
`downloadStudentLog` calls it; its behaviour and tests are unchanged.

`src/lib/browser/printable-copy.ts`:
```ts
export function printableReportHtml(root: Element): string;
  // clone root (deep); remove every [data-teacher-only] and [data-screen-only] element;
  // removeAttribute('data-paper-only') on the rest; return clone.outerHTML
export function documentCss(doc?: Document): string;
  // the textContent of every <style> in doc.head, joined with '\n'
export function downloadPrintableCopy(root: Element, label: string, now?: Date): string;
  // filename = printableReportFilename(label, now);
  // downloadFile(printableDocumentHtml(documentCss(), printableReportHtml(root)), 'text/html;charset=utf-8', filename);
  // returns filename
```

`src/lib/screens/report/report-text.ts`:
```ts
export const SAVE_COPY_LABEL = 'Save printable copy';
export function printableSavedHelp(filename: string): string;
  // `Look in Downloads for ${filename}. Open it in your browser and press Ctrl+P on Windows or Command+P on a Mac.`
```

`ReportPaperControls.svelte` props become:
```ts
type Props = {
  disabled: boolean;
  /** Downloads the printable copy and returns its filename. */
  onsave: () => string;
  includeEntries?: boolean;  // $bindable
  includeComments?: boolean; // $bindable (spec 026)
  comments?: string;         // $bindable (spec 026)
};
```
The Save button: `<Button variant="secondary" {disabled} onclick={() => { help = printableSavedHelp(onsave()); }}>` (use the existing `Button` component and whichever secondary variant it has).

`ReportScreen.svelte`: `let printRoot = $state<HTMLElement>();`, `bind:this={printRoot}` on the `data-print-root` div, and `onsave={() => downloadPrintableCopy(printRoot!, student.label)}`. The non-null assertion is safe because Save is disabled exactly when the root is not rendered (`view.kind !== 'report'`).

### Copy layout in `src/app.css`
Outside `@media print`:
```css
[data-printable-copy] { display: block; max-width: 56rem; margin-inline: auto; padding: 1.5rem 1rem; }
[data-save-hint] { margin-bottom: 1.5rem; }
```
Inside the existing `@media print` block: `[data-save-hint] { display: none !important; }`. (The existing `body:has([data-print-root]) *:not(…)` rule already hides it and resets `main`'s box in print; the explicit rule keeps the intent visible.) These rules are inert in the app, where neither attribute appears.

### Shared PDF proofs
Spec 025's letter-page assertions (letter size, margins, exclusions, appendix on a new page and topmost, header repeated on appendix pages, chart title and purpose on one page, no orphaned heading) move into `e2e/support/report-paper.ts` as exported functions taking a `PrintedPdf` (e.g. `expectReportPaperProofs(pdf, { appendix: boolean })` and `paperText(pdf): string` = all `pageString`s joined by a space, whitespace collapsed). `e2e/report-print.e2e.ts` calls them with unchanged behaviour; the save-copy e2e calls the same functions on the copy's PDF. If spec 025 already shipped such a helper under another name, reuse it.

### Static check helper
`e2e/support/printable-copy-check.ts`:
```ts
export function printableCopyProblems(html: string, forbidden: readonly string[]): string[];
```
Returns one message per problem: any `findExternalReferences(html)` result (imported from `scripts/build-output-check.ts`); `/<script\b/i`; `/<(link|iframe|object|embed|base)\b/i`; an inline handler `/\son[a-z]+\s*=/i` in the part after `</head>`; `data-teacher-only` or `data-screen-only` anywhere; each `forbidden` string found. An empty array means the file passes.

### Key design decisions
- **Styles come from the app's own inlined CSS, not a dedicated stylesheet.** The built file has one inline `<style>` with every rule, print rules included. Copying it guarantees the copy prints the same as Print report with no second stylesheet to keep in step. The cost is size (the full Tailwind output, tens of KB), which is acceptable for a file opened locally. The build already proves that CSS has no remote references, and the static check proves it again on the copy.
- **Reveal paper-only parts by removing the attribute,** not by adding a screen rule. The print title and appendix are styled by `data-print-title` and `data-report-appendix`, so dropping `data-paper-only` shows them on screen and leaves print unchanged. This mirrors the original's `@media screen{.print-title,.appendix-title{display:block}}`.
- **Keep `data-print-root` and `data-report-paper` on the clone,** so every scoped print rule (page, 10pt base, black on white, breaks) and the "print only the root" rule apply unchanged; the hint outside the root is hidden in print by the same rule.
- **The copy carries its own CSP** with no `script-src`, so even a future regression that let markup slip in could not run. It complements, not replaces, the static check.
- **The filename and document wrapper are domain functions;** cloning and downloading are browser functions. Domain stays DOM-free (layering rule), and the wrapper is unit-testable as a string.
- **`onsave` is a callback prop returning the filename.** The controls own the help line (spec 025), while the screen owns the root element and the student. A callback keeps `ReportPaperControls` free of DOM queries and testable with `vi.fn`.
- **The help message is the original's wording with the new filename,** not the app's generic `savedAsMessage`.
- **The e2e opens the copy in a fresh browser context.** `guardNetwork` registers a binding and init script per context; calling it twice on one context fails. The copy is saved with `download.saveAs` to `e2e-output/` under its suggested name, because Playwright's temporary download path has no `.html` extension.

---

## Success Criteria

**Filename and strings (unit)**
- [ ] `printableReportFilename('Pretend student', new Date(2026, 0, 5, 23, 30))` is `Safe-Hands-Log-Printable-Report-Pretend-student-2026-01-05.html`.
- [ ] `printableReportFilename('P.L. / Room 4', new Date(2026, 10, 30))` is `Safe-Hands-Log-Printable-Report-P-L-Room-4-2026-11-30.html`.
- [ ] `studentCsvFilename` returns exactly what it did before for the existing test inputs (existing csv tests pass unchanged).
- [ ] `printableSavedHelp('X.html')` is `Look in Downloads for X.html. Open it in your browser and press Ctrl+P on Windows or Command+P on a Mac.`
- [ ] `printableDocumentHtml('body{color:red}', '<div data-print-root>R</div>')` starts with `<!doctype html>`, contains `<html lang="en">`, `<meta charset="utf-8">`, a viewport meta, `<meta http-equiv="Content-Security-Policy" content="` + `PRINTABLE_COPY_CSP` + `">`, `<title>Safe Hands Log · Printable report</title>`, `<style>body{color:red}</style>`, and `<main data-printable-copy><p data-save-hint>To print, press Ctrl+P on Windows or Command+P on a Mac.</p><div data-print-root>R</div></main>`, and contains no `<script`.

**Clone and download (unit, jsdom)**
- [ ] Given a root holding a `data-paper-only` title, a summary containing a `[data-teacher-only]` finding, a `[data-teacher-only]` next-week block, chart sections, a `[data-screen-only]` wrapper with a `<details>`, and a `data-paper-only` appendix, `printableReportHtml(root)` keeps the title, summary text, charts and appendix in their original order, contains no teacher-only or screen-only text and no `data-paper-only`, `data-teacher-only` or `data-screen-only` attribute, keeps `data-print-root` and `data-report-paper`, and leaves the live root unchanged.
- [ ] A text node `<script>alert(1)</script>` inside the root serializes as `&lt;script&gt;alert(1)&lt;/script&gt;`.
- [ ] `documentCss(doc)` joins the text of two `<style>` elements in `doc.head`.
- [ ] `downloadPrintableCopy(root, 'Sam', fixedDate)` returns `Safe-Hands-Log-Printable-Report-Sam-<date>.html`, clicks an attached `<a>` whose `download` is that name, creates the Blob with type `text/html;charset=utf-8` whose text contains the cloned report, and revokes the URL only after the delay (same mocking approach as `download.test.ts`).
- [ ] `downloadStudentLog` tests pass unchanged after `downloadFile` is extracted.

**ReportPaperControls (component)**
- [ ] "Save printable copy" is rendered after "Print report" and before "Include teacher comments" in DOM order.
- [ ] Clicking it calls `onsave` once, and the help line reads exactly `Look in Downloads for F.html. Open it in your browser and press Ctrl+P on Windows or Command+P on a Mac.` when `onsave` returns `F.html`.
- [ ] With `disabled: true`, the button is disabled and clicking it does not call `onsave`.
- [ ] Existing tests are updated to pass `onsave: vi.fn(() => 'x.html')`; their assertions are unchanged.

**ReportScreen (component; extends the existing test file, `downloadPrintableCopy` mocked with `vi.mock` of `../browser/printable-copy`)**
- [ ] For a student labelled "Sam" with names "Pat" and "Lee" typed, clicking "Save printable copy" calls `downloadPrintableCopy` once with the `[data-print-root]` element and `'Sam'`, and the help line shows the returned filename in the Downloads message.
- [ ] Setting From after the last episode makes "Save printable copy" disabled; "Show all dates" enables it again.

**E2E (`e2e/report-save-copy.e2e.ts`; built file over `file://`; `expectNoNetwork` on the app page in each test)**
- [ ] **Sample save:** on `#/sample-report`, clicking "Save printable copy" downloads a file whose `suggestedFilename()` equals `printableReportFilename('Pretend student')`, and the help line reads `Look in Downloads for <that name>. Open it in your browser and press Ctrl+P on Windows or Command+P on a Mac.`
- [ ] **Names stay out of the filename:** for a seeded student labelled "Sam" with "Pat" and "Lee" typed, the filename is `printableReportFilename('Sam')` and contains neither "Pat" nor "Lee", while the file's text contains "Pat Lee" (the summary heading).
- [ ] **Disabled:** setting From after Through disables "Save printable copy".
- [ ] **Static check:** for the seeded student with comments `Line one` + newline + `<script>alert(1)</script>` and entries included, `printableCopyProblems(fileText, forbidden)` is `[]`, where `forbidden` holds "What to try next week", "Only you see this", "Setting and what happened just before", the storage key, `schemaVersion`, the student's distinctive episode description, each seeded episode's distinctive `id`, and each seeded raw `localDateTime` (for example `2026-11-16T09:05`). The file text contains `&lt;script&gt;alert(1)&lt;/script&gt;`. The same check with comments off and entries off also returns `[]` and the file contains neither "Teacher comments" nor "Episode details".
- [ ] **Opened over `file://` (fresh context, `guardNetwork` on the saved file's URL):** the title is `Safe Hands Log · Printable report`; "To print, press Ctrl+P on Windows or Command+P on a Mac." is visible; "Safe Hands Log · Student report" is visible; with options on, "Teacher comments" with both comment lines (the second as literal text) and "Episode details · Pat Lee" are visible; no `script` element exists in the DOM; `expectNoNetwork` passes. `checkScreen(page, 'printable-copy', width)` passes at 390 and 1280.
- [ ] **Printed:** under print media the hint is hidden. `printToPdf` of the copy (saved to `e2e-output/printable-copy.pdf`) passes `expectReportPaperProofs` with the appendix, its text contains no "To print, press", and `paperText` of the copy's PDF equals `paperText` of the app's own Print-report PDF for the same student, names, range, comments and entries option, with equal page counts. Repeat the equality for the sample with both options off.

**Cross-cutting**
- [ ] `e2e/report-print.e2e.ts` uses the shared `e2e/support/report-paper.ts` proofs and still passes.
- [ ] `docs/ui.md`: **Printing** describes the printable copy (clone of the print root minus teacher-only and screen-only parts, paper-only revealed by removing the attribute, app CSS inlined, own CSP, `data-printable-copy`/`data-save-hint`), and states that any new paper behaviour must stay static CSS on the attributes or the copy will diverge. **Report sections** updates `ReportPaperControls`' props. The e2e support list mentions `report-paper.ts` and `printable-copy-check.ts`.
- [ ] `pnpm lint`, `pnpm type-check`, `pnpm test`, `pnpm build` and `pnpm test:e2e` pass.

---

## Tasks

- [ ] **Filename and document (TDD).** Extract `filenameLabel` and `localDateStamp` in `csv.ts` (existing csv tests must still pass). Add `src/lib/domain/printable-report.ts` and its tests. Add `SAVE_COPY_LABEL` and `printableSavedHelp` to `report-text.ts`.
- [ ] **Clone and download (TDD).** Extract `downloadFile` in `download.ts` (existing tests green). Add `src/lib/browser/printable-copy.ts` with jsdom tests.
- [ ] **Controls and screen wiring (TDD).** Add the Save button and `onsave` to `ReportPaperControls`; update its existing tests. Bind `printRoot` and wire `onsave` in `ReportScreen`; extend its tests. Update any `App.svelte.test.ts` render of the sample that the new prop or button affects. Add the copy layout rules to `app.css`.
- [ ] **E2E and docs.** Extract spec 025's PDF proofs into `e2e/support/report-paper.ts` and switch `report-print.e2e.ts` to them (must still pass). Add `e2e/support/printable-copy-check.ts` and `e2e/report-save-copy.e2e.ts`. Update `docs/ui.md`. Run all gates and look at the `printable-copy-*` screenshots and `e2e-output/printable-copy.pdf`.

---

## Considerations
- **Depends on specs 025 and 026 being merged first.** Build against their code. Where names differ from the contracts quoted here (constants, prop names, helper names in `report-print.e2e.ts`), follow the code and note it in `decisions.md`.
- **Paper must stay reproducible from markup plus CSS.** If anything in the built 025/026 code toggles paper state in `beforeprint`/`afterprint` or via JS, the copy will not match; flag it to the lead rather than duplicating the toggle in the clone.
- **The text-equality and page-count checks are the fidelity proof.** If they fail, find the CSS or markup difference (for example a rule keyed on an ancestor outside the root, or on `#app`); do not weaken the check. Rules that rely on ancestors outside the print root will not apply in the copy, so the print CSS from spec 025 must key only on the root and its descendants.
- **CSS collection reads `<style>` elements in `document.head`.** In the built file that is the single inlined stylesheet; in dev it is Vite's injected styles. Do not read `document.styleSheets` rules, which can drop at-rules such as `@page` in some engines.
- **Svelte comment anchors (`<!---->`) and generated `id`/`aria-labelledby` pairs** survive the clone; they are harmless and the ids stay unique within the copy.
- **Playwright downloads:** `download.path()` has no extension, so Chromium would not render it as HTML. Use `download.saveAs(resolve('e2e-output', download.suggestedFilename()))`, then open `pathToFileURL(...)` in `browser.newContext()` with `guardNetwork(context, thatUrl)` before navigation.
- **Midnight flake:** compute the expected filename right after the download, as the CSV e2e does.
- **The inline-handler regex** scans only the body: the CSS in `<head>` could contain text that looks like `on…=` in a selector.
- **Typography:** `·` is U+00B7 in both titles. The Downloads message and hint use plain ASCII, as the original does.
- **The token test** forbids arbitrary values in components; the copy's layout rules live in `app.css`, not in Svelte classes.
- **No internal spec or story numbers** in test titles or comments. Name tests by behaviour, for example "the saved copy prints the same text as Print report".
- **Assumptions recorded for the lead:**
  - The copy reuses the app's full inlined CSS rather than a dedicated stylesheet.
  - The copy carries its own CSP with no script source.
  - Save is a secondary button; Print report stays the one primary action.
  - A download failure has no message of its own, as in the original.
  - The help line keeps the Downloads message until the next print or save attempt (as spec 025 does for print messages).
