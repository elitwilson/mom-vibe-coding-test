# Decisions

- Entry 3: spec 034 had already added a separate Sunday/Wednesday/Saturday weekday test. The spec'd Thursday edit was still made (two literals). Mutation check (weekdayName returning 'Monday') failed the export-row test; csv.ts reverted, not committed.
- Entry 6: re-checked against unsaved-episode-guard.e2e.ts after the Back fix merged; the covering Back-then-Discard test is unchanged, so the record-episode copy was deleted.
