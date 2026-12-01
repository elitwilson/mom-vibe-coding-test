
## CSP check function and plugin wiring
Verdict: APPROVED. Gate order: RED confirmed (7 failed / 33 passed, non-zero). Only scripts/build-output-check.test.ts touched; no production files. Coverage: all spec CSP-check cases present (valid, missing, after-script, differs+quote, plugin throw, fixtures updated). Not yet covered by this task: injector/checker agreement (belongs to the loud-anchor task).

## Loud cspPlugin anchor
Verdict: APPROVED. Gate order: RED confirmed (1 failed, 1 passed as regression guard; exit 1). Touched build/single-file.test.ts (new) and vitest.config.ts (declared include change, spec-mandated). No production edits. Coverage complete.

## Phone card order
Verdict: APPROVED. Gate order: RED confirmed (component: 1 failed/5 passed; e2e layout: 1 failed "episode count sits above Record"). Only the two declared test files touched; no production edits. Coverage complete.
