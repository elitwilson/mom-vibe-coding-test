
## Fixed text, TeacherOnly and ReportTable

Verdict: APPROVED
Gate order: RED confirmed (vitest exit non-zero: TeacherOnly and ReportTable imports unresolved; token-scan guard fails with 0 report components)
Scope issues: none
Coverage gaps: none

## Summary, Next week and Chart note

Verdict: APPROVED
Gate order: RED confirmed (non-zero exit; three component imports unresolved)
Scope issues: none
Coverage gaps: none

## Skills section

Verdict: APPROVED
Gate order: RED confirmed (non-zero exit; ReportSkills import unresolved)
Scope issues: none
Coverage gaps: none
Note: the region-by-heading-name query will match two regions if the table caption equals the heading (the spec says so); the coder should scope that query.

## Chart block

Verdict: APPROVED
Gate order: RED confirmed (non-zero exit; ReportChart import unresolved)
Scope issues: none
Coverage gaps: none

## Collapsible tables

Verdict: APPROVED
Gate order: RED confirmed (non-zero exit; both component imports unresolved)
Scope issues: none
Coverage gaps: none (docs/ui.md entry and gates follow in GREEN)
