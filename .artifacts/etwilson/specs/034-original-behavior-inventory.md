---
number: 034
story: STR-033
status: complete
created: 2026-12-01
completed: 2026-12-01
base_branch: main
depends_on: []
scope_files:
  - docs/original-inventory.md
  - .artifacts/etwilson/lead-decisions.md
  - src/lib/domain/*.test.ts
  - src/lib/screens/*.svelte.test.ts
  - src/lib/screens/report/*.svelte.test.ts
  - src/lib/browser/*.test.ts
  - src/lib/components/*.svelte.test.ts
---

# Feature: Original behavior inventory

## Summary
Audit both original apps (`reference/No-Hitting-Log.html`, `reference/No-Hitting-Report.html`) against the rebuilt app in `src/` and write `docs/original-inventory.md`, an owner-facing document that gives every behavior, string group, rule branch, and control/flow of the originals exactly one verdict (`present`, `moved`, `changed-for-a-recorded-reason`, `missing`) and the place it lives in the rebuild. The same document records the status of all six vision success measures, notes the already-fixed backlog entry, and lists what is missing as input for fix stories. Where a carried-over rule has no test, a unit or component test is added. Where a difference is justified by the design brief but nothing records it, a lead-decisions entry is added. The deliverable is mostly a document, plus whatever tests the audit shows are missing. No product code changes.

---

## Requirements
- `docs/original-inventory.md` exists and is written in plain language for the owner (no internal spec, story, or epic numbers in the prose meant for the owner, except the commit hash `aebd8ee` in Already done).
- It has one table for `No-Hitting-Log.html` and one for `No-Hitting-Report.html`, each with the columns **Behavior | Verdict | In the rebuild | Reason**.
- Every user-visible string in both originals (markup text, button labels, placeholders, `title`/`aria` text, dialog text, alert/confirm/status text, the staff sheet, the report's standalone printable copy, CSV headers) is covered by some row. Related strings can share a row ("string group").
- Every rule and branch the story lists is covered by a row: findings and next-week branches, chart caption/purpose/guidance conditions, outcome counts, date-range filter and its errors, hour buckets, skills-section rows, effort sentences, unobserved-skills sentence, CSV cell escaping and formula prefix, label and skill validation, and storage read/write failure handling.
- Every control and flow the story lists is covered by an interaction-pass row (see the Interaction checklist under Technical Approach).
- Each row has exactly one of the four verdicts, spelled exactly as given.
- Every `present` or `moved` row names a source location that exists in `src/` (path, plus a component/function name where it helps). `missing` rows leave it empty. `changed-for-a-recorded-reason` rows name the rebuild location where one exists.
- Every non-`present` row has a Reason: a pointer to a `docs/design-brief.md` section heading, or to a `.artifacts/etwilson/lead-decisions.md` dated heading, or a one-sentence reason. A `missing` row's reason says what the rebuild lacks. Every pointer resolves to a heading that really exists.
- A **Success measures** section lists all six vision success measures with the status and evidence given under Technical Approach.
- An **Already done** section records that the idea-backlog entry about shell header alignment and storage-status placement was fixed by commit `aebd8ee`.
- A **Missing** section lists each `missing` row in one sentence, or states that nothing was found missing.
- Every carried-over rule area (findings, captions, counts, date range, hour buckets, skills section, CSV escaping and validation, label and skill validation) is covered by at least one test in the repo. Tests are added only where none exists, and all tests pass.
- Any new lead-decisions entry is dated and names the audited difference it records.

---

## Scope

### In
- Reading both originals' markup and scripts in full.
- Writing `docs/original-inventory.md`.
- Adding unit/component tests for carried-over rules that have no test.
- Appending lead-decisions entries for brief-justified differences nothing records.
- Setting the verdict `missing` on behavior differences that have no recorded reason.

### Out
- The four PDF guides (EPIC-008).
- Fixing anything marked `missing`. Each one becomes a follow-up story.
- Tests for wording-only rows. A test citation per row.
- Reverting any difference the brief or lead-decisions already justifies.
- Any change to product code under `src/` other than `*.test.ts` files.
- Judging the original's CSV *format* or stored data. The rebuild's restore is judged as the equivalent of the report's "open a log", not as a reader of the original's format (vision: no compatibility required).

---

## Technical Approach

- **Entry points / interfaces:** None at runtime. The inputs are the two originals in `reference/` (read-only, never imported) and `src/`. The outputs are `docs/original-inventory.md`, possibly new or extended `*.test.ts` files beside the code they cover, and possibly a new dated section appended to `.artifacts/etwilson/lead-decisions.md`.

- **Where the originals' rules live** (from the story notes and a function listing):
  - Log: `addChoices`, `chooseSkill`/`renderSkillChoices` and the `#cancel-skill` / Clear skill handlers, the `#skill-setup` submit handler (skill validation, suggestions, max lengths), `outcomeText`, `localValue`, `persistRecords` (storage write failure), `csvCell` (quote doubling plus the `'` prefix for a leading `[\s]*[=+@-]`), `makeCsv` (headers and columns), `downloadStudentLog`, `hasIncidentDraft` (unsaved guard), `editRecord`, `renderRecords`, `updateForm`/`showEditor`, the form `change` handler (time stamp on first tap), Change time, the form `submit` handler, `clearIncident`, `resetEntry`, `savedEpisodeDescription`, `buildStaffSheet`, `#staff-save` vs `#staff-print` and `afterprint`, `showStudent`, the student `<select>` change (the "Logging for" switcher), the `#add-student` submit (label validation), `#delete-student`, `#cancel-delete`, download-before-delete, and confirm delete. Also the initial storage read and its failure path near the top of the script.
  - Report: `parseCsv`, `loadLog` (and its errors), `outcome` (the three outcome labels), `groups`, `findings`, `graphCaption`, `graph`, `reportTable`, `detailsTable`, `skillsSection`, `render` (date-range filter and errors, Show all dates, the include checkboxes), `show` (opening a log and the pretend log), `applyComments`, `printHelp`, `printableDocument` (what the copy strips out).

- **Likely rebuild locations** to check first (confirm each, don't assume): `src/lib/domain/` (`csv.ts`, `restore.ts`, `restore-messages.ts`, `storage.ts`, `student-log.ts`, `student-label.ts`, `student-setup.ts`, `episode-draft.ts`, `episode-text.ts`, `episode-order.ts`, `staff-sheet.ts`, `delete-student-messages.ts`, `report-*.ts`, `printable-report.ts`, `sample-student.ts`), `src/lib/browser/` (`download.ts`, `printable-copy.ts`), and `src/lib/screens/` (`RecordScreen.svelte` with `adultOptions`/`apartOptions`, `SkillDialog.svelte`, `RecordTimeLine.svelte`, `UnsavedEpisodeDialog.svelte`, `StudentScreen.svelte`, `StudentsScreen.svelte`, `AddStudentDialog.svelte`, `DeleteStudentDialog.svelte`, `DeleteEpisodeDialog.svelte`, `SkillsScreen.svelte`, `StaffSheet*.svelte`, `RestoreStudent.svelte`, `ReportScreen.svelte` and `screens/report/*`, including `report-text.ts`).

- **Interaction checklist.** Each item gets at least one row. Many need several.
  - Log: skill dialog (open, choose, Clear skill, Cancel); Hit plus a skill; time stamp on first tap; Change time / Done; Save; Clear episode; edit an entry; Cancel edit; unsaved-draft guard; add student; delete student; delete with download first; skills form (suggestions, max lengths, validation); staff sheet Save description vs Print, and the per-print setting that is not saved; CSV download contents and columns.
  - Report: opening a log; the pretend log/sample; name fields; From/Through; Show all dates; Print report and its help text; Include teacher comments; Include individual entries; Save printable copy and what the copy strips out.

- **Data model (document shape).** Pin this structure:
  ```
  # What the original apps did, and where it is now
  <short plain-language intro: what the verdicts mean, what "In the rebuild" points at>
  ## The recording app (No-Hitting-Log.html)
  | Behavior | Verdict | In the rebuild | Reason |
  ## The report (No-Hitting-Report.html)
  | Behavior | Verdict | In the rebuild | Reason |
  ## Success measures
  ## Already done
  ## Missing
  ```
  Rows may be grouped under `###` sub-headings inside each app section (for example Recording, Skills, Staff sheet, CSV, Students; Opening, Findings, Charts, Skills section, Printing) as long as every table keeps the four columns. Source locations are written as `src/...` paths in backticks, optionally followed by a component/function name, for example `src/lib/domain/csv.ts` (`csvCell`). Pointers are written as `design brief: <section heading>` or `lead decisions: <dated heading>`, using the heading text verbatim so it can be searched.

- **Success measures section.** Pin these entries:
  1. Everything a teacher could do in the original → **needs a human**, proxy: this inventory.
  2. Record on a phone in a few taps without scrolling → **observed**, `e2e/record-episode.e2e.ts`.
  3. First saved episode from the Quick Start alone → **observed**, `e2e/quick-start-walkthrough.e2e.ts`.
  4. Recover students from downloaded CSVs after losing browser data → **observed** by the recovery-journey e2e that the recovery work (STR-034) is adding in parallel. Grep `e2e/` for it at write time and cite its real filename. If it has not landed yet, cite it as "the lost-data recovery journey e2e (being added; filename confirmed in final verification)". STR-038 re-checks this.
  5. A family member can say what skill the student is working on and where it has been used → **needs a human**, proxy: the family-report PDF text check from the same parallel work (cite its file the same way).
  6. The original's author finds nothing missing → **needs a human**, proxy: this inventory.

  Story wording note: the story lists measure 1 as "→ this inventory". Read that as the proxy, and mark the measure "needs a human" with the inventory as the proxy, unless every row is `present`/`moved`/`changed-for-a-recorded-reason`. In that case the inventory observes it and it may be marked **observed** with "this inventory" as its evidence. Pick one and record which in `decisions.md`.

- **Known recorded changes to cite** (lead-decisions headings exist for each):
  - "Skills used during these dates" fallback not ported → `2026-12-01 — epic drafting, "A report a family can act on"` (report story calls).
  - "Try a pretend log" → "See a sample report" → same heading.
  - Localized dates and the no-episodes report message → same heading.
  - Newest-first table, unsaved guard as dialog plus `beforeunload`, single-episode delete → `2026-11-30 — epic drafting, "Recording in seconds"`.
  - `previousEpisodeDescription` migration dropped, staff sheet as its own route with preview → `2026-11-30 — epic drafting, "Recording without the app"`.
  - Standalone copy filename and teacher comments previewed in place → `2026-12-01 — epic drafting, "The report on paper"`.
  - "Safe Hands Log" filenames → `2026-11-30 — epic drafting, "The one file"`.
  - Zero-episode download allowed: find its heading. If no entry records it, add one.
  - "incident" → "episode", the screens replacing the "Logging for" switcher and the owner lines ("Recording sheet for X", "Replacement skills for X"), and the report reading restored data instead of opening a CSV → cite the design brief (`Words`, `Structure` and its sub-sections). If the brief justifies it but doesn't say it outright, add a lead-decisions entry.

- **New lead-decisions entries,** if any, go in one new section appended at the end of `.artifacts/etwilson/lead-decisions.md`, headed `## 2026-12-01 — original behavior inventory (asked by: inventory audit)`. Use the date the audit is actually done if it differs. Write one bullet per difference, naming the original behavior and the brief section that justifies the rebuild's version. Inventory rows then point at this heading.

- **Tests for uncovered rules.** For each carried-over rule area, find the existing test that covers it (spot checks: `csv.test.ts` covers the formula prefix; `report-charts.test.ts`/`report-figures.test.ts` cover hour buckets; `storage.test.ts`/`student-log.test.ts` cover storage failure). Only if a rule *branch* has no test, add one. Extend the existing `describe` block for that unit rather than starting a parallel block. Name tests by behavior. Port expected literals from the original where the rule is "port exactly".

- **Exposed contract:** None in code. The document's section headings above (`## Success measures`, `## Already done`, `## Missing`, and the two app sections) are the surface STR-038 and the follow-up fix stories read, so keep them exactly as pinned.

- **Key design decisions:**
  - Verdicts come from behavior, not from wording alone. A wording difference the brief justifies is `changed-for-a-recorded-reason`. A behavior difference with no recorded reason is `missing`, even if it seems minor. Fix stories decide what happens to it.
  - `moved` means the same behavior now lives on a different screen or step, where the design brief puts it (for example, the student switcher's job → the Students screen). Its Reason cites the brief section.
  - When something the original did is subsumed by something the rebuild does differently but better (for example, the guard as a dialog instead of an alert), the verdict is `changed-for-a-recorded-reason` with its lead-decisions pointer, not `present`.

---

## Success Criteria
- [ ] `docs/original-inventory.md` exists with the heading structure pinned above. Both app tables have exactly the columns `Behavior | Verdict | In the rebuild | Reason`.
- [ ] Every row's Verdict cell is exactly one of `present`, `moved`, `changed-for-a-recorded-reason`, `missing`.
- [ ] Every `present`/`moved` row's "In the rebuild" cell names a `src/...` path that exists. Every `missing` row's cell is empty.
- [ ] Every non-`present` row has a Reason. Each `design brief:` pointer matches a heading in `docs/design-brief.md`, and each `lead decisions:` pointer matches a `## ` heading in `.artifacts/etwilson/lead-decisions.md`.
- [ ] Every distinct user-visible string in both originals' markup and scripts (including dialog/alert/confirm text, staff sheet text, standalone-copy text, and the CSV header row) can be located in some row. Check by listing the originals' strings and ticking them off.
- [ ] Every item in the Interaction checklist and every rule area the story lists has at least one row.
- [ ] The Success measures section lists all six measures. Measures 2 and 3 cite `e2e/record-episode.e2e.ts` and `e2e/quick-start-walkthrough.e2e.ts`. Measures 5 and 6 are `needs a human` with a named proxy. Measure 4 cites the recovery-journey e2e.
- [ ] The Already done section names commit `aebd8ee` and the shell header alignment / storage-status placement entry.
- [ ] The Missing section lists each `missing` row in one sentence, or says none were found. Its count matches the number of `missing` rows in the tables.
- [ ] For each carried-over rule area (findings, captions, counts, date range, hour buckets, skills section, CSV escaping and validation, label and skill validation), at least one existing or new test exercises it. `pnpm test` passes, `pnpm type-check` passes, and `pnpm lint` passes.
- [ ] Any new lead-decisions entries sit under one dated heading and each names the audited difference it records.
- [ ] No file under `src/` changes other than `*.test.ts` files.

---

## Tasks
- [ ] **Audit the recording app:** Read `reference/No-Hitting-Log.html` in full. Build the log table: string groups, rule branches (validation, CSV escaping/columns, storage failures, guard, time stamp), and the interaction checklist for the log, each mapped to `src/` with a verdict and reason. Record findings in `docs/original-inventory.md`.
- [ ] **Audit the report:** Read `reference/No-Hitting-Report.html` in full. Build the report table: findings/next-week, captions/purpose/guidance, counts, date range and errors, hour buckets, skills section sentences, printing and help text, include options, and the standalone copy's stripping. Same mapping rules.
- [ ] **Record unrecorded differences:** For every brief-justified difference that no lead-decisions entry or brief sentence records, append a bullet under the new dated heading in `.artifacts/etwilson/lead-decisions.md`, then point the row at it. Anything left without a reason becomes `missing`.
- [ ] **Close test gaps:** For each carried-over rule area, cite the covering test in `decisions.md` (not in the inventory). Where none exists, add a behavior-named test beside the unit, extending its existing `describe`. Run `pnpm test`, `pnpm type-check`, and `pnpm lint`.
- [ ] **Finish the document:** Write the intro, Success measures, Already done, and Missing sections. Verify every `src/` path and every pointer resolves (a quick script or grep pass is fine; it does not need to be a committed test).

---

## Considerations
- `reference/` is read-only and must never be imported, including from tests. Expected literals are copied into tests, not read from the original.
- The original's "Logging for" switcher and owner lines are structure the brief replaces. They are `moved`/`changed-for-a-recorded-reason`, not `missing`.
- The original's per-print staff-sheet setting (not saved) versus the saved description is an easy behavior to miss. Check that the rebuild keeps the setting unsaved and the description saved.
- `csvCell` prefixes `'` when the value starts with optional whitespace then `=`, `+`, `@`, or `-`. Check that the rebuild's leading-whitespace case matches. If it differs with no recorded reason, it is `missing`. Do not fix it here.
- The report's `loadLog` errors (wrong file, empty file) map to the rebuild's restore messages (`restore-messages.ts`). Judge them as the equivalent flow, not by format.
- Lead-decisions headings are dated per drafting session, not per decision. Point at the heading and quote enough of the bullet in the Reason that the owner can find it.
- The recovery-journey and family-PDF tests are being written in parallel. Do not create them here. Cite them as described.
- Keep the owner-facing prose free of internal spec/story/epic numbers. `decisions.md` in the run directory can use them.
