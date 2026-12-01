---
number: 035
story: STR-034
status: complete
created: 2026-11-30
completed: 2026-11-30
base_branch: main
depends_on: []
scope_files:
  - e2e/recovery-journey.e2e.ts
  - e2e/report-print.e2e.ts
  - e2e/support/**
---

# Feature: Recovery journey and family-report proxy

## Summary
Two end-to-end tests against the built file make two vision success measures observable. The first covers the lost-data recovery journey. It sets up several students and downloads each one's CSV through the UI. Then it wipes browser storage the way losing data would, reloads, restores every file through the Restore control, and requires the restored record to match the pre-wipe record exactly. The second prints a seeded student's family report to PDF and reads its text with `pdfjs-dist`. It requires the skills heading, every saved skill name, the "Where and when" column header and the where-and-when entry for each recorded skill. This story is test-only. If either test exposes a defect, the coder reports it to the lead as a fix story and does not change app behavior.

---

## Requirements
- Before the wipe, the journey holds at least four students:
  - one student whose current skill list contains a renamed skill (for example `Use calm words`) while older episodes still carry the old wording (`Use words`);
  - one student whose episode description differs from `DEFAULT_EPISODE_DESCRIPTION`;
  - one student with zero episodes;
  - every other student with several episodes (at least three), covering both `hit: true` and `hit: false`, at least one hit-only episode (`skill: ''`), and more than one setting, just-before code and time of day;
  - at least one stored text value containing a double quote, at least one containing a comma, and at least one starting with `=`. Each of these goes in a student-level field (label, skill or episode description) or in an episode's skill wording.
- Each student's CSV is downloaded through the students list's row "More actions for <label>" menu, using the "Download log for Excel (.csv)" item.
- After all downloads, the test clears `localStorage` for the file origin with `localStorage.clear()` and reloads. It never deletes students through the app.
- After the reload, the app shows the empty Students screen, with the "Add your first student" button visible and no student rows, and nothing is stored under `STORAGE_KEY`.
- Each downloaded file is restored by its saved download path through "Restore from a downloaded file". Each restore shows `<label> added.`
- After all restores, the stored record's `students` deep-equals the pre-wipe stored `students`. That covers ids, labels, skills (order included), episode description, and every episode's id, date and time, setting, just-before, hit and skill wording, in the same order.
- The family-report PDF test seeds one student with at least two recorded skills (so the plural heading applies) and one saved skill that no episode uses. It opens that student's report, prints it to PDF without the appendix, and requires the PDF text to contain:
  - the heading `Skills <label> is working on`;
  - each saved skill name, the unused one included;
  - the column header `Where and when`;
  - each expected where-and-when entry, written in the test as a literal.
- Both tests run under `pnpm test:e2e` and pass.

---

## Scope

### In Scope
- A new `e2e/recovery-journey.e2e.ts` with the recovery-journey test.
- One new test for the family-report PDF proxy in `e2e/report-print.e2e.ts`, inside the existing `report PDF` describe.
- Small shared helpers in `e2e/support/`, only if they remove real duplication with `e2e/download-and-restore.e2e.ts`. For example, the `downloadFrom` helper could move to a support module, with the existing file switched to import it.

### Out of Scope
- Any change under `src/`: restore, CSV, report or storage behavior.
- Restoring from the original prototype's CSV format.
- Any simulated family reader.
- Re-proving CSV escaping cases, restore dialogs (replace, label clash) or the error path. Unit tests and `download-and-restore.e2e.ts` already cover those.
- The singular `Skill <name> is working on` heading. `skillsSection` unit tests already cover the singular/plural choice. The proxy only needs one real printed instance.

---

## Technical Approach
- **Entry points:** the built file via `openApp` (`e2e/support/app.ts`), the Students screen's row More menu and Restore button (`src/lib/screens/StudentsScreen.svelte`, `src/lib/screens/RestoreStudent.svelte`), and the report route `#/students/<id>/report`.
- **Recovery journey (`e2e/recovery-journey.e2e.ts`):**
  1. `openApp(page, context, { width: 1280 })` with **no** `students` option.
  2. Seed by writing a `StoredRecord` (`{ schemaVersion: 1, students }`) to `localStorage[STORAGE_KEY]` with `page.evaluate`, then `page.reload()`. Wait until every student row is visible.
  3. Take the pre-wipe snapshot by reading and parsing `localStorage[STORAGE_KEY]` with `page.evaluate`.
  4. For each student, open "More actions for <label>", choose "Download log for Excel (.csv)", and keep `download.path()` and `suggestedFilename()`. The four filenames must be distinct.
  5. Run `page.evaluate(() => localStorage.clear())`, then `page.reload()`. Assert the empty state, and that `localStorage.getItem(STORAGE_KEY)` is `null`.
  6. For each saved path, register `page.waitForEvent('filechooser')`, click "Restore from a downloaded file", call `setFiles(path)`, and expect the text `<label> added.`
  7. Read the stored record again and run `expect(after.students).toEqual(before.students)`. Restoring in seeded order puts each student back in seeded order: `addStudent` appends, and CSV keeps episode order.
  8. Finish with `expectNoNetwork(record)`, as every e2e does.
- **Family-report proxy (`e2e/report-print.e2e.ts`):** seed one student with `openApp(..., { students: [s], hash: '#/students/<id>/report' })`. Use a label with no punctuation, such as `Riley`, so the heading matches without normalization. Then run `printToPdf(page)` and compare text with `letters(paperText(pdf))` from `e2e/support/report-paper.ts`. That normalization is required: the en dash in `10–11 a.m.`, the `/` in `Hallway / transition` and the typographic punctuation all come out of the PDF split and respaced. A suitable fixture:
  - skills `['Ask for help', 'Step away', 'Count to five']`, with `Count to five` never used;
  - episodes:
    - `recess`, `10:45`, skill `Ask for help`, not a hit;
    - `transition`, `13:10`, skill `Step away`, a hit;
    - `centers`, `09:20`, skill `Step away`, not a hit;
    - one hit-only episode.
  - Expected where-and-when literals: `Recess, 10–11 a.m.`, `Hallway / transition, 1 p.m. or later`, `Centers / free play, 9–10 a.m.`

  The coder may pick other fixture values, but the expected entries must be literals in the test. Do not compute them from `skillsSection`, which would make the check tautological.
- **Data model:** `Student`, `Episode` and `StoredRecord` from `src/lib/domain/model.ts`, and `STORAGE_KEY` from `src/lib/domain/storage.ts`. Episode times are `'YYYY-MM-DDTHH:MM'`.
- **Exposed contract:** none. A helper moved to `e2e/support/`, such as `downloadFrom(page: Page, click: () => Promise<void>): Promise<{ name: string; path: string; text: string }>`, is e2e-internal.
- **Key design decisions:**
  - **Seed the pre-wipe state rather than build it through the UI.** Restore is the thing under test. A renamed skill carried by older episodes, an edited description and escaping-sensitive text are all plain stored state. The UI flows that produce them already have their own e2e coverage, and building four students through the record flow would make the test slow and fragile for no extra proof.
  - **Compare stored records, not screen text.** "Restores completely" means every field comes back, ids included. A deep equality on the stored `students` is the complete and exact comparison, and screen text would miss ids and episode order.
  - **Restore from the actual downloaded files** (by path), not from a re-export built with `exportStudentCsv`. The journey has to prove that the bytes the UI hands the teacher restore, so it must not trust the domain function to produce them.
  - **Literal expected strings in the PDF test.** A proxy for "a family member can say where and when" has to pin the words a family reads.

---

## Success Criteria
- [ ] `e2e/recovery-journey.e2e.ts` exists and passes under `pnpm test:e2e`.
- [ ] Its pre-wipe fixture contains:
  - a student whose `skills` lack a wording that one of their episodes' `skill` still carries;
  - a student whose `episodeDescription` is not `DEFAULT_EPISODE_DESCRIPTION`;
  - a student with `episodes: []`;
  - stored text containing `"`, stored text containing `,`, and stored text starting with `=`.
- [ ] Each student's CSV is obtained from a real `download` event triggered through the row More menu, and four distinct downloads are captured.
- [ ] After the wipe and reload, the test asserts `localStorage.getItem(STORAGE_KEY) === null` and that the "Add your first student" button is visible.
- [ ] Every restore goes through the "Restore from a downloaded file" button with the saved download file, and shows `<label> added.`
- [ ] The test fails if any stored field differs after restore. It asserts `after.students` deep-equals the pre-wipe `students`.
- [ ] A new test in the `report PDF` describe of `e2e/report-print.e2e.ts` passes. It requires, in `letters(paperText(pdf))`:
  - `letters('Skills Riley is working on')`, or the chosen label;
  - `letters('Where and when')`;
  - `letters(name)` for every saved skill, the unused one included;
  - `letters(entry)` for every expected where-and-when literal.
- [ ] No file under `src/` is changed. `pnpm type-check` and `pnpm lint` pass.

---

## Tasks
- [ ] **Recovery-journey fixture and download step:** create `e2e/recovery-journey.e2e.ts`. Define the four-student `StoredRecord` described under Requirements, seed it through `localStorage` and reload, snapshot the stored record, and download each student's CSV through the row More menu. Move `downloadFrom` (extended to return the saved path) into `e2e/support/` only if `e2e/download-and-restore.e2e.ts` is switched to use it too. Otherwise keep a local helper.
- [ ] **Wipe, restore and compare:** in the same test, clear `localStorage`, reload, assert the empty state and the absent key, restore each saved file through the Restore button, assert each `<label> added.` message, and deep-compare the stored `students` to the snapshot. Finish with `expectNoNetwork(record)`.
- [ ] **Family-report PDF proxy:** add one test to the `report PDF` describe in `e2e/report-print.e2e.ts`. Seed the report student, open `#/students/<id>/report`, call `printToPdf`, and assert the heading, `Where and when`, every saved skill name and each literal where-and-when entry through `letters(paperText(pdf))`. Save the PDF to `e2e-output/report-family-skills.pdf` for the lead to look at, as the sibling tests do.
- [ ] **Verify:** run `pnpm test:e2e`, `pnpm type-check` and `pnpm lint`. If either new test fails because of app behavior (not a test bug), leave `src/` untouched. Record the failure and the observed difference in the run's `decisions.md`, and report it to the lead as a fix story.

---

## Considerations
- **Do not seed the journey with `openApp`'s `students` option.** That option installs an init script that writes the seed whenever `STORAGE_KEY` is absent. After `localStorage.clear()` and a reload, it would silently re-seed every student, and the test would pass without any restore. Seed with `page.evaluate` and reload instead. The post-wipe `getItem(STORAGE_KEY) === null` assertion guards against this mistake.
- If the app turns out to rewrite storage on unload or reload, so that the key is not `null` after the wipe, that is an app defect for the lead, not something to work around.
- Pick labels with distinct `filenameLabel` results, so the four downloads have distinct suggested names. A label with a quote and a comma is fine, since `filenameLabel` collapses those characters to hyphens. Labels must also be distinct ignoring case, or restore raises the label-clash dialog.
- Put the leading `=` in a student-level field (a skill name or episode description) or an episode's skill wording. Only CSV cells carry the formula guard, and the round trip is what is being tested. Avoid leading `+`, `-` and `@` unless they are wanted; they are guarded too and add nothing.
- A hit-false episode needs a non-empty `skill`. Import rejects `hit === 'No'` with an empty skill, so a fixture like that would fail restore for a test-data reason.
- The renamed-skill student's old wording (`Use words`) must not also appear in their current `skills`. Otherwise the case is not exercised.
- The skills-table caption "Where and when each skill was recorded" is visually hidden. Do not assert on it. Assert on the visible column header `Where and when`.
- The report's default date range spans the student's first to last episode, so any episode dates work.
- `paperText` joins pages, so a skills section that flows onto page 2 still matches.
- Asserting a skill and its where-and-when entry next to each other in reading order was considered and rejected. A long entry such as `Hallway / transition, 1 p.m. or later` can wrap inside its cell, which breaks adjacency in the PDF text.
- Name tests by behavior, for example `restores every student from their downloaded logs after browser data is lost` and `family report PDF names each skill and where and when it was recorded`. Never cite spec or story numbers.
