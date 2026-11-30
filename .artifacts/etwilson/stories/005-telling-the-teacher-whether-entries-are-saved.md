---
id: STR-005
title: Telling the teacher whether entries are saved
epic: EPIC-002
status: specced
priority: high
created: 2026-11-30
---

## Goal

Make whether entries are being saved on this device something the UI can show and keep up to date, and keep two open windows of the app from silently wiping out each other's changes. The theme's outcome requires that a teacher is told plainly when their entries are not being saved, and a silent cross-window overwrite is exactly the loss this theme exists to prevent.

---

## Scope

### In
- **Storage status as subscribable domain state:** saving on this device, or not saving (session-only). It changes when a load or save result changes it.
- **Reacting to the browser's `storage` event** for the app's key, fired when another window saves:
  - reload the in-memory data from storage
  - expose an "updated from another window" state for the UI to show later
- **A small reusable status component** in `src/lib/components/` that subscribes to the status and shows the original's wording for each state, announced politely to screen readers as the original's `role="status"` was
- Any small Svelte adapter needed to turn the domain subscription into component state, kept under `src/lib/components/`

### Out
- Showing the status component on any screen. It is not added to `App.svelte`; screens in later themes place it wherever a teacher enters data.
- Showing "updated from another window" to the teacher. It is only exposed as state.
- Per-action feedback text such as "Saved for X" or "Added for this session". The screens that perform those actions own it.
- Wording about where a downloaded file went
- Blocking or locking a second window

---

## Acceptance Criteria

- [ ] A subscriber is told the current status straight away and again whenever it changes
- [ ] The status is "saving" after a normal start, and changes to "not saving" when a save fails or the stored data cannot be read on start
- [ ] When another window saves (simulated by writing to storage and dispatching a `storage` event for the app's key), the in-memory data matches what that window saved, and "updated from another window" becomes true
- [ ] `storage` events for other keys are ignored
- [ ] In session-only mode, a `storage` event does not replace the in-memory data
- [ ] When the event carries data this window cannot read, the in-memory data is kept and the app enters session-only mode, as for an unreadable load
- [ ] The status component shows "Entries are stored in this browser. Reopen the same file to see them." while saving, and "This browser could not save entries on this device. Download each log before closing." while not saving. It updates when the status changes and is exposed as a polite live region.
- [ ] Type-check, lint and test pass

---

## Context & Decisions

- **Watch other windows, don't ignore them** (epic decision). Writes are whole-record, so two windows overwrite each other. Saves happen as soon as a change is made, so this window has no unsaved work to lose and reloading on the event is safe. Ignoring the event (the original's behavior) was rejected on data-safety grounds. Locking out the second window was rejected as heavier than needed.
- **In session-only mode, `storage` events are ignored.** In that mode, this window's in-memory data may hold changes that exist nowhere else. Replacing it with another window's data would discard them silently.
- **Unreadable data in an event** is handled like an unreadable load: keep what is in memory, stop writing.
- **"Updated from another window" is state only.** The screens built in later themes decide how and where to tell the teacher. That state needs a way for the UI to clear it once shown.
- **The wording is the original's two messages, exactly**, from `localStorageMessage` and `sessionMessage` in `reference/No-Hitting-Log.html`.
- **Layering.** The status and the event handling are plain TypeScript in `src/lib/domain/`, using a subscribe or callback interface with no Svelte imports. The domain must not import `svelte/store`. Any adapter to Svelte 5 reactivity lives under `src/lib/components/`.
- **Component tests** use the existing `*.svelte.test.ts` pattern (jsdom and `@testing-library/svelte`). See `src/lib/components/Placeholder.svelte.test.ts`.
- **The component stays unstyled beyond the basics.** The visual identity (tokens, type scale, shared components) belongs to "A place for everything", which may restyle it.
- **Name tests by behavior**, not by story or change.

---

## Dependencies

- **Depends on:** STR-004 (the storage interface, session-only mode, and load/save results)
- **Blocks:** none. STR-006 can run in parallel with this story.

---

## Notes

- The `storage` event only fires in other windows of the same origin, never in the window that wrote. All `file://` pages may share one origin in some browsers, so match on the app's storage key, not just the origin.
- In jsdom or Node tests, simulate the event by changing the fake storage and dispatching a `StorageEvent` (or calling the handler the domain exposes) with the key and new value.
- Leave the "updated from another window" state set until the UI clears it; this story does not decide when that happens.
