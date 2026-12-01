---
id: STR-017
title: Printable staff sheet
epic: EPIC-005
status: specced
priority: high
created: 2026-11-30
---

## Goal

Render the original's one-page staff recording sheet for the student on the staff sheet screen. It works as a live preview and as the printed page, so a teacher can hand covering staff a sheet with the same choices as the app and the team's own description of an episode.

---

## Scope

### In
- **A staff sheet component.** It takes the student, the current description text and the current setting/activity text, and renders the original's sheet content.
- **The component used twice on the STR-016 screen:**
  - as a live preview, behind a "Show preview" toggle below 48rem and always shown from 48rem up;
  - as the printed page.
- **A "Print staff sheet" action** that calls `window.print()`, with the original's failure message.
- **Print CSS:**
  - letter portrait;
  - only the sheet prints;
  - black-on-white;
  - exactly one page.
- **A reusable print-to-PDF helper in `e2e/support/`.** It prints the current page to PDF and returns its page count, for any screen. The report theme will reuse it.
- **Proof:**
  - a worst-case one-page check;
  - a check that screen-only UI is absent from the print;
  - component tests of the sheet's content;
  - axe-core checks and screenshots of the screen with the preview (phone toggle open and closed, computer).

### Out
- A standalone-file fallback when printing fails.
- Anything in the description editor or setting field beyond reading their current values. Those are STR-016.
- The report's printing.

---

## Acceptance Criteria

- [ ] The sheet shows, in order:
  - The title "Safe Hands Log · Staff recording sheet".
  - The header line `<label>  |  Date ____________`, followed by `  |  Setting or activity <value>` only when the setting/activity field is non-empty after trimming.
  - "What counts as one episode?" followed by the description, with line breaks preserved.
  - The sentence "Watch for successful skill use even when no hitting occurs. Check Hit and one skill if both happened. For notes, use the back and write the episode number beside each note."
  - Five boxes, "Episode 1" to "Episode 5".
- [ ] Each box has "Time ____________" and "Staff initials ______", then three columns:
  - "What was happening?" with the hint "Check one" and every setting in `SETTING_CODES` order, using `SETTING_LABELS`.
  - "What happened just before?" with the hint "Check one" and every choice in `JUST_BEFORE_CODES` order, using `JUST_BEFORE_LABELS`.
  - "What did the student do?" with Hit, then "Used a skill" with the hint "Check one if used" and the student's current skills.
- [ ] Every choice has an empty checkbox square.
- [ ] The preview updates as the teacher types in the editor or setting field, without saving.
- [ ] An empty editor previews and prints `DEFAULT_EPISODE_DESCRIPTION`.
- [ ] Below 48rem the preview is collapsed behind a "Show preview" toggle, and Print stays near the top of the screen. From 48rem up the preview is always shown.
- [ ] "Print staff sheet" opens the browser's print dialog with the current, possibly unsaved, text.
- [ ] If printing throws, the status line reads "Printing is unavailable in this browser."
- [ ] Printed output contains only the sheet. The shell header, page header, form controls, buttons, toggle, status line and storage statement are absent.
- [ ] Printed output is black-on-white with no colour fills.
- [ ] The worst case prints on exactly one letter-portrait page: a 650-character description with line breaks, a 60-character setting, and four maximum-length skills. This is proved by the page count from the print-to-PDF helper.
- [ ] The print-to-PDF helper lives in `e2e/support/`, is not specific to the staff sheet, and returns the page count of the printed current page.
- [ ] Axe-core reports no violations at phone width (toggle closed and open) and at computer width.

---

## Context & Decisions

- **One component for preview and print.** There is no separate print-only rendering, so what the teacher sees is what prints. The preview is the printed DOM shown on screen, framed as a page.
- **Phone preview is a toggle, not scaling.** A letter page scaled to 390px is unreadable, and a long preview would push Print far below the fold. From 48rem up the preview sits beside or below the form, which the architect chooses following the design brief.
- **The preview is live.** Print uses the editor's current text, saved or not, so the preview must show exactly that. An empty editor means the default.
- **Content and wording are the original's** (`buildStaffSheet` in `reference/No-Hitting-Log.html`), with "incident" changed to "episode".
  - The setting column lays its choices out in three sub-columns, as the original does.
  - The original's column widths are 34% / 37% / 29%. The architect may adjust them as long as the one-page rule holds.
- **The restyle is allowed but restrained:**
  - black-on-white;
  - print-safe;
  - may use the product's type and spacing;
  - no colour fills or screen-only decoration.
  - The original's print sizes (9pt body, about 0.42in margins) show the density needed to fit one page.
- **Print failure** shows only the status message. The original has no fallback for the sheet.
- **The PDF helper is shared infrastructure.** Generate a PDF from the page in Playwright and count its pages. Keep it independent of the staff sheet so the report theme can prove its own page counts with it.
- **The theme tokens' colours must not leak into print.** Print rules override them for the sheet.

---

## Dependencies

- **Depends on:** STR-016 (the screen, the editor and setting values, and the status line this story uses).
- **Blocks:** none.

---

## Notes

- **The original's print approach:** `@media print` with `@page staff-sheet { size: letter portrait; margin: .42in; }` and a body class added before `window.print()` and removed on `afterprint`, in `reference/No-Hitting-Log.html` lines 57–79 and 478–525.
  - Here the sheet is always in the DOM as the preview, so hiding everything else under `@media print` is likely simpler than a body class.
  - Watch the phone case: the preview may be collapsed when Print is chosen, and it must still print.
- **Playwright's `page.pdf()` uses print media** in Chromium. Set the letter format and honour CSS page size.
- **Existing e2e support** is in `e2e/support/` (`app.ts`, `built-file.ts`, `network-guard.ts`).
- **Add the sheet and the PDF helper to `docs/ui.md`.**
