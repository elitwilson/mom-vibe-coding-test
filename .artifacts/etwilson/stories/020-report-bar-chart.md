---
id: STR-020
title: Report bar chart
epic: EPIC-006
status: specced
priority: high
created: 2026-12-01
---

## Goal

A hand-rolled inline-SVG horizontal bar chart component that draws one of the report's four charts from ordered labels and counts. The report's charts then belong to the app's visual identity, need no library, and read correctly to a screen reader.

---

## Scope

### In
- **A reusable Svelte component in `src/lib/components/`.** It takes ordered `{ label, count }` items and an accessible name, and renders horizontal bars.
- **Behaviour:**
  - bars scaled to the chart's largest count (a minimum of 1);
  - the label and count shown as real text on each row;
  - bars decorative to assistive technology;
  - colours and type from the design tokens.
- **Component tests.**
- **An entry in `docs/ui.md`.**

### Out
- The chart's heading and caption text. The section component (STR-021) renders those around the chart.
- Print styling. That belongs to "The report on paper", but see Notes.
- Any charting library.

---

## Acceptance Criteria

- [ ] Given ordered items, the chart renders one row per item in the given order, each showing its label and count as text.
- [ ] Each bar's length is proportional to its count relative to the largest count in the chart.
- [ ] A zero count shows no bar but keeps its row, label and count "0".
- [ ] When every count is zero, rendering doesn't fail and shows no bars.
- [ ] A screen reader reaches each label with its count. The SVG bar graphics are hidden from assistive technology, so they add no noise.
- [ ] Labels up to the longest report category ("Adult gave a direction or correction") stay readable without overlapping the bar or count, at 390px and at 1280px.
- [ ] Bar and track colours come from theme tokens, and the text and its background meet WCAG AA contrast.
- [ ] No runtime fetch and no new runtime dependency. The build's single-file check still passes.

---

## Context & Decisions

- **Hand-rolled SVG, no library.** This is the lead's decision. A bundled library would be allowed only if it inlines, but hand-rolled is preferred. The chart is simple bars.
- **Real text for labels and counts.** The original used `aria-hidden` bar tracks with a text label and count in each row; keep that accessibility model. A common way to do it is an HTML grid row per item (label, SVG bar, count) or SVG `<text>`. The architect chooses, as long as screen readers read label plus count and the layout survives long labels.
- **Scaling mirrors the original:** width = count / max(1, largest count).
- **Generic, not report-specific.** It takes labels and counts, so it has no dependency on the domain and can be built in parallel with STR-018 and STR-019.

---

## Dependencies

- **Depends on:** none.
- **Blocks:** STR-021 (the chart blocks use it).

---

## Notes

- The original's layout is `.bar-row` (label, a 9px track, and the count) in `reference/No-Hitting-Report.html` lines 30–32 and 310–324.
- **Printing comes later.** "The report on paper" will print these charts on letter paper, with two charts per row for day and time, and full-width rows for setting and just-before in the original. Keep the SVG free of fixed pixel widths that would fight a print layout; prefer a viewBox and percentages.
- Follow the existing component conventions in `docs/ui.md` (tokens, `media.ts` breakpoints).
- **Shared files:** a new component file plus an addition to `docs/ui.md`. STR-021, STR-022 and STR-023 also add to `docs/ui.md`; these are append-only edits.
