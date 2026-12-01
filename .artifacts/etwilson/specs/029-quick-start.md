---
number: 029
story: STR-028
status: complete
completed: 2026-12-01
created: 2026-11-30
base_branch: main
depends_on: [STR-027]
scope_files:
  - guides/quick-start.html
  - guides/guide.css
  - e2e/support/screens.ts
  - e2e/support/guide-labels.ts
  - e2e/quick-start-walkthrough.e2e.ts
---

# Feature: Quick Start guide

## Summary
Writes the Quick Start, the one-page guide that takes a teacher from the zip they were given to a first saved episode, a downloaded copy of the log and a first report. Its wording comes from the original `reference/No-Hitting-Quick-Start.pdf`. It changes only where the rebuilt app needs it: one file instead of two, "episode" for "incident", choosing the student from the list, a "Keep a copy" step, and a report built from the app's own data. Every on-screen label the page names is marked using the guide pipeline's label-mark convention, so label conformance checks it. A new walkthrough e2e reads the page's marks in written order and drives the built app with them, from an empty browser to Student A's report. The two app strings deferred to this epic are checked against the guide. Neither disagrees with it, so neither changes.

---

## Requirements
- `guides/quick-start.html` contains, in this order: the heading, the intro paragraphs, then the sections "Set it up once", "Record an episode", "Keep a copy" and "When you want a report", then the "Want to see a sample first?" line.
- `pnpm release` prints the Quick Start as exactly one US letter page, styled only by `guides/guide.css`. Body text is never smaller than the stylesheet's body size.
- The wording carries over from the original. It changes only where the rebuilt app needs it (see "Guide content" below).
- "Set it up once" names `Safe-Hands-Log.zip`, the `Safe Hands Log` folder and `Safe-Hands-Log.html` exactly. It says how to find Downloads on Windows and on a Mac, and what extracting looks like on each.
- Every on-screen label the page names carries `data-ui` and resolves to a `data-screen` that is a `GUIDE_SCREENS` key. The label-conformance e2e passes for the Quick Start.
- File and folder names, and anything that is not an app label, are bold without `data-ui`.
- The three walkthrough sections carry `data-walkthrough`: "Record an episode", "Keep a copy" and "When you want a report".
- The walkthrough e2e starts from a fresh browser with no stored data, on the built file at 1280 x 900. It takes the `data-ui` marks inside `data-walkthrough` sections in document order and acts on each in turn. It ends with:
  - one saved episode for Student A;
  - a downloaded CSV named `Safe-Hands-Log-Student-A-<date>.csv`;
  - "Report for Student A" on screen with report content.
- The walkthrough fails when:
  - the guide's walkthrough marks differ from its step list, by label, match mode or order;
  - a step's label cannot be found on the current screen;
  - a step does not reach the state the next step needs.
- The Students-screen empty-state sentence and `savedAsMessage` stay exactly as they are.

---

## Scope

### In Scope
- The Quick Start content in `guides/quick-start.html`.
- Small additions to `guides/guide.css` for numbered steps and section spacing, if the guide needs them.
- New `GUIDE_SCREENS` entries: `skills`, `record-computer`, `record-saved`, `student-downloaded`.
- Exporting `isLabelOnScreen` from `e2e/support/guide-labels.ts`, if the guide pipeline did not already export it.
- `e2e/quick-start-walkthrough.e2e.ts`.
- Checking the two deferred app strings and recording the decision.

### Out of Scope
- Phone steps. These go in the FAQ (STR-030). The Quick Start has one pointer to it.
- Screenshots or callouts. The original Quick Start has none.
- Printing the report or the staff sheet, beyond the intro's pointer to the staff recording sheet.
- Restore steps. "Keep a copy" says the file brings the student back and points to the FAQ.
- Any app text or label change, including the two deferred strings. See the decision below.
- Changing the release pipeline, the label-mark convention or `GUIDES`.

---

## Technical Approach

- **Entry points:**
  - `guides/quick-start.html`, a static file with no `<script>`, linking `guide.css`.
  - The walkthrough runs in `pnpm test:e2e`: the main config's `**/*.e2e.ts` picks it up.
  - The PDF and the one-page check come from the existing `pnpm release`.

### Guide content

The text below is the intended page. The coder may tighten words to fit one page, but must keep:
- the section order;
- every mark, in this order;
- the exact file names;
- every "kept from the original" sentence, in substance.

