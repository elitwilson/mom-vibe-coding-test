---
id: EPIC-005
title: Recording without the app
status: ready
created: 2026-11-30
---

## Goal
The adult with the student at recess or lunch is often not the teacher and does not have the app, so what they see goes unrecorded. This epic gives the teacher a printable one-page staff recording sheet for a chosen student. It carries the same choices as the app, that student's skills, and the team's own description of what counts as one episode, which is saved per student. Covering staff fill it in on paper and the teacher enters it later through the existing Record screen (O1).

---

## Scope In
- **Staff recording sheet screen**, its own route (`#/students/<id>/staff-sheet`) for one student:
  - "What counts as one episode?" editor, with an explicit Save.
  - Optional "Setting or activity for this sheet" field.
  - An on-screen preview of the sheet.
  - Print.
  - A status line.
  - The storage statement.
- **Entry points:**
  - A "Staff recording sheet" item in the Students row "More" menu, after Skills.
  - A link in the Student page's links area.
- **The printed sheet:** the original's one-page letter-portrait layout and wording for the chosen student, restyled within print-safe limits.
- **Saving the episode description** to the student, using the existing student-log commit semantics.
- **Proof:**
  - A Playwright print-to-PDF page-count check in the worst case.
  - A check that the screen-only UI does not print.
  - Playwright screenshots and axe-core checks of the screen at phone and computer widths.

## Scope Out
- Batch entry of paper episodes. A teacher enters them one at a time on the existing Record screen, using Change time, as the Teacher Guide describes.
- A standalone-file fallback when printing fails. That exists for the report only.
- The original's `previousEpisodeDescription` swap. The vision rules out compatibility with the original's data, and no stored data here ever held the old default.
- A "reset to default" control. Saving an empty description already restores the default.
- A leave guard on the description editor. Only an unsaved episode is guarded.
- Storing the setting/activity field.
- Any change to the CSV format. `episodeDescription` already round-trips.
- Report links and the sample report. Those belong to "A report a family can act on".

---

## Key Decisions
- **The preview is the same component that prints.** There is no separate print-only rendering that could drift from what the teacher sees.
  - On a phone the preview may be scaled down or collapsed behind a "Show preview" toggle.
  - Either way it must not push Print far below the fold.
- **Save and print follow the original's rules:**
  - The description is saved only by an explicit "Save episode description" action.
  - The text is trimmed. Saving an empty box stores `DEFAULT_EPISODE_DESCRIPTION`, and the editor then shows it.
  - Print uses the editor's current text, saved or not. Empty text prints the default.
  - The setting/activity field starts empty each time the screen opens and is used only for that print.
  - Limits are the original's: description up to 650 characters, setting/activity up to 60.
- **Saving the description is a non-destructive change.** It works the way saving skills does:
  - When storage works, the status reads "Episode description saved for <label>."
  - When storage fails, the change is kept for the session and the status reads "Description updated for this session."
- **Wording carries over from the original**, with "incident" changed to "episode" wherever it appears. On screen:
  - "What counts as one episode?"
  - "Setting or activity for this sheet (optional)" with the placeholder "Recess, lunch, art…"
  - "Save episode description"
  - "Print staff sheet"
- **The printed sheet keeps the original's content and order:**
  - The title "Safe Hands Log · Staff recording sheet".
  - The header line: student label, "Date ____________", and "Setting or activity <value>" only when one was given.
  - "What counts as one episode?" followed by the description, with line breaks preserved.
  - The fixed sentence "Watch for successful skill use even when no hitting occurs. Check Hit and one skill if both happened. For notes, use the back and write the episode number beside each note."
  - Five boxes, "Episode 1" to "Episode 5". Each has "Time ____________" and "Staff initials ______", then three columns:
    - "What was happening?" (Check one), with every setting in the original's order.
    - "What happened just before?" (Check one), with every just-before choice in the original's order.
    - "What did the student do?", with Hit, then "Used a skill" (Check one if used) and the student's current skills.
  - Every choice has an empty checkbox square.
- **The restyle stays black-on-white and print-safe.** It may use the product's type and spacing, but no colour fills or screen-only decoration.
- **One letter page, always.** The worst case is a 650-character description, a 60-character setting and four maximum-length skills. Even then the sheet prints on exactly one letter-portrait page. The proof is a print-to-PDF page count.
- **Only the sheet prints.** The shell header, page header, form controls, buttons, status line and storage statement do not appear on the printed page.
- **Print failure** shows "Printing is unavailable in this browser." in the screen's status line. There is no other fallback.
- **The storage statement is on this screen**, because the description is data the teacher enters. It sits after the primary content, per `docs/ui.md`.
