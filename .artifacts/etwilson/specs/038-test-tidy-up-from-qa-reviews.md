---
number: 038
story: STR-037
status: complete
completed: 2026-11-30
created: 2026-12-01
base_branch: main
depends_on: []
scope_files:
  - e2e/network-guard.e2e.ts
  - e2e/fixtures/remote-image-no-csp.html
  - src/lib/domain/csv.test.ts
  - e2e/record-episode.e2e.ts
  - e2e/unsaved-episode-guard.e2e.ts
  - src/lib/domain/student-log.test.ts
  - e2e/students.e2e.ts
  - src/lib/domain/staff-sheet.test.ts
  - e2e/staff-sheet-print.e2e.ts
  - src/lib/screens/ReportScreen.svelte.test.ts
  - src/lib/screens/report/ReportChart.svelte.test.ts
---

# Feature: Test tidy-up from the qa-reviews

## Summary
Earlier qa-reviews and the lead's EPIC-001 analysis parked a set of test problems: duplicates, tautologies, and tests too weak to prove what their names claim. This spec resolves exactly those entries so that each behavior is proved in one place and every test proves what its name says. It changes only test code and one test fixture. No production code changes and no user-visible behavior changes.

The architect has already checked each removal against the test said to cover it (see "Per-entry resolution" under Technical Approach). The coder re-confirms each check before deleting, because a sibling spec may have changed a covering test in the meantime.

---

## Requirements
- The network-guard e2e suite no longer has a test that says it proves the data:/blob: filter when it does not.
- The network-guard e2e suite no longer has a test whose assertion is implied by another test's assertion on the same fixture.
- The CSV export test for weekday, wording and repeated student fields fails if the Day column were written as a constant value.
- The two CSV import tests named as duplicates in the CSV qa-review (run 004) are gone. The tests that cover them stay unchanged.
- The Record-screen Back→Discard flow is proved only in `e2e/unsaved-episode-guard.e2e.ts`.
- The "StudentLog persistence across instances" block is removed. Its one distinct assertion (a log opened over non-empty, valid storage is in `saving` mode) is merged into the start-up test, so no behavior loses coverage.
- The students e2e test that only exercises native Enter-on-link behavior is gone.
- The staff-sheet limit-constants test and the staff-sheet print fixture self-check are gone.
- The ReportScreen label-fallback test that is a strict subset of the section-order test is gone.
- The ReportChart all-zero "does not throw" test is gone.
- `pnpm test`, `pnpm test:e2e`, `pnpm type-check` and `pnpm lint` all pass.

---

## Scope

### In Scope
- The entries listed in STR-037, resolved as set out below.
- Deleting imports or helpers that become unused as a direct result of a removal, so that lint passes.
- Removing the data: `<img>` from `e2e/fixtures/remote-image-no-csp.html`. Only `network-guard.e2e.ts` uses this fixture. Once no test claims to cover data: URLs, the fixture should not imply that one does.

### Out of Scope
- Any change under `src/` other than `*.test.ts` files, and any change to `e2e/support/`.
- The EPIC-007 qa-review entries (`runs/025-print-the-report/qa-review.md`). The story does not list them.
- Any other refactoring, renaming or reorganising of the test files involved.
- Making the network guard able to observe data:/blob: loads, for example by extracting `isRecorded` and unit-testing it. See Key design decisions.

---

## Technical Approach
- **Entry points / interfaces:** Test files only. Commands are in CLAUDE.md: `pnpm test`, `pnpm test:e2e` (builds first), `pnpm type-check`, `pnpm lint`.
- **Key modules / components:** The 11 files listed in `scope_files`. `e2e/unsaved-episode-guard.e2e.ts` is listed for serialization only. It is the covering home for Back→Discard and should not need editing. Do not edit it unless a parallel spec has removed its Back→Discard coverage (see Considerations).
- **Data model:** none.
- **Exposed contract:** none. No surface is added or changed.

### Per-entry resolution

1. **`e2e/network-guard.e2e.ts`: the data: URL test.** Chromium emits no `request` event for `data:` loads. The test passes whether or not `IGNORED_SCHEMES` in `e2e/support/network-guard.ts` exists, so it proves only that the page's own URL is excluded. Reduce it to what it proves:
   - Retitle it `does not record the page's own URL`.
   - Keep the assertion `expect(record.requests).toEqual([remoteImage])`.
   - Delete the line `<img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" alt="" />` from `e2e/fixtures/remote-image-no-csp.html`.
   - Leave `IGNORED_SCHEMES` in the support module alone. It is defensive and out of scope.
