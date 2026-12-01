---
id: STR-035
title: Back keeps working after "Keep recording"
epic: EPIC-009
status: specced
priority: medium
created: 2026-12-01
---

## Goal

The browser's Back button always works, as the design brief requires. Today, after a teacher presses Back on the Record screen with an unsaved episode and chooses "Keep recording", the next Back press does nothing once.

---

## Scope

### In
- Change the hash router so that a refused navigation leaves browser history intact:
  - Track a history index in the state of each entry the app pushes.
  - When a guard refuses, return to the entry the user came from with `history.go(-delta)`, instead of rewriting the current entry with `replaceState`.
- An e2e for the sequence below, plus Forward and repeated refusals not corrupting history:
  1. Open Record for a student, make a choice, press Back, choose "Keep recording".
  2. Press Back again and choose "Discard episode". The app leaves to the previous screen on that single press.
- Add a lead-decisions entry recording that this replaces the earlier decision to accept the quirk.

### Out
- Changing the guard dialog's wording or when an episode counts as unsaved.
- Changing to in-memory routing or URL-path routing. The vision rules out path routing; hash routing stays.
- The `beforeunload` reload protection, which is unchanged.

---

## Acceptance Criteria

- [ ] After "Keep recording" on a Back press, one further Back press (then "Discard episode") leaves the Record screen for the screen the teacher came from.
- [ ] After "Discard episode", Back and Forward move through the expected entries, with no dead entries and none skipped.
- [ ] Refusing twice in a row, then leaving, still takes one Back press.
- [ ] Back with no unsaved episode behaves as today on every screen.
- [ ] Existing unsaved-episode-guard and navigation tests pass.

---

## Context & Decisions

- **The fix approach is chosen:** a history index in state, plus `history.go(-delta)` on refusal. Rewriting the entry with `replaceState` is the cause of the bug: `router.ts` calls `rewrite` from its guard path.
- **Why now:** this was accepted earlier as not worth reworking the router. This theme's job is conformance with the brief, and the brief says Back works.
- Entries the app did not push (the first load, or a hand-typed hash) have no index. Treat them as index 0 or the base, so the delta stays computable.

---

## Dependencies

- **Depends on:** none
- **Blocks:** STR-038

---

## Notes

- Code: `src/lib/navigation/router.ts` (115 lines) and `src/lib/navigation/routes.ts`.
- Tests: `e2e/unsaved-episode-guard.e2e.ts`, `e2e/record-episode.e2e.ts` ("Back after moving between steps asks before leaving the screen"), and the router's unit tests.
- `history.go` is asynchronous and fires `popstate` / `hashchange`. The router must not run the guard again on the return trip it caused.
