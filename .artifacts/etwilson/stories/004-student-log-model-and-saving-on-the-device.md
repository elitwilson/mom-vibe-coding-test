---
id: STR-004
title: Student log model and saving on the device
epic: EPIC-002
status: specced
priority: high
created: 2026-11-30
---

## Goal

Define the stored data model for students and their episodes, and keep it in the browser's `localStorage` between sessions. The model and the storage layer are what every later theme builds on. This story also brings over the original's rules for when storage cannot be read or written, so that no data is ever silently overwritten.

---

## Scope

### In
- **Model types** in `src/lib/domain/`:
  - a stored record carrying a schema version and the list of students
  - a student: stable id, label, one to four skills, episode description, episodes
  - an episode: stable id, setting code, "what happened just before" code, `hit`, skill wording as recorded, local wall-clock date and time
- **Domain constants:**
  - the setting list and the "what happened just before" list, as codes with the original's wording
  - the original's default episode description
- **An id generator** that works over `file://` in every target browser
- **A storage interface over `localStorage`:**
  - loads the record on start
  - saves the whole record synchronously
  - reports whether each save succeeded
- **A commit step** that applies a change, saves it, keeps it on success, and on failure:
  - keeps a non-destructive change in memory for the session only
  - rolls back a destructive change and reports that it was refused
- **The two operations restore needs**, both going through the commit step:
  - add a student (non-destructive)
  - replace a student (destructive)
- **Behavior when storage is unusable:**
  - Stored data that cannot be read (corrupt, wrong shape, or a schema version newer than the app knows) puts the app into session-only mode, and the app never writes to storage for the rest of the session.
  - A write that throws (quota, private mode, storage disabled) makes that save fail and puts the app into session-only mode, but later saves try again, as in the original. A later successful save writes the whole in-memory record and returns the app to saving mode. (Changed during spec review: this story first made a write failure stop all later writes, like a read failure. The lead chose the original's retry behavior because it is closer to the original and loses less data.)
- **A best-effort `navigator.storage.persist()` request** on start. If it is missing, refused or rejects, behavior is unchanged.
- **Deleting the placeholder** `src/lib/domain/example.ts` and its test, keeping the plain-TypeScript unit-test pattern for real domain code

### Out
- All other operations: renaming a student, setting skills, saving, editing or deleting an episode, deleting a student, editing the episode description. Each arrives with the screen that owns its validation.
- The storage status as subscribable state, the cross-window `storage` event, and the status component (STR-005)
- CSV export and import, and the restore outcomes (STR-006)
- Migrations between schema versions. Only version 1 exists; the version field is what makes later migrations possible.
- Any screen or change to `App.svelte`

---

## Acceptance Criteria

- [ ] Data saved through the storage interface is read back exactly after a fresh load from the same storage. This is proven by an integration test that saves, builds a new storage instance over the same `localStorage`, and deep-compares the result.
- [ ] Starting with empty storage gives an empty student list and normal (saving) mode
- [ ] Each of these puts the app in session-only mode, and storage is never written afterwards (the stored bytes are unchanged after further changes):
  - stored data that is not valid JSON
  - stored data with the wrong shape
  - stored data with a schema version newer than the app knows
- [ ] When a write throws, the save reports failure and the app enters session-only mode; a later save that succeeds writes everything held in memory and returns the app to saving mode
- [ ] Adding a student when the save fails keeps the student in memory for the session and reports that it was not saved
- [ ] Replacing a student when the save fails leaves the in-memory data exactly as it was before the attempt and reports that it was refused
- [ ] The saved record carries a schema version
- [ ] Generated ids are unique across many calls, and the generator still works when `crypto.randomUUID` is unavailable
- [ ] Start-up succeeds whether `navigator.storage.persist` is missing, resolves `false`, or rejects
- [ ] `example.ts` and its test are gone, and type-check, lint and test pass

---

## Context & Decisions

- **Layering.** Everything here is plain TypeScript in `src/lib/domain/` with no Svelte imports, which lint enforces. State that later stories expose to the UI goes through a plain-TypeScript subscribe or callback interface. Any Svelte adapter lives under `src/lib/components/`. This story does not need to build the subscription itself (STR-005 does), but it must not shut it out.
- **`localStorage`, one versioned record behind one storage interface** (epic decision). Saves are synchronous so a failure is known on the save that failed. IndexedDB was rejected because it makes every save asynchronous and gains nothing at this data size.
- **The model** (epic decision):
  - **Student id** is stable and separate from the label, so a later rename does not break restore matching.
  - **Labels** must be unique among students without regard to case, as in the original. `addStudent` refuses a label that clashes.
  - **Episodes** store setting and "just before" as codes, and store the skill as the wording used at the time. That keeps saved episodes correct when skills are later renamed or removed.
  - **Time** is a local wall-clock date and time with no time zone, as the original's `localTime` was.
  - **Not carried over** from the original: `activeIndex` (replaced by the students list) and `teachingSkillsSaved` (skills are always saved explicitly in the rebuild).
- **Only add and replace a student are built here.** These are the two operations restore needs. Building other operations before their screens exist would be speculative, since their validation (skill count, distinct skill names, label rules on rename) belongs with those screens.
- **The commit step's rule comes from the original.** A non-destructive change whose save fails is kept for the session ("Added for this session"). A change that would destroy data if its save failed is refused ("This browser could not save the change. No student was deleted."). Replace counts as destructive.
- **After a failed read, the app never writes.** The original stops writing after a failed read so it cannot overwrite data it could not parse. Keep that, and extend it to a schema version newer than the app knows, which is the same risk. A failed *write* does not lock out later writes; as in the original, the next save tries again.
- **The constants use the original's wording exactly**, taken from `reference/No-Hitting-Log.html`:
  - Settings: arrival, whole, independent, small, partner, transition, centers, recess, lunch.
  - "Just before": T, W, L, P, O, U, D.
  - They keep the log's order, with "Adult gave a direction or correction" last. The constant holds codes and wording only. It is not a display order the report is bound to: the report theme may present "just before" in the report's own order (D before U) when it draws charts.
- **The id generator** uses `crypto.randomUUID()` where available and falls back to `crypto.getRandomValues`, because not every target browser exposes `randomUUID` on a `file://` page.
- **Name tests by behavior**, not by story or change.

---

## Dependencies

- **Depends on:** none (EPIC-001 is complete)
- **Blocks:** STR-005 (status and cross-window reload build on the storage interface), STR-006 (restore applies its outcomes through the commit step and add/replace)

---

## Notes

- The original's storage code is in `reference/No-Hitting-Log.html`: look at `storageKey`, the load `try` block, `persistRecords`, and the delete-student handler.
- The original's default episode description is `defaultEpisodeDescription` there. Ignore `previousEpisodeDescription`, which is an older wording the original migrates away from.
- The storage key name is the architect's call. The version lives inside the record, so the key does not need a version suffix.
- Tests run in Node for `*.test.ts`. The architect chooses how to provide `localStorage` there (a small in-memory fake behind the storage interface, or running those tests in jsdom). The fake must be able to throw on write, to cover the failure cases.
