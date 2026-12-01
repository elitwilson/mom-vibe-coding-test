
## Domain: limits, trim-or-default, setEpisodeDescription
Verdict: APPROVED. Gate order: RED confirmed (6 failed; staff-sheet.test.ts fails to load, setEpisodeDescription TypeError). Only test files modified; scope clean; coverage complete.

## Route and App branch
Verdict: APPROVED. Gate order: RED confirmed (4 failed, 49 passed). Null-parse and unknown-id redirect pass as regression guards (legitimate, extended into existing blocks). Scope clean; coverage complete.

## StaffSheetScreen
Verdict: APPROVED. Gate order: RED confirmed (16/16 fail against header-only stub, declared scaffolding already committed). Scope clean; all spec requirements covered. Enter test is structural (jsdom has no implicit submission), accepted.

## Entry points
Verdict: APPROVED. Gate order: RED confirmed (3 failed, 38 passed). Menu-order test updated, not duplicated. Scope clean; coverage complete.

## e2e and docs (e2e part)
Verdict: FLAGGED. Gate order: N/A — behavior pre-existing (regression guard). Reviewer run: 5 passed, 1 failed (390px "opens from the Student page link..." timed out at 30s waiting for the link to be visible/enabled/stable; link was present in snapshot). Likely slow machine, but unconfirmed: coder to re-run that test and resolve (real stability issue vs timeout). Scope clean (docs/ui.md in scope). Coverage complete.
