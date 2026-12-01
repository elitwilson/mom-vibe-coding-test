# Decisions: 025-print-the-report

- Task order changed: the spec's "Print CSS and PDF reader" task is split. The PDF reader (pageText/pageString) is its own TDD task with a print.e2e case. The print CSS is added after the report-print e2e proofs are reviewed RED, since those proofs are the only meaningful tests for the CSS.
- ReportPaperControls guards its print handler with `if (disabled) return`. In jsdom a delegated click still reaches a disabled button's handler; a real browser does not dispatch it, so the guard is belt and braces.
- The help line renders `{#if help}{help}{/if}` so the empty status has no stray empty text node.
- pdf.js: the loading task (not the document) owns `destroy()`.
- On the sample report the charts do not fit on page 1 (the day and time charts share a grid row that cannot split), so they start page 2. The PDF order check therefore asserts the title opens page 1 and that the headings follow in order across the pages, rather than all on page 1. Chart blocks stay whole, as required.
- PDF text from pdf.js splits and respaces glyph runs around the typographic apostrophe (U+02BC appears), so break checks compare snippets as letters and digits only.
- The "not clipped" proof skips elements 1px or smaller: the screen-reader-only table captions are clipped on purpose.
- The long fixture's skills table is long enough to split across pages; its header repeats and rows stay whole.
- A label click is intercepted by the Checkbox's overlaid input by design, so e2e uses `check()` on the input.
- Print chart layout is a consistent two-by-two grid of equal-width blocks (the lead's change after viewing the sample PDF), replacing the original's day/time side by side with setting and before full width. The sample report now prints on two letter pages: summary, skills and counts on page 1, all four charts on page 2. This supersedes the earlier note that the charts start page 2 because of the grid row.
