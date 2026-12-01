# QA Review — 025-print-the-report (specs 025-027, run-level)

Files read in full: e2e/print.e2e.ts, e2e/report-comments.e2e.ts, e2e/report-print.e2e.ts, e2e/report-save-copy.e2e.ts, src/lib/browser/download.test.ts, src/lib/browser/printable-copy.test.ts, src/lib/components/{BarChart,Checkbox,TextField}.svelte.test.ts, src/lib/domain/printable-report.test.ts, src/lib/screens/ReportScreen.svelte.test.ts, src/lib/screens/report/{ReportPaperControls,ReportEntriesAppendix,ReportComments,ReportEntries}.svelte.test.ts. src/App.svelte.test.ts and src/lib/domain/csv.test.ts were checked by title and the relevant sections (report route, filename tests).

## Duplicate coverage

1. `printableReportFilename > collapses each run of unsafe characters in the label to one hyphen` (src/lib/domain/printable-report.test.ts) vs `filenameLabel > turns each run of characters outside letters, digits, underscore and hyphen into one hyphen` (src/lib/domain/csv.test.ts). Both feed the identical input `'P.L. / Room 4'` and expect `P-L-Room-4`. `printableReportFilename` only interpolates `filenameLabel`, so the collapsing rule is already proven at its source. The sibling test `names the file with the sanitized label and the local date` already proves the composition. Dead weight, low-medium confidence (kept if you want the seam pinned).

## Pointless / incorrect tests

1. `saves a greyscale render of the print layout` (e2e/report-print.e2e.ts). It only writes a screenshot to e2e-output and asserts nothing beyond no-network. It cannot fail on a layout or colour regression. An artifact generator, not a test.
2. `the saved sample prints the same text and page count as Print report with both options off` (e2e/report-save-copy.e2e.ts) calls `expectNoNetwork(record)` twice in a row. The second call is redundant.
3. `calls window.print once and tells the teacher what to do if the window does not open` (src/lib/screens/report/ReportPaperControls.svelte.test.ts) asserts the same status text twice (`toHaveTextContent(BEFORE)` then `textContent toBe(BEFORE)`). The first assertion is subsumed by the second. Minor.

No mock-reality drift found: the `downloadPrintableCopy` mock in ReportScreen.svelte.test.ts matches the real `(root, label, now?) => string` signature, and the `onsave` stubs in ReportPaperControls match its prop.

Adjacent-but-distinct pairs deliberately not flagged: e2e vs unit comment reset/never-stored tests (real navigation and localStorage vs jsdom spies); revoke-after-delay in download.test vs printable-copy.test (different entry points); printable-report `inlines the css verbatim` vs printable-copy `holding the app css`; ReportEntriesAppendix cells vs `entryTableRows` (composition vs unit).
