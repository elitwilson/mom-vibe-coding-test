
## Export and filename
Verdict: APPROVED
- Gate order: RED confirmed (suite fails on unresolved ./csv import, non-zero exit; only csv.test.ts untracked, no production files)
- Scope: none
- Coverage gaps: none (BOM/CRLF, header, row content incl. weekday + wording, empty student, quote doubling, all 8 guard cases + 2 unchanged, filename sanitising/date)

## Parser and import
Verdict: APPROVED
- Gate order: RED confirmed (40 failed, 19 prior export tests pass; only csv.test.ts modified, no production files)
- Scope: none
- Coverage gaps: none (every rejection message + row numbers, validation order, skills rules, unfinished/damaged, LF/CR, blank-line numbering, HH:MM:SS, ignored Day, apostrophe un-guard, no trimming)

## Round-trip integration test
Verdict: APPROVED
- Gate order: N/A — behavior pre-existing (19 tests pass on arrival; export and import were committed in earlier tasks, no production file touched; the request disclosed this up front, so no BLOCK round trip was spent)
- Scope: none
- Coverage gaps: none (no-episode, varied student, all 15 hostile values across label/skills/description/episode skill, LF-converted file, in-cell CRLF kept)

## Restore
Verdict: APPROVED
- Gate order: RED confirmed (restore.ts missing, suite fails on import; only restore.test.ts untracked)
- Scope: none
- Coverage gaps: none
