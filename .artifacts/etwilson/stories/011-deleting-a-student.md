---
id: STR-011
title: Deleting a student
epic: EPIC-003
status: specced
priority: medium
created: 2026-11-30
---

## Goal

Let a teacher delete a student, with confirmation and an offer to download the log first, using the original's wording. Deleting a student is refused, never half-applied, when the change cannot be saved.

---

## Scope

### In
- **Domain.** A `removeStudent(id)` operation on `StudentLog`.
  - It is destructive: it is refused when the save fails, and the in-memory data stays unchanged.
  - It is refused with `student-not-found` for an unknown id.
- **Delete dialog,** reached from a "Delete" item in the row's "More" menu and from the Student page's management area. It has:
  - the original's title, body text, and buttons
  - "Download log for Excel" first, hidden when the student has no entries, using STR-010's download action
  - Cancel, focused by default
- **On a successful delete:**
  - the dialog closes
  - the teacher is on the students list, or the empty state if none remain, with the message "<label> was deleted."
  - focus moves to a sensible place (the list, or the empty state's heading)
- **On a refused delete:** the dialog stays open and says "This browser could not save the change. No student was deleted."
- **E2E coverage:**
  - delete from the row and from the Student page
  - an axe check and screenshots of the dialog

### Out
- Deleting a single episode (the "Recording in seconds" theme)
- Undo
- Deleting several students at once

---

## Acceptance Criteria

- [ ] **Domain (unit tested).**
  - `removeStudent` on a saving log removes the student and saves.
  - When the save fails, it returns refused `save-failed` and the students are unchanged.
  - An unknown id returns refused `student-not-found`.
- [ ] **Dialog text.** The dialog title is "Delete <label>?". The body reads "This permanently removes <label> and <N saved entries> from Safe Hands Log. To keep a copy, click Download log for Excel first. Any copies you already downloaded will stay on your device." where:
  - the count reads "1 saved entry" or "N saved entries"
  - the "To keep a copy…" sentence is omitted when there are no entries
- [ ] **Buttons.**
  - Cancel is focused when the dialog opens, and closes it with nothing changed.
  - Escape does the same.
- [ ] **Download first.**
  - "Download log for Excel" is shown only when the student has entries.
  - It downloads the student's CSV, with STR-010's "Saved as…" message, and leaves the dialog open.
- [ ] **Confirming.** The confirm button reads "Delete <label>". Confirming removes the student. The teacher then sees the students list, or the empty state if none remain, with "<label> was deleted."
- [ ] **From the Student page.** Deleting from the Student page ends on the students list. Pressing Back afterwards does not show a page for the deleted student; it lands on the students list.
- [ ] **Refused delete.** When storage cannot save, confirming shows "This browser could not save the change. No student was deleted." The dialog stays open and the student remains.
- [ ] **Accessibility.** The delete dialog passes the axe check at 390px and 1280px, and screenshots are saved.

---

## Context & Decisions

- **Wording and behaviour come from the original** (`reference/No-Hitting-Log.html`, the delete-dialog handlers): title, body text, the hidden download button with 0 entries, Cancel autofocused, the refused-save message, and "<label> was deleted.".
- **Refusing on a failed save** is EPIC-002's rule. A change that would destroy data if its save failed is refused rather than applied in memory only. `StudentLog.commit(..., 'destructive')` already implements it; `removeStudent` uses it.
- **Delete is on both the row and the Student page.** The lead decided this, because the Student page holds everything for that student.
- **The download button inside the dialog** hides with 0 entries, as in the original. Download elsewhere (STR-010) stays available for empty students. The lead decided both.
- **Back after a delete** goes to the students list. STR-008 already sends a missing student id to the list.

---

## Dependencies

- **Depends on:** STR-007 (dialog), STR-008 (row "More" menu, Student page management area, e2e harness), STR-010 (download action reused in the dialog)
- **Blocks:** none

---

## Notes

- **Shared files.** This story, STR-009, and STR-010 all add to the student row's "More" menu and to the Student page's management area. Declare those files in the spec's scope files so the executor serializes the stories where they overlap.
- **Where the domain change goes.** `removeStudent` goes in `src/lib/domain/student-log.ts` beside `addStudent` and `replaceStudent`, unit tested in `student-log.test.ts`. Extend the existing describe blocks rather than adding parallel ones.
- **Simulating a failed save.** Use the in-memory store in `src/lib/domain/testing/memory-store.ts` to make saves fail.
