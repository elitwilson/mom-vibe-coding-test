---
id: EPIC-002
title: Records that survive
status: ready
created: 2026-11-30
---

## Goal
Give the app a durable record of each student's log. Entries persist on the device between sessions. The app knows, and can say plainly, when they are not being saved. A student's full log downloads as a spreadsheet-safe CSV that restores completely. Browser storage is treated as losable and the CSV is the durable copy, so this epic is what lets a teacher who loses their browser data get their students back (O3). It also defines the stored data model that every later theme builds on.

---

## Scope In
- The stored data model for students and episodes, with a schema version
- A storage layer over `localStorage` behind one storage interface, with synchronous saves whose success or failure is reported on the save that failed
- A best-effort `navigator.storage.persist()` request
- The saving/not-saving status as domain state, carrying over the original's behavior when storage cannot be read or written
- Detecting changes made by another window of the app, reloading the in-memory data, and exposing that as domain state
- CSV export of one student's full log as a pure function, plus the download filename
- CSV import of one student's log as a pure function, with validation and plain-language error messages
- Restore decision logic that returns an outcome for an imported log against the students already stored
- One small, reusable status component that shows the storage status in the original's wording
- Integration tests that prove the outcome without a screen:
  - save, reload storage, read back
  - export, import, deep-equal round trip, including hostile text (formula-like text, quotes, commas, line breaks, non-ASCII)

## Scope Out
- Screens, buttons, file pickers, dialogs, navigation, and any temporary or demo screen. Download and restore controls are placed on the students list by "A place for everything".
- Wording that tells the teacher where a downloaded file went. It belongs with the download button in the next theme.
- Per-action feedback text such as "Saved for X" or "Added for this session". The screens that perform those actions own it, using the save result this epic returns.
- Merging an imported log into an existing student
- Downloading the raw stored data when it cannot be read
- A separate CSV reader for the report. Logs from another device reach the report by being restored first, so this epic's import is the only CSV reader.
- Reading the original's stored data or CSV format
- Students, skills and episodes as user-facing features (adding, editing, deleting from screens). Later themes call this epic's model and storage to build them.

---

## Key Decisions
- **Domain layer only, plus one status component.** Everything except the status component lives in `src/lib/domain/` as plain TypeScript under the layering rule. The outcome is proven by integration tests, not by a screen.
- **Data model.**
  - **Student:**
    - a stable id, distinct from the label, so a label can be renamed without breaking restore matching
    - a label, unique among students without regard to case, as in the original
    - one to four skills
    - an episode description
    - episodes
  - **Episode:**
    - a stable id, needed for editing and for deleting a single episode
    - setting and "what happened just before", stored as codes
    - `hit`
    - the skill wording as recorded, so saved episodes keep it when skills are later renamed or removed
    - a local wall-clock date and time with no time zone, as in the original
  - **Dropped from the original:** `activeIndex`, replaced by the students list, and `teachingSkillsSaved`, because skills are always saved explicitly in the rebuild. No other fields are planned.
- **Schema version.** The stored record carries a version number so later themes can migrate it.
- **Storage is `localStorage`.** It holds one versioned record behind one storage interface. Saves are synchronous so that a failure is known on the save that failed. IndexedDB was ruled out: it makes every save asynchronous and gains nothing at this data size. `navigator.storage.persist()` is requested best-effort, and a refusal changes no behavior.
- **When storage fails, the original's behavior carries over:**
  - If stored data cannot be read, or a write fails, the app keeps working in memory for the session, and the status becomes "not being saved".
  - The app never writes over stored data it could not read.
  - A change that would destroy data if its save failed, such as deleting a student, is refused rather than applied in memory only.
- **Status wording comes from the original:**
  - "Entries are stored in this browser. Reopen the same file to see them."
  - "This browser could not save entries on this device. Download each log before closing."
- **Other windows are detected, not ignored.** On a `storage` event from another window, the in-memory data reloads from storage and an "updated from another window" state is exposed for the UI to show later. Saves are immediate, so the reload loses nothing. Ignoring this was ruled out because a silent cross-tab wipe is exactly the loss this theme exists to prevent.
- **CSV safety rules come from the original:**
  - a byte-order mark
  - CRLF line endings
  - every cell quoted, with embedded quotes doubled
  - a leading `'` on any cell whose text starts (after whitespace) with `=`, `+`, `@` or `-`, removed again on import
- **CSV columns.**
  - Readable columns come first and read like the original: Date, Day, Time, Setting, What happened just before, Hit, Replacement skill, Student label, Skill 1, Skill 2, Skill 3, Skill 4, Episode description.
  - The machine-oriented columns come last: Student id, Episode id.
  - Skills are four columns, not JSON.
  - "Student code" becomes "Student label".
  - Student-level fields repeat on every row, so the file is one flat table in Excel.
- **A student with no episodes can be exported.** The file has one row with the episode cells empty, so the label, skills and description can still be restored.
- **Download filename** is `Safe-Hands-Log-<label>-<YYYY-MM-DD>.csv`, with the label made safe for filenames as in the original.
- **Import is strict.**
  - Checks follow the original's parser: the header, each row's dates and times, the codes, a single student per file, and the skills.
  - Error messages are plain language, worded after the original's ("Choose a log downloaded from Safe Hands Log.", "Check row N of the downloaded log.").
  - A file this app produced always imports to exactly what was exported.
- **Restore returns an outcome and changes nothing by itself:**
  - The file's student id matches a stored student: the outcome is replace, which needs explicit confirmation before it is applied.
  - No id matches, but the label matches a stored student's (ignoring case): the outcome is a conflict that asks for a different label.
  - Neither matches: the outcome is restore as a new student, which needs no confirmation.
  
  The UI that acts on these outcomes is built by "A place for everything".
- **No merging.** Merging raises questions with no good answers, such as what to do when the file and the device have different skills, and data safety is served by replace-with-confirmation.
