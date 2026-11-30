---
number: 010
story: STR-010
status: complete
created: 2026-11-30
completed: 2026-11-30
base_branch: main
depends_on: [STR-007, STR-008, STR-009]
scope_files:
  - src/lib/browser/download.ts
  - src/lib/browser/download.test.ts
  - src/lib/domain/restore-messages.ts
  - src/lib/domain/restore-messages.test.ts
  - src/lib/screens/RestoreStudent.svelte
  - src/lib/screens/RestoreStudent.svelte.test.ts
  - src/lib/screens/StudentsScreen.svelte
  - src/lib/screens/StudentsScreen.svelte.test.ts
  - src/lib/screens/StudentScreen.svelte
  - src/lib/screens/StudentScreen.svelte.test.ts
  - src/lib/screens/StudentPageFrame.svelte
  - src/lib/components/types.ts
  - src/lib/components/Icon.svelte
  - src/App.svelte
  - src/App.svelte.test.ts
  - e2e/download-and-restore.e2e.ts
  - e2e/support/app.ts
  - docs/ui.md
---

# Feature: Download and restore

## Summary
Gives the teacher the controls for EPIC-002's CSV copy of a student's log. A teacher can download a student's log from the row's "More" menu on the Students screen, or from the Student page's management area. The app then says what the file was called and where browsers usually put it. On the Students screen, "Restore from a downloaded file" opens a file picker for a `.csv`. The app reads the file and acts on EPIC-002's restore decision. A new student is added straight away. A student who is already on this device is replaced only after a confirmation dialog that names them. A label that belongs to another student opens a dialog asking for a different label, using STR-009's label rule. A file that is not a valid log shows the import's plain-language error and changes nothing. All CSV and restore rules already exist in `src/lib/domain/csv.ts` and `restore.ts`. This story adds UI, the browser download trigger, and the result wording.

---

## Requirements

### Download
- Each student row's "More" menu has a "Download log for Excel (.csv)" item, placed after "Skills".
- The Student page's management area has a "Download log for Excel (.csv)" button, placed after "Skills".
- Choosing either starts a browser download. The file is named `studentCsvFilename(student.label)` and its content is exactly `exportStudentCsv(student)`.
- Download is available for a student with no episodes. The file then holds the header, the label, skills and episode description.
- After a download, the screen's status line (`role="status"`, so screen readers announce it) reads `Saved as <filename>. Your browser usually puts downloads in your Downloads folder.`

### Restore entry point
- The Students screen header always shows a secondary "Restore from a downloaded file" button. It is there with no students too, because a teacher who lost their browser data starts from the empty state. The empty state's single primary action ("Add your first student") is unchanged.
- The button opens the browser's file picker, limited to `.csv` files.
- Cancelling the picker changes nothing and shows no message.

### Restore outcomes
The file's text goes through `importStudentCsv`. A successful import goes through `decideRestore(imported, log.students)`, and a decided restore is applied with `applyRestore`.
- **Import error:** the status line shows the import's `message` exactly (for example "Choose a log downloaded from Safe Hands Log." or "Check row 3 of the downloaded log."). Nothing changes. A file the browser cannot read as text shows "Choose a log downloaded from Safe Hands Log.".
- **New student** (`kind: 'new'`): applied immediately with no dialog. The student then appears in the list.
- **Replace** (`kind: 'replace'`): a confirmation dialog opens.
  - Its title is `Replace <existing label>?`.
  - Its body is `The downloaded file is a log for <existing label>. Restoring it replaces <existing label>'s skills and entries on this device with the ones in the file. This cannot be undone.`
  - Its buttons are "Cancel" (initial focus) and "Replace <existing label>" (danger).
  - Cancel, Escape, or the close button change nothing and show no message. Confirm applies the restore.
