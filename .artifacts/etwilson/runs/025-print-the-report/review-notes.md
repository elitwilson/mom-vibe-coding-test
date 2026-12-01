
## Shared parts (Checkbox + check icon, BarChart data-chart-track)

Verdict: APPROVED
Gate order: RED confirmed (Checkbox import unresolved; BarChart track test fails with 0 markers found)
Scope issues: none
Coverage gaps: none (the check icon is exercised through Checkbox)

## Paper controls and appendix

Verdict: APPROVED
Gate order: RED confirmed (both component imports unresolved; non-zero exit)
Scope issues: none
Coverage gaps: none

## ReportScreen wiring

Verdict: APPROVED
Gate order: RED confirmed (10 failed, 21 passed; the no-controls-without-episodes and no-appendix-until-checked tests pass already as regression guards)
Scope issues: none (App.svelte.test.ts change is the status-line query update the spec calls for)
Coverage gaps: none
