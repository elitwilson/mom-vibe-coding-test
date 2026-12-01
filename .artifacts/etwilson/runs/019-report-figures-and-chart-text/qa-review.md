# QA Review — 019-report-figures-and-chart-text (specs 019-024, report-on-screen run)

Scope: 25 test files read in full (e2e, App, BarChart, domain report-*, sample-student, routes, ReportScreen, StudentScreen, StudentsScreen, screens/report/*).

## Duplicate coverage

1. `ReportScreen.svelte.test.ts`
   - "ReportScreen controls > shows the report sections in order with the chart note after the next-week section"
   - "ReportScreen names > uses the label everywhere when both names are empty"
   - Both render the default student with empty names and assert the `Student A · Summary` and `Skills Student A is working on` h2 text; the second block's assertions are a strict subset of the first's exact h2 list. Low severity; the first block also proves ordering, so the second is the dead weight.

## Pointless / incorrect tests

1. `ReportChart.svelte.test.ts` > "ReportChart > renders an all-zero chart without throwing"
   - Asserts only `not.toThrow()`, nothing about output. The all-zero behavior (rows kept, no bars) is actually proven in `BarChart.svelte.test.ts` ("renders every row with no bar when all counts are zero"), and ReportChart just hands buckets to BarChart. Proves nothing the BarChart test does not.

No mock-reality drift or tautological assertions found. Cross-seam overlaps (report-view vs report-range, sample-student vs report-findings/App/e2e, routes round-trips vs parse/href, ReportChart/ReportTable vs BarChart) were judged distinct and not flagged.
