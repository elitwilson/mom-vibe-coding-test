---
number: 036
story: STR-035
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: []
scope_files:
  - src/lib/navigation/router.ts
  - src/lib/navigation/router.test.ts
  - e2e/unsaved-episode-guard.e2e.ts
  - e2e/record-episode.e2e.ts
  - .artifacts/etwilson/lead-decisions.md
---

# Feature: Back keeps working after "Keep recording"

## Summary
The browser's Back button must always work, as the design brief requires. Today, when a teacher presses Back on the Record screen with an unsaved episode and chooses "Keep recording", the router rewrites the history entry they tried to go to (`replaceState` in `onHashChange`'s guard path). That leaves two entries for the Record screen, so the next Back press appears to do nothing. This spec changes the hash router so a refused navigation leaves browser history intact. Every entry gets a history index in its `history.state`. When a guard refuses, the router returns to the entry the user came from with `history.go(-delta)` and does not rewrite any entry. The guard dialog, its wording, and what counts as unsaved stay the same.

---

## Requirements
- After "Keep recording" (or Escape) on a browser Back press, one more Back press followed by "Discard episode" leaves the Record screen for the screen the teacher came from.
- Refusing two or more times in a row, then choosing "Discard episode", still takes one Back press.
- After leaving the Record screen this way, Back and Forward step through the expected entries one at a time. No entry is dead (a press that does nothing) and none is skipped.
- While the guard dialog is open, the address bar shows the Record screen's hash, as it does today.
- A refused navigation does not show the guard a second time because of the router's own return to the original entry.
- A navigation that is allowed after asking lands on the target entry, and the guard is not asked again for that move.
- Refusing a link click or a typed hash (a new entry, not a Back/Forward traversal) keeps the teacher on the Record screen with the address showing its hash. A later attempt to leave behaves as above.
- With no leave guard registered, Back, Forward, links, typed hashes, `navigate` and `replace` behave as today on every screen. That includes rewriting an unknown hash to `#/` without adding an entry.
- Reloading the page keeps the indexes working. An entry stamped before the reload keeps its index.

---

## Scope

### In Scope
- Index tracking and refusal by traversal in `src/lib/navigation/router.ts`, keeping the `Router` interface unchanged.
- Unit tests in `src/lib/navigation/router.test.ts` for the index and traversal behavior.
- E2e coverage in `e2e/unsaved-episode-guard.e2e.ts` for the Keep-recording-then-Back sequence, repeated refusals, and Back/Forward afterwards.
- A lead-decisions entry saying that this replaces the earlier accepted Back quirk.

### Out of Scope
- The guard dialog's wording, focus, or when an episode counts as unsaved (`RecordScreen.svelte` is not touched).
- In-memory or path routing. Hash routing stays (the vision rules out path routing).
- The `beforeunload` reload protection.
- The `Router` public interface (`navigate`, `replace`, `subscribe`, `registerLeaveGuard`, `destroy`, `current`). Its signatures and documented behavior do not change.

---

## Technical Approach

- **Entry points / interfaces:** `createRouter(win: RouterWindow)` in `src/lib/navigation/router.ts`, which is the only place that touches `history` and `location.hash`. Its consumers (`main.ts`, `App.svelte`, `StudentScreen.svelte`, `StudentsScreen.svelte`, `RecordScreen.svelte`) need no change.

- **Data model:** each history entry the router touches carries `history.state = { idx: number }`. The router keeps `currentIdx: number` alongside `current: Route`. A small private reader, such as `readIdx(state: unknown): number | null`, accepts only an object with a finite numeric `idx` and returns `null` for anything else (including `null` and state from other code).

- **Index rules:**
  1. **Startup:** if `history.state` already has an `idx` (a reload), adopt it. Otherwise `currentIdx = 0`. Always `replaceState({ idx: currentIdx }, '', hrefFor(current))`. This also keeps the existing canonical-hash rewrite, and it adds no entry.
  2. **`navigate` (allowed):** push with `history.pushState({ idx: currentIdx + 1 }, '', hrefFor(to))` instead of `location.hash = …`. Then set `currentIdx += 1`, set `current`, and call `notify()`. `pushState` fires no `hashchange`, so the router does not handle its own push twice. `navigate`'s guard-before-push behavior is unchanged: a refused `navigate` never touches history.
  3. **`replace`:** `replaceState({ idx: currentIdx }, '', hrefFor(to))`, so it keeps the index.
  4. **Arrival in `onHashChange`:** read `arrivalIdx = readIdx(history.state)`. If it is `null`, this is a new entry from a link click, a typed hash or an address-bar edit. Stamp it right away with `replaceState({ idx: currentIdx + 1 }, '', location.hash)` and use `currentIdx + 1`. Stamping before the guard runs means every entry the user reaches has an index, including refused ones left in the forward stack. Then `delta = arrivalIdx - currentIdx`.

