---
id: STR-037
title: Test tidy-up from the qa-reviews
epic: EPIC-009
status: specced
priority: low
created: 2026-12-01
---

## Goal

Clear the duplicate, tautological and too-weak tests that earlier qa-reviews parked on this theme, so the suite proves what it claims and each behavior is proved in one place.

---

## Scope

### In
- `e2e/network-guard.e2e.ts`:
  - "does not record … data: URLs" does not exercise the data:/blob: filter, because Chromium emits no request event for data: loads. Make it exercise the filter, or reduce it to what it does prove.
  - The first test is subsumed by the third. Remove the duplicate.
- `csv.test.ts`:
  - The weekday test's two fixture dates are both Mondays, so a constant Day value would pass. Use dates on different weekdays.
  - Remove the two duplicate tests named in the qa-review.
- From the EPIC-004 qa-review:
  - The duplicate Back→Discard e2e in `record-episode.e2e.ts`, which `unsaved-episode-guard.e2e.ts` already covers.
  - The possibly redundant "StudentLog persistence across instances" block.
  - The `students.e2e.ts` test "Enter on a focused row link", which tests native link behavior.
- From the EPIC-005 qa-review: the staff-sheet constants test and the e2e self-check of the worst-case fixture, both tautological.
- From the EPIC-006 qa-review:
  - The duplicate ReportScreen test "uses the label everywhere…".
  - The pointless ReportChart test "all-zero no-throw".

### Out
- Any production code change.
- Tidy-up beyond these entries.
- Removing a test that proves a distinct behavior.

---

## Acceptance Criteria

- [ ] Each entry above is resolved: removed, merged into the test that already covers it, or corrected so it proves its behavior.
- [ ] The weekday CSV test fails if the Day column were constant.
- [ ] The data: URL network-guard test either exercises the filter or no longer claims to.
- [ ] Before removing anything, each removal is checked against the named covering test to confirm that test proves the same behavior. "Possibly redundant" items are kept if the check finds them distinct.
- [ ] `pnpm test`, `pnpm test:e2e`, `pnpm type-check` and `pnpm lint` pass.

---

## Context & Decisions

- **Scope is limited to the parked qa-review entries.** This is the last theme, and otherwise they never get done.
- **Distinctness, not count.** When unsure whether a test is redundant, keep it.

---

## Dependencies

- **Depends on:** none
- **Blocks:** STR-038

---

## Notes

- The qa-review reports with exact test names and reasoning:
  - `.artifacts/etwilson/runs/004-student-log-model-and-saving-on-the-device/qa-review.md` (csv);
  - `.artifacts/etwilson/runs/013-episode-operations-and-recording-rules/qa-review.md` (EPIC-004);
  - `.artifacts/etwilson/runs/017-staff-sheet-screen-and-episode-description/qa-review.md` (EPIC-005);
  - `.artifacts/etwilson/runs/019-report-figures-and-chart-text/qa-review.md` (EPIC-006).
- The network-guard entry comes from the lead's EPIC-001 analysis (idea backlog, 2026-11-30).
- STR-035 also edits Back-related e2e. If both run together, keep the guard e2e as the single home for Back→Discard.
