---
number: 005
story: STR-005
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-004]
scope_files:
  - src/lib/domain/student-log.ts
  - src/lib/domain/student-log.test.ts
  - src/lib/domain/other-windows.ts
  - src/lib/domain/other-windows.test.ts
  - src/lib/components/StorageStatus.svelte
  - src/lib/components/StorageStatus.svelte.test.ts
---

# Feature: Telling the teacher whether entries are saved

## Summary
Makes the log's state observable and keeps two open windows of the app from silently overwriting each other. `StudentLog` (from STR-004) gains a plain-TypeScript `subscribe` that tells a listener the current state straight away and again after every change: the student list, the storage mode (`saving` / `session-only`), and an "updated from another window" flag. A small domain helper listens for the browser's `storage` event for the app's key and makes the log reload from storage when another window saves. A reusable `StorageStatus.svelte` component subscribes to the log and shows the original's two status messages in a polite live region. Nothing is placed on a screen yet; later themes put the component wherever a teacher enters data and decide how to show the "updated from another window" state.

---

## Requirements
- A subscriber is called once immediately with the current state, and again after every change to the student list, the mode, or the "updated from another window" flag.
- A subscriber is not called for an operation that changes nothing (for example a refused add of a clashing label).
- After unsubscribing, a listener is never called again.
- The mode is `saving` after a normal start; it becomes `session-only` when a save fails or the stored data cannot be read on start; after a write failure it returns to `saving` when a later save succeeds (STR-004's rules). Subscribers see each of these transitions.
- When another window saves (the `storage` event names the app's key with a non-null new value) and this log is in `saving` mode, this log's students become exactly what storage now holds and "updated from another window" becomes true.
- `storage` events for any other key are ignored.
- A `storage` event whose key is `null` (another page called `localStorage.clear()`) or whose new value is `null` (the key was removed) is ignored; the app never clears or removes its key, so neither is a save by another window of this app, and reloading would empty this window.
- In `session-only` mode (for either cause), a `storage` event changes nothing.
- When storage holds data this window cannot read at the time of the event (invalid JSON, wrong shape, newer schema version, or reading throws), the in-memory students are kept and the log enters `session-only` mode locked as for an unreadable load: no later save writes.
- "Updated from another window" stays true until the UI clears it through the log; clearing it notifies subscribers.
- The status component shows "Entries are stored in this browser. Reopen the same file to see them." while the mode is `saving`, and "This browser could not save entries on this device. Download each log before closing." while it is `session-only`, updates when the mode changes, and is exposed as a polite live region (`role="status"`).

---

## Scope

### In Scope
- `subscribe`, `clearUpdatedFromAnotherWindow`, `updatedFromAnotherWindow`, and `reloadFromOtherWindow` on `StudentLog` (`src/lib/domain/student-log.ts`)
- `connectToOtherWindows` — attaches/detaches the `storage` event listener (`src/lib/domain/other-windows.ts`)
- Wiring `connectToOtherWindows` into `openStudentLog` when a window event target is available
- `StorageStatus.svelte` in `src/lib/components/` and its component test

### Out of Scope
- Placing `StorageStatus` on any screen; `App.svelte` is unchanged
- Any visible "updated from another window" message
- Per-action feedback ("Saved for X", "Added for this session")
- Wording about where a downloaded file went
- Blocking or locking a second window
- Visual styling beyond plain text (the visual identity theme may restyle it)

---

## Technical Approach

- **Depends on STR-004's contract**, as declared in `.artifacts/etwilson/specs/004-student-log-model-and-saving-on-the-device.md` (including the amendment that a write failure is not sticky and a read failure is). Consumed exactly as declared there:
  - `StudentLog` class with `constructor(storage: LogStorage)`, `get mode(): StorageMode`, `get students(): readonly Student[]`, `addStudent`, `replaceStudent`, and a private mode setter plus a private read-locked flag.
  - `type StorageMode = 'saving' | 'session-only'`
  - `LogStorage.load(): LoadResult` with `LoadResult = { ok: true; record: StoredRecord } | { ok: false; reason: 'unavailable' | 'unreadable' | 'invalid' | 'newer-version' }`
  - `STORAGE_KEY = 'safe-hands-log'`, `KeyValueStore`, `createLogStorage`, `getBrowserStorage`
  - `openStudentLog(options?: { store?: KeyValueStore | null; storageManager?: { persist?: () => Promise<boolean> } }): StudentLog`
  - `MemoryStore` test fake in `src/lib/domain/testing/memory-store.ts` (`failReads`, `failWrites`, `raw(key)`, seeding raw text)

- **Exposed contract — additions to `src/lib/domain/student-log.ts`:**
  ```ts
  export interface LogSnapshot {
    readonly students: readonly Student[];
    readonly mode: StorageMode;
    readonly updatedFromAnotherWindow: boolean;
  }
  export type LogListener = (snapshot: LogSnapshot) => void;
  export type Unsubscribe = () => void;

  export class StudentLog {
    // ...existing STR-004 members...
    get updatedFromAnotherWindow(): boolean;
    /** Calls listener immediately with the current snapshot, then after every state change. */
    subscribe(listener: LogListener): Unsubscribe;
    /** Sets updatedFromAnotherWindow to false; notifies only if it was true. */
    clearUpdatedFromAnotherWindow(): void;
    /**
     * Another window saved. In session-only mode: does nothing.
     * Otherwise calls storage.load(): ok → replace students with the loaded record's
     * students and set updatedFromAnotherWindow = true; not ok → keep students,
     * set the read-locked flag and mode 'session-only'. Notifies on any change.
     */
    reloadFromOtherWindow(): void;
  }

  /** Subscribable surface the UI needs; StudentLog satisfies it. */
  export type LogStatusSource = Pick<StudentLog, 'subscribe'>;
  ```
  Extend `openStudentLog`'s options with `windowEvents?: EventTarget | null`. Default: `globalThis` when it has an `addEventListener` function, otherwise `null`. When non-null, `openStudentLog` calls `connectToOtherWindows(log, windowEvents)` (the returned disconnect is not needed by the app, which lives for the page's lifetime).

- **Exposed contract — `src/lib/domain/other-windows.ts`:**
  ```ts
  /**
   * Listens for 'storage' events on target. Calls log.reloadFromOtherWindow() only when
   * event.key === STORAGE_KEY and event.newValue !== null. Returns a function that removes the listener.
   */
  export function connectToOtherWindows(
    log: Pick<StudentLog, 'reloadFromOtherWindow'>,
    target: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>,
  ): () => void;
  ```
  The handler reads `key` and `newValue` from the event structurally (`(event as Partial<StorageEvent>)`), so Node tests can dispatch a plain `Event('storage')` with those properties assigned; `StorageEvent` does not exist in Node.

- **Reload reads storage, not `event.newValue`.** The log reloads through `LogStorage.load()`, the same validation path as start-up, so a corrupt or newer-version value is handled identically to an unreadable load. `newValue` is used only to filter out removals.

- **Notification.** One private `notify()` builds a snapshot and calls each listener synchronously. It is called after: a commit that changes students or mode (`saved`, `kept-for-session`, and a `refused`/`save-failed` that changes mode); any mode transition via the mode setter; a reload; clearing a set flag. It is not called for refusals that change nothing (`label-in-use`, `id-in-use`, `student-not-found`, or `save-failed` when the mode was already `session-only`). Implementations may coalesce so that one operation produces exactly one notification; tests assert "at least one notification whose snapshot shows X" and "no notification" for no-ops, not exact counts per operation beyond the immediate first call. Listeners are kept in a `Set`; unsubscribing during notification must not skip other listeners (iterate over a copy).

- **Component — `src/lib/components/StorageStatus.svelte`:**
  - Props: `{ log: LogStatusSource }` (Svelte 5 `$props()`).
  - Subscribes in the component's script at initialization (not in an `$effect`) so the listener's immediate call sets `$state` before the first render, and unsubscribes in `onDestroy`. The `log` prop is read once; later themes pass one log for the page's lifetime.
  - Holds `mode` in `$state`; renders `<p role="status">{message}</p>` where `message` is derived from `mode`.
  - The two messages are constants in the component (they are the component's wording, not domain data):
    - `saving` → `Entries are stored in this browser. Reopen the same file to see them.`
    - `session-only` → `This browser could not save entries on this device. Download each log before closing.`
  - No adapter file is needed: the domain `subscribe` returns an unsubscribe and the component wires it directly. If the coder finds an adapter genuinely useful, it goes under `src/lib/components/` and must be added to scope.

- **Key design decisions:**
  - **One snapshot subscription, not a status-only one.** Screens built later need to re-render when a cross-window reload replaces students even if the flag was already true and the mode didn't change. A single `subscribe` covering students, mode and the flag serves the status component today and those screens later, without a second mechanism.
  - **Mode-based guard for events.** In `session-only` mode for either cause the event is ignored, because this window may hold changes kept only in memory (story decision). This follows the amended STR-004 rule set where a write failure is retryable.
  - **Unreadable event data locks writing like an unreadable start-up**, by setting STR-004's private read-locked flag, so a later save cannot overwrite data this window did not understand.
  - **Event wiring lives in `openStudentLog`** so later themes get cross-window reload by calling the one start-up function, with an injectable target for tests.

---

## Success Criteria
- [ ] `subscribe` calls the listener synchronously, before returning, with a snapshot whose `mode` is `'saving'`, `students` equals the log's students, and `updatedFromAnotherWindow` is `false`, for a log over an empty `MemoryStore`.
- [ ] With `failWrites` on, `addStudent` produces a notification whose snapshot has `mode: 'session-only'` and contains the new student; turning `failWrites` off and adding another student produces a notification with `mode: 'saving'`.
- [ ] A log over a `MemoryStore` seeded with `'{not json'` gives `mode: 'session-only'` in the immediate snapshot.
- [ ] A refused `addStudent` (label clash ignoring case) produces no notification.
- [ ] After calling the returned unsubscribe, further changes do not call the listener; other listeners still are.
- [ ] Two logs A and B over the same `MemoryStore`: B adds a student; `A.reloadFromOtherWindow()` makes `A.students` deep-equal `B.students`, `A.updatedFromAnotherWindow` true, mode still `'saving'`, and A's subscriber is notified with that snapshot.
- [ ] `clearUpdatedFromAnotherWindow()` sets the flag to false and notifies; calling it when already false does not notify.
- [ ] With A in `session-only` after a write failure and holding a session-only student, B saves, then `A.reloadFromOtherWindow()` leaves `A.students` unchanged and the flag false.
- [ ] With A in `saving` mode, the store's raw text is overwritten with `'{not json'` (and separately with `JSON.stringify({ schemaVersion: 2, students: [] })`), then `A.reloadFromOtherWindow()`: `A.students` unchanged, mode `'session-only'`, flag false; with the fake still accepting writes, a further `A.addStudent` leaves the raw text byte-identical (read-locked, not retryable).
- [ ] `connectToOtherWindows(log, target)` with a plain `EventTarget`: dispatching an `Event('storage')` with `key: 'safe-hands-log'` and a non-null `newValue` calls `reloadFromOtherWindow` once; with `key: 'other-key'`, `key: null`, or `newValue: null` it is not called; after calling the returned disconnect, a matching event does not call it.
- [ ] `openStudentLog({ store, windowEvents: target })` with a plain `EventTarget`: after another log over the same store adds a student and a matching `storage` event is dispatched on `target`, the opened log's students include that student. `openStudentLog({ store, windowEvents: null })` does not throw.
- [ ] Component: rendering `StorageStatus` with a log over an empty `MemoryStore` shows an element with role `status` whose text is exactly `Entries are stored in this browser. Reopen the same file to see them.` on first render.
- [ ] Component: with a log whose mode becomes `session-only` (e.g. `failWrites` on then `addStudent`), after `await tick()` the status text is exactly `This browser could not save entries on this device. Download each log before closing.`; after `failWrites` off and another successful add, it returns to the saving message.
- [ ] Component: rendering with a log already in `session-only` (seeded unreadable store) shows the session message on first render.
- [ ] `App.svelte` is unchanged. `pnpm type-check`, `pnpm lint` and `pnpm test` pass.

---

## Tasks

- [ ] **Subscription on StudentLog:** Add `LogSnapshot`, `LogListener`, `Unsubscribe`, `LogStatusSource`, `subscribe`, `updatedFromAnotherWindow`, `clearUpdatedFromAnotherWindow` and the private `notify()` to `src/lib/domain/student-log.ts`; call `notify()` from the commit step and the mode setter. Extend `student-log.test.ts` (extend existing describe blocks for the log rather than adding a parallel one) with the subscription criteria. Fully tested before the next task.
- [ ] **Reload from another window:** Add `reloadFromOtherWindow` to `StudentLog` with the session-only guard, load-success replace + flag, and load-failure read-lock. Tests in `student-log.test.ts` using two logs over one `MemoryStore`.
- [ ] **Storage event wiring:** Create `src/lib/domain/other-windows.ts` with `connectToOtherWindows` and `other-windows.test.ts` (plain `EventTarget`, plain `Event('storage')` with `key`/`newValue` assigned). Extend `openStudentLog` with `windowEvents` and add the end-to-end-through-the-event test to `student-log.test.ts`.
- [ ] **Status component:** Create `src/lib/components/StorageStatus.svelte` and `StorageStatus.svelte.test.ts` following the `Placeholder.svelte.test.ts` pattern (jsdom, `@testing-library/svelte`), driving a real `StudentLog` over `MemoryStore`.
- [ ] **Gate:** `pnpm type-check`, `pnpm lint`, `pnpm test`.

---

## Considerations
- The `storage` event never fires in the window that wrote, so a window does not reload its own saves; no self-echo guard is needed. In browsers where all `file://` pages share an origin, unrelated local pages may fire events for other keys; the key filter handles that.
- `role="status"` carries an implicit `aria-live="polite"`; no extra `aria-live` attribute is required. A live region's initial content is not announced, only changes — the same as the original.
- Known trade-off (from the story's decision, not to be "fixed" here): while A is session-only after a write failure it ignores B's saves; if A's storage then recovers, A's next save writes A's whole record and B's intervening change is lost. Reloading instead would silently drop A's unsaved changes. Later themes may want to surface this; it is out of scope now.
- Mode transitions now notify, so keep every mode change going through STR-004's single private setter; don't assign the backing field directly in the new reload code.
- In Node, `globalThis` has no `addEventListener`, so `openStudentLog()` with no `windowEvents` must default to `null` there rather than throw. Tests should pass `windowEvents` explicitly.
- Svelte 5: a `$state` assigned from a subscription callback during script initialization renders on first paint; changes from later callbacks need `await tick()` (from `svelte`) in tests before asserting.
- `lint` restricts Svelte imports in `src/lib/domain/`; the component imports from the domain, never the reverse. `StorageStatus.svelte.test.ts` may import `MemoryStore` from `src/lib/domain/testing/memory-store.ts`.
- Name tests by behavior (e.g. "reloads students when another window saves"), never by story or spec number.
- Don't test that `EventTarget` dispatches or that Svelte re-renders on `$state`; test the log's and the component's observable behavior.
