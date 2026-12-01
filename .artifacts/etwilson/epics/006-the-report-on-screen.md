---
id: EPIC-006
title: The report on screen
status: ready
created: 2026-12-01
---

## Goal
Raw entries do not tell a family or school team what a student is learning, where it is already working, or what to try next. This epic builds the original's report for one student over a chosen date range, from that student's data on the device, and shows it on screen. It has the original's full family-facing content, order and wording. It also shows the teacher-only finding and "What to try next week" suggestion, clearly marked as on screen only. A sample report from pretend data is available before any real data exists (O1).

The theme "A report a family can act on" is split in two. This epic decides and renders the report's content. A second epic, "The report on paper", gets that same content onto paper: print CSS, teacher comments, the appendix option, the standalone printable copy, print help and letter-page proofs. That epic does not re-decide content.

---

## Scope In
- **Report rules as plain TypeScript in `src/lib/domain/`**, ported from `reference/No-Hitting-Report.html`, with no Svelte imports:
  - Date-range filtering.
  - Outcome classification and the four counts.
  - The teacher-only finding and the "What to try next week" suggestion (`findings`).
  - The three-part chart text: the result caption, the purpose sentence, and the guidance shown only when its condition holds.
  - Time-of-day groups.
  - The skills section: heading, teaching list, the where-and-when table, the effort sentences, the practice sentence, and the no-attempts sentence.
  - The setting × just-before table.
  - The individual-entries rows.
- **Report screen** at `#/students/<id>/report`, for one student:
  - Optional first and last name.
  - From and Through dates, and "Show all dates".
  - The full report, rendered on screen.
  - It redirects for an unknown student id, as other student routes do.
- **Sample report** at `#/sample-report`: the same screen and report built from the original's pretend data, never stored.
- **Entry points:**
  - A "Report" direct action on each Students row, beside "Record an episode", in the existing `directActions` slot.
  - A "Report" link in the Student page's links area.
  - A link to the sample report in the empty Students screen.
- **Charts** as hand-rolled inline SVG built from the app's design tokens.
- **Proof:**
  - Example-based unit tests of every rule branch.
  - Component tests of the screen.
  - Playwright e2e of the entry points, the date range, the names and the sample.
  - Screenshots and axe-core checks at 390px and 1280px.

## Scope Out
These belong to "The report on paper":
- Print CSS and the Print report button.
- Teacher comments and the include-comments option.
- The include-individual-entries-in-print option and the appendix heading.
- "Save printable copy" and its standalone file.
- The print help messages.
- Letter-page proofs.

Also out:
- Opening a CSV directly on the report screen. A log from another device is restored first, from the Students screen (design brief).
- The sample report anywhere except the empty Students screen.
- Storing anything the report screen collects, such as the date range or names.
- The storage statement on this screen. No data is entered here.
- Any change to the CSV format or the stored model.

---

## Key Decisions
- **Content, order and wording are the original's, all on screen.** The report reads top to bottom:
  1. The summary, headed "<full name> · Summary". It has:
     - the date-range line;
     - the fixed explanatory paragraph;
     - the teacher-only finding;
     - the four counts: Logged episodes, Hit only, Used a skill without hitting, Hit and also tried a skill.
  2. The skills section, when it applies.
  3. "What to try next week" (teacher-only).
  4. The note "A zero means no episodes were logged for that category. The log reflects what people noticed and recorded."
  5. Four charts, each with its caption, purpose and conditional guidance:
     - Day of the week
     - Time of day
     - Setting or activity
     - What happened just before
  6. "Setting and what happened just before". Columns: Setting, What happened just before, Hit only, Skill only, Both, Total. Rows are sorted by total, highest first.
  7. "Individual entries". Columns: Date, Day, Time, Setting, What happened just before, Outcome, Replacement skill.

  Both tables are collapsible sections, closed by default, as in the original. All sentences, headings and labels are the original's strings, with "incident" changed to "episode" wherever it appears.
- **Teacher-only content is visibly marked.** The finding and "What to try next week" stay where the original puts them. Each is styled distinctly and labelled "Only you see this. It is not part of the report families receive." That label and the styling are the only additions to the report's wording. The paper epic relies on both blocks having a single shared marker it can exclude.
- **The findings/suggestion rules are pinned by example tests.** There is one test per branch of the original's `findings`, and its expected string is derived from the original's rule for that branch. The branches:
  - no hitting at all;
  - no single recurring situation, either because the top situation has fewer than two hitting episodes or because two situations tie for top;
  - a single top skill used without hitting in the priority situation;
  - several skills used without hitting there;
  - skills attempted during hitting episodes when the just-before choice is not Unknown, with one top attempted skill and with tied top skills;
  - "Waiting for a turn";
  - "Lost a game or turn";
  - "Unknown";
  - the fallback.

  The recess/lunch wording ("before the next recess") versus the activity wording is covered too. The chart captions and their guidance conditions get the same example-based treatment:
  - every day of the week tied, versus some days tied;
  - a single episode;
  - tied leaders;
  - Unknown counted separately in the just-before caption.
- **Category orders are the report's own constants.** Days run Monday to Sunday. Times of day use the original's six groups: "Before 9 a.m." to "1 p.m. or later", by clock hour. Settings follow the original's order. Just-before choices follow the report's order, with "Adult gave a direction or correction" *before* "Unknown". That is a report-domain constant, not `JUST_BEFORE_CODES`, whose order differs. Every chart shows every category, including those with zero episodes.
- **Data source and mapping.**
  - The report reads the student from the current student-log snapshot, so a change made in another window re-renders it.
  - The teaching list is the student's current skills.
  - An episode's skill is the wording it was recorded with. A renamed or removed skill appears in the table under its recorded wording, and the current skill shows under "No attempts…", as the Teacher Guide describes.
  - Episodes are ordered oldest first for the report's computations and for the entries table, as in the original.
- **Dates and times are localized** with the app's existing formatter conventions, both in the date-range line and in the entries table. Date-range comparison still runs on local calendar dates.
- **Names.**
  - First and last name are optional and start empty each time the screen opens.
  - The summary heading uses the full name if one is given, otherwise the student's label.
  - Sentences that name the student use the first name if given, otherwise the label. Those are the skills heading and the effort sentences.
  - Names are never written to storage, the URL hash, a filename or any log.
- **Date range.**
  - The range opens as the student's first through last episode date and resets each time the screen opens.
  - "Show all dates" restores that range.
  - An empty range shows the original's messages: "No entries in this date range", or "Choose an end date on or after the start date" when From is after Through.
- **A student with no episodes** still has the "Report" entry points. The screen shows "No episodes have been recorded for <label> yet." with a "Record an episode" action, and no controls.
- **Sample report.**
  - It uses the original's pretend data verbatim:
    - the eight entries from 16–20 November 2026, with their times, settings, just-before choices, hits and skills;
    - the label "Pretend student";
    - the skills Ask for help, Walk away and Ask for a break.
  - A status line reads "Showing a pretend log."
  - It has the same controls and rendering as a real report, and nothing about it is stored.
  - It is linked only from the empty Students screen. Back returns there.
- **Charts are hand-rolled inline SVG.** No charting library. The labels and counts are real text: a screen reader reads each category and its count, and the bars themselves are decorative. Every chart's bars are scaled to that chart's largest count, as in the original.
- **The screen is restyled into the app's identity**, restrained, and comfortable at 390px and 1280px. On a phone the counts may wrap to two by two, as the original does under 480px. The original's navy and cream are not carried over.
- **Entry-point wording:** "Report" on each Students row beside "Record an episode", and "Report" in the Student page's links area.
