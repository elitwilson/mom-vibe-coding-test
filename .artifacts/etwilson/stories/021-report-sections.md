---
id: STR-021
title: Report sections
epic: EPIC-006
status: specced
priority: high
created: 2026-12-01
---

## Goal

Presentational components that each render one section of the report from domain output, in the original's wording, with the teacher-only content clearly marked. The report screen (STR-022) composes them, and "The report on paper" later prints them without re-deciding content.

---

## Scope

### In

Each of the following is its own component file under a report folder (for example `src/lib/screens/report/`), with component tests:

- **Summary section:**
  - the heading "<full name> · Summary";
  - the date-range line "<from> through <through>";
  - the fixed explanatory paragraph;
  - the teacher-only finding;
  - the four counts.
- **Skills section:** heading, teaching list, the where-and-when table, effort sentences, practice sentence and no-attempts sentence.
- **Teacher-only block:** the shared wrapper and label used for the finding and for "What to try next week".
- **"What to try next week" section:** inside the teacher-only block.
- **Chart note:** "A zero means no episodes were logged for that category. The log reflects what people noticed and recorded."
- **Chart block:** heading, STR-020 chart, result caption, purpose and conditional guidance. Used four times.
- **"Setting and what happened just before":** a collapsible table, closed by default.
- **"Individual entries":** a collapsible table, closed by default.

### Out
- Composing the sections in order, the controls, the route and the entry points. Those are STR-022.
- Print CSS, teacher comments and the appendix. Those belong to "The report on paper".
- Computing anything. The components render domain output from STR-018 and STR-019 and do no counting themselves.

---

## Acceptance Criteria

- [ ] **Summary.** The heading is "<full name> · Summary" (the full name is passed in) and is followed by the date-range line with localized dates. Then comes the paragraph: "This report summarizes the episodes entered in the Safe Hands Log during the dates shown. It shows when episodes were recorded, what the student was doing, and what happened just before. It also shows how the student responded in challenging situations, including times they used a skill instead of hitting and times they hit and also tried a skill. Seeing where the student is already using these skills helps everyone working with them build on that progress and reduce hitting." Then the finding, inside the teacher-only block. Then the four counts, each a number with its label, in the order Logged episodes, Hit only, Used a skill without hitting, Hit and also tried a skill.
- [ ] **Counts layout.** The counts show four across on a computer and two by two at phone width.
- [ ] **Teacher-only block.**
  - It wraps the finding and the "What to try next week" section.
  - It is visibly distinct from the family-facing content.
  - It carries the label "Only you see this. It is not part of the report families receive."
  - Both uses share one marker (a single attribute or class) that a print rule or a document clone can select to exclude them.
- [ ] **"What to try next week"** is a section with that heading and the suggestion text.
- [ ] **Skills section.**
  - Columns: Skill, Where and when, Used without hitting, Hit and also tried the skill.
  - It renders only the parts the domain says are present. The table and the effort and practice sentences appear only when skills were observed. The no-attempts sentence appears only when it applies.
- [ ] **Chart block.**
  - Headings, one per chart: "Day of the week", "Time of day", "Setting or activity", "What happened just before".
  - The result caption is emphasised, as in the original, followed by the purpose sentence.
  - The guidance sentence renders only when the domain says to show it.
- [ ] **"Setting and what happened just before" table.** Columns: Setting, What happened just before, Hit only, Skill only, Both, Total.
- [ ] **"Individual entries" table.** Columns: Date, Day, Time, Setting, What happened just before, Outcome, Replacement skill.
- [ ] **Both tables** are collapsible, closed by default, and opened by a summary carrying the section title. They have proper column headers and stay usable at 390px.
- [ ] All headings and fixed sentences are the original's strings, with "incident" changed to "episode".
- [ ] Sections use the app's tokens and shared table and heading styles, and read as one restrained document.
- [ ] Each component has component tests asserting its content from given domain output, including the conditional parts appearing and not appearing.

---

## Context & Decisions

- **One component per section, each in its own file.** This is the lead's split. It keeps the screen story (STR-022) a thin composition, and lets the paper epic target sections individually.
- **The teacher-only marker is a contract for the paper epic.** In the original, `.next` and `.teacher-finding` were hidden in print and removed from the saved copy. Here one shared marker covers both blocks. Name it in `docs/ui.md` so "The report on paper" can rely on it.
- **The finding stays inside the summary, between the paragraph and the counts.** "What to try next week" stays after the skills section. That is where the original places them, and the epic keeps their positions.
- **The collapsible tables are closed by default,** as in the original's `<details>`. Use `<details>`/`<summary>` or an equivalent accessible disclosure.
- **On a phone, wide tables** may scroll horizontally inside their own container, as the original's `.scroll` did, or use `ResponsiveList`. The architect chooses, as long as no horizontal page scroll is introduced.
- **The original's navy and cream are not carried over.** Use the app's identity, restrained (design brief).

---

## Dependencies

- **Depends on:**
  - STR-018 (figures, chart text, table rows).
  - STR-019 (finding, suggestion, skills section).
  - STR-020 (bar chart).
- **Blocks:** STR-022 (composes these sections).

---

## Notes

- Source markup and text: `render()`, `skillsSection()`, `graph()` and `reportTable()` in `reference/No-Hitting-Report.html` (lines 310–452).
- **Shared files:**
  - new files under the report folder;
  - an addition to `docs/ui.md`: the teacher-only marker and the section components.
- STR-020 and STR-022 also append to `docs/ui.md`.
