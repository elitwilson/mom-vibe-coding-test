
## Download utility and result wording
Verdict: APPROVED. Gate order: RED confirmed (both files fail at import; download.ts and restore-messages.ts absent). Scope clean (test files only). Coverage: all spec mapping rows, constants, download behavior, savedAsMessage covered.

## Download entry points
Verdict: APPROVED. Gate order: RED confirmed (5 new tests fail, 12 pass; only test files changed). Scope clean. Coverage clean. Note: `toHaveTextContent('')` in the StudentScreen test matches any text, so the "empty before download" assertion is vacuous; harmless.

## Restore flow
Verdict: APPROVED. Gate order: RED confirmed (RestoreStudent test fails at import; 3 new StudentsScreen tests fail, 15 pass). Scope clean. Coverage: all Restore UI criteria covered. Not covered (not criteria): typing the id-matched student's own label (exceptId path), Escape/close on dialogs.

## E2E
Verdict: APPROVED. Gate order: N/A — behavior pre-existing (9/9 pass; the UI was built and RED-reviewed in the earlier tasks, and the working tree holds only e2e/docs files). Scope clean (e2e/support/app.ts selector excludes input[type=file] per spec Considerations; docs/ui.md). Coverage: all e2e criteria covered. Note: expectNoNetwork is only asserted in two tests.
