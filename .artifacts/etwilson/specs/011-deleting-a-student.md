---
number: 011
story: STR-011
status: complete
created: 2026-11-30
completed: 2026-11-30
base_branch: main
depends_on: [STR-007, STR-008, STR-010]
scope_files:
  - src/lib/domain/student-log.ts
  - src/lib/domain/student-log.test.ts
  - src/lib/domain/delete-student-messages.ts
  - src/lib/domain/delete-student-messages.test.ts
  - src/lib/screens/DeleteStudentDialog.svelte
  - src/lib/screens/DeleteStudentDialog.svelte.test.ts
  - src/lib/screens/StudentsScreen.svelte
  - src/lib/screens/StudentsScreen.svelte.test.ts
  - src/lib/screens/StudentScreen.svelte
  - src/lib/screens/StudentScreen.svelte.test.ts
  - src/App.svelte
  - src/App.svelte.test.ts
  - e2e/delete-student.e2e.ts
  - e2e/support/app.ts
  - docs/ui.md
---

# Feature: Deleting a student

## Summary
A teacher can delete a student from the "Delete" item in the student's row "More" menu on the Students screen, or from a "Delete student" button in the Student page's management area. Both open the same confirmation dialog, which uses the original's wording. The dialog names the student and how many saved entries will go. When the student has entries, it offers "Download log for Excel" first. Cancel is focused when it opens. Confirming removes the student through a new destructive `StudentLog.removeStudent` operation. When the save succeeds, the teacher is on the students list (or the empty state) with "<label> was deleted.". When the save fails, nothing is removed and the dialog stays open, saying "This browser could not save the change. No student was deleted."

---

## Requirements

### Domain
- `StudentLog.removeStudent(id)` removes the student with that id and saves the remaining students. On success it returns `{ outcome: 'saved' }`, and the stored record no longer contains the student.
- It is destructive. When the save fails (write error, or a log locked by an unreadable read), it returns `{ outcome: 'refused', reason: 'save-failed' }`. The in-memory students are unchanged, and the mode becomes `session-only`, exactly as `replaceStudent` behaves.
- An id that matches no student returns `{ outcome: 'refused', reason: 'student-not-found' }`, before any save is attempted.
- The other students keep their order.

### Dialog wording (the original's, exact)
- Title: `Delete <label>?`
- Body, where `<entries>` is `1 saved entry` or `<N> saved entries` (the episode count, including `0 saved entries`):
  - with one or more entries: `This permanently removes <label> and <entries> from Safe Hands Log. To keep a copy, click Download log for Excel first. Any copies you already downloaded will stay on your device.`
  - with no entries: `This permanently removes <label> and 0 saved entries from Safe Hands Log. Any copies you already downloaded will stay on your device.`
- Buttons, in this order: `Cancel`, `Download log for Excel` (only when the student has one or more entries), `Delete <label>`.
- Refused save: `This browser could not save the change. No student was deleted.`
- After a successful delete: `<label> was deleted.`

### Dialog behaviour
- Opening it focuses Cancel. Its status line starts empty each time it opens.
- Cancel, Escape and the dialog's close button close it, with nothing changed and no message.
- "Download log for Excel" downloads the student's CSV with STR-010's `downloadStudentLog`. It shows `savedAsMessage(filename)` in the dialog's own status line, and the dialog stays open.
- "Delete <label>" calls `log.removeStudent(student.id)`.
  - `saved`: the dialog closes and reports the deleted label to its screen.
  - `refused` / `save-failed`: the dialog stays open, its status line shows the refused message, and the student is still listed.
  - `refused` / `student-not-found` (the student was already removed, for example by another window): the dialog closes with no message. The list or the App redirect already reflects the change.

### Entry points and what follows
- **Row.** Each row's "More" menu has a `Delete` item with `tone: 'danger'`, after STR-010's "Download log for Excel (.csv)". After a successful delete, the Students screen's status line (STR-010's always-present `role="status"` line) reads `<label> was deleted.`. Focus moves to the first student row's label link when students remain, or to the page `h1` ("Students") when the empty state is shown.
- **Student page.** The management area has a `Delete student` button (danger variant, `trash` icon), after STR-010's Download button. After a successful delete, the teacher is on the students list (`#/`) with a success notice reading `<label> was deleted.`. This uses STR-009's shell notice. STR-008's App moves focus to the `h1` "Students" after the route change.
- After deleting from the Student page, pressing Back does not show a page for the deleted student. It lands on the students list.

