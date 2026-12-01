---
number: 021
story: STR-020
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: []
scope_files:
  - src/lib/components/BarChart.svelte
  - src/lib/components/BarChart.svelte.test.ts
  - src/lib/components/types.ts
  - docs/ui.md
---

# Feature: Report bar chart

## Summary
A shared, domain-free Svelte component that draws one horizontal bar chart from an ordered list of `{ label, count }` items. Each item is one row: the label as text, a decorative inline-SVG bar scaled to the chart's largest count, and the count as text. The report's four charts (day of week, time of day, setting, just before) are built from it by the report sections (STR-021), which render the heading and caption around it. It uses no charting library, takes its colours from the theme tokens, reads to a screen reader as "label, count" per row, and draws no fixed pixel widths, so the later print layout can size it freely.

---

## Requirements
- The chart shows one row per item, in the order given, never re-sorted.
- Each row shows the item's label and its count as visible, selectable text.
- Each bar's length is `count / max(1, largest count in this chart)` of the full track, the same scaling as the original.
- A zero count keeps its row, label and the text "0", and draws no bar fill (the empty track still shows).
- When every count is zero, or the item list is empty, the chart renders without error and draws no bar fill.
- The chart as a whole has an accessible name, supplied by the caller.
- Assistive technology reaches every row's label and count; the SVG bar graphics are hidden from it.
- Long labels (up to "Adult gave a direction or correction") wrap within their own column and never overlap the bar or the count, at 390px and at 1280px.
- Bar fill and track colours come from theme tokens; label and count text use `ink` on the page's surface/canvas, which already meet WCAG AA.
- No runtime fetch, no new dependency; the single-file build check still passes.

---

## Scope

### In Scope
- `src/lib/components/BarChart.svelte` and its component tests.
- A `BarChartItem` type in `src/lib/components/types.ts`.
- A `BarChart` row in the Components table of `docs/ui.md` (append-only edit).

### Out of Scope
- The chart's heading, result caption, purpose sentence and guidance (STR-021 renders them).
- Category orders, counting, or any report-domain logic (STR-018).
- Print styling, including the two-per-row print layout ("The report on paper").
- Any charting library.
- Non-integer or negative counts: callers pass non-negative integers from the domain; the component does not validate them.

---

## Technical Approach
- **Entry point:** `src/lib/components/BarChart.svelte`, imported by relative path like every other shared component (`import BarChart from '../lib/components/BarChart.svelte'` from a screen).
- **Markup (accessibility model of the original, `reference/No-Hitting-Report.html` `graph()` and `.bar-row` CSS):**
  - Root is a `<ul aria-label={label}>`; each item is an `<li>`. A named list gives screen readers "list, <name>, N items" and then each row in order.
  - Each `<li>` is a flex row (`flex items-center gap-2 text-sm text-ink`) of three children, in this DOM order:
    1. `<span>` with the label — `min-w-0 flex-1` so it takes the remaining width and wraps (`break-words`); no truncation.
    2. `<svg aria-hidden="true" focusable="false" viewBox="0 0 100 10" preserveAspectRatio="none">` sized with utilities only (`block h-2.5 w-2/5 shrink-0`). It contains a track `<rect x="0" y="0" width="100" height="10">` and, only when `count > 0`, a fill `<rect data-chart-bar x="0" y="0" width={100 * count / max} height="10">`. Widths are viewBox units (percent of the track), never pixels.
    3. `<span>` with the count — `w-10 shrink-0 text-right tabular-nums font-semibold`.
  - The text content of a row is therefore label then count, which is what a screen reader announces.
