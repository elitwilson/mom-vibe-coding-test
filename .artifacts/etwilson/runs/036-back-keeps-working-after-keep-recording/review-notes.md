
## Index tracking without guards
Verdict: APPROVED. Gate order: RED confirmed (5 failed, 2 passed as regression guards; exit 1). Only router.test.ts touched, no production edits. Scoped command (-t). Coverage: startup stamp, reload adopt, navigate +1, replace keeps, refused navigate unchanged, typed-hash stamp, unguarded Back with one notify all present.

## Refusal and approval by traversal
Verdict: APPROVED. Gate order: RED confirmed (3 failed, 4 passed as guards; exit 1). Only router.test.ts touched; no production edits. Coverage: refusal (route/idx/once), deciding address, repeated refusal, allowed Back (once/notify once), Forward after allow, refused typed hash all present. Note: tests use a fixed 60ms settle, may be timing-sensitive.
