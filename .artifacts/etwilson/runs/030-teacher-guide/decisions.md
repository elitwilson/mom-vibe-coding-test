# Decisions: 030-teacher-guide

- e2e/guide-screens.e2e.ts is not in scope_files, but a state test for the new `report-comments` screen was appended there as its own describe block (reviewer flagged; same extension as earlier guide runs). Lead informed in final report.
- `record-computer` and `staff-sheet` already exist on main; reused unchanged.
- Spec says guide.css has a 0.75in margin; it is actually 0.5in. The footer needs the 0.75in bottom margin that footerProblems assumes, so the Teacher Guide's named page sets its own bottom margin of 0.75in instead of changing the shared @page.
