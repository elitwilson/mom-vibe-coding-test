---
number: 018
story: STR-017
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-016]
scope_files:
  - src/lib/domain/staff-sheet.ts            # adds staffSheetHeaderLine; file created by spec 017
  - src/lib/domain/staff-sheet.test.ts
  - src/lib/screens/StaffSheet.svelte
  - src/lib/screens/StaffSheet.svelte.test.ts
  - src/lib/screens/StaffSheetScreen.svelte   # created by spec 017
  - src/lib/screens/StaffSheetScreen.svelte.test.ts
  - src/app.css
  - e2e/support/print.ts
  - e2e/print.e2e.ts
  - e2e/staff-sheet-print.e2e.ts
  - e2e/staff-sheet.e2e.ts                    # only if a shared fixture is moved; prefer the new file
  - e2e/support/app.ts                        # only if a shared helper is added
  - docs/ui.md
---

# Feature: Printable staff sheet

## Summary
The staff sheet screen built by spec 017 (`#/students/<id>/staff-sheet`) gains the original's one-page staff recording sheet. One `StaffSheet` component renders the sheet from the student, the editor's current (possibly unsaved) description and the setting/activity field. It is shown on screen as a live preview framed as a letter page — collapsed behind a "Show preview" toggle below 48rem, always shown from 48rem up — and the same DOM is what prints. A primary "Print staff sheet" button calls `window.print()`; if that throws, the screen's status line reads "Printing is unavailable in this browser." Print CSS shows only the sheet, black on white, on exactly one letter-portrait page. A reusable Playwright helper in `e2e/support/print.ts` prints the current page to PDF and reports its page count, so the worst case can be proved here and the report theme can prove its own page counts later.

---

## Requirements
- The sheet shows, in this order:
  1. Title "Safe Hands Log · Staff recording sheet".
  2. Header line: `<label>  |  Date ____________`, followed by `  |  Setting or activity <setting>` only when the setting field is non-empty after trimming (the trimmed value is shown). Text content uses the original's exact characters, including the double spaces around `|`.
  3. "What counts as one episode?" followed by the description, with interior line breaks preserved. An empty or whitespace-only editor shows `DEFAULT_EPISODE_DESCRIPTION`; otherwise the editor text trimmed.
  4. "Watch for successful skill use even when no hitting occurs. Check Hit and one skill if both happened. For notes, use the back and write the episode number beside each note."
  5. Five boxes, "Episode 1" to "Episode 5".
- Each box has "Episode N", "Time ____________" and "Staff initials ______", then three columns:
  - "What was happening?" with hint "Check one", listing every `SETTING_LABELS` value in `SETTING_CODES` order, laid out in three sub-columns.
  - "What happened just before?" with hint "Check one", listing every `JUST_BEFORE_LABELS` value in `JUST_BEFORE_CODES` order.
  - "What did the student do?" listing "Hit", then the sub-heading "Used a skill" with hint "Check one if used", listing the student's current `skills` in stored order.
- Every choice has an empty checkbox square drawn before its text (decorative, hidden from assistive technology).
- The preview updates as the teacher types in the description editor or the setting field, without saving.
- Below 48rem the preview starts collapsed on every mount behind a "Show preview" button (`aria-expanded`, `aria-controls` → the preview region); expanding changes the button text to "Hide preview". From 48rem up the toggle is not shown and the preview always is.
- "Print staff sheet" (primary button) sits after the setting field, before the preview, so on a phone it is near the top.
- "Print staff sheet" calls `window.print()` once; the printed sheet reflects the editor's and setting field's current text, saved or not. It does not save anything and does not change the status line when printing succeeds.
- If `window.print()` throws, the status line reads "Printing is unavailable in this browser."
- Printed output contains only the sheet. The shell header, any shell banner (notices, other-window update), page header and back link, form fields, Save, Print, the toggle, the status line and the storage statement are absent.
- The sheet prints even when the phone preview is collapsed.
- Printed output is black on white: no background fills, all text and lines black.
- The worst case prints on exactly one letter-portrait page: a 650-character description containing 5 line breaks, a 60-character setting, and four 40-character (`MAX_SKILL_LENGTH`) skills.
- axe-core reports no violations at 390px (preview collapsed, and expanded) and at 1280px; no horizontal page scroll; every control at least 44x44px (`checkScreen`).