---

## Scope

### In Scope
- `StudentLog.removeStudent` and its unit tests
- Pure wording helpers for the dialog (`delete-student-messages.ts`)
- `DeleteStudentDialog.svelte`, used from both entry points
- The row "Delete" menu item and the Student page "Delete student" button, with the after-delete message and focus
- E2E: delete from a row and from the Student page, the refused path, Back after delete, and axe plus screenshots of the dialog at 390 and 1280

### Out of Scope
- Deleting a single episode ("Recording in seconds")
- Undo
- Deleting several students at once
- Any change to the router, the notices store, the download utility or the shared components

---

## Technical Approach

- **Entry points / interfaces:** `StudentsScreen.svelte` (row menu) and `StudentScreen.svelte` (management area) each render one `DeleteStudentDialog`.

- **Key modules / components:**
  - `src/lib/domain/student-log.ts`: `removeStudent`, beside `replaceStudent`, built on the existing private `commit(next, 'destructive')`.
  - `src/lib/domain/delete-student-messages.ts`: pure wording, plain TS with no Svelte imports. It follows the precedent of `restore-messages.ts` (spec 010) and `IMPORT_MESSAGES` in `csv.ts`.
  - `src/lib/screens/DeleteStudentDialog.svelte`: STR-007 `Dialog` and `Button`. It owns the wording, the download-first action, the `removeStudent` call and the refused message, and reports success up through `ondeleted`.

- **Data model:** no new stored data. The entry count is `student.episodes.length`.

- **Exposed contract:**
  ```ts
  // src/lib/domain/student-log.ts (method on StudentLog)
  /** Destructive. Refused 'student-not-found' before any save; refused 'save-failed' leaves memory unchanged. */
  removeStudent(id: string): CommitResult;

  // src/lib/domain/delete-student-messages.ts
  export function deleteStudentTitle(label: string): string;          // `Delete ${label}?`
  export function savedEntriesText(count: number): string;            // '1 saved entry' | `${count} saved entries`
  export function deleteStudentBody(label: string, entryCount: number): string;
  export function deleteStudentConfirmText(label: string): string;    // `Delete ${label}`
  export const DELETE_STUDENT_REFUSED = 'This browser could not save the change. No student was deleted.';
  export function studentDeletedMessage(label: string): string;       // `${label} was deleted.`
  ```
  Svelte props:
  - `DeleteStudentDialog.svelte`: `{ open: boolean ($bindable); log: StudentLog; student: Student; ondeleted: (label: string) => void }`

- **Dialog markup:**
  - `<Dialog bind:open title={deleteStudentTitle(student.label)} closeLabel="Close">`. The body is `<p>{deleteStudentBody(...)}</p>` and then an always-present `<p role="status">{message}</p>`.
  - The `actions` snippet holds three buttons:
    - `<Button data-initial-focus onclick={cancel}>Cancel</Button>`, where cancel sets `open = false`.
    - `{#if student.episodes.length > 0}<Button icon="download" onclick={download}>Download log for Excel</Button>{/if}`
    - `<Button variant="danger" onclick={confirm}>{deleteStudentConfirmText(student.label)}</Button>`
  - `message` is reset to `''` whenever `open` becomes true.
  - `confirm()` is fully synchronous:
    1. Read the label from `student`.
    2. Call `const result = log.removeStudent(student.id)`.
    3. If the result is `saved` (or `kept-for-session`, which a destructive commit never returns), set `open = false`, then call `ondeleted(label)`.
    4. If it is `refused` / `save-failed`, set `message = DELETE_STUDENT_REFUSED`.
    5. If it is `refused` / `student-not-found`, set `open = false` only.
  - `download()` sets `message = savedAsMessage(downloadStudentLog(student))`.

