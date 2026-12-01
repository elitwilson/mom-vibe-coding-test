# What the original apps did, and where it is now

**Verified against the release build** of commit `06545f0a9a4743585db2a7180255717c1aa440e6` on 2026-11-30: `pnpm release`, `pnpm type-check`, `pnpm lint`, `pnpm test` and `pnpm test:e2e` all passed, and the end-to-end tests ran against the same `Safe-Hands-Log.html` that is in the release folder.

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
| The stamped time is shown as, for example, "Fri, Nov 20, 10:41 AM" | present | `src/lib/domain/student-summary.ts` (`formatLocalDateTime`: short weekday, short month, day, year, time) | The year is also shown. |
| Change time opens a date and time field and becomes Done; Done closes it | present | `src/lib/screens/RecordTimeLine.svelte` | |
| The time can be set to the second (the field and the stored time carry seconds) | changed-for-a-recorded-reason | `src/lib/screens/RecordTimeLine.svelte` | lead decisions: `2026-12-01 — inventory findings (EPIC-009 audit)`. Time is kept and shown to the minute only. |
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
| The entry list's dates show the weekday, for example "Fri, Nov 20, 10:41 AM" | present | `src/lib/domain/student-summary.ts` (`formatLocalDateTime`), `src/lib/screens/StudentScreen.svelte` | The same formatter dates the Record screen's time line, the Students list, the delete-episode dialog and the saved message. |
| An Edit button on every entry fills the form with that entry's answers, skill, and time | present | `src/lib/screens/StudentScreen.svelte` (Edit link), `src/lib/screens/RecordScreen.svelte` (`episode`), `src/lib/domain/episode-draft.ts` (`draftFromEpisode`) | |
| Edit opens the time field straight away with the cursor in it | present | `src/lib/screens/RecordScreen.svelte` (`timeEditing`), `src/lib/screens/RecordTimeLine.svelte` | One deliberate difference: the field opens, but focus stays on the page heading (the app's navigation focus rule) instead of the original's `timeInput.focus()`. Change time still moves focus into the field. |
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
| The note under the button: "The download includes recorded episodes and any teaching skills you've saved for this student." | present | `src/lib/browser/download.ts` (`DOWNLOAD_CONTENTS_NOTE`), `src/lib/screens/StudentScreen.svelte`, `src/lib/screens/DeleteStudentDialog.svelte`, `src/lib/screens/StudentsScreen.svelte` | The wording also names the episode description from the staff recording sheet, which the rebuild's download includes. On the Students list the note follows the "Saved as ..." message. |
| File is UTF-8 with a byte-order mark, rows end with CRLF, every cell is quoted, quotes inside a cell are doubled | present | `src/lib/domain/csv.ts` (`exportStudentCsv`, `csvCell`) | |
| A cell that starts with optional spaces and then =, +, @ or - gets an apostrophe in front so a spreadsheet does not run it | present | `src/lib/domain/csv.ts` (`csvCell`) | |
| The apostrophe guard also covers cells that start with apostrophes, so reading the file back gives the exact original text | changed-for-a-recorded-reason | `src/lib/domain/csv.ts` (`csvCell`, `undoFormulaGuard`) | lead decisions: `2026-11-30 — epic drafting, "Records that survive"` (fix the original's formula-prefix round-trip loss) |
| Columns: Date, Day, Time, Setting, What happened just before, Hit, Replacement skill, Student code, Teaching skills (a list of skills in one cell) | changed-for-a-recorded-reason | `src/lib/domain/csv.ts` (`CSV_COLUMNS`) | lead decisions: `2026-11-30 — epic drafting, "Records that survive"` ("Student code" becomes "Student label", then Skill 1 to 4, the episode description, and machine ids; the original left out the description and sometimes the skills) |
| Day is the full weekday name; Hit is Yes or No; Setting and just-before use the app's wording | present | `src/lib/domain/csv.ts` (`weekdayName`, `exportStudentCsv`) | |
| Time column written as hours, minutes, and seconds | changed-for-a-recorded-reason | `src/lib/domain/csv.ts` (`exportStudentCsv`) | lead decisions: `2026-12-01 — inventory findings (EPIC-009 audit)`. Time is written to the minute only. |
| File name "No-Hitting-Log-<code>-<date>.csv" | changed-for-a-recorded-reason | `src/lib/domain/csv.ts` (`studentCsvFilename`) | design brief: `Words` ("Safe Hands Log" in filenames; the "No-Hitting" names are retired) and lead decisions: `2026-11-30 — epic drafting, "The one file"` |
| The download is a temporary link, nothing is sent anywhere | present | `src/lib/browser/download.ts` (`downloadFile`) | |

## The report (No-Hitting-Report.html)

### Opening a log

| Behavior | Verdict | In the rebuild | Reason |
| --- | --- | --- | --- |
| "Open a downloaded log (.csv)" file chooser at the top of the report | moved | `src/lib/screens/RestoreStudent.svelte` | design brief: `Report` ("A log recorded on another device reaches the report by being restored from its CSV file first") and design brief: `Students — the home screen` |
| The status "Opened <file name>" | changed-for-a-recorded-reason | `src/lib/screens/RestoreStudent.svelte`, `src/lib/domain/restore-messages.ts` | design brief: `Report`. The report no longer opens a file. Restoring says "X added." or "X restored from the downloaded file." |
| The report is built from the file that was just opened | changed-for-a-recorded-reason | `src/lib/screens/ReportScreen.svelte` | design brief: `Report` (the report is for one student and is built from that student's data on the device) |
| Wrong file: "Choose a log downloaded from Safe Hands Log." | present | `src/lib/domain/csv.ts` (`IMPORT_MESSAGES.notALog`), `src/lib/screens/RestoreStudent.svelte` | |
| Damaged file: "The downloaded log has a damaged row." and "The downloaded log has an unfinished row." | present | `src/lib/domain/csv.ts` (`IMPORT_MESSAGES`) | |
| Bad row: "Check row N of the downloaded log." | present | `src/lib/domain/csv.ts` (`checkRowMessage`) | |
| Several students in one file: "Choose a downloaded log for one student." | present | `src/lib/domain/csv.ts` (`IMPORT_MESSAGES.oneStudent`) | |
| "Check the Teaching skills column of the downloaded log." | changed-for-a-recorded-reason | `src/lib/domain/csv.ts` (`IMPORT_MESSAGES.skills`) | lead decisions: `2026-11-30 — epic drafting, "Records that survive"` (the skills are now Skill 1 to 4 columns, so the message names the skill columns) |
| "This log has no saved entries." for a file with no entries | changed-for-a-recorded-reason | `src/lib/domain/csv.ts` (`importStudentCsv`) | lead decisions: `2026-11-30 — epic drafting, "Records that survive"`. A download for a student with no entries still carries the student, so it restores; a file with no student rows at all is not a log. |
| Row checks: a real date, a time, a known setting and just-before choice, Hit is Yes or No, and a miss needs a skill | present | `src/lib/domain/csv.ts` (`importStudentCsv`) | |
| Reads quoted cells, doubled quotes, a leading byte-order mark, and CRLF, LF, or CR rows; reverses the apostrophe guard | present | `src/lib/domain/csv.ts` (`parseCsvRecords`, `undoFormulaGuard`) | |
| Files made by the original app (7, 8, or 9 columns) open in the report | changed-for-a-recorded-reason | `src/lib/domain/csv.ts` (`importStudentCsv`) | The vision requires no compatibility with the original's downloaded format, and the rebuild reads its own 15-column file. lead decisions: `2026-11-30 — epic drafting, "Records that survive"`. |
| "Try a pretend log" button | changed-for-a-recorded-reason | `src/lib/screens/StudentsScreen.svelte` ("See a sample report"), `src/App.svelte` | lead decisions: `2026-12-01 — epic drafting, "A report a family can act on"` (sample report link wording; the link shows only on the empty Students screen) and design brief: `Students — the home screen` |
| The pretend log: eight November entries, "Pretend student", the skills Ask for help, Walk away, Ask for a break, and the status "Showing a pretend log." | present | `src/lib/domain/sample-student.ts` (`SAMPLE_STUDENT`, `SAMPLE_STATUS`) | |
| Entries sorted oldest first when a log is opened | present | `src/lib/domain/report-categories.ts` (`sortEpisodesOldestFirst`) | |
| Opening a log clears the names, the comments, and both print options, and sets the dates to the first and last entry | present | `src/lib/screens/ReportScreen.svelte` (state starts fresh on each opening) | |
| A log with no entries is refused | changed-for-a-recorded-reason | `src/lib/screens/ReportScreen.svelte` | lead decisions: `2026-12-01 — epic drafting, "A report a family can act on"` (a student with no episodes opens to a message and a Record link) |

### Names, dates, and the report page

| Behavior | Verdict | In the rebuild | Reason |
| --- | --- | --- | --- |
| Optional First name and Last name fields; the summary heading is "<full name> · Summary"; with no names the student's label is used; the first name (or label) is used in the skills section | present | `src/lib/screens/ReportScreen.svelte`, `src/lib/domain/report-view.ts` (`reportNames`) | |
| Names are never stored | present | `src/lib/screens/ReportScreen.svelte` | |
| From and Through date fields; both ends included; a blank end means no limit | present | `src/lib/domain/report-range.ts` (`episodesInRange`) | |
| "Show all dates" sets From and Through to the first and last entry | present | `src/lib/screens/ReportScreen.svelte`, `src/lib/domain/report-range.ts` (`defaultRange`) | |
| Nothing in range: "No entries in this date range"; From after Through: "Choose an end date on or after the start date" | present | `src/lib/domain/report-range.ts` (`emptyRangeMessage`) | |
| Print report and Save printable copy are switched off when nothing is in range | present | `src/lib/screens/ReportScreen.svelte`, `src/lib/screens/report/ReportPaperControls.svelte` | |
| The dates line "<start> through <end>" shown as plain year-month-day text | changed-for-a-recorded-reason | `src/lib/screens/report/ReportSummary.svelte`, `src/lib/domain/report-range.ts` (`formatLocalDate`) | lead decisions: `2026-12-01 — epic drafting, "A report a family can act on"` (dates and times are localized) |
| Times in the entries table shown as 24-hour text | changed-for-a-recorded-reason | `src/lib/domain/report-figures.ts` (`entryRows`), `src/lib/domain/report-range.ts` (`formatLocalTime`) | lead decisions: `2026-12-01 — epic drafting, "A report a family can act on"` (dates and times are localized) |
| Page header "Safe Hands Log / Student report" and tab title "Safe Hands Log · Student report" on screen | changed-for-a-recorded-reason | `src/App.svelte`, `src/lib/screens/ReportScreen.svelte` | design brief: `Appearance` and design brief: `Report` (restyled to belong to the same product) |
| Report styled in navy and cream | changed-for-a-recorded-reason | `src/app.css`, `src/lib/screens/ReportScreen.svelte` | design brief: `Report` and design brief: `Appearance` |

### Summary and counts

| Behavior | Verdict | In the rebuild | Reason |
| --- | --- | --- | --- |
| The paragraph beginning "This report summarizes the episodes entered in the Safe Hands Log…" | present | `src/lib/screens/report/report-text.ts` (`SUMMARY_PARAGRAPH`) | |
| Four counts: Logged episodes, Hit only, Used a skill without hitting, Hit and also tried a skill | present | `src/lib/domain/report-figures.ts` (`summaryCounts`) | |
| An entry counts as "Hit and also tried a skill" when it has Hit and a skill, "Hit only" with Hit alone, otherwise "Used a skill without hitting" | present | `src/lib/domain/report-categories.ts` (`outcomeOf`) | |
| The summary finding is shown on screen only, not on paper | present | `src/lib/screens/report/ReportSummary.svelte`, `src/lib/screens/report/TeacherOnly.svelte` | |
| Screen-only parts carry no label in the original | changed-for-a-recorded-reason | `src/lib/screens/report/TeacherOnly.svelte`, `src/lib/screens/report/report-text.ts` (`TEACHER_ONLY_LABEL`) | lead decisions: `2026-12-01 — epic drafting, "A report a family can act on"` (report teacher-only label) |

### Finding and what to try next week

| Behavior | Verdict | In the rebuild | Reason |
| --- | --- | --- | --- |
| No hitting at all: "The selected dates show skill use without hitting in all N logged episodes." with the "watch during an activity where the student has already used a skill" suggestion | present | `src/lib/domain/report-findings.ts` (`findingAndSuggestion`) | |
| No single recurring situation (the top one has fewer than two hits, or ties with the next, or no entries): "The hitting entries show no single recurring situation above the others." with the "choose one activity to watch" suggestion | present | `src/lib/domain/report-findings.ts` | |
| Recurring situation with one clear top skill used without hitting in that same situation: the "appeared in N logged episodes with hitting, across N day(s)" sentence naming the skill, and the "remind the student of the skill you've been teaching" suggestion | present | `src/lib/domain/report-findings.ts` | |
| Recurring situation with several skills used without hitting and no clear top one: "Skills recorded without hitting in that situation include …" with the "Choose one of the skills listed above" suggestion | present | `src/lib/domain/report-findings.ts` | |
| Recurring situation with a skill tried during hitting (and the just-before is not Unknown): "The student also tried … during episodes that included hitting." with the practice-briefly suggestion, "before the next recess" or "before the next lunch" or "before the activity starts next time (setting)" | present | `src/lib/domain/report-findings.ts` | |
| Recurring situation after waiting for a turn, or after losing a game or turn, with no skill: the turn-taking preparation suggestion | present | `src/lib/domain/report-findings.ts` | |
| Recurring situation where what happened just before was Unknown: the "watch what happens just before an episode" suggestion | present | `src/lib/domain/report-findings.ts` | |
| Any other recurring situation: the "Choose one skill you already teach" suggestion | present | `src/lib/domain/report-findings.ts` | |
| Ties between situations and skills read in the order they first appear in the log | present | `src/lib/domain/report-grouping.ts`, `src/lib/domain/report-findings.ts` | |
| "What to try next week" section, shown on screen only | present | `src/lib/screens/report/ReportNextWeek.svelte`, `src/lib/screens/report/report-text.ts` (`NEXT_WEEK_TITLE`) | |

### Skills section

| Behavior | Verdict | In the rebuild | Reason |
| --- | --- | --- | --- |
| Heading "Skill X is working on" for one skill or "Skills X is working on" for several, followed by the skills as a list ("a, b, and c") | present | `src/lib/domain/report-skills.ts` (`skillsSection`), `src/lib/screens/report/ReportSkills.svelte` | |
| Heading "Skills used during these dates" when the student has no saved skills but skills were used; no section when neither | changed-for-a-recorded-reason | `src/lib/domain/report-skills.ts` | lead decisions: `2026-12-01 — epic drafting, "A report a family can act on"` (the fallback heading is not ported because every student has one to four saved skills) |
| Table "Skill / Where and when / Used without hitting / Hit and also tried the skill", one row for each skill, setting, and time of day | present | `src/lib/domain/report-skills.ts` (`skillsSection`, `SKILLS_TABLE_HEADERS`), `src/lib/screens/report/ReportSkills.svelte` | |
| Effort sentences: "X used a skill without hitting in N episode(s)." and "X also tried a skill in N episode(s) where hitting occurred." (without "also" when no skill was used without hitting) | present | `src/lib/domain/report-skills.ts` | |
| The paragraph "Each time a child tries a skill in a challenging situation, they get practice using it…" | present | `src/lib/domain/report-skills.ts` (`PRACTICE`) | |
| "No attempts to use “a” and “b” were recorded during the dates shown." for skills that were never used | present | `src/lib/domain/report-skills.ts` | |
| The skills table's accessible name | changed-for-a-recorded-reason | `src/lib/screens/report/ReportSkills.svelte` | lead decisions: `2026-12-01 — epic drafting, "The report on paper"` (the table region is named "Where and when each skill was recorded") |

### Charts and their words

| Behavior | Verdict | In the rebuild | Reason |
| --- | --- | --- | --- |
| Four charts titled "Day of the week", "Time of day", "Setting or activity", "What happened just before", each listing every category (including those with zero) with a bar scaled to the largest | present | `src/lib/domain/report-figures.ts` (`chartBuckets`), `src/lib/screens/report/ReportChart.svelte` | |
| The bars drawn with page styling | changed-for-a-recorded-reason | `src/lib/components/BarChart.svelte` | lead decisions: `2026-12-01 — epic drafting, "A report a family can act on"` (charts are hand-rolled inline SVG) |
| Six time-of-day groups: Before 9 a.m., 9–10 a.m., 10–11 a.m., 11 a.m.–noon, Noon–1 p.m., 1 p.m. or later | present | `src/lib/domain/report-categories.ts` (`TIME_GROUPS`, `timeGroupOf`) | |
| In the "what happened just before" chart the adult-direction choice is listed before Unknown | present | `src/lib/domain/report-categories.ts` (`REPORT_JUST_BEFORE_CODES`) | |
| Caption for the "before" chart: each known top choice "was recorded just before N episode(s).", plus "What happened just before was unknown in N episode(s)." | present | `src/lib/domain/report-charts.ts` | |
| Caption for the day chart when every category ties: "N episodes were recorded each school day. No single day stood out." or "<days> each had N episodes recorded. No single day stood out." | present | `src/lib/domain/report-charts.ts` | |
| Caption for the other charts: "One episode was recorded (X).", "<names> each had N episodes recorded.", or "X had N of the M recorded episodes." | present | `src/lib/domain/report-charts.ts` | |
| One fixed purpose sentence under each chart | present | `src/lib/domain/report-charts.ts` (`CHART_PURPOSE`) | |
| A guidance sentence under a chart only when one category clearly leads with at least two episodes (for the "before" chart, when any known choice has at least two) | present | `src/lib/domain/report-charts.ts` (`CHART_GUIDANCE`) | |
| Chart note "A zero means no episodes were logged for that category. The log reflects what people noticed and recorded." | present | `src/lib/screens/report/report-text.ts` (`CHART_NOTE`), `src/lib/screens/report/ReportChartNote.svelte` | |

### Tables

| Behavior | Verdict | In the rebuild | Reason |
| --- | --- | --- | --- |
| Collapsed table "Setting and what happened just before" with Hit only, Skill only, Both, Total, biggest groups first; screen only | present | `src/lib/domain/report-figures.ts` (`settingJustBeforeRows`), `src/lib/screens/report/ReportSettingJustBefore.svelte` | |
| Collapsed table "Individual entries": Date, Day, Time, Setting, What happened just before, Outcome, Replacement skill | present | `src/lib/domain/report-figures.ts` (`entryRows`), `src/lib/screens/report/ReportEntries.svelte` | |

### Printing and the printable copy

| Behavior | Verdict | In the rebuild | Reason |
| --- | --- | --- | --- |
| Print report button, with the help "If the print window doesn't open, click Save printable copy." and, if printing fails, "Printing is unavailable here. Click Save printable copy." | present | `src/lib/screens/report/ReportPaperControls.svelte`, `src/lib/screens/report/report-text.ts` | |
| The print help line disappears when the report is redrawn (a date or name changes) | present | `src/lib/screens/ReportScreen.svelte` (`printHelp`), `src/lib/screens/report/ReportPaperControls.svelte` (`help`) | Cleared by typing in a name, changing a date, or Show all dates; the print checkboxes and comments field leave it. |
| Printed report: title "Safe Hands Log · Student report", letter paper, without the controls, the finding, or "What to try next week" | present | `src/lib/screens/ReportScreen.svelte`, `src/app.css` (`@page report`) | |
| "Include teacher comments" checkbox opens a "Teacher comments" box with the placeholder "Type comments to share with the family" and moves the cursor into it | present | `src/lib/screens/report/ReportPaperControls.svelte` | |
| Teacher comments section: heading, three ruled lines when blank, the typed text (line breaks kept) in place of the lines; shown on paper only | changed-for-a-recorded-reason | `src/lib/screens/report/ReportComments.svelte` | lead decisions: `2026-12-01 — epic drafting, "The report on paper"` (comments preview in place on screen) |
| "Include incident details in print" checkbox | changed-for-a-recorded-reason | `src/lib/screens/report/ReportPaperControls.svelte` (`INCLUDE_ENTRIES_LABEL`) | lead decisions: `2026-12-01 — original behavior inventory` (the bullet on this option's name) and design brief: `Words` |
| With that option on, the individual entries print on a new page under "Incident details · <name>", every entry in range, even when the table is collapsed; with it off, no entries print | present | `src/lib/screens/report/ReportEntriesAppendix.svelte`, `src/lib/screens/report/report-text.ts` (`appendixHeading`) | The heading now reads "Episode details · <name>" (design brief: `Words`). |
| The "Setting and what happened just before" table never prints | present | `src/lib/screens/ReportScreen.svelte` (screen-only wrapper) | |
| Save printable copy downloads one web page; help "Look in Downloads for <file>. Open it in your browser and press Ctrl+P on Windows or Command+P on a Mac." | present | `src/lib/screens/report/ReportPaperControls.svelte` (`printableSavedHelp`), `src/lib/browser/printable-copy.ts` | |
| The copy is called "No-Hitting-Printable-Report.html" | changed-for-a-recorded-reason | `src/lib/domain/printable-report.ts` (`printableReportFilename`) | lead decisions: `2026-12-01 — epic drafting, "The report on paper"` (the filename includes the label and the date) |
| The copy leaves out the finding, "What to try next week", the setting table, the comments section unless comments were included, and the entries unless included | present | `src/lib/browser/printable-copy.ts` (`printableReportHtml`) | |
| The copy opens with the line "To print, press Ctrl+P on Windows or Command+P on a Mac." and the title "Safe Hands Log · Printable report" | present | `src/lib/domain/printable-report.ts` (`PRINTABLE_HINT`, `PRINTABLE_TITLE`) | |

## Success measures

The vision lists six measures of success. Four can be checked by a program; two need a person. Where a program cannot judge, the nearest automatic stand-in is named.

1. **Everything a teacher could do in the original is still possible.** Observed, by `scripts/inventory-check.test.ts` ("the shipped inventory resolves against the repository"): the tables above account for every behavior of the original, every location they cite exists, and none is missing (the two seconds items are changed for a recorded reason).
2. **A teacher can record on a phone in a few taps without scrolling.** Observed, by `e2e/record-episode.e2e.ts` ("each step fits the viewport without scrolling", "a hit takes four taps", "a skill takes five taps").
3. **A first-time teacher can save a first episode from the Quick Start alone.** Observed, by `e2e/quick-start-walkthrough.e2e.ts` ("following the guide marks from an empty browser reaches Student A report").
4. **A teacher can recover students from downloaded CSV files after losing browser data.** Observed, by `e2e/recovery-journey.e2e.ts` ("restores every student from their downloaded logs after browser data is lost").
5. **A family member can say what skill the student is working on and where it has been used.** Needs a human. Nearest stand-in: `e2e/report-print.e2e.ts` ("family report PDF names each skill and where and when it was recorded").
6. **The original's author finds nothing missing.** Needs a human. Nearest stand-in: this inventory.

## Already done

The idea-backlog entry about the page header not lining up with the content column and the storage statement sitting above the first message was fixed by commit `aebd8ee` ("align header with content column and place storage statement after primary content").

## Missing

Nothing is missing. The original's recorded-time seconds and the download's Time-column seconds are the two differences that were dropped on purpose; both are marked changed-for-a-recorded-reason above, and the reason is in lead decisions: `2026-12-01 — inventory findings (EPIC-009 audit)`.