If it overflows, trim the additions first: the Mac shortcut, then "No internet is needed." Never trim the original's carried-over sentences.

Notation:
- `[[Label]]` is a `data-ui` mark (exact).
- `[[~Label]]` is `data-ui="contains"`.
- `@screen` is the mark's `data-screen`. Put it on the mark or on an enclosing `<p>`/`<li>`.
- `**x**` is plain bold, with no mark.

> **H1: Safe Hands Log Quick Start**
>
> Use Safe Hands Log to record episodes and prepare reports on your computer.
>
> **Prefer a clipboard or sharing data collection with another staff member?** Click [[Staff recording sheet]]@student on the student's page and print the sheet. Check off what happened, jot notes on the back, and enter the episodes when you're back at your computer.
>
> **Logging on your phone is optional.** To prepare reports on your computer, you'll need to move the student's downloaded log from your phone to your computer. See the FAQ for those steps. Try the whole process with one pretend episode before collecting student data.
>
> **H2: Set it up once**
> 1. Find **Safe-Hands-Log.zip** in your **Downloads** folder. On Windows, open **File Explorer** (the folder icon on the taskbar) and click **Downloads** on the left. On a Mac, open **Finder** (the blue-and-white face in the Dock) and click **Downloads** in the sidebar, or press Option-Command-L.
> 2. Extract it. On Windows, right-click **Safe-Hands-Log.zip**, choose **Extract All**, then click **Extract**. A window opens showing the **Safe Hands Log** folder. On a Mac, double-click **Safe-Hands-Log.zip**. A **Safe Hands Log** folder appears next to it. Keep the ZIP as a clean master copy.
> 3. Move the **Safe Hands Log** folder to **Documents** or to the place your school uses for student records.
> 4. Open your **Safe Hands Log** folder and double-click **Safe-Hands-Log.html**. It opens in your web browser. No internet is needed.
>
> **H2: Record an episode** *(data-walkthrough)*
> 1. Click [[Add your first student]]@students-empty. Enter a short label like *Student A* in [[New student label]]@add-student-dialog and click [[Add student]]@add-student-dialog. A short label helps keep the student's name out of the log and downloaded filename.
> 2. The skills screen opens with four suggested skills. Change them to the skills the student is working on and click [[Save skill labels]]@skills. Then click [[Back to Student A]]@skills and click [[Record an episode]]@student.
> 3. Choose an answer under [[What was happening?]]@record-computer and under [[What happened just before?]]@record-computer. Under [[What did the student do?]]@record-computer, select [[Hit]]@record-computer, [[Used a skill]]@record-computer, or both. If you select [[Used a skill]]@record-computer, choose the skill the student used.
>
>    **Entering an episode later?** After your first choice, click [[Change time]]@record-computer and enter when the episode actually happened.
> 4. Click [[Save episode]]@record-computer. Look near the top of the screen for [[~Saved for]]@record-saved followed by the student's label. Record another straight away, or click [[Done recording]]@record-saved to go back to the student's page.
>
> **H2: Keep a copy** *(data-walkthrough)*
> 1. On the student's page, click [[Download log for Excel (.csv)]]@student. This makes a copy of all saved entries for that student. Excel is optional.
> 2. Look for [[~Saved as]]@student-downloaded followed by the file's name, which includes the student label and download date. If your browser asks where to save the file, choose your **Safe Hands Log** folder. If it saves the file to **Downloads**, open that folder and move the file into **Safe Hands Log**.
> 3. Your browser keeps what you save, but browser data can be lost, for example when it is cleared. The downloaded file is the copy that brings the student back. See the FAQ to restore a student from it.
>
> **H2: When you want a report** *(data-walkthrough)*
> 1. Click [[Report]]@student on the student's page, or next to the student's label on the Students screen. The report uses every entry saved in the app, so you don't need to open a downloaded file.
> 2. To report on part of the log, change [[From]]@report and [[Through]]@report.
>
> **Want to see a sample first?** Before you add a student, click [[See a sample report]]@students-empty.

Notes on the wording:
- **Steps** are `<ol>` items, or `<p>`s with a bold "1." as in the original. Either works, as long as the original's look (bold step numbers, labels in bold) holds.
- **No new advice.** The epic rules out changing what the originals advise, so do not add recording or backup advice beyond what is written here.
- **The heading** "Safe Hands Log Quick Start" matches the original. The pipeline spec allows this rewording. `GUIDES[0].title` and `<title>` stay as they are.

