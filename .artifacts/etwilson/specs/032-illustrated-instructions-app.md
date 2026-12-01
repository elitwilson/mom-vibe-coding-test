---
number: 032
story: STR-031
status: complete
created: 2026-11-30
completed: 2026-11-30
base_branch: main
depends_on: [STR-027]
scope_files:
  - guides/illustrated-instructions.html
  - guides/guide.css
  - e2e/support/screens.ts
  - e2e/support/illustrations.ts
  - e2e/release/guides.release.ts
  - e2e/guide-screens.e2e.ts
  - scripts/illustration-layout.ts
  - scripts/illustration-layout.test.ts
  - tests/illustrated-instructions.test.ts
  - tests/guide-stylesheet.test.ts
  - tsconfig.e2e.json
  - tsconfig.node.json
---

# Feature: Illustrated Instructions, part 1 (setting up and recording)

## Summary
Builds the illustrated page layout and the first six pages of the Illustrated Instructions: the Students screen, the student's page, Record an episode (at phone width), Skills, Print a staff recording sheet, and Download and restore. Each page has the kicker, a title, a one-line intro, one or more screenshots captured from the built app during `pnpm release`, callout boxes joined to the element they explain by an arrow, an optional tinted help box, and the original's footnote. Callouts are HTML. The guide source only says which captured element each callout explains. The release run measures each element's box on the screenshot, places the callouts and draws the arrows from those measurements, then checks that every arrow lands on its element, nothing overlaps, and every page fits one letter page. When an element moves in the app, the next release moves its arrow with it.

---