- **Row wiring (`StudentsScreen.svelte`):**
  - Add `let deleteId = $state<string | null>(null)` and `let deleteOpen = $state(false)`.
  - `rowMenuItems(student)` appends `{ label: 'Delete', tone: 'danger', onselect: () => { deleteId = student.id; deleteOpen = true; } }` after STR-010's Download item.
  - Look the target up live: `const deleteTarget = $derived(students.find((s) => s.id === deleteId))`, and render `{#if deleteTarget}<DeleteStudentDialog bind:open={deleteOpen} {log} student={deleteTarget} ondeleted={onStudentDeleted} />{/if}`. The dialog then always shows the current entry count. If the student disappears while the dialog is open, it unmounts.
  - `async function onStudentDeleted(label)`:
    1. Set `status = studentDeletedMessage(label)`.
    2. Set `deleteId = null`.
    3. `await tick()`.
    4. Focus the first `a[href^="#/students/"]` inside the list, or the page `h1` if no student remains. The `h1` gets `tabindex="-1"` if it lacks one, as App does.
  - Doing this after `tick()` overrides Dialog's attempt to restore focus to the deleted row's "More" button.

- **Student page wiring (`StudentScreen.svelte`):**
  - In the `management` snippet, add `<Button variant="danger" icon="trash" onclick={() => (deleteOpen = true)}>Delete student</Button>` after STR-010's Download button and before its status line, plus `<DeleteStudentDialog bind:open={deleteOpen} {log} {student} ondeleted={onStudentDeleted} />`.
  - `function onStudentDeleted(label) { notices.show(studentDeletedMessage(label)); router.replace({ name: 'home' }); }`. It is synchronous: `show` comes first, then `replace`, with no `await` anywhere between `removeStudent` and `replace`.

- **Depended-on contracts:**
  - STR-007 (spec 007): `Dialog { open ($bindable); title; children; actions?; closeLabel?; onclose? }`. Initial focus goes to `[data-initial-focus]`. Escape and the close button end in `open = false`. On close, focus returns to the opener only if it is still connected. `Button { variant?: 'primary' | 'secondary' | 'danger'; icon?: IconName; onclick?; children; ...rest }`. `IconName` includes `'trash'` and `'download'`. `MenuItem { label; onselect; tone?: 'default' | 'danger' }`. MenuButton focuses its trigger before calling `onselect`.
  - STR-008 (spec 008): `StudentsScreen` `rowMenuItems(student): MenuItem[]`. `StudentScreen` fills `StudentPageFrame`'s `management` snippet. `Router.replace(to: Route): void` replaces the history entry, updates `current` synchronously and notifies. App redirects a missing student id to home and moves focus to `main h1` after a route change. `e2e/support/app.ts` exports `openApp(page, context, { width, hash?, students? })`, `checkScreen(page, name, width)`, `SCREEN_WIDTHS` and `expectNoNetwork(record)`.
  - STR-009 (spec 009, a transitive dependency through STR-010): `src/lib/screens/notice.svelte.ts` provides `Notices { readonly current: string | null; show(message: string): void; clear(): void }`. `StudentScreen` and `StudentsScreen` already receive `notices: Notices`. App renders the notice as a success Banner and clears it after one route change. Callers call `show` before the navigation and never after awaiting it.
  - STR-010 (spec 010): `src/lib/browser/download.ts` exports `downloadStudentLog(student: Student, now?: Date): string` (it returns the filename) and `savedAsMessage(filename: string): string`. `StudentsScreen` has `status = $state('')` and an always-present `<p role="status">{status}</p>`. The row menu has `Skills` then `Download log for Excel (.csv)`. `StudentScreen`'s management area has Skills, then Download, then its status line.
  - If the implemented code differs from these specs, follow the code and record the difference in `decisions.md`.

- **Key design decisions:**
  - **`router.replace`, not `navigate`, after deleting from the Student page.** `navigate` changes the address asynchronously (through `hashchange`). In the meantime, the log's notification lets App see a missing student and redirect with `replace`. That is a second route change, and it would clear the just-shown notice under spec 009's one-screen rule. `replace` updates `current` synchronously in the same click handler, so App never sees a student route with a missing id. The deleted student's history entry also becomes the students list, so Back can never return to it. Coming from the list, the history `[home, student]` becomes `[home, home]`, and Back lands on the list.
  - **The order is remove → show → replace, all synchronous.** The lead asked that navigation happen before or as part of removal. It cannot happen before removal, because a refused save must leave the teacher on the Student page with the dialog open. Doing it in the same synchronous turn means no Svelte flush (and no App redirect) runs in between.
  - **Row delete uses the screen's status line, not a notice.** Spec 009's rule is that a result on the same screen goes in that screen's status line. A notice shown without a route change would also survive into the next screen.
  - **The download result shows inside the dialog.** The page behind a modal dialog is inert, so its status line would not be seen and may not be announced.
  - **The dialog reads the student live** (row: looked up by id from the snapshot; page: the `student` prop), so the count and the download always reflect current data.

