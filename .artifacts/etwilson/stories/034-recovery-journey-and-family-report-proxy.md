---
id: STR-034
title: Recovery journey and family-report proxy
epic: EPIC-009
status: specced
priority: high
created: 2026-12-01
---

## Goal

Make two vision success measures observable by test. A teacher who loses browser data gets every student back from their downloaded CSVs. The printed family report states the student's skills and where and when each was used.

---

## Scope

### In
- **New e2e for the lost-data recovery journey**, against the built file:
  1. Set up several students (at least three), with:
     - different skills, including a renamed skill that older episodes still carry;
     - an edited episode description;
     - several episodes each, including one student with zero episodes;
     - text that needs CSV escaping (a quote, a comma, a leading `=`).
  2. Download each student's CSV through the UI.
  3. Clear browser storage for the origin and reload.
  4. Restore each file through the UI's Restore control.
  5. Assert every student's label, skills, episode description and episodes (date, time, setting, just-before, hit, skill wording) match what existed before the wipe.
- **New PDF-text check of the printed family report**, using the existing `pdfjs-dist` print-proof approach. For a student with recorded skill use, the family PDF contains:
  - the skills heading ("Skills <name> is working on" or the singular form);
  - each saved skill's name;
  - the "Where and when" column with the setting and time-of-day entries for each recorded skill.

### Out
- Changes to restore, CSV or report behavior. This story is test only. If either test exposes a defect, report it to the lead as a fix story rather than changing the behavior here.
- Restoring from the original's CSV format.
- Any simulated family reader.

---

## Acceptance Criteria

- [ ] An e2e downloads several students' CSVs, clears storage, reloads, restores every file, and passes only when every label, skill list, episode description and episode matches the pre-wipe state.
- [ ] The journey includes a student with zero episodes, a renamed skill still carried by older episodes, and text needing CSV escaping.
- [ ] A PDF-text test of the printed family report passes only when it contains the skills heading, every saved skill name, and the where-and-when entries for each recorded skill.
- [ ] Both tests run in `pnpm test:e2e` and pass.

---

## Context & Decisions

- **These are the honest automatic observations for two success measures.** The family measure stays "needs a human" in the inventory, with this check named as its proxy.
- Clear storage the way losing browser data would: wipe localStorage for the file origin and reload. Do not delete records through the app.
- The comparison covers everything restore promises to bring back: the vision says a CSV the app produced must restore completely.

---

## Dependencies

- **Depends on:** none
- **Blocks:** STR-038, which cites these tests in the success-measures section

---

## Notes

- Existing patterns:
  - `e2e/download-and-restore.e2e.ts` for single download and restore, and for reading saved downloads;
  - `e2e/report-print.e2e.ts` for producing a PDF and reading its text with `pdfjs-dist`;
  - `e2e/support/` for shared helpers.
- The skills table caption is "Where and when each skill was recorded", visually hidden. The column header is "Where and when".
