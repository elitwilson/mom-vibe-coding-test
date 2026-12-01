# QA Review — 013-episode-operations-and-recording-rules (2026-11-30)

Scope: 24 test files touched by the run, read in full. Report-only; nothing was edited.

## Duplicate coverage

1. `e2e/record-episode.e2e.ts` > `recording an episode` > "Back after moving between steps asks before leaving the screen"
   vs `e2e/unsaved-episode-guard.e2e.ts` > `leaving the Record screen with an unsaved episode on a phone` > "the browser Back button leaves the Record screen once Discard episode is chosen"
   (and, for the ask-first half, "the browser Back button asks first, and Escape keeps the draft on the record route").
   Both build an unsaved draft on the phone Record screen, press browser Back, click Discard episode, and expect to land on the student page. The only difference is how the draft is reached (link click vs hash assignment), which is not a distinct behavior. The record-episode copy is the dead weight, since the guard file owns this behavior.

2. `src/lib/domain/student-log.test.ts` > `StudentLog persistence across instances` > "a new log over the same store sees the same students in saving mode"
   vs `StudentLog start-up` > "loads previously saved students" and `StudentLog replaceStudent` > "swaps in the student at the same position and reports saved" (which already asserts `logOver(store).students` equals the in-memory list).
   Add/replace followed by a fresh log over the same store reading back identical students is already proved in several mutation blocks; the standalone block adds only a `mode === 'saving'` check that the start-up block "starts empty and in saving mode over empty storage" already covers. Lower confidence than item 1; delete only if the reviewer agrees.

## Pointless / incorrect tests

1. `e2e/students.e2e.ts` > `navigation` > "Enter on a focused row link opens the student"
   Asserts that the browser activates a focused anchor on Enter, which is platform behavior, not project code. The only project-owned fact (the row label is a real link to the student route) is already proved by "a row link opens the student, Back returns to the list, and reload stays on the student".

No mock-reality drift found: `MemoryStore` (`failReads`, `failWrites`, `seed`, `raw`), `downloadStudentLog` returning a filename string, `savedAsMessage`, `setViewportWide`, and the `StudentLog` members used by the tests all exist in the real sources. No tautological assertions or title/assertion contradictions found that rise to the bar.
