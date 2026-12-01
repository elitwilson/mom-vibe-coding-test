---
number: 033
story: STR-032
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-031, STR-024, STR-025, STR-026]
scope_files:
  - guides/illustrated-instructions.html
  - guides/guide.css
  - e2e/support/screens.ts
  - e2e/release/guides.release.ts
  - tests/illustrated-instructions.test.ts
---

# Feature: Illustrated Instructions, part 2 (the report and printing)

## Summary
Adds the last two pages of the Illustrated Instructions, after the six pages from part 1 (spec 032): "Open a student's report" and "Print or save the report". They replace the original's single "Open and print a report" page, which described a separate report file fed a CSV. Page 7 shows how to reach Report, the optional first and last name fields, and From / Through / Show all dates. Page 8 shows Print report and Save printable copy, the help line after saving, Include teacher comments with its field, Include individual entries in print, and keeps the original's "Want paper or a PDF?" box. Both pages use part 1's illustrated layout unchanged: screenshots captured from the built report screen at 1280 px with the Student A fixture during `pnpm release`, callouts pointed at anchors declared on two new screen-list entries, positions and arrows computed from the captured boxes, and the same release-time checks. No app code changes.

---

## Requirements
- The Illustrated Instructions PDF has exactly eight letter pages. Pages 1–6 are part 1's, unchanged. Page 7 is "Open a student's report" and page 8 is "Print or save the report", so the guide ends with the report.
- Both new pages have the kicker "Safe Hands Log", their title, a one-line intro, one captured screenshot with callouts, and the footnote "Illustration based on the Safe Hands Log screens. The example uses a pretend student."
- Both screenshots come from new `GUIDE_SCREENS` entries on `#/students/student-a/report` at width 1280 with `[STUDENT_A]`, each with a `crop` and `anchors`. Callout positions and arrows follow the anchors' captured boxes, as in part 1.
- Page 8's screenshot shows the report with teacher comments included and text typed, individual entries included, and the help line as it reads after Save printable copy.
- Neither screenshot shows any part of the report area (summary, teacher-only finding, suggestion, charts). Teacher-only content gets no callout.
- Callouts carry over the original's wording for the name fields, the dates, Print report and Save printable copy, Include teacher comments, the individual-entries option, and "Want paper or a PDF?" (exact passages in Success Criteria). The rebuilt app's labels replace the original's where they differ ("Include individual entries in print", not "Include incident details in print").
- Neither page tells the reader to open or choose a CSV file in the report. Reports from another device's log are explained as restoring that log first.
- Every on-screen label named on the two pages is marked with `data-ui`, and the label-conformance e2e passes for all of them.
- Part 1's release checks pass for the new pages: arrow tips on their anchors, no overlaps, everything inside its page, scale at least 0.6, borders and arrows at least 3:1 against white (legible in black and white).

---

## Scope

