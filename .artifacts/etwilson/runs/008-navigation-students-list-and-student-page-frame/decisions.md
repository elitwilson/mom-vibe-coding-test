# Decisions: 008 navigation, students list, student page frame

- Spec 007 components matched the spec's contract; no differences found.
- `formatLocalDateTime` formats in UTC from `Date.UTC(...)` rather than a local `Date` as the spec suggests. A local `Date` shifts times inside a daylight-saving gap (02:30 on 2026-03-08 became 3:30 AM in a US zone); the stored wall-clock fields must display unchanged.
- `navigate()` updates `current` and notifies immediately, then sets `location.hash`; the resulting hashchange is ignored because the parsed route already equals `current`. Simpler than the spec's "mark" mechanism, same observable behaviour. Navigating to the current route resolves true without a history entry.
- Hash `#` alone is treated as home. A student hash with an unencoded `/` in the id (`#/students/a/b`) is an unknown route, leaving room for sub-routes.
- Row primary link uses `flex min-w-target` so very short labels still meet the 44px target-size check (found by the e2e target check; short labels measured 28-32px wide). 
- GATE ORDER slip on the e2e task: the harness and tests were written together over existing behaviour; the one production change (the link class above) was made before the review request. Disclosed to the reviewer.
- The StudentPageFrame header-only test asserts structure (the header is the frame's only child) instead of exact text, because the text-concatenation assertion depended on incidental whitespace.
- `StudentScreen` and `StudentsScreen` accept `router` (and `StudentScreen` `log`) per the contract though unused for now; `StudentsScreen` has an eslint-disable for the unused `student` argument of `rowMenuItems`.
