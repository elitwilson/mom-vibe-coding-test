# Decisions: 034-original-behavior-inventory

## Success measure 1 (everything a teacher could do)

Marked **needs a human**, proxy: the inventory. Five rows are `missing`, so the inventory cannot itself observe the measure. (Spec rule: observed only if every row is present, moved, or changed-for-a-recorded-reason.)

## Dates

The spec pins the new lead-decisions heading as `2026-12-01`. The machine clock read 2026-11-30 during the run while the branch and spec carry 2026-12-01. I kept the pinned 2026-12-01 so the heading matches the pipeline's dating of this spec.

## Verdict calls worth a second look

- **Missing (5 rows, 5 items):** time to the second (entry and CSV Time column), Edit not opening the time field, the "The download includes…" note, print/save help not cleared on redraw. Each is minor; the spec says minor behavior differences with no recorded reason are `missing`, and fix stories decide.
- **Dates without weekday** in the episode table and time line: the original showed "Fri, Nov 20, 10:41 AM". The only recorded decision is the report's "localized via the app's formatter". I used it as the reason (`changed-for-a-recorded-reason`), a stretch since it is about the report. If the lead disagrees, these two rows become `missing`.
- **"Include incident details in print" rename:** the story for printing already chose "Include individual entries in print", but no lead-decisions entry recorded it. Added a bullet.
- **Zero-episode download:** already recorded under "Records that survive" ("a student with no episodes is still downloadable"), so no new entry.
- **Original-format CSVs not opening in the report:** judged `changed-for-a-recorded-reason` using the vision's no-compatibility rule plus the CSV-columns decision.
- **Old `previousEpisodeDescription` migration:** `changed-for-a-recorded-reason`, recorded.
- **Success measures 4 and 5:** `grep -ril recover e2e` found nothing; cited as "being added; filename confirmed in final verification" as the spec instructs.

## Tests: coverage of each carried-over rule area

Existing tests found (no new test needed unless noted):

- Findings and next-week branches: `src/lib/domain/report-findings.test.ts` (no hits, no recurring, ties, top skill, skill list, attempted skills, turn-taking, unknown, generic, recess/lunch timing).
- Chart captions, purpose, guidance: `src/lib/domain/report-charts.test.ts`.
- Outcome counts: `src/lib/domain/report-figures.test.ts` (`summaryCounts`), `src/lib/domain/report-categories.test.ts` (`outcomeOf`).
- Date range and errors: `src/lib/domain/report-range.test.ts`, `src/lib/domain/report-view.test.ts`, `src/lib/screens/ReportScreen.svelte.test.ts`.
- Hour buckets: `src/lib/domain/report-categories.test.ts` (`timeGroupOf`, boundary cases).
- Skills section: `src/lib/domain/report-skills.test.ts`. **Gap found:** the row grouping key (skill, setting, time of day) was never split on setting or time. Added "keeps one skill in separate rows when the setting or the time of day differs".
- CSV escaping and formula prefix: `src/lib/domain/csv.test.ts` (quote doubling, whitespace-led prefix cases). **Gap found:** the Day column was only tested with two Mondays. Added "writes the weekday that each episode date falls on in the Day column".
- CSV validation on read: `src/lib/domain/csv.test.ts` (importStudentCsv rejections).
- Label validation: `src/lib/domain/student-label.test.ts`, `src/lib/screens/AddStudentDialog.svelte.test.ts`.
- Skill validation: `src/lib/domain/student-setup.test.ts` (`checkSkills`), `src/lib/screens/SkillsScreen.svelte.test.ts`.
- Storage read/write failure: `src/lib/domain/storage.test.ts`, `src/lib/domain/student-log.test.ts`.

Both new tests are regression guards over existing behavior (no product change allowed). Each was shown non-vacuous by mutating the product code and watching it fail; the mutation was reverted. The reviewer approved them with gate order N/A.
