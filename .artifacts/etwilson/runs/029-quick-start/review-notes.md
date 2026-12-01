
## Task: Screen entries and helper export

## Verdict: FLAGGED

**Gate order:** RED confirmed (4 tests fail: names not in GUIDE_SCREENS; screens.ts untouched, only e2e/guide-screens.e2e.ts modified)
**Test command run:** `pnpm exec playwright test e2e/guide-screens.e2e.ts -g "Quick Start screens"` (CI=true) - exit non-zero, 4 failed, scoped
**Scope issues:** e2e/guide-screens.e2e.ts is not in the spec's scope_files. The spec relies on the existing generic smoke test to cover the four new entries. Record as a deliberate extension in decisions.md. Note the generic loop already proves offline open + crop, so the distinct value here is the state marker per entry; keep that, and do not re-assert offline-ness beyond what is needed.
**Coverage gaps:** none. isLabelOnScreen is already exported (e2e/support/guide-labels.ts:50), so no change needed.
