---
id: STR-022
title: Report screen, route and entry points
epic: EPIC-006
status: specced
priority: high
created: 2026-12-01
---

## Goal

A teacher opens a student's report from the Students list or the Student page, optionally types the student's name, chooses dates, and sees the full report on screen in the original's order. This is the screen families and teams see at a meeting.

---

## Scope

### In
- **Route** `#/students/<id>/report`. It redirects for an unknown student id, as the other student routes do.
- **Report screen.** It takes a `Student` and an optional status line, so that STR-023 renders the sample through the same screen. It has:
  - a page header;
  - "First name (optional)" and "Last name (optional)";
  - "From" and "Through" date fields, and "Show all dates";
  - the sections composed in the original's order.
- **Live data.** The report reads from the current student-log snapshot, so changes from another window re-render it.
- **No-episodes state.**
- **Entry points:**
  - "Report" in each Students row's `directActions`, beside "Record an episode";
  - "Report" in the Student page's links area.
- **Proof:** component tests, Playwright e2e, and axe-core checks with screenshots at 390px and 1280px.

### Out
- The sample report and its link (STR-023).
- Printing, comments, the appendix option and the saved copy ("The report on paper").
- The storage statement. No data is entered on this screen.
- Opening a CSV here. A log from another device is restored first.

---

## Acceptance Criteria

- [ ] "Report" appears on every Students row beside "Record an episode", and in the Student page's links area. Each opens `#/students/<id>/report`, and the browser's Back returns to where the teacher came from.
- [ ] Opening `#/students/<unknown>/report` redirects as the other student routes do.
- [ ] The screen shows, in order:
  1. Summary (with the teacher-only finding)
  2. Skills section
  3. "What to try next week" (teacher-only)
  4. Chart note
  5. Day of the week
  6. Time of day
  7. Setting or activity
  8. What happened just before
  9. "Setting and what happened just before"
  10. "Individual entries"
- [ ] The date range opens as the student's first through last episode date. Changing From or Through re-renders the report. "Show all dates" restores the default range.
- [ ] With no episodes in the range, the report area shows "No entries in this date range". When From is after Through, it shows "Choose an end date on or after the start date". The controls stay available in both cases.
- [ ] With a first name entered, the summary heading uses "<first> <last>" (or just the first name), and the skills heading and effort sentences use the first name. With only a last name, the heading uses the last name and the sentences use the label. With neither, both use the student's label.
- [ ] The name fields and date range start fresh every time the screen opens. Names never appear in storage, the URL hash, a filename or the console.
- [ ] A student with no episodes shows "No episodes have been recorded for <label> yet." with a "Record an episode" action to that student's Record screen, and no report controls.
- [ ] An episode added, edited or deleted in another window shows in the open report without a reload.
- [ ] axe-core reports no violations at 390px and 1280px with the report rendered, both with the tables closed and with them open. Screenshots at both widths are saved for the lead.
- [ ] There is no horizontal page scroll at 390px.

---

## Context & Decisions

- **One rendering path.** The screen takes a `Student` (plus an optional status line), and the sample (STR-023) passes a pretend student. This is the lead's decision; it makes drift between the sample and a real report impossible.
- **Composition only.** The sections (STR-021) render their content and the domain (STR-018, STR-019) computes it. This screen wires the snapshot, range and names into them in order.
- **Full-name rule follows the original:**
  - the summary uses `[first, last].filter(Boolean).join(" ")`, or the label when both are empty;
  - the sentences use the first name, or the label when it is empty.
- **Names are kept only in component state** and are never stored. The original also reset them on every load.
- **The no-episodes wording and its action are the epic's decision.** The original refused such a file with "This log has no saved entries."
- **Entry-point wording is "Report"** in both places (epic decision).
- **Dates are localized** in the date-range line and the entries table, via STR-018's helpers. The From and Through fields are native date inputs.
- **The page header** follows the existing student screens: the student's label, with the conventional back affordance used elsewhere. Follow `StudentPageFrame` / `PageHeader` conventions as fits a report.

---

## Dependencies

- **Depends on:** STR-021 (the sections), and through it STR-018, STR-019 and STR-020.
- **Blocks:** STR-023 (the sample renders through this screen).

---

## Notes

- **A new route needs:** a `Route` variant, `parseHash` and `hrefFor` cases in `src/lib/navigation/routes.ts`, and a branch in `App.svelte`'s screen switch with the unknown-id redirect (see `docs/ui.md`).
- Students row direct actions use the `directActions` snippet passed to `StudentRowActions`. Row link names contain the label, so e2e locators may need `exact: true`. The Student page links go in `StudentScreen.svelte`'s `links` snippet.
- Original controls: lines 90–115 and 392–452 of `reference/No-Hitting-Report.html`.
- **Shared files:**
  - `routes.ts`
  - `App.svelte`
  - `StudentsScreen.svelte` (the row action)
  - `StudentScreen.svelte` (the link)
  - `docs/ui.md`

  STR-023 edits `routes.ts`, `App.svelte`, `StudentsScreen.svelte` (the empty state) and `docs/ui.md` after this story.
- EPIC-005's staff-sheet stories also touched `routes.ts`, `App.svelte`, the row menu and the Student links. Build on whatever they landed.
