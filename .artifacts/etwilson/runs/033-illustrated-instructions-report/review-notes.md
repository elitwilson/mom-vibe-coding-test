
## Task: Guide test for the two report pages

## Verdict: FLAGGED

**Gate order:** RED confirmed (12 of 28 fail; only tests/illustrated-instructions.test.ts modified, guide HTML untouched)
**Test command run:** `pnpm exec vitest run tests/illustrated-instructions.test.ts` (CI=true) - non-zero, scoped
**Scope issues:** none for this task. The coder plans to extend the `pictured` table in e2e/guide-screens.e2e.ts, which is not in scope_files; record that in decisions.md when it happens (same precedent as the earlier approved guide-screens extension).
**Coverage gaps:** none. Eight titles, figure screens/imgs/anchor lists, six carried passages, marks on report-open/report-paper/students-list, no-CSV words are all covered.
**Other findings:**
1. The test pins the student-page "Report" mark to screen `student-actions`. In the merged guide, marks naming the student's page use `data-screen="student"` (e.g. "Record an episode", "Skills", "Staff recording sheet" in pages 3-5); `student-actions` is only a figure screen on page 2. The spec's `student-page` maps to `student`. Use `student` for consistency, or justify `student-actions` in decisions.md. Conformance passes either way because both show the Report link, but the two names for one page invite drift.

## Task: GUIDE_SCREENS entries report-open and report-paper

## Verdict: FLAGGED

**Gate order:** RED confirmed (2 failed: "report-open/report-paper is in GUIDE_SCREENS"; screens.ts untouched, only e2e/guide-screens.e2e.ts modified)
**Test command run:** `pnpm exec playwright test e2e/guide-screens.e2e.ts -g "report-"` (CI=true) - non-zero, scoped
**Scope issues:** e2e/guide-screens.e2e.ts is not in this spec's scope_files. Acknowledged by the coder and consistent with the extension approved for earlier guide runs; record it in decisions.md and tell the lead.
**Coverage gaps:** none. Hash, width and exact anchor key lists match the spec table; the generic loop proves each anchor resolves once, visible, inside the crop, offline.