- **Guarded arrival flow (replaces the `rewrite(current)` path):**
  1. If guards exist and `delta !== 0`: set `deciding = true`. Record an expected return (`expectReturn = currentIdx`), then call `history.go(-delta)` at once so the address shows the current route while the dialog is open. This keeps the existing e2e assertion that the hash is RECORD while the guard is visible.
  2. Await the guards (the existing `allowed(to)`).
  3. **Refused:** nothing more. History is back on the original entry, with the target still in place as a back or forward entry. Clear `deciding` once the return trip has landed (or straight away if it already has).
  4. **Allowed:** record an expected arrival (`expectArrival = { idx: arrivalIdx, route: to }`) and call `history.go(delta)`. When that `hashchange` lands, set `currentIdx = arrivalIdx`, set `current = to`, and call `notify()` without consulting guards. Then clear `deciding`.
  - **Return-trip suppression:** a `hashchange` whose state `idx` matches the expected return or arrival is consumed as the router's own move. It never runs guards. Matching on the index, not only on `sameRoute`, matters because the target route can equal the current one (`#/students/sam` reached twice).
  - **Overlap:** while `deciding`, a `hashchange` that is not an expected trip (the user presses Back again while the dialog is open) is undone with `go(-(itsIdx - currentIdx))` and treated as an expected return. It does not rewrite any entry. `navigate` while deciding still resolves `false`.
  - **Unknown target hash** (`parseHash` returns null): the target route is HOME, as today. On an allowed arrival with no guards, rewrite that entry to `#/`, keeping its index (`replaceState({ idx }, '', '#/')`).
  - **No guards:** keep today's path. Stamp or adopt the index, set `currentIdx = arrivalIdx`, rewrite unknown hashes, set `current`, and call `notify()`.
  - **Same route, different entry** (`sameRoute(target, current)` with `delta !== 0`): update `currentIdx = arrivalIdx`, then return without notifying or guarding. Today's early return dropped the index.

- **Exposed contract:** none new. The `Router` interface and the `RouterWindow` type (`Pick<Window, 'location' | 'history' | 'addEventListener' | 'removeEventListener'>`) are unchanged. `history.go`, `pushState`, `replaceState` and `state` already belong to `history`. The doc comment on `navigate` ("on allow pushes a history entry") stays accurate.

- **Key design decisions:**
  - **Index plus `go(-delta)`, as the story chose.** A refusal from a Back/Forward traversal can only be undone by traversing back. Rewriting an entry always leaves a duplicate or a dead entry, which is the bug being fixed.
  - **Go back to the current entry first, then forward if allowed**, instead of leaving the address on the target while the dialog is open. The existing e2e (`the browser Back button asks first…`) asserts the hash stays on RECORD while the dialog is visible, and the story requires existing tests to pass. The cost is a second traversal on the allowed path, which is invisible to the teacher.
  - **`pushState` in `navigate`** instead of `location.hash =`, so the new entry carries its index from creation and fires no `hashchange` the router would have to recognize.
  - **Entries the app did not push** (first load, typed or edited hash, link click) are stamped when the router first sees them. The first load is index 0, and a new arrival is `currentIdx + 1`. This follows the story's "treat them as index 0 or the base".

---

