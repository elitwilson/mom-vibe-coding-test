
## Weekday in the shared formatter
Verdict: APPROVED. Gate order: RED confirmed (3 failed, 35 passed; exit 1). Only student-summary.test.ts and StudentsScreen.svelte.test.ts touched; no production edits. Coverage: both spec literals (Sat Nov 28, Sun Mar 8), Students row literal, plus lastEpisodeText.

## Edit opens with the time editor, without stealing focus
Verdict: FLAGGED. Gate order: RED confirmed for unit (5 failed, 106 passed; exit 1). Scope clean (4 test files only). Finding: the new e2e opens the edit route by direct hash load, but App.svelte only focuses the h1 on a route change (lastViewKey starts undefined), so toBeFocused on the heading fails at both widths for a reason unrelated to the time field and cannot go GREEN without changing App focus behavior (out of scope). Fix: reach the edit screen by clicking the episode's Edit link from the student page. Coverage otherwise complete.

## Download note
Verdict: APPROVED. Gate order: RED confirmed (unit: 3 failed, 52 passed; exit 1; e2e More-menu also fails). Four test files only, no production edits. Prior task's e2e fix verified committed in de77e3b (reaches edit via the Edit link). Coverage: Student page note, dialog note with/without episodes, Students status equality, e2e status contains note.

## Help line clears on redraw
Verdict: APPROVED. Gate order: RED confirmed (6 failed, 53 passed; exit 1). Two test files only, no production edits. Coverage: five clear triggers, keep-on-checkbox/comment guard (passes pre-implementation as a regression guard), bindable help in ReportPaperControls. Note: the new describe is separate from 'ReportScreen paper controls'; acceptable as it covers distinct redraw-clearing behavior.
