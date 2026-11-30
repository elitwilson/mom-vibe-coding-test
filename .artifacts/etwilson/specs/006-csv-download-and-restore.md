---
number: 006
story: STR-006
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-004]
scope_files:
  - src/lib/domain/csv.ts
  - src/lib/domain/csv.test.ts
  - src/lib/domain/csv-round-trip.test.ts
  - src/lib/domain/restore.ts
  - src/lib/domain/restore.test.ts
---

# Feature: CSV download and restore

## Summary
Turns one student's full log into a spreadsheet-safe CSV text, names the file, and turns that text back into exactly the same student. A second pure function decides what restoring an imported student against the students already on the device should do (replace, label conflict, or new), and one apply function carries a decided restore out through STR-004's `StudentLog` (`addStudent` / `replaceStudent`), so the commit step's storage-failure rules apply unchanged. Everything is plain TypeScript in `src/lib/domain/`, tested in Node. There is no UI: the download button, file picker, confirmation and new-label prompt arrive with "A place for everything", which will call these functions.

---

## Requirements

**Export**
- The exported text starts with a byte-order mark (`﻿`), separates rows with CRLF, ends with a final CRLF, wraps every cell in double quotes, and doubles embedded double quotes.
- The header row is exactly, in order: `Date`, `Day`, `Time`, `Setting`, `What happened just before`, `Hit`, `Replacement skill`, `Student label`, `Skill 1`, `Skill 2`, `Skill 3`, `Skill 4`, `Episode description`, `Student id`, `Episode id`.
- One row per episode, in the student's stored episode order. Date and Time are the two halves of the episode's `localDateTime` split on `T`. Day is the English weekday name of the date. Setting and "just before" are written as their wording from `SETTING_LABELS` / `JUST_BEFORE_LABELS`, not codes. Hit is `Yes` or `No`. Replacement skill is the recorded skill wording (empty when none).
- Student label, skills, episode description and student id repeat on every row. Skill columns beyond the student's skill count are empty.
- A student with no episodes exports as exactly one data row: student fields filled, and Date, Day, Time, Setting, What happened just before, Hit, Replacement skill and Episode id empty.
- Any cell whose text matches `/^'*\s*[=+@-]/` (leading apostrophes, then optional whitespace, then a formula character) is written with one extra leading `'`.

**Filename**
- The filename is `Safe-Hands-Log-<label>-<YYYY-MM-DD>.csv`, where every run of characters outside `a–z`, `A–Z`, `0–9`, `_`, `-` in the label becomes a single `-`, and the date is the local calendar date of the supplied (default: current) time.

**Import**
- Import strips a leading BOM, accepts CRLF, LF or lone CR row separators, and returns either one `Student` or a plain-language message — never a partial student.
- Import removes exactly one leading `'` from any cell whose text matches `/^''*\s*[=+@-]/` (an apostrophe followed by text the export rule would prefix), and otherwise leaves cell text untouched (no trimming).
- Importing any text produced by the export gives back a student deep-equal to the exported one.
- Rejections and their exact messages:
  - Header not exactly the 15 columns above, or an empty file: `Choose a log downloaded from Safe Hands Log.`
  - Header with no data rows: `Choose a log downloaded from Safe Hands Log.`
  - A row with other than 15 cells; an invalid date (not `YYYY-MM-DD` naming a real date); an invalid time (not `HH:MM` or `HH:MM:SS`, 00:00–23:59); a Setting or "just before" cell that is not one of the known wordings; Hit not exactly `Yes` or `No`; Hit `No` with a blank Replacement skill; an empty Episode id, or one repeated within the file; an empty Student id; a blank Student label; an empty-episode row in a file that has other rows: `Check row N of the downloaded log.`
  - Rows carrying more than one distinct Student id: `Choose a downloaded log for one student.`
  - Skill columns that differ between rows, are not one to four non-blank values, or have a blank column before a filled one: `Check the skill columns of the downloaded log.`
  - Student label or Episode description that differs between rows: `Check row N of the downloaded log.` (N = first row that differs from the first data row)
  - An unclosed quote: `The downloaded log has an unfinished row.`
  - A quote in the middle of an unquoted cell, or text after a closing quote: `The downloaded log has a damaged row.`
- N is the spreadsheet row number with the header as row 1, counting every record the CSV parser produced (including blank records it skips), so N matches what the teacher sees in a spreadsheet.
- The Day column is ignored on import.

