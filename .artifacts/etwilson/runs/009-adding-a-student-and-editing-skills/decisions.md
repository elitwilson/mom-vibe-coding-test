# Decisions: 009 adding a student and editing skills

- Add dialog: Dialog's `actions` snippet renders outside the dialog body, and `Button` does not accept a `form` attribute, so the dialog's form wraps the field and both buttons inside the body (the Dialog `actions` snippet is unused). Enter in the field submits through the form.
- `AddStudentDialog` calls `flushSync()` after `open = false` and before `onadded`, so the dialog is actually closed (and focus restored to its opener) before the caller navigates. Without it the close happens in a later effect.
- Task 3 added a minimal `notices` pass-through in `App.svelte` (a `createNotices()` instance passed to `StudentsScreen`) so type-check stayed green; the banner, route-change clearing and skills branch arrived with the Skills task.
- GREEN for the Skills task was implemented before the reviewer's verdict on one adjusted pre-existing test (App routing "no student switcher": its filter matched `#/students/` prefixes, which now also matches the new Skills link). The adjustment was sent to the reviewer as a fix check; the RED tests had been approved first.
- `@testing-library/user-event` is not installed; component tests use `fireEvent.input`/`fireEvent.submit`.
- `SkillsScreen` keeps `router` in its props per the contract but does not use it (navigation is by link).
