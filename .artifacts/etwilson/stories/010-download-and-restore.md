---
id: STR-010
title: Download and restore
epic: EPIC-003
status: specced
priority: high
created: 2026-11-30
---

## Goal

Give the teacher the controls for EPIC-002's CSV copy. They can download a student's log, and be told where it went, from the students list or the Student page. They can restore a student from a downloaded file on the students list. Restoring never overwrites a student's entries without explicit confirmation. This is what makes "a teacher who loses their browser data gets their students back" usable.

---

## Scope

### In
- **Download.**
  - From a "Download log for Excel (.csv)" item in the row's "More" menu, and from the Student page's management area.
  - It triggers a browser download of `exportStudentCsv(student)` named `studentCsvFilename(label)`.
  - It is available even when the student has no episodes.
- **Where the file went.** After a download, the screen shows: "Saved as <filename>. Your browser usually puts downloads in your Downloads folder."
- **Restore** from a "Restore from a downloaded file" action on the home screen.
  - A file picker for `.csv` files.
  - It reads the file, imports it with `importStudentCsv`, decides with `decideRestore`, and applies with `applyRestore`.
- **Restore outcomes in the UI:**
  - **new student:** added without asking, then a result message
  - **replace:** a confirmation dialog naming the student and stating that their entries on this device will be replaced. Nothing changes unless confirmed.
  - **label conflict:** a dialog asking for a different label. It reuses the add-student label rules and the "Enter a different student label." message, then restores under that label.
  - **import error:** EPIC-002's plain-language message shown on the home screen, with nothing changed
- **Restore results** reported in plain language for saved, kept-for-session, and refused (save failed).
- **E2E coverage:**
  - a download over `file://` producing the expected filename and content
  - restore of a new student, a replace, and a conflict
  - an axe check and screenshots of the restore dialogs

### Out
- Merging an imported log into an existing student
- Download from inside the delete dialog (STR-011, which reuses this story's download action)
- Guide wording about downloads (the guides theme)
- Restoring several students from one file. EPIC-002's import is one student per file.

---

## Acceptance Criteria

- [ ] **Download.** Choosing Download from a row's "More" menu, or from the Student page, downloads a file named `Safe-Hands-Log-<safe label>-<YYYY-MM-DD>.csv` whose content equals `exportStudentCsv` for that student.
- [ ] **Empty students.** A student with no episodes can be downloaded. The file holds their label, skills, and episode description.
- [ ] **Where the file went.** After a download, the screen shows "Saved as <filename>. Your browser usually puts downloads in your Downloads folder.", announced to screen readers.
- [ ] **Restoring a new student.** Restoring a valid file whose student id and label match no stored student adds that student, without a confirmation step, with all episodes, skills, and description intact. They then appear in the list.
- [ ] **Replace confirmation.** Restoring a file whose student id matches a stored student opens a confirmation dialog.
  - Cancelling changes nothing.
  - Confirming replaces that student with the file's contents.
- [ ] **Label conflict.** Restoring a file whose label matches a different stored student (ignoring case) asks for a different label.
  - A valid new label restores the student under it.
  - An empty or clashing label shows "Enter a different student label."
  - Cancelling changes nothing.
- [ ] **Bad files.** Restoring a file that is not a valid Safe Hands Log CSV shows the import's plain-language error (for example "Choose a log downloaded from Safe Hands Log." or "Check row N of the downloaded log."), and nothing changes.
- [ ] **Save failures.**
  - A replace whose save fails is refused, with a plain message saying nothing was changed.
  - A new-student restore in session-only mode says the student was added for this session.
- [ ] **Accessibility.** The restore confirmation and label dialogs pass the axe check at 390px and 1280px, and screenshots are saved.

---

## Context & Decisions

- **The domain is done.** All CSV and restore logic exists from EPIC-002 (`src/lib/domain/csv.ts`, `restore.ts`). This story adds only UI and the browser download trigger, with no new restore rules.
- **Download for empty students** goes beyond the original, which disables download with no entries. EPIC-003 allows it, because the file keeps the label and skills for restore.
- **The "Saved as…" wording** was accepted by the lead. The browser decides the actual location, hence "usually". The guides theme may refine it.
- **Download trigger.** It follows the original's `downloadStudentLog`: a Blob, an object URL, a temporary `<a download>`, then revoking the URL. It is a small UI utility, kept out of `src/lib/domain/`.
- **Replace wording** is new, because the original has no restore. Write it in the original's plain register: name the student, and say that their entries on this device will be replaced by the file's.
- **Session-only mode.** The original's "added" / "added for this session" pattern applies to restore results too.
- **Single entry point.** Restore lives only on the home screen (design brief: "Adding a student happens here. So does restoring a student").

---

## Dependencies

- **Depends on:** STR-007 (dialog, button), STR-008 (home screen, row "More" menu, Student page management area, e2e harness), STR-009 (label rules in the domain, reused by the label-clash dialog — added by the lead at planning)
- **Blocks:** STR-011 (the delete dialog reuses this story's download action)

---

## Notes

- **Shared files.** This story, STR-009, and STR-011 all add to the student row's "More" menu and to the Student page's management area. Declare those files in the spec's scope files so the executor serializes the stories where they overlap.
- **The label-conflict dialog reuses STR-009's label rules.** If the stories run in parallel, put the shared label validation in `src/lib/domain/` and coordinate through the scope files.
- **Testing downloads.** Playwright's `download` event works for `file://` pages. Use the downloaded file's text to check the content.
- **Restoring for real.** E2E restore can set a file on the file input with `setInputFiles`.