**Restore**
- Deciding a restore returns `replace` when the imported student's id matches a stored student's id and the imported label does not clash (ignoring case) with a *different* stored student.
- It returns `label-conflict` when the imported label clashes (ignoring case) with a stored student that does not share its id — whether or not some other stored student matches the id.
- It returns `new` when neither id nor label matches.
- Deciding changes no stored or in-memory data.
- Applying a restore without a new label: if the id matches a stored student, the stored student becomes exactly the imported one (via `replaceStudent`); otherwise the imported student is added keeping its id (via `addStudent`).
- Applying a restore with a teacher-chosen label: the label is trimmed; a blank label is refused; a label that still clashes is refused; otherwise the student is restored under that label by the same id-match rule.
- Storage failure follows STR-004's commit rule: a replace whose save fails is refused and leaves the data unchanged; an add whose save fails is kept for the session.

---

## Scope

### In Scope
- `exportStudentCsv`, `studentCsvFilename`, `importStudentCsv`, and the internal CSV parser (`src/lib/domain/csv.ts`)
- `decideRestore` and `applyRestore` (`src/lib/domain/restore.ts`)
- Unit tests for each, plus an export→import round-trip integration test with hostile text and a no-episode student

### Out of Scope
- Download button, file picker, confirmation dialog, new-label prompt and all their wording
- Creating the Blob / object URL / link that triggers the browser download
- Merging an imported log into an existing student
- A separate CSV reader for the report; reading the original's CSV format
- Any change to `model.ts`, `storage.ts` or `student-log.ts` (owned by STR-004, and `student-log.ts` is extended in parallel by STR-005)

---

## Technical Approach

- **Entry points:** the UI theme will call `exportStudentCsv` + `studentCsvFilename` behind the download button, and `importStudentCsv` → `decideRestore` → (ask) → `applyRestore` behind the file picker.

