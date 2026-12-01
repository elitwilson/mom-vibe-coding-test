---
id: STR-025
title: Teacher comments
epic: EPIC-007
status: specced
priority: medium
created: 2026-12-01
---

## Goal

A teacher can add a short note for the family to the printed report, or leave space to write one by hand. The note is never kept on the device.

---

## Scope

### In
- **"Include teacher comments" option** on the report screen and the sample report. When checked, it reveals a comments field.
- **A "Teacher comments" section in the report:**
  - It is previewed in place on screen while the option is checked.
  - It is printed after the four charts.
- **Proof:**
  - Component tests of the option, the field and the preview.
  - A Playwright e2e that the comments print, with and without text.
  - A PDF check through `printToPdf`.
  - Screenshots and axe-core checks at 390px and 1280px.

### Out
- Storing the comment anywhere.
- Formatting beyond line breaks.
- Save printable copy. That is STR-026, which includes the comments when chosen.

---

## Acceptance Criteria

- [ ] An "Include teacher comments" checkbox starts unchecked each time the screen opens, on both the real and the sample report.
- [ ] Checking it reveals a field labelled "Teacher comments", with the placeholder "Type comments to share with the family", and moves focus to the field. Unchecking it hides the field.
- [ ] While the option is checked, the on-screen report shows a "Teacher comments" section after the four charts:
  - three blank write-on lines when the field is blank after trimming;
  - otherwise the trimmed text, with its line breaks kept and long words wrapping.
- [ ] While the option is unchecked, no comments section appears on screen or in print.
- [ ] The printed report includes the section, in the same place and with the same contents as the preview.
- [ ] The comment text resets to empty each time the screen opens. It is never written to storage, the URL hash or any log. After the teacher types a comment and leaves the screen, stored data is unchanged.
- [ ] The comments section does not break the STR-024 page proofs: its heading is not alone at the bottom of a page, and nothing is clipped.
- [ ] The write-on lines are decorative to screen readers (`aria-hidden`), as in the original.

---

## Context & Decisions

- **Behaviour follows the original's `applyComments`** (lines 501–508 of `reference/No-Hitting-Report.html`), the comments section built in `render` (lines 437–442), and the field (lines 110–113).
- **The on-screen preview is the rebuild's.** The original hides the section on screen and shows only the textarea. The lead chose to preview it in place, as the staff sheet previews what prints.
- **Placement:** after the four charts and before the appendix, as in the original.
- **Not stored** (epic decision). The comment may name the student, and the original never keeps it.
- **The Teacher Guide describes using comments** to mention a second skill or summarize paper notes. No wording here changes for that.

---

## Dependencies

- **Depends on:** STR-024 (the report's print path and page proofs).
- **Blocks:** STR-026 (the printable copy includes the comments).

---

## Notes

- Add the section as a presentational component in `src/lib/screens/report/`, following the props-only convention in `docs/ui.md` (Report sections). Add it to that table.
- Put the fixed strings ("Teacher comments", the placeholder) in `report-text.ts`.
