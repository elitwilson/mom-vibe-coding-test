# What the original apps did, and where it is now

This document checks the rebuilt Safe Hands Log against the two original apps, `No-Hitting-Log.html` (the recording app) and `No-Hitting-Report.html` (the report). Every behavior, wording group, rule, and control in the originals gets one row and one verdict.

**What the verdicts mean**

- `present`: the rebuild does the same thing. "In the rebuild" says where.
- `moved`: the same job now lives on a different screen, where the design brief puts it.
- `changed-for-a-recorded-reason`: the rebuild does it differently, and the Reason column points to where that choice was written down (a section of `docs/design-brief.md`, or a dated heading in `.artifacts/etwilson/lead-decisions.md`), or says why in a sentence.
- `missing`: the original did this and the rebuild does not, and no one recorded a reason. Each of these is listed again under Missing at the end.

**How to read "In the rebuild".** It names a file under `src/`, and sometimes the part of it that does the work. Whenever a row says a label changed because "incident" became "episode", the brief's Words section is the reason: the unit a teacher records is an episode, everywhere.

Rows are grouped by topic. Where a row describes a wording group, it lists the strings it covers.

## The recording app (No-Hitting-Log.html)

### Page and student switching

| Behavior | Verdict | In the rebuild | Reason |
| --- | --- | --- | --- |
| Page header "Safe Hands Log" with the subtitle "Incident log", and the tab title "Safe Hands Log — Incident Log" | changed-for-a-recorded-reason | `src/App.svelte` (header and `document.title`) | design brief: `Words`. Each screen now carries its own title ("Students", "Record an episode for X", and so on), so there is no shared subtitle. |
| One phone-width column in green, the report in a separate navy and cream style | changed-for-a-recorded-reason | `src/app.css`, `src/lib/components/` | design brief: `Appearance` and design brief: `Phone and computer` |
| "Logging for" student drop-down that switches the student the page works on | moved | `src/lib/screens/StudentsScreen.svelte` | design brief: `Student — one student's page`. "There is no student switcher inside it; to work with another student, the teacher goes back to the list." |
| The open student is remembered with the data and reopened next time | changed-for-a-recorded-reason | `src/lib/navigation/routes.ts` | lead decisions: `2026-12-01 — original behavior inventory` (the bullet on the remembered student) |
| Choosing another student while an entry is half-filled is refused with an alert ("Save or clear the current incident before switching students."); editing a saved entry while one is half-filled is refused too ("Save or clear the current incident before editing a saved incident.") | changed-for-a-recorded-reason | `src/lib/screens/RecordScreen.svelte`, `src/lib/screens/UnsavedEpisodeDialog.svelte` | lead decisions: `2026-12-01 — original behavior inventory` (the bullet on the two alerts) and lead decisions: `2026-11-30 — epic drafting, "Recording in seconds"` (the guard is a dialog plus a warning when closing the tab) |
| Empty state: "No students in this log. You can leave it empty or open Manage students and skills when you're ready to add a student." | changed-for-a-recorded-reason | `src/lib/screens/StudentsScreen.svelte` | design brief: `Students — the home screen` (the empty screen explains the app in a sentence and offers one obvious action) and lead decisions: `2026-11-30 — epic drafting, "A place for everything"` (the empty-state sentence) |
| Every wording group that said "incident": the buttons "Save incident" and "Clear incident", the field label "Incident date and time", the lines "Editing a saved incident for X.", "That incident is no longer in this log.", the button label "Edit incident from <date>", and "Incident details" in the report | changed-for-a-recorded-reason | `src/lib/screens/RecordScreen.svelte`, `src/lib/screens/RecordTimeLine.svelte`, `src/lib/screens/StudentScreen.svelte`, `src/lib/domain/episode-text.ts` | design brief: `Words`. The rebuild's equivalents are "Save episode", "Clear episode", "Episode date and time", "Edit episode for X" (the screen title), "That episode is no longer in this log.", and "Edit episode from <date>". |

### Recording an episode