### Walkthrough step list (pinned)
`e2e/quick-start-walkthrough.e2e.ts` declares `STEPS`, an ordered array of `{ label: string; match: 'exact' | 'contains'; act: (page: Page, ctx: WalkCtx) => Promise<void> }`. The guide's walkthrough marks must equal `STEPS.map(({ label, match }) => ({ label, match }))` exactly. Each `act` finds its element from the step's label, acts on it, and asserts the state the next step needs.

| # | Label (match) | Act and resulting state |
| --- | --- | --- |
| 1 | Add your first student | Click the button. Dialog "Add a student" is visible. |
| 2 | New student label | `getByLabel(label, { exact: true }).fill('Student A')` |
| 3 | Add student | Click the dialog's button. h1 "Skills for Student A" appears. |
| 4 | Save skill labels | Click it. Status shows "Skill labels saved for Student A." |
| 5 | Back to Student A | Click the link. h1 "Student A" appears. |
| 6 | Record an episode | Click the link. h1 "Record an episode for Student A" appears. |
| 7 | What was happening? | Check the first radio in `getByRole('group', { name: label })`. |
| 8 | What happened just before? | Check the first radio in that group. |
| 9 | What did the student do? | Expect the group visible. No action. |
| 10 | Hit | Check the checkbox. |
| 11 | Used a skill | Click the button. Dialog "Which skill did the student use?" opens. |
| 12 | Used a skill | In that dialog, click the first skill button. The dialog closes and the outcome button is `aria-pressed="true"`. |
| 13 | Change time | Click the button. Textbox "Episode date and time" is visible. Leave the value as is. |
| 14 | Save episode | Click the button. |
| 15 | Saved for (contains) | Expect a status containing "Saved for Student A". |
| 16 | Done recording | Click the link. h1 "Student A" appears. |
| 17 | Download log for Excel (.csv) | `waitForEvent('download')` and click. The suggested filename matches `/^Safe-Hands-Log-Student-A-\d{4}-\d{2}-\d{2}\.csv$/`. Store the name and file path in `ctx`. |
| 18 | Saved as (contains) | Expect a status containing `Saved as ${ctx.filename}`. |
| 19 | Report | Click `getByRole('link', { name: 'Report', exact: true })`. h1 "Report for Student A" appears. |
| 20 | From | Expect `getByLabel('From', { exact: true })` visible. |
| 21 | Through | Expect `getByLabel('Through', { exact: true })` visible. |

**Reading the marks:**
- Use a separate `browser.newContext()` with no network guard, because the guard admits only the built file.
- Open `pathToFileURL('guides/quick-start.html')`.
- Evaluate `[...document.querySelectorAll('section[data-walkthrough] [data-ui]')]`, mapping each to `{ label: textContent trimmed with whitespace collapsed, match: getAttribute('data-ui') === 'contains' ? 'contains' : 'exact' }`. This is the same normalisation as `readLabelMarks`.

**Driving the app:**
- New context, then `openApp(page, context, { width: 1280 })` with no `students`, so storage starts empty.
- Assert `openApp` lands on the empty Students screen.
- Run each step inside `test.step(\`Quick Start step ${n}: ${label}\`)`. Before acting, assert `isLabelOnScreen(page, mark)` is true, with message `Quick Start label "<label>" is not on the current screen`.
  - Skip that pre-check for step 12 only, because the step 11 dialog covers the outcome button. Its act finds the dialog opened by that label instead.

**After the last step:**
- Stored data, read from `localStorage[STORAGE_KEY]`, has one student labelled "Student A" with exactly one episode. That episode has `hit: true` and a non-empty `skill`.
- The downloaded file's text has a header row and exactly one data row, and contains "Student A".
- The text "No episodes have been recorded" is not on screen.
- `expectNoNetwork(record)` passes.

### New screen-list entries (`e2e/support/screens.ts`)
All entries use `[STUDENT_A]`, width 1280 and the default height. Add them to the existing `GUIDE_SCREENS` object; do not create a second list.

| Name | Hash | Setup |
| --- | --- | --- |
| `skills` | `#/students/student-a/skills` | none |
| `record-computer` | `#/students/student-a/record` | Check the first radio in group "What was happening?", then wait for button "Change time" to be visible. |
| `record-saved` | `#/students/student-a/record` | Check the first radio in each of "What was happening?" and "What happened just before?", check "Hit", click "Save episode", then wait for link "Done recording". |
| `student-downloaded` | `#/students/student-a` | `Promise.all([page.waitForEvent('download'), click "Download log for Excel (.csv)"])`, then wait for a status containing "Saved as". |