- **Consumed contract (from STR-004's spec, `.artifacts/etwilson/specs/004-student-log-model-and-saving-on-the-device.md`; not yet in the tree — import these names exactly):**
  - From `./model`: `Student`, `Episode`, `SettingCode`, `JustBeforeCode`, `SETTING_CODES`, `JUST_BEFORE_CODES`, `SETTING_LABELS`, `JUST_BEFORE_LABELS`, `MAX_SKILLS`, `isLocalDateTime(value: unknown): value is LocalDateTime`. `Episode` is `{ id; setting: SettingCode; justBefore: JustBeforeCode; hit: boolean; skill: string /* '' when none */; localDateTime: 'YYYY-MM-DDTHH:MM' }`; `Student` is `{ id; label; skills: string[]; episodeDescription; episodes: Episode[] }`.
  - From `./student-log`: `StudentLog` with `get students(): readonly Student[]`, `addStudent(student: Student): CommitResult`, `replaceStudent(student: Student): CommitResult`; and `CommitResult = { outcome: 'saved' } | { outcome: 'kept-for-session' } | { outcome: 'refused'; reason: 'save-failed' | 'label-in-use' | 'id-in-use' | 'student-not-found' }`.
  - Test support: `MemoryStore` from `./testing/memory-store` (with `failWrites`) and `createLogStorage` from `./storage`.

- **`src/lib/domain/csv.ts` — exposed contract:**
  ```ts
  export const CSV_COLUMNS: readonly string[]; // the 15 header names, in order

  export const IMPORT_MESSAGES: {
    readonly notALog: 'Choose a log downloaded from Safe Hands Log.';
    readonly oneStudent: 'Choose a downloaded log for one student.';
    readonly skills: 'Check the skill columns of the downloaded log.';
    readonly unfinished: 'The downloaded log has an unfinished row.';
    readonly damaged: 'The downloaded log has a damaged row.';
  };
  /** 'Check row N of the downloaded log.' */
  export function checkRowMessage(row: number): string;

  export type CsvImportResult =
    | { ok: true; student: Student }
    | { ok: false; message: string };

  export function exportStudentCsv(student: Student): string;
  export function studentCsvFilename(label: string, now?: Date): string; // now defaults to new Date()
  export function importStudentCsv(text: string): CsvImportResult;
  ```
  Internal helpers (not exported, tested through the public functions): `csvCell(text)`, `undoFormulaGuard(text)`, `parseCsvRecords(text)` returning `string[][]` including blank records or throwing a tagged parse error, and `weekdayName(date)`.

- **`src/lib/domain/restore.ts` — exposed contract:**
  ```ts
  export type RestoreOutcome =
    | { kind: 'replace'; existing: Student }
    | { kind: 'label-conflict'; clashesWith: Student; idMatch: Student | null }
    | { kind: 'new' };

  export function decideRestore(imported: Student, stored: readonly Student[]): RestoreOutcome;

  export type RestoreResult =
    | CommitResult
    | { outcome: 'refused'; reason: 'label-empty' };

  /**
   * Carries out a restore the caller has already decided (and, for a replace, confirmed).
   * With `label`, restores under that trimmed label. Replaces when the id matches a
   * stored student, otherwise adds.
   */
  export function applyRestore(
    log: StudentLog,
    imported: Student,
    options?: { label?: string },
  ): RestoreResult;
  ```

- **Export details:**
  - `Date`/`Time` = `localDateTime.split('T')`. Since STR-004 stores minute precision, Time is `HH:MM`.
  - Day: compute from the date's parts with `new Date(Date.UTC(y, m - 1, d)).getUTCDay()` into a fixed English name array (`Sunday`…`Saturday`). This avoids time-zone and locale dependence.
  - `csvCell`: `const safe = /^'*\s*[=+@-]/.test(t) ? "'" + t : t; return '"' + safe.replaceAll('"', '""') + '"';`
  - File = `'﻿' + rows.map(r => r.map(csvCell).join(',')).join('\r\n') + '\r\n'`.

- **Import details:**
  - Parser: port the original's `parseCsv` state machine (`reference/No-Hitting-Report.html`), but return every record, blank ones included, so row numbers match the spreadsheet; blank records (all cells whitespace) are skipped *after* numbering. Its two thrown errors map to `IMPORT_MESSAGES.damaged` / `.unfinished`.
  - Header: the first non-blank record must equal `CSV_COLUMNS` exactly (length and every name).
  - `undoFormulaGuard` is applied to every cell of every data row before validation: `/^''*\s*[=+@-]/.test(t) ? t.slice(1) : t`. This is the exact inverse of `csvCell`'s prefixing: text that does not match the export pattern can never match the import pattern, because the export pattern already allows leading apostrophes.
  - Validation passes, in order (first failure wins):
    1. **Per row**, top to bottom: cell count 15; then either it is an empty-episode row (all 8 episode cells empty — allowed only when it is the only data row) or Date + Time form a valid `isLocalDateTime(\`${date}T${time.slice(0, 5)}\`)` with time matching `/^\d{2}:\d{2}(:\d{2})?$/`, Setting is a value of `SETTING_LABELS`, "just before" is a value of `JUST_BEFORE_LABELS`, Hit is `Yes`/`No`, Hit `No` has a non-blank skill, Episode id non-empty and not seen earlier in the file; and Student id non-empty, Student label non-blank. → `checkRowMessage(N)`.
    2. **One student:** more than one distinct Student id → `oneStudent`.
    3. **Skills:** the four skill cells are identical on every row; the filled ones are contiguous from Skill 1; there are 1–4 of them; none is blank (whitespace-only counts as blank) → else `skills`.
    4. **Other student fields:** Student label and Episode description equal the first data row's on every row → else `checkRowMessage(N)` for the first differing row.
  - Build the student: `id`, `label`, `episodeDescription` from the first row; `skills` = the filled skill cells; episodes in file order with codes looked up from the wording, `hit = cell === 'Yes'`, `skill` = Replacement skill cell, `localDateTime = \`${date}T${time.slice(0, 5)}\``. An empty-episode-row file gives `episodes: []`.

- **Restore details:**
  - `decideRestore`: `idMatch = stored.find(s => s.id === imported.id)`; `clash = stored.find(s => s.id !== imported.id && s.label.toLowerCase() === imported.label.toLowerCase())`. `clash` → `label-conflict { clashesWith: clash, idMatch: idMatch ?? null }`; else `idMatch` → `replace { existing: idMatch }`; else `new`. Use the same case-insensitive comparison `StudentLog` uses (`toLowerCase()`; if STR-004's implementation settles on a different fold, reuse its helper rather than a second rule).
  - `applyRestore`: if `options.label` is given, trim it; blank → `{ outcome: 'refused', reason: 'label-empty' }` with no call to the log; else work on `{ ...imported, label: trimmed }`. Then `log.students.some(s => s.id === student.id)` ? `log.replaceStudent(student)` : `log.addStudent(student)`, returning the log's `CommitResult` unchanged. A still-clashing label is refused by the log itself (`label-in-use`), so no second clash check is duplicated here.

- **Key design decisions:**
  - **One apply function, not three.** The three story cases (confirmed replace, new, new label after conflict) all reduce to "relabel if asked, then replace-if-id-matches-else-add". One function also covers the case the story leaves open: an id match whose label clashes with a *different* student. Adding there would duplicate an id, so applying with a fresh label replaces the id-matched student under that label. The conflict outcome carries `idMatch` so the UI knows that path is destructive and must also confirm.
  - **Formula guard counts leading apostrophes** (`^'*\s*[=+@-]` on export, strip one `'` on import), which fixes the original's round-trip flaw for text like `'=x`.
  - **Episode order is preserved, not sorted.** The original's reader sorted by time; deep equality needs file order, and export writes stored order.
  - **`HH:MM:SS` is accepted and truncated to minutes**, since the stored model is minute-precision (STR-004) and the original accepted both forms. A file this app produced never has seconds, so the round trip is unaffected.
  - **Day is derived, never read**, so a hand-edited Day cannot make import fail or lie.
  - **Row numbers count blank records**, unlike the original (which filtered before numbering), so "row N" points at the right spreadsheet row.

---

## Success Criteria
- [ ] `exportStudentCsv` of a two-episode student returns text that starts with `﻿`, whose header line is `"Date","Day","Time","Setting","What happened just before","Hit","Replacement skill","Student label","Skill 1","Skill 2","Skill 3","Skill 4","Episode description","Student id","Episode id"`, whose rows are joined by `\r\n` with a trailing `\r\n`, and contains no bare `\n` outside quoted cells.
- [ ] For an episode `{ setting: 'small', justBefore: 'D', hit: true, skill: '', localDateTime: '2026-11-30T09:05' }` on a student with skills `['Ask for help', 'Step away']`, the row's cells are `2026-11-30`, `Monday`, `09:05`, `Small group`, `Adult gave a direction or correction`, `Yes`, ``, label, `Ask for help`, `Step away`, ``, ``, description, student id, episode id. A `hit: false` episode shows `No`.
- [ ] A cell value `say "hi"` is written as `"say ""hi"""`.
- [ ] Cells `=SUM(A1)`, `+1`, `@x`, `-2`, ` =x`, `\t-1`, `'=x`, `''+y` are written as `"'=SUM(A1)"`, `"'+1"`, `"'@x"`, `"'-2"`, `"' =x"`, `"'\t-1"`, `"''=x"`, `"'''+y"`; `'plain` and `a=b` are written unchanged.
- [ ] A student with no episodes exports exactly one data row whose Date, Day, Time, Setting, What happened just before, Hit, Replacement skill and Episode id cells are empty and whose label, skills, description and student id are filled.
- [ ] `studentCsvFilename('Room 4 / A.B', new Date(2026, 0, 5, 23, 30))` returns `Safe-Hands-Log-Room-4-A-B-2026-01-05.csv`; `studentCsvFilename('ok_name-1', ...)` keeps the label unchanged.
- [ ] Round-trip integration test (`csv-round-trip.test.ts`): `importStudentCsv(exportStudentCsv(s))` returns `{ ok: true, student }` deep-equal to `s` for (a) a student with no episodes, (b) a student with four skills and several episodes including a hit-with-skill, a hit-without-skill and a skill-without-hit, and (c) students whose label, each skill, episode description and every episode's recorded skill wording use each hostile value: `=1+1`, `+x`, `@x`, `-x`, ` =x`, `\t+x`, `\r\n@x`, `'x`, `'=x`, `''-x`, `a "quoted", value`, `line one\r\nline two`, `line\nbreak`, `cr\ronly`, `Zoë — 学生 🙂`.
- [ ] Importing the round-trip file after replacing every `\r\n` row separator outside cells with `\n` still yields the deep-equal student (LF-converted files are accepted).
- [ ] Each rejection returns `{ ok: false, message }` with exactly: a header with `Student code` in place of `Student label` → `Choose a log downloaded from Safe Hands Log.`; empty text → same; a header-only file → same; a row with 14 cells in data row 3 → `Check row 3 of the downloaded log.`; date `2026-02-30` in row 2 → `Check row 2 of the downloaded log.`; time `24:00` → check row; setting `Playground` → check row; just-before code `D` (a code, not wording) → check row; Hit `yes` → check row; Hit `No` with skill `  ` → check row; empty Episode id → check row; repeated Episode id in row 4 → `Check row 4 …`; an empty-episode row alongside an episode row → check row of the empty-episode row; two Student ids → `Choose a downloaded log for one student.`; Skill 2 differing between rows → `Check the skill columns of the downloaded log.`; zero skills → skills message; Skill 1 empty with Skill 2 filled → skills message; a whitespace-only skill → skills message; Episode description differing in row 3 → `Check row 3 of the downloaded log.`; a file ending inside a quoted cell → `The downloaded log has an unfinished row.`; a cell `ab"c` (unquoted) → `The downloaded log has a damaged row.`
- [ ] A blank line between data rows does not cause a rejection, and an error in the row after it reports the spreadsheet row number counting the blank line.
- [ ] Time `09:05:59` imports as `localDateTime` `…T09:05`; a mismatching Day cell (e.g. `Friday` for a Monday date) does not cause a rejection.
- [ ] `decideRestore` returns `{ kind: 'replace', existing }` for an id match (including when the imported label differs from the stored one only in case or entirely); `{ kind: 'label-conflict', clashesWith, idMatch: null }` for no id match and label `ROOM 4` vs stored `room 4`; `{ kind: 'label-conflict', clashesWith: B, idMatch: A }` when the id matches A and the label matches B; `{ kind: 'new' }` otherwise. The `stored` array and its students are deep-equal before and after the call.
- [ ] Over a `StudentLog` on a `MemoryStore`: `applyRestore(log, imported)` on an id match returns `{ outcome: 'saved' }` and the stored student deep-equals `imported` (including a changed label); on no match returns `saved` and the log contains `imported` with its original id; a fresh `StudentLog` over the same store reads the same students back.
- [ ] `applyRestore(log, imported, { label: '  New name ' })` after a conflict adds the student with label `New name` and the imported id; `{ label: '   ' }` returns `{ outcome: 'refused', reason: 'label-empty' }` and the log is unchanged; a label clashing ignoring case returns `{ outcome: 'refused', reason: 'label-in-use' }` and the log is unchanged; with an id match on A and the label clash on B, a fresh label replaces A under that label.
- [ ] With `failWrites` on, an id-match `applyRestore` returns `{ outcome: 'refused', reason: 'save-failed' }` and `log.students` deep-equals its value before the call; a no-match `applyRestore` returns `{ outcome: 'kept-for-session' }` and the student is in `log.students`.
- [ ] `pnpm type-check`, `pnpm lint` and `pnpm test` pass.

---

## Tasks

- [ ] **Export and filename:** In `src/lib/domain/csv.ts` add `CSV_COLUMNS`, the cell writer with the formula guard, `exportStudentCsv` and `studentCsvFilename`; tests in `csv.test.ts` for the file format, cell content, formula prefixing cases, empty student and filename. Fully tested before the next task.
- [ ] **Parser and import:** Add the record parser, `undoFormulaGuard`, `IMPORT_MESSAGES`, `checkRowMessage` and `importStudentCsv` to `csv.ts`; extend `csv.test.ts` with one test per rejection kind, the blank-line row numbering, `HH:MM:SS` truncation, and ignored Day. Build fixtures by exporting a valid student and editing cells, so tests stay readable.
- [ ] **Round-trip integration test:** `src/lib/domain/csv-round-trip.test.ts` covering the no-episode student, the varied-episodes student, every hostile value in every free-text field (a `describe.each`/`it.each` over the hostile list is fine), and the LF-converted file. Do not re-test individual rejection rules here.
- [ ] **Restore:** `src/lib/domain/restore.ts` with `decideRestore` and `applyRestore`; `restore.test.ts` covering each outcome, no mutation by `decideRestore`, each apply path over a real `StudentLog` + `MemoryStore`, the label refusals, and both storage-failure cases. Don't re-test `StudentLog`'s own refusal rules beyond the paths `applyRestore` routes to.
- [ ] **Gate:** `pnpm type-check`, `pnpm lint`, `pnpm test`.

---

## Considerations
- **STR-004 must be merged first.** `model.ts`, `student-log.ts`, `storage.ts` and `testing/memory-store.ts` come from it. If an implemented name differs from the contract quoted above, follow the code and record it in `decisions.md`; do not edit STR-004's files from this spec (STR-005 is editing `student-log.ts` in parallel).
- `\s` in JavaScript matches CR, LF, tab and Unicode spaces. The export and import patterns must use the same `\s` so the round trip holds for `\r\n@x`.
- Never trim cell text on import beyond the blank checks. Leading or trailing whitespace in a label, skill or description must survive the round trip.
- The empty-episode row check needs all 8 episode cells empty. A row with only some of them empty fails the normal date/time checks and reports its row.
- Hit `Yes` with a blank Replacement skill is valid (hit only) and imports as `skill: ''`.
- Recorded skill wording is not checked against the student's skills: an episode may name a skill the student no longer has.
- Setting/just-before lookup is by exact wording. Build the reverse maps from `SETTING_LABELS` / `JUST_BEFORE_LABELS` rather than hard-coding strings a second time.
- The original's "This log has no saved entries." message is deliberately replaced by the not-a-log message for header-only files.
- Test names describe behavior (for example "restores text that already starts with an apostrophe"), never spec or story numbers.
