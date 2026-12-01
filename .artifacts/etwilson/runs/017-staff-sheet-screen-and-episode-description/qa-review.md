# QA Review — 017 staff sheet screen and episode description (specs 017 + 018), 2026-11-30

Files read in full: the 11 listed test files (student-log.test.ts and App.svelte.test.ts by title index plus the blocks touched by this run).

## Duplicate coverage
none

Considered and kept as distinct seams: `episodeDescriptionOrDefault` unit cases vs. the StaffSheet / StaffSheetScreen / StudentLog default-description tests (unit vs. composition); `maxlength` attribute assertions in StaffSheetScreen vs. the limit constants; e2e staff-sheet flows vs. their jsdom screen counterparts.

## Pointless / incorrect tests
- `staff sheet field limits` > `allows 650 characters of description and 60 of setting` (`/Users/etwilson/mydev/mom-vibe-coding/src/lib/domain/staff-sheet.test.ts:28-33`): asserts two exported constants against the same literals they are defined as. Tautological; it breaks only when someone edits the constant, and the behavior (the editor `maxlength` of 650 and 60) is already asserted in StaffSheetScreen.svelte.test.ts.
- `worst-case fixtures are 650 characters with 5 line breaks and four 40-character skills` (`/Users/etwilson/mydev/mom-vibe-coding/e2e/staff-sheet-print.e2e.ts:49-53`): asserts the test file's own fixtures against literals, not any project code (it does not import `MAX_SKILL_LENGTH` or the description limit). Proves nothing about the app; it is a fixture self-check.
