---
id: STR-039
title: Restore four behaviors the audit found missing
epic: EPIC-009
status: specced
priority: medium
created: 2026-12-01
---

## Goal

The behavior inventory (`docs/original-inventory.md`) found things the original did that the rebuild does not, or does differently without a good reason. This story restores four of them, choosing the behavior closest to the original, so the inventory can move those rows to "present".

---

## Scope

### In
- **Edit opens with the time editor open.** Editing a saved episode opens the Record screen with the date-and-time field already showing (as if Change time had been pressed). This applies at every width. A new episode still opens with the editor closed.
- **A note says what the download contains**, wherever a teacher can press Download log for Excel. The wording is: "The download includes recorded episodes, the teaching skills you've saved for this student, and the episode description from their staff recording sheet."
  - Student page: a fixed line by the Download log for Excel (.csv) button.
  - Delete-student dialog: a fixed line by its Download log for Excel button, shown only when that button shows (the student has episodes).
  - Students list row More menu: the note is added to the status message after a download, following the "Saved as …" text. A menu item cannot carry a help line.
- **The report's print/save help line clears when the report is redrawn.** It clears when First name or Last name changes, when From or Through changes, or when Show all dates is pressed. This matches the original's `render()` triggers.
- **Episode dates show the weekday again**, in the original's order: short weekday, short month, day, then hour:minute. The year is kept, because the current formatter shows it. Example: "Mon, Nov 28, 2026, 10:15 AM". It is made in the shared formatter, so every episode date outside the report shows it: the Student page episode table, the Record screen's time line, the Students list last-episode line, the delete-episode dialog, and the save message.
- The inventory's rows for these four behaviors are updated to "present", each with its source location. The weekday rows are currently marked "changed-for-a-recorded-reason". The Missing section is updated to match.

### Out
- Seconds in times, in the time field and the CSV Time column. These stay dropped (lead decision, inventory findings).
- Report dates and times. The report's localized format is a separate recorded decision and does not change.
- Toggling the print checkboxes ("Include teacher comments", episode list) does not clear the help line. The original does not redraw the report on those.
- Moving focus to the time field when editing opens (see Context & Decisions).
- Any other wording change, and tests for inventory rows already marked "present".

---

## Acceptance Criteria

- [ ] Pressing Edit on a saved episode opens the Record screen with the date-and-time field visible and holding the episode's time, at phone and wide widths. The toggle reads Done, and Done closes it.
- [ ] Starting a new episode opens with the date-and-time field closed, as now.
- [ ] When the edit screen opens, focus follows the app's normal navigation rule (the page heading), not the time field.
- [ ] The Student page shows the download note by its Download log for Excel button.
- [ ] The delete-student dialog shows the download note when its download button is shown, and not when it isn't.
- [ ] After downloading from a Students list row's More menu, the status message contains the "Saved as …" text followed by the download note.
- [ ] After Print or Save printable copy shows a help line, changing First name, Last name, From or Through, or pressing Show all dates, clears it.
- [ ] Toggling either print checkbox leaves the help line showing.
- [ ] Episode dates on the Student page table, including each row's Edit button accessible name, and on the Record screen's time line, the Students list last-episode line, the delete-episode dialog summary, and the save message read with the short weekday first, e.g. "Mon, Nov 28, 2026, 10:15 AM" in en-US.
- [ ] No report date or time changes.
- [ ] Each of the four behaviors is checked by a component or e2e test.
- [ ] `docs/original-inventory.md` marks all four behaviors "present" with source locations, and its Missing section lists only the seconds items. Those two stay as changed-for-a-recorded-reason with the lead-decisions pointer, or are listed as such.

---

## Context & Decisions

- **Focus is the one deliberate difference from the original's edit.** The original's `editRecord` called `timeInput.focus()`. The rebuild keeps its navigation focus convention: focus goes to the page heading on a route change. The editor opens, but the screen does not steal focus. Record this in the inventory row's reason.
- **Watch the existing focus effect.** `RecordTimeLine.svelte` has an `$effect` that focuses the input whenever `editing` becomes true. If edit mode simply starts with `timeEditing = true` in `RecordScreen.svelte`, that effect will focus the field on mount and break the decision above. Focusing should happen only when the teacher presses Change time.
- **On a phone, edit already opens on the step that holds the time line.** In `RecordScreen.svelte`, `step` starts at 2 when an episode is given, and the time line renders on step 2. No step change is needed. `resetForm` sets `timeEditing = false`, which is correct for the new-episode path after a save or clear.
- **Download note wording** was accepted by the lead. It differs from the original ("The download includes recorded episodes and any teaching skills you've saved for this student.") only because the rebuilt CSV also carries the student's episode description (`CSV_COLUMNS` in `src/lib/domain/csv.ts`).
- **More-menu placement:** adding the note to the post-download status was the lead's choice over a fixed line on the Students list.
- **Help-line triggers match the original exactly.** In `reference/No-Hitting-Report.html`, `render()` hides `#print-help`. It runs on name `input`, From/Through `change`, and Show all dates. The print checkboxes don't call it.
- **Weekday:** the inventory marked these rows "changed" on a stretched reading of the report's localized-date decision. The lead ruled that the behavior closest to the original wins outside the report. The original's format was `{weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit"}`. The rebuild keeps the year and stays locale-driven and time-zone-safe. Keep the UTC construction in `formatLocalDateTime`.
- **Decided (lead): the weekday goes in the shared formatter, giving one date format app-wide outside the report.** `formatLocalDateTime` (`src/lib/domain/student-summary.ts`) also feeds the Students list last-episode line, the delete-episode dialog's summary, and the Record screen's save message, through `episodeSummary` and `episodeResultMessage`. The original used one date format for every episode date. The report does not use this formatter.

---

## Dependencies

- **Depends on:** STR-033 (its inventory is the source of these findings and the document this story updates)
- **Blocks:** STR-038 (final verification re-checks the inventory after every fix has landed)

---

## Notes

- Places to look:
  - `src/lib/screens/RecordScreen.svelte` (`timeEditing`, `step`);
  - `src/lib/screens/RecordTimeLine.svelte` (the focus `$effect`);
  - `src/lib/screens/StudentScreen.svelte`, `StudentsScreen.svelte` and `DeleteStudentDialog.svelte` (download controls and their status lines);
  - `src/lib/screens/report/ReportPaperControls.svelte` (the `help` state lives here; it needs a way to clear when the parent's names or range change);
  - `src/lib/screens/ReportScreen.svelte` (First/Last name fields, From/Through, Show all dates);
  - `src/lib/domain/student-summary.ts` (`formatLocalDateTime`).
- Existing tests assert the current date strings (no weekday) in several places, in unit, component and e2e tests. Update them to the new format rather than adding parallel tests.
- The guides (EPIC-008) are captured from the built app and check labels. If a guide quotes a date or the edit screen's look, re-check it in the release build. STR-038 covers that.