### In Scope
- Two `.illus-page` sections appended to `guides/illustrated-instructions.html`.
- Two `GUIDE_SCREENS` entries, `report-open` and `report-paper`, with crops and anchors.
- Extending `tests/illustrated-instructions.test.ts` to eight titles, the new carried passages and the no-CSV check.
- Tuning `guide.css` figure variables only if a new page does not fit (within part 1's rules).

### Out of Scope
- Any app change. No label was found that would confuse the persona (see Considerations).
- Teacher-only content as a subject; the finding and suggestion are not in either crop.
- The sample report (the Quick Start covers it).
- Changes to part 1's layout engine, checks, pages or entries.
- A picture of the student with no episodes, the Print Preview window, or the saved copy.

---

## Technical Approach

### Consumed contracts
None of these is built on `main` yet except spec 025. Build against the contracts below. Where the built code differs, follow the built code (locators and marks change, never the intent) and record the difference in `decisions.md`.

- **Spec 032 (STR-031), the illustrated layout.** Used exactly as declared there: the markup convention (`section.illus-page`, `.illus-kicker`, `h2.illus-title`, `.illus-intro`, `figure.illus[data-screen]` with `<img src="screenshots/<screen>.png">`, `.callout[data-anchor][data-side]` as direct children of the figure, `.callout-title`, `aside.illus-help`, `.illus-footnote`), figure variants (default beside, `illus--phone`, `illus--wide` with only `above`/`below`), `GuideScreen` with `crop` (a union locator), `cropPadding` and `anchors: Record<string, (page: Page) => Locator>`, `captureScreen`, `ANCHORS_FILE`, `layOutIllustrations`, `illustrationProblems`, the release spec's page-count assertion (`printed.pageCount` equals the `.illus-page` count) and the screen smoke test's anchor checks. Part 1's screen names `students-list` and `student-page` are used here as mark screens.
- **Spec 025 (STR-024), built.** `ReportScreen.svelte` and `ReportPaperControls.svelte`: "Print report" button, checkbox "Include individual entries in print", the help line `<p role="status">` (the second status region on the screen). Name fields "First name (optional)" and "Last name (optional)", date fields "From" and "Through", button "Show all dates", heading "Report for Student A", back link "Back to Student A".
- **Spec 026 (STR-025), teacher comments.** Checkbox `Include teacher comments` (before the entries checkbox); checking it reveals a multi-line field labelled `Teacher comments` under the controls row and above the help line; the report gains a section headed `Teacher comments` after the charts. The comment is never stored and resets when the screen opens again.
- **Spec 027 (STR-026), save printable copy.** Button `Save printable copy` directly after "Print report"; after a save the help line reads `Look in Downloads for <filename>. Open it in your browser and press Ctrl+P on Windows or Command+P on a Mac.`, with filename `Safe-Hands-Log-Printable-Report-Student-A-<YYYY-MM-DD>.html`.

### Screen-list entries (`e2e/support/screens.ts`)
Both: `hash: '#/students/student-a/report'`, `width: 1280`, default height, `students: [STUDENT_A]`. Add them to the existing `GUIDE_SCREENS` object.

| Name | Setup | Crop (union) | Anchors |
| --- | --- | --- | --- |
| `report-open` | none | link named `/^Back to/` + heading "Report for Student A" + `getByLabel('Last name (optional)')` + button "Show all dates" | `title`: `getByRole('heading', { name: 'Report for Student A' })`; `names`: `getByLabel('First name (optional)')`; `dates`: `getByLabel('Through', { exact: true })` |
| `report-paper` | check "Include teacher comments"; fill `getByRole('textbox', { name: 'Teacher comments' })` with `Used words to ask for help at recess twice this week.`; check "Include individual entries in print"; click "Save printable copy"; wait until the help line contains "Look in Downloads for"; blur the focused element | button "Print report" + the comments textbox + the help line + checkbox "Include individual entries in print" | `save-copy`: button "Save printable copy"; `comments`: `getByRole('checkbox', { name: 'Include teacher comments' })`; `entries`: `getByRole('checkbox', { name: 'Include individual entries in print' })`; `comments-field`: the comments textbox; `help`: `getByRole('status').filter({ hasText: 'Look in Downloads for' })` |

Union crops are built with Playwright's `.or()`, as part 1 does. The blur step (`page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())`) keeps a focus ring out of the picture.

### Page content
Text in quotes is the page wording. **Bold** marks a `data-ui` label on the figure's screen unless another screen is given in brackets; `(contains)` means `data-ui="contains"`. A callout title written as **Bold** is wrapped in `<span data-ui>` inside the `.callout-title`. Passages marked *(original)* are carried word for word from page 5 of `reference/Safe-Hands-Illustrated-Instructions.pdf`.

**7. Open a student's report** (section `data-screen="report-open"`)
- Intro: "On the Students screen, choose **Report** [`students-list`] on the student's row. On the student's page, choose **Report** [`student-page`]."
- Figure `report-open` (default beside variant; right callouts):
  - `title`, "Check the student": "The title names the student, for example **Report for** (contains) Student A. Choose **Back to Student A** (contains) to return to the student's page."
  - `names`, "Add the student's name" *(original, plus a last sentence)*: "For a formal report, use the student's actual name. The full name appears at the top. Leave both fields blank to use the label you gave the student. The name is not saved."
  - `dates`, "Choose the dates" *(original, plus a last sentence)*: "Use **From** and **Through**, or select **Show all dates** for the whole log. When you open the report, the dates cover the whole log."
- Help box "Recorded on another device?" (marks on `students-list`): "The report shows the episodes saved on this device. To report on episodes recorded on another device, first choose **Restore from a downloaded file** on the Students screen. See Download and restore."

**8. Print or save the report** (section `data-screen="report-paper"`)
- Intro: "Under the dates, choose what to include, then print the report or save a copy to print later."
- Figure `report-paper` (`illus--wide`):
  - above `save-copy`, "Print now or save for later" *(original)*: "**Print report** opens Print Preview. **Save printable copy** saves a web page you can reopen in your browser and print later."
  - above `comments`, title **Include teacher comments** *(original)*: "Check the box to type a note. Leave it blank for three lines you can write on after printing."
  - above `entries`, title **Include individual entries in print** *(original, adapted: the printed table is now headed "Episode details")*: "Check the box to add the Episode details table to the end of the printed report. It lists every episode in the dates you chose."
  - below `comments-field`, title **Teacher comments**: "What you type prints in the Teacher comments section after the charts. It is not saved, so it is gone when you leave the report."
  - below `help`, "Find the saved copy": "After you choose **Save printable copy**, the message starting **Look in Downloads for** (contains) names the file. Open it in your browser to print it."
- Help box "Want paper or a PDF?" *(original)*: "In Print Preview, choose your printer for paper, or choose Save to PDF or Print to PDF to save a PDF."

Each section ends with the footnote. The coder may change a figure's variant or a callout's side if a page fails the fit or scale checks, keeping anchors and wording; record it in `decisions.md`.

### Exposed contract
Two `GUIDE_SCREENS` keys, `report-open` and `report-paper`, with the anchors in the table. Nothing else is exposed.

### Key design decisions
- **Two pages, not one.** Eight callouts and two help boxes do not fit one letter page above the 0.6 scale floor once the paper controls need a full-width figure (the help line is a full-width paragraph, so its crop is about 1008 CSS px wide).
- **Page 7 is a beside figure with right callouts**, like the original. Its crop is the header and the two rows of fields, so it is narrow enough (about 600 CSS px) to stay above the 0.6 floor at 4.1 in. Page 8 is wide because the help line forces a full-width crop.
- **Reaching Report is text, not a picture.** Part 1 already pictures the Report link on the Students screen and the student's page with callouts. The intro names both, marked on those screens.
- **"Print report" and "Save printable copy" share one callout**, as in the original, anchored on Save printable copy as the original's arrow is. This keeps three callouts above the wide figure (each 2.1 in wide), which is all that fits across 7 in.
- **The help line is pictured after a save,** because that message names where the copy went, which the persona needs. Clicking Print report in a capture would open a print dialog.
- **The original's "Choose the data file" callout is replaced** by the help box "Recorded on another device?", pointing to Restore, because the report reads this device's log (design brief; EPIC-008 decision that moves go through Restore).
- **"Individual entries table" becomes "Episode details table",** because that is the printed appendix's heading in the rebuild ("Episode details · <name>"). The on-screen disclosure is still "Individual entries", but it never prints.

---

## Success Criteria
- [ ] `pnpm release` exits 0, and `Safe-Hands-Log-Illustrated-Instructions.pdf` has exactly 8 pages, each 612 x 792 pt (the release spec's existing `.illus-page` count assertion).
- [ ] `tests/illustrated-instructions.test.ts` asserts the `.illus-title` headings are, in order: "Meet the Students screen", "The student's page", "Record an episode", "Skills", "Print a staff recording sheet", "Download and restore", "Open a student's report", "Print or save the report". Its kicker and footnote assertion covers all eight sections.
- [ ] The same test asserts that the two new sections' figures have `data-screen` `report-open` and `report-paper`, with `<img src="screenshots/report-open.png">` and `<img src="screenshots/report-paper.png">`, and callout anchors exactly `title`, `names`, `dates` and `save-copy`, `comments`, `entries`, `comments-field`, `help` respectively.
- [ ] The same test asserts the guide text (tags stripped, whitespace collapsed) contains each of these exactly:
  - "For a formal report, use the student's actual name. The full name appears at the top. Leave both fields blank to use the label you gave the student."
  - "Use From and Through, or select Show all dates for the whole log."
  - "Print report opens Print Preview. Save printable copy saves a web page you can reopen in your browser and print later."
  - "Check the box to type a note. Leave it blank for three lines you can write on after printing."
  - "In Print Preview, choose your printer for paper, or choose Save to PDF or Print to PDF to save a PDF."
  - "Want paper or a PDF?"
- [ ] The same test asserts that the text of the two new sections contains none of (case-insensitive) "csv", "Choose File", "data file", "No-Hitting" or "incident".
- [ ] The same test asserts the new sections carry these `data-ui` marks: "Print report", "Save printable copy", "Include teacher comments", "Teacher comments", "Include individual entries in print" and "Look in Downloads for" (contains) inside `report-paper`; "Report for" (contains), "Back to Student A" (contains), "From", "Through" and "Show all dates" inside `report-open`; "Report" on `students-list` and on `student-page`; "Restore from a downloaded file" on `students-list`.
- [ ] `pnpm test:e2e`'s label conformance passes for every mark above.
- [ ] `pnpm test:e2e`'s screen smoke test passes for `report-open` and `report-paper`: every anchor matches exactly one visible element inside its crop, offline.
- [ ] During `pnpm release`, `anchors.json` has records for `report-open` and `report-paper` with all eight anchors in [0, 1], and `layOutIllustrations` returns `[]` for the guide. All arrow tips are on their anchors, nothing overlaps, both new pages fit, both images are at scale 0.6 or more, and colours pass 3:1.
- [ ] In the built PDF, page 8's picture shows the typed comment `Used words to ask for help at recess twice this week.`, both checkboxes checked, and the help line starting "Look in Downloads for Safe-Hands-Log-Printable-Report-Student-A-". Neither picture shows "Summary", "Only you see this" or "What to try next week". (The coder reads the PDF, and confirms it in greyscale.)
- [ ] `pnpm lint`, `pnpm type-check` and `pnpm test` pass, and `git status` after `pnpm release` shows no new file under `guides/`.

---

## Tasks
- [ ] **Screen-list entries:** add `report-open` and `report-paper` to `GUIDE_SCREENS` per the table. Run `pnpm test:e2e` (the screen smoke test and label conformance) to confirm every crop and anchor resolves offline. Fix locators against the built report screen, never the intent.
- [ ] **Guide test first:** extend `tests/illustrated-instructions.test.ts` with the eight titles, anchors, carried passages, the no-CSV check and the marks. Watch it fail.
- [ ] **Two pages:** append the two sections to `guides/illustrated-instructions.html` per Page content, after "Download and restore". Run `pnpm exec playwright test -c playwright.release.config.ts` against a built `dist/` until `layOutIllustrations` returns `[]` and the page count is 8. Tune only figure variants, sides or part 1's `guide.css` variables if needed.
- [ ] **Verify:** run `pnpm release`, read pages 7 and 8 of the PDF in colour and in greyscale, then run lint, type-check, test and test:e2e.

---

## Considerations
- **Build order.** Specs 032 (part 1), 026 (teacher comments) and 027 (save printable copy) must be merged first. Without 026 and 027 the `report-paper` setup cannot run. If they are built under different labels, the app's label wins: update the marks, locators and test strings, keep the carried wording, and record the change.
- **Two status regions.** The report screen has its own status line and the print help line. Select the help line by its text, as in the table.
- **`getByLabel('Teacher comments')` is ambiguous** once the comments section exists: the section is `aria-labelledby` its "Teacher comments" heading, so it also matches. Use `getByRole('textbox', { name: 'Teacher comments' })`. The "Teacher comments" label mark is still fine: conformance only needs one visible match.
- **The checkbox's input fills its label** (`Checkbox.svelte`), so the checkbox role's box is the whole row and is a good arrow target.
- **The help line is a full-width paragraph** (about 992 CSS px inside `max-w-5xl`). That is why `report-paper` is a wide figure; at 7 in it shows at about 0.67. If the scale check fails, reduce `cropPadding` for this entry before changing the layout.
- **The help line shows the release day's date** in the filename. Nothing compares pixels.
- **Clicking Save printable copy fires a real download** in the capture and the label-conformance contexts. Playwright accepts it; the blob URL does not trip the network guard (same as part 1's `student-download`).
- **Collision with parallel guide specs.** The Teacher Guide or FAQ may add report entries to `GUIDE_SCREENS` at the same time. On a key collision, reuse the other entry if its pictured state matches and add `crop`/`anchors`; otherwise rename this spec's entry. Do not create a second list.
- **Wording checked against the rebuilt app:**
  - "The full name appears at the top" still holds: the summary heading is "<full name> · Summary".
  - "The name is not saved" holds: `ReportScreen` keeps names in component state only.
  - "the dates cover the whole log" holds: the range follows the first and last episode until a date is edited.
  - "It is not saved, so it is gone when you leave the report" holds for comments (spec 026 resets them on mount).
- **No app label raised to the lead.** "Include individual entries in print" prints a table headed "Episode details", which the callout explains. That mismatch is noted here but does not contradict carried guide wording, so the app is unchanged.
- **Part 1's "exactly six pages" requirement is superseded** by eight. Part 1 already made the page-count assertion follow the `.illus-page` count and the last page's break rule `:last-of-type`, so nothing else changes.
- **Assumptions (record in decisions.md):**
  - Two pages, titled "Open a student's report" and "Print or save the report".
  - The new sentences after carried passages ("The name is not saved.", "When you open the report, the dates cover the whole log.").
  - The "Recorded on another device?" help box replacing "Choose the data file".
  - "Episode details table" in place of "Individual entries table".
  - The comment text in the picture.
  - New callouts "Check the student", "Teacher comments" and "Find the saved copy".
