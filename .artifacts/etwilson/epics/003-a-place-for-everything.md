---
id: EPIC-003
title: A place for everything
status: ready
created: 2026-11-30
---

## Goal
Turn the placeholder into an app that has a structure. It opens on a list of students, where a teacher adds, manages, downloads, restores, and removes students and their skills. Everything else is reached by choosing a student. This epic also sets the one visual identity and the shared components that every later screen is built from. That is why it comes before the recording, staff-sheet, and report themes, and why they can add their screens without rework (O6, O1).

---

## Scope In
- **App shell and navigation.**
  - Hash-based routing, so the browser's Back button works and a reload keeps the current screen.
  - A leave-guard hook in the router for later screens to use.
- **The visual identity.**
  - Colour, type-scale, and spacing tokens.
  - Shared components: button, text field, table/list, dialog, page header, and banner.
  - `docs/ui.md`, a short reference that names the tokens and components and says when to use each.
- **Students home screen.**
  - A table on a computer and a list of rows on a phone.
  - Each row shows the student's label, how many episodes are logged, and when the last one was.
  - Selecting a row opens the student. Each row also leads to that student's skills, download, and delete.
  - Adding a student and restoring a student from a CSV file happen here.
  - With no students, an empty state explains in a sentence what the app is for and offers one obvious action: add your first student.
- **Student page as a frame.**
  - The student's label sits at the top, and there is no student switcher on the page.
  - The page leads to Skills and to the CSV download.
  - It has clearly marked places where later themes put their primary action ("record an episode"), their links (report, staff sheet), and the episode table.
- **Adding a student.**
  - A dialog on the home screen.
  - The new student starts with the original's four default skills.
  - After adding, the teacher lands on that student's Skills screen.
- **Skills screen.**
  - One to four replacement skills, with the original's suggested wording to choose from.
- **Delete a student.**
  - A confirmation dialog that offers a download first, as in the original.
  - A remove-student operation in the domain.
- **Download a student's log.**
  - From the row and from the Student page.
  - Afterwards, the screen tells the teacher where the file went.
- **Restore UI.** It acts on the restore outcomes from EPIC-002:
  - restore as a new student
  - replace, after explicit confirmation
  - label clash, which asks for a different label
  - an import error, shown in the original's plain wording
- **Notices.**
  - The storage status shows on every screen where the teacher enters data in this epic: home and Skills.
  - A dismissible banner appears when the data was updated from another window.
- **Proof.**
  - A Playwright run over the built file at phone (390px) and desktop (1280px) widths saves screenshots for the lead to look at.
  - An axe-core accessibility check fails the e2e run on any violation.

## Scope Out
- **No stub, placeholder, or "coming soon" screens or routes.** The later themes add their own screens, routes, and actions, and those actions appear only once their themes ship:
  - the Record screen and its "record an episode" actions on the row and the Student page, the episode table, editing an episode, and deleting a single episode ("Recording in seconds")
  - the staff recording sheet and its links ("Recording without the app")
  - the report, its links, and the sample-report link in the empty state ("A report a family can act on")
- Renaming a student's label. The original cannot do it.
- Using the leave-guard on this epic's forms. The original does not guard skill edits.
- Merging an imported log into an existing student. EPIC-002 ruled it out.
- Rewriting the guides. The guides theme may refine the download wording later.
- Pixel-diff screenshot assertions.

---

## Key Decisions
- **No stub screens.** Each later theme adds its own route and its own buttons on the row and the Student page. The Student page frame and the home row are built so that adding them is an addition, not a rework. Nothing unfinished ever reaches the teacher.
- **Routing is hash-based.**
  - The vision rules out URL-path routing, and in-memory routing would break Back and reload.
  - The router offers a leave-guard hook that "Recording in seconds" uses to protect an unsaved episode.
  - No screen in this epic uses the hook.
- **Adding a student follows the original:**
  - The label is trimmed, required, and at most 24 characters.
  - It must be unique ignoring case. Otherwise the message is "Enter a different student label."
  - The student starts with the default skills "Use words", "Take deep breaths", "Walk away", "Ask for help".
  - The teacher is then taken to that student's Skills screen with the defaults filled in, because the defaults are generic.
  - Leaving that screen with Back or Escape keeps the defaults.
  - The result wording follows the original: "<label> added." or "<label> added for this session."
- **Labels cannot be renamed.**
- **Skills follow the original:**
  - One to four skills. Blank fields are ignored.
  - Suggested wording, from the original's list:
    - "Ask for help"
    - "Ask for a turn"
    - "Ask for a break"
    - "Say “Please stop”"
    - "Say “I need space”"
    - "Step away"
    - "Take three slow breaths"
    - "Show a help or break card"
  - Validation messages: "Enter at least one skill." and "Give each skill a different name." Names are compared ignoring case.
  - Result wording: "Skill labels saved for <label>." or "Skill labels updated for this session."
  - Saved episodes keep the skill wording they were recorded with, as the EPIC-002 model already does.
- **Delete follows the original:**
  - The dialog is titled "Delete <label>?" and keeps the original's body text.
  - "Download log for Excel" is offered first and is hidden when the student has no entries.
  - The confirm button reads "Delete <label>".
  - The domain's remove-student operation is destructive, so it is refused when the save fails. The dialog then says "This browser could not save the change. No student was deleted."
  - After a delete, the teacher is back on the students list with the message "<label> was deleted."
- **Download is always available, including for a student with no episodes.** This differs from the original, because the file then keeps the student's label and skills for restore, which EPIC-002 made possible.
- **After a download, the screen says:** "Saved as <filename>. Your browser usually puts downloads in your Downloads folder."
- **Restore acts on EPIC-002's outcomes and adds no logic of its own:**
  - Replacing an existing student needs explicit confirmation.
  - A label clash asks for a different label.
  - A new student is added without asking.
- **Notices:**
  - The storage status (EPIC-002's component and wording) shows on the home screen and the Skills screen.
  - When the data was updated from another window, a banner reads "Changes made in another Safe Hands Log window are now shown here." It has a "Dismiss" button, which clears the "updated from another window" state.
- **Visual identity:**
  - A green-leaning palette.
  - The system font stack.
  - Icons only as inline SVG. Nothing is fetched.
  - Tokens are defined once as Tailwind theme values, and every screen uses the shared components rather than one-off styling.
  - Minimum requirements on every screen:
    - WCAG AA contrast for text and controls
    - visible focus styles
    - touch targets at least 44px
- **Responsive, both first-class:**
  - The home screen is a table on a computer and a list of rows on a phone.
  - No screen is a stretched or shrunken copy of the other layout.
- **`docs/ui.md` is short:** the tokens, the components, and when to use each, so screens built later by other agents don't drift apart.
- **Proof:**
  - Playwright opens the built file over `file://` at 390px and 1280px and saves screenshots for the lead. They are not pixel-diff assertions.
  - An axe-core accessibility check runs on each screen in this epic and fails the e2e run on any violation. axe-core is a dev dependency only and is never shipped.
