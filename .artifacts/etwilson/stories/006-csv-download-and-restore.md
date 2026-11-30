---
id: STR-006
title: CSV download and restore
epic: EPIC-002
status: specced
priority: high
created: 2026-11-30
---

## Goal

Turn one student's full log into a spreadsheet-safe CSV file, and turn that file back into exactly the same student. Then decide what restoring it against the students already on the device should do. The CSV is the durable copy of a teacher's data. Restoring from it is the one capability the original does not have, and it is what lets a teacher who loses their browser data get their students back.

---

## Scope

### In
- **CSV export of one student** as a pure function returning the file's text, covering:
  - the label, skills, episode description, student id
  - every episode
- **The download filename** as a pure function
- **CSV import** as a pure function that validates the text and returns either one student or a plain-language error
- **Restore decision** as a pure function. Given an imported student and the stored students, it returns one outcome: replace (needs confirmation), label conflict, or new student.
- **Applying an outcome** through STR-004's commit step and add/replace operations:
  - replace, once confirmed
  - restore as new
  - restore under a different label chosen by the teacher after a conflict
- **An export-then-import round-trip integration test** that deep-compares the result, including:
  - hostile text in every field a teacher can type
  - a student with no episodes

### Out
- The download button, file picker, confirmation dialog and their wording (placed by "A place for everything")
- Triggering the browser download itself (creating the Blob and link). That is UI work done with the download button.
- Merging an imported log into an existing student
- A separate CSV reader for the report
- Reading the original's CSV format

---

## Acceptance Criteria

- [ ] **File format.** The exported text:
  - starts with a byte-order mark
  - uses CRLF line endings
  - quotes every cell
  - doubles embedded quotes
- [ ] **Columns.** The header is, in order:
  - Date, Day, Time, Setting, What happened just before, Hit, Replacement skill
  - Student label, Skill 1, Skill 2, Skill 3, Skill 4, Episode description
  - Student id, Episode id
- [ ] **Cell content.**
  - Setting and "just before" appear as their wording, not codes.
  - Hit is "Yes" or "No".
  - Day is the English weekday name of the date.
  - Unused skill columns are empty.
  - Student-level fields repeat on every row.
- [ ] **Formula safety.** A cell whose text starts (after any whitespace) with `=`, `+`, `@` or `-` is written with a leading `'`, so a spreadsheet does not run it as a formula.
- [ ] **Empty students.** A student with no episodes exports as one row with the student fields filled and every episode cell empty.
- [ ] **Round trip.** Importing an exported file gives back a student deep-equal to the one exported: id, label, skills, description, and every episode's id, codes, `hit`, skill wording and time. This holds for each of the following, in every free-text field (label, each skill, episode description, recorded skill wording):
  - text starting with each of `= + @ -`
  - text starting with whitespace and then one of those
  - text that already starts with `'`, including `'=`
  - quotes, commas, CR and LF line breaks
  - non-ASCII characters
- [ ] **Filename.** It is `Safe-Hands-Log-<label>-<YYYY-MM-DD>.csv`. Runs of characters outside `a–z`, `A–Z`, `0–9`, `_` and `-` in the label become `-`, as in the original, and the date is today's local date.
- [ ] **Rejected files.** Import rejects each of these with a plain-language message and no partial result:
  - a file whose header is not this app's: "Choose a log downloaded from Safe Hands Log."
  - a file with only a header: "Choose a log downloaded from Safe Hands Log."
  - a malformed or wrong-length row, or an invalid date, time, setting, "just before" or Hit value: "Check row N of the downloaded log.", where N is the row number in the spreadsheet with the header as row 1
  - a row with Hit "No" and no skill: the same "Check row N" message
  - rows for more than one student id: "Choose a downloaded log for one student."
  - student fields that differ between rows, or skills that are not one to four non-empty values: "Check the skill columns of the downloaded log." for the skills, and "Check row N of the downloaded log." for other student fields
  - an unclosed quote: "The downloaded log has an unfinished row."
  - a stray quote: "The downloaded log has a damaged row."
