---
number: 017
story: STR-016
status: complete
created: 2026-11-30
completed: 2026-11-30
base_branch: main
depends_on: []
scope_files:
  - src/lib/domain/staff-sheet.ts
  - src/lib/domain/staff-sheet.test.ts
  - src/lib/domain/student-log.ts
  - src/lib/domain/student-log.test.ts
  - src/lib/navigation/routes.ts
  - src/lib/navigation/routes.test.ts
  - src/App.svelte
  - src/App.svelte.test.ts
  - src/lib/screens/StaffSheetScreen.svelte
  - src/lib/screens/StaffSheetScreen.svelte.test.ts
  - src/lib/screens/StudentsScreen.svelte
  - src/lib/screens/StudentsScreen.svelte.test.ts
  - src/lib/screens/StudentScreen.svelte
  - src/lib/screens/StudentScreen.svelte.test.ts
  - e2e/staff-sheet.e2e.ts
  - e2e/support/app.ts      # only if a shared helper is added; also in spec 016's scope
  - docs/ui.md              # also in spec 016's scope
---

# Feature: Staff sheet screen and episode description

## Summary
Each student gets a staff recording sheet screen at `#/students/<id>/staff-sheet`, opened from the Students row "More" menu ("Staff recording sheet", directly after Skills) and from a link in the Student page's links area. On it the teacher edits and explicitly saves the team's description of what counts as one episode (trimmed; empty saves `DEFAULT_EPISODE_DESCRIPTION`), and can type an optional setting/activity for this sheet, which is never stored. Saving follows the same non-destructive commit semantics as skills. The printed sheet, its preview and Print are added to this screen by the next story (STR-017); this spec fixes where they go and which state they read.

---

