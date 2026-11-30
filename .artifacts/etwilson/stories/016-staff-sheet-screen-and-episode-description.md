---
id: STR-016
title: Staff sheet screen and episode description
epic: EPIC-005
status: specced
priority: high
created: 2026-11-30
---

## Goal

Give each student a staff recording sheet screen. There the teacher saves the team's description of what counts as one episode and can name the setting or activity for this sheet. This is the screen and the data. The sheet itself and printing come in STR-017.

---

## Scope

### In
- **Route** `#/students/<id>/staff-sheet`:
  - a `Route` variant, with cases in `parseHash` and `hrefFor`;
  - a branch in `App.svelte`, including the redirect for an unknown student id.
- **Entry points:**
  - A "Staff recording sheet" item in the Students row "More" menu (`rowMenuItems`), placed directly after Skills.
  - A link in the Student page's `links` area of `StudentPageFrame`.
- **The screen:**
  - A `PageHeader` naming the student, with a back link to the Student page.
  - The "What counts as one episode?" editor and a "Save episode description" action.
  - The optional "Setting or activity for this sheet" field.
  - One always-present status line.
  - The storage statement (`StorageStatus`).
- **A `StudentLog` operation that sets a student's episode description**, returning `CommitResult` like `setSkills`.
- **Proof:**
  - Unit and component tests.
  - An e2e test: open the screen from both entry points, save a description, reload, and see it.
  - Axe-core checks and screenshots at phone (390 wide) and computer widths.

### Out
- The sheet preview, the "Show preview" toggle, Print, print CSS and the page-count proof. All of these are STR-017.
- A "reset to default" control.
- A leave guard on the editor.
- Storing the setting/activity value.
- Any CSV change.

---

## Acceptance Criteria

- [ ] From a student's row "More" menu, "Staff recording sheet" (directly after Skills) opens that student's staff sheet screen.
- [ ] From the Student page, the staff sheet link opens the same screen.
- [ ] An unknown student id in the route redirects as the other student routes do.
- [ ] The screen names the student. The browser's Back button and the back link return to the Student page.
- [ ] The editor opens showing the student's saved description.
- [ ] A new student's editor shows `DEFAULT_EPISODE_DESCRIPTION`.
- [ ] The editor accepts at most 650 characters. The setting/activity field accepts at most 60, with the placeholder "Recess, lunch, art…".
- [ ] Choosing "Save episode description" trims the text and saves it to the student.
  - The status reads "Episode description saved for <label>."
  - After a reload, the editor shows the saved text.
- [ ] Saving an empty or whitespace-only editor stores `DEFAULT_EPISODE_DESCRIPTION`, and the editor then shows it.
- [ ] When storage is unavailable, saving keeps the description for the session and the status reads "Description updated for this session."
- [ ] The setting/activity field is empty every time the screen opens and is never saved.
- [ ] Leaving with unsaved editor text does not prompt.
- [ ] The storage statement appears after the screen's primary content.
- [ ] Axe-core reports no violations at phone and computer widths, and every control meets the 44px target.

---

## Context & Decisions

- **The original's save rules carry over.**
  - Save is explicit, and the text is trimmed.
  - Empty saves the default.
  - Setting/activity is per-print and never stored.
  - Limits are enforced with `maxlength` (650 and 60), with no error message, as in the original.
- **The description is a non-destructive change**, handled exactly like skills: commit through the log and map `saved` / `session` / `refused` the way `SkillsScreen` does.
  - Saved: "Episode description saved for <label>."
  - Session: "Description updated for this session."
- **On-screen wording is the original's**, with "incident" changed to "episode":
  - "What counts as one episode?"
  - "Setting or activity for this sheet (optional)"
  - "Save episode description"
  - "Recess, lunch, art…"
  - The menu item and link read "Staff recording sheet".
- **Field values must survive background updates.** As in `SkillsScreen`, the editor is refilled from the student only when a different student is shown. A background update from another window never overwrites what the teacher is typing.
- **The original's `previousEpisodeDescription` swap is not carried over.** There is no compatibility with the original's data.
- **The editor and setting values must be reachable by STR-017's live preview and Print.** Print uses the editor's current text, saved or not. Structure the screen so that STR-017 can add the sheet beside or below the form without moving state.

---

## Dependencies

- **Depends on:** none. It builds on the completed student-page, router and record work.
- **Blocks:** STR-017 (the sheet and Print live on this screen).

---

## Notes

- **Patterns to follow:**
  - `src/lib/screens/SkillsScreen.svelte`: form, commit-result messages, refill-on-student-change.
  - `StudentLog.setSkills` in `src/lib/domain/student-log.ts`.
  - The route checklist and extension points in `docs/ui.md` ("Screens and navigation": `rowMenuItems`, the `StudentPageFrame` links area).
- **The links area of `StudentPageFrame` is currently empty.** This is its first content, and the report link will join it later. Lay it out so a second link fits.
- **Update `docs/ui.md`** with the new screen and its extension point for STR-017.
