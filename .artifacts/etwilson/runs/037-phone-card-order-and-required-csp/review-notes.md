
## CSP check function and plugin wiring
Verdict: APPROVED. Gate order: RED confirmed (7 failed / 33 passed, non-zero). Only scripts/build-output-check.test.ts touched; no production files. Coverage: all spec CSP-check cases present (valid, missing, after-script, differs+quote, plugin throw, fixtures updated). Not yet covered by this task: injector/checker agreement (belongs to the loud-anchor task).
