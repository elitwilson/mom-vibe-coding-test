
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

## Task: Guide content and styles (tests first)

## Verdict: APPROVED

**Gate order:** RED confirmed (4 failed / 3 passed: content order, 16 mark triples, 3-page print, footer fail on the empty skeleton; guide HTML and CSS untouched)
**Test command run:** `npx playwright test e2e/teacher-guide.e2e.ts` (CI=true) - non-zero, scoped
**Scope issues:** none (e2e/teacher-guide.e2e.ts is in scope_files; decisions.md is run output)
**Coverage gaps:** none. The literal text array matches the spec's Guide content (including the five changed sentences, the John script and "Student said"); the 16 mark triples follow the spec's document order; forbidden phrases, no script/only guide.css, 3 pages 612x792, page 2 and 3 body starts, footerProblems, and the Quick Start margin guard are all present.
**Notes:**
1. Three tests pass at RED (forbidden phrases and no-script vacuously on the skeleton; Quick Start margin as a regression guard over existing behavior). Disclosed by the coder; I did not ask for a rollback. Confirm all 7 pass at GREEN.
2. Deviation from spec, logged in decisions.md: the spec assumes a 0.75in page margin and a y > 738 Quick Start check, but guide.css uses 0.5in, so the check uses y > 756 and the Teacher Guide's named page sets its own 0.75in bottom margin. Accepted, since the Quick Start check still proves the footer is opt-in. Make sure the Teacher Guide page's 0.75in margin does not push body past three pages.

## Task: Release assertion

## Verdict: APPROVED

**Gate order:** N/A - behavior pre-existing. The tests pass on arrival (`pnpm release` ran 2 passed, exit 0) and no production file is modified; the coder disclosed up front that the preceding tasks already deliver the footer, so this is a guard over existing behavior. I did not ask for a rollback. The assertion is not vacuous: GUIDES sets `footer` on the Teacher Guide only, and `footerProblems` is unit-tested and also asserted in e2e/teacher-guide.e2e.ts.
**Test command run:** `pnpm release` (CI=true) - build ok, 2 passed
**Scope issues:** none (e2e/release/guides.release.ts is in scope_files)
**Coverage gaps:** none. The release spec asserts footerProblems for any guide with `footer`, matching the spec.
