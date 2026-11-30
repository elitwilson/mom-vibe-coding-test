---
id: STR-014
title: Episode table, editing and deleting an episode
epic: EPIC-004
status: specced
priority: high
created: 2026-11-30
---

## Goal

The Student page shows that student's saved episodes, newest first, and a teacher can correct or remove a mistaken entry. Without this, a wrong entry is a trap, and a back-dated one is invisible.

---

## Scope

### In
- **Episode table** in the Student page's main content area, built on `ResponsiveList`:
  - columns for when, what was happening, what happened just before, and what the student did
  - an Edit action on each row
  - an empty state when the student has no episodes
- **Route `#/students/<id>/episodes/<episodeId>`** with its `Route` variant, `parseHash` and `hrefFor` cases, and an `App.svelte` branch.
  - An unknown student redirects home.
  - An unknown episode for a known student redirects to that student's page.
  - Document title: "Edit episode for <label> – Safe Hands Log".
- **Record screen in edit mode:**
  - it opens filled with the saved values
  - on a phone it opens on the outcome step, with the summary showing the saved answers
  - "Save changes" and "Cancel edit" replace "Save episode" and "Clear episode"
  - a recorded skill no longer on the student's list shows as selected in the skill dialog
- **After saving an edit:** the teacher returns to the Student page with the result notice. Handles the case where the episode is gone.
- **Delete episode:** a button on the edit screen with a confirmation dialog, and the outcomes for success and refusal.
- **E2E coverage:** screenshots and axe checks of the Student page with episodes, the empty state, the edit screen (phone and desktop), and the delete dialog.

### Out
- A Delete action on table rows.
- The unsaved-episode guard (STR-015).
- Paging or filtering.

---

## Acceptance Criteria

- [ ] **Table contents.** The Student page lists every episode of that student, ordered by STR-012's rule.
  - Each row shows the formatted date and time, the setting, the just-before answer, and the outcome text.
  - Below 48rem the rows render as a list; from 48rem up, as a table.
- [ ] **Empty state.** With no episodes, the main area says the student has no episodes yet, in place of an empty table.
- [ ] **Edit control.** Each row's Edit control has the accessible name "Edit episode from <formatted time>" and opens `#/students/<id>/episodes/<episodeId>`.
- [ ] **Opening an edit.**
  - The edit screen shows the episode's setting, just-before answer, Hit, skill and time.
  - The time line shows the saved time and Change time, already stamped.
  - On a phone it opens on the outcome step, with the summary showing the saved setting and just-before answer.
- [ ] **Edit buttons.** The buttons read "Save changes" and "Cancel edit".
  - Save changes is enabled only when the edited episode is complete.
  - Cancel edit returns to the Student page and writes nothing.
- [ ] **Saving changes.**
  - Save changes updates the episode through `updateEpisode`, keeping its id.
  - It navigates to the Student page with the notice "Changes saved for <label> · <summary>", or the kept-for-session message.
  - The table reflects the change, in its new sort position if the time changed.
- [ ] **Episode gone.** If the episode no longer exists when Save changes is pressed (for example, deleted in another window), the screen says "That episode is no longer in this log." and nothing is written.
- [ ] **A recorded skill that is no longer current.**
  - When editing an episode whose skill wording is not among the student's current skills, the Used a skill button shows that wording.
  - The skill dialog lists it as the selected choice alongside the current skills.
  - Saving without changing the skill keeps the recorded wording exactly.
- [ ] **Delete button.** The edit screen has a "Delete episode" button in the danger-secondary style. It opens a dialog titled "Delete this episode?" whose body shows the episode summary.
  - Cancel takes initial focus. The confirm button uses the danger style.
  - Cancel closes the dialog and changes nothing.
- [ ] **Delete outcomes.**
  - Confirming deletes through `deleteEpisode` and navigates to the Student page with the notice "Episode deleted." The row is gone.
  - When the save fails, the dialog shows "This browser could not save the change. No episode was deleted." and the episode remains.
- [ ] **Accessibility.** axe reports no violations on the Student page with episodes, its empty state, the edit screen at both widths, and the delete dialog.

---

## Context & Decisions

- **One Record screen for both modes.** Edit mode extends the Record screen built in STR-013; it is not a second screen. The epic says editing uses the same screen.
- **Delete lives only on the edit screen.** It keeps the table rows to one action, and the summary in the dialog says what is being deleted (lead decision).
- **Cross-screen results go through notices.** The edit and delete results appear on the Student page, so they go through the shell's `notices` store (`notices.show` before navigating), per `docs/ui.md`. "That episode is no longer in this log." stays on the edit screen's status line.
- **Destructive dialog conventions** from `docs/ui.md` apply: `data-initial-focus` on Cancel, the danger `Button` to confirm.
- **Empty-state wording is new;** the original has none. Keep it short and in the original's plain register (for example, "No episodes recorded for <label> yet."). The architect fixes the exact text.
- **Use STR-012's pieces:** `updateEpisode`, `deleteEpisode`, the draft-from-episode conversion, change detection, the messages, and the table order. Use the existing `formatLocalDateTime`.

---

## Dependencies

- **Depends on:** STR-012 (operations, messages, order), STR-013 (Record screen, routes pattern, `StudentScreen` primary action)
- **Blocks:** STR-015 (guards edit mode too)

---

## Notes

- **Files this story shares with other stories.** Declare them in `scope_files`.
  - `src/lib/navigation/routes.ts` and `routes.test.ts` (also STR-013)
  - `src/App.svelte` (also STR-013)
  - `src/lib/screens/StudentScreen.svelte` (STR-013 added the primary action; this story fills the main content area)
  - the Record screen component(s) from STR-013 (STR-015 later adds the guard)
  - `docs/ui.md` (add the edit route)
- **Editing the frame.** `StudentPageFrame.svelte` should not need changes; its `children` area is the main content slot.
- **Route matching.** The existing `STUDENT_HASH` regex in `routes.ts` matches only `/students/<id>` and `/skills`. Extend it carefully so `/record` (STR-013) and `/episodes/<episodeId>` both parse and round-trip.