---

## Scope

### In Scope
- `staffSheetHeaderLine` domain helper.
- `StaffSheet.svelte` (content + its sheet styles, screen page-frame, print sizing).
- Print button, toggle and preview region in `StaffSheetScreen.svelte`.
- Generic print-isolation rules and the `@page staff-sheet` rule in `src/app.css`.
- `e2e/support/print.ts` helper, its own e2e test, and the staff sheet print e2e.
- `docs/ui.md` entries for the sheet, the print-root convention and the PDF helper.

### Out of Scope
- Any fallback when printing fails (no standalone file, no download).
- Changes to the editor, setting field, Save or their behavior (spec 017).
- The report's printing or theme.
- Scaling the preview to fit a phone.

---

## Technical Approach

- **Upstream contract (spec 017, not built yet).** This spec edits `StaffSheetScreen.svelte` as spec 017 defines it: component-local `$state` `description: string` (editor text, possibly unsaved), `setting: string` (untrimmed, never stored), `status: string` (the one `<p role="status">`), prop `student: Student`; the action slot after the setting field inside the controls column; the preview slot as the second child of the `data-staff-sheet-layout` container; `StorageStatus` last. Also `episodeDescriptionOrDefault(text: string): string`, `MAX_EPISODE_DESCRIPTION_LENGTH = 650`, `MAX_SHEET_SETTING_LENGTH = 60` in `src/lib/domain/staff-sheet.ts`. **If the built code uses different names, follow the built code** and record the mapping in `decisions.md`.

- **Domain** — `src/lib/domain/staff-sheet.ts` (add):
  ```ts
  /** `${label}  |  Date ____________` plus `  |  Setting or activity ${setting.trim()}` when that is non-empty. */
  export function staffSheetHeaderLine(label: string, setting: string): string;
  ```
  The original's literal wording and spacing live here so they are unit-tested without a DOM.

- **`src/lib/screens/StaffSheet.svelte`** (new; screen-specific part, so it lives in `screens/`, not `components/`):
  - Props: `{ student: Student; description: string; setting: string }`. Computes `episodeDescriptionOrDefault(description)` and `staffSheetHeaderLine(student.label, setting)` with `$derived`. Imports `SETTING_CODES`, `SETTING_LABELS`, `JUST_BEFORE_CODES`, `JUST_BEFORE_LABELS` from `model.ts`.
  - Root element carries `data-print-root` (the print-isolation hook, see below) and class `staff-sheet`.
  - Markup (semantics, not exact tags beyond these): title as `<h2>` (the screen already has the `<h1>`; an `<h2>` keeps heading order valid); header line and fixed sentence as `<p>`; "What counts as one episode?" as `<strong>`; the description `<p>` with `white-space: pre-wrap; overflow-wrap: anywhere`; each box `role="group"` with `aria-labelledby` its "Episode N" element; each column's choices as a `<ul>` of `<li>`, each `<li>` = `<span aria-hidden="true" class="square"></span><span>text</span>`. Hints are separate `<span>`s after the heading text (so heading text content reads e.g. "What was happening?Check one" — tests should match the heading and hint spans separately).
  - Styles in the component's scoped `<style>` (so they apply identically on screen and in print — the preview is the print): original's density as the starting point — body `9pt/1.2` in the product font (`var(--font-sans)`), title bold `19pt`, hints `7.25pt` normal weight, choices `8.4pt`, box border `0.6pt solid black`, inner rules `0.5pt solid black`, square `6pt` with `0.65pt solid black` border, `break-inside: avoid` on boxes, column `min-width: 0; overflow-wrap: anywhere`, setting choices `grid-template-columns: repeat(3, minmax(0, 1fr))`. Every colour is `black` (text, borders) or none/`white`; no theme colour tokens inside the sheet.
  - **Column widths:** start at `30% 34% 36%` (setting / just before / outcome), not the original's 34/37/29: with four 40-character skills, 29% wraps every skill onto two lines and the outcome column becomes the tallest in every box, which (by estimate) pushes the worst case past one page. Tune as needed — see Considerations.
  - Screen-only page frame, inside `@media screen` in the same `<style>`: `box-sizing: border-box; width: 8.5in; padding: 0.42in; background: white; color: black; border: 1px solid var(--color-border)`. The fixed letter width keeps the preview's line breaks identical to print. In print the frame does not apply and the root is `page: staff-sheet` (inside `@media print`).

