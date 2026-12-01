---
id: STR-033
title: Original behavior inventory
epic: EPIC-009
status: specced
priority: high
created: 2026-12-01
---

## Goal

Account for every behavior of the two original apps in the rebuild, with one recorded verdict each, so the owner can see that nothing was lost. It also shows the lead which gaps, if any, need fix stories.

---

## Scope

### In
- Write `docs/original-inventory.md`, organized as follows:
  - **Two tables:** `No-Hitting-Log.html` and `No-Hitting-Report.html`. Each row is one behavior or string group, with these columns:
    - **Behavior:** what the original does or says.
    - **Verdict:** one of `present`, `moved`, `changed-for-a-recorded-reason`, `missing`.
    - **In the rebuild:** a source location (`src/...` path, plus the component or function where useful). Leave it empty for `missing`.
    - **Reason:** for anything other than `present`, a pointer to `docs/design-brief.md` (section) or `.artifacts/etwilson/lead-decisions.md` (dated heading), or the reason in a sentence.
  - **A Success measures section** listing all six vision success measures. Each is marked `observed` with the test file that observes it, or `needs a human` with its nearest automatic proxy. Use these entries:
    - Everything a teacher could do → this inventory.
    - Phone in a few taps → `e2e/record-episode.e2e.ts`.
    - Quick Start alone → `e2e/quick-start-walkthrough.e2e.ts`.
    - Recovery from lost data → the recovery-journey e2e from STR-034.
    - Family understanding → needs a human; the proxy is STR-034's family-PDF text check.
    - Author finds nothing missing → needs a human; the proxy is this inventory.
  - **A short Already done section** recording that the idea-backlog entry about shell header alignment and storage-status placement was fixed by commit `aebd8ee`.
  - **A Missing section** listing each `missing` item in one sentence, as input to follow-up stories. If nothing is missing, it says so.
- **Audit depth, for both originals:**
  - every user-visible string, including the text of dialogs, statuses and the staff sheet, the standalone printable copy, and the CSV headers;
  - every rule and branch in the scripts:
    - findings and next-week branches;
    - chart caption, purpose and guidance conditions;
    - the outcome counts;
    - the date-range filter and its errors;
    - the hour buckets;
    - the skills-section rows, effort sentences and unobserved-skills sentence;
    - CSV cell escaping and the formula prefix;
    - label and skill validation;
    - storage read and write failure handling;
  - **an interaction pass over every control and flow**:
    - the skill dialog, including Clear skill and Cancel;
    - Hit plus a skill;
    - the time stamp on the first tap, and Change time / Done;
    - Save, Clear episode, edit, and Cancel edit;
    - the unsaved-draft guard;
    - add, delete and delete-with-download-first;
    - the skills form, including its suggestions and max lengths;
    - the staff sheet: Save description versus Print, and the per-print setting that is not saved;
    - CSV download contents and columns;
    - in the report:
      - opening a log and the sample;
      - the name fields;
      - From/Through and Show all dates;
      - Print report and its help text;
      - Include teacher comments and Include individual entries;
      - Save printable copy and what the copy strips out.
- Add a unit or component test for any rule marked `present` that no existing test covers, so every carried-over rule ends up tested.
- Add a lead-decisions entry for any difference that the design brief justifies but nothing records, so its verdict can be `changed-for-a-recorded-reason`.

### Out
- The four PDF guides; EPIC-008 owns them.
- Fixing anything marked `missing`. Those become separate stories drafted after this one.
- Tests for wording-only rows, or a test citation in every row.
- Changing code to revert a difference the brief or lead-decisions already justifies.

---

## Acceptance Criteria

- [ ] `docs/original-inventory.md` exists, with one table per original app and the columns above.
- [ ] Every user-visible string in both originals' markup and scripts appears in some row, as do every rule branch and every control or flow.
- [ ] Every row has exactly one of the four verdicts. Every non-`present` row has a reason or pointer that resolves to a real section or heading.
- [ ] Every `present` or `moved` row names a source location that exists in `src/`.
- [ ] The Success measures section lists all six measures. Each is marked `observed` with a named test or `needs a human` with a named proxy.
- [ ] The Already done and Missing sections exist. Missing either lists items or states that none were found.
- [ ] Every carried-over rule (findings, captions, counts, date range, hour buckets, skills section, CSV escaping and validation, label and skill validation) is covered by at least one test. Tests added here pass.
- [ ] Any new lead-decisions entries are dated and say which audited difference they record.

---

## Context & Decisions

- **Rows cite source locations, not tests.** The audit stays an audit. Tests are added only where a carried-over rule has none.
- **How differences are settled:**
  - Wording or structure differences that the brief justifies get a recorded reason, not a code change. Examples: "incident" → "episode"; the screens replacing the "Logging for" switcher and the owner lines ("Recording sheet for X", "Replacement skills for X"); the report reading restored data instead of opening a CSV.
  - Behavior differences with no recorded reason are `missing`.
- **First-pass evidence (lead, 2026-12-01):** a pass over about 85 distinctive strings found all of them in `src/`, either verbatim or changed for a recorded reason. Examples:
  - `episode-text.ts`, `report-findings.ts`, `report-charts.ts`, `report-skills.ts`, `report-text.ts`;
  - `StaffSheet.svelte`, `SkillsScreen.svelte`, `delete-student-messages.ts`, `restore-messages.ts`.

  The interaction pass has not been done.
- **Known recorded changes to cite:**
  - the "Skills used during these dates" fallback, not ported (lead-decisions, report story calls);
  - "Try a pretend log" → "See a sample report";
  - zero-episode download allowed;
  - "Safe Hands Log" filenames;
  - newest-first table;
  - localized dates;
  - the no-episodes report message;
  - the `previousEpisodeDescription` migration, dropped.
- No compatibility with the original's stored data or CSV format is required (vision), so the original's CSV reading in the report is judged against the rebuild's restore, not its format.

---

## Dependencies

- **Depends on:** none
- **Blocks:** STR-038, which verifies the inventory against the release build, and any fix stories drafted from its Missing section.

---

## Notes

- The originals are in `reference/` (read-only). Read the scripts in full; most rules are in `findings()`, `graphCaption()`, `skillsSection()`, `render()` and `printableDocument()` in the report, and in the submit, edit and delete handlers in the log.
- The original marks the adult-direction choice apart (`#adult`). The rebuild has `adultOptions` / `apartOptions` in `RecordScreen.svelte`.
- `docs/` currently holds `design-brief.md` and `ui.md`. The inventory is for the owner to read, so write it in plain language.
