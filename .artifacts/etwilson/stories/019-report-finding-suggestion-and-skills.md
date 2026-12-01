---
id: STR-019
title: Report finding, suggestion and skills section
epic: EPIC-006
status: specced
priority: high
created: 2026-12-01
---

## Goal

Port the original's teacher-only finding, "What to try next week" suggestion, and skills section into the domain, with every rule branch pinned by an example test. These are the report's most intricate rules and the part families and teachers act on.

---

## Scope

### In
- **The finding and suggestion pair** for the in-range episodes: the original's `findings`, every branch.
- **The skills section content** for the in-range episodes, the student's current skills and a display name:
  - the heading;
  - the teaching list;
  - the where-and-when rows;
  - the effort sentences;
  - the practice sentence;
  - the no-attempts sentence.
- Example-based unit tests, one per branch.

### Out
- Rendering and the teacher-only marker. Those are STR-021.
- Choosing the display name from the name fields. STR-022 passes the first name or the label.

---

## Acceptance Criteria

**Finding and suggestion.** The rules below are applied to the in-range episodes, oldest first. A *situation* is a setting/just-before pair. *Recurring* means the hit episodes grouped by situation, sorted by count descending, with ties in first-appearance order. The *priority* situation is the first of those.

- [ ] **No hit episodes at all.** Finding: "The selected dates show skill use without hitting in all <n> logged episodes." Suggestion: the original's "Next week, watch during an activity where the student has already used a skill. …" text.
- [ ] **No single recurring situation.** This applies when the priority situation has fewer than 2 episodes, or ties with the second. Finding: "The hitting entries show no single recurring situation above the others." Suggestion: the original's "Next week, choose one activity to watch, …" text.
- [ ] Otherwise, the finding's summary is "<Setting> · <Just before> appeared in <n> logged episodes with hitting, across <d> day(s)." Here d counts the distinct dates of the priority episodes. Then:
  - [ ] **A single top skill used without hitting** in the priority situation, with no tie for top. The summary is followed by ' “<skill>” was recorded without hitting in <k> episode(s) in that same situation.' Suggestion: 'Before the activity (<Setting>), remind the student of the skill you’ve been teaching: “<skill>.” …'.
  - [ ] **More than one skill used without hitting there, tied at the top.** The summary is followed by " Skills recorded without hitting in that situation include “A”, “B”." The skills are joined with ", " and listed in count order. Suggestion: "Choose one of the skills listed above. …".
  - [ ] **Skills attempted during the priority hitting episodes**, when the just-before choice is not Unknown. Finding: summary plus " The student also tried <names> during episodes that included hitting." The names are the skills tied for the highest attempt count, each in curly quotes, joined as an English list. Suggestion:
    - with one name: "Practice “<skill>” briefly <practice time>. …";
    - with several: "Practice one of the skills listed above briefly <practice time>. …".
  - [ ] **"Waiting for a turn"** (no skill branch applied). Finding: the summary alone. Suggestion: the original's turn-taking text, with the waiting preparation.
  - [ ] **"Lost a game or turn".** The same, with the lost-game preparation.
  - [ ] **"Unknown".** Finding: the summary alone. Suggestion: "During <setting lower-cased>, watch what happens just before an episode. …".
  - [ ] **Fallback.** Finding: the summary alone. Suggestion: "Choose one skill you already teach that fits what happened before the hitting, and practice it briefly <practice time>. …".
- [ ] Practice time is "before the next recess" or "before the next lunch" when the setting is Recess or Lunch. Otherwise it is "before the activity starts next time (<Setting>)".
- [ ] Every string matches the original's `findings` (lines 201–256 of `reference/No-Hitting-Report.html`) character for character, including curly quotes and apostrophes.

**Skills section.** *Observed* means the in-range episodes that have a skill.

- [ ] The heading is "Skill <name> is working on" with one current skill, and "Skills <name> is working on" with more than one.
- [ ] The teaching list is the current skills joined as an English list.
- [ ] When anything is observed:
  - [ ] **Rows.** One row per skill + setting + time-of-day group, in first-appearance order. Each row is: skill, "<Setting>, <time group>", the count used without hitting, and the count of hit-and-also-tried.
  - [ ] **Effort sentences.** "<name> used a skill without hitting in <N episode(s)>." when any were used without hitting. "<name> also tried a skill in <N episode(s)> where hitting occurred." when any were tried during hitting; the word "also" is dropped when there were none without hitting.
  - [ ] **Practice sentence.** "Each time a child tries a skill in a challenging situation, they get practice using it. If hitting also happens, the child still had a chance to practice the skill."
- [ ] When nothing is observed, there are no rows, no effort sentences and no practice sentence.
- [ ] **No-attempts sentence.** For current skills with no observed episode under that exact wording: "No attempts to use “A” and “B” were recorded during the dates shown." The skills are joined as an English list.
- [ ] A skill recorded under wording that is no longer a current skill appears in the rows under its recorded wording, and is not treated as a current skill.
- [ ] There is an example test for each finding/suggestion branch above (including both practice-time forms and the one-name versus tied-names forms), for each skills-section variation, and for the renamed-skill case.

---

## Context & Decisions

- **Pinned by examples.** Each test builds a small episode set that drives one branch and asserts the exact finding and suggestion strings. The expected text comes from reading the original's rule for that branch, never from running the new code. This is the lead's requirement.
- **Branch order is the original's.** The checks run in the original's sequence. For example, a situation whose just-before is "Waiting for a turn" but that has a successful skill takes the skill branch. Port the control flow faithfully, including its quirks:
  - The single-top-skill check compares the top count with the second skill's count, where an absent second skill is undefined.
  - The attempted-skills branch is skipped when the just-before choice is Unknown.
- **The app always has 1–4 current skills**, so the original's "Skills used during these dates" heading and its null section never occur. Do not port them.
- **The name is a parameter.** STR-022 passes the first name if entered, otherwise the label. The domain never sees the last name.
- **Plain TypeScript under `src/lib/domain/`**, in new files. Reuse STR-018's constants, time groups, outcome classification and episode ordering rather than duplicating them.

---

## Dependencies

- **Depends on:** STR-018 (category constants, time groups, outcome classification, ordering).
- **Blocks:** STR-021 (renders this output).

---

## Notes

- Source: `findings` (lines 201–256), `skillsSection` (363–391), `listFormat` (269) and `episodeCount` (270) in `reference/No-Hitting-Report.html`.
- `listFormat` is `Intl.ListFormat("en-US")` with the default conjunction style, so two items read "A and B" and three read "A, B, and C".
- The several-skills finding joins with ", " (not a list format); the attempted-skills finding uses the list format. Keep each as the original has it.
- **Shared files:** new report domain files only. Imports from STR-018's files; does not edit them.
