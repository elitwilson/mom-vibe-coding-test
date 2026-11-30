---
number: 015
story: STR-014
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-012, STR-013]
scope_files:
  - src/lib/navigation/routes.ts
  - src/lib/navigation/routes.test.ts
  - src/App.svelte
  - src/App.svelte.test.ts
  - src/lib/screens/StudentScreen.svelte
  - src/lib/screens/StudentScreen.svelte.test.ts
  - src/lib/screens/RecordScreen.svelte
  - src/lib/screens/RecordScreen.svelte.test.ts
  - src/lib/screens/RecordOutcome.svelte
  - src/lib/screens/SkillDialog.svelte
  - src/lib/screens/RecordSteps.svelte
  - src/lib/screens/DeleteEpisodeDialog.svelte
  - src/lib/screens/DeleteEpisodeDialog.svelte.test.ts
  - e2e/edit-episode.e2e.ts
  - e2e/support/app.ts
  - docs/ui.md
---

# Feature: Episode table, editing and deleting an episode

## Summary
The Student page's main content becomes a table of that student's saved episodes, newest first, each with an Edit link. Edit opens a new route, `#/students/<id>/episodes/<episodeId>`, which renders the same `RecordScreen` built for recording a new episode, in edit mode: filled with the saved values, opening on the outcome step on a phone, with "Save changes" and "Cancel edit" in place of "Save episode" and "Clear episode", and a "Delete episode" button that opens a confirmation dialog. Saving changes or deleting returns the teacher to the Student page with a notice. If the episode has disappeared (deleted in another window), Save changes says so on the edit screen and writes nothing. A recorded skill that is no longer on the student's list stays selectable and is kept unless the teacher picks another.

---

## Requirements
- The Student page's main content area shows a heading "Episodes" and, below it, every episode of the student, ordered by `sortEpisodesNewestFirst`.
  - The row header (first column) is the formatted date and time, `formatLocalDateTime(localDateTime)`.
  - The other columns are the setting label, the just-before label, and `outcomeText(episode)`.
  - Below 48rem the rows render as a list; from 48rem up, as a table (both provided by `ResponsiveList`).
- With no episodes, the main area shows "No episodes recorded yet." in place of the table.
- Each row has an "Edit" link with the accessible name "Edit episode from <formatLocalDateTime(localDateTime)>" and the href `#/students/<enc id>/episodes/<enc episodeId>`.
- The route `#/students/<id>/episodes/<episodeId>` parses and round-trips through `hrefFor`, with both ids URI-encoded.
  - An unknown student id redirects home (as every student route does).
  - A known student with an unknown episode id redirects (replace) to that student's page.
  - Document title: "Edit episode for <label> – Safe Hands Log".
- The edit screen's page header reads "Edit episode for <label>", with the back link "Back to <label>".
- The edit screen opens filled with the episode's setting, just-before answer, Hit, skill and time.
  - The time line shows `formatLocalDateTime` of the saved time and a "Change time" button. The time field is closed.
  - On a phone it opens on the outcome step. The step summary shows the saved setting label, just-before label and outcome text, and the earlier steps are reachable.
- The form's buttons read "Save changes" and "Cancel edit".
  - Save changes is disabled unless `isDraftComplete(draft)` (so it is enabled on open, and disabled if, for example, the time field is emptied).
  - Cancel edit returns to the Student page and writes nothing.
- Save changes calls `log.updateEpisode(student.id, draftToEpisode(draft))`. The episode keeps its id.
  - On `saved` or `kept-for-session`: the notice `episodeResultMessage('edit', outcome, student.label, episode)` is shown and the teacher is on the Student page. The table shows the changed values, in the new sort position when the time changed.
  - On refused `episode-not-found`: the edit screen's status line reads "That episode is no longer in this log.", nothing is written, and the teacher stays on the edit screen with their draft unchanged.
  - On refused `student-not-found`: no message; the App's existing redirect sends the teacher home.
- If the episode is deleted by another window while the edit screen is open, the edit screen stays open (it does not redirect), so that pressing Save changes reaches the "no longer in this log" message.
- When the episode's skill is non-empty and not among the student's current skills:
  - The Used a skill button shows that wording, pressed.
  - The skill dialog lists the current skills followed by that wording, with that wording as the selected (pressed) choice.
  - It stays listed if the teacher picks a different skill in the same edit, so they can pick it back.
  - Saving without changing the skill saves the recorded wording exactly.
