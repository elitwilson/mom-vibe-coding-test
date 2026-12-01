
## Task: Footer check (pure)

## Verdict: APPROVED

**Gate order:** RED confirmed (9 failed / 16 passed: `footerProblems is not a function`, plus GUIDES value assertions; only scripts/release-check.test.ts modified, no production files)
**Test command run:** `npx vitest run scripts/release-check.test.ts` (CI=true) - non-zero, scoped to the file
**Scope issues:** none
**Coverage gaps:** none. Valid footers (incl. out-of-order x joins), wrong page number (file, page, both texts), missing footer, extra margin text, runs above the margin incl. the y=738 edge, custom page height/margin, GUIDES exactPageCount (Quick Start 1, Teacher Guide 3) and footer only on the Teacher Guide.
**Note:** the missing-footer and extra-text tests do not assert that the problem names the file; the spec requires it. Optional to add; the wrong-number test already pins that format.

## Task: Screen-list entries

## Verdict: FLAGGED

**Gate order:** RED confirmed (1 failed: "report-comments is in GUIDE_SCREENS"; screens.ts untouched, only e2e/guide-screens.e2e.ts modified)
**Test command run:** `npx playwright test e2e/guide-screens.e2e.ts -g "report-comments"` (CI=true) - non-zero, scoped
**Scope issues:** e2e/guide-screens.e2e.ts is not in this spec's scope_files (the spec relies on the existing generic smoke test to cover new entries). Earlier guide runs extended this file with lead approval; record the extension in decisions.md and tell the lead.
**Coverage gaps:** none. The entry's pictured state (textbox "Teacher comments" visible, checkbox checked) is asserted, and the generic loop covers offline open.