---

## Success Criteria
- [ ] `removeStudent('s2')` on a saving log with students s1, s2 and s3 returns `{ outcome: 'saved' }`. `log.students` ids are `['s1', 's3']`, and a new `StudentLog` over the same store reads `['s1', 's3']`.
- [ ] With the store's writes failing (`MemoryStore.failWrites = true`), `removeStudent('s1')` returns `{ outcome: 'refused', reason: 'save-failed' }`, `log.students` deep-equals its value before the call, and `log.mode` is `'session-only'`. After a read failure at start-up, it also returns `save-failed` and writes nothing.
- [ ] `removeStudent('nope')` returns `{ outcome: 'refused', reason: 'student-not-found' }`, and the stored text is byte-identical to before.
- [ ] `savedEntriesText(1)` → `'1 saved entry'`, `(0)` → `'0 saved entries'`, `(3)` → `'3 saved entries'`.
- [ ] `deleteStudentBody('Student A', 3)` → `'This permanently removes Student A and 3 saved entries from Safe Hands Log. To keep a copy, click Download log for Excel first. Any copies you already downloaded will stay on your device.'`
- [ ] `deleteStudentBody('Student A', 0)` → `'This permanently removes Student A and 0 saved entries from Safe Hands Log. Any copies you already downloaded will stay on your device.'`
- [ ] `deleteStudentTitle('Student A')` → `'Delete Student A?'`, `deleteStudentConfirmText('Student A')` → `'Delete Student A'`, and `studentDeletedMessage('Student A')` → `'Student A was deleted.'`. `DELETE_STUDENT_REFUSED` equals `'This browser could not save the change. No student was deleted.'`.
- [ ] DeleteStudentDialog, student with 2 episodes, opened:
  - the dialog's accessible name is "Delete Student A?"
  - the body text is as above with "2 saved entries"
  - the buttons appear in the order "Cancel", "Download log for Excel", "Delete Student A"
  - focus is on "Cancel"
- [ ] DeleteStudentDialog, student with 0 episodes: no "Download log for Excel" button, and the body omits the "To keep a copy…" sentence.
- [ ] DeleteStudentDialog: Cancel, and Escape, each close the dialog. `log.students` is unchanged, and `ondeleted` is not called.
- [ ] DeleteStudentDialog: "Download log for Excel" calls `downloadStudentLog` with the student (mock `../browser/download` with `vi.mock`). The dialog's status line shows `savedAsMessage(<returned filename>)`, and the dialog stays open.
- [ ] DeleteStudentDialog: "Delete Student A" on a saving log removes the student from `log.students`, closes the dialog and calls `ondeleted('Student A')` once.
- [ ] DeleteStudentDialog over a log whose writes fail: confirming shows "This browser could not save the change. No student was deleted." in the dialog's status line. The dialog stays open, the student remains in `log.students`, and `ondeleted` is not called. After closing and reopening, the status line is empty.
- [ ] StudentsScreen: a row's "More" menu lists "Skills", "Download log for Excel (.csv)" and "Delete", in that order. Choosing "Delete" opens the dialog for that row's student.
- [ ] StudentsScreen: after confirming a delete with other students remaining, the row is gone, the status line reads "<label> was deleted.", and focus is on the first remaining student's label link. When the deleted student was the last one, the empty state shows with the same status text, and focus is on the `h1` "Students".
- [ ] StudentScreen: the management area shows "Skills", "Download log for Excel (.csv)" and "Delete student", in that order. Clicking "Delete student" opens the dialog.
- [ ] StudentScreen: on a successful delete, `notices.current` is "<label> was deleted." and `router.replace` is called with `{ name: 'home' }` (`router.navigate` is not). Both happen before the confirm handler returns. A refused delete calls neither.
- [ ] App: from `#/students/<id>`, confirming a delete shows the students list, `location.hash` is `#/`, the success banner reads "<label> was deleted.", and the student is gone from the list. After a later route change, the banner is gone.
- [ ] E2E (built file, `file://`, the network guard records nothing), at 390 and 1280, with seeded students "Student A" (2 episodes) and "Student B" (0 episodes):
  - **Row delete.** Open Student A's "More" menu, choose "Delete", and run `checkScreen(page, 'delete-dialog', width)`. The dialog shows the 2-entry body text. Clicking "Download log for Excel" fires a download named `Safe-Hands-Log-Student-A-<YYYY-MM-DD>.csv`, and the dialog shows the "Saved as…" text and stays open. Confirming removes the Student A row and shows "Student A was deleted.".
  - **Empty student.** Student B's dialog has no "Download log for Excel" button. Deleting Student B, the last student, shows the empty state with "Student B was deleted.".
  - **Student page.** From the list, open Student A, click "Delete student" and confirm. The page shows the students list at `#/` with "Student A was deleted.". Browser Back then shows the students list (hash `#/`), not a page for Student A.
  - **Refused.** Make the page's `localStorage.setItem` throw (`page.evaluate` overriding `Storage.prototype.setItem`) and confirm a delete. The dialog stays open with "This browser could not save the change. No student was deleted.", and after Cancel the student is still listed.
  - **Cancel.** Pressing Escape closes the dialog, and the student remains.
