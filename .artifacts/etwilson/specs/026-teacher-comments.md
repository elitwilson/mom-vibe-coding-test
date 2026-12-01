---
number: 026
story: STR-025
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-024]
scope_files:
  - src/lib/components/TextField.svelte
  - src/lib/components/TextField.svelte.test.ts
  - src/lib/screens/report/report-text.ts
  - src/lib/screens/report/ReportComments.svelte
  - src/lib/screens/report/ReportComments.svelte.test.ts
  - src/lib/screens/report/ReportPaperControls.svelte
  - src/lib/screens/report/ReportPaperControls.svelte.test.ts
  - src/lib/screens/ReportScreen.svelte
  - src/lib/screens/ReportScreen.svelte.test.ts
  - src/App.svelte.test.ts
  - src/app.css
  - e2e/report-comments.e2e.ts
  - e2e/report-print.e2e.ts
  - docs/ui.md
---

# Feature: Teacher comments

## Summary
The report's paper controls gain an "Include teacher comments" checkbox, placed before "Include individual entries in print" as in the original. Checking it reveals a "Teacher comments" text area under the controls row and moves focus into it. While the option is checked, the report shows a "Teacher comments" section in place, after the four charts. The section shows the trimmed comment with its line breaks, or three blank write-on lines when the field is blank. It sits inside the report's print root with no paper-only or screen-only marker, so the printed report shows exactly what the preview shows, and STR-026's clone of the root carries it too. The comment and the option are screen state only: they reset each time the screen opens and are never stored, put in the URL or logged. The real report and the sample report get this together, because they are the same `ReportScreen`.

---

## Requirements

### The option and the field
- When the student has episodes, the paper-controls row shows a checkbox labelled `Include teacher comments`, before `Include individual entries in print`.
- It is unchecked every time the screen mounts, on the real report and on the sample report (`#/sample-report`).
- Checking it reveals a multi-line field labelled `Teacher comments`, with placeholder `Type comments to share with the family` and 3 visible rows. The field sits under the controls row and above the print-help line, as in the original. Focus moves into the field when it appears.
- Unchecking it removes the field. The typed text is kept while the screen stays open, so re-checking shows it again. It resets only when the screen mounts again.
- The checkbox stays enabled when the range has no entries, as the entries checkbox does.
- A student with no episodes has no paper controls, so has neither the checkbox nor the field (unchanged).

### The section
- While the option is checked and the range has entries, the report area shows a section headed `Teacher comments`, directly after the charts grid and before the "Setting and what happened just before" disclosure.
- If the field is empty after trimming, the section shows three blank write-on lines. The lines are `aria-hidden="true"`.
- Otherwise it shows the trimmed text in one paragraph, keeping internal line breaks (`white-space: pre-wrap`), with long unbroken words wrapping (`overflow-wrap: anywhere`). No other formatting is applied; the text is rendered as text, never as HTML.
- The section updates as the teacher types.
- While the option is unchecked, the section is not rendered at all, on screen or in print.