The existing `guide-screens.e2e.ts` smoke test then proves all four open offline. `pnpm release` captures them as screenshots no guide uses yet, which is harmless.

### Exposed contract
- **Screen names:**
  - Adds `skills`, `record-computer`, `record-saved` and `student-downloaded` to `GuideScreenName`.
  - Later guides (Teacher Guide, FAQ) may mark labels on them, and must not redefine them.
- **Helper:**
  - `export function isLabelOnScreen(page: Page, mark: LabelMark): Promise<boolean>` from `e2e/support/guide-labels.ts`.
  - The signature is as the pipeline spec describes it. If it is already exported, change nothing.
- **Section attribute:**
  - `data-walkthrough` on a guide `<section>` marks it as driven by a walkthrough e2e. It has no styling and does not affect label conformance.

### Key design decisions
- **The walkthrough is bound to the guide by comparing mark lists, not by parsing prose.** Reordering, renaming, adding or removing a walkthrough mark makes the equality assertion fail with a readable diff. The step table then shows the order a reader follows. This catches a guide that drifts from the app, and a guide whose steps no longer chain.
- **Record is driven at 1280.** That is the Quick Start's computer path, where all three questions show at once. The 390 `record` entry stays for the illustrated guide.
- **"Change time" is shown, not used to back-date.** Setting a past time would only test the date field, which no guide step names. The step proves the control is where the guide says.
- **The intro's staff sheet line names only "Staff recording sheet".** Naming "Print staff sheet" too would need another screen entry, and printing is out of scope here.
- **Restore is a pointer to the FAQ.** Naming its button would pull a Restore flow into the walkthrough. The FAQ owns Restore (epic).
- **Both deferred app strings stay unchanged.** This cites lead-decisions, "A place for everything": the "Download-location wording" and "Empty-state sentence (spec 008)" entries.
  - `savedAsMessage` says "Saved as <file>. Your browser usually puts downloads in your Downloads folder." The guide says to look for "Saved as" and the file name, and that the file goes to Downloads unless the browser asks. The guide adds the move into `Safe Hands Log`, which the message does not contradict.
  - The empty-state sentence describes what the app is for. The guide's intro says the same thing in different words and does not contradict it.
  - The story allows a rewording only on disagreement, so neither changes. Record this in the run's `decisions.md`.

---

## Success Criteria
- [ ] `pnpm release` exits 0. Its `pdfProblems` check passes for `Safe-Hands-Log-Quick-Start.pdf` with `exactPageCount: 1`, so the PDF is one 612 x 792 pt page.
- [ ] `guides/quick-start.html` has `<h1>` "Safe Hands Log Quick Start". It has `<h2>`s in this order: "Set it up once", "Record an episode", "Keep a copy", "When you want a report". The "Want to see a sample first?" line comes after the last section.
- [ ] The page contains the literal strings `Safe-Hands-Log.zip`, `Safe-Hands-Log.html`, `Safe Hands Log` (the folder), `Extract All`, `File Explorer` and `Finder`. It contains no `No-Hitting`, `NoHitting`, `incident` or `Logging for`.
- [ ] The guide's `data-ui` marks, in document order, are exactly the labels and screens in the content above:
  - 2 outside `data-walkthrough` sections: "Staff recording sheet" (first), and "See a sample report" (last);
  - 21 inside, matching the step table.

  The label-conformance test in `e2e/guide-labels.e2e.ts` passes for the Quick Start.
- [ ] `e2e/quick-start-walkthrough.e2e.ts` passes in `pnpm test:e2e`. It ends with one stored episode for Student A (`hit: true`, a skill set), a downloaded `Safe-Hands-Log-Student-A-YYYY-MM-DD.csv` with one data row, and h1 "Report for Student A" with no "No episodes have been recorded" text.
- [ ] The walkthrough's equality check fails when the guide's walkthrough marks differ from `STEPS`. The coder proves this once, by temporarily swapping two marks, and records it in `review-notes.md`. No permanent fixture is added.
- [ ] `guide-screens.e2e.ts` opens `skills`, `record-computer`, `record-saved` and `student-downloaded` offline with no network request.
- [ ] `src/lib/browser/download.ts` and `src/lib/screens/StudentsScreen.svelte` are unchanged in the diff. `decisions.md` records that both deferred strings were kept, citing the two lead-decisions entries.
- [ ] `guides/quick-start.html` has no `<script>`. `tests/guide-stylesheet.test.ts` still passes, including the no-stray-hex rule for any `guide.css` additions. `pnpm lint` and `pnpm type-check` pass.

