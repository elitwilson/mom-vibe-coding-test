# Decisions: 026-teacher-comments

- Gate order slip (print CSS and e2e task): the two print rules in `src/app.css` and `e2e/report-comments.e2e.ts` were written together before the reviewer saw the e2e RED. Disclosed in the review request; the reviewer reviews the full diff.
- Paper-controls tests: the bound-state object in the `teacher comments` describe became `$state(...)` after the reviewer approved RED, because a plain object is not reactive, so the field never appeared. Assertions unchanged.
- Built code matched the spec 025 contract (`ReportPaperControls`, `data-report-charts`, `ReportEntriesAppendix`); no naming differences found.
- The existing paper-controls test that clicked `getByRole('checkbox')` now selects the entries checkbox by name, since there are two checkboxes.
- The report-print assertion that the sample prints on exactly 2 pages is unchanged: comments are off by default, so it still describes the default report.
- `wrap-anywhere` compiled; no extra CSS was needed.
- The first full e2e run had 3 failures from a missing dist/Safe-Hands-Log.html mid-run (file not found, unrelated to this work, likely the shared build output being rebuilt); a clean rerun passed 157/157.
