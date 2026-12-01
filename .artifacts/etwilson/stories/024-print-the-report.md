---
id: STR-024
title: Print the report
epic: EPIC-007
status: specced
priority: high
created: 2026-12-01
---

## Goal

A teacher can print the family-facing report for one student on letter paper, with an optional appendix of individual entries. Teacher-only content never reaches paper.

---

## Scope

### In
- **Print report button** on the report screen and the sample report, with the original's two print-help messages.
- **Print CSS for the report:**
  - a named `@page report`: letter, 0.52in margins;
  - `data-print-root` on the report;
  - a print-only title, "Safe Hands Log · Student report";
  - on-screen controls, everything marked `[data-teacher-only]`, and the "Setting and what happened just before" table excluded from print.
- **"Include individual entries in print" option:**
  - When checked, the individual-entries table prints as an appendix.
  - The appendix starts on a new page under the heading "Episode details · <name>".
  - The table prints open even when it is collapsed on screen.
- **Proof:**
  - Component tests of the controls.
  - Playwright e2e of printing.
  - Letter-page PDF proofs through `printToPdf`, including a greyscale check.
  - Screenshots and axe-core checks of the controls at 390px and 1280px.

### Out
- Teacher comments. That is STR-025.
- Save printable copy. That is STR-026.
- Any change to the report's on-screen content, order or wording.
- A page cap.

---

## Acceptance Criteria

- [ ] The report screen and the sample report both show a "Print report" button and an "Include individual entries in print" checkbox, which starts unchecked each time the screen opens.
- [ ] Clicking Print report shows "If the print window doesn't open, click Save printable copy." and opens the browser's print dialog. If printing throws, the line reads "Printing is unavailable here. Click Save printable copy."
- [ ] Print report is disabled when the chosen date range has no entries. A student with no episodes shows no paper controls.
- [ ] The printed report contains, in order:
  1. "Safe Hands Log · Student report"
  2. the summary
  3. the skills section, when it applies
  4. the chart note
  5. the four charts
- [ ] The printed report contains none of these:
  - the teacher-only finding;
  - "What to try next week";
  - the teacher-only label;
  - the "Setting and what happened just before" table;
  - any on-screen control.
- [ ] With the appendix option unchecked, no individual entries print. With it checked, they print on a new page under "Episode details · <full name or label>". Every row in the range is present, even if the table is collapsed on screen. The on-screen open/closed state is unchanged after printing.
- [ ] The PDF of the sample report, with and without the appendix, shows:
  - letter pages at 0.52in margins;
  - no table row split across pages, and table headers repeated on each page;
  - no chart block (title, bars, caption, purpose) split across pages;
  - no section heading alone at the bottom of a page;
  - no content clipped, scaled or hidden to fit.
- [ ] The printed report is black on white. Chart bars stay distinguishable and every count is readable in a greyscale render of the PDF.
- [ ] The print styles do not change how the staff sheet prints. Its existing print proofs still pass.

---

## Context & Decisions

- **Paper content follows the original exactly.** See the print CSS (lines 51–89 of `reference/No-Hitting-Report.html`) and the `beforeprint`/`afterprint` handlers (lines 509–524).
  - The original hides `.next`, `.teacher-finding` and `.context-detail` in print.
  - It shows `.report-detail` only with `print-incidents`.
  - It opens closed entries for printing and closes them again afterwards.
  - The rebuild excludes teacher-only content through the existing `[data-teacher-only]` marker (`docs/ui.md`, Report sections), not new classes.
- **Appendix heading.** The original's "Incident details · <student>" becomes "Episode details · <name>". The name follows the summary heading's rule: the full name if given, otherwise the student's label.
- **Option label.** It is "Include individual entries in print", not the original's "Include incident details in print". This matches the Teacher Guide's wording and the table's own title.
- **Print-help wording** is the original's report wording (lines 530–534), not the staff sheet's "Printing is unavailable in this browser."
- **The printed look is black on white.** Chart bars may keep the app's accent colour, forced with `print-color-adjust: exact`, but must read without colour: solid fills or outlines, with count labels. No other theme tokens are used in print.
- **No page cap** (lead decision). The report's length varies with skills and range. The proofs check page breaks, not the number of pages.
- **The option is never stored.** It resets each time the screen opens, like the names.

---

## Dependencies

- **Depends on:** STR-022 (the report screen) and STR-023 (the sample report, which gets the same controls).
- **Blocks:** STR-025 (comments print within this print path) and STR-026 (the copy reuses the paper content rules).

---

## Notes

- **Patterns to follow:**
  - `src/app.css`: `@page staff-sheet` and the `data-print-root` rules. The new `@page report` must not disturb them.
  - `src/lib/screens/StaffSheetScreen.svelte`: the print button and the try/catch around `window.print()`.
  - `e2e/support/print.ts`: `printToPdf`.
- **Print media widths.** `docs/ui.md` notes that width media queries see the paper (about 735px) in print, so printed layout must not depend on `md:` utilities.
- The report sections' fixed wording lives in `src/lib/screens/report/report-text.ts`. Add the print-only title, the appendix heading and the help messages there.
- Update `docs/ui.md`, Printing, with the report's named page and its exclusion rules.