## Requirements
- `#/students/<id>/staff-sheet` shows the staff sheet screen for that student; an unknown id redirects to home (address rewritten), exactly as the skills and record routes do.
- The Students row "More" menu lists, in order: "Skills", "Staff recording sheet", "Download log for Excel (.csv)", "Delete". Choosing "Staff recording sheet" navigates to that student's staff sheet screen.
- The Student page shows a "Staff recording sheet" link (in the frame's links area) whose href is that student's staff sheet route.
- The screen's `h1` reads "Staff recording sheet for <label>", with a back link "Back to <label>" pointing at the Student page. The browser tab title is "Staff recording sheet for <label> – Safe Hands Log". Browser Back after arriving from the Student page returns to the Student page.
- The "What counts as one episode?" editor (a multi-line field, 6 rows, `maxlength` 650) opens showing the student's saved `episodeDescription`. A student created in the app shows `DEFAULT_EPISODE_DESCRIPTION`.
- The "Setting or activity for this sheet (optional)" field is single-line, `maxlength` 60, placeholder "Recess, lunch, art…", empty every time the screen is mounted, and never written to the log.
- "Save episode description" trims the editor text and saves it to the student; whitespace-only or empty saves `DEFAULT_EPISODE_DESCRIPTION`. After a save the editor shows exactly what was stored.
- After a save that reached storage, the status line reads "Episode description saved for <label>." When storage is unavailable, the change is kept in memory for the session and the status reads "Description updated for this session." A refused save (student no longer in the log) changes nothing and shows no message, as on the Skills screen.
- Pressing Enter in the setting/activity field does not save the description.
- Interior line breaks in the description are preserved through save and reload.
- A background update (another window) while the screen is open never overwrites the editor's text; the editor is refilled only when a different student is shown.
- Leaving the screen with unsaved editor text navigates immediately, with no dialog and no browser prompt.
- The screen has exactly one always-present `<p role="status">` for its own results (besides the storage statement's own live region), and the storage statement (`StorageStatus`) comes after the screen's primary content in DOM order.
- axe-core reports no violations at 390px and 1280px, there is no horizontal scroll, and every control is at least 44x44px (`checkScreen`).

---

## Scope

### In Scope
- `staff-sheet` `Route` variant, `parseHash`/`hrefFor` cases, `App.svelte` branch, redirect and document title.
- Menu item in `rowMenuItems` and a link in the Student page's `links` snippet (laid out so a second link — the report — fits beside it).
- `StaffSheetScreen.svelte` with the editor, setting field, Save, status line and `StorageStatus`.
- `src/lib/domain/staff-sheet.ts`: limits and the trim-or-default rule.
- `StudentLog.setEpisodeDescription`.
- Unit, component and e2e tests; `checkScreen` at both widths.
- `docs/ui.md`: the screen, its state, and the extension points for STR-017.

### Out of Scope
- The sheet component, preview, "Show preview" toggle, "Print staff sheet", print CSS, PDF page-count proof (STR-017).
- A reset-to-default control, a leave guard, storing the setting/activity value, any CSV change.
- Carrying over the original's `previousEpisodeDescription` swap.
- Enforcing the 650 limit in the domain (see Considerations).

---

## Technical Approach

- **Entry points / interfaces:**
  - `src/lib/navigation/routes.ts`: add `| { name: 'staff-sheet'; studentId: string }` to `Route`; extend `StudentSubRoute` to `'skills' | 'record' | 'staff-sheet'`, `SUB_ROUTE_SUFFIX['staff-sheet'] = '/staff-sheet'`, and the `STUDENT_HASH` alternation to `(skills|record|staff-sheet)`. Update the `hrefFor` doc comment.
  - `src/App.svelte`: a `case 'staff-sheet'` in `view` returning `{ name: 'staff-sheet', student }`; a `{:else if view.name === 'staff-sheet'}` branch rendering `<StaffSheetScreen {log} {router} {notices} student={view.student} />`; the title branch. The existing unknown-student redirect (`route.name !== 'home' && !routeStudent`) already covers the new route; the focus-on-heading `lastViewKey` logic already handles `${view.name}:${id}`.
  - `src/lib/screens/StudentsScreen.svelte` `rowMenuItems`: insert `{ label: 'Staff recording sheet', onselect: () => void router.navigate({ name: 'staff-sheet', studentId: student.id }) }` directly after Skills.
  - `src/lib/screens/StudentScreen.svelte`: fill the `links` snippet with `<div class="flex flex-wrap items-center gap-2"><Button href={hrefFor({ name: 'staff-sheet', studentId: student.id })}>Staff recording sheet</Button></div>` (the wrapper is where the report link joins later).

- **Key modules / components:**
  - `src/lib/domain/staff-sheet.ts` (new, plain TS; STR-017 may add sheet helpers here):
    ```ts
    export const MAX_EPISODE_DESCRIPTION_LENGTH = 650;
    export const MAX_SHEET_SETTING_LENGTH = 60;
    /** text.trim(), or DEFAULT_EPISODE_DESCRIPTION when that is ''. Used for saving and (STR-017) for preview/print. */
    export function episodeDescriptionOrDefault(text: string): string;
    ```
  - `StudentLog.setEpisodeDescription(studentId: string, text: string): CommitResult` in `src/lib/domain/student-log.ts`. Stores `episodeDescriptionOrDefault(text)` on the student (other fields untouched), commits `'non-destructive'`; unknown id → `{ outcome: 'refused', reason: 'student-not-found' }`. Mirrors `setSkills`.
  - `src/lib/screens/StaffSheetScreen.svelte` (new). Props: `{ log: StudentLog; router: Router; student: Student; notices: Notices }` (shared screen props; `router` unused here, as in `SkillsScreen`). Local state, all owned by this component:
    - `let description = $state(student.episodeDescription)` — the editor value; refilled from `student.episodeDescription` in `$effect.pre` only when `student.id` changes (copy `SkillsScreen`'s `shownId` pattern).
    - `let setting = $state('')` — never saved.
    - `let status = $state('')` — the single status line text.
    - `save(e: SubmitEvent)`: `preventDefault`, `notices.clear()`, `const result = log.setEpisodeDescription(student.id, description)`; on `refused` return; else set `status` to `` `Episode description saved for ${student.label}.` `` (`saved`) or `'Description updated for this session.'` (`kept-for-session`), and set `description = episodeDescriptionOrDefault(description)`.
  - Layout (top to bottom):
    ```svelte
    <div class="flex flex-col gap-6">
      <PageHeader title="Staff recording sheet for {student.label}" back={{ href: hrefFor(student route), label: `Back to ${student.label}` }} />
      <div class="flex flex-col gap-6" data-staff-sheet-layout>   <!-- STR-017 may turn this into the form|preview grid from 48rem -->
        <div class="flex max-w-xl flex-col gap-6">                <!-- controls column -->
          <form onsubmit={save} class="flex flex-col gap-4">
            <TextField multiline rows={6} label="What counts as one episode?" maxlength={MAX_EPISODE_DESCRIPTION_LENGTH} bind:value={description} />
            <div><Button type="submit">Save episode description</Button></div>
          </form>
          <TextField label="Setting or activity for this sheet (optional)" maxlength={MAX_SHEET_SETTING_LENGTH} placeholder="Recess, lunch, art…" autocomplete="off" bind:value={setting} />
          <!-- STR-017: "Print staff sheet" and the phone "Show preview" toggle go here, after the setting field -->
          <p role="status">{status}</p>
        </div>
        <!-- STR-017: the sheet component (preview + printed page) goes here, reading `student`, `description`, `setting` -->
      </div>
      <StorageStatus {log} />
    </div>
    ```
    The setting field sits outside the `<form>`: the form then contains only a textarea and the submit button, so Enter never triggers implicit submission of the description.

- **Data model:** no change. `Student.episodeDescription: string` already exists, is validated by `isStudent`, and round-trips through CSV.

- **Exposed contract (for STR-017, which edits `StaffSheetScreen.svelte` directly):**
  - `episodeDescriptionOrDefault(text: string): string`, `MAX_EPISODE_DESCRIPTION_LENGTH: 650`, `MAX_SHEET_SETTING_LENGTH: 60` from `src/lib/domain/staff-sheet.ts`.
  - `StudentLog.setEpisodeDescription(studentId: string, text: string): CommitResult`.
  - In `StaffSheetScreen.svelte`: `description: string` (editor's current, possibly unsaved text, `$state`), `setting: string` (`$state`, untrimmed), `status: string` (`$state`, the one status line — Print failure writes "Printing is unavailable in this browser." here), `student: Student` (prop; current skills for the sheet). STR-017 passes these to its sheet component as props; the sheet computes `episodeDescriptionOrDefault(description)` and `setting.trim()`.
  - Placement slots: the action slot after the setting field inside the controls column; the preview slot as the second child of the `data-staff-sheet-layout` container. `StorageStatus` stays last.
  - Route: `{ name: 'staff-sheet'; studentId: string }`, `hrefFor` → `#/students/<encoded id>/staff-sheet`.

- **Key design decisions:**
  - **Save is a secondary button, not primary.** "Print staff sheet" (STR-017) is the screen's main action; making Save secondary now avoids restyling it later.
  - **Description before the setting field.** The original puts the setting first; here the saved field and its Save come first and the per-print setting sits next to where Print will go, grouping "saved" and "this print" controls. Layout is the design brief's call, not the original's.
  - **Trim-or-default lives in the domain and is applied inside `setEpisodeDescription`,** so the log can never store an empty description, and STR-017 reuses the same function for "empty prints the default".
  - **Heading "Staff recording sheet for <label>"**: the original's owner line is "Recording sheet for <code>"; prefixing "Staff" matches the menu item and link the teacher just chose.
  - No new `notices` usage: results stay on this screen, so they go in its status line.

---

## Success Criteria
- [ ] `parseHash('#/students/a%2Fb/staff-sheet')` returns `{ name: 'staff-sheet', studentId: 'a/b' }`; `hrefFor({ name: 'staff-sheet', studentId: 'a/b' })` returns `'#/students/a%2Fb/staff-sheet'`; `'#/students/x/staff-sheet/extra'` and `'#/students//staff-sheet'` parse to `null`.
- [ ] Opening `#/students/s1/staff-sheet` renders the heading "Staff recording sheet for <label>" and sets `document.title` to "Staff recording sheet for <label> – Safe Hands Log"; `#/students/missing/staff-sheet` shows home and rewrites the hash to `#/`.
- [ ] The row "More" menu items are exactly `['Skills', 'Staff recording sheet', 'Download log for Excel (.csv)', 'Delete']`, and choosing "Staff recording sheet" sets the hash to `#/students/<id>/staff-sheet`.
- [ ] The Student page has a link named "Staff recording sheet" with href `#/students/<id>/staff-sheet`.
- [ ] The editor (labelled "What counts as one episode?") shows the student's `episodeDescription`, has `maxlength="650"` and `rows="6"`; a student from `createNewStudent` shows `DEFAULT_EPISODE_DESCRIPTION`.
- [ ] The setting field (labelled "Setting or activity for this sheet (optional)") has `maxlength="60"`, placeholder "Recess, lunch, art…", starts empty, and after typing in it and saving the description, the stored student has no setting value and a re-mounted screen shows it empty.
- [ ] Saving "  New text\nline two  " stores `"New text\nline two"`, the editor shows it, and the status reads "Episode description saved for <label>."
- [ ] Saving "   " stores `DEFAULT_EPISODE_DESCRIPTION` and the editor shows it.
- [ ] With storage failing to write, saving updates the in-memory student (snapshot shows the new text) and the status reads "Description updated for this session."
- [ ] `setEpisodeDescription` on an unknown id returns `{ outcome: 'refused', reason: 'student-not-found' }` and leaves the log unchanged; on a known id it changes only `episodeDescription`.
- [ ] Pressing Enter in the setting field does not change the stored description and shows no status message.
- [ ] Re-rendering with an updated `student` of the same id leaves typed editor text intact; rendering a different student refills the editor with that student's description.
- [ ] In DOM order, `StorageStatus`'s text follows the status line and both fields.
- [ ] e2e (both widths): open from the row menu and from the Student page link; save a description; reload; the editor shows the saved text; browser Back from the screen (entered via the Student page link) lands on the Student page; typing unsaved text and clicking the back link reaches the Student page with no dialog; `checkScreen(page, 'staff-sheet', width)` passes; `expectNoNetwork` passes.

---

## Tasks
- [ ] **Domain: limits, trim-or-default, `setEpisodeDescription`.** Create `src/lib/domain/staff-sheet.ts` with its unit tests; add `StudentLog.setEpisodeDescription` with tests in `student-log.test.ts` beside the `setSkills` tests (saved, kept-for-session, refused, trim/default, other fields untouched). Fully tested before the screen task.
- [ ] **Route and App branch.** `routes.ts` + `routes.test.ts`; `App.svelte` view case, screen branch, title; `App.svelte.test.ts` (renders, unknown-id redirect, title). Extend the existing route `describe` blocks rather than adding parallel ones. Can start with a minimal `StaffSheetScreen` that renders the header, filled out in the next task.
- [ ] **StaffSheetScreen.** Build the screen per the layout above with component tests in `StaffSheetScreen.svelte.test.ts` (mirror `SkillsScreen.svelte.test.ts` helpers: `MemoryStore`, `createLogStorage`, a failing store for session-only).
- [ ] **Entry points.** `rowMenuItems` item + update the menu-order test in `StudentsScreen.svelte.test.ts` and add a navigate test; the `links` snippet in `StudentScreen.svelte` + a test in `StudentScreen.svelte.test.ts`.
- [ ] **e2e and docs.** `e2e/staff-sheet.e2e.ts` covering the e2e criterion at 390 and 1280; update `docs/ui.md` (add the screen to "Screens and navigation": route, state `description`/`setting`/`status`, the action and preview slots for STR-017, that the links area now holds "Staff recording sheet"; add it to the row-actions bullet's menu list).

---

## Considerations
- **Spec 016 (unsaved-episode guard) is being built in parallel** and also edits `docs/ui.md` (and possibly `e2e/support/app.ts`). Expect a small merge in `docs/ui.md`; keep edits to the relevant bullets. This spec does not touch `RecordScreen.svelte` or the router.
- **No length check in the domain.** `maxlength` only restricts typing; a restored CSV may carry a description longer than 650, and the textarea still displays it. Throwing in `setEpisodeDescription` would crash a save of such unchanged text, so the domain accepts any string. Do not add a `RangeError` like `setSkills` has.
- `TextField` spreads `...rest` (including `placeholder`) only onto the `<input>`, not the textarea; that is fine here since only the setting field has a placeholder.
- The `StorageStatus` component renders its own `role="status"`; component tests should find the screen's status line the way `SkillsScreen.svelte.test.ts` does (`statusLine()` filtering out the storage text).
- The CSV restore path and `isStudent` already accept any string description; a stored empty string (hand-edited CSV) is shown as empty in the editor — saving it then stores the default. No special handling needed.
- The `StudentsScreen` menu-order test asserts the full list; it must be updated, not duplicated. The existing e2e locators for "Skills" and "Delete" menu items use exact names, so inserting the item doesn't break them.
- Test names describe behavior; no spec/story numbers in code, comments or test titles (the STR-017 slot comments in the layout sketch above should read e.g. "Print and the phone preview toggle go here" in the real code).
