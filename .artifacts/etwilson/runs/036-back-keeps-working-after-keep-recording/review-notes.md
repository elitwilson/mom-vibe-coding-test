
## Index tracking without guards
Verdict: APPROVED. Gate order: RED confirmed (5 failed, 2 passed as regression guards; exit 1). Only router.test.ts touched, no production edits. Scoped command (-t). Coverage: startup stamp, reload adopt, navigate +1, replace keeps, refused navigate unchanged, typed-hash stamp, unguarded Back with one notify all present.

## Refusal and approval by traversal
Verdict: APPROVED. Gate order: RED confirmed (3 failed, 4 passed as guards; exit 1). Only router.test.ts touched; no production edits. Coverage: refusal (route/idx/once), deciding address, repeated refusal, allowed Back (once/notify once), Forward after allow, refused typed hash all present. Note: tests use a fixed 60ms settle, may be timing-sensitive.

## E2e for the real browser
Verdict: FLAGGED. Gate order: VIOLATED (router implementation committed in bad7348 before e2e written; coder disclosed and showed RED against the pre-change router). Scope clean (e2e/unsaved-episode-guard.e2e.ts). Against the current implementation: "Forward and Back step through..." fails in 2 of 2 runs (not.toBeChecked / element not found); "one more Back press after Keep recording..." failed once and passed once (flaky). Coverage: all spec e2e scenarios present.

### Re-check of e2e fixes (95b594b)
Fixes were test-side (guardAnswered helper, Recess radio assertion). Re-ran the three new tests several times: all pass. Finding resolved. Gate order remains recorded as VIOLATED for this task.
