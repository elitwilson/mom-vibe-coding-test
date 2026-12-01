---
number: 039
story: STR-039
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-033]
scope_files:
  - src/lib/domain/student-summary.ts
  - src/lib/domain/student-summary.test.ts
  - src/lib/browser/download.ts
  - src/lib/screens/RecordScreen.svelte
  - src/lib/screens/RecordScreen.svelte.test.ts
  - src/lib/screens/RecordTimeLine.svelte
  - src/lib/screens/RecordTimeLine.svelte.test.ts
  - src/App.svelte.test.ts
  - src/lib/screens/StudentScreen.svelte
  - src/lib/screens/StudentScreen.svelte.test.ts
  - src/lib/screens/StudentsScreen.svelte
  - src/lib/screens/StudentsScreen.svelte.test.ts
  - src/lib/screens/DeleteStudentDialog.svelte
  - src/lib/screens/DeleteStudentDialog.svelte.test.ts
  - src/lib/screens/report/ReportPaperControls.svelte
  - src/lib/screens/report/ReportPaperControls.svelte.test.ts
  - src/lib/screens/ReportScreen.svelte
  - src/lib/screens/ReportScreen.svelte.test.ts
  - e2e/edit-episode.e2e.ts
  - e2e/download-and-restore.e2e.ts
  - docs/original-inventory.md
  - docs/ui.md
---

# Feature: Restore four behaviors the audit found missing

## Summary
The behavior inventory (`docs/original-inventory.md`) found four things the original did that the rebuild does not. This spec restores them, choosing the behavior closest to the original: editing a saved episode opens with the date-and-time field already showing (without moving focus to it); a note says what the CSV download contains wherever a teacher can download it; the report's print/save help line clears when the report is redrawn by a name, date-range or Show all dates change; and every episode date outside the report shows the short weekday again, through the shared `formatLocalDateTime`. The inventory is then updated so these rows read "present" and the Missing section holds only the two seconds items.

---

## Requirements

### Edit opens with the time editor open
- Opening a saved episode for editing shows the "Episode date and time" field holding the episode's time, at phone (390px) and wide (1280px) widths. The toggle reads "Done" with `aria-expanded="true"`, and pressing Done closes the field.
- Starting a new episode opens with the field closed, as now. After a save or Clear episode, the next (new) episode also starts closed.
- When the edit screen opens, focus is not moved into the time field. The app's route-change rule (focus on the page `h1`) is unchanged.
- Pressing "Change time" still opens the field and moves focus into it.

### Download note
- The exact note text is: `The download includes recorded episodes, the teaching skills you've saved for this student, and the episode description from their staff recording sheet.`
- Student page: the note is a fixed line shown near the "Download log for Excel (.csv)" button, always visible (the button is always offered).
- Delete-student dialog: the note is shown when, and only when, the "Download log for Excel" button is shown (the student has at least one episode).
- Students list row More menu: after "Download log for Excel (.csv)" is chosen, the Students list status line reads the existing "Saved as …" message followed by a single space and the note.
- The Student page's and delete dialog's post-download status lines are unchanged (the fixed note already sits beside their buttons).

### Report print/save help line clears on redraw
- After Print report or Save printable copy has written a help line, any of these clears it: typing in First name, typing in Last name, changing From, changing Through, pressing Show all dates.
- Toggling "Include teacher comments" or "Include individual entries in print", or typing in the teacher comments field, leaves the help line showing.