---

## Tasks
- [ ] **Screen entries and helper export:**
  - Add the four `GUIDE_SCREENS` entries to `e2e/support/screens.ts`.
  - Export `isLabelOnScreen` from `e2e/support/guide-labels.ts` if it is not exported already.
  - Run `guide-screens.e2e.ts` and confirm all entries open offline before writing guide marks against them.
- [ ] **Walkthrough e2e (red first):**
  - Write `e2e/quick-start-walkthrough.e2e.ts` with `STEPS`, the guide-mark reader and the final-state assertions.
  - It fails against the title-only skeleton guide, because the marks list is empty.
  - Get reviewer approval of the step table before writing the guide.
- [ ] **Write the Quick Start:**
  - Write `guides/quick-start.html` from the content above, with marks, `data-screen` and `data-walkthrough`.
  - Add any `guide.css` rules needed for step numbering and spacing, using tokens only.
  - Run label conformance and the walkthrough until both pass.
- [ ] **Fit and release check:**
  - Run `pnpm exec playwright test -c playwright.release.config.ts` (after `pnpm build`), then `pnpm release`.
  - Confirm one page. If it overflows, trim in the order given above. Never drop below the stylesheet's body size.
  - Read the PDF once for layout: bold labels, no orphaned heading at the page bottom.
  - Record the deferred-strings decision in `decisions.md`.

---

## Considerations
- **"Back to Student A" depends on the label typed.**
  - The guide uses it as the worked example for *Student A*.
  - The walkthrough types exactly "Student A".
  - The `skills` screen seeds `STUDENT_A` (label "Student A").
  - All three agree. Do not mark it `contains` "Back to": a bare prefix would match other back links and weaken the check.
- **"Change time" appears only after the first choice,** because the time stamps on the first tap. That is why `record-computer` has a setup step, and why the guide says "After your first choice".
- **"Used a skill" turns into the skill name once one is chosen.** The second "Used a skill" mark (step 12) is checked by conformance against `record-computer`, where nothing has been chosen yet. In the walkthrough, its act works in the dialog step 11 opened.
- **"Report" on the Students list has `aria-label="Report for <label>"`.** Its accessible name is not "Report", so the walkthrough uses the student page's "Report" link, whose name is exact. Conformance for the mark (`@student`) also passes through the student page's link. The list mention is plain prose.
- **"See a sample report" is only on the empty Students screen.** That is why the guide says "Before you add a student".
- **"Save episode" is disabled until the draft is complete.** It is still visible, so conformance on `record-computer` passes. In the walkthrough it is enabled by step 14.
- **Downloads in e2e:**
  - Playwright contexts accept downloads by default. Do not pass `acceptDownloads: false`.
  - `student-downloaded`'s setup and walkthrough step 17 must start `waitForEvent('download')` before the click, as `e2e/download-and-restore.e2e.ts` does.
- **Status lines.** The record "Saved for…" status and the student-page "Saved as…" status are `<p role="status">` near the top of each screen. "Look near the top of the screen" replaces the original's "below the button" because the layout changed.
- **Fitting one page.** The setup section is longer than the original's. If the page overflows at the stylesheet's sizes, tighten spacing in `guide.css` (margins between sections and steps) before trimming words. Then trim only in the order given.
- **Setup steps are not driven by a browser.** The zip read-back in `pnpm release` proves the zip holds `Safe Hands Log/` and `Safe-Hands-Log.html`, as "Set it up once" describes.
- **Assumptions (record in `decisions.md`):**
  - Finder's icon is described as "the blue-and-white face in the Dock". Option-Command-L opens Downloads.
  - Windows' Extract All opens a window that shows the extracted `Safe Hands Log` folder. By default it extracts into a folder named after the zip, so the window opens one level above `Safe Hands Log`, and the wording "a window opens showing the Safe Hands Log folder" stays true.
  - "Keep a copy" says only what the story asks (the file is the copy that brings the student back) and adds no backup schedule, because the epic rules out new advice.