| Behavior | Verdict | In the rebuild | Reason |
| --- | --- | --- | --- |
| "What was happening?" with the nine settings (Arrival, Whole-group instruction, Independent work, Small group, Partner / group work, Hallway / transition, Centers / free play, Recess, Lunch) | present | `src/lib/screens/RecordScreen.svelte` (`settingOptions`), `src/lib/domain/model.ts` (`SETTING_LABELS`) | |
| "What happened just before?" with six peer choices and the adult-direction choice kept apart below them | present | `src/lib/screens/RecordScreen.svelte` (`peerOptions`, `adultOptions`), `src/lib/domain/model.ts` (`JUST_BEFORE_LABELS`) | |
| "What did the student do?" with a Hit checkbox and a "Used a skill" button that shows the chosen skill and reads as pressed once one is chosen | present | `src/lib/screens/RecordOutcome.svelte` | |
| Hit and a skill can both be chosen for one entry | present | `src/lib/screens/RecordOutcome.svelte`, `src/lib/domain/episode-draft.ts` (`setHit`, `chooseSkill`) | |
| All three questions on one page | changed-for-a-recorded-reason | `src/lib/screens/RecordSteps.svelte`, `src/lib/screens/RecordScreen.svelte` | lead decisions: `2026-11-30 — epic drafting, "Recording in seconds"` (on a phone one question shows at a time; on a computer all three show at once) and design brief: `Record an episode` |
| Skill dialog: "Which skill did the student use?" listing this student's skills, with Cancel | present | `src/lib/screens/SkillDialog.svelte` | |
| Clear skill in the dialog, shown only while a skill is chosen | present | `src/lib/screens/SkillDialog.svelte` | |
| Time fills in on the first tap of a setting or a just-before choice (not on Hit or a skill); until then the line says "Time fills in on your first tap" | present | `src/lib/domain/episode-draft.ts` (`chooseSetting`, `chooseJustBefore`), `src/lib/screens/RecordTimeLine.svelte` | |
| The stamped time is shown as, for example, "Fri, Nov 20, 10:41 AM" | changed-for-a-recorded-reason | `src/lib/domain/student-summary.ts` (`formatLocalDateTime`) | lead decisions: `2026-12-01 — epic drafting, "A report a family can act on"` (dates and times are shown with the app's own localized formatter, which prints the date and time without the weekday). |
| Change time opens a date and time field and becomes Done; Done closes it | present | `src/lib/screens/RecordTimeLine.svelte` | |
| The time can be set to the second (the field and the stored time carry seconds) | missing | | The rebuild keeps and shows time to the minute only; seconds cannot be entered or stored. |
| Save stays disabled until a setting, a just-before choice, a time, and Hit or a skill are all given | present | `src/lib/domain/episode-draft.ts` (`isDraftComplete`), `src/lib/screens/RecordScreen.svelte` | |
| Saving shows "Saved for X · setting · just before · outcome · date", clears the form, and stays on the page | present | `src/lib/domain/episode-text.ts` (`episodeResultMessage`), `src/lib/screens/RecordScreen.svelte` | |
| When the browser cannot save: "Added for this session. Download the log before closing. · …" | present | `src/lib/domain/episode-text.ts` (`episodeResultMessage`) | |
| The previous result line goes away when the next entry's time is first stamped | present | `src/lib/screens/RecordScreen.svelte` (`afterStamp`) | |
| Clear incident empties the whole form, the time, and the message, without asking | present | `src/lib/screens/RecordScreen.svelte` (`clear`, `resetForm`) | |
| Outcome text in the entry list and the saved line: "Hit", "Used skill: X", "Hit + used skill: X" | present | `src/lib/domain/episode-text.ts` (`outcomeText`) | |

### Entries list and editing

| Behavior | Verdict | In the rebuild | Reason |
| --- | --- | --- | --- |
| The "Student log" section: a summary "X log (n)" over a list of entries, each "setting · just before · outcome" with its date, newest entry first by the order entered | changed-for-a-recorded-reason | `src/lib/screens/StudentScreen.svelte` (episodes table), `src/lib/domain/episode-order.ts` | lead decisions: `2026-11-30 — epic drafting, "Recording in seconds"` (sorted by episode time, newest first) and design brief: `Student — one student's page` |
| The entry list's dates show the weekday, for example "Fri, Nov 20, 10:41 AM" | changed-for-a-recorded-reason | `src/lib/screens/StudentScreen.svelte` | lead decisions: `2026-12-01 — epic drafting, "A report a family can act on"` (localized dates; see the time row above) |
| An Edit button on every entry fills the form with that entry's answers, skill, and time | present | `src/lib/screens/StudentScreen.svelte` (Edit link), `src/lib/screens/RecordScreen.svelte` (`episode`), `src/lib/domain/episode-draft.ts` (`draftFromEpisode`) | |
| Edit opens the time field straight away with the cursor in it | missing | | The edit screen opens with the time field closed; the teacher must press Change time first. |
| Saving an edit replaces that entry in its place and keeps the same entry | present | `src/lib/domain/student-log.ts` (`updateEpisode`) | |
| After saving an edit the page stays put with "Changes saved for X · …" | changed-for-a-recorded-reason | `src/lib/screens/RecordScreen.svelte` (`save`, `leave`) | lead decisions: `2026-11-30 — epic drafting, "Recording in seconds"` (after an edit, return to the Student page with a notice) |
| Saving an edit when the browser cannot save: "Changes kept for this session. Download the log before closing. · …" | present | `src/lib/domain/episode-text.ts` (`episodeResultMessage`) | |
| Saving an edit of an entry that has since been removed says so and saves nothing | present | `src/lib/domain/episode-text.ts` (`EPISODE_NOT_FOUND_MESSAGE`), `src/lib/screens/RecordScreen.svelte` | |
| Cancel edit abandons the changes and leaves the form where it was | changed-for-a-recorded-reason | `src/lib/screens/RecordScreen.svelte` (`leave`) | lead decisions: `2026-12-01 — original behavior inventory` (the bullet on Cancel edit) |
| An unsaved entry is guarded: the original blocks editing or switching with an alert | changed-for-a-recorded-reason | `src/lib/screens/UnsavedEpisodeDialog.svelte`, `src/lib/screens/RecordScreen.svelte` | lead decisions: `2026-11-30 — epic drafting, "Recording in seconds"` (the guard is a dialog plus a warning when closing or reloading the page) |

### Students

| Behavior | Verdict | In the rebuild | Reason |
| --- | --- | --- | --- |
| "New student label" field, required, at most 24 characters, placeholder "Student A", with an "Add student" button, inside the collapsed "Manage students and skills" section | moved | `src/lib/screens/AddStudentDialog.svelte`, `src/lib/screens/StudentsScreen.svelte` | design brief: `Students — the home screen` ("Adding a student happens here") |
| A label that is empty or equals another student's label, ignoring capitals, is refused with "Enter a different student label." | present | `src/lib/domain/student-label.ts` (`checkStudentLabel`), `src/lib/screens/AddStudentDialog.svelte` | |
| After adding: "X added." or "X added for this session." | present | `src/lib/screens/StudentsScreen.svelte` (`onadded`) | |
| After adding, the new student is selected and the page stays where it was | changed-for-a-recorded-reason | `src/lib/screens/StudentsScreen.svelte` (`onadded`) | lead decisions: `2026-11-30 — epic drafting, "A place for everything"` (after adding a student, land on their Skills screen) |
| A new student starts with the skills Use words, Take deep breaths, Walk away, Ask for help, and the default episode description | present | `src/lib/domain/student-setup.ts` (`createNewStudent`, `DEFAULT_SKILLS`), `src/lib/domain/model.ts` (`DEFAULT_EPISODE_DESCRIPTION`) | |
| Delete student button, in the collapsed management section | moved | `src/lib/screens/StudentsScreen.svelte` (row More menu), `src/lib/screens/StudentScreen.svelte` | design brief: `Skills, staff sheet, and data` and design brief: `Students — the home screen` |
| Delete dialog: title "Delete X?", the copy "This permanently removes X and n saved entries from Safe Hands Log." with "To keep a copy, click Download log for Excel first." only when there are entries, and "Any copies you already downloaded will stay on your device." | present | `src/lib/domain/delete-student-messages.ts`, `src/lib/screens/DeleteStudentDialog.svelte` | |
| Delete dialog buttons: Cancel (focused), "Download log for Excel" only when there are entries, and "Delete X" | present | `src/lib/screens/DeleteStudentDialog.svelte` | |
| Download-before-delete downloads that student's log and leaves the dialog open | present | `src/lib/screens/DeleteStudentDialog.svelte` (`download`) | |
| Delete when the browser cannot save: "This browser could not save the change. No student was deleted." and nothing is removed | present | `src/lib/domain/delete-student-messages.ts` (`DELETE_STUDENT_REFUSED`), `src/lib/domain/student-log.ts` (`removeStudent`) | |
| After a delete: "X was deleted.", the next student is shown, and focus moves to the list (or the empty message) | present | `src/lib/screens/StudentsScreen.svelte` (`onStudentDeleted`), `src/lib/domain/delete-student-messages.ts` | |

### Skills

| Behavior | Verdict | In the rebuild | Reason |
| --- | --- | --- | --- |
| "Replacement skills for X" owner line above the skills form | changed-for-a-recorded-reason | `src/lib/screens/SkillsScreen.svelte` (screen title) | lead decisions: `2026-12-01 — original behavior inventory` (the bullet on the owner lines) |
| The skills form, now its own screen, reached from the student | moved | `src/lib/screens/SkillsScreen.svelte` | design brief: `Skills, staff sheet, and data` |
| "Enter one to four skills the student is working on. Leave unused fields blank." | present | `src/lib/screens/SkillsScreen.svelte` | |
| Four fields labelled Skill 1 to Skill 4, each at most 40 characters | present | `src/lib/screens/SkillsScreen.svelte`, `src/lib/domain/student-setup.ts` (`MAX_SKILL_LENGTH`) | |
| The eight suggested skills offered in each field (Ask for help, Ask for a turn, Ask for a break, Say "Please stop", Say "I need space", Step away, Take three slow breaths, Show a help or break card) | present | `src/lib/domain/student-setup.ts` (`SUGGESTED_SKILLS`), `src/lib/screens/SkillsScreen.svelte` | |
| Skills are trimmed and blanks dropped; none left gives "Enter at least one skill."; two the same ignoring capitals gives "Give each skill a different name." | present | `src/lib/domain/student-setup.ts` (`checkSkills`), `src/lib/screens/SkillsScreen.svelte` | |
| The "Save skill labels" button; saving gives "Skill labels saved for X." or, when the browser cannot save, "Skill labels updated for this session." and the new skills apply right away | present | `src/lib/screens/SkillsScreen.svelte`, `src/lib/domain/student-log.ts` (`setSkills`) | |
| Entries already recorded keep the skill wording they were recorded with | present | `src/lib/domain/student-log.ts` (`setSkills`), `src/lib/domain/model.ts` (`Episode.skill`) | |

### Staff recording sheet

| Behavior | Verdict | In the rebuild | Reason |
| --- | --- | --- | --- |
| "Print a staff recording sheet" section, hidden until a student exists | moved | `src/lib/screens/StaffSheetScreen.svelte` | design brief: `Skills, staff sheet, and data` |
| Owner line "Recording sheet for X" | changed-for-a-recorded-reason | `src/lib/screens/StaffSheetScreen.svelte` (screen title) | lead decisions: `2026-12-01 — original behavior inventory` (the bullet on the owner lines) |
| "Setting or activity for this sheet (optional)", at most 60 characters, placeholder "Recess, lunch, art…" | present | `src/lib/screens/StaffSheetScreen.svelte`, `src/lib/domain/staff-sheet.ts` (`MAX_SHEET_SETTING_LENGTH`) | |
| That setting applies to this print only and is not saved | present | `src/lib/screens/StaffSheetScreen.svelte` | |
| "What counts as one episode?" editor, six rows, at most 650 characters, starting from the saved description or the default | present | `src/lib/screens/StaffSheetScreen.svelte`, `src/lib/domain/staff-sheet.ts` | |
| Save episode description: trimmed, empty becomes the default, "Episode description saved for X." or "Description updated for this session." | present | `src/lib/screens/StaffSheetScreen.svelte`, `src/lib/domain/student-log.ts` (`setEpisodeDescription`), `src/lib/domain/staff-sheet.ts` (`episodeDescriptionOrDefault`) | |
| Print staff sheet prints what is typed now, saved or not, plus the setting; if printing fails "Printing is unavailable in this browser." | present | `src/lib/screens/StaffSheetScreen.svelte` (`print`) | |
| The sheet: title "Safe Hands Log · Staff recording sheet"; a line with the student, "Date ____________" and the optional setting; "What counts as one episode?" and the description; the sentence about successful skill use; five boxes "Episode 1" to "Episode 5" each with "Time ____________" and "Staff initials ______"; three columns "What was happening?" and "What happened just before?" (each "Check one"), "What did the student do?" with Hit and "Used a skill" ("Check one if used") listing the student's skills | present | `src/lib/screens/StaffSheet.svelte`, `src/lib/domain/staff-sheet.ts` (`staffSheetHeaderLine`) | |
| Printed on letter paper, portrait, with 0.42 inch margins | present | `src/app.css` (`@page staff-sheet`) | |
| Printing hides the rest of the page and nothing shows on screen | changed-for-a-recorded-reason | `src/lib/screens/StaffSheetScreen.svelte` (preview region) | lead decisions: `2026-11-30 — epic drafting, "Recording without the app"` (the staff sheet is its own screen with an on-screen preview) |
| Old descriptions equal to the previous default text are swapped for the new default | changed-for-a-recorded-reason | `src/lib/domain/staff-sheet.ts` | lead decisions: `2026-11-30 — epic drafting, "Recording without the app"` (the `previousEpisodeDescription` migration was dropped) |

### Saving, storage, and the download

| Behavior | Verdict | In the rebuild | Reason |
| --- | --- | --- | --- |
| Storage statement "Entries are stored in this browser. Reopen the same file to see them." | moved | `src/lib/components/StorageStatus.svelte` | design brief: `Skills, staff sheet, and data` (the statement is visible wherever a teacher is entering data, not tucked into a history section) |
| Storage statement when saving fails: "This browser could not save entries on this device. Download each log before closing." | moved | `src/lib/components/StorageStatus.svelte` | design brief: `Skills, staff sheet, and data` |
| If the saved data cannot be read, or is not in the expected shape, at start-up the app works for this session only, and never writes over what it could not read | present | `src/lib/domain/student-log.ts` (`readLocked`), `src/lib/domain/storage.ts` (`load`) | |
| If a save fails the entry is kept for this session and the next save tries again | present | `src/lib/domain/student-log.ts` (`commit`) | |
| Where entries are stored, and in what format | changed-for-a-recorded-reason | `src/lib/domain/storage.ts` | The vision requires no compatibility with the original's stored data. lead decisions: `2026-11-30 — epic drafting, "Records that survive"`. |
| "Download <code> log for Excel (.csv)" button, switched off while the student has no entries | changed-for-a-recorded-reason | `src/lib/screens/StudentScreen.svelte`, `src/lib/screens/StudentsScreen.svelte`, `src/lib/domain/csv.ts` (`exportStudentCsv`) | lead decisions: `2026-11-30 — epic drafting, "Records that survive"` (a student with no episodes is still downloadable). The button's label drops the student's name because the page already names them (design brief: `Words`). |
| The note under the button: "The download includes recorded episodes and any teaching skills you've saved for this student." | missing | | The rebuild shows no note saying what the download contains. After a download it only says where the file went. |
| File is UTF-8 with a byte-order mark, rows end with CRLF, every cell is quoted, quotes inside a cell are doubled | present | `src/lib/domain/csv.ts` (`exportStudentCsv`, `csvCell`) | |
| A cell that starts with optional spaces and then =, +, @ or - gets an apostrophe in front so a spreadsheet does not run it | present | `src/lib/domain/csv.ts` (`csvCell`) | |
| The apostrophe guard also covers cells that start with apostrophes, so reading the file back gives the exact original text | changed-for-a-recorded-reason | `src/lib/domain/csv.ts` (`csvCell`, `undoFormulaGuard`) | lead decisions: `2026-11-30 — epic drafting, "Records that survive"` (fix the original's formula-prefix round-trip loss) |
| Columns: Date, Day, Time, Setting, What happened just before, Hit, Replacement skill, Student code, Teaching skills (a list of skills in one cell) | changed-for-a-recorded-reason | `src/lib/domain/csv.ts` (`CSV_COLUMNS`) | lead decisions: `2026-11-30 — epic drafting, "Records that survive"` ("Student code" becomes "Student label", then Skill 1 to 4, the episode description, and machine ids; the original left out the description and sometimes the skills) |
| Day is the full weekday name; Hit is Yes or No; Setting and just-before use the app's wording | present | `src/lib/domain/csv.ts` (`weekdayName`, `exportStudentCsv`) | |
| Time column written as hours, minutes, and seconds | missing | | Time is written to the minute only (see the time row under Recording an episode). |
| File name "No-Hitting-Log-<code>-<date>.csv" | changed-for-a-recorded-reason | `src/lib/domain/csv.ts` (`studentCsvFilename`) | design brief: `Words` ("Safe Hands Log" in filenames; the "No-Hitting" names are retired) and lead decisions: `2026-11-30 — epic drafting, "The one file"` |
| The download is a temporary link, nothing is sent anywhere | present | `src/lib/browser/download.ts` (`downloadFile`) | |