### On paper
- The printed report includes the section in the same place (after the four charts, before the appendix when included) with the same content as the preview: the text, or three ruled write-on lines.
- In print the section is black on white like the rest of the report. It has no card border or padding (the original's `section` print style), and each write-on line is a 1.45em-tall row with a 1px black bottom rule.
- The section heading is never left alone at the bottom of a page, and nothing in the section is clipped.

### Never stored
- The comment text and the option are never written to storage, the URL hash or the console. After typing a comment and leaving the screen, stored data is byte-for-byte unchanged.

---

## Scope

### In Scope
- `placeholder` support on `TextField`'s multi-line variant.
- `COMMENTS_TITLE`, `COMMENTS_PLACEHOLDER` and `INCLUDE_COMMENTS_LABEL` in `report-text.ts`.
- `ReportComments.svelte`, the section.
- `ReportPaperControls.svelte`: the checkbox, the field, focus.
- `ReportScreen.svelte`: state and placement.
- Print rules for the section in `src/app.css`.
- `e2e/report-comments.e2e.ts`.
- `docs/ui.md` updates.

### Out of Scope
- Storing the comment, the option or anything derived from them.
- Formatting beyond line breaks (no Markdown, links or bold).
- A length limit on the comment. The original has none.
- Save printable copy (STR-026). It clones the print root and so picks the section up, but this spec builds nothing for it.
- Any change to the report's other on-screen content, order or wording.

---

## Technical Approach

### Consumed contracts
**Spec 025 (STR-024, print the report)** is accepted but may not be built when this runs. Build against its contract below. Where the built code's names differ, follow the built code and record the difference in `decisions.md`.
- `src/lib/components/Checkbox.svelte`: `type Props = { label: string; checked?: boolean /* $bindable */ } & Omit<HTMLInputAttributes, 'type' | 'checked'>`. The rest props are spread onto the `<input>`, so `onchange` reaches it.
- `src/lib/screens/report/ReportPaperControls.svelte`: `type Props = { disabled: boolean; includeEntries?: boolean /* $bindable */ }`. It owns the help line (`<p role="status">`) and the print handler. Spec 025 states: "STR-025 adds `includeComments` and `comments` bindables, puts its checkbox before the entries checkbox (the original's order), and puts its field under the row."
- **Paper markup** (spec 025's attribute table): the report area is `[data-print-root][data-report-paper]`. `[data-paper-only]` is hidden on screen, `[data-screen-only]` and `[data-teacher-only]` are hidden in print. All paper behaviour is static CSS on markup, never `beforeprint`/`afterprint`. Spec 025 states: "STR-025's comments section goes inside the root, after the charts grid and before the first `data-screen-only` wrapper, with no `data-paper-only` (it previews on screen)."
- Report-area DOM order (spec 025): print title, summary, skills, next week (teacher-only), chart note, charts grid (marked e.g. `data-report-charts`), **comments here**, `data-screen-only` setting × just-before, `data-screen-only` entries, appendix when included.
- Print CSS from spec 025 already gives `[data-report-paper] section { break-inside: avoid }`, `[data-report-paper] h2 { break-after: avoid }`, forced black text and borders, transparent backgrounds, and sibling spacing (`[data-report-paper] > * + *`).
- `ReportScreen` (spec 023, being built): owns `firstName`, `lastName`, `from`, `through`, `includeEntries` as `$state`; `view.kind === 'report'` gates the report area.

**On main now:** `TextField.svelte` (`label`, `value` bindable, `multiline`, `rows`, `id`, …). Its `<textarea>` branch does **not** spread `rest`, so a `placeholder` passed today is silently dropped on a multi-line field. That is fixed here.

### Exposed contract (for STR-026 and later work)
`src/lib/screens/report/report-text.ts` gains:
```ts
export const INCLUDE_COMMENTS_LABEL = 'Include teacher comments';
export const COMMENTS_TITLE = 'Teacher comments';
export const COMMENTS_PLACEHOLDER = 'Type comments to share with the family';
```

`src/lib/screens/report/ReportComments.svelte`:
```ts
type Props = { comments: string }; // raw field value; the component trims it
```
Renders:
```svelte
<section data-report-comments aria-labelledby={headingId} class="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-surface p-4">
  <h2 id={headingId} class="text-lg font-semibold">{COMMENTS_TITLE}</h2>
  {#if text}
    <p data-comment-text class="whitespace-pre-wrap wrap-anywhere">{text}</p>
  {:else}
    {#each [0, 1, 2] as _}<div data-comment-line aria-hidden="true" class="h-7 border-b border-control-border"></div>{/each}
  {/if}
</section>
```
(`text = $derived(comments.trim())`. Classes are a sketch; the card matches `ReportChart`. Tokens only, no arbitrary values: the token test scans every `.svelte` in `src/lib/screens/report/` automatically.)

`ReportPaperControls.svelte` props become:
```ts
type Props = {
  disabled: boolean;
  includeEntries?: boolean;  // $bindable, default false
  includeComments?: boolean; // $bindable, default false
  comments?: string;         // $bindable, default ''
};
```

`TextField.svelte` gains `placeholder?: string`, applied to both the `<input>` and the `<textarea>`.

**Paper markup additions** (extend spec 025's table in docs/ui.md):

| Attribute | Where | Screen | Paper |
| --- | --- | --- | --- |
| `data-report-comments` | the comments `<section>`, rendered only while included | shown | shown; no border or padding |
| `data-comment-line` | each of the three write-on lines | `h-7`, bottom rule | 1.45em tall, 1px black bottom rule |
| `data-comment-text` | the comment paragraph | pre-wrap | pre-wrap |

STR-026's clone needs nothing extra: when the option is checked the section is in the root with no marker to strip; when unchecked it is not in the DOM.

### ReportPaperControls changes
- Row order: Print report, (STR-026's Save printable copy goes here), `Checkbox` "Include teacher comments" (`bind:checked={includeComments}`), `Checkbox` "Include individual entries in print".
- Under the row, before the help line: `{#if includeComments}<div class="max-w-xl"><TextField multiline rows={3} id={fieldId} label={COMMENTS_TITLE} placeholder={COMMENTS_PLACEHOLDER} autocomplete="off" bind:value={comments} /></div>{/if}`. `fieldId` comes from `$props.id()`.
- Focus: the comments checkbox gets `onchange={async (e) => { if (e.currentTarget.checked) { await tick(); document.getElementById(fieldId)?.focus(); } }}`. Do not use the `autofocus` attribute (the a11y lint rule flags it, and it would also fire when the controls remount with the box already checked, which cannot happen today but is the wrong coupling).
- Do not clear `comments` on uncheck (the original keeps the textarea value while hidden).

### ReportScreen changes
- `let includeComments = $state(false); let comments = $state('');` next to `includeEntries`. They reset on mount like the names.
- `<ReportPaperControls disabled={view.kind !== 'report'} bind:includeEntries bind:includeComments bind:comments />`.
- Inside the report area, directly after the charts grid: `{#if includeComments}<ReportComments {comments} />{/if}`.
- Nothing writes either value anywhere. No `$effect` touches storage, `location` or `console` with them.

### Print CSS (`src/app.css`, inside spec 025's `@media print` block)
```css
[data-report-paper] [data-report-comments] { border: 0 !important; padding: 0; border-radius: 0; }
[data-report-paper] [data-comment-line] { height: 1.45em; border-bottom: 1px solid black; }
```
Scope every rule under `[data-report-paper]`. The inherited `section { break-inside: avoid }` and `h2 { break-after: avoid }` already keep the heading with its content. `data-comment-line` borders are re-enabled after `border: 0` on the section because the rule targets the child, not the section.

### Key design decisions
- **The section is one shared element for screen and paper**, not a screen preview plus a paper-only copy. The lead decided the section previews in place; one element guarantees "same place, same contents" and lets STR-026's clone carry it without special handling.
- **Render-or-not, not hidden.** When the option is unchecked the section is absent from the DOM, so neither print CSS nor STR-026's clone needs a marker for it. This replaces the original's `print-comments` body class and its `beforeprint` `applyComments` call, which this project's static-CSS rule forbids.
- **The text is kept across uncheck/re-check** within one visit, as the original's hidden textarea keeps its value. It resets on mount, which is the "never stored" guarantee.
- **The field lives in `ReportPaperControls`**, outside the print root, so it never prints. The original also keeps the textarea in the controls block.
- **Write-on lines use `h-7` on screen** (the closest token-scale height to the original's 1.45em at the screen's base size) and exactly `1.45em` in print, where `app.css` may use literal values.
- **`TextField` gets an explicit `placeholder` prop** rather than spreading `rest` (typed as input attributes) onto the `<textarea>`, which would mistype textarea attributes.

---

## Success Criteria

**TextField (component; extend `TextField.svelte.test.ts`)**
- [ ] `render(TextField, { label: 'Notes', multiline: true, placeholder: 'Type here' })` gives a textbox named "Notes" whose `placeholder` attribute is `Type here`. A single-line field with `placeholder` still gets it.

**ReportComments (component)**
- [ ] With `comments: ''`, it renders a `section` named by an `h2` "Teacher comments", exactly three `[data-comment-line]` elements each with `aria-hidden="true"`, and no `[data-comment-text]`.
- [ ] With `comments: '   \n\t '`, it renders the three lines and no paragraph.
- [ ] With `comments: '  First line\nSecond line  '`, it renders no lines and one `[data-comment-text]` paragraph whose `textContent` is exactly `First line\nSecond line`.
- [ ] With `comments: '<b>hi</b>'`, the paragraph's `textContent` is `<b>hi</b>` and it contains no `b` element.
- [ ] The section carries `data-report-comments` and no `data-paper-only`, `data-screen-only` or `data-teacher-only`. The paragraph has the classes for `white-space: pre-wrap` and `overflow-wrap: anywhere` (`whitespace-pre-wrap`, `wrap-anywhere`).

**ReportPaperControls (component; extend the existing test file)**
- [ ] It renders a checkbox "Include teacher comments", unchecked, and it comes before "Include individual entries in print" in DOM order. No textbox "Teacher comments" exists.
- [ ] Clicking it reveals a textbox named "Teacher comments" with placeholder `Type comments to share with the family` and `rows="3"`, and that textbox becomes `document.activeElement`. The bound `includeComments` is `true`.
- [ ] Typing "Hello" updates the bound `comments` to `Hello`. Unchecking removes the textbox and sets `includeComments` to `false`; checking again shows the textbox with value `Hello`.
- [ ] The textbox is after the controls row and before the help status line in DOM order.
- [ ] With `disabled: true`, "Include teacher comments" is enabled.

**ReportScreen (component; extend the existing test file)**
- [ ] For a student with episodes, "Include teacher comments" is present and unchecked, and no "Teacher comments" heading exists. After checking it, typing, unmounting and mounting again, the box is unchecked and, once checked again, the field is empty.
- [ ] Checked with a blank field: an `h2` "Teacher comments" exists inside `[data-print-root]`, after the last chart heading ("What happened just before") and before the first `[data-screen-only]` element in document order, and its section has three `[data-comment-line]`.
- [ ] Typing `Great week\nUsed words at recess` into the field makes the section's paragraph text `Great week\nUsed words at recess` and removes the lines.
- [ ] With both "Include teacher comments" and "Include individual entries in print" checked, the comments section comes before the "Episode details · …" heading.
- [ ] Unchecking removes the section.
- [ ] Not stored: with `localStorage.setItem`, `history.pushState`/`replaceState` and `console.log`/`info`/`warn`/`error`/`debug` spied, checking the box and typing a comment produces no call whose arguments contain the comment text, and `location.hash` is unchanged.

**E2E (`e2e/report-comments.e2e.ts`; built file over `file://`; `expectNoNetwork` in each test)**

Fixtures: the sample (`#/sample-report`), and a seeded real student with a few episodes for the storage test.
- [ ] **Starts unchecked:** on the sample and on a seeded real student's report, "Include teacher comments" is unchecked on arrival and no "Teacher comments" heading is visible. After checking it, typing, navigating to another screen and back, it is unchecked again and the field is empty when re-checked.
- [ ] **Focus:** on the sample, clicking "Include teacher comments" focuses the "Teacher comments" textbox.
- [ ] **Screen checks at 390 and 1280:** on the sample with the box checked and the field blank, `checkScreen(page, 'report-comments-blank', width)` passes. With the comment `Great week.\nUsed words at recess twice.\nSupercalifragilisticexpialidociousSupercalifragilisticexpialidocious` typed, `checkScreen(page, 'report-comments-text', width)` passes, which also proves the long word wraps with no horizontal scroll.
- [ ] **Print media, blank:** under `emulateMedia({ media: 'print' })`, the "Teacher comments" heading and three `[data-comment-line]` elements are visible; each line has a computed height greater than 0 and a computed `border-bottom` of `1px solid rgb(0, 0, 0)`; the textbox is hidden; the section's computed `border-top-width` is `0px`.
- [ ] **Print media, text:** the paragraph is visible with computed `white-space: pre-wrap`, `color: rgb(0, 0, 0)`; no `[data-comment-line]` exists.
- [ ] **PDF with text** (saved to `e2e-output/report-comments-text.pdf`), on the sample with "Include individual entries in print" also checked: the joined text has "What happened just before" (chart title) before "Teacher comments", "Teacher comments" before "Great week.", and "Great week." before "Episode details · Pretend student". "Great week." and "Used words at recess twice." are separate text items at different `y` (the line break survives). The text does not contain "Type comments to share with the family" or "Include teacher comments".
- [ ] **PDF blank** (saved to `e2e-output/report-comments-blank.pdf`): the joined text contains "Teacher comments" after "What happened just before", and on that page the next text item below the "Teacher comments" heading (by `y`), if any, is at least 40pt lower (three 1.45em lines at the 10pt print base are about 43pt and carry no text).
- [ ] **PDF unchecked:** the joined text of all pages contains neither "Teacher comments" nor "Type comments to share with the family".
- [ ] **Page break proof:** with a 40-line comment (lines "Comment line 1" … "Comment line 40") on the sample, in the PDF the "Teacher comments" heading is on the same page as "Comment line 1"; no page other than the last ends (largest-y text) with "Teacher comments"; every one of the 40 lines appears exactly once across the pages; and the smallest `x` and `y` on every page are at least 37pt.
- [ ] **Never stored:** on a seeded real student, snapshot `localStorage` (all keys and values) and `location.hash`, collect `page.on('console')` messages, check the box, type `Private note 7Q`, then navigate back to the student page. `localStorage` equals the snapshot, the hash on the report screen never contained the comment, and no console message contains `Private note 7Q`.
- [ ] Spec 025's `e2e/report-print.e2e.ts` and `e2e/staff-sheet-print.e2e.ts` pass. If the report-print "Controls at 390 and 1280" screenshot baseline changes because the row gained a checkbox, update that baseline only.

**Cross-cutting**
- [ ] `docs/ui.md`: **Report sections** lists `ReportComments.svelte` (`comments`; trimmed text with line breaks, or three `aria-hidden` write-on lines; rendered only while included); the `ReportPaperControls` row mentions the comments checkbox and field; the **Printing** attribute table gains `data-report-comments`, `data-comment-line`, `data-comment-text`; **Components** notes `TextField`'s `placeholder`.
- [ ] `pnpm lint`, `pnpm type-check`, `pnpm test`, `pnpm build` and `pnpm test:e2e` pass.

---

## Tasks

- [ ] **TextField placeholder and the section (TDD).** Add `placeholder` to `TextField` for both variants and extend its tests. Add the three constants to `report-text.ts`. Build `ReportComments.svelte` with `ReportComments.svelte.test.ts`. Must pass before the next task.
- [ ] **Paper controls (TDD).** Add `includeComments` and `comments` bindables, the checkbox, the conditional field and the focus handler to `ReportPaperControls.svelte`; extend its tests.
- [ ] **ReportScreen wiring (TDD).** Add the two `$state` values, bind them through the controls, and render `ReportComments` after the charts grid. Extend `ReportScreen.svelte.test.ts` with placement, reset and not-stored tests. If `App.svelte.test.ts` sample tests enumerate the paper controls, update them.
- [ ] **Print CSS, e2e, docs and gates.** Add the two scoped print rules to `src/app.css`. Write `e2e/report-comments.e2e.ts`. Update `docs/ui.md`. Run lint, type-check, test, build and test:e2e, and review the saved PDFs and `report-comments-*` screenshots at 390px and 1280px.

---

## Considerations
- **Spec 025 must be merged first.** This spec edits files spec 025 creates (`ReportPaperControls.svelte`, its test, the print block in `app.css`). If the built names differ from spec 025's text (for example the charts-grid marker or the appendix heading helper), follow the code and record it in `decisions.md`.
- **Two `role="status"` regions** already exist on the screen after spec 025. Select the help line explicitly in tests.
- **jsdom has no stylesheet,** so assert `pre-wrap`/`overflow-wrap` through classes in component tests and through computed style only in e2e.
- **`wrap-anywhere`** is the Tailwind v4 utility for `overflow-wrap: anywhere` (the project is on Tailwind 4.3). If it does not compile, add `[data-comment-text] { overflow-wrap: anywhere; }` to `app.css` instead; do not use an arbitrary value (the token test forbids them).
- **Typing in a textarea with `user-event`** uses `{Enter}` for a newline; `fill()` in Playwright accepts `\n` directly.
- **pdf.js text order** may not be reading order. Sort by `y` then `x` for "before"/"after" checks, and match on `pageString`, as spec 025 advises.
- **A very long comment** taller than the space left on a page will split even with `break-inside: avoid`; Chromium breaks inside an unbreakable block that cannot fit. That is acceptable and is what the 40-line proof exercises. The heading must still sit with the first line (`h2 { break-after: avoid }`).
- **Do not clear the comment on uncheck** and do not add `maxlength`. Both would diverge from the original.
- **No internal spec or story numbers** in test titles or comments. Name tests by behaviour, for example "a blank comment prints three write-on lines".
- **Assumptions recorded for the lead:**
  - The comment survives uncheck/re-check within one visit and resets on remount (the original's behaviour; the story only requires reset on open).
  - The field has 3 rows and sits in a `max-w-xl` wrapper under the controls row.
  - The comments checkbox stays enabled on an empty range, like the entries checkbox.
  - On paper the section has no card border (the original's print `section` style); on screen it is a card like the charts.
  - Write-on lines print black, per the epic's black-on-white rule, where the original used grey `#717782`.
  - `TextField` gains a `placeholder` prop; spreading rest onto the textarea was rejected for typing reasons.
