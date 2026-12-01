# UI foundations

One visual identity, defined once in `src/app.css`, and a small set of shared components in `src/lib/components/`. Screens are built only from these. Layout and organisation are in `design-brief.md`; this page is about the parts.

Import components by relative path, for example `import Button from '../lib/components/Button.svelte'`. Types come from `src/lib/components/types.ts`.

## Conventions

- **Wording is passed in.** No component contains product text. Labels, "Dismiss", close labels and column headers all come from the screen. A missing label is a type error, never a default.
- **Tokens only.** Tailwind's default colours, type scale and radii are switched off, so `bg-red-500` produces nothing. No hex colours or arbitrary values (`w-[13px]`) in components; `tests/component-tokens.test.ts` enforces it.
- **`data-initial-focus`.** Put it on the safe button of a Dialog (Cancel in a delete confirmation) and that element gets focus on open. Do not use `autofocus`.
- **Opener may be gone.** If a dialog's action deletes the row that opened it, focus is not restored. The screen moves focus somewhere sensible, such as the page heading.
- **Menus must not be clipped.** Do not set `overflow: hidden` on any cell or row that holds a MenuButton.

## Tokens (`@theme` in `src/app.css`)

| Group | Names | Use |
| --- | --- | --- |
| Colour, surfaces | `canvas`, `surface`, `surface-muted`, `border`, `control-border` | `border` is decorative dividers only; `control-border` is for input and secondary-button boundaries. |
| Colour, text | `ink`, `ink-muted` | Body and secondary text. |
| Colour, meaning | `primary*`, `danger*`, `info*`, `on-primary`, `on-danger` | Actions, destructive actions, notices. `-soft` is a tinted background. |
| Type | `text-sm` to `text-2xl` | Size and line height together. |
| Radius | `rounded-sm`, `-md`, `-lg` | Controls use `md`, cards `lg`. |
| Spacing and target | default `--spacing` steps, `--spacing-target` | `min-h-target`, `size-target`: the 44px touch minimum. |
| Shadow | `shadow-overlay` | Dialogs and menus only. |
| Focus | `--color-focus`, global `:focus-visible` rule | Every focusable element shows a 3px outline; nothing to add per screen. |

Every text/background pair in use is checked for WCAG AA in `tests/theme-contrast.test.ts`. Adjust a colour only if that test still passes.

## Components

| Component | Use when |
| --- | --- |
| `Button` | Any text action. `primary` for the one main action, `secondary` default, `danger` for destructive; `danger-secondary` (surface background, danger text and border) for a destructive action that should not dominate the page, with `danger` kept for the confirmation inside its dialog. Pass `href` for navigation (renders a link). |
| `IconButton` | An icon-only action; `label` is required and becomes its accessible name. |
| `Icon` | A decorative glyph inside a control. Add a name to `IconName` and a path to the map to extend. |
| `Checkbox` | A single yes/no choice. `label` and `bind:checked`; other props reach the `<input>`. Same 44px overlaid-input pattern as the choice tiles, with a `check` icon when checked. |
| `TextField` | Any text, number, date or multiline input. Handles label, hint, error and ARIA wiring. `placeholder` applies to both the single-line and the multiline variant. |
| `ResponsiveList` | A collection of records: a table from 48rem up, a list of cards below, each reading label, then the column details, then the actions. The screen owns the empty state. |
| `Dialog` | Confirmations and short forms that must be answered. Modal, traps Tab, Escape closes, focus returns to the opener. No backdrop click, so typed input is not lost. |
| `PageHeader` | The `<h1>`, optional back link and page-level actions of every screen. |
| `Banner` | A notice (`info`, `success`, `error`). Add `ondismiss` and `dismissLabel` for a dismiss button; the screen removes it. |
| `MenuButton` | Secondary actions behind "More" (WAI-ARIA menu button). Pass `text` to show a bordered secondary trigger with the dots icon and that visible word; `label` stays the accessible name and must contain the visible text. Without `text` it is an icon-only trigger. Choosing an item closes the menu and focuses the trigger before the action runs. |
| `BarChart` | One horizontal bar chart from `label` (its accessible name) and `items: BarChartItem[]` (`{ label, count }`, shown in the order given, zeros kept). Bars are decorative and hidden from assistive technology; labels and counts are text. The caller renders the heading and caption. |

## Screens and navigation

Routes are defined in one place, `src/lib/navigation/routes.ts` (the `Route` union, `parseHash`, `hrefFor`); `router.ts` beside it handles history and leave-guards. Route-level screens and their screen-specific parts live in `src/lib/screens/`; `src/lib/components/` stays for shared components.

Two extension points for later work:

- **Row actions.** `rowMenuItems` in `StudentsScreen.svelte` supplies the "More" menu entries; the More button appears only when it returns at least one item. Per-row direct buttons go in a `directActions` snippet passed to `StudentRowActions` (it currently holds "Record an episode", then "Report"). The "More" menu lists Skills, Staff recording sheet, Download log for Excel (.csv), then Delete. A row's accessible link names contain the student's label, so e2e locators for the student link need `exact: true`.
- **Student page.** `StudentScreen.svelte` fills the four areas of `StudentPageFrame` (primary action, links, management, main content). An area with no content renders nothing. The links area holds "Report" then "Staff recording sheet" in a wrapping flex row. The main content is the episode table (`ResponsiveList`, newest first by episode time, an Edit link per row) or the empty message.

- **Notices.** `App.svelte` creates one `notices` store (`src/lib/screens/notice.svelte.ts`) and passes it to every screen as the `notices` prop. Use it for a result that must survive a route change (for example "Student A added." shown on the screen navigated to): call `notices.show(message)` before navigating. The shell renders it in a dismissible banner and drops it at the next route change. A result that stays on the same screen goes in that screen's own status line instead.

- **Record screen** (`#/students/<id>/record`, `RecordScreen.svelte`). It owns the draft (`$state<EpisodeDraft>`), the phone step, the time-field state and the status line, and ends a draft only through `resetForm()` (Save and Clear episode both call it; callers decide `status`). Parts: `RecordChoiceGroup` (one question as radio tiles, with an optional set-apart option group), `RecordOutcome` (Hit, Used a skill, owns `SkillDialog`), `RecordTimeLine` (time line, Change time, the date-time field), `RecordSteps` (phone summary and step indicator). Extension points for editing and the leave guard: the `skillChoices` derived value, the `draft` initial value and `resetForm`. On a phone (below 48rem) only the current step's group is rendered, so choices fit a 390x664 viewport; from 48rem all three groups show in three columns. Step changes are screen state, not history. Editing a saved episode opens with the time field already showing (focus stays on the page heading); only pressing Change time moves focus into the field.
- **Report screen** (`#/students/<id>/report`, `ReportScreen.svelte`). Props: `student`, optional `status` (shown in an always-present status line) and optional `back` (`{ href, label }`, defaulting to the Student page). It reads only the student it is given, so it can never write to the log, and it takes no `log`, `router` or `notices`; `App` passes just `student`, and a pretend student can use the same screen. It owns the name fields and the From/Through range as component state. Names are never stored, put in the address, the title or the console. The range follows the student's first-to-last episode dates until the teacher edits a date, so an episode added in another window appears; after an edit the chosen dates stay fixed until "Show all dates" restores following. Choosing which names and rules apply, and assembling the sections in order, lives in `src/lib/domain/report-view.ts` (`reportNames`, `reportView`), so the screen is layout only and the printed copy can reuse it. A student with no episodes sees only a link to record one. Otherwise a paper-controls row (`ReportPaperControls`) sits under the date controls; its print help line is a second `role="status"` region after the screen's own status line, a recorded exception to the one-status-line convention because the sample's "Showing a pretend log." must not be overwritten. The report area is the print root (see Printing).
- **Sample report** (`#/sample-report`). `ReportScreen` given `SAMPLE_STUDENT` (`src/lib/domain/sample-student.ts`, the original's pretend log, never stored), `status` "Showing a pretend log." and a back link to the Students screen. `App` never gives it `log`, so viewing it cannot write. The route works whether or not real students exist; the "See a sample report" link is shown only on the empty Students screen, beside "Add your first student".
- **Edit episode screen** (`#/students/<id>/episodes/<episodeId>`). The same `RecordScreen` with an `episode` prop; its presence is edit mode, read once at mount, and `App.svelte` keys the screen on the episode id. The draft starts from `draftFromEpisode`, a phone opens on the outcome step, and a recorded skill no longer on the student's list stays in `skillChoices`. Save changes, Cancel edit and a confirmed delete all end the draft through `router.replace` to the Student page, so a leave guard never sees them. `App` captures the episode when the route is entered rather than on every snapshot: an episode deleted by another window leaves the screen open, and Save changes reports "That episode is no longer in this log." An episode unknown at entry redirects to the Student page.
- **Leave guard** (`RecordScreen.svelte`, `UnsavedEpisodeDialog.svelte`). A router leave guard and a `beforeunload` handler are registered only while `hasUnsavedChanges(draft)` is true, so a clean screen adds nothing to navigation. The guard opens the "Leave without saving?" dialog; its single `onanswer(boolean)` is fed from `Dialog`'s `onclose`, so Escape and Keep recording both mean stay and only Discard episode leaves. Unmounting settles a pending guard as stay so the router never waits on a gone screen. Any future path that ends a draft and leaves must use `router.replace` (which skips guards) or reset the draft first. Known wart: while a browser Back is being decided the router rewrites the previous history entry to the record route, so after Keep recording a later Back skips one entry.
- **Staff sheet screen** (`#/students/<id>/staff-sheet`, `StaffSheetScreen.svelte`). It owns three pieces of `$state`: `description` (the editor's current, possibly unsaved text, refilled from the student only when a different student is shown), `setting` (the per-sheet setting or activity, untrimmed, never stored) and `status` (the one status line; later actions such as a print failure write here). Saving calls `StudentLog.setEpisodeDescription`, which stores `episodeDescriptionOrDefault(text)` from `src/lib/domain/staff-sheet.ts` and accepts any length, since a restored log may hold more than the editor's 650-character limit. The setting field sits outside the `<form>` so Enter in it never submits the description. There is no leave guard: unsaved editor text is dropped on navigation. The action slot holds "Print staff sheet" (calls `window.print()`; a throw puts "Printing is unavailable in this browser." in the status line) and, below 48rem only, a "Show preview"/"Hide preview" toggle. The preview region renders `StaffSheet.svelte` from the editor's current text and the setting field, so what prints is what is typed, saved or not. It is hidden by class (never `{#if}`) when collapsed, because the sheet must stay in the DOM to print; it is a keyboard-focusable, horizontally scrolling region because the sheet is a fixed 8.5in wide on screen so its line breaks match the printed page. `StorageStatus` stays last.
- **Choice tile pattern.** A `<label>` wraps a transparent `appearance-none` radio or checkbox that fills the whole tile (`absolute inset-0 size-full`), so the tile is the 44px target and `checkScreen` measures it correctly. Selected styling uses `has-checked:`, focus uses `has-focus-visible:`. The tile outline is an inset ring, not a border, because a border would shrink the input below 44px.

A new route needs a `Route` variant, cases in `parseHash` and `hrefFor`, and a branch in `App.svelte`'s screen switch, including the redirect for an unknown student id.

- **Downloads.** `downloadStudentLog(student)` in `src/lib/browser/download.ts` triggers the CSV download and returns the filename; show `savedAsMessage(filename)` afterwards.
- **Status line.** A screen keeps one always-present `<p role="status">` fed by local state for same-screen results (downloads, restore outcomes); never `role="alert"` for these.
- **Storage statement placement.** The storage statement follows a screen's primary content (the list or empty state, or the form), never precedes it. Action-result status lines stay near the top under the page header.
- **Shell header.** The header's background and border run full width, but its text sits in the same `mx-auto max-w-5xl px-4` column as `main`.
- **Destructive confirmations.** Put `data-initial-focus` on Cancel so it takes focus when the dialog opens, and use the danger `Button` for the confirm action.

## Printing

- **`data-print-root`.** Mark one element per screen with `data-print-root` and only it prints; `src/app.css` hides everything else in print media and resets the ancestors' layout, so it also prints when an ancestor is hidden at the narrow widths a printed page reports. Screens without the attribute print normally. Width media queries in print see the paper (about 735px for letter with 0.42in margins), not the window, so a printed element must not depend on `md:` utilities.
- **Page size.** The staff sheet opts into the named `@page staff-sheet` (letter portrait, 0.42in margins) so its margins do not become the default for other printouts. Print styles are black on white with no theme colour tokens inside the sheet.
- **The report's paper.** The report area is `data-print-root` and prints on the named `@page report` (letter portrait, 0.52in margins) in black on white at a 10pt rem base (`html:has([data-report-paper])`, so the staff sheet is untouched). The only colour is the chart bars, forced with `print-color-adjust: exact`. Paper is static CSS keyed on markup attributes, never print events (`beforeprint`/`afterprint`), so a clone of the root prints the same. All the rules live in `src/app.css`, not in components, which may not use arbitrary values.

  | Attribute | Where | Screen | Paper |
  | --- | --- | --- | --- |
  | `data-print-root` + `data-report-paper` | the report-area `<div>` | normal | the only thing printed; `page: report`; block flow |
  | `data-print-title` + `data-paper-only` | the print-only `<h1>`, first child | hidden | shown |
  | `data-paper-only` | the entries appendix `<section>` (also `data-report-appendix`: new page, may split) | hidden | shown |
  | `data-screen-only` | wrappers around the setting-by-before table and the entries disclosure | shown | hidden |
  | `data-teacher-only` | `TeacherOnly` | shown | hidden |
  | `data-report-comments` | the comments `<section>`, rendered only while "Include teacher comments" is checked, after the charts | shown | shown; no border or padding |
  | `data-comment-line` | each of the three write-on lines of a blank comment | `h-7` with a bottom rule | 1.45em tall, 1px black bottom rule |
  | `data-comment-text` | the comment paragraph | pre-wrap | pre-wrap |
  | `data-report-charts` | the charts grid | grid | a two-by-two grid of equal-width chart blocks |
  | `data-chart-track`, `data-chart-bar` | `BarChart` rects | unchanged | track white with black outline; bar accent |

  Table rows and chart blocks never split across pages, table headers repeat, and headings stay with their content. The appendix is a separate paper-only copy of the entries table (both use `entryTableRows`), so it prints whether or not the on-screen disclosure is open and never changes that state.
- **The printable copy.** "Save printable copy" (`downloadPrintableCopy` in `src/lib/browser/printable-copy.ts`) downloads one inert HTML file: a deep clone of the print root with every `data-teacher-only` and `data-screen-only` element removed and `data-paper-only` revealed by removing the attribute, wrapped by `printableDocumentHtml` (`src/lib/domain/printable-report.ts`) with the app's own `<style>` text inlined, its own CSP (no script source) and a `<main data-printable-copy>` holding a screen-only `<p data-save-hint>` ("To print, press Ctrl+P…") before the clone. The clone keeps `data-print-root` and `data-report-paper`, so every paper rule applies unchanged. Any new paper behaviour must therefore stay static CSS on these attributes, keyed only on the root and its descendants, never print events, script or an ancestor outside the root, or the copy will diverge from Print report. The saved filename uses only `student.label`, never typed names.
- **Testing page counts.** `printToPdf(page, savePath?)` in `e2e/support/print.ts` prints the current page with Chromium and returns `pageCount`, each page's size in points and `pageText` (per page, `{ text, x, y }` in points with `y` from the page top, read with pdf.js); `pageString(pdf, i)` joins a page's text. Use them to prove page breaks, margins and exclusions; pdf.js content order is usually but not always reading order, and strings can arrive split, so match on `pageString` and sort by `y` then `x` when order matters. Use it to prove a printout fits its pages; never clip or scale content to make a count pass.
- **Shared paper proofs.** `e2e/support/report-paper.ts` holds the letter-page proofs (`expectReportPaperProofs`, `paperText`) used for both Print report and the saved copy; `e2e/support/printable-copy-check.ts` (`printableCopyProblems`) statically checks a saved copy for scripts, external references, teacher-only markers and forbidden text.

## Report sections

Presentational parts in `src/lib/screens/report/`, one per report section. They compute nothing: the screen passes domain output as props and owns the order and layout of the sections (the report screen composes them). Fixed wording from the original lives in `report-text.ts` so the paper epic can reuse it. Wide tables scroll inside their own `overflow-x-auto` region, so each section's grid or flex parent needs `min-w-0` or a wide table will still stretch the page.

| File | Props |
| --- | --- |
| `TeacherOnly.svelte` | `children`. Dashed `info` box with the label "Only you see this. It is not part of the report families receive." |
| `ReportTable.svelte` | `caption`, `headers`, `rows`. Table in a keyboard-focusable, named scroll region; the caption is visually hidden. |
| `ReportSummary.svelte` | `fullName`, `range` (`YYYY-MM-DD` bounds), `finding`, `counts`, `locale?`. Contains the teacher-only finding. |
| `ReportSkills.svelte` | `section` (`SkillsSection`). No table when `rows` is empty; null paragraphs are omitted. |
| `ReportNextWeek.svelte` | `suggestion`. Wholly inside `TeacherOnly`, heading included. |
| `ReportChartNote.svelte` | none. |
| `ReportChart.svelte` | `kind`, `buckets`, `text`. A card with title, `BarChart`, caption, purpose and optional guidance. |
| `ReportSettingJustBefore.svelte` | `rows`. Closed `<details>`. |
| `ReportEntries.svelte` | `rows`. Closed `<details>`. Exports `entryTableRows(rows)`, shared with the appendix. |
| `ReportPaperControls.svelte` | `disabled` (no entries in range), `onsave` (downloads the printable copy and returns its filename), `includeEntries`, `includeComments`, `comments`, `help` (the last four bindable; `help` is the print help line's text, which `ReportScreen` clears when a name, a date or Show all dates changes). Print report button, a secondary "Save printable copy" button right after it (same disabled rule; writes the Downloads message to the help line), the "Include teacher comments" checkbox (before the entries one; checking it shows a three-row "Teacher comments" field under the row and moves focus into it), the "Include individual entries in print" checkbox and the print help status line. The comment is kept while the screen stays open and never stored. |
| `ReportComments.svelte` | `comments` (raw field value). Section "Teacher comments": the trimmed text with its line breaks, or three `aria-hidden` write-on lines when blank. Rendered only while included, so it needs no screen-only or paper-only marker. |
| `ReportEntriesAppendix.svelte` | `name`, `rows`. Paper-only section "Episode details · <name>" holding the full entries table. |

`[data-teacher-only]` marks both teacher-only blocks (the finding and "What to try next week") and nothing else. Removing every match removes all teacher-only content and leaves no empty wrapper.