- [ ] **Restore outcomes.**
  - **Replace (needs confirmation)** when the imported student's id matches a stored student.
  - **Label conflict** when no id matches but the label matches a stored student's, ignoring case.
  - **New student** when neither matches.
  - Working out the outcome changes no stored or in-memory data.
- [ ] **Applying outcomes.**
  - Applying a confirmed replace makes the stored student exactly the imported one.
  - Applying "new" adds the imported student, keeping its id.
  - Applying after a conflict with a different label adds the student under that label, and refuses an empty label or one that still clashes.
- [ ] **When storage fails while applying.** A replace whose save fails is refused and leaves the data unchanged. A new-student restore whose save fails is kept for the session, following STR-004's commit rule.
- [ ] Type-check, lint and test pass

---

## Context & Decisions

- **The column layout is an epic decision.** The readable columns come first and read like the original's in Excel. The machine-oriented columns (Student id, Episode id) come last. Skills are four plain columns instead of the original's JSON column, which makes them readable in Excel and unambiguous to parse. "Student code" is renamed "Student label". Student-level fields repeat on every row so the file stays one flat table. A metadata block above the header was rejected because Excel shows it as odd extra rows.
- **Formula-safety prefixing must be undone exactly on import.** The original's rule has a round-trip flaw. Text that already starts with `'` followed by a formula character (such as `'=x`) is not prefixed on export, but it is stripped on import. Fix this:
  - On export, prefix when the text matches `^'*\s*[=+@-]`, so leading apostrophes count.
  - On import, strip exactly one leading `'` from text matching that same pattern after the apostrophe.
  
  The round-trip test cases for `'=` prove it.
- **Import is strict, modelled on the original's parser** in `reference/No-Hitting-Report.html` (`parseCsv` and `loadLog`): its CSV state machine, its date and time checks, its one-student rule, and its error wording. Two changes:
  - The skills message becomes "Check the skill columns of the downloaded log.", because skills are no longer one JSON column.
  - A header-only file is rejected as not a log. A student with no episodes always exports one row, so a file with no rows was not produced by this app.
- **The Day column is derived.** Import does not trust it; it is recomputed from Date when needed.
- **Time keeps whatever precision the model stores.** The round trip must be exact. The original's Time column was `HH:MM:SS`; the import should accept `HH:MM` or `HH:MM:SS`, as the original's did.
- **Recorded skill wording is not checked against the student's current skills on import.** Saved episodes keep the wording they were recorded with, even when skills are later renamed or removed.
- **Restore matches on student id, then label** (epic decision). The id survives a rename, and the label is what the teacher sees, so labels must stay unique.
  - An id match with a replace confirmed overwrites the student, including its label.
  - If that new label clashes with a different stored student's label, return a label conflict instead of replacing.
- **Restore returns outcomes and changes nothing by itself.** The UI built in "A place for everything" asks for the confirmation or the new label and then calls the apply functions.
- **No merging** (epic decision). Merging raises questions with no good answers, such as what to do when the file and the device have different skills.
- **Layering.** Everything is plain TypeScript in `src/lib/domain/`, unit-tested in Node.
- **Name tests by behavior**, not by story or change.

---

## Dependencies

- **Depends on:** STR-004 (the model, the setting and "just before" constants, the commit step, add/replace student)
- **Blocks:** none. This story can run in parallel with STR-005.

---

## Notes

- The original's export is `csvCell` and `makeCsv` in `reference/No-Hitting-Log.html`. Its filename logic is `downloadStudentLog`, which uses the retired "No-Hitting-Log-" prefix.
- The byte-order mark is there so Excel opens the file as UTF-8. Import strips it.
- Import should accept a file whose line endings were changed to LF by another tool, as the original's parser does.
- Every row of an empty-student file has empty Date, Day, Time, Setting, "just before", Hit, Replacement skill and Episode id cells. A file that mixes an empty-episode row with episode rows is malformed.