- [ ] `pnpm type-check`, `pnpm lint`, `pnpm test`, `pnpm build` and `pnpm test:e2e` all pass.

---

## Tasks
- [ ] **Domain operation and wording:** add `removeStudent` to `src/lib/domain/student-log.ts`, with a `describe('StudentLog removeStudent')` block in `student-log.test.ts` beside the `replaceStudent` block, reusing the file's `student()`/`logOver()` helpers and `MemoryStore`. Add `delete-student-messages.ts` and its Node test. These must be fully tested before UI work.
- [ ] **Delete dialog:** `src/lib/screens/DeleteStudentDialog.svelte` and its `.svelte.test.ts`, which mocks `../browser/download` and uses a `StudentLog` over `MemoryStore`. Cover wording, button order and visibility, initial focus, Cancel and Escape, download-first, confirm, and refused.
- [ ] **Entry points:** in `StudentsScreen.svelte`, add the Delete row item, the live-target dialog, the status message and focus handling. In `StudentScreen.svelte`, add the Delete student button, the dialog, and notice-then-replace. Extend the existing `StudentsScreen.svelte.test.ts` and `StudentScreen.svelte.test.ts` describe blocks. Add the Student page delete flow to `App.svelte.test.ts`.
- [ ] **E2E and docs:** add `e2e/delete-student.e2e.ts` using `openApp`/`checkScreen`/`expectNoNetwork`, extending `e2e/support/app.ts` only if a helper is missing. Add one line to `docs/ui.md`: a destructive confirmation puts `data-initial-focus` on Cancel and uses the danger Button for the confirm. Run the full gate.

---

## Considerations
- **Wording is the original's** (`reference/No-Hitting-Log.html`, the delete-dialog handlers). The original says "saved entry/entries" here, not "episode". Keep it exactly, as the story requires.
- **Focus after a row delete.** The deleted row's "More" button was the dialog's opener. Depending on flush order, Dialog may still try to focus it as it is being removed. The screen's focus move must run after `await tick()`, so it wins either way.
- **Don't use `autofocus`** for Cancel (Svelte's a11y lint warns on it). Use `data-initial-focus`, as spec 007 specifies.
- **`student-not-found` from the dialog** can happen if another window deleted the student and this window reloaded. The row case unmounts the dialog when the live lookup fails, and App redirects the page case. The dialog only needs to close.
- **Deep-link edge.** If the teacher opened the Student page directly (reload or bookmark, with no list entry behind it), `replace` leaves `[home]`, and Back leaves the app. It still never shows the deleted student. This is acceptable and needs no extra handling.
- **E2E failing saves.** Overriding `Storage.prototype.setItem` in the page makes the app's save throw, which `storage.ts` treats as a write failure. The whole app turns session-only after the refused delete. That is expected, and the storage status will say so.
- **E2E downloads.** The context needs `acceptDownloads` (spec 010 may already set it in `openApp`). Use `page.waitForEvent('download')` and `download.suggestedFilename()`.
- **Shared files.** STR-009 and STR-010 also edit `StudentsScreen.svelte`, `StudentScreen.svelte`, `App.svelte`, their tests, `e2e/support/app.ts` and `docs/ui.md`. Append after their items. Do not reorder them.
- **No story numbers in code, tests or comments.** Name tests by behaviour, for example `describe('DeleteStudentDialog')`.