- **`src/app.css`** (unlayered, after `@layer base`, so it beats Tailwind's layered utilities without specificity games):
  ```css
  @page staff-sheet { size: letter portrait; margin: 0.42in; }
  @media print {
    /* Whatever carries [data-print-root] is the only thing printed. */
    html:has([data-print-root]), body:has([data-print-root]) { background: white; color: black; }
    body:has([data-print-root]) *:not([data-print-root], [data-print-root] *, :has([data-print-root])) { display: none !important; }
    body:has([data-print-root]), body :has([data-print-root]) {
      display: block !important; margin: 0 !important; padding: 0 !important; border: 0 !important;
      width: auto !important; max-width: none !important; min-width: 0 !important;
      overflow: visible !important; background: none !important; box-shadow: none !important;
    }
  }
  ```
  This is generic: any screen that marks one element `data-print-root` prints only that element; screens without one print normally. The ancestor rule's `display: block !important` is what makes a collapsed phone preview (`max-md:hidden` on the region) still print. Exact selector form is the coder's; the behavior is pinned by e2e.

- **`StaffSheetScreen.svelte`** (edit):
  - New local state `let previewOpen = $state(false)`; `const previewId = $props.id()` (pattern in `StudentScreen.svelte`).
  - `print()`: `try { window.print(); } catch { status = 'Printing is unavailable in this browser.'; }`.
  - Action slot (after the setting field, before the status line), a `flex flex-wrap gap-2` row:
    `<Button variant="primary" onclick={print}>Print staff sheet</Button>` and `<Button class="md:hidden" aria-expanded={previewOpen} aria-controls={previewId} onclick={() => (previewOpen = !previewOpen)}>{previewOpen ? 'Hide preview' : 'Show preview'}</Button>` (if `Button`'s `class` does not reach the element — `rest` is spread after `class` — wrap the toggle in `<div class="md:hidden">`).
  - Preview slot (second child of `data-staff-sheet-layout`): `<div id={previewId} role="region" aria-label="Staff sheet preview" tabindex="0" class="overflow-x-auto {previewOpen ? '' : 'max-md:hidden'}"><StaffSheet {student} {description} {setting} /></div>`. `tabindex="0"` satisfies axe's `scrollable-region-focusable` when the 8.5in page overflows a phone. Hide with a class, never `{#if}`: the sheet must be in the DOM to print while collapsed.
  - The layout container stays a single column at all widths: the preview sits below the controls column. A letter-width page (816px) beside any usable form column does not fit the shell's `max-w-5xl` content width.

- **`e2e/support/print.ts`** (new, independent of any screen):
  ```ts
  export interface PrintedPdf { pageCount: number; pageSizesPt: { width: number; height: number }[] }
  /** Prints the current page to PDF (Chromium print media, CSS page size honoured) and reads its pages. */
  export async function printToPdf(page: Page): Promise<PrintedPdf>;
  ```
  Implementation: `page.pdf({ format: 'Letter', preferCSSPageSize: true })`, decode as `latin1`, count `/\/Type\s*\/Page(?![a-zA-Z])/g`, read each page's `/MediaBox [0 0 w h]`. Verified locally against this repo's Chromium: Skia writes page dictionaries uncompressed, a 1in-tall page yields 1 page and a 30in-tall one 3, MediaBox `[0 0 612 792]` (letter portrait). No new dependency.

- **Data model:** none.

- **Exposed contract (for the report theme and later screens):**
  - `printToPdf(page: Page): Promise<PrintedPdf>` and `PrintedPdf` from `e2e/support/print.ts`.
  - The `data-print-root` attribute convention in `src/app.css`: mark one element and only it prints.
  - `staffSheetHeaderLine(label: string, setting: string): string` from `src/lib/domain/staff-sheet.ts`.

- **Key design decisions:**
  - **One component, styled in absolute units on screen too,** so the preview is a faithful page: same font sizes, same line breaks, fixed letter width.
  - **Hide-everything-but-the-root via CSS `:has()`,** not the original's body class toggled around `window.print()`: the sheet is always in the DOM, and the browser's own Print menu (Ctrl/Cmd+P) then also prints just the sheet.
  - **Named `@page staff-sheet`** (as the original) so its margins do not become the default for the report's print.
  - **Phone preview pans, not reflows or scales:** reflowing the three columns into 358px makes the setting sub-columns unreadable and stops matching the print; scaling was ruled out by the story.
  - **Status line unchanged on a successful print,** as in the original.

---

## Success Criteria
- [ ] `staffSheetHeaderLine('Student A', '')` and `staffSheetHeaderLine('Student A', '   ')` return `'Student A  |  Date ____________'`; `staffSheetHeaderLine('Student A', '  Recess ')` returns `'Student A  |  Date ____________  |  Setting or activity Recess'`.
- [ ] `StaffSheet` renders, in document order: an `h2` "Safe Hands Log · Staff recording sheet"; the header-line paragraph whose text content equals `staffSheetHeaderLine(label, setting)`; "What counts as one episode?"; the description paragraph; the fixed sentence (exact text in Requirements); then exactly five groups named "Episode 1" … "Episode 5".
- [ ] Each group contains "Time ____________" and "Staff initials ______", the headings "What was happening?", "What happened just before?", "What did the student do?", "Used a skill", hints "Check one" (twice) and "Check one if used"; the setting list items read exactly `SETTING_CODES.map(c => SETTING_LABELS[c])`, the just-before list `JUST_BEFORE_CODES.map(c => JUST_BEFORE_LABELS[c])`, the outcome lists `['Hit']` then the student's `skills` in order.
- [ ] Every list item contains one `aria-hidden="true"` square element with no text.
- [ ] Description `"Line one\nLine two"` renders a paragraph whose text content is exactly `"Line one\nLine two"`; description `"  \n "` renders `DEFAULT_EPISODE_DESCRIPTION`; in e2e the description paragraph has computed `white-space: pre-wrap`.
- [ ] On `StaffSheetScreen`, typing in the editor and in the setting field updates the sheet's description and header line immediately, and the log is not written (stored student's `episodeDescription` unchanged).
- [ ] Clicking "Print staff sheet" calls `window.print` exactly once and leaves the status line empty; with `window.print` stubbed to throw, the status line reads "Printing is unavailable in this browser."
- [ ] The "Show preview" button has `aria-expanded="false"` and `aria-controls` equal to the preview region's id on mount; clicking it sets `aria-expanded="true"` and its text to "Hide preview"; the sheet is in the DOM in both states.
- [ ] e2e at 390x844, preview collapsed: the preview region is hidden, "Show preview" is visible, and "Print staff sheet" is entirely within the initial viewport; after clicking "Show preview" the region is visible. At 1280: the toggle is hidden and the preview region visible.
- [ ] e2e, `page.emulateMedia({ media: 'print' })`, at 390 with the preview collapsed and at 1280: the sheet (`[data-print-root]`) is visible; the shell header, the `h1`, the back link, both text fields, Save, Print, the toggle, the screen status line and the storage statement are all hidden.
- [ ] e2e under print media: for every element inside `[data-print-root]`, computed `color` is `rgb(0, 0, 0)` and `background-color` is `rgba(0, 0, 0, 0)` or `rgb(255, 255, 255)`; every non-zero border side has colour `rgb(0, 0, 0)`; `body` background is `rgba(0, 0, 0, 0)` or `rgb(255, 255, 255)`.
- [ ] e2e worst case — a student with four distinct 40-character skills, editor filled (unsaved) with a 650-character description containing 5 `\n`, setting filled with 60 characters: `printToPdf(page)` returns `pageCount === 1` and `pageSizesPt[0]` equal to `{ width: 612, height: 792 }`, at both 1280 and 390 (collapsed preview).
- [ ] `e2e/print.e2e.ts` (helper's own test, no app): `page.setContent` with a 1in-tall body → `pageCount` 1; a 30in-tall body → `pageCount` greater than 1; sizes are letter portrait.
- [ ] `checkScreen` passes with screenshots named `staff-sheet-preview-closed` (390), `staff-sheet-preview-open` (390) and `staff-sheet-preview` (1280); `expectNoNetwork` passes.

---

## Tasks
- [ ] **Header-line helper.** Add `staffSheetHeaderLine` to `src/lib/domain/staff-sheet.ts` with tests in `staff-sheet.test.ts` (extend the existing describe file from spec 017). Fully tested before the component task.
- [ ] **`StaffSheet` component.** `src/lib/screens/StaffSheet.svelte` + `StaffSheet.svelte.test.ts` covering the content/order, choices, squares, description default and line-break criteria. Includes its scoped styles (sheet, screen frame, `page: staff-sheet` under print).
- [ ] **Screen wiring and print CSS.** In `StaffSheetScreen.svelte`: Print button and handler, toggle, preview region rendering `StaffSheet` with `description`/`setting`/`student`. In `src/app.css`: `@page staff-sheet` and the `data-print-root` isolation rules. Extend `StaffSheetScreen.svelte.test.ts` (live preview without saving, print called, print failure message, toggle ARIA) — extend existing describe blocks rather than adding parallel ones.
- [ ] **PDF helper.** `e2e/support/print.ts` and `e2e/print.e2e.ts`.
- [ ] **Print e2e, tuning and docs.** `e2e/staff-sheet-print.e2e.ts` covering the phone/computer preview, print-media visibility, black-on-white, worst-case one page, and `checkScreen` criteria. Tune sizes/widths until the worst case is one page (see Considerations). Update `docs/ui.md`: the staff sheet screen's preview/print parts, the `data-print-root` convention (one element per screen; ancestors are reset; width media queries in print see the paper, not the window), and `printToPdf` under a testing note.

---

## Considerations
- **Fitting the worst case is the coder's tuning job, within limits.** If one page is not reached, adjust in this order: column widths, padding/gaps, then font sizes — keep choices and body text at 8pt or larger and the title at 14pt or larger. Never clip (`overflow: hidden`, `max-height`) or `transform: scale` the sheet to force one page; content must all print. Record the final values in `decisions.md`.
- **Width media queries in print see the paper, not the window.** Letter minus 0.42in margins is about 735 CSS px, below 48rem, so `max-md:` utilities apply and `md:` utilities do not while printing. That is why the collapsed region's `max-md:hidden` must be overridden by the ancestor rule, and why nothing in the sheet may rely on `md:`.
- **Unlayered CSS beats Tailwind utilities** (they are in `@layer utilities`); still use `!important` on the print display/reset rules so a utility with `!` cannot win.
- `page.pdf()` only works in headless Chromium (the project's only configured browser). `emulateMedia({ media: 'print' })` keeps the viewport width, so at 390 it exercises the collapsed-preview override; `page.pdf()` lays out at paper width.
- jsdom does not implement `window.print` (it logs "not implemented" rather than throwing); component tests must `vi.spyOn(window, 'print').mockImplementation(...)` and restore it.
- jsdom has no layout or media queries: visibility, colour and page-count criteria belong in e2e, not component tests.
- The worst-case e2e must fill the editor and setting through the UI (`fill`) without saving, which also proves Print uses unsaved text. Seed the four 40-character skills through `openApp({ students })`; fixture skills must be distinct.
- The sheet is wider than a phone; the preview region scrolls horizontally inside itself. `checkScreen`'s no-horizontal-page-scroll check must still pass — keep `overflow-x-auto` on the region and nothing wider on its ancestors.
- `checkScreen` takes a screenshot name; with three states use distinct names so screenshots do not overwrite each other.
- Spec 017's `e2e/staff-sheet.e2e.ts` already runs `checkScreen(page, 'staff-sheet', width)`; after this spec the 1280 run includes the expanded preview. That stays valid; do not duplicate it — the new file's checks use the preview-specific names above.
- Test names describe behavior; no spec/story numbers in code, comments or test titles.
