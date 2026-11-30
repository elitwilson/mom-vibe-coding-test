---
id: STR-012
title: Episode operations and recording rules
epic: EPIC-004
status: specced
priority: high
created: 2026-11-30
---

## Goal

Give the domain everything the recording screens need: add, update and delete an episode on `StudentLog`, the original's result wording, the episode table's order, and the rules for an episode being drafted. These are plain TypeScript, unit-tested, so the screens built in STR-013 to STR-015 only wire them up and never re-derive them.

---

## Scope

### In
- **`StudentLog` operations:**
  - `addEpisode(studentId, episode)`
  - `updateEpisode(studentId, episode)`, matched by episode id
  - `deleteEpisode(studentId, episodeId)`
- **Episode text:**
  - outcome text
  - a one-line episode summary
  - result messages for save, save-changes, and the session-only variants
  - the "no longer in this log" message
  - the delete-refused message
- **Table order:** an ordering function for a student's episodes.
- **Draft rules** as a pure model of an episode being recorded:
  - choices, Hit, skill, time
  - when the time stamps
  - completeness (whether Save is enabled)
  - whether a new draft is unsaved and whether an edit differs from its saved episode
  - building an `Episode` from a complete draft
  - building a draft from a saved episode

### Out
- Any screen, route, or component (STR-013 to STR-015).
- Changes to the CSV format or restore.
- Multiple skills per episode.

---

## Acceptance Criteria

- [ ] **Adding an episode.** `addEpisode` adds the episode to the named student.
  - Returns `saved` when storage saves, `kept-for-session` when it does not; in both cases the episode is in memory.
  - Refused `student-not-found` for an unknown student, and `id-in-use` for an episode id the student already has. Nothing changes in either case.
- [ ] **Updating an episode.** `updateEpisode` replaces the student's episode with the same id, keeping the id.
  - Returns `saved` or `kept-for-session` as for adding.
  - Refused `student-not-found` for an unknown student, and `episode-not-found` when the student has no episode with that id. Nothing is written in either case.
- [ ] **Deleting an episode.** `deleteEpisode` removes the episode.
  - Returns `saved` when storage saves.
  - When the save fails it is refused `save-failed` and the episode is still in memory.
  - Refused `student-not-found` or `episode-not-found` before any save.
- [ ] **Every commit notifies subscribers,** as the existing operations do. A student's other episodes and the other students are untouched.
- [ ] **Outcome text:**
  - "Hit" for hit only
  - "Used skill: <skill>" for a skill only
  - "Hit + used skill: <skill>" for both
- [ ] **Episode summary:** "<setting> · <just before> · <outcome> · <formatted time>", using the domain's labels and the existing local date-time formatting.
- [ ] **Result messages:**
  - New episode, saved: "Saved for <label> · <summary>".
  - New episode, kept for the session: "Added for this session. Download the log before closing. · <summary>".
  - Edit, saved: "Changes saved for <label> · <summary>".
  - Edit, kept for the session: "Changes kept for this session. Download the log before closing. · <summary>".
  - Missing episode: "That episode is no longer in this log."
  - Delete refused: "This browser could not save the change. No episode was deleted."
  - Delete done: "Episode deleted."
- [ ] **Table order.** Newest first by `localDateTime`. Ties go to the newest entered first. A back-dated episode sorts by its date and time, not by when it was entered.
- [ ] **When the time stamps.** A new draft starts with no time.
  - The first choice of a setting or a just-before answer stamps the current local time, to the minute.
  - Toggling Hit or choosing a skill does not stamp it.
  - Later choices do not re-stamp it.
  - Setting the time explicitly overrides the stamp.
- [ ] **Completeness.** A draft is complete only with a setting, a just-before answer, a valid time, and Hit or a non-empty skill.
- [ ] **Unsaved and changed.**
  - A new draft is unsaved when any of these is true: a setting, a just-before answer, or a skill is chosen; Hit is on; a time is stamped.
  - A draft built from a saved episode is unchanged until any value differs from that episode. Changing a value back makes it unchanged again.
- [ ] **Converting between drafts and episodes.**
  - A complete draft converts to an `Episode`: a new id for a new episode, the original id for an edit.
  - A saved episode converts to a draft holding its exact values, including skill wording that is no longer among the student's current skills.

---

## Context & Decisions

- **Commit semantics follow EPIC-002's rule.**
  - Add and update are non-destructive: no recorded data is lost when kept in memory, matching the original's "Added for this session" and "Changes kept for this session".
  - Delete is destructive, like `removeStudent`.
- **`'episode-not-found'` becomes a new refusal reason** in `CommitResult`.
- **Episode ids come from the existing `domain/id.ts`.**
- **Time to the minute.** The model's `LocalDateTime` is 'YYYY-MM-DDTHH:MM'. The original stored seconds; the rebuild already decided minutes.
- **Injectable clock.** The draft model takes the current time from an injected clock (or a parameter) so tests are deterministic. It has no Svelte imports, per the layering rule.
- **Where the skill check lives.** The draft model does not check a chosen skill against the student's current skills. A recorded skill that has since been renamed stays valid. Showing it as selected is STR-014's concern.
- **"Incident" becomes "episode".** The message wording is the original's, changed only from "incident" to "episode", as the design brief requires.

---

## Dependencies

- **Depends on:** none
- **Blocks:** STR-013, STR-014, STR-015 (they use these operations, messages and draft rules)

---

## Notes

- **Files:** `src/lib/domain/student-log.ts` is the only existing file this story changes (new methods, plus `episode-not-found` in `CommitResult`). New files go under `src/lib/domain/`.
  - Keep `student-summary.ts`'s `formatLocalDateTime` as the one date formatter. STR-014 reuses it for the table.
- **Episode ordering:** the domain has no `createdAt`. "Newest entered first" for ties can use array position. Add new episodes so that position records entry order, and keep update in place. The architect chooses which end of the array is newest and documents it.
- **No other story should edit `student-log.ts`.** If STR-013 to STR-015 find a missing operation, it belongs here.
