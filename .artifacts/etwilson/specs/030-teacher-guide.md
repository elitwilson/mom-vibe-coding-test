---
number: 030
story: STR-029
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-027, STR-024, STR-025]
scope_files:
  - guides/teacher-guide.html
  - guides/guide.css
  - e2e/support/screens.ts
  - e2e/teacher-guide.e2e.ts
  - e2e/release/guides.release.ts
  - e2e/support/print.ts
  - scripts/release-check.ts
  - scripts/release-check.test.ts
  - tests/guide-stylesheet.test.ts
---

# Feature: Teacher Guide

## Summary
Fills `guides/teacher-guide.html` with the original Teacher Guide's advice, section by section and paragraph by paragraph, changing only what the rebuilt app requires: references to the app's screens and controls now name where each control lives (the Record an episode screen, the student's Staff recording sheet screen, the report screen's Teacher comments and print checkboxes), and the Phone paragraph says the report is part of the app. Every on-screen label the guide names carries a `data-ui` mark and a `data-screen`, so the existing label-conformance e2e proves each label exists on its screen. `pnpm release` prints it as three US letter pages, like the original: page 1 holds the intro, "Choose how to record episodes" and "Agree on what counts as one episode"; page 2 "Work with other staff"; page 3 "Using the report at a family or team meeting". Each page has a running footer, "Safe Hands Log | Teacher Guide" at the left and the page number at the right. The app does not change.

---

## Requirements
- The Teacher Guide source holds the original's sections and paragraphs in the original order, with the exact wording under "Guide content" below.
- Every on-screen label the guide names is marked with `data-ui` and resolves to a `data-screen` that is a `GUIDE_SCREENS` key. The label-conformance e2e passes for the Teacher Guide.
- No part of the guide describes the original's layout or wording that the rebuild dropped: "Logging for", "data-entry page", "staff recording sheet section", "report page", "CSV", "incident", "collapse".
- The printed guide is exactly three US letter pages. Page 2 begins with "Work with other staff". Page 3 begins with "Using the report at a family or team meeting".
- Every printed page has a running footer in its bottom margin that reads `Safe Hands Log | Teacher Guide` followed by that page's number.
- The running footer appears only on guides that ask for it. The Quick Start, FAQ and Illustrated Instructions print exactly as they did before this change.
- The guide source has no `<script>`, links only `guide.css`, and introduces no hex colour outside `guide.css`'s token block.

---

## Scope

### In Scope
- The full content of `guides/teacher-guide.html`, with label marks.
- An opt-in running footer in `guides/guide.css`, used by the Teacher Guide (the FAQ story can opt in the same way).
- A `footer` field on `GuideSource` and a pure `footerProblems` check in `scripts/release-check.ts`; the release run asserts it for any guide that sets `footer`.
- `GUIDES`: the Teacher Guide entry gains `exactPageCount: 3` and `footer: 'Safe Hands Log | Teacher Guide'`.
- `GUIDE_SCREENS` entries the guide's marks need: `record-computer` and `staff-sheet` if absent (shared with siblings), and new `report-comments`.
- `e2e/teacher-guide.e2e.ts`: content, forbidden-phrase, page and footer proofs, run in `pnpm test:e2e`.

### Out of Scope
- Changing the guidance itself: definitions, examples, meeting scripts, "Student said" advice, the "John" example.
- Screenshots or callouts.
- Any change under `src/`.
- Footers on the other three guides.

---

## Technical Approach

- **Entry points:** `guides/teacher-guide.html` (content); `pnpm release` (prints it); `pnpm test:e2e` (label conformance, which already loops over all `GUIDES`, plus the new `e2e/teacher-guide.e2e.ts`).

### Guide structure
- Keep the skeleton's `<head>` (`<title>Safe Hands Log – Teacher Guide</title>`, `guide.css` link). Replace the body.
- `<body class="guide-teacher">`. The class opts the document into the Teacher Guide's named page (footer, below).
- Title block, as in the original: `<h1>Safe Hands Log</h1>` then `<p class="guide-subtitle">Teacher Guide</p>`. Style `.guide-subtitle` in `guide.css` like an `h2` (primary colour, heading size, bold), with tokens only.
- Each top-level section is a `<section>` with an `<h2>`. Subsections are `<h3>`. Paragraphs are `<p>`.
- The "Work with other staff" and "Using the report at a family or team meeting" sections carry `class="page-break"`; `guide.css` gets `.page-break { break-before: page; }`.
- Emphasis that is not an app label (run-in lead-ins such as "Computer or clipboard.", "one entry for the whole episode", "recorded episodes", "Before sharing", the guide names "Illustrated Instructions" and "FAQ") uses `<strong>`. Example skills ("Ask for a turn", "Show a break card") use `<em>`, as in the original. Only app labels use `data-ui` (which `guide.css` already makes bold).
- `data-screen` goes on the `<p>` (or the mark itself) nearest the marks, as listed below; there is no single screen for a whole section.

