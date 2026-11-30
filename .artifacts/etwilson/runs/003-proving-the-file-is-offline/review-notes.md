
## External-reference matcher and output-file check (TDD)

Verdict: APPROVED
Gate order: RED confirmed (19 failed, 9 passed; the 9 are must-not-flag guards against the declared stub). Only the declared stub, vitest.config.ts and tsconfig.node.json differ from HEAD.
Test command run: pnpm exec vitest run --project unit scripts/build-output-check.test.ts, non-zero (failures).
Scope issues: none. Coverage gaps: none.

## Wire the check into the build

Verdict: APPROVED
Gate order: RED confirmed (3 failed, 2 passed by design against the stub plugin). Only the declared stub and test file differ from HEAD; the previous task was committed.
Test command run: vitest run --project unit scripts/build-output-check.test.ts -t "buildOutputCheck plugin", non-zero.
Scope issues: none. Coverage gaps: none (vite.config.ts registration and the real-build negative checks are verified in GREEN, not unit-testable).

## Playwright harness and network guard

Verdict: FLAGGED
Gate order: RED confirmed (3 failed against stub guardNetwork). Undeclared-looking files (built-file.ts, playwright.config.ts) were declared as final config/constants; test-results/ is run output.
Test command run: playwright test e2e/network-guard.e2e.ts, non-zero.
Scope issues: none. Coverage gaps: none.
Finding: test title "does not record the page's own URL or data: URLs" claims data: exclusion, but no fixture contains a data: or blob: load; only own-URL exclusion is exercised. Rename to match, or add a data: image to a fixture.

## Offline end-to-end test

Verdict: APPROVED
Gate order: N/A — behavior pre-existing (tests pass; no production files touched, only e2e/offline.e2e.ts is new). Coder supplied a negative verification showing the test fails on an injected runtime fetch.
Test command run: pnpm test:e2e, exit 0 (4 passed).
Scope issues: none. Coverage gaps: none.
Note: the guard test titled "does not record the page's own URL or data: URLs" still carries the earlier flagged title; not re-reviewed.