- **Colours:** fill uses `fill-primary`; track uses `fill-border`. The track is decorative, so `border` (the decorative-divider token) fits its documented use, and it stays visible on both `surface` and `canvas` (the original's `#e7e5dc` track role). Dark fill on light track also separates cleanly in black-and-white print. No hex values, no arbitrary Tailwind values (`tests/component-tokens.test.ts` enforces this automatically for the new file).
- **Data model / exposed contract (STR-021 consumes this):**
  ```ts
  // src/lib/components/types.ts
  export interface BarChartItem {
    label: string;
    count: number;
  }

  // src/lib/components/BarChart.svelte
  type Props = {
    /** Accessible name of the chart, e.g. the section heading text. */
    label: string;
    /** Rows in display order. */
    items: readonly BarChartItem[];
  };
  ```
  No events, no snippets, no other props. Scale is derived internally: `const max = $derived(Math.max(1, ...items.map((i) => i.count)))`.
- **Key design decisions:**
  - **HTML row per item with an SVG bar, not an all-SVG chart.** HTML text wraps naturally for long labels and inherits the type scale; SVG `<text>` does not wrap. Recorded alternative: SVG `<text>` — rejected because of wrapping at 390px.
  - **Flex with fractional width instead of the original's `grid-template-columns: minmax(105px,1.2fr) 1fr 2.5ch`.** The codebase has no `<style>` blocks and forbids arbitrary Tailwind values, so the layout uses standard utilities: label `flex-1`, bar `w-2/5`, count `w-10`. At 390px the longest label wraps to two lines beside a ~130px bar; at a half-width 1280px column it fits on one line.
  - **Track kept at zero counts, fill omitted.** Matches the original (an empty track row) and makes "no bar" testable as "no fill rect".
  - **Accessible name as a plain `label` string.** STR-021 passes the chart's heading text. A caller that prefers `aria-labelledby` is not supported; one way to name the chart is enough.
  - **Unkeyed `{#each}`.** Labels are not guaranteed unique to the component and order is the caller's.

---

## Success Criteria
- [ ] Given items `[{label:'Monday',count:3},{label:'Tuesday',count:0},{label:'Wednesday',count:6}]`, the list (`getByRole('list', { name: <label> })`) has three `listitem`s in that order, with text content containing "Monday" and "3", "Tuesday" and "0", "Wednesday" and "6" respectively.
- [ ] In that chart, the Wednesday fill rect has `width="100"`, the Monday fill rect has `width="50"`, and the Tuesday row has no `[data-chart-bar]` element but still has its track rect.
- [ ] Given every count zero, rendering does not throw, every row shows "0", and there is no `[data-chart-bar]` element in the chart.
- [ ] Given an empty `items` array, rendering does not throw and the list has no items.
- [ ] Every `<svg>` in the chart has `aria-hidden="true"`; queried by role, each `listitem`'s accessible text includes its label and count.
- [ ] The chart's `ul` has the accessible name passed as `label`.
- [ ] The component source contains no hex colour and no arbitrary Tailwind value (the existing `tests/component-tokens.test.ts` passes with the new file present); fill uses `fill-primary`, track uses `fill-border`.
- [ ] The label span has no `truncate`/`whitespace-nowrap` class and is the `flex-1 min-w-0` column; the bar and count are `shrink-0`, so a long label wraps instead of overlapping.
- [ ] `pnpm lint`, `pnpm type-check`, `pnpm test` and `pnpm build` pass; `package.json` gains no dependency.
- [ ] `docs/ui.md` Components table has a `BarChart` row stating its props (`label`, `items: BarChartItem[]`), that bars are decorative and labels/counts are text, and that the caller renders heading and caption.

---

## Tasks
- [ ] **Item type:** Add `BarChartItem` to `src/lib/components/types.ts`.
- [ ] **BarChart component (TDD):** Write `src/lib/components/BarChart.svelte.test.ts` covering order and text, proportional fill widths, zero row, all-zero and empty inputs, `aria-hidden` SVGs and the list's accessible name. Then implement `src/lib/components/BarChart.svelte` per the Technical Approach. Run the existing `tests/component-tokens.test.ts` alongside.
- [ ] **Docs:** Append a `BarChart` row to the Components table in `docs/ui.md` (append only; STR-021/022/023 also edit this file).
- [ ] **Gates:** `pnpm lint`, `pnpm type-check`, `pnpm test`, `pnpm build`.

---

## Considerations
- **Layout at 390px/1280px cannot be measured in jsdom.** This spec pins the layout structurally (wrapping label column, fixed-fraction bar, fixed count column). The real-layout check happens when the report screen exists: STR-022's e2e `checkScreen` (no horizontal scroll, axe, screenshots at 390px and 1280px) on a report with the "Adult gave a direction or correction" category covers it. The lead should make sure that check includes a chart with that label.
- **Do not re-sort or filter items.** The report shows every category, including zeros, in its own fixed order; the component must preserve that exactly.
- **No pixel sizes in the SVG.** Use the `viewBox` and percent-style user units with `preserveAspectRatio="none"`, so "The report on paper" can resize charts for two-per-row printing without fighting the component.
- **Svelte attribute on SVG:** `focusable="false"` keeps legacy browsers from tabbing into the SVG; harmless elsewhere.
- **`fill-*` utilities** are generated from the `--color-*` tokens in `src/app.css` by Tailwind v4; no theme change is needed.
- Test names describe behaviour (e.g. "omits the bar for a zero count but keeps its row"), never spec or story numbers.