- **Label conflict** (`kind: 'label-conflict'`): a label dialog opens.
  - Its title is `Choose a different label`.
  - Its body is `The downloaded log is for <imported label>, but <clashing student's label> is already a student on this device. Enter a different label to restore it under.`
  - It has a "New student label" text field (initial focus, `maxlength` 24) and the buttons "Cancel" and "Restore" (primary, submit).
  - On submit, the typed label is checked with `checkStudentLabel(input, log.students, { exceptId: imported.id })`. Any refusal (empty, too long, or in use) shows `Enter a different student label.` as the field's error, and nothing changes.
  - A valid label is re-decided as `decideRestore({ ...imported, label }, log.students)`. If that gives `new`, the restore is applied with `{ label }`. If it gives `replace` (the file's id matches a stored student), the label dialog closes and the replace confirmation opens for that student; confirming applies with `{ label }`. A student's entries are therefore never overwritten without confirmation, even on this path.
  - Cancel or Escape change nothing and show no message.

### Restore results (status line on the Students screen)
- New student, saved: `<label> added.`
- New student, kept for this session: `<label> added for this session.`
- Replace, saved: `<label> restored from the downloaded file.`
- Replace refused because the save failed: `This browser could not save the change. <existing label> was not changed.` The stored and in-memory student stay as they were.
- `<label>` is the label the student now has: the imported label, or the label typed in the label dialog.
- Any other refusal (`label-in-use`, `id-in-use`, `student-not-found`, `label-empty`) can only come from a change made in between, for example in another window. It shows `Nothing was restored. Try again.` and changes nothing.

---

## Scope

### In Scope
- The download utility and its "Saved as…" message, plus both download entry points
- The restore button, file picker, both restore dialogs, and result and error messages on the Students screen
- A status line on the Students screen and on the Student page for these messages
- Component tests for the above, and e2e over `file://` for download, restoring a new student, replace, conflict, and a bad file
- axe checks and screenshots of the two restore dialogs at 390px and 1280px

### Out of Scope
- Merging an imported log into an existing student
- Download from inside the delete dialog. STR-011 calls this story's `downloadStudentLog` and `savedAsMessage`.
- Guide wording about downloads
- Restoring several students from one file
- Any change to `csv.ts`, `restore.ts`, or `student-log.ts` rules
- Restore from the Student page. The design brief puts it on the home screen only.

---

## Technical Approach

- **Entry points / interfaces:**
  - `StudentsScreen.svelte`: the `rowMenuItems` extension point (Download item), the header `actions` snippet (Restore button), and a status line.
  - `StudentScreen.svelte`: the `management` snippet (Download button) and a status line.
  - `RestoreStudent.svelte`: the restore button, the hidden file input, and both dialogs. It reports results to its parent through a callback.

- **Key modules / components:**
  - `src/lib/browser/download.ts` holds the browser download trigger. It is a UI utility and stays out of `domain/`. It follows the original's `downloadStudentLog`: Blob, object URL, a temporary `<a download>` appended to `body`, click, remove, then revoke the URL after 30 s. The delay matches the original, because revoking synchronously can cancel the download in some browsers.
  - `src/lib/domain/restore-messages.ts` holds pure wording for restore results. It is plain TS with no Svelte imports, follows the precedent of `IMPORT_MESSAGES` in `csv.ts`, and is unit-tested in Node.
  - `src/lib/screens/RestoreStudent.svelte` runs the restore flow as a small state machine:
    ```
    idle → (file chosen) → read → import error → onresult(message)
                                 → decide: new → apply → onresult
                                           replace → confirm dialog → apply → onresult | cancel → idle
                                           label-conflict → label dialog → re-decide → new → apply
                                                                                      → replace → confirm dialog
    ```
    It holds `pending: { imported: Student; label?: string } | null`, `confirmFor: Student | null` (the stored student being replaced), `labelConflict: { clashesWith: Student } | null`, and the label field's `value` and `error`.

- **Data model:** nothing new is stored. `Student`, `RestoreOutcome`, `RestoreResult`, and `CommitResult` come from existing domain files.

- **Exposed contract** (STR-011 reuses the download pieces):
  ```ts
  // src/lib/browser/download.ts
  /** Downloads exportStudentCsv(student) as studentCsvFilename(student.label, now). Returns the filename. */
  export function downloadStudentLog(student: Student, now?: Date /* default new Date() */): string;
  /** 'Saved as <filename>. Your browser usually puts downloads in your Downloads folder.' */
  export function savedAsMessage(filename: string): string;

  // src/lib/domain/restore-messages.ts
  export const RESTORE_CHOOSE_DIFFERENT_LABEL = 'Enter a different student label.';
  export const RESTORE_UNREADABLE_FILE = 'Choose a log downloaded from Safe Hands Log.'; // = IMPORT_MESSAGES.notALog
  /**
   * kind: what was applied ('new' adds, 'replace' replaces).
   * label: the label the restored student now has. existingLabel: the stored student's label before a replace.
   */
  export function restoreResultMessage(
    result: RestoreResult,
    context: { kind: 'new' | 'replace'; label: string; existingLabel?: string },
  ): string;
  ```
  Svelte props:
  - `RestoreStudent.svelte`: `{ log: StudentLog; onresult: (message: string) => void }`. It renders the header button and its dialogs. `onresult` is not called when the teacher cancels the picker or a dialog.

  `restoreResultMessage` mapping (exact strings):
  | result | kind | message |
  |---|---|---|
  | `saved` | `new` | `${label} added.` |
  | `kept-for-session` | `new` | `${label} added for this session.` |
  | `saved` | `replace` | `${label} restored from the downloaded file.` |
  | `kept-for-session` | `replace` | `${label} restored for this session.` (unreachable today: replace is destructive; mapped for completeness) |
  | `refused` / `save-failed` | any | `This browser could not save the change. ${existingLabel ?? label} was not changed.` |
  | `refused` / any other reason | any | `Nothing was restored. Try again.` |

  The `kind` passed is the one actually applied. On the label-conflict path that is the re-decided kind.

- **Wiring:**
  - `StudentsScreen.rowMenuItems(student)` appends `{ label: 'Download log for Excel (.csv)', onselect: () => { status = savedAsMessage(downloadStudentLog(student)); } }` after STR-009's Skills item. STR-011's Delete item goes after it.
  - `StudentsScreen` header `actions` snippet: `<RestoreStudent {log} onresult={(m) => (status = m)} />` is rendered always, after STR-009's "Add student" button (which is rendered only when students exist). Both buttons fit in PageHeader's actions area, which wraps below the title on narrow screens.
  - `StudentsScreen` status line: `<p role="status">{status}</p>` is always in the DOM, so screen readers announce changes. It sits under the page header, above the list or empty state. `status` is `$state('')` local to the screen, so it clears when the teacher leaves the screen.
  - `StudentScreen` fills `management` with the Skills button (STR-009), then `<Button icon="download" onclick={...}>Download log for Excel (.csv)</Button>`, then the same always-present `<p role="status">`.
  - `RestoreStudent` internals:
    - `<Button icon="upload" onclick={() => input.click()}>Restore from a downloaded file</Button>` (secondary).
    - `<input type="file" accept=".csv,text/csv" class="sr-only" tabindex="-1" aria-hidden="true" bind:this={input} onchange={...}>`. It is not a labelled control: the visible button is. The handler takes `input.files?.[0]`, resets `input.value = ''` so the same file can be chosen again, and returns if no file was chosen.
    - The file is read with `await file.text()`. A rejection is reported as `RESTORE_UNREADABLE_FILE`.
    - Dialogs use STR-007's `Dialog` with `closeLabel="Close"`. Cancel buttons carry `data-initial-focus` in the replace dialog. The text field carries it in the label dialog. The label dialog's body is a `<form>` whose submit calls `preventDefault`. The Restore button is `type="submit"` with `form=<id>` if it sits in the `actions` footer.
    - Each dialog's `onclose` clears `pending`/`confirmFor`/`labelConflict` only when closed without applying. A flag set just before applying keeps the cancel path from running after a confirm.
    - After applying, set the dialog's `open = false` first and then call `onresult`. Dialog then returns focus to the opener (the Restore button) before the status line updates.
  - `src/App.svelte` changes only if `StudentsScreen`/`StudentScreen` need a prop they do not already get. Both already receive `log`. It is listed in scope files as a precaution.

- **Depended-on contracts.** Built from accepted specs 007, 008, and 009:
  - STR-007 (`src/lib/components/`): `Button { variant?; type?; href?; icon?; onclick?; children; ...rest }`, `Dialog { open ($bindable); title; children; actions?; closeLabel?; onclose? }` with `[data-initial-focus]` and focus return, `TextField { label; value ($bindable); error?; maxlength?; autocomplete?; ...rest }`, `MenuItem { label; onselect; tone? }` (MenuButton focuses the trigger before calling `onselect`), and `IconName` already includes `'download'` and `'upload'`.
  - STR-008: `StudentsScreen` props `{ log; router; students }`, `rowMenuItems(student): MenuItem[]`, the home PageHeader `actions` area, `StudentScreen` props `{ log; router; student }` filling `StudentPageFrame`'s `management` snippet, and `e2e/support/app.ts` `openApp(page, context, { width, hash?, students? })`, `checkScreen(page, name, width)`, `SCREEN_WIDTHS`, and `expectNoNetwork(record)`.
  - STR-009: `checkStudentLabel(input, students, { exceptId? }): { ok: true; label } | { ok: false; reason: 'empty' | 'too-long' | 'in-use' }` and `MAX_LABEL_LENGTH = 24` in `src/lib/domain/student-label.ts`, the Skills row item and Skills management button that this story's items follow, and the header "Add student" button.
  - Existing: `exportStudentCsv`, `studentCsvFilename`, `importStudentCsv`, and `IMPORT_MESSAGES` in `csv.ts`. `decideRestore` and `applyRestore` in `restore.ts`. `CommitResult` in `student-log.ts`.
  - If implemented code differs from these specs, follow the code and record the difference in `decisions.md`.

- **Key design decisions:**
  - **The label-conflict path re-decides after the new label.** `applyRestore` replaces whenever the id matches a stored student. When `decideRestore` reports a label conflict with a non-null `idMatch`, applying straight away with the new label would overwrite the id-matched student's entries without confirmation, which the story forbids. Re-running `decideRestore` on the relabelled student and routing a `replace` to the confirmation dialog closes that gap using only existing rules.
  - **`exceptId: imported.id` on the label check.** When the file's id matches a stored student, typing that student's own label is not a clash. The re-decide then routes it to the replace confirmation, which matches `decideRestore`'s own semantics.
  - **Restore is in the header in the empty state too.** The epic's empty state "offers one obvious action", so restore stays secondary and in the header, not a second button in the empty-state body. A teacher recovering lost data still finds it on the first screen they see.
  - **One always-present `role="status"` line per screen,** like STR-009's Skills screen and the original's single status element. Import errors go there too rather than in a `role="alert"` banner: they are plain-language results of an action the teacher just took, and the original treats such messages the same way.
  - **Messages stay on the screen where the action happened.** No flash message is needed, because neither download nor restore navigates.
  - **Restore result wording.** "added" and "added for this session" are the original's add-result pattern, as the story requires. The replace and failure wording is new, written in the original's plain register, and modelled on its "This browser could not save the change. No student was deleted.".

---

## Success Criteria

### Domain and utility
- [ ] `restoreResultMessage({ outcome: 'saved' }, { kind: 'new', label: 'Student A' })` → `'Student A added.'`; with `kept-for-session` → `'Student A added for this session.'`.
- [ ] `restoreResultMessage({ outcome: 'saved' }, { kind: 'replace', label: 'Student A', existingLabel: 'Student A' })` → `'Student A restored from the downloaded file.'`.
- [ ] `restoreResultMessage({ outcome: 'refused', reason: 'save-failed' }, { kind: 'replace', label: 'B', existingLabel: 'Student A' })` → `'This browser could not save the change. Student A was not changed.'`.
- [ ] `restoreResultMessage` for `refused` with `label-in-use`, `id-in-use`, `student-not-found`, or `label-empty` → `'Nothing was restored. Try again.'`.
- [ ] `savedAsMessage('Safe-Hands-Log-Student-A-2026-11-30.csv')` → `'Saved as Safe-Hands-Log-Student-A-2026-11-30.csv. Your browser usually puts downloads in your Downloads folder.'`.
- [ ] `downloadStudentLog(student, new Date(2026, 10, 30))` (jsdom, with `URL.createObjectURL`/`revokeObjectURL` stubbed and anchor `click` spied) returns `'Safe-Hands-Log-Student-A-2026-11-30.csv'` for label "Student A". It clicks an anchor whose `download` is that filename and whose `href` is the object URL. The Blob passed to `createObjectURL` has text equal to `exportStudentCsv(student)` and type `text/csv;charset=utf-8`. The anchor is no longer in the document afterwards, and the URL is revoked after the timer runs (fake timers).

### Download UI
- [ ] StudentsScreen: a row's "More" menu lists "Skills" then "Download log for Excel (.csv)". Choosing Download calls the download with that student (mock `../browser/download` with `vi.mock`) and the status line (`role="status"`) shows the `savedAsMessage` text for the returned filename.
- [ ] StudentScreen: the management area has a "Download log for Excel (.csv)" button after "Skills". Clicking it downloads that student and the page's status line shows the "Saved as…" text.
- [ ] A student with no episodes shows the Download item and button, and they work.

### Restore UI (component tests over a `StudentLog` on `MemoryStore`, with the file set on the hidden input via `fireEvent.change`/`userEvent.upload`)
- [ ] The Students screen shows a "Restore from a downloaded file" button both with no students and with students. The empty state still shows "Add your first student".
- [ ] Choosing a file that is not a log (e.g. `hello,world`) shows "Choose a log downloaded from Safe Hands Log." in the status line, and `log.students` is unchanged. A file with a bad row shows the matching `Check row N of the downloaded log.` message.
- [ ] Choosing a valid export of a student whose id and label match nobody adds them with no dialog: `log.students` gains a student deep-equal to the exported one, the list shows the label, and the status line reads `<label> added.`.
- [ ] Same file, but the log is in session-only mode (store whose `setItem` throws): the status line reads `<label> added for this session.`.
- [ ] Choosing an export whose id matches a stored student opens a dialog titled `Replace <label>?` with the body text above and focus on "Cancel". Cancel closes it, `log.students` is unchanged, and no status message is shown.
- [ ] Confirming "Replace <label>" replaces the stored student with the file's contents (e.g. the stored student had 0 episodes and the file had 2, so it now has 2) and shows `<label> restored from the downloaded file.`.
- [ ] Replace with a store whose save fails (after a successful load) shows `This browser could not save the change. <label> was not changed.`, and the student's episodes are unchanged.
- [ ] Choosing an export whose label matches a different stored student ignoring case opens a dialog titled "Choose a different label", focused on the "New student label" field (`maxlength="24"`).
  - Submitting empty, or a label clashing with any stored student ignoring case, shows "Enter a different student label." on the field (`aria-invalid="true"`) and changes nothing.
  - Submitting a new valid label adds the student under that label with all episodes, and shows `<new label> added.`.
  - Cancel changes nothing.
- [ ] Label conflict where the file's id also matches a stored student X: submitting a valid new label closes the label dialog and opens `Replace <X's label>?`. Cancel there leaves X unchanged. Confirm replaces X with the file's contents under the new label.
- [ ] After a restore that applied, choosing the same file again triggers the flow again (input value was reset).

### E2E (built file over `file://`, network guard records no request or CSP violation)
- [ ] Download from the row's "More" menu at 1280 and from the Student page: Playwright's `download` event gives `suggestedFilename()` equal to `Safe-Hands-Log-<safe label>-<today YYYY-MM-DD>.csv`, and the saved file's text equals `exportStudentCsv(seededStudent)` computed in the test. The "Saved as <filename>. Your browser usually puts downloads in your Downloads folder." text is visible.
- [ ] Download of a seeded student with no episodes produces a file containing their label and skills.
- [ ] Restore of a new student: clicking "Restore from a downloaded file" and answering the `filechooser` with a CSV previously downloaded (or written from a fixture) adds the student to the list, with "<label> added." shown.
- [ ] Restore with a replace: the dialog appears, its screenshot and axe check run (`checkScreen` at 390 and 1280, names `restore-replace-dialog`), Cancel leaves the row's episode count unchanged, and confirming changes it to the file's count.
- [ ] Restore with a label conflict: the dialog appears, `checkScreen` runs (`restore-label-dialog`) at 390 and 1280, an empty submit shows "Enter a different student label.", and a new label adds a row with that label.
- [ ] Restore of a non-log file shows "Choose a log downloaded from Safe Hands Log." and the list is unchanged.
- [ ] `pnpm type-check`, `pnpm lint`, `pnpm test`, `pnpm build`, and `pnpm test:e2e` all pass.

---

## Tasks

- [ ] **Download utility and result wording:** `src/lib/browser/download.ts` + `download.test.ts` (add `// @vitest-environment jsdom` at the top, or name it so it runs in jsdom per the project's vitest config; stub `URL.createObjectURL`/`revokeObjectURL`, use fake timers). `src/lib/domain/restore-messages.ts` + test (Node). Fully tested before UI work.
- [ ] **Download entry points:** append the Download item to `rowMenuItems` in `StudentsScreen.svelte`, add the Download button and status line to `StudentScreen.svelte`'s management snippet, and add the Students screen status line. Component tests in `StudentsScreen.svelte.test.ts` and a new `StudentScreen.svelte.test.ts`, mocking `../browser/download`. Extend existing describe blocks instead of adding parallel ones.
- [ ] **Restore flow:** `src/lib/screens/RestoreStudent.svelte` + `RestoreStudent.svelte.test.ts` covering every Restore UI criterion (import error, new, session-only, replace cancel/confirm/save-failed, label conflict invalid/valid/cancel, conflict-with-id-match routed to replace, re-choosing the same file). Mount it in the `StudentsScreen` header actions, and add a StudentsScreen test that the button is there in both the empty and populated states. Create test files with `new File([text], 'x.csv', { type: 'text/csv' })`. Fully tested before e2e.
- [ ] **E2E:** `e2e/download-and-restore.e2e.ts` using `openApp`/`checkScreen`/`expectNoNetwork` from `e2e/support/app.ts`, extending the helper only if needed (for example a small `csvFor(student)` fixture builder, or `acceptDownloads` on the context). Cover the download, restore and screenshot/axe criteria. Add one line each for `downloadStudentLog`/`savedAsMessage` and the status-line pattern to `docs/ui.md`. Run the full gate.

---

## Considerations
- **Every-screen status line is new to the Student page.** Place it inside the `management` snippet after the buttons, so it renders only where the frame renders management. Do not use `role="alert"`.
- **jsdom gaps.** jsdom has no `URL.createObjectURL`, so stub it in tests. `HTMLAnchorElement.click()` on a `download` link triggers jsdom's "navigation not implemented" console error unless the click is spied or prevented, so spy on `HTMLAnchorElement.prototype.click`. `File.prototype.text()` exists in jsdom 31. If it does not, fall back to `new Response(file).text()`, or a `FileReader` in the component, and record the choice in `decisions.md`.
- **Playwright downloads over `file://`.** `page.waitForEvent('download')` works. `download.path()` gives the saved file to read with `fs`. Set up the wait before the click. Use `page.waitForEvent('filechooser')` with `fileChooser.setFiles({ name, mimeType: 'text/csv', buffer })` to exercise the real button rather than reaching for the hidden input.
- **Producing a CSV for e2e.** Build fixture text in the test by importing `exportStudentCsv` from `src/lib/domain/csv.ts`. E2E code already imports domain types: spec 008's `openApp` takes `Student[]`. Use the same import to compute the expected download content. The bundled app's functions are not reachable from the page, so do not try to call them through `page.evaluate`. If the import does not compile under `tsconfig.e2e.json`, use a real download from the app as the restore file instead, and record that in `decisions.md`.
- **Restoring "new" in e2e** requires an id and label not in storage. Download a seeded student, then reload with a seed that lacks them, or write a fixture with a fresh id.
- **The file input and axe.** `class="sr-only"` with `tabindex="-1"` and `aria-hidden="true"` keeps it out of the tab order and accessibility tree. The visible button is the control. It still needs no label because it is hidden from assistive tech. If axe still flags it, move it to `hidden` and keep calling `input.click()`, which Chromium allows for a hidden file input inside a user gesture.
- **The target-size check in `checkScreen`** must not pick up the hidden file input. If it does, exclude `input[type=file]` in the helper call rather than weakening the rule.
- **Long imported labels.** A CSV edited by hand can carry a label over 24 characters. `decideRestore` and `applyRestore` do not apply STR-009's length rule, and this story adds no restore rules, so such a file restores as-is (only the label dialog enforces the rule on typed labels). Record it in `decisions.md` if encountered. Do not add a new rule.
- **Focus after confirm.** Close the dialog first, then report the result. Dialog returns focus to the Restore button. On the label-to-replace hand-off, open the replace dialog after the label dialog's `close` event has run, so the recorded opener is the Restore button, not the detached text field.
- **Other-window changes between decide and confirm.** `applyRestore` re-checks against the current list (`replaceStudent`/`addStudent` refuse clashes). Any refusal surfaces as "Nothing was restored. Try again." Do not add extra locking.
- **No story numbers in code or test names.** Name describe blocks after behaviour, for example `describe('restoring from a downloaded file')`.
