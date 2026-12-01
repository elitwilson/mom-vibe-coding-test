---
number: 016
story: STR-015
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-012, STR-013, STR-014]
scope_files:
  - src/lib/screens/RecordScreen.svelte
  - src/lib/screens/RecordScreen.svelte.test.ts
  - src/lib/screens/UnsavedEpisodeDialog.svelte
  - src/lib/screens/UnsavedEpisodeDialog.svelte.test.ts
  - src/lib/navigation/router.ts        # only if a router change proves necessary (not expected)
  - src/lib/navigation/router.test.ts   # only alongside a router change
  - e2e/unsaved-episode-guard.e2e.ts
  - e2e/support/app.ts
  - docs/ui.md
---

# Feature: Unsaved-episode guard

## Summary
While the Record screen holds an episode the teacher has started but not saved (new mode) or has changed but not saved (edit mode), any in-app navigation away from it (the header back link, a typed hash, the browser's Back button) opens a dialog titled "Leave without saving?" offering "Keep recording" (the default, and what Escape does) or "Discard episode" (completes the navigation, writes nothing). Reloading or closing the tab in that state triggers the browser's own leave prompt. Once the draft ends (Save episode, Save changes, Clear episode, Cancel edit, a successful delete), navigation proceeds with no dialog and no browser prompt. This replaces the original's blocking "Save or clear the current incident before switching students" alert.

---

## Requirements
- With a new-mode draft for which `hasUnsavedChanges(draft)` is true, activating the header back link, changing the hash (address bar), or pressing the browser's Back button opens the guard dialog instead of leaving.
- With an edit-mode draft that differs from its saved episode (`hasUnsavedChanges(draft)` true), the same happens.
- With `hasUnsavedChanges(draft)` false (a fresh Record screen, a just-saved or just-cleared form, an unchanged edit), navigation proceeds with no dialog.
- The dialog is titled "Leave without saving?", its body reads "This episode hasn't been saved. If you leave now, it will be lost.", and it offers "Keep recording" (initial focus) and "Discard episode".
- Keep recording closes the dialog; the teacher stays on the Record screen with the setting, just-before answer, Hit, skill, time, open/closed time field and current phone step all unchanged, and the address still shows the Record screen's route.
- Escape closes the dialog exactly as Keep recording does. Closing the dialog by any means other than Discard episode means Keep recording.
- Discard episode closes the dialog and completes the navigation the teacher started; nothing is written to the log.
- Save episode, Clear episode, Save changes (on a commit), Cancel edit and a successful delete leave no guard behind: any navigation after them proceeds without the dialog.
- While `hasUnsavedChanges(draft)` is true, a `beforeunload` handler on `window` calls `preventDefault()`, so reload / tab close shows the browser's own prompt. While false, no such handler is attached.
- Unmounting the Record screen for any reason removes its leave guard and its `beforeunload` handler, and never leaves the router waiting on an unanswered guard.
- axe reports no violations on the guard dialog at 390px and 1280px.

---

## Scope

### In Scope
- A leave guard and `beforeunload` handler in `RecordScreen.svelte`, active only while `hasUnsavedChanges(draft)`.
- A new `UnsavedEpisodeDialog.svelte` built on the shared `Dialog`.
- Component tests; e2e for back link, typed hash, browser Back, Keep/Discard/Escape, the dialog's `checkScreen`, and `beforeunload` on reload.
- `docs/ui.md`: a line under the Record screen describing the guard and that ending paths use `router.replace`.

### Out of Scope
- Guarding any other screen (Skills, etc.).
- Autosaving a draft, or restoring one after a reload.
- Custom `beforeunload` text (browsers ignore it).
- Changing how STR-014's ending paths navigate (they already use `router.replace`).
- Any change to `src/lib/domain/`. The definition of "unsaved" is `hasUnsavedChanges` from STR-012, unchanged.

---

## Technical Approach

### Consumed contracts (all real or declared; follow built code where names differ)
- **Domain (built, `src/lib/domain/episode-draft.ts`):** `hasUnsavedChanges(draft: EpisodeDraft): boolean`. New drafts (`original === null`) are unsaved once any field is set; edit drafts are unsaved when any field differs from `original`.
- **Router (built, `src/lib/navigation/router.ts`):** `type LeaveGuard = (to: Route) => boolean | Promise<boolean>`; `registerLeaveGuard(guard): () => void`. `navigate` and `hashchange` both consult guards; `replace` never does. While a guard is pending the router sets `deciding`, rewrites the address to the current route, and refuses overlapping navigation. A guard that resolves `true` lets the navigation complete. **No router change is expected.**
- **STR-013 (spec 014, being built):** `RecordScreen.svelte` props `{ log: StudentLog; router: Router; student: Student; notices: Notices; now?: Clock }`; internal `let draft = $state<EpisodeDraft>(...)`; `resetForm()` is the single path Save episode and Clear episode use to reset the draft to `newDraft()` (so `hasUnsavedChanges` becomes false).
- **STR-014 (spec 015):** adds `episode?: Episode`; edit draft starts as `draftFromEpisode(episode)`. Save changes (on commit), Cancel edit and successful delete all leave with `router.replace({ name: 'student', studentId })`, which bypasses guards. After `episode-not-found` the screen stays mounted with its draft, still guarded.
- **Shared `Dialog` (built, `src/lib/components/Dialog.svelte`):** props `{ open (bindable); title; children; actions?; closeLabel?; onclose? }`. Escape and the native cancel close the dialog and call `onclose`. Initial focus goes to `[data-initial-focus]`. Focus returns to the opener on close if it is still connected.

### New component: `src/lib/screens/UnsavedEpisodeDialog.svelte`
```ts
// props
{
  open: boolean;                         // $bindable
  onanswer: (leave: boolean) => void;    // called exactly once per opening
}
```
- Renders `Dialog` with `title="Leave without saving?"`, body `<p>This episode hasn't been saved. If you leave now, it will be lost.</p>`, actions:
  - `<Button data-initial-focus type="button">Keep recording</Button>` (default/secondary variant)
  - `<Button variant="danger" type="button">Discard episode</Button>`
- Discard episode: records the choice as leave, then closes. Keep recording: closes. `Dialog`'s `onclose` handler calls `onanswer(choseDiscard)` and resets the flag, so Escape, native cancel and Keep recording all produce `onanswer(false)`, and Discard produces `onanswer(true)` once.
- Mirrors `DeleteEpisodeDialog`'s action layout (STR-014) so the two confirmation dialogs look alike.

### Guard wiring in `RecordScreen.svelte`
```ts
let leaveDialogOpen = $state(false);
let answerLeave: ((leave: boolean) => void) | null = null;   // not reactive
const unsaved = $derived(hasUnsavedChanges(draft));

function settleLeave(leave: boolean) {
  const resolve = answerLeave;
  answerLeave = null;
  resolve?.(leave);
}

$effect(() => {
  if (!unsaved) return;
  const unregister = router.registerLeaveGuard(
    () => new Promise<boolean>((resolve) => {
      answerLeave = resolve;
      leaveDialogOpen = true;
    }),
  );
  const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
  window.addEventListener('beforeunload', onBeforeUnload);
  return () => {
    unregister();
    window.removeEventListener('beforeunload', onBeforeUnload);
    settleLeave(false);   // never leave the router waiting (see Considerations)
  };
});
```
- Render `<UnsavedEpisodeDialog bind:open={leaveDialogOpen} onanswer={settleLeave} />` alongside the screen's other dialogs.
- Discard needs no extra code: resolving `true` lets the router change route; App unmounts the screen; the effect cleanup unregisters. The draft is never written.
- The existing ending paths need no change: `resetForm()` makes `unsaved` false (the effect tears down), and STR-014's `router.replace` bypasses guards.
- Exact shape may differ (e.g. `onDestroy` for the settle) as long as the behaviours below hold. Follow built names in `RecordScreen.svelte` where they differ from STR-013/014's contracts.

### Exposed contract
- `UnsavedEpisodeDialog.svelte` props `{ open: boolean /* bindable */; onanswer: (leave: boolean) => void }`.
- `RecordScreen.svelte` props are unchanged.

### Key design decisions
- **Register only while unsaved,** rather than a permanent guard that returns `true` when clean: matches the story's wording and means a clean Record screen adds zero overhead to every navigation and never attaches `beforeunload`.
- **One `onanswer(boolean)` fed from `Dialog`'s `onclose`,** so every close path that isn't Discard is Keep recording by construction. Escape can never discard.
- **Discard is the danger variant; Keep recording takes focus,** matching the delete dialogs: the destructive choice is never the default.
- **No router change.** The router's async guard and address rewrite already cover the three trigger paths.

---

## Success Criteria
- [ ] UnsavedEpisodeDialog: when open, shows the title "Leave without saving?", the body "This episode hasn't been saved. If you leave now, it will be lost.", and buttons "Keep recording" and "Discard episode"; "Keep recording" has focus.
- [ ] UnsavedEpisodeDialog: clicking "Keep recording" closes it and calls `onanswer(false)` once; clicking "Discard episode" closes it and calls `onanswer(true)` once; pressing Escape closes it and calls `onanswer(false)` once.
- [ ] RecordScreen (new mode, real `createRouter(window)`): after choosing a setting, `router.navigate({ name: 'student', studentId })` opens the guard dialog and does not resolve until answered; clicking "Keep recording" makes it resolve `false`, `router.current` is still the record route, and the chosen setting is still checked.
- [ ] RecordScreen (new mode): after choosing a setting, `router.navigate(...)` then "Discard episode" resolves `true` and `log.students` for that student has no new episode.
- [ ] RecordScreen: with a fresh (untouched) draft, `router.navigate(...)` resolves `true` with no dialog shown.
- [ ] RecordScreen: after Save episode of a complete draft, and separately after Clear episode, `router.navigate(...)` resolves `true` with no dialog.
- [ ] RecordScreen (edit mode): an unchanged edit navigates with no dialog; after changing Hit, `router.navigate(...)` opens the dialog.
- [ ] RecordScreen: dispatching a cancelable `beforeunload` Event on `window` is `defaultPrevented` after choosing a setting, and not `defaultPrevented` on a fresh draft and after Clear episode.
- [ ] RecordScreen: unmounting the component while the guard dialog is pending makes the pending `router.navigate(...)` resolve `false`, and a later `router.navigate(...)` resolves `true` with no dialog (no stuck guard, no leftover registration).
- [ ] E2E (390): on `#/students/sam/record`, choose a setting and a just-before answer (phone on the outcome step) and check Hit; clicking the header back link opens the dialog; "Keep recording" leaves the hash at the record route, the outcome step showing with Hit still checked; the back link again then "Discard episode" lands on `#/students/sam` with no stored episode added.
- [ ] E2E: with an unsaved draft, `page.goBack()` from the record screen (entered from the Student page) opens the dialog while the address shows the record route; Escape keeps the teacher on the Record screen with the draft intact; Back again then "Discard episode" leaves the Record screen.
- [ ] E2E: with an unsaved draft, setting `location.hash = '#/'` opens the dialog; with a clean draft (fresh screen, and after Save episode) the back link goes straight to `#/students/sam` with no dialog.
- [ ] E2E (edit mode, seeded episode): changing a value then clicking the back link opens the dialog; Cancel edit after a change leaves with no dialog.
- [ ] E2E: `checkScreen(page, 'record-leave-dialog', width)` passes with the guard dialog open at 390 and 1280.
- [ ] E2E: after a tap that makes the draft unsaved, reloading emits a Playwright `dialog` of type `beforeunload`; on a fresh Record screen (after a tap that does not dirty the draft, e.g. focusing the page) a reload completes with no `dialog` event.

---

## Tasks
- [ ] **UnsavedEpisodeDialog:** create `src/lib/screens/UnsavedEpisodeDialog.svelte` and `UnsavedEpisodeDialog.svelte.test.ts` covering the wording, initial focus, and the three `onanswer` paths. Fully tested before the next task.
- [ ] **Guard and `beforeunload` in RecordScreen:** add the `unsaved` derived, the registering `$effect` with `beforeunload`, `settleLeave`, and the dialog to `RecordScreen.svelte`. Extend `RecordScreen.svelte.test.ts` (add a `leave guard` describe, or extend an existing one if the file already has one) with the new-mode, edit-mode, ending-path, `beforeunload` and unmount criteria. Use the real `createRouter(window)` (as the existing screen tests do), not a spied `navigate`, so guard consultation is real.
- [ ] **E2E:** write `e2e/unsaved-episode-guard.e2e.ts` (seed Sam with skills and one saved episode) covering back link, typed hash, browser Back, Keep/Escape/Discard, phone step preserved, edit mode, ending paths, `checkScreen` of the dialog at both widths, and `beforeunload` on reload. Touch `e2e/support/app.ts` only if a helper is genuinely shared.
- [ ] **Docs:** in `docs/ui.md`, under the Record screen, add the guard (registered only while `hasUnsavedChanges`, the dialog component, `beforeunload`) and state that any future path that ends a draft and leaves must use `router.replace` or reset the draft first.

---

## Considerations
- **Never leave the router waiting.** If the screen unmounts while the guard's promise is pending (e.g. the student is deleted in another window and App calls `router.replace({ name: 'home' })`), an unresolved promise would leave the router's `deciding` flag set forever, refusing all later navigation. The cleanup's `settleLeave(false)` prevents that; the unmount criterion pins it.
- **Discard must not resolve before the dialog closes.** Resolve from `Dialog`'s `onclose`, so the native dialog is closed and focus handling done before App swaps screens. The opener (the back link) unmounts with the screen; App's focus-heading effect then focuses the next screen's `h1`.
- **Browser Back history wart (accepted, no router change).** While the guard decides a Back, the router replaces the previous history entry with the record route. After Keep recording, that earlier entry (e.g. the Student page) now holds the record route, so a later Back skips one entry. Navigation stays correct and nothing is lost; fixing it would need `history.go(1)` logic in the router, outside this story's need. Record in `decisions.md`; do not change the router for it.
- **"Header link" in the story** means in-app links. The app header has no links (it is a plain product name), and the Record screen's only link while a draft is unsaved is the page header's back link ("Done recording" shows only on a clean form). The e2e therefore covers the back link, a typed hash, and browser Back.
- **Guard over another dialog.** If Back is pressed while the skill dialog or delete dialog is open, the guard dialog opens on top (native modal stacking). Keep recording returns to the still-open underlying dialog. Acceptable; do not add special handling.
- **`beforeunload` in Playwright.** Chromium only shows the prompt after a user gesture; the tap that dirties the draft is that gesture. Pattern: `const d = page.waitForEvent('dialog'); void page.reload().catch(() => {}); expect((await d).type()).toBe('beforeunload'); await (await d).dismiss();`. For the negative case, tap something that leaves the draft clean, then `page.reload()` must complete with no `dialog` event. Do not attempt custom prompt text. `preventDefault()` alone is enough in current Chromium; add a legacy `returnValue` only if the e2e shows it is needed.
- **Do not test the router or `Dialog`.** The router's guard behaviour has its own tests; `Dialog`'s Escape handling is covered in `Dialog.svelte.test.ts`. Test that *this* screen registers/unregisters and that *this* dialog maps closes to answers.
- **Keyed remounts.** App keys the Record screen per route; each mount starts with a fresh effect, so no guard can leak between a new-episode screen and an edit screen.
