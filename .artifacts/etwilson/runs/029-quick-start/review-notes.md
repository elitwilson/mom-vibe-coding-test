
## Task: Screen entries and helper export

## Verdict: FLAGGED

**Gate order:** RED confirmed (4 tests fail: names not in GUIDE_SCREENS; screens.ts untouched, only e2e/guide-screens.e2e.ts modified)
**Test command run:** `pnpm exec playwright test e2e/guide-screens.e2e.ts -g "Quick Start screens"` (CI=true) - exit non-zero, 4 failed, scoped
**Scope issues:** e2e/guide-screens.e2e.ts is not in the spec's scope_files. The spec relies on the existing generic smoke test to cover the four new entries. Record as a deliberate extension in decisions.md. Note the generic loop already proves offline open + crop, so the distinct value here is the state marker per entry; keep that, and do not re-assert offline-ness beyond what is needed.
**Coverage gaps:** none. isLabelOnScreen is already exported (e2e/support/guide-labels.ts:50), so no change needed.

## Task: Walkthrough e2e (red first)

## Verdict: APPROVED

**Gate order:** RED confirmed (fails at the marks-equality assertion: guide has no marks, got []; no production files touched, only e2e/quick-start-walkthrough.e2e.ts untracked)
**Test command run:** `pnpm exec playwright test e2e/quick-start-walkthrough.e2e.ts` (CI=true) - exit non-zero, 1 failed, scoped
**Scope issues:** none
**Coverage gaps:** none. STEPS matches the pinned 21-step table (labels, modes, acts, order, step 12 pre-check skipped), mark reader uses separate unguarded context with the specified normalisation, final-state assertions (1 episode hit:true with skill, CSV header + 1 row with Student A, no empty-state text, expectNoNetwork) are present.
**Note:** the acts are not exercised at RED. Any act error surfaces at GREEN; the step table is approved as the contract. The mark-swap proof of the equality check is still owed in review-notes.md.

## coder-029

- Equality check proof: temporarily swapped the "From" and "Through" marks in `guides/quick-start.html`; the walkthrough failed with "guide walkthrough marks match the step list". Restored; walkthrough passes.
