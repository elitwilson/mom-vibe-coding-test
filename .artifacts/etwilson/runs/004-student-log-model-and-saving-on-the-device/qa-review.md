# QA Review — 004-student-log-model-and-saving-on-the-device (2026-11-30)

Files read in full: StorageStatus.svelte.test.ts, csv-round-trip.test.ts, csv.test.ts, id.test.ts, model.test.ts, other-windows.test.ts, restore.test.ts, storage.test.ts, student-log.test.ts, tests/layering-rule.test.ts (plus testing/memory-store.ts for mock-reality checks; MemoryStore matches the KeyValueStore surface).

## Duplicate coverage

1. `restores a student with no episodes` (src/lib/domain/csv-round-trip.test.ts, describe "exporting then importing a student log") vs `accepts a single empty-episode row as a student with no episodes` (src/lib/domain/csv.test.ts, describe "importStudentCsv acceptance").
   Both export `student({ episodes: [] })` with the same default fixture shape and assert `importStudentCsv` returns `{ ok: true, student }` equal to the original; the second is dead weight.

2. `accepts a hit with no replacement skill as skill empty` (src/lib/domain/csv.test.ts, "importStudentCsv acceptance") vs `builds the student with codes looked up from wording, in file order` (same file, same describe).
   The second does a full `toEqual` against `threeEpisodeStudent()`, whose first episode is a hit with `skill: ''`, so the first test's two assertions (`skill === ''`, `hit === true` on episode 0) are already implied.

## Pointless / incorrect tests

1. `writes one row per episode in stored order with wording, weekday and student fields repeated` (src/lib/domain/csv.test.ts, "exportStudentCsv file format").
   Both fixture dates, 2026-11-30 and 2026-01-05, are Mondays, so the expected `"Monday"` in both rows cannot distinguish a real weekday computation from a hard-coded or wrong one. The title claims the weekday is proven; no other test in the listed files checks the Day column value. Using two dates on different weekdays would make it discriminating.

No other findings. Cross-seam overlaps (parseStoredRecord vs isStudent cases, StudentLog vs storage vs restore save-failure cases, openStudentLog vs connectToOtherWindows, csv.test LF/CR acceptance vs the round-trip LF test) were judged distinct or not provably identical and left unflagged.
