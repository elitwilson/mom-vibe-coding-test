# Decisions: 018-printable-staff-sheet

- Spec 017 built names matched the spec (`description`, `setting`, `status`, `episodeDescriptionOrDefault`, `MAX_*` limits); no mapping needed.
- `Button` spreads `rest` after its own `class`, so a `class` prop would replace the button styling. The phone-only toggle is wrapped in `<div class="md:hidden">`, as the spec allows.
- `StaffSheet` set `aria-labelledby` ids from `$props.id()` so five boxes on one page have unique ids.
- The preview region carries `svelte-ignore a11y_no_noninteractive_tabindex`: `tabindex="0"` is required by axe `scrollable-region-focusable` on a phone.
- `printToPdf` gained an optional `savePath` second parameter (backward compatible) so the worst-case PDF is left in `e2e-output/` for the lead. Page sizes are read by scanning from each `/Type /Page` marker to the next, since Chromium's page dictionaries nest.
- Worst-case fixture: the spec gives lengths only. First attempt used `wwww...` descriptions and `AAAA...` skills (widest glyphs, no spaces): 1357px of sheet vs 975px available, not reachable by tuning within the spec's limits. Switched to ordinary prose (650 chars, 5 line breaks) and four distinct 40-character sentences, which wrap like real skills. A 40-character run of capital letters in each skill would still overflow one page at these sizes; flagging for the lead.
- Tuning: only the column widths changed, from the spec's `30% 34% 36%` to `33% 32% 35%` (sheet height 1004px to 963px against 975px available for letter minus margins at 96dpi). Padding, gaps and fonts remain at the spec's starting values. Headroom is about 12px, so a font fallback with taller line height could push it over.
- The first RED of the e2e task was only the worst-case page-count tests (others were regression guards over already-built behavior); disclosed to the reviewer.

## Lead review fixes
- Column widths are now `35% 32% 33%` (setting / just before / outcome), with a 4px gap between the setting sub-columns. At 33%/32% no choice label (including "Independent") breaks inside a word and the "What happened just before?" heading and hint stay on one line. Choice line spacing is 0 between items and paragraph spacing 2pt. Worst case measures 913px of 975px available (6% spare); e2e asserts at most 95% and that no choice word is split across lines. Fonts are unchanged from the spec's starting values.
- Header line now uses `white-space: pre-wrap`: HTML had collapsed the original's double spaces around the bar, so the printed line read "Sam | Date" with single spaces.
- Check squares are identical CSS boxes (8px, 1px border, hairline-free whole-pixel geometry). In the vector PDF they are the same; the darker boxes seen in a viewer were raster antialiasing of the earlier 0.65pt border at fractional positions. At 150dpi a few squares in the skills column still look marginally heavier, which is the viewer's pixel snapping, not the sheet.