### Weekday in episode dates
- `formatLocalDateTime` produces short weekday, short month, day, year, hour and minute, locale-driven and time-zone-safe. In en-US: `formatLocalDateTime('2026-11-28T10:15', 'en-US')` is `Sat, Nov 28, 2026, 10:15 AM` and `formatLocalDateTime('2026-03-08T02:30', 'en-US')` is `Sun, Mar 8, 2026, 2:30 AM` (after normalizing the narrow no-break space Intl puts before AM/PM, as the existing `plain` helper does).
- The weekday is that of the stored wall-clock date regardless of the machine's time zone (the existing UTC construction stays).
- Because every caller goes through `formatLocalDateTime`, the Student page episode table (row header and each Edit link's accessible name `Edit episode from <date>`), the Record screen's time line, the Students list last-episode line, the delete-episode dialog summary (`episodeSummary`) and the save message (`episodeResultMessage`) all show the new format. No caller-side change is needed.
- Report dates and times do not change (`formatLocalDate` in `report-range.ts` and the report's own time formatting are untouched).

### Inventory
- `docs/original-inventory.md` marks these rows "present" with source locations: the stamped-time format row (currently line ~42), the entry-list weekday row (~57), "Edit opens the time field straight away" (~59), the note under the download button (~122), and the print help line disappearing on redraw (~235).
- The Edit row's notes state the one deliberate difference: the field opens but focus stays on the page heading per the app's navigation focus rule, instead of the original's `timeInput.focus()`.
- The two seconds rows (~44, time field to the second; ~128, CSV Time column seconds) become `changed-for-a-recorded-reason` pointing to lead decisions: `2026-12-01 — inventory findings (EPIC-009 audit)`.
- The Missing section lists only those two seconds items, each marked as changed for that recorded reason; its lead-in sentence no longer says "Five things".

---

## Scope

### In Scope
- The four behaviors above, their tests, and the inventory and `docs/ui.md` updates.
- Updating every existing test that asserts the old date format or the old edit-opens-closed behavior, rather than adding parallel tests.

### Out of Scope
- Seconds in the time field or CSV Time column (stay dropped; lead decision).
- Report dates and times.
- Clearing the help line from the print checkboxes or comment field.
- Moving focus to the time field when editing opens.
- Any other wording change; tests for inventory rows already "present".
- Guide re-capture/re-check (STR-038 final verification covers it; no guide quotes a date or shows the edit screen today).

---

## Technical Approach

- **Weekday — `src/lib/domain/student-summary.ts` (`formatLocalDateTime`).** Replace `{ dateStyle: 'medium', timeStyle: 'short' }` (which cannot be combined with `weekday`) with component options `{ weekday: 'short', year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }`. Keep the `Date.UTC(...)` construction and the doc comment's reason. Signature unchanged: `formatLocalDateTime(value: LocalDateTime, locale?: string): string`. Update the `formatLocalDateTime` describe in `student-summary.test.ts` to the new literals (rename the `it` to describe the weekday/short-month behavior) and the hard-coded `'Nov 28, 2026, 10:15 AM'` in `StudentsScreen.svelte.test.ts` (~line 118) to `'Sat, Nov 28, 2026, 10:15 AM'`. All other tests and e2e derive expected strings by calling `formatLocalDateTime`/`episodeSummary`/`episodeResultMessage`, or match `/^Edit episode from /`, so they follow automatically; the coder must still run the full unit and e2e suites to confirm.

- **Edit opens with the editor — `RecordScreen.svelte` and `RecordTimeLine.svelte`.**
  - `RecordScreen.svelte`: initialize `let timeEditing = $state(episode !== undefined)` (or `!!episode`, matching how `step` and `draft` read `episode`), under the same `/* svelte-ignore state_referenced_locally */` comment. `resetForm` already sets `timeEditing = false`. `step` already starts at 2 for an episode, the step that renders the time line, so no step change.
  - `RecordTimeLine.svelte`: remove the `$effect` that focuses the input whenever `editing` is true. Move focusing into the toggle's click handler: when the click opens the field, `await tick()` then focus the input inside `wrapper`. This keeps "Change time focuses the field" while a parent-opened field (edit mount) does not steal focus. Same `tick()`-then-focus pattern as `focusFieldWhenChecked` in `ReportPaperControls.svelte`.

- **Download note.**
  - `src/lib/browser/download.ts`: export `DOWNLOAD_CONTENTS_NOTE: string` with the exact text, next to `savedAsMessage`. Existing tests mock this module with `...importOriginal()`, so the constant stays available.
  - `StudentScreen.svelte` (`management` snippet): a `<p class="text-sm text-ink-muted">` holding the note directly after the button row that contains Skills and Download, before the `role="status"` line. (Same muted-help styling as the report's help line.)
  - `DeleteStudentDialog.svelte`: inside `{#if student.episodes.length > 0}`, a muted `<p>` with the note in the dialog body after the `deleteStudentBody` paragraph (the `actions` snippet is a button row and cannot hold a line). Same condition as the download button.
  - `StudentsScreen.svelte`: the More-menu download action sets `status = \`${savedAsMessage(filename)} ${DOWNLOAD_CONTENTS_NOTE}\``.

- **Help line clears on redraw — `ReportPaperControls.svelte` and `ReportScreen.svelte`.**
  - `ReportPaperControls.svelte`: `help` changes from internal `$state('')` to a bindable prop, `help = $bindable('')`, added to `Props` as `help?: string`. Print and Save keep writing it.
  - `ReportScreen.svelte`: own `let printHelp = $state('')`, pass `bind:help={printHelp}`, and set `printHelp = ''` in: an `oninput` on First name and Last name, the existing From and Through `oninput` handlers (alongside `edited = true`), and the Show all dates `onclick` (alongside `edited = false`). Clearing on user events (not an effect on `from`/`through`/names) matches the original, whose `render()` ran from those listeners only, and avoids clearing when the range follows new data from another window.
  - **Exposed contract:** `ReportPaperControls` prop `help?: string` (bindable; the text of the print help status line, `''` for none).

- **Inventory — `docs/original-inventory.md`.** Source locations to cite: weekday rows → `src/lib/domain/student-summary.ts` (`formatLocalDateTime`) and `src/lib/screens/StudentScreen.svelte`; Edit row → `src/lib/screens/RecordScreen.svelte` (`timeEditing`), `src/lib/screens/RecordTimeLine.svelte`; download note → `src/lib/browser/download.ts` (`DOWNLOAD_CONTENTS_NOTE`), `StudentScreen.svelte`, `DeleteStudentDialog.svelte`, `StudentsScreen.svelte`; help line → `src/lib/screens/ReportScreen.svelte`, `src/lib/screens/report/ReportPaperControls.svelte`. Update the "stamped time" row's example to the rebuild's form and drop its old lead-decisions reason.

- **`docs/ui.md`.** In the `ReportPaperControls.svelte` row, list `help` among the bindable props and say the screen clears it on name/range/Show all dates. In the Record screen paragraph, note that editing opens with the time field showing.

---

## Success Criteria
- [ ] `formatLocalDateTime('2026-11-28T10:15', 'en-US')` (normalized) equals `Sat, Nov 28, 2026, 10:15 AM`; `formatLocalDateTime('2026-03-08T02:30', 'en-US')` equals `Sun, Mar 8, 2026, 2:30 AM`.
- [ ] The Students list row for a student whose last episode is `2026-11-28T10:15` contains `Sat, Nov 28, 2026, 10:15 AM` (updated existing assertion).
- [ ] Report date/time tests (`report-range.test.ts`, `report-figures.test.ts`, `ReportSummary`, `ReportEntries`, `ReportEntriesAppendix`) pass unchanged.
- [ ] RecordScreen component test: rendering in edit mode shows the "Episode date and time" field with value equal to the episode's `localDateTime`, a "Done" button with `aria-expanded="true"`, and no "Change time" button; pressing Done removes the field. This replaces the existing "…with the time field closed" assertion.
- [ ] RecordScreen component test: in edit mode the time field does not have focus after render.
- [ ] RecordScreen component test: a new episode renders with no time field (existing coverage holds).
- [ ] RecordTimeLine component test: when rendered with `editing: true` the field is shown and does not have focus; pressing Change time still focuses the field (existing test holds).
- [ ] e2e (`edit-episode.e2e.ts`), at 390px and 1280px: opening an episode's edit route shows the "Episode date and time" textbox with the episode's value and the `Edit episode for Sam` heading is focused.
- [ ] Existing tests that press "Change time" on an edit screen (`App.svelte.test.ts` re-timed episode test; RecordScreen "enables Save changes on open and disables it when the time is emptied") are updated to use the already-open field, and pass.
- [ ] StudentScreen component test: the exact note text is shown on the Student page.
- [ ] DeleteStudentDialog component test: the note is shown for a student with episodes and absent for a student with none.
- [ ] StudentsScreen component test: after the More-menu download, a status line equals `savedAsMessage('Safe-Hands-Log-Ben-2026-11-30.csv') + ' ' + DOWNLOAD_CONTENTS_NOTE` (updated existing assertion).
- [ ] e2e (`download-and-restore.e2e.ts`) More-menu test asserts the status contains the note after the "Saved as …" text.
- [ ] ReportPaperControls component test: a `help` value passed by the parent shows in the help status line, and Print/Save write to the bound `help`.
- [ ] ReportScreen component test: after pressing Print report (with `window.print` stubbed) the help line is non-empty; then each of typing in First name, typing in Last name, changing From, changing Through, and pressing Show all dates empties it (one case per trigger, or a parameterized test).
- [ ] ReportScreen component test: toggling "Include teacher comments" and "Include individual entries in print" leaves the help line text unchanged.
- [ ] `docs/original-inventory.md`: the five rows named above read `present` with source locations; the two seconds rows read `changed-for-a-recorded-reason` with the `2026-12-01 — inventory findings (EPIC-009 audit)` pointer; the Missing section lists only the two seconds items.
- [ ] `pnpm type-check`, `pnpm lint`, `pnpm test` and `pnpm test:e2e` pass.

---

## Tasks

- [ ] **Weekday in the shared formatter:** change `formatLocalDateTime` options in `src/lib/domain/student-summary.ts`; update `student-summary.test.ts` and the literal in `StudentsScreen.svelte.test.ts`. Run the full unit suite and `pnpm test:e2e` to confirm every derived assertion follows. Complete before the edit-screen task, which re-touches the same RecordScreen/App tests.
- [ ] **Edit opens with the time editor, without stealing focus:** `RecordTimeLine.svelte` (move focus from the `$effect` into the toggle handler) and `RecordScreen.svelte` (`timeEditing` starts true for an episode). Update `RecordTimeLine.svelte.test.ts`, `RecordScreen.svelte.test.ts`, `App.svelte.test.ts`; add the two-width e2e in `e2e/edit-episode.e2e.ts`.
- [ ] **Download note:** `DOWNLOAD_CONTENTS_NOTE` in `src/lib/browser/download.ts`; render it in `StudentScreen.svelte` and `DeleteStudentDialog.svelte`; append it to the More-menu status in `StudentsScreen.svelte`. Tests in the three component test files and `e2e/download-and-restore.e2e.ts`.
- [ ] **Help line clears on redraw:** bindable `help` in `ReportPaperControls.svelte`; clearing handlers in `ReportScreen.svelte`. Tests in `ReportPaperControls.svelte.test.ts` and `ReportScreen.svelte.test.ts`.
- [ ] **Docs:** update `docs/original-inventory.md` rows and Missing section, and `docs/ui.md`. Last, so the source locations cited are final.

---

## Considerations
- **The story's example date is wrong.** It gives "Mon, Nov 28, 2026, 10:15 AM", but Nov 28, 2026 is a Saturday. The correct en-US output is `Sat, Nov 28, 2026, 10:15 AM` (verified with Node's Intl). Use the real weekday in all tests; record this in `decisions.md`.
- **`dateStyle`/`timeStyle` cannot be mixed with `weekday`.** Intl throws a TypeError if they are combined; the change must switch fully to component options.
- **Intl output has a narrow no-break space before AM/PM** in current ICU. Literal assertions go through the existing `plain` normalizer; component tests that derive expectations from `formatLocalDateTime` need no normalization.
- **The focus `$effect` is the trap.** Simply starting `timeEditing` true would focus the field on mount (and could race the App's heading focus). The effect must go; focusing belongs to the Change time click only. Done does not move focus (unchanged).
- **jsdom and `tick()`:** the RecordTimeLine "focuses on Change time" test awaits `fireEvent.click`; if focus lands after an extra microtask, add `await tick()` or `waitFor` in the test rather than reverting to an effect.
- **From/Through use `oninput`, not `change`.** The original used `change`; the rebuild's existing handlers fire on `input`, which for date inputs fires on each committed value. Clearing there is equivalent; do not add separate `onchange` handlers.
- **Help line must not clear when the range follows new data** (the `$effect.pre` that resets `from`/`through` while not `edited`). Clearing only from event handlers guarantees this.
- **Students list status already has one `role="status"`;** the note goes into that same string, not a second region.
- **Parallel work:** spec 036 (router Back fix) touches `e2e/unsaved-episode-guard.e2e.ts` and `e2e/record-episode.e2e.ts`; spec 038 edits several e2e and test files including `ReportScreen.svelte.test.ts`. This spec does not need to edit `unsaved-episode-guard.e2e.ts` (its edit-screen tests click Hit and the back link, which are unaffected by an open time field), but expect merge contention on `ReportScreen.svelte.test.ts`; extend existing describes (`ReportScreen paper controls`) rather than adding new files.
- **No internal numbers in code or test names** (per doc-patterns): name the new tests by behavior, e.g. "opens an edit with the date and time field showing, without focusing it".
