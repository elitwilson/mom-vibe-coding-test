
## Recovery journey and family-report PDF proxy

## Verdict: APPROVED

**Task:** Recovery journey and family-report PDF proxy
**Spec:** .artifacts/etwilson/specs/035-recovery-journey-and-family-report-proxy.md

**Gate order:** N/A — behavior pre-existing (spec is test-only over existing behavior; both tests pass, no src/ file touched)
**Test command run:** pnpm build, then playwright test e2e/recovery-journey.e2e.ts e2e/report-print.e2e.ts -g "recovering|family report PDF" — exit 0, 2 passed

**Scope issues:** none (e2e/support/download.ts is in e2e/support/**; download-and-restore.e2e.ts change is the permitted helper switch)

**Coverage gaps:** none. Seeding via page.evaluate (not openApp students), null-key assertion after wipe, distinct downloads, restore by saved path, deep-equal of stored students, literal PDF expectations all present.
