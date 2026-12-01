# Decisions: 025-print-the-report

- Task order changed: the spec's "Print CSS and PDF reader" task is split. The PDF reader (pageText/pageString) is its own TDD task with a print.e2e case. The print CSS is added after the report-print e2e proofs are reviewed RED, since those proofs are the only meaningful tests for the CSS.
- ReportPaperControls guards its print handler with `if (disabled) return`. In jsdom a delegated click still reaches a disabled button's handler; a real browser does not dispatch it, so the guard is belt and braces.
- The help line renders `{#if help}{help}{/if}` so the empty status has no stray empty text node.
- pdf.js: the loading task (not the document) owns `destroy()`.
