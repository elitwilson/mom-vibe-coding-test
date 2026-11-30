---
id: EPIC-004
title: Recording in seconds
status: ready
created: 2026-11-30
---

## Goal
A teacher supervising students records an episode for the student they chose, on a phone, in a few taps, with no scrolling within a step. They see that student's saved episodes and can back-date, edit, discard, or delete an entry without losing anyone's records or mixing them up. This brings the original's core task, recording, into the rebuilt structure: pick a student, then act for that student (O1, O6).

---

## Scope In
- **Record screen.** One screen for one student, used for a new episode and for editing a saved one. It has its own routes, added the way `docs/ui.md` describes.
  - The original's three questions with the original's choices: what was happening, what happened just before, and what the student did.
  - The skill chooser dialog.
  - The time line, with Change time.
  - Save, and Clear episode or Cancel edit.
  - The storage status.
- **Phone and computer layouts.**
  - On a phone the questions are steps on the same screen and route.
  - On a computer all three questions show at once, in a real multi-column layout.
- **Entry points.**
  - A "Record an episode" direct action on each home row.
  - "Record an episode" as the Student page's primary action.
- **Episode table** on the Student page.
  - Newest first, with an Edit action on each row.
  - An empty state when the student has no episodes.
- **Deleting a single episode**, from the edit screen, with confirmation.
- **Unsaved-episode guard.**
  - An in-app dialog, built on the router's leave-guard hook.
  - The browser's own leave prompt while a draft exists.
- **Domain operations** on `StudentLog`: add an episode, update an episode, delete an episode.
- **Proof.**
  - Playwright screenshots and axe-core checks of the Record screen (each phone step, the desktop layout, editing, and the dialogs) and of the Student page with episodes.
  - The no-scroll and tap-count assertions in Key Decisions.

## Scope Out
- Staff recording sheet and its links ("Recording without the app").
- Report links on the row and the Student page, and the sample report ("A report a family can act on").
- Paging or filtering the episode table.
- A Delete action on table rows. Delete lives only on the edit screen.
- Recording more than one skill per episode. The original records the main skill only.
- Any change to the CSV format, restore, or the student-level screens built in EPIC-003.
- Guarding the Skills screen or any other form. Only an unsaved episode is guarded.

---

## Key Decisions
- **Questions, choices, and wording are the original's.** "Incident" becomes "episode" everywhere, as the design brief requires:
  - Questions: "What was happening?", "What happened just before?", "What did the student do?"
  - Choices: the nine settings and seven just-before codes in the domain's order and wording. "Adult gave a direction or correction" stays set apart from the peer choices, as in the original.
  - Outcome controls: "Hit" (a toggle) and "Used a skill".
  - Buttons: "Save episode" / "Save changes"; "Clear episode" / "Cancel edit". Clear episode clears without confirmation, as in the original.
- **The time is stamped as in the original.**
  - It is stamped on the first choice of a setting or a just-before answer. Tapping Hit or Used a skill first does not stamp it.
  - Before stamping, the line reads "Time fills in on your first tap".
  - Once stamped, the line shows the formatted time and a "Change time" button.
  - Change time opens an "Episode date and time" field. While the field is open, the button reads "Done".
  - Time is stored to the minute, which is the model's `LocalDateTime`.
- **Save stays disabled until the episode is complete:** a setting, a just-before answer, a time, and at least one of Hit or a chosen skill.
- **The skill chooser is the original's dialog.**
  - Title: "Which skill did the student use?"
  - It lists that student's current skills, with "Cancel" and "Clear skill". Clear skill shows only when a skill is chosen.
  - Choosing a skill shows its name on the Used a skill button, which reports a pressed state.
  - **Editing an episode whose skill was renamed or removed:**
    - The recorded wording is kept unless the teacher picks another skill.
    - The dialog shows that recorded skill as the selected choice alongside the current skills, so it is never silently lost.
- **Phone: steps on one screen.** The arithmetic of 9 + 7 choices plus the outcome controls and Save at 44px targets rules out a single 664px screen.
  - Only one question is visible at a time. Tapping a setting or a just-before choice moves to the next step.
  - A compact summary and step indicator shows the answers so far and lets the teacher go back to change one.
  - The outcome step holds Hit, Used a skill, the time line, and Save.
  - Same screen, same route; the steps are not separate routes, and Back does not walk through the steps.
  - The phone/computer switch uses the same breakpoint as the shared components (48rem).
- **Computer: all three questions at once** in a multi-column layout, not a stretched phone column.
- **Editing.**
  - Edit opens the Record screen for that episode, filled with its saved values. On a phone it opens on the outcome step, with the summary showing the saved answers.
  - Save changes updates the episode in place and keeps its id. The teacher returns to the Student page with the notice "Changes saved for <label> · <setting> · <just before> · <outcome> · <time>", or "Changes kept for this session. Download the log before closing. · …" when the save failed.
  - If the episode no longer exists (for example, deleted in another window), saving says "That episode is no longer in this log." and nothing is written.
- **After saving a new episode** the teacher stays on the Record screen.
  - The form is cleared and the time is unstamped.
  - The status line shows the original's "Saved for <label> · <setting> · <just before> · <outcome> · <time>", or "Added for this session. Download the log before closing. · …" when the save failed.
  - A link back to the student is shown.
  - Outcome text is the original's: "Hit", "Used skill: <skill>", "Hit + used skill: <skill>".
- **Commit semantics.**
  - Adding and updating an episode are non-destructive. On a failed save they are kept for the session, as the original keeps them.
  - Deleting an episode is destructive. It is refused on a failed save and memory is left unchanged.
- **Deleting a single episode** (new; the original cannot do it):
  - A "Delete episode" button in the danger-secondary style, on the edit screen only.
  - The confirmation dialog is titled "Delete this episode?" and its body shows the episode summary. Cancel takes initial focus and the confirm button uses the danger style.
  - On a failed save the dialog says "This browser could not save the change. No episode was deleted."
  - After a delete, the teacher returns to the Student page with the notice "Episode deleted."
- **What counts as an unsaved episode:**
  - New episode: any answer chosen, a skill chosen, Hit toggled on, or a time stamped.
  - Edit: any value different from the saved episode.
- **The unsaved-episode guard:**
  - In-app navigation, including the browser's Back button, opens a dialog with "Keep recording" (initial focus) and "Discard episode". The original's alert blocked without offering to discard; a dialog with both choices is the conventional form.
  - While a draft exists, a `beforeunload` handler triggers the browser's own leave prompt on reload or close.
  - Saving, Clear episode, Cancel edit, and Discard episode end the draft.
- **Episode table:**
  - Sorted by the episode's date and time, newest first. Ties go to the newest entered first. Back-dated entries therefore land in place, unlike the original's entry order.
  - Columns: when, what was happening, what happened just before, and what the student did (the outcome text above), plus Edit.
  - It is built on `ResponsiveList`: a table on a computer, rows on a phone.
  - Every episode is shown; there is no paging.
  - The Edit control's accessible name includes the episode's time, as in the original's "Edit incident from <time>", now "Edit episode from <time>".
- **Storage status** shows on the Record screen, after the form, per `docs/ui.md`.
- **Proof:**
  - At 390×664, every phone step's choices and its primary action are fully visible without scrolling.
  - A new episode takes at most 5 taps: setting, just before, Hit or Used a skill (+ the skill pick), Save. Hit plus a skill adds one tap.
  - Screenshots at 390px and 1280px are for the lead, not pixel diffs.
  - axe-core fails the run on any violation on the new screens and dialogs.