### Guide content
Text is exact. Curly apostrophes and quotes (`’ “ ”`) as in the original. Markup legend: `[b]…[/b]` = `<strong>`, `[i]…[/i]` = `<em>`, `{label}` = `<b data-ui>label</b>` (exact), `{~label}` = `<b data-ui="contains">label</b>`, and `@screen` after a paragraph = `data-screen="screen"` on that `<p>`; `{label@screen}` = `data-screen` on that mark itself (it overrides the paragraph's).

**Intro** (no heading after the title block)

> The Quick Start sheet will help you set up Safe Hands Log. The [b]Illustrated Instructions[/b] show you where to click, and the [b]FAQ[/b] helps you find and move your files. Use this guide when deciding what to record, working with other staff, or preparing for a meeting.

**h2 "Choose how to record episodes"**

> [b]Computer or clipboard.[/b] Enter episodes directly on the computer, or jot them down on a staff recording sheet and enter them later. When you log and make the report on the same computer, there’s no file to send between devices. Each Staff Recording sheet has five episode rows. Use the back for notes. Write the episode number beside a note on the back so you can match it to the right box.

> [b]Phone.[/b] Enter episodes as they happen. The report is part of the app, so you can make and show it on the same phone. If you’d like to use your own phone for student records, check with your school about where to keep and transfer the files.

**h2 "Agree on what counts as one episode"**

> Describe hitting in words another adult could use to identify it, such as “striking another person with an open hand or fist.” Agree on what falls outside your definition, such as an accidental bump or a high five. Decide how you’ll recognize the end of an episode. For example, the student might leave the situation and settle into another activity. Use the program’s default description if it fits, or save your team’s wording in {What counts as one episode?@staff-sheet} on the student’s {Staff recording sheet@student} screen.

**h3 "Record hitting"** — paragraph `@record-computer`

> Record [b]one entry for the whole episode[/b], even if the student hits several times. If a student hits twice while waiting for a turn and then asks for help in the same situation, mark both {Hit} and {Used a skill} in that entry. Start a new entry when the first situation has ended and another one begins later.

**h3 "Record skill use"** — paragraph `@record-computer`

> Watch for the skill in the kinds of challenging situations you’re monitoring. If the student asks for space while classmates crowd the lunch line and doesn’t hit, record {Used a skill}. Keep planned rehearsals separate from the episode counts so the report shows what the student did during actual episodes. If the student tries several skills during one episode, enter the main one your team is watching for. You can mention another skill in {Teacher comments@report-comments} on the report screen if it would help the family.

**h2 "Work with other staff"** (`class="page-break"`)

**h3 "Choose a skill the student can use in the moment"**

> One skill is enough to start. Choose something you can teach and staff can recognize. [i]Ask for a turn[/i] might fit a playground game. [i]Show a break card[/i] might fit a student who has trouble finding words when a task feels hard. Tell staff what using the skill looks or sounds like, and when they can give a brief reminder. If you add, rename, or remove a skill, earlier entries keep the wording you saved when you recorded them.

**h3 "Hand off the staff recording sheet"**

> Before another adult covers recess, lunch, or another activity, check that the sheet has the correct student label and skills. Point out what counts as one episode and where to return the sheet. Each row has its own setting choices. Check one setting, one event, and Hit, one skill, or both if both happened. Walk through one example with hitting [b]and[/b] one with skill use alone. Ask staff to record successful skill use even when the activity continues smoothly.

> If you have a chance to check in with the student, you might ask, “Was there a tricky moment today? What did you do?” You can jot down what the student says on the back of the Staff Recording sheet, alongside any other notes from staff or the teacher. Label it “Student said” so it’s clear which details came from the student.

**h3 "Enter paper observations later"** — paragraph `@record-computer`

> Check whether someone has already logged the episode. On the {~Record an episode} screen, choose the setting and use {Change time} to enter when it actually happened. For {What happened just before?}, record what staff saw at the start of the episode. Choose {Unknown} when no one saw what came just before. Keep paper notes with your school’s student records and summarize any detail that would help the family in {Teacher comments@report-comments} on the report screen.

**h2 "Using the report at a family or team meeting"** (`class="page-break"`)

**h3 "Read the report in context"**

> Start with the {~Skills@report} section. The teaching list shows what the student is working on. The table shows where and when someone recorded a skill attempt. If the goals changed, you may see an earlier skill in the table and a newer goal in the teaching list. The table shows the attempts someone entered. A student may also have used a skill in a moment no one saw or logged.

> The totals and graphs count [b]recorded episodes[/b]. Before comparing weeks, consider attendance, who was available to observe, and how often the student took part in the activities. If a day or time stands out, ask what usually happens then. If both a setting and a preceding event stand out, use {Setting and what happened just before@report} on the report screen to see whether they occurred together. Use that pattern to decide what to observe or support next.

**h3 "Start with the skill and agree on one next step"**

> [b]Open with what the student is learning.[/b] “We’re helping John ask for help when waiting gets hard. At recess, we recorded one time he asked for help without hitting and another time he tried asking for help in an episode that included hitting.”

> [b]Share one pattern and invite the family’s perspective.[/b] “Several entries came after waiting for a turn during playground games. Are there times when asking for help is easier for John? What words or signals work at home?”

> [b]Agree on something to try and when to check back.[/b] “Before the next game, we’ll remind John how to ask for help. Over the next week, we’ll watch for when he tries it. At our next check-in, we’ll look at what happened.”

> [b]Before sharing[/b], check the student name or label and the dates. Check {Include teacher comments} and use {Teacher comments} for a short note about the plan. Check {Include individual entries in print} if the team needs to review specific episodes. — paragraph `@report-comments`

**Changes from the original, and why** (for the reviewer; not guide text):
| Original | Now | Reason |
| --- | --- | --- |
| "You can make and show the report on the same phone." | "The report is part of the app, so you can make and show it on the same phone." | Story AC: the Phone paragraph reflects that the report comes from the app itself. |
| "in What counts as one episode? in the staff recording sheet section" | "in **What counts as one episode?** on the student’s **Staff recording sheet** screen" | No sections; the field is on its own screen, reached from the student's page. |
| "On the data-entry page" | "On the **Record an episode** screen" | Story. |
| "in Teacher comments" (twice) | "in **Teacher comments** on the report screen" | Names where the field now lives. |
| "Use Teacher comments for a short note" | "Check **Include teacher comments** and use **Teacher comments** for a short note" | The field appears only after its checkbox is checked (spec 026). |
| "Include Individual entries in print if…" | "Check **Include individual entries in print** if…" | The app's checkbox label wins over the original's wording (story decision). |
| Title block | unchanged in content ("Safe Hands Log" / "Teacher Guide") | |

"Hit" in "Check one setting, one event, and Hit, one skill…" names a box on the paper sheet, not an on-screen label; it stays unmarked and unbolded, as in the original.

### Label marks and screens
| Label | Mode | Screen | What it matches in the built app |
| --- | --- | --- | --- |
| What counts as one episode? | exact | `staff-sheet` | the description field's label |
| Staff recording sheet | exact | `student` | the student page's link |
| Hit | exact | `record-computer` | the outcome checkbox |
| Used a skill | exact | `record-computer` | the outcome button (no skill chosen) |
| Record an episode | contains | `record-computer` | h1 "Record an episode for Student A" |
| Change time | exact | `record-computer` | the time line's button (shown once a setting is chosen) |
| What happened just before? | exact | `record-computer` | the group legend |
| Unknown | exact | `record-computer` | the just-before tile |
| Teacher comments | exact | `report-comments` | the comments textbox label (and section heading) |
| Skills | contains | `report` | h2 "Skills Student A is working on" |
| Setting and what happened just before | exact | `report` | the disclosure summary |
| Include teacher comments | exact | `report-comments` | the checkbox (still visible after checking) |
| Include individual entries in print | exact | `report-comments` | the checkbox |

### Screen-list entries (`e2e/support/screens.ts`)
Add to the existing `GUIDE_SCREENS` object; never a second list. All use `[STUDENT_A]`.
- **`record-computer`** — declared by the Quick Start spec (`029-quick-start.md`): `#/students/student-a/record`, width 1280, default height; setup checks the first radio in group "What was happening?", then waits for button "Change time" to be visible. If it is already in `screens.ts`, reuse it unchanged. If not, add it with exactly that definition.
- **`staff-sheet`** — declared by the Illustrated Instructions part 1 spec (`032-illustrated-instructions-app.md`): `#/students/student-a/staff-sheet`, width 1280, no setup. If present, reuse it (with whatever crop/anchors it carries). If not, add `{ hash: '#/students/student-a/staff-sheet', width: 1280, students: [STUDENT_A] }`; that spec adds its crop and anchors later.
- **`report-comments`** (new) — `#/students/student-a/report`, width 1280; setup:
  ```ts
  await page.getByRole('checkbox', { name: 'Include teacher comments' }).check();
  await page.getByRole('textbox', { name: 'Teacher comments' }).waitFor();
  ```
  If an entry with the same pictured state already exists under another name when this is built, reuse it and point the marks at it.
- `student` and `report` already exist and are used unchanged.

### Running footer (`guides/guide.css`)
Chromium (Playwright 1.65) supports CSS page-margin boxes and named pages. The footer is opt-in by named page so the other guides are unaffected:

```css
/* Running footer styling; generates nothing on pages whose named page sets no content. */
@page {
  @bottom-left { font-family: var(--font-sans); font-size: 9pt; color: var(--color-ink-muted); }
  @bottom-right { font-family: var(--font-sans); font-size: 9pt; color: var(--color-ink-muted); }
}
@page teacher-guide {
  @bottom-left { content: 'Safe Hands Log  |  Teacher Guide'; }
  @bottom-right { content: counter(page); }
}
body.guide-teacher { page: teacher-guide; }
```
- Margin-box properties cascade across matching `@page` rules. If, in practice, the styling rule does not reach the named page's boxes, repeat the font declarations inside `@page teacher-guide`. If `var()` does not resolve inside margin boxes, the footer still prints in a default font; that is acceptable (the proof checks text and position, not colour). Do not introduce hex literals to work around it.
- **Fallback only if margin boxes do not render at all** in the bundled Chromium: use `page.pdf`'s `displayHeaderFooter` with a `footerTemplate` built from the guide's `footer` string, passed through a new optional `printToPdf` option. Record the switch in `decisions.md`. The footer proof below is the same either way.

### Footer check (`scripts/release-check.ts`)
```ts
export interface GuideSource {
  source: string;
  pdf: string;
  title: string;
  exactPageCount?: number;
  /** Running footer text expected at the bottom of every page, before the page number. */
  footer?: string;
}

export interface PdfTextRun { text: string; x: number; y: number } // y from the top of the page, in pt

/**
 * For each page, joins (by ascending x, single spaces, whitespace collapsed) the runs whose y is inside
 * the bottom margin (y > pageHeightPt - bottomMarginPt) and expects exactly `${footer} ${pageNumber}`.
 * Returns one problem per mismatching page, naming the file, page number, actual and expected text.
 */
export function footerProblems(
  fileName: string,
  pageText: readonly (readonly PdfTextRun[])[],
  footer: string,
  options?: { pageHeightPt?: number; bottomMarginPt?: number }, // defaults 792 and 54 (guide.css's 0.75in)
): string[];
```
- `PdfTextRun` is structurally the same as `PdfTextItem` in `e2e/support/print.ts`; it is declared here so this Node-side module imports nothing from e2e code (same reason as `PdfPages`).
- `GUIDES` Teacher Guide entry becomes `{ source: 'guides/teacher-guide.html', pdf: 'Safe-Hands-Log-Teacher-Guide.pdf', title: 'Teacher Guide', exactPageCount: 3, footer: 'Safe Hands Log | Teacher Guide' }`. (pdf.js joins with single spaces, so the double spaces in the CSS content collapse to `Safe Hands Log | Teacher Guide`.)
- `e2e/release/guides.release.ts`: after `pdfProblems`, when `guide.footer` is set, assert `footerProblems(guide.pdf, printed.pageText, guide.footer)` is `[]` with the problems as the message.
- The existing unit test asserting that only the Quick Start has `exactPageCount` is updated to the new truth (Quick Start 1, Teacher Guide 3).

### Teacher Guide proofs (`e2e/teacher-guide.e2e.ts`, in `pnpm test:e2e`)
The guide is static HTML with no images, so it can be opened and printed without the release run.
- **Content in order:** open `guides/teacher-guide.html` over `file://`. Collect, in document order, the whitespace-collapsed `textContent` of every `h1, .guide-subtitle, h2, h3, p` in `body`. Assert it equals an expected array of literal strings: the title block, then every heading and paragraph under "Guide content" above, with markup removed. This pins wording and order.
- **Forbidden phrases:** the body's `textContent` contains none of `Logging for`, `data-entry page`, `staff recording sheet section`, `report page`, `CSV`, `incident`, `collapse` (case-insensitive).
- **Pages and footer:** `printToPdf(page, 'e2e-output/teacher-guide.pdf', { printBackground: true })`. Assert `pageCount === 3`; `pageString(pdf, 1)` starts with `Work with other staff`; `pageString(pdf, 2)` starts with `Using the report at a family or team meeting`; and `footerProblems('teacher-guide.pdf', pdf.pageText, 'Safe Hands Log | Teacher Guide')` is `[]`.
  - `pageString` joins pdf.js content order. If margin-box text comes first in that order, compare against the page's text with footer runs (y > 738) removed instead; the requirement is that the page's body begins with that heading.
- **No footer elsewhere:** print `guides/quick-start.html` the same way and assert no text run on any page has y > 738 (the footer is opt-in). One guide suffices to prove the opt-in; do not repeat it for all four.

- **Exposed contract:** `GuideSource.footer?: string`; `PdfTextRun`; `footerProblems(...)` as above; the CSS opt-in pattern (`@page <name> { @bottom-left { content: '…' } @bottom-right { content: counter(page) } }` + `body.<class> { page: <name>; }`) that the FAQ story reuses; `GUIDE_SCREENS['report-comments']`.

- **Key design decisions:**
  - **Three pages with forced breaks,** matching the original's one-section-group-per-page layout; it makes the page-count and page-start proofs deterministic.
  - **Footer in CSS margin boxes, opt-in by named page,** so the shared stylesheet owns the look and the Quick Start (exactly one page, already proven) and the Illustrated Instructions (tight per-page layout) are untouched.
  - **Footer proof is a pure function over pdf.js text runs,** unit-testable and reusable by the FAQ, and asserted in both `pnpm test:e2e` and `pnpm release`.
  - **"Skills" is a `contains` mark** because the report heading is "Skills Student A is working on"; the guide keeps the original's "Skills section" wording.

---

## Success Criteria
- [ ] `e2e/teacher-guide.e2e.ts` passes: the ordered heading/paragraph texts equal the literal list from "Guide content", including exactly these changed sentences:
  - `The report is part of the app, so you can make and show it on the same phone.`
  - `…save your team’s wording in What counts as one episode? on the student’s Staff recording sheet screen.`
  - `On the Record an episode screen, choose the setting and use Change time to enter when it actually happened.`
  - `You can mention another skill in Teacher comments on the report screen if it would help the family.`
  - `Check Include teacher comments and use Teacher comments for a short note about the plan. Check Include individual entries in print if the team needs to review specific episodes.`
- [ ] The guide's text contains none of `Logging for`, `data-entry page`, `staff recording sheet section`, `report page`, `CSV`, `incident`, `collapse` (case-insensitive).
- [ ] The guide contains the "John" meeting script and the “Student said” advice word for word as in "Guide content".
- [ ] The label-conformance e2e (`e2e/guide-labels.e2e.ts`) passes for `guides/teacher-guide.html`, and the guide's marks are exactly the 13 distinct labels in the "Label marks and screens" table: 16 `[data-ui]` elements in all ("Used a skill" twice, "Teacher comments" three times, every other label once). `teacher-guide.e2e.ts` asserts the full mark list via `readLabelMarks` as `{label, match, screen}` triples in document order.
- [ ] `GUIDE_SCREENS` has `record-computer`, `staff-sheet` and `report-comments`; `e2e/guide-screens.e2e.ts` opens all three offline. On `report-comments`, the textbox "Teacher comments" is visible.
- [ ] The printed Teacher Guide is exactly 3 pages of 612 x 792 pt; page 2's body begins `Work with other staff`; page 3's body begins `Using the report at a family or team meeting`.
- [ ] Every page's bottom-margin text reads `Safe Hands Log | Teacher Guide 1`, `… 2`, `… 3` respectively (`footerProblems` returns `[]`), in both `teacher-guide.e2e.ts` and the `pnpm release` run.
- [ ] The printed Quick Start has no text in its bottom margin (y > 738 pt).
- [ ] `footerProblems` unit tests (`scripts/release-check.test.ts`): returns `[]` for pages whose bottom-margin runs read `<footer> <n>` (including when the footer is split across several runs given out of x order); returns one problem naming the file and page for a wrong page number, for a missing footer, and for extra text in the margin; ignores runs above the margin.
- [ ] `GUIDES`' Teacher Guide entry has `exactPageCount: 3` and `footer: 'Safe Hands Log | Teacher Guide'`; no other entry has `footer`.
- [ ] `pnpm release` exits 0 and writes `Safe-Hands-Log-Teacher-Guide.pdf` in the release folder.
- [ ] `guides/teacher-guide.html` has no `<script>`. `tests/guide-stylesheet.test.ts` passes (no hex colour outside the token block). `pnpm lint` and `pnpm type-check` pass.

---

## Tasks

- [ ] **Footer check (pure):** add `footer?` to `GuideSource`, `PdfTextRun` and `footerProblems` to `scripts/release-check.ts`, test-first in `scripts/release-check.test.ts`. Update the `GUIDES` Teacher Guide entry and the existing exactPageCount test. Fully tested before the e2e uses it.
- [ ] **Screen-list entries:** in `e2e/support/screens.ts`, reuse or add `record-computer` and `staff-sheet` per their sibling definitions, and add `report-comments`. `pnpm test:e2e`'s screen smoke test proves they open offline (requires the teacher-comments feature to be on main).
- [ ] **Guide content and styles:** write `guides/teacher-guide.html` exactly as specified, with marks. Add `.guide-subtitle`, `.page-break` and the running-footer rules to `guides/guide.css`, tokens only. Write `e2e/teacher-guide.e2e.ts` first (content list, forbidden phrases, mark triples, page starts, footer, Quick Start has no footer), then make it pass.
- [ ] **Release assertion:** in `e2e/release/guides.release.ts`, assert `footerProblems` for any guide with `footer`. Run `pnpm release` end to end and confirm exit 0.

---

## Considerations
- **Parallel siblings touch the same files.** The Quick Start (`029`) and Illustrated Instructions part 1 (`032`) add `GUIDE_SCREENS` entries and `guide.css` rules; the FAQ story will add its own footer page. On a key collision, reuse the existing entry when its pictured state matches; never duplicate a key or create a second list. Keep `guide.css` additions grouped and commented so merges are clean.
- **Teacher comments is being built now (spec 026).** Its labels here — "Include teacher comments" (checkbox) and "Teacher comments" (textbox and section heading) — come from that spec. Follow the built code if they differ, and update the guide text to match the built label (the app's label wins), recording it in `decisions.md`. Label conformance cannot pass until that work is on main; that is why STR-025 is in `depends_on`.
- **Individual entries.** The built checkbox label is `Include individual entries in print` (`INCLUDE_ENTRIES_LABEL` in `src/lib/screens/report/report-text.ts`). The on-screen disclosure "Individual entries" is not named by the guide.
- **`Change time` only renders after a setting is chosen,** which is why the record marks use `record-computer`, not the plain `record` entry. At 1280 px all three record groups are visible together.
- **Wording fit:** the content must fit the three-page layout. Page 1 holds roughly 560 pt of content in a 684 pt body area at the stylesheet's 11 pt / 1.5 sizes; if it overflows, tighten heading and paragraph spacing in `guide.css` for this guide (scoped under `.guide-teacher`) before considering any wording change — wording changes are out of scope.
- **The footer must stay inside the bottom margin** (y > 738 pt from the top) so it never collides with body text; the proof relies on that threshold, which equals `guide.css`'s 0.75 in margin. If the margin changes, the default in `footerProblems` changes with it.
- **No new persona-confusing labels found.** All named labels exist and read naturally; nothing to raise to the lead.
- Name tests by behaviour (e.g. "the printed Teacher Guide carries the running footer on every page"), never by spec or story number.
