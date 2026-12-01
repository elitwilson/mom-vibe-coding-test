# Decisions for 023-report-screen-route-and-entry-points

- Lead-authorized scope extension: `src/lib/screens/report/ReportSkills.svelte` and its test. The Skills table's scroll region shared the section heading's accessible name, which axe flags as landmark-unique. The table now takes the caption "Where and when each skill was recorded"; the visible heading is unchanged.
- Lead-authorized scope extension: `e2e/layout.e2e.ts` and `src/lib/components/ResponsiveList.svelte`. Adding the Report row button made the phone Students row overflow the page by 31px, and the old 390px test (More beside a long label) could no longer hold. The phone row now stacks the label above its actions.
- Finding: the three row actions measure 174 + 85 + 101px plus gaps, 52px wider than a 390px card's inner width, so one line is not possible at default button sizes. Reported to the lead; the layout is awaiting their choice.
- The App route tests were written after the route task and sent to the reviewer separately; the unknown-student redirect test passed on arrival because the existing redirect effect already covers the new route (regression guard, not bent).
- The e2e file was written after the implementation existed, so it is not a RED. Its two axe failures were real (the Skills landmark clash above).
- Phone Students row (lead decision): the three actions cannot share a line at 390px, so the row stacks the label, then "Record an episode" full-width as the primary action, then "Report" and "More" side by side. "Record an episode" is now the primary variant in the wide table too, because a button's variant is not responsive.
- The Students-row ordering test now compares link order within the row (the Record button sits in a wrapper that stretches it on a phone).