## Success Criteria
- [ ] E2e (phone, `unsaved-episode-guard.e2e.ts`): open `#/students/sam`, then `#/students/sam/record`. Make a choice, `page.goBack()`, choose "Keep recording". `page.goBack()` once more, choose "Discard episode". The URL ends with `#/students/sam` after that single Back press, and the stored episode count is unchanged (1).
- [ ] E2e: refuse twice in a row (Back, then "Keep recording" or Escape, twice). A third Back plus "Discard episode" leaves for `#/students/sam` on that one press.
- [ ] E2e: after leaving by Back and "Discard episode", `page.goForward()` lands on `#/students/sam/record` with a fresh form and no dialog. `page.goBack()` then lands on `#/students/sam` again. Each press changes the URL exactly once, with no press that leaves the URL unchanged.
- [ ] E2e: while the dialog is open after a Back press, `location.hash` is `#/students/sam/record` (the existing assertion still holds).
- [ ] Unit (`router.test.ts`): after a guard refuses a traversal to an earlier entry, the router's route and hash are unchanged, the guard was called exactly once (the return trip does not re-ask), and `history.state.idx` equals its value before the attempt.
- [ ] Unit: after a guard allows a traversal, the router's route is the target, the guard was called exactly once, and listeners were notified exactly once.
- [ ] Unit: `navigate` and `replace` leave `history.state.idx` at `previous + 1` and `previous` respectively. A refused `navigate` changes neither `history.length` nor `history.state`.
- [ ] Unit: a router created over a `history.state` that already carries `{ idx: n }` adopts `n` (reload).
- [ ] Unit: with no guard registered, Back after a `navigate` returns to the previous route and notifies once. The existing starting-route, subscribe, navigate/replace and leave-guard tests still pass unchanged, or with only mechanical changes where they assumed `location.hash =` pushes.
- [ ] All existing e2e in `unsaved-episode-guard.e2e.ts` and `record-episode.e2e.ts` ("Back after moving between steps asks before leaving the screen") pass. `pnpm type-check`, `pnpm lint`, `pnpm test` and `pnpm test:e2e` pass.
- [ ] `.artifacts/etwilson/lead-decisions.md` has a new entry stating that the router Back quirk accepted in the unsaved-episode-guard work is now fixed (index in history state, refusal by `history.go`), replacing that earlier decision.

---

## Tasks

- [ ] **Index tracking without guards:** in `router.ts`, add `currentIdx` and the state reader. Stamp at startup (adopting on reload), switch `navigate` to `pushState`, make `replace` keep the index, and stamp or adopt the index on unguarded `hashchange` arrivals. Unit-test the startup, navigate, replace and reload rules, plus unguarded Back. All existing router tests must pass before moving on.
- [ ] **Refusal and approval by traversal:** replace the `rewrite(current)` guard path with the go-back-first flow: expected-return and expected-arrival suppression, overlap handling while deciding, and the allowed forward trip. Remove every `replaceState` call from the guard path. Unit-test refusal (single guard call, index unchanged), approval (single guard call, single notify), and repeated refusal. If jsdom's `history.go` does not fire `hashchange` reliably, drive these tests with a small fake `RouterWindow` (the type is already injectable) that keeps a stack of entries and dispatches `hashchange` asynchronously on `go`.
- [ ] **E2e for the real browser:** extend the phone `describe` in `e2e/unsaved-episode-guard.e2e.ts` with the Keep-recording-then-Back test, the repeated-refusal test and the Back/Forward-afterwards test. Extend the existing describe rather than adding a parallel one, and name each test after the behavior it proves. Run the whole e2e suite.
- [ ] **Record the decision:** append a dated entry to `.artifacts/etwilson/lead-decisions.md` saying that the accepted Back quirk is replaced by this fix, and why (the brief says Back always works; this theme is conformance with the brief).

---

## Considerations
- **`history.go` is asynchronous.** Its `hashchange` arrives on a later task. Keep `deciding` true until the expected trip lands, so a click or Back press in between cannot start a second decision. Clear the expected-trip markers when they are consumed so a stale marker never swallows a real user move.
- **Chromium and `hashchange` on traversal:** traversing between entries whose hashes differ fires `hashchange` (and `popstate`). Traversing between two entries with the same hash fires only `popstate`. The router listens to `hashchange` only. Because of the "same route, different entry" rule, the guarded flow only traverses when the routes (and so the hashes) differ. If the implementer finds a case where an expected trip has the same hash at both ends, also listening to `popstate` for that trip is acceptable. Record the choice in `decisions.md`.
- **Refused link clicks and typed hashes leave a forward entry.** After a refusal, Forward goes to the refused target and asks again. This is correct browser behavior, not a dead entry. The old code instead rewrote that entry into a duplicate of the current screen.
- **`RecordScreen` keeps its guard registered after "Discard episode"** until the screen unmounts. That is why the allowed forward trip must not consult guards again. If it did, the dialog would reappear.
- **`RecordScreen.leave()` uses `router.replace`**, which must keep the entry's index or the next Back press would compute a wrong delta.
- The existing unit test "a refusing guard reverts a manual hash change so the address shows the current route" stays valid in intent (the address returns to the current route). Only how it is reverted changes.
- Do not cite spec or story numbers in test names or comments. Name tests after behavior. In comments, explain why the router traverses instead of rewriting.

## Assumptions
- The start-up entry and the first sight of any unstamped entry are the only places a "base" index is assigned. This follows the story's "treat them as index 0 or the base".
- Going back to the current entry before the guard answers (instead of after) is my choice. It keeps today's address-bar behavior and the existing e2e assertion intact.