2. **`e2e/network-guard.e2e.ts`: first test is subsumed.** `records a remote image request when the page has no CSP` loads the same fixture as the third test and asserts `toContain(remoteImage)`. The third test's `toEqual([remoteImage])` implies that. Delete the first test. Keep the CSP-violation test as it is.
3. **`src/lib/domain/csv.test.ts`: weekday is not discriminating.** In `writes one row per episode in stored order with wording, weekday and student fields repeated`, both 2026-11-30 and 2026-01-05 are Mondays. Change the second episode's `localDateTime` from `'2026-01-05T13:30'` to `'2026-01-08T13:30'` (a Thursday). The expected second row becomes exactly:
   `'"2026-01-08","Thursday","13:30","Lunch","Unknown","No","Step away","Room 4","Ask for help","Step away","","","desc","s1","e1"'`
   The first row stays `"2026-11-30","Monday",…`.
4. **`csv.test.ts`: duplicate `accepts a single empty-episode row as a student with no episodes`** (describe `importStudentCsv acceptance`). Covered by `restores a student with no episodes` in `src/lib/domain/csv-round-trip.test.ts`. That fixture defaults to `episodes: []`, and the test asserts `importStudentCsv(exportStudentCsv(s))` equals `{ ok: true, student: s }`, which is the same behavior. Delete it.
5. **`csv.test.ts`: duplicate `accepts a hit with no replacement skill as skill empty`.** Covered by `builds the student with codes looked up from wording, in file order` in the same describe. That test does a full `toEqual` against `threeEpisodeStudent()`, whose episode `e1` is the default `hit: true, skill: ''`. Delete it.
6. **`e2e/record-episode.e2e.ts`: duplicate Back→Discard.** In describe `recording an episode`, `Back after moving between steps asks before leaving the screen` is covered by `the browser Back button leaves the Record screen once Discard episode is chosen` in `e2e/unsaved-episode-guard.e2e.ts`. The guard's draft also moves through steps (Recess → Unknown → Hit), presses Back, chooses Discard, and lands on the student page. The guard test also checks that nothing was saved. The only other thing the record-episode copy does is click the student page's `Record an episode` link. That link is covered by `StudentScreen.svelte.test.ts` and by `e2e/report.e2e.ts:162`. Delete the test.
7. **`src/lib/domain/student-log.test.ts`: "StudentLog persistence across instances".** The check found one assertion that no other test makes: `mode === 'saving'` for a log opened over non-empty, valid storage. The start-up test `starts empty and in saving mode over empty storage` covers empty storage only, and `loads previously saved students` does not check mode. Read-back of identical students after add/replace is already covered by `loads previously saved students`, `replaceStudent > swaps in the student at the same position and reports saved`, and `setSkills > is read back in order by a new log over the same store`. Resolve by merging:
   - In `StudentLog start-up > loads previously saved students`, keep the second log in a variable and add `expect(<second log>.mode).toBe('saving')`.
   - Retitle that test `loads previously saved students in saving mode`.
   - Delete the `StudentLog persistence across instances` describe block.
8. **`e2e/students.e2e.ts`: `Enter on a focused row link opens the student`** (describe `navigation`). This tests the browser's native link activation. The project-owned fact (the row label is a real link to the student route) is covered by `a row link opens the student, Back returns to the list, and reload stays on the student`. Delete it.
9. **`src/lib/domain/staff-sheet.test.ts`: `staff sheet field limits > allows 650 characters of description and 60 of setting`.** Tautological: it compares the constants to their own literals. The behavior (editor `maxlength` of 650 and 60) is asserted in `src/lib/screens/StaffSheetScreen.svelte.test.ts` (lines 61 and 73). Delete the describe block. Remove the `MAX_EPISODE_DESCRIPTION_LENGTH` and `MAX_SHEET_SETTING_LENGTH` imports if nothing else in the file uses them.
10. **`e2e/staff-sheet-print.e2e.ts`: `worst-case fixtures are 650 characters with 5 line breaks and four 40-character skills`.** A self-check of the file's own fixtures that touches no app code. Delete it. Keep the fixtures and their comments, which already state the intended sizes.
11. **`src/lib/screens/ReportScreen.svelte.test.ts`: `ReportScreen names > uses the label everywhere when both names are empty`.** Its two `toContain` assertions are a strict subset of the exact `toEqual` h2 list in `ReportScreen controls > shows the report sections in order with the chart note after the next-week section`. Both render the default student with empty names. Delete it.
12. **`src/lib/screens/report/ReportChart.svelte.test.ts`: `renders an all-zero chart without throwing`.** It asserts only `not.toThrow()`. ReportChart passes `buckets` straight to BarChart, and `BarChart.svelte.test.ts > renders every row with no bar when all counts are zero` proves the all-zero output. Delete it.