## Requirements
- The Illustrated Instructions PDF has exactly six letter pages, in this order: "Meet the Students screen", "The student's page", "Record an episode", "Skills", "Print a staff recording sheet", "Download and restore".
- Every page has the kicker "Safe Hands Log" (shown in capitals), its title, a one-line intro, at least one captured screenshot with callouts, and the footnote "Illustration based on the Safe Hands Log screens. The example uses a pretend student."
- Every screenshot is a `screenshots/<screen-name>.png` written by `pnpm release` from the built app for a `GUIDE_SCREENS` entry, using the Student A fixture. The guide source references no other image.
- Each callout names the element it explains as an anchor declared on its screen-list entry. The callout's position and the arrow come from that element's box measured during the same release. The guide source holds no coordinates.
- Every arrow's tip lies inside the box of the element it explains, as drawn on the page.
- No callout box overlaps another callout box or the screenshot. Every figure, callout, help box and footnote lies inside its page.
- Record screenshots are captured at 390 px wide, height 664. All other screenshots are captured at 1280 px and cropped to the region the page explains.
- Every screenshot is shown at no less than 0.6 of its captured CSS size, so app text stays readable on paper.
- Callout borders, help-box borders and arrows have at least 3:1 contrast against white, so they stay visible in black and white.
- Wording carries over from the original where the behavior is kept (exact passages in Success Criteria). It is new only where the screen is new (the Students screen and the student's page) or the original's wording names something the rebuilt app no longer has.
- Every on-screen label named in page text or callouts is marked with `data-ui`, and the label-conformance e2e passes for all of them.
- If a callout names an anchor its screen does not declare, a figure names a screen with no capture, or a page does not fit, `pnpm release` fails with a message naming the figure and the problem.

---

## Scope

### In Scope
- The illustrated page layout: markup convention, styles in `guides/guide.css`, and the layout engine that positions callouts and draws arrows at release time.
- Union crops with padding, anchors on screen-list entries, and capture at device scale 2.
- The six pages' content in `guides/illustrated-instructions.html`.
- New `GUIDE_SCREENS` entries for every pictured state, plus anchors added to the existing `add-student-dialog` entry.
- Release-time checks: arrow tips, overlaps, fit, scale floor, contrast, PDF page count.

### Out of Scope
- Report and print pages (STR-032, which reuses this layout).
- Any app change. No app label was found that would confuse the persona.
- Bracket-style connectors, left-side callouts, and callouts overlaid on the screenshot.
- A picture of the restore Replace dialog. Restore is explained in a help box on page 6, and its button is pictured with a callout on page 1.

---

## Technical Approach

### Entry points
- `pnpm release` is unchanged as a command. Its Playwright release spec (`e2e/release/guides.release.ts`) gains anchor capture and illustration layout.
- `pnpm test:e2e` runs the label conformance (already covers all four guides) and the screen smoke test, which now also checks anchors.
- `pnpm test` runs the pure layout unit tests and the guide-structure test.

### How positioning works
The guide source has no `<script>` (STR-027 convention) and no coordinates. The work is split three ways:

1. **Capture** (`captureScreen`, release spec step 1). Each entry is opened with `openGuideScreen`.
   - The crop rectangle is the union of every element `crop(page)` matches, padded by `cropPadding` (default 8 CSS px) and clamped to the page.
   - It is saved with `page.screenshot({ path, fullPage: true, clip })`, with `clip` in page coordinates (scroll to the top first; add scroll offsets to `boundingBox()`).
   - Each anchor's box is converted to fractions of the crop rectangle.
   - All captures go to `guides/screenshots/anchors.json`: `CapturedScreens`, keyed by screen name. Each record has the crop size in CSS px, and anchors as `{}` when there are none.
2. **Layout** (`layOutIllustrations`, release spec step 2, before printing each guide that contains `figure.illus`).
   - Emulate print media.
   - Measure each figure's displayed image width and each callout's rendered size.
   - Compute positions with the pure `layoutFigure`.
   - Apply them as inline `left`/`top`/`padding-top`/`height` styles. Inject one `<svg class="illus-connectors" aria-hidden="true">` per figure, absolutely positioned over the whole figure, with one `<line>` per callout and an arrowhead marker at the anchor end.
3. **Read-back check.** After applying, measure the real DOM rectangles and pass them to the pure `illustrationProblems`. Any problem fails the release, with the list as the assertion message.

All layout maths is pure TypeScript in `scripts/illustration-layout.ts`. It is unit-tested, and it is reused by STR-032.

### Guide markup convention (STR-032 uses the same)
```html
<section class="illus-page" data-screen="students-list">
  <p class="illus-kicker">Safe Hands Log</p>
  <h2 class="illus-title">Meet the Students screen</h2>
  <p class="illus-intro">…</p>
  <figure class="illus illus--wide" data-screen="students-list">
    <img src="screenshots/students-list.png" alt="…" />
    <div class="callout" data-anchor="add-student" data-side="above">
      <h3 class="callout-title"><span class="callout-number">1</span> Add a student</h3>
      <p>Choose <b data-ui>Add student</b> …</p>
    </div>
  </figure>
  <aside class="illus-help"><h3>…</h3><p>…</p></aside>
  <p class="illus-footnote">Illustration based on the Safe Hands Log screens. The example uses a pretend student.</p>
</section>
```
- **The figure.** `figure.illus` carries `data-screen="<GuideScreenName>"`. That one attribute does two jobs: it is the label-mark screen for marks inside the figure, and it names the capture used for layout.
  - Its `<img>` must be exactly `screenshots/<that name>.png`.
  - The intro and help-box marks take their screen from the section's `data-screen`, or from a `data-screen` on the mark itself.
- **The callout.** `.callout` is a direct child of the figure. It has `data-anchor` (a key of that screen's `anchors`) and `data-side`, one of `right`, `above` or `below`.
  - `.callout-number` is optional. Use it where the original numbers steps.
- **Figure variants** set the image width and the right-callout width with custom properties in `guide.css`. The coder may tune these values within the scale floor and fit checks.
  - Default (beside): `--shot-w: 4.1in`, right callouts `2.6in` wide.
  - `illus--phone`: `--shot-w: 2.45in`, right callouts `4.25in` wide.
  - `illus--wide`: `--shot-w: 100%`, with only `above` and `below` callouts.
  - `above` and `below` callouts are `2.1in` wide.
- **The page.** `.illus-page` has width `7in`, a fixed height that fills one letter content area (about `9.45in`; tune so the page count holds), `position: relative` and `break-after: page`. `.illus-page:last-of-type` has `break-after: auto`, so no blank trailing page.
  - The footnote is pinned to the page bottom.
  - The existing `<h1>Illustrated Instructions</h1>` stays, hidden with a `.visually-hidden` utility added to `guide.css`, so the document keeps its title without adding a cover page.
- **Styles** (tokens only; STR-027's no-stray-hex test applies):
  - Callout: surface background, `1.5px solid var(--color-primary)` border, radius, compact 9.5pt text, primary-coloured title.
  - Number: a filled primary circle with white text.
  - Connector: SVG `stroke: var(--color-primary)` at `1.5px`, with the arrowhead filled the same.
  - Help box: `--color-primary-soft` background with a `1px solid var(--color-primary)` border.
  - Kicker: small, uppercase, letter-spaced, primary.
  - Title: large.
  - Intro: one line, ink-muted.

### Layout rules (`layoutFigure`)
Coordinates are CSS px relative to the figure's top-left corner. The image sits at `(0, imageTop)` with width `W` and height `H = W × captured.height / captured.width`. An anchor's box on the page is its fractions × `(W, H)`, offset by `imageTop`.
- **`right`:**
  - Box `left = figureWidth − boxWidth`.
  - Callouts are sorted by anchor centre y. Desired `top = anchorCentreY − boxHeight / 2`. Actual `top = max(desired, previousBottom + 8, 0)`.
  - The line runs from `(anchor right edge, anchorCentreY)` to `(box.left, clamp(anchorCentreY, box.top + 12, box.bottom − 12))`.
- **`above`:**
  - The band height is the tallest `above` box plus a gap of 18 px. `imageTop` equals the band height (0 when there are no `above` callouts).
  - Boxes are bottom-aligned at `imageTop − 18`.
  - Callouts are sorted by anchor centre x, ties broken by centre y. Desired `left = anchorCentreX − boxWidth / 2`. Actual `left = max(desired, previousRight + 8, 0)`.
  - If the last box's right edge passes `figureWidth`, shift boxes left from the last one backwards, keeping 8 px gaps.
  - The line runs from `(anchorCentreX, anchor top)` to `(clamp(anchorCentreX, box.left + 12, box.right − 12), box.bottom)`.
- **`below`:**
  - Boxes have `top = imageTop + H + 18`. They are spread along x like `above`.
  - The line runs from `(anchorCentreX, anchor bottom)` to `(clamp(…), box.top)`.
- **Figure height** is the largest of `imageTop + H`, every right box's bottom, and the below band's bottom.
- `layoutFigure` never reports problems itself. Overlaps and overflow are found by `illustrationProblems` on the real DOM, so the CSS and the maths are checked together.

### Read-back checks (`illustrationProblems`)
The input is the measured page geometry. Each problem string names the guide page title, and the figure's screen and the anchor where relevant. It reports:
- a callout box overlapping another callout box in the same figure, or overlapping its figure's image;
- a callout box outside its figure's rectangle;
- figures, help boxes, intro and footnote overlapping each other, or lying outside their `.illus-page` rectangle (1 px tolerance);
- an arrow tip (SVG rect origin + line `x1,y1`) outside the anchor rectangle (image rect + fractions × image size), with 2 px tolerance;
- an image shown at less than 0.6 of its captured CSS width (`displayed width / captured.width`);
- a callout border, help-box border or connector stroke colour under 3:1 contrast against white (WCAG relative luminance).

The glue reports these before layout:
- a figure whose `data-screen` has no capture in `anchors.json`;
- a callout whose `data-anchor` the capture lacks;
- an `<img>` whose `src` is not `screenshots/<data-screen>.png`;
- a `data-side` outside the three values, or `right` inside `illus--wide`.

### Data model and exposed contract
```ts
// scripts/illustration-layout.ts — pure, Node-safe (relative imports carry .ts, erasable syntax only)
export interface Box { left: number; top: number; width: number; height: number }
/** Element box as fractions (0..1) of the crop rectangle. */
export interface AnchorFractions { left: number; top: number; right: number; bottom: number }
export interface CapturedScreen { width: number; height: number; anchors: Record<string, AnchorFractions> }
export type CapturedScreens = Record<string, CapturedScreen>;
export function anchorFractions(crop: Box, element: Box): AnchorFractions;
/** True when inner lies within outer, allowing `tolerance` px on each edge. */
export function boxWithin(outer: Box, inner: Box, tolerance?: number): boolean;
export type CalloutSide = 'right' | 'above' | 'below';
export interface CalloutInput { anchor: string; side: CalloutSide; width: number; height: number }
export interface FigureInput { figureWidth: number; imageWidth: number; screen: CapturedScreen; callouts: CalloutInput[] }
export interface Line { x1: number; y1: number; x2: number; y2: number } // (x1, y1) is the arrow tip at the anchor
export interface PlacedCallout { anchor: string; side: CalloutSide; box: Box; line: Line }
export interface FigureLayout { imageTop: number; imageHeight: number; height: number; callouts: PlacedCallout[] }
export function layoutFigure(input: FigureInput): FigureLayout; // callouts returned in input order
export interface FigureGeometry {
  screen: string; figure: Box; image: Box; capturedWidth: number; anchors: Record<string, AnchorFractions>;
  callouts: { anchor: string; box: Box; tip: { x: number; y: number } }[];
}
export interface PageGeometry {
  title: string; page: Box; figures: FigureGeometry[]; blocks: { kind: string; box: Box }[];
  colours: { what: string; rgb: [number, number, number] }[];
}
export function illustrationProblems(pages: PageGeometry[]): string[];
export function contrastWithWhite(rgb: [number, number, number]): number;
export const MIN_SHOT_SCALE = 0.6;
export const ANCHORS_FILE = 'guides/screenshots/anchors.json';
```
```ts
// e2e/support/screens.ts — additions to STR-027's GuideScreen (optional fields; existing entries unaffected)
export interface GuideScreen {
  // …existing fields…
  /** Locator for the crop region. It may match several elements; the crop is their union. */
  crop?: (page: Page) => Locator;
  /** CSS px of context around the crop union, clamped to the page. Default 8. */
  cropPadding?: number;
  /** Named elements a guide can point a callout at. Each must match exactly one visible element inside the crop. Requires `crop`. */
  anchors?: Record<string, (page: Page) => Locator>;
}
// openGuideScreen creates its context with { deviceScaleFactor: 2 } so printed screenshots are sharp.
```
```ts
// e2e/support/illustrations.ts
export async function cropRect(page: Page, screen: GuideScreen): Promise<Box | null>; // page coords, padded, clamped
export async function captureScreen(page: Page, screen: GuideScreen, pngPath: string): Promise<CapturedScreen>;
export async function layOutIllustrations(page: Page, captured: CapturedScreens): Promise<string[]>; // problems; [] when good
```

### Release spec changes (`e2e/release/guides.release.ts`)
- **"captures every screen in the screen list":**
  - Call `captureScreen` per entry. Screens without `crop` keep the full-page screenshot and record the page size with `anchors: {}`.
  - Write `ANCHORS_FILE` after the loop.
  - `expectNoNetwork` is unchanged.
- **"prints every guide to a letter PDF":**
  - Before printing a guide with `figure.illus`, read `ANCHORS_FILE` and assert `layOutIllustrations` returns `[]`.
  - After printing, when the guide has `.illus-page` sections, assert `printed.pageCount` equals their count.

### Smoke test changes (`e2e/guide-screens.e2e.ts`)
- The crop check becomes `crop(page).first()` visible.
- Each anchor must match exactly one element (`toHaveCount(1)`), be visible, and lie within `cropRect` (`boxWithin`, 1 px).
- An entry with `anchors` but no `crop` fails.
- A broken anchor therefore fails `pnpm test:e2e`, not only the release.

### Screen-list entries (all use `[STUDENT_A]` unless noted; tile choices are made by clicking the tile's label)

| Name | Hash, width | Setup | Crop (union) | Anchors |
| --- | --- | --- | --- | --- |
| `add-student-dialog` (existing) | unchanged | unchanged | unchanged | `label-field`: `getByLabel('New student label')`; `add-button`: dialog `getByRole('button', { name: 'Add student' })` |
| `students-list` | `#/`, 1280 | click `getByRole('button', { name: 'More actions for Student A' })` | `main` + `getByRole('menu')` | `add-student`: button "Add student"; `restore`: button "Restore from a downloaded file"; `student-link`: `getByRole('link', { name: 'Student A', exact: true })`; `row-buttons`: link "Record an episode for Student A"; `more-menu`: `getByRole('menu')` |
| `student-page` | `#/students/student-a`, 1280 | none | `main` | `record`: link "Record an episode"; `report`: link "Report" (exact); `skills`: link "Skills"; `episodes`: `getByRole('table', { name: 'Episodes' })`; `edit`: first link named `/^Edit episode from /` |
| `record-just-before` | `#/students/student-a/record`, 390 × 664 | choose "Recess" (advances to step 2) | the steps `ol` + group "What happened just before?" | `setting-step`: the steps list's "Setting" button; `just-before`: that group |
| `record-outcome` | same | choose "Recess", "Waiting for a turn" | group "What did the student do?" + button "Clear episode" | `outcome`: that group; `change-time`: button "Change time"; `save`: button "Save episode" |
| `record-skill-dialog` | same | as above, then click "Used a skill" | dialog "Which skill did the student use?" | `skills`: dialog button "Ask for help" |
| `record-saved` | same | choose "Recess", "Waiting for a turn", tick "Hit", click "Save episode" | the status text starting "Saved for Student A" + link "Done recording" | `saved`: that status text; `done`: link "Done recording" |
| `skills` | `#/students/student-a/skills`, 1280 | none | the paragraph "Enter one to four skills…" + the skills `form` | `skill-1`: `getByLabel('Skill 1')`; `skill-3`: `getByLabel('Skill 3')`; `save`: button "Save skill labels" |
| `staff-sheet` | `#/students/student-a/staff-sheet`, 1280 | none | first child of `[data-staff-sheet-layout]` (the controls column) | `description`: `getByLabel('What counts as one episode?')`; `setting`: `getByLabel('Setting or activity for this sheet (optional)')`; `print`: button "Print staff sheet" |
| `student-download` | `#/students/student-a`, 1280 | click button "Download log for Excel (.csv)" | link "Skills" + button "Delete student" + text starting "Saved as " | `download`: that button; `saved-as`: that text |
| `delete-student-dialog` | `#/students/student-a`, 1280 | click button "Delete student" | dialog "Delete Student A?" | `download`: dialog button "Download log for Excel"; `delete`: button "Delete Student A" |

The existing `record` and `students-empty` entries are used only as label-mark screens (see below).

### Page content
Text in quotes is the page wording. **Bold** marks a `data-ui` label on the figure's screen unless another screen is given in brackets. Passages marked *(original)* are carried word for word from `reference/Safe-Hands-Illustrated-Instructions.pdf`, except for the substitutions noted.

**1. Meet the Students screen** (section `data-screen="students-list"`)
- Intro: "This is the first screen you see when you open Safe Hands Log. Every student you add is listed here."
- Figure `students-list` (wide):
  - above `add-student`, "Add a student": "Choose **Add student** to add another student."
  - above `restore`, "Restore": "Choose **Restore from a downloaded file** to bring back a student's log from a .csv file. See Download and restore."
  - below `student-link`, "Open a student": "Choose the student's label to open their page and saved episodes."
  - below `row-buttons`, "Record or report": "**Record an episode** opens the recording screen for that student. **Report** opens their report."
  - below `more-menu`, "More": "**More** holds **Skills**, **Staff recording sheet**, **Download log for Excel (.csv)** and **Delete**."
- Figure `add-student-dialog` (beside):
  - right `label-field`, "Choose a label" *(original "Add a student" callout)*: "Use a label such as Student A for privacy. If your school allows it, you can use a name, nickname, initials, or school student ID. Enter it, then choose **Add student**."
- Help box "No students yet?" (marks on `students-empty`): "When the list is empty, choose **Add your first student**. **See a sample report** shows a report made from a pretend student."

**2. The student's page** (section `data-screen="student-page"`)
- Intro: "Choose a student's label on the Students screen. Everything on this page is for that student."
- Figure `student-page` (wide):
  - above `record`, "Record an episode": "Choose **Record an episode** each time something happens."
  - above `report`, "Report and staff sheet": "**Report** opens this student's report. **Staff recording sheet** prints a paper sheet for other adults."
  - above `skills`, "Manage the student": "**Skills** changes the student's skills. **Download log for Excel (.csv)** saves a copy. **Delete student** removes the student."
  - below `episodes`, "Saved episodes": "Each row shows when the episode happened, what was happening, what happened just before and what the student did. The newest is at the top."
  - below `edit`, "Edit": "Choose **Edit** to fix a saved episode or delete it."

**3. Record an episode** (phone figures, all right callouts)
- Intro: "Choose **Record an episode** [`student-page`]. On a phone, the screen asks one question at a time."
- Figure `record-just-before`:
  - `setting-step`, heading "What was happening?" (the heading's mark carries `data-screen="record"`). Text *(original, plus new last sentence)*: "Choose the setting or activity the student was in, such as recess, lunch, or independent work. The next question appears. Tap **Setting** to change your answer."
  - `just-before`, heading "What happened just before?". Text *(original; "episode" kept)*: "Choose what happened just before the episode began. If a peer interaction came first and the student hit again after an adult corrected them, record the peer interaction. Choose **Adult gave a direction or correction** when that's what happened just before the episode began."
- Figure `record-outcome`:
  - `outcome`, heading "What did the student do?". Text *(original)*: "Choose **Hit**, **Used a skill**, or both. Record skill use even when there was no hitting."
  - `change-time`, "Change time": "The time fills in on your first tap. Recording later? Choose **Change time** and enter when it happened."
  - `save`, "Save": "Choose **Save episode** when all three questions are answered."
- Figure `record-skill-dialog`:
  - `skills`, heading "Which skill did the student use?". Text *(original)*: "When you tap **Used a skill** [`record-outcome`], choose the main skill the student used during the episode."
- Figure `record-saved`:
  - `saved`, "Saved": "The message starting **Saved for** (`contains`) shows what was saved. Record the next episode straight away, or choose **Done recording** to go back to the student's page."

**4. Skills** (section `data-screen="skills"`)
- Intro: "On the student's page, choose **Skills** [`student-page`]."
- Figure `skills` (beside):
  - right `skill-1`, "One to four skills": "Enter one to four skills the student is working on. Leave extra fields blank."
  - right `skill-3`, "Suggested wording" *(original)*: "Tap a Skill field to use a suggested skill or type your own."
  - right `save`, "Choose skills and save" *(original, abridged)*: "Choose **Save skill labels**. These choices appear when you tap **Used a skill** [`record-outcome`]."
- Help box "Check whose skills you're editing": "The page title names the student, for example **Skills for** (`contains`) Student A. For another student, go back to the Students screen and choose **More**, then **Skills** [both `students-list`] on that student's row."

**5. Print a staff recording sheet** (section `data-screen="staff-sheet"`)
- Intro: "On the student's page, choose **Staff recording sheet** [`student-page`]."
- Figure `staff-sheet` (beside; numbered callouts):
  - right `description`, "1 Check the description" *(original)*: "Keep the wording in the box or select it and type your own. Choose **Save episode description** to reuse it."
  - right `setting`, "2 Name the setting (optional)": "Type the setting or activity, such as recess, to print it on this sheet. It is not saved."
  - right `print`, "3 Open Print Preview" *(original; "selected student's" becomes "student's")*: "Choose **Print staff sheet**. It uses the student's label and current skill choices."
- Help box "Taking the sheet with you?" *(original)*: "Use one row per episode. Check the setting and what happened just before, then mark Hit, one skill, or both if both happened. Write notes on the back with the episode number. If another adult will use the sheet, point out which skills to watch for and where to return it."

**6. Download and restore** (section `data-screen="student-download"`)
- Intro: "On the student's page, choose **Download log for Excel (.csv)**. It is also under **More** [`students-list`] on the Students screen."
- Figure `student-download` (wide):
  - above `download`, "Download a copy": "Download a copy to keep, to open in Excel, or to move to another device. The download includes recorded episodes and any teaching skills you've saved for this student."
  - below `saved-as`, "Find the file": "The message starting **Saved as** (`contains`) gives the file's name."
- Help box "Where did the file go?" *(original; its last sentence replaced)*: "Open the file app on your phone. On a Samsung Galaxy, open My Files → Downloads. On an iPhone, open Files and look in Downloads. On a computer, open your Downloads folder. Choose the most recent file with the student's label in its name and .csv at the end."
- Help box "Restore on another device" (marks on `students-list`): "On the other device, open Safe Hands Log and choose **Restore from a downloaded file** on the Students screen. Choose the .csv file. If that student is already on the device, you are asked before anything is replaced."
- Subheading "Deleting a student", with text "On the student's page, choose **Delete student** [`student-page`]."
- Figure `delete-student-dialog` (beside):
  - right `download`, "Keep a copy first" *(original help box, adapted)*: "If you need a copy of the saved entries, choose **Download log for Excel** before you confirm deletion."
  - right `delete`, "Delete": "**Delete Student A** removes the student and their saved entries from this device. Copies you already downloaded stay on your device."

### Key design decisions
- **Layout is computed by the release harness, not by CSS calc and not by script in the guide.**
  - Collision-free stacking needs each callout's rendered height, which only a measurement pass knows.
  - A pure function is unit-testable, and its output can be checked against the real DOM.
  - The guide source stays script-free and coordinate-free.
  - Cost: opening the HTML directly in a browser shows unplaced callouts. Only the PDF is the product.
- **Arrows are an injected SVG overlay,** not drawn into the PNG. They are precise lines with arrowheads that print crisply, and their endpoints can be measured.
- **Anchors live on the screen-list entry,** beside the setup and crop they depend on, so the smoke test in `pnpm test:e2e` catches a broken anchor before release.
- **Union crops with padding.** Several pictured regions (the Saved message plus Done recording, the controls column plus a status line) are not one element. Padding gives the original's breathing room.
- **Device scale 2.** At scale 1, the screenshots print visibly soft at 0.6–0.8 display scale.
- **Sides: right, above, below only.** Right suits beside and phone figures. Above and below suit computer-width figures, which need the full 7 in to stay above the 0.6 scale floor. Fewer modes means fewer layouts to verify.
- **Page titles are `<h2>`.** The guide's single `<h1>` is kept, visually hidden, so there is no cover page and the page count stays six.

---

## Success Criteria
- [ ] `pnpm release` exits 0. `Safe-Hands-Log-Illustrated-Instructions.pdf` has exactly 6 pages, each 612 x 792 pt. The release spec asserts the page count equals the number of `.illus-page` sections.
- [ ] `tests/illustrated-instructions.test.ts` asserts that the `.illus-title` headings in `guides/illustrated-instructions.html` are, in order: "Meet the Students screen", "The student's page", "Record an episode", "Skills", "Print a staff recording sheet", "Download and restore".
- [ ] The same test asserts that each of the six sections contains exactly one `.illus-kicker` with text "Safe Hands Log" and exactly one footnote "Illustration based on the Safe Hands Log screens. The example uses a pretend student."
- [ ] The same test asserts that every `<img>` in the guide has `src="screenshots/<x>.png"`, where `<x>` is its figure's `data-screen`, that every `.callout` has a `data-anchor` and a `data-side` of `right`, `above` or `below`, and that the file has no `<script>`.
- [ ] The same test asserts that the guide text (tags stripped, whitespace collapsed) contains each of these carried passages exactly:
  - "Choose what happened just before the episode began. If a peer interaction came first and the student hit again after an adult corrected them, record the peer interaction. Choose Adult gave a direction or correction when that's what happened just before the episode began."
  - "Use one row per episode. Check the setting and what happened just before, then mark Hit, one skill, or both if both happened. Write notes on the back with the episode number. If another adult will use the sheet, point out which skills to watch for and where to return it."
  - "Open the file app on your phone. On a Samsung Galaxy, open My Files → Downloads. On an iPhone, open Files and look in Downloads."
  - "Use a label such as Student A for privacy. If your school allows it, you can use a name, nickname, initials, or school student ID."
  - "Choose Hit, Used a skill, or both. Record skill use even when there was no hitting."
  - "Keep the wording in the box or select it and type your own. Choose Save episode description to reuse it."
  - "When you tap Used a skill, choose the main skill the student used during the episode."
- [ ] `layoutFigure` unit tests:
  - a single `right` callout is centred on its anchor's centre y, flush with the figure's right edge, and its line runs from the anchor's right edge at centre y to the box's left edge;
  - two `right` callouts whose anchors are 10 px apart do not overlap, are 8 px apart, and keep anchor order;
  - `above` callouts make `imageTop` equal the tallest box plus 18, and are bottom-aligned 18 px above the image;
  - `below` callouts whose spread would pass the figure's right edge are shifted left so the last box ends at `figureWidth`;
  - every line's `(x1, y1)` lies on its anchor's box edge, and `(x2, y2)` lies on its callout box's edge;
  - figure height covers the image, the right stacks and the below band;
  - callouts are returned in input order.
- [ ] `anchorFractions` maps an element box to fractions of the crop rectangle, and `boxWithin` honours tolerance (unit tests).
- [ ] `illustrationProblems` unit tests: it returns `[]` for valid geometry, and exactly one problem naming the page title (and the screen and anchor where relevant) for each of:
  - overlapping callout boxes;
  - a callout overlapping its image;
  - a block outside its page;
  - an arrow tip 3 px outside its anchor;
  - an image shown at scale 0.55;
  - a stroke colour `rgb(213, 222, 215)`, which is under 3:1.
- [ ] `contrastWithWhite([31, 107, 67])` (primary) is ≥ 3, and `contrastWithWhite([255, 255, 255])` is 1 (unit test).
- [ ] During `pnpm release`, `guides/screenshots/anchors.json` holds a record for every `GUIDE_SCREENS` key, and every anchor declared on an entry has fractions in [0, 1].
- [ ] During `pnpm release`, `layOutIllustrations` returns `[]` for the Illustrated Instructions. Every arrow tip therefore lies within its anchor's drawn box, no callouts overlap, and everything fits its page. Because positions are computed from `anchors.json` at each release, a moved element moves its arrow; nothing in the guide source holds coordinates.
- [ ] Record figures come from entries with width 390 and height 664. Every other figure in this guide comes from an entry with width 1280, and every figure's entry has a `crop`.
- [ ] `openGuideScreen` contexts use `deviceScaleFactor: 2`, and each saved PNG's pixel width is twice its captured CSS crop width.
- [ ] `pnpm test:e2e`'s screen smoke test fails for an entry whose anchor matches no element or lies outside the crop, and for an entry with anchors but no crop. Every new entry passes it, offline.
- [ ] `pnpm test:e2e`'s label conformance passes with every `data-ui` mark in the guide, including the cross-screen marks: "What was happening?" on `record`, "Used a skill" on `record-outcome`, "More" and "Skills" on `students-list`, and "Add your first student" and "See a sample report" on `students-empty`.
- [ ] Callout borders, help-box borders and connectors use `var(--color-primary)`. The release check confirms each measured colour is ≥ 3:1 against white.
- [ ] `tests/guide-stylesheet.test.ts` (STR-027) still passes: no hex colour outside the token block.
- [ ] `pnpm lint`, `pnpm type-check` and `pnpm test` pass. `git status` after `pnpm release` shows no new tracked or untracked file under `guides/` (screenshots and `anchors.json` are ignored).

---

## Tasks
- [ ] **Pure layout engine:** write `scripts/illustration-layout.ts` (`anchorFractions`, `boxWithin`, `layoutFigure`, `illustrationProblems`, `contrastWithWhite`, constants) test-first in `scripts/illustration-layout.test.ts`. Use Node-safe imports and erasable syntax only. Fully tested before the glue uses it.
- [ ] **Screen list and capture:**
  - Extend `GuideScreen` with `cropPadding` and `anchors`, and make `crop` a union.
  - Set `deviceScaleFactor: 2` in `openGuideScreen`.
  - Add the entries in the table, and anchors on `add-student-dialog`.
  - Write `cropRect` and `captureScreen` in `e2e/support/illustrations.ts`.
  - Extend `e2e/guide-screens.e2e.ts` with the anchor checks.
  - Update the release spec's capture test to use `captureScreen` and write `anchors.json`.
  - Run `pnpm test:e2e` to confirm every locator resolves.
- [ ] **Layout glue and styles:**
  - Add the illustrated layout styles and `.visually-hidden` to `guides/guide.css`.
  - Write `layOutIllustrations`: validation, measurement, `layoutFigure`, applying styles and the SVG, read-back, then `illustrationProblems`.
  - Wire it, and the page-count assertion, into the release spec's print test.
  - Prove it with one page first: run `pnpm exec playwright test -c playwright.release.config.ts` against a built `dist/`, and open the PDF.
- [ ] **Six pages:**
  - Write the content in `guides/illustrated-instructions.html` per Page content, with `data-ui` marks.
  - Write `tests/illustrated-instructions.test.ts` first.
  - Run `pnpm release`. Tune the figure variant widths so every page fits at a scale of at least 0.6.
  - Read every page of the PDF. Then check that it stays legible in greyscale: borders and arrows must be visible.
- [ ] **Verify end to end:**
  - Temporarily rename an anchor in the guide and confirm the release fails, naming the figure and anchor.
  - Temporarily change a crop so an anchor falls outside it, and confirm `pnpm test:e2e` fails.
  - Revert both.
  - Run lint, type-check, test, test:e2e and release.

---

## Considerations
- **Locators are best guesses from the source.** The labels in the table were read from the Svelte files. Exact roles (for example, whether the steps list's "Setting" item is a `button` at step 2, or how the status text is best located) are for the coder to confirm in the smoke test. Change the locator, never the intent.
- **The steps "Setting" item contains the chosen answer.** Its accessible name is "Setting Recess", so locate it within the steps `ol` by `getByRole('button', { name: /^Setting/ })`. The "Setting" label mark uses `contains`.
- **Choosing a tile auto-advances on a phone.** Clicking "Recess" moves to step 2, and "Waiting for a turn" moves to step 3. Setup needs no extra Next taps.
- **The record time stamp is the capture's real clock.** The Saved message and time line show the release day's date. That is fine: nothing compares the pixels.
- **Clicking Download in setup fires a real download.** Playwright contexts accept downloads by default. The network guard is unaffected, because it is a blob URL.
- **Dialogs are in the top layer.** Union-crop measurement via `boundingBox()` works for `<dialog>`. Keep `fullPage: true` with a page-coordinate clip, and scroll to the top before measuring, so coordinates are consistent.
- **Measure in print media.** `guide.css`'s `@media screen` block changes body width and padding. Measure figure-relative positions after `page.emulateMedia({ media: 'print' })`. Fixing `.illus-page` at `7in` wide keeps the geometry identical to the printed page.
- **Page height rounding.** A `.illus-page` exactly 9.5in tall can spill a hairline onto an extra page. Use slightly less, and rely on the page-count assertion.
- **Parallel sibling (STR-028)** may add `GUIDE_SCREENS` entries in the same file. On a key collision, reuse the sibling's entry if its pictured state matches, and add `anchors`/`crop` to it. Otherwise rename this story's entry. Do not create a second list.
- **STR-027 is still being built.** Its contract is used exactly as declared (`GuideScreen`, `GUIDE_SCREENS`, `openGuideScreen`, `STUDENT_A`, the `data-ui`/`data-screen` convention, `guides/screenshots/`, `pnpm release`). Changes to its code here are additive: the optional fields, union crop, device scale and smoke-test assertions. The capture switches from `crop(page).screenshot()` to a padded clip, which also adds 8 px of context to the Quick Start's cropped pictures.
- **The original's "Logging for" and collapsed-section guidance is dropped** because those controls no longer exist. Its "The next page shows how to open it in the report" is dropped because the report is now in the app (STR-032).
- **Assumptions (record in decisions.md):**
  - Page titles as listed.
  - The new wording for the Students screen and student's page.
  - "Restore on another device" as a help box rather than a picture.
  - The added computer sentence in "Where did the file go?".
  - Restyling the original's cream-and-rust callouts as surface boxes with a primary border.
- **STR-032 extends this page sequence.** Its pages follow the six here, in the same file. The `:last-of-type` break rule and the page-count assertion (`.illus-page` count) already accommodate added pages.