- The edit screen has a "Delete episode" button (danger-secondary). It opens a dialog titled "Delete this episode?" whose body is `episodeSummary(episode)` of the saved episode.
  - "Cancel" has `data-initial-focus`; the confirm button "Delete episode" uses the danger variant.
  - Cancel closes the dialog and changes nothing.
  - Confirming calls `log.deleteEpisode(student.id, episode.id)`.
    - `saved`: notice "Episode deleted." and the teacher is on the Student page; the row is gone.
    - refused `save-failed`: the dialog stays open, its status line reads "This browser could not save the change. No episode was deleted.", and the episode remains.
    - refused `episode-not-found`: the dialog closes and the edit screen's status line reads "That episode is no longer in this log.".
    - refused `student-not-found`: the dialog closes; the App's redirect sends the teacher home.
- The new-episode Record screen is unchanged: same title, buttons, starting step and behaviour, and no Delete episode button.
- axe reports no violations on the Student page with episodes, its empty state, the edit screen at 390px and 1280px, and the delete dialog.

---

## Scope

### In Scope
- The `episode` route: `Route` variant, `parseHash` / `hrefFor` cases, the `App.svelte` view, title, focus key, and both redirects.
- The episode table and empty state in `StudentScreen.svelte` (the frame's `children` area).
- Edit mode in `RecordScreen.svelte` via a new optional `episode` prop.
- `DeleteEpisodeDialog.svelte`.
- `e2e/edit-episode.e2e.ts` with the flows, screenshots and axe checks.
- `docs/ui.md`: the edit route and the Record screen's edit mode.

### Out of Scope
- A Delete action on table rows.
- The unsaved-episode guard and `beforeunload` (STR-015).
- Paging, filtering or column sorting.
- Any change to `src/lib/domain/` (everything needed is in the merged STR-012 contract) or to shared components in `src/lib/components/`.
- A storage statement on the Student page (not present today; not asked for).

---

## Technical Approach

### Consumed contracts
**STR-012 (merged; `src/lib/domain/`, spec `013-episode-operations-and-recording-rules.md`).** Use exactly:
- `episode-draft.ts`: `draftFromEpisode(episode: Episode): EpisodeDraft`, `isDraftComplete(draft)`, `draftToEpisode(draft, makeId?)` (keeps `original.id` for an edit draft).
- `episode-text.ts`: `outcomeText(episode: Pick<Episode,'hit'|'skill'>)`, `episodeSummary(episode: Episode, locale?)`, `episodeResultMessage(kind: 'new'|'edit', outcome: 'saved'|'kept-for-session', label, episode, locale?)`, `EPISODE_NOT_FOUND_MESSAGE`, `DELETE_EPISODE_REFUSED`, `EPISODE_DELETED_MESSAGE`.
- `episode-order.ts`: `sortEpisodesNewestFirst(episodes: readonly Episode[]): Episode[]`.
- `StudentLog.updateEpisode(studentId: string, episode: Episode): CommitResult` (`saved` | `kept-for-session` | refused `student-not-found` | `episode-not-found`) and `StudentLog.deleteEpisode(studentId: string, episodeId: string): CommitResult` (`saved` | refused `student-not-found` | `episode-not-found` | `save-failed`).
- `formatLocalDateTime` (`student-summary.ts`), `SETTING_LABELS`, `JUST_BEFORE_LABELS` (`model.ts`).

**STR-013 (spec `014-recording-a-new-episode.md`, Exposed contract; built in parallel/just before this).** Extend, do not re-plumb:
- `Route` already has `{ name: 'record'; studentId: string }`; the student-hash regex accepts `/skills` or `/record` with suffix handling kept table-like.
- `RecordScreen.svelte` props `{ log: StudentLog; router: Router; student: Student; notices: Notices; now?: Clock }`.
- Its internal state: `let draft = $state<EpisodeDraft>(newDraft())`, `let step = $state<RecordStep>(0)`, `let timeEditing = $state(false)`, `let status = $state('')` plus the Done-recording flag, `function resetForm(): void`, and `const skillChoices = $derived(student.skills)`.
- `RecordOutcome` props `{ hit; skill; skillChoices: readonly string[]; onhit; onskill }`; `SkillDialog` props `{ open; choices: readonly string[]; selected: string; onchoose }` (the matching choice gets `aria-pressed="true"`); `RecordSteps` props `{ current: RecordStep; answers: readonly [string|null, string|null, string|null]; ongoto }`.

If the built STR-013 code differs from these names, follow the built code and record the difference in `decisions.md`.

### Route (`routes.ts`)
```ts
export type Route =
  | { name: 'home' }
  | { name: 'student'; studentId: string }
  | { name: 'skills'; studentId: string }
  | { name: 'record'; studentId: string }
  | { name: 'episode'; studentId: string; episodeId: string };
// parseHash('#/students/<enc id>/episodes/<enc episodeId>') → { name: 'episode', studentId, episodeId }
// hrefFor({ name: 'episode', studentId, episodeId })
//   → '#/students/' + encodeURIComponent(studentId) + '/episodes/' + encodeURIComponent(episodeId)
```
Regex, for example: `^#\/students\/([^/]+)(?:\/(skills|record)|\/episodes\/([^/]+))?$`. Decode both ids inside the existing `try`; an undecodable id returns `null`. `'#/students/a/episodes'`, `'#/students/a/episodes/'` and `'#/students/a/episodes/e/x'` return `null`.

### App (`App.svelte`)
- **Captured episode.** The edit screen must survive the episode being deleted by another window, so the "unknown episode" check runs only when the route is entered, not on every snapshot change. Keep `let openedEpisode = $state<Episode | null>(null)`. In the router subscription callback (which already runs on every route change, after the log subscription has set `snapshot`), set it to the route's episode looked up in the current `snapshot` when `next.name === 'episode'`, else `null`. Do not re-derive it from later snapshots.
- **View:** add `{ name: 'episode', student: routeStudent, episode: openedEpisode }` when `route.name === 'episode'`, the student exists and `openedEpisode` is non-null. Convert the nested ternary into a small `$derived.by` with a `switch` if adding a fifth case makes it unreadable.
- **Redirects:** the existing effect sends any non-home route with an unknown student home. Add: `route.name === 'episode' && routeStudent && openedEpisode === null` → `router.replace({ name: 'student', studentId: route.studentId })`.
- **Title:** `Edit episode for ${label} – Safe Hands Log`.
- **Focus key:** `episode:<studentId>:<episodeId>`, so moving between the student page and an edit screen focuses the new `h1`.
- **Render:** a separate branch from `record`, `{#key view.episode.id}<RecordScreen {log} {router} {notices} student={view.student} episode={view.episode} />{/key}`, so a different episode or a switch from record to edit always mounts a fresh screen and draft.

### Episode table (`StudentScreen.svelte`, the frame's `children` snippet)
```svelte
<section aria-labelledby={headingId} class="flex flex-col gap-3">
  <h2 id={headingId} class="text-xl font-semibold">Episodes</h2>
  {#if episodes.length > 0}
    <ResponsiveList items={episodes} key={(e) => e.id} caption="Episodes"
      primaryHeader="When" {primary}
      columns={[
        { header: 'What was happening', cell: setting },
        { header: 'What happened just before', cell: justBefore },
        { header: 'What the student did', cell: outcome },
      ]}
      actionsHeader="Actions" {actions} />
  {:else}
    <p>No episodes recorded yet.</p>
  {/if}
</section>
```
- `const episodes = $derived(sortEpisodesNewestFirst(student.episodes))`.
- `actions` renders `<Button href={hrefFor({ name: 'episode', studentId: student.id, episodeId: e.id })} icon="edit" aria-label="Edit episode from {formatLocalDateTime(e.localDateTime)}">Edit</Button>`. The accessible name contains the visible word "Edit".
- `StudentPageFrame.svelte` is not changed.

### Edit mode (`RecordScreen.svelte`)
New optional prop `episode?: Episode` (the saved episode being edited). Its presence is the mode; read it once at initialisation (App keys the component, so it never changes underneath a mounted screen).
- `draft` initialises to `episode ? draftFromEpisode(episode) : newDraft()`.
- `step` initialises to `episode ? 2 : 0`. No focus move on first render (App focuses the `h1`).
- Page header title: `episode ? 'Edit episode for <label>' : 'Record an episode for <label>'`. Back link unchanged.
- `skillChoices`: `episode && episode.skill !== '' && !student.skills.includes(episode.skill) ? [...student.skills, episode.skill] : student.skills`. Derived from the saved episode, not the draft, so it stays listed after the teacher picks another skill. `RecordOutcome` and `SkillDialog` need no change: the button already shows `draft.skill` and the dialog marks `selected`.
- Button labels: "Save changes" / "Cancel edit" in edit mode.
- **Save changes:** `const updated = draftToEpisode(draft); const result = log.updateEpisode(student.id, updated);`
  - `saved` / `kept-for-session` → `notices.show(episodeResultMessage('edit', result.outcome, student.label, updated)); router.replace({ name: 'student', studentId: student.id })`. No status line, no Done recording link, no `resetForm`.
  - `episode-not-found` → `status = EPISODE_NOT_FOUND_MESSAGE`. Draft untouched.
  - `student-not-found` → nothing.
- **Cancel edit:** `router.replace({ name: 'student', studentId: student.id })`. Writes nothing.
- **Delete episode:** a `Button variant="danger-secondary" icon="trash" type="button"` rendered only in edit mode, after the form and before `StorageStatus`, outside the phone step content so it is present on every step. It opens `DeleteEpisodeDialog` with the saved `episode`.
  - `ondeleted` → `notices.show(EPISODE_DELETED_MESSAGE); router.replace({ name: 'student', studentId: student.id })`.
  - `onmissing` → `status = EPISODE_NOT_FOUND_MESSAGE`.

### `DeleteEpisodeDialog.svelte` (new, mirrors `DeleteStudentDialog.svelte`)
```ts
{
  open: boolean;                 // $bindable
  log: StudentLog;
  student: Student;
  episode: Episode;              // the saved episode; its summary is the body
  ondeleted: () => void;         // after a successful delete; the dialog has closed
  onmissing: () => void;         // refused 'episode-not-found'; the dialog has closed
}
```
- Built on `Dialog` with `title="Delete this episode?"` and `closeLabel="Close"`.
- Body: `<p>{episodeSummary(episode)}</p>` and `<p role="status">{message}</p>`; `message` resets to `''` on each opening.
- Actions: `<Button data-initial-focus>Cancel</Button>` and `<Button variant="danger">Delete episode</Button>`.
- Confirm is synchronous end to end: `saved` → `open = false; ondeleted()`; `save-failed` → `message = DELETE_EPISODE_REFUSED`; `episode-not-found` → `open = false; onmissing()`; `student-not-found` → `open = false`.

### Exposed contract (for STR-015)
- `Route` variant `{ name: 'episode'; studentId: string; episodeId: string }`.
- `RecordScreen.svelte` props become `{ log; router; student; notices; now?: Clock; episode?: Episode }`. `draft` starts as `draftFromEpisode(episode)` in edit mode, so `hasUnsavedChanges(draft)` is false until the teacher changes something.
- **Leaving paths that end the draft all use `router.replace`, which never consults leave guards:** Save changes (on a commit), Cancel edit, and a successful delete. This matches the epic's "Saving, Clear episode, Cancel edit, and Discard episode end the draft". STR-015's guard therefore needs no special case for them; it only sees guarded navigation (links, the header's back link, the browser's Back).
- After `episode-not-found` the screen stays mounted with its draft; it remains a draft for the guard.

### Key design decisions
- **Unknown-episode redirect only on route entry.** A reactive redirect would close the edit screen the moment another window deleted the episode, silently discarding the teacher's edits and making the story's "That episode is no longer in this log." unreachable. Capturing the episode at entry keeps both.
- **`router.replace` for Save changes, Cancel edit and delete.** These end the draft, so they must not trip STR-015's guard, and Back from the Student page should not reopen a finished or deleted edit. The cost is a duplicate Student page history entry, which is harmless.
- **Stay on the edit screen after "no longer in this log".** The original resets its form and leaves edit mode; here the edit screen is its own route, so resetting would leave an orphaned edit screen. Keeping the draft lets the teacher see what they had; Cancel edit or the back link leaves.
- **Delete sits after the form**, not in the outcome step's button row, so the phone outcome step keeps its no-scroll layout and the destructive action is visually set apart from Save.
- **Heading "Episodes" and column headers** are mine; the original's history list had a "<code> log (n)" heading and no columns. Empty-state wording is the lead's ("No episodes recorded yet.").
- **Confirm button text "Delete episode"** matches the opener; the story names the title only.

---

## Success Criteria
- [ ] `parseHash('#/students/a%2Fb/episodes/e%2F1')` returns `{ name: 'episode', studentId: 'a/b', episodeId: 'e/1' }`; `hrefFor` of that route returns `'#/students/a%2Fb/episodes/e%2F1'`. `'#/students/a/episodes'`, `'#/students/a/episodes/'` and `'#/students/a/episodes/e/x'` return `null`. The existing `student`, `skills` and `record` cases still round-trip.
- [ ] App at `#/students/<known>/episodes/<known>` renders `h1` "Edit episode for Sam" and the title `Edit episode for Sam – Safe Hands Log`.
- [ ] App at `#/students/<unknown>/episodes/x` rewrites to `#/` and shows Students. App at `#/students/<known>/episodes/<unknown>` rewrites to `#/students/<known>` and shows the Student page.
- [ ] App on an edit route: deleting that episode through `log.deleteEpisode` (as another window's reload would) leaves the edit screen showing; pressing Save changes then shows "That episode is no longer in this log." in the status line and `log.students` is unchanged.
- [ ] Student page with episodes at `2026-03-01T09:00` (entered first), `2026-03-05T10:00`, and a back-dated `2026-03-03T08:00` (entered last): the rows' header cells read `formatLocalDateTime` of 03-05, 03-03, 03-01 in that order. A row shows the setting label, just-before label and `outcomeText` (e.g. "Hit + used skill: Use words").
- [ ] Student page with no episodes shows "No episodes recorded yet." and no table or list named "Episodes".
- [ ] Each row has a link named `Edit episode from <formatLocalDateTime(t)>` whose href is `#/students/<enc id>/episodes/<enc episodeId>`.
- [ ] RecordScreen with an `episode` (wide): the episode's setting and just-before radios are checked, Hit matches, the Used a skill button shows the skill (pressed), the time line shows `formatLocalDateTime` of the saved time with a "Change time" button, and no time field is shown.
- [ ] RecordScreen with an `episode` on a phone (`setViewportWide(false)`): the outcome group is shown and the setting group is not; the step indicator shows the saved setting and just-before labels and the outcome text, with step 1 activatable.
- [ ] Edit mode shows buttons "Save changes", "Cancel edit" and "Delete episode", and none of "Save episode", "Clear episode", "Done recording". New-episode mode shows no "Delete episode".
- [ ] Edit mode: Save changes is enabled on open; emptying the time field disables it.
- [ ] Edit mode: Cancel edit calls `router.replace` with the student route and `log.students` is unchanged.
- [ ] Edit mode, working store: changing Hit and pressing Save changes leaves exactly one episode with the same id and the new value at the same array position; `notices.current` is `Changes saved for Sam · ` + `episodeSummary(updated)`; `router.replace` was called with the student route.
- [ ] Edit mode, failing-write store: `notices.current` is `Changes kept for this session. Download the log before closing. · ` + the summary, and the change is in memory.
- [ ] App flow: editing an episode's time to a later date and saving shows the notice on the Student page, and that episode's row moves to its new sort position.
- [ ] Editing an episode with skill `'Ask for a break'` while the student's skills are `['Use words', 'Walk away']`: the Used a skill button reads "Ask for a break", pressed; the dialog lists "Use words", "Walk away", "Ask for a break" in that order with "Ask for a break" pressed. Choosing "Use words" then reopening still lists "Ask for a break". Saving without touching the skill stores `skill: 'Ask for a break'`.
- [ ] DeleteEpisodeDialog: titled "Delete this episode?", body is `episodeSummary(episode)`, Cancel is focused on open, the confirm is "Delete episode". Cancel closes it and the log is unchanged.
- [ ] DeleteEpisodeDialog emits: `saved` → closes and calls `ondeleted`; failing-write store → stays open with "This browser could not save the change. No episode was deleted." and the episode remains; missing episode → closes and calls `onmissing`.
- [ ] RecordScreen wires the dialog: confirming delete sets `notices.current` to "Episode deleted." and calls `router.replace` with the student route; a missing episode shows "That episode is no longer in this log." in the screen's status line.
- [ ] E2E (both widths): from the Student page, the Edit link opens the edit screen; changing Hit or the skill and pressing Save changes shows the notice `Changes saved for Sam · …` on the Student page with the changed row.
- [ ] E2E (both widths): Delete episode → confirm shows "Episode deleted." on the Student page and the row count drops by one. With `Storage.prototype.setItem` throwing (as in `delete-student.e2e.ts`), the dialog shows the refusal text and the row remains.
- [ ] E2E at 390: the edit screen opens with the Hit checkbox visible and no setting radios.
- [ ] E2E: `checkScreen` passes and saves screenshots `student-episodes`, `student-no-episodes`, `edit-episode` and `delete-episode-dialog`, each at 390 and 1280.
- [ ] `pnpm type-check`, `pnpm lint`, `pnpm test` and `pnpm test:e2e` pass.

---

## Tasks
- [ ] **Route and App wiring:** Add the `episode` route to `routes.ts` with tests extending the existing `parseHash` / `hrefFor` describes. In `App.svelte` add the captured `openedEpisode`, the view, both redirects, the title and focus key, and the keyed `RecordScreen` branch (passing `episode`; until the next task lands the prop can be accepted and ignored). Tests in `App.svelte.test.ts` for title, heading, both redirects, and the screen surviving an episode deleted while open. Fully tested before the next task.
- [ ] **Episode table:** Fill the `children` snippet in `StudentScreen.svelte` with the heading, `ResponsiveList` and empty state. Tests in `StudentScreen.svelte.test.ts` for order (including the back-dated case), cell contents, Edit link names and hrefs, and the empty state. Do not re-test `ResponsiveList`'s table/list switch.
- [ ] **Record screen edit mode:** Add the `episode` prop: initial draft and step, header, button labels, `skillChoices` with the recorded skill, Save changes (all outcomes) and Cancel edit. Tests in `RecordScreen.svelte.test.ts`, extending its existing describes where they fit, for every edit-mode criterion above, plus the App-level flow test that a re-timed episode moves in the table.
- [ ] **Delete:** Build `DeleteEpisodeDialog.svelte` with its own test (the emit half), then the Delete episode button and its `ondeleted` / `onmissing` wiring in `RecordScreen.svelte` with tests (the wiring half).
- [ ] **E2E and docs:** Write `e2e/edit-episode.e2e.ts` (seeded student with three episodes, including a back-dated one, plus a student with none) covering the edit, delete, refusal and phone-opening flows and the four `checkScreen` screenshots at both widths. Update `docs/ui.md`: the episode route under "Screens and navigation", the Record screen's edit mode (`episode` prop, `router.replace` on ending paths), and the Student page's main content now holding the episode table.

---

## Considerations
- **Tests run wide by default** (`src/test-setup.ts` sets `setViewportWide(true)`); phone tests call `setViewportWide(false)` before `render`.
- **Locale in tests:** the screens call `formatLocalDateTime` and `episodeSummary` without a locale. Compute expected strings in tests with the same functions and no locale, rather than hard-coding a formatted date.
- **The `openedEpisode` lookup runs in the router callback.** It must read the latest `snapshot`; the log subscription is registered first and sets it synchronously, so a deep link to an edit route works on first render. Write the App test for a deep link (route set before mount) as well as in-app navigation.
- **Duplicate history entry after replace** (Student page → edit → replace back to Student page) is expected. Do not "fix" it with `history.back()`; that bypasses the router.
- **Notice lifetime:** `App` drops a notice at the second route change after it was shown. `notices.show` immediately before `router.replace` makes it survive exactly the one change, as `StudentScreen`'s delete-student path already relies on.
- **Focus after delete:** the edit screen unmounts on `router.replace`, so the dialog's opener is gone; App's focus-key effect moves focus to the Student page `h1`. After `onmissing` the opener (Delete episode) is still mounted and `Dialog` returns focus to it.
- **44px targets:** the Edit link and Delete episode use `Button`, which already meets `min-h-target`.
- **Table width at 1280:** four text columns plus Edit inside `max-w-5xl`; long skill wording must wrap, not overflow. `checkScreen` checks horizontal scroll.
- **Unchanged edits can be saved.** Save changes is enabled on open, as in the original; saving unchanged values is a harmless `updateEpisode`.
- **Don't test framework behaviour:** not `Dialog`'s Escape or focus trap, not `ResponsiveList`'s breakpoint, not Svelte reactivity.
- **Name tests by behaviour.** No spec, story or epic numbers in code, comments or test names.
- **Record assumptions** in the run's `decisions.md`, including any deviation from STR-013's stated names.
