---
id: STR-008
title: Navigation, students list, and the Student page frame
epic: EPIC-003
status: specced
priority: high
created: 2026-11-30
---

## Goal

Replace the placeholder with the app's structure. The app opens on a list of students. Choosing one opens that student's page. Back and reload behave as in any web app. The Student page is built as a frame that the later recording, staff-sheet, and report themes add to without rework. This story also sets up the end-to-end screenshot and accessibility harness that every screen story uses.

---

## Scope

### In
- **A hash-based router.**
  - Routes: home (`#/`) and student (`#/students/<id>`).
  - An unknown route or student id lands on home.
  - A leave-guard hook that a screen can register to block or confirm navigating away. It is used by a later theme; this story only builds and tests it.
- **App shell.** It mounts the router and opens one `StudentLog` (`openStudentLog`), whose data every screen reads.
- **Students home screen.**
  - A table at desktop width and rows at phone width (STR-007's responsive list).
  - Each row shows the label, the episode count, and the last episode date and time.
  - Selecting a row opens the student.
  - Each row has a "More" menu. This story adds no items; later stories add Skills, Download, and Delete.
  - The row leaves room for two direct actions, which later themes add.
- **Empty state.** With no students, the home screen shows a one-sentence explanation of what the app is for and a single prominent "Add your first student" action. The add flow is STR-009.
- **Storage status** (EPIC-002's `StorageStatus`) shown on the home screen.
- **Other-window banner.**
  - When `updatedFromAnotherWindow` is true, a banner reads "Changes made in another Safe Hands Log window are now shown here." with a "Dismiss" button.
  - Dismiss calls `clearUpdatedFromAnotherWindow()`.
  - The banner is shown at the app-shell level, so it appears on any screen.
- **Student page frame.**
  - A page header with the student's label as the title and a back link to the students list.
  - No student switcher.
  - Clearly named slots, each with its intended use documented in the component:
    - a primary-action area (later: "Record an episode")
    - a links area (later: report, staff sheet)
    - a management area (Skills, Download, Delete, added by STR-009 to STR-011)
    - the main content area (later: the episode table)
  - With nothing in the main content yet, the page shows nothing misleading.
- **Removal of `Placeholder.svelte`** and its test.
- **E2E harness.**
  - A Playwright helper that opens the built file over `file://` at 390px and 1280px.
  - It saves a screenshot of a given screen to a git-ignored output folder.
  - It runs an axe-core check that fails the test on any violation.
  - It is applied to the home screen (empty and with students) and to the Student page.

### Out
- Add-student, skills, download, restore, and delete (STR-009 to STR-011)
- Any record, report, or staff-sheet action, route, or placeholder
- Using the leave-guard on any screen in this story
- Pixel-diff screenshot assertions

---

## Acceptance Criteria

- [ ] **Opening the app.** Opening the built file with no stored data shows the empty state: one explanatory sentence and an "Add your first student" action. No empty table is shown.
- [ ] **Order.** With stored students, the home screen lists them alphabetically by label, ignoring case.
- [ ] **Row content.** Each row shows:
  - the label
  - the count, as "1 episode" or "N episodes"
  - the last episode, formatted in the browser's locale as date and time (for example "Nov 28, 2026, 10:15 AM"), or "No episodes yet"
- [ ] **Layout.** At 1280px the list is a table with column headers. At 390px it is a list of rows, with no horizontal scrolling.
- [ ] **Opening a student.** Selecting a row, by click or keyboard, opens `#/students/<id>`, which shows the student's label as the page title.
- [ ] **Back and reload.**
  - The browser's Back button from the Student page returns to the students list.
  - The page's own back link does the same.
  - Reloading on the Student page stays on that student.
- [ ] **Unknown routes.** An unknown hash, or a student id that does not exist (for example after a delete in another window), shows the students list.
- [ ] **Leave-guard (unit tested).**
  - While a guard is registered and refuses, navigation does not happen and the hash stays put.
  - When it allows, navigation proceeds.
  - Unregistering it restores normal navigation.
- [ ] **Storage status.** The home screen shows EPIC-002's storage status text.
- [ ] **Other-window banner.**
  - After the log reports `updatedFromAnotherWindow`, the banner text appears with a "Dismiss" button.
  - Dismissing it removes it and clears the flag.
  - The list reflects the reloaded data.
- [ ] **No student switcher.** The Student page contains no control for choosing a different student.
- [ ] **Accessibility.** Playwright, over `file://`, screenshots the empty home screen, the home screen with students, and the Student page at 390px and 1280px. Its axe-core check reports no violations on any of them.
- [ ] **Clean up.** `Placeholder.svelte` and its test are gone. Type-check, lint, unit tests, build, and e2e all pass.

---

## Context & Decisions

- **Hash routing.**
  - The vision rules out URL-path routing because the file opens from `file://`.
  - In-memory routing would break Back and reload. Hash routing keeps both.
  - A tiny in-repo router is expected rather than a routing library, but that is the architect's call. Any library must be bundleable, with no lazy loading or code splitting.
- **Route ids.** Routes use the student's stable id (EPIC-002), not the label, so labels with odd characters never reach the URL.
- **Leave-guard.** "Recording in seconds" will use it so that an unsaved episode is never lost silently by navigating away, including with the Back button and links. Native `beforeunload` for closing the tab is that theme's concern, but the hook's design should not preclude it.
- **The Student page is a frame.**
  - Later themes add their actions, links, and the episode table into named slots.
  - No stub or "coming soon" content ships. The lead decided this to keep anything unfinished from reaching a teacher.
- **Home screen choices.**
  - Alphabetical ordering, ignoring case, was chosen over the original's insertion order, which the teacher cannot see.
  - The empty state's sample-report link is added by the report theme, not here.
- **Banner wording** was set by the lead: "Changes made in another Safe Hands Log window are now shown here." with "Dismiss". It sits in the shell because another window's change can arrive on any screen.
- **Harness.** Screenshots are for the lead to look at, not assertions. axe violations fail the run. axe-core is a dev dependency only and never ships in the built file.

---

## Dependencies

- **Depends on:** STR-007 (tokens, responsive list, page header, banner, menu button)
- **Blocks:** STR-009, STR-010, STR-011 (they add items to the row's "More" menu and to the Student page's management area, and extend the e2e harness)

---

## Notes

- **Existing code to use.** EPIC-002 provides in `src/lib/domain/`:
  - `openStudentLog`
  - `StudentLog.subscribe`
  - `clearUpdatedFromAnotherWindow`
  - `updatedFromAnotherWindow`
  - `StorageStatus.svelte`

  `src/App.svelte` currently renders only `Placeholder`.
- **Fixtures.** Seed e2e data by writing the stored record to `localStorage` before load, in the EPIC-002 schema (`schemaVersion: 1`, `students`).
- **Existing e2e harness.** The offline/network-guard e2e tests are in `e2e/`. Reuse their file-opening setup, and keep their network-failure guard active in the new tests.
- **Extension points.** Make the row's "More" menu items and the Student page's management area easy to extend. STR-009, STR-010, and STR-011 each add to them, and the executor serializes those stories where they touch the same files.
