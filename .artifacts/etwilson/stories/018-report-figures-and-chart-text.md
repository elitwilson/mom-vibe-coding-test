---
id: STR-018
title: Report figures and chart text
epic: EPIC-006
status: specced
priority: high
created: 2026-12-01
---

## Goal

Port the report's counting and chart-text rules from the original into plain TypeScript in the domain. Every number and sentence in the summary, the four charts and the two tables then comes from tested logic, not from a screen.

---

## Scope

### In
- **The report's category constants:**
  - Days, Monday to Sunday.
  - The six time-of-day groups.
  - Settings, in the original's order.
  - Just-before choices in the report's own order, with "Adult gave a direction or correction" before "Unknown".
- **The time-of-day group of an episode.**
- **The date range:**
  - Filtering episodes by an inclusive From/Through on the local date. An empty bound means unbounded.
  - The default range: the first through the last episode date.
  - The empty-range message.
- **Outcome classification** and the four summary counts.
- **Per-chart buckets.** Every category with its count, zeros included, in category order.
- **Chart text:** the result caption, the purpose sentence and the conditional guidance, for each of the four charts.
- **The "Setting and what happened just before" rows.**
- **The "Individual entries" rows**, with localized date and time.
- Example-based unit tests for every caption and guidance branch.

### Out
- The finding, the suggestion and the skills section. Those are STR-019.
- Any rendering. Charts are STR-020, sections STR-021.
- The summary's fixed explanatory paragraph and the chart note. They are static strings; the section that shows them owns them (STR-021).

---

## Acceptance Criteria

- [ ] Time-of-day groups are "Before 9 a.m.", "9–10 a.m.", "10–11 a.m.", "11 a.m.–noon", "Noon–1 p.m." and "1 p.m. or later". The group index is the clock hour minus 8, clamped to 0–5. So 08:59 is "Before 9 a.m.", 09:00 is "9–10 a.m." and 13:00 or later is "1 p.m. or later".
- [ ] The report's just-before order is:
  - Peer took an item
  - Waiting for a turn
  - Lost a game or turn
  - Peer teased, bumped or crowded
  - Other peer interaction
  - Adult gave a direction or correction
  - Unknown
- [ ] Filtering keeps episodes whose local date is on or after From and on or before Through. Either bound may be empty, meaning unbounded.
- [ ] With nothing in range, the message is "Choose an end date on or after the start date" when From is after Through, and "No entries in this date range" otherwise.
- [ ] An episode is classified as:
  - "Hit and also tried a skill" when it is a hit with a skill;
  - "Hit only" when it is a hit with no skill;
  - "Used a skill without hitting" otherwise.

  The counts are Logged episodes, Hit only, Used a skill without hitting, and Hit and also tried a skill.
- [ ] Each chart's buckets list every category in category order with its count, including zeros.
- [ ] The result caption follows the original's `graphCaption` exactly. Ranking uses only categories with episodes, ordered by count descending; ties keep the order in which each category first appears among the in-range episodes, oldest first. The cases are:
  - **Just-before chart:** For each known choice tied for the top count, "<choice> was recorded just before <N episode(s)>." When Unknown is present, the caption also says "What happened just before was unknown in <N episode(s)>." When only Unknown is present, the caption is just that note.
  - **Day chart, every day with episodes tied, more than one day:**
    - If exactly five days are tied and they are Monday to Friday: "<N episodes> were recorded each school day. No single day stood out." The verb is "was" when N is 1.
    - Otherwise: "<days joined as an English list> each had <N episode(s)> recorded. No single day stood out."
  - **One episode in range:** "One episode was recorded (<category>)."
  - **Tied leaders:** "<leaders joined as an English list> each had <N episode(s)> recorded."
  - **Otherwise:** "<category> had <n> of the <total> recorded episodes."
- [ ] "<N episode(s)>" means "1 episode" or "N episodes". Lists use English conjunction lists ("A, B, and C").
- [ ] Each chart's purpose sentence is the original's `graphPurpose` string, always shown.
- [ ] Guidance (the original's `graphGuidance`) is shown:
  - for the just-before chart, when some known choice has at least 2 episodes;
  - for the other charts, when the top count is at least 2 and strictly greater than the second-highest count.
- [ ] Each "Setting and what happened just before" row is: setting, just-before, Hit only, Skill only, Both, Total. There is one row per setting/just-before pair present. Rows are ordered by total, descending; ties keep first-appearance order.
- [ ] Each "Individual entries" row is: date, weekday, time, setting, just-before, outcome, and skill ('' when none). Rows run oldest first. Date and time are localized, following the app's existing formatter conventions.
- [ ] Each caption branch above, each guidance condition, and the time-group boundaries have an example test. The expected strings in those tests come from the original's rules.

---

## Context & Decisions

- **Plain TypeScript under `src/lib/domain/`, no Svelte imports.** This is the layering rule, enforced by lint. Report modules go in new files. The architect chooses names, for example `report-categories.ts`, `report-figures.ts` and `report-charts.ts`.
- **Wording is the original's, verbatim.** That includes "a.m." and "p.m.", the en dashes, the curly apostrophes in the purpose and guidance strings, "episode(s)" pluralisation and the en-US list format. Source: `reference/No-Hitting-Report.html`:
  - `hours` (line 359)
  - `hourGroup` (360)
  - `outcome` (187)
  - `graphCaption` (271–297)
  - `graphPurpose` and `graphGuidance` (298–309)
  - the guidance condition (329–333)
  - the pairs table (428–431)
  - the entries table (447–448)
- **Tie order matters for exact strings.** The original builds groups in first-appearance order over the chronologically sorted entries, then stable-sorts by count. Reproduce that, or "Monday and Tuesday" can come out as "Tuesday and Monday".
- **The report's just-before order is its own constant.** `JUST_BEFORE_CODES` in `model.ts` puts Unknown before Adult; the report puts Adult before Unknown. Do not reorder `JUST_BEFORE_CODES`, because the Record screen and staff sheet use it. Labels still come from `SETTING_LABELS` and `JUST_BEFORE_LABELS`.
- **Date and time come from `Episode.localDateTime`** (`YYYY-MM-DDTHH:MM`, wall-clock, no zone). The date is its first 10 characters and the time is characters 11–16. The weekday is computed from the calendar date with no time-zone shift. Use the trick `formatLocalDateTime` uses (format as UTC).
- **Day and weekday names are en-US** ("Monday"), as the chart categories and the original are. Localized formatting applies to how dates and times are displayed, not to category names.
- **Episodes are sorted oldest first** for every computation, as in the original.
- **Every category is always present**, including zero counts. The original also appended unexpected labels; the app's codes are closed sets, so none occur.

---

## Dependencies

- **Depends on:** none.
- **Blocks:**
  - STR-019 (uses the category constants, time groups, outcome classification and range filter).
  - STR-021 (renders this output).

---

## Notes

- `outcomeText` in `src/lib/domain/episode-text.ts` uses the Record screen's wording ("Hit + used skill: …"). It is not the report's outcome wording; keep them separate.
- The existing `formatLocalDateTime` (`student-summary.ts`) formats date and time together. The entries table needs them separately, so add separate date and time helpers next to it or in the report module, with the same conventions (medium date, short time, UTC trick).
- **Shared files:** new report domain files only. STR-019 adds its own files and imports this story's constants.