### Key design decisions
- **Network guard: reduce the test rather than make it exercise the filter.** Chromium gives the guard no event for data: loads, so an e2e test cannot observe the filter. The only way to cover it would be to extract and unit-test `isRecorded` in `e2e/support/`. That is a harness refactor the story does not ask for, and the filter is purely defensive. The story explicitly allows "reduce it to what it does prove".
- **StudentLog persistence: merge, don't keep or drop.** The distinctness check found one uncovered assertion. Moving it into the start-up test keeps that coverage, and the duplicated read-back is removed.
- **Weekday fixture: Thursday.** Any non-Monday date works. 2026-01-08 changes only the day of the month from the existing fixture, which keeps the diff to two literals.

---

## Success Criteria
- [ ] `e2e/network-guard.e2e.ts` has exactly two tests: `records a remote image blocked by the CSP as a violation` and `does not record the page's own URL`. No test title in the file mentions `data:`.
- [ ] `e2e/fixtures/remote-image-no-csp.html` has no `data:` URL.
- [ ] In `csv.test.ts`, the export-row test's second expected row starts `"2026-01-08","Thursday",`. If `weekdayName` in `src/lib/domain/csv.ts` is temporarily changed to return `'Monday'`, that test fails. Check this locally and revert; do not commit the change.
- [ ] `csv.test.ts` no longer has `accepts a single empty-episode row as a student with no episodes` or `accepts a hit with no replacement skill as skill empty`.
- [ ] `e2e/record-episode.e2e.ts` no longer has `Back after moving between steps asks before leaving the screen`. `e2e/unsaved-episode-guard.e2e.ts` still has `the browser Back button leaves the Record screen once Discard episode is chosen`.
- [ ] `student-log.test.ts` has no `StudentLog persistence across instances` block. `loads previously saved students in saving mode` asserts both the students read back and `mode === 'saving'`.
- [ ] `e2e/students.e2e.ts` no longer has `Enter on a focused row link opens the student`.
- [ ] `staff-sheet.test.ts` has no `staff sheet field limits` block. `staff-sheet-print.e2e.ts` has no `worst-case fixtures are …` test.
- [ ] `ReportScreen.svelte.test.ts` no longer has `uses the label everywhere when both names are empty`. `ReportChart.svelte.test.ts` no longer has `renders an all-zero chart without throwing`.
- [ ] `git diff --stat main` shows changes only to the files in `scope_files`, and no non-test file under `src/` is changed.
- [ ] `pnpm test`, `pnpm test:e2e`, `pnpm type-check` and `pnpm lint` pass.

---

## Tasks
This is test-only work, so there is no RED→GREEN cycle. For each task, re-confirm the coverage check above against the current tree, make the edit, then run the relevant suite.

- [ ] **Network guard:** Make entries 1–2 in `e2e/network-guard.e2e.ts` and `e2e/fixtures/remote-image-no-csp.html`. Run `pnpm test:e2e -- network-guard` (or the project's equivalent filter) and confirm both remaining tests pass.
- [ ] **CSV unit tests:** Make entries 3–5 in `src/lib/domain/csv.test.ts`. Run the mutation check for the weekday criterion and revert it. Run `pnpm test`.
- [ ] **EPIC-004 entries:** Make entries 6–8 in `e2e/record-episode.e2e.ts`, `src/lib/domain/student-log.test.ts` and `e2e/students.e2e.ts`. Remove helpers or constants that become unused only if lint flags them.
- [ ] **EPIC-005 and EPIC-006 entries:** Make entries 9–12 in `staff-sheet.test.ts`, `staff-sheet-print.e2e.ts`, `ReportScreen.svelte.test.ts` and `ReportChart.svelte.test.ts`. Remove imports that become unused.
- [ ] **Full gate:** Run `pnpm test`, `pnpm test:e2e`, `pnpm type-check` and `pnpm lint`. All must pass.

---

## Considerations
- **Parallel siblings.** STR-034–036 are specced in the same wave and edit some of the same e2e files, Back-related tests in particular (STR-035). If a sibling has already merged:
  - Re-check entry 6 against the current `unsaved-episode-guard.e2e.ts`. The story fixes the guard file as the single home for Back→Discard.
  - If a sibling moved or renamed the covering guard test, delete the record-episode copy only once an equivalent guard test exists. Record any such adjustment in `decisions.md`.
- **Lint after deletion.** In `record-episode.e2e.ts`, `radio`, `PHONE_HEIGHT` and `sam` are also used by other tests, so they should stay. In `staff-sheet.test.ts`, the two `MAX_*` imports may become unused. Let `pnpm lint` and `pnpm type-check` decide; do not remove anything that is still used.
- **Distinctness, not count.** If the re-check finds that a covering test no longer proves the same behavior, keep the test, or merge its distinct assertion into the covering test as in entry 7, and record why in `decisions.md`. Do not delete anything to hit a number.
- **Naming.** New or retitled test names describe behavior and cite no spec, story or epic number (doc-patterns rule).
- **The mutation check is local only.** It shows that the weekday test can fail. The `src/lib/domain/csv.ts` change must not appear in any commit.
