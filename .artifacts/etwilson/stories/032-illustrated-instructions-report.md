---
id: STR-032
title: Illustrated Instructions, part 2: the report and printing
epic: EPIC-008
status: specced
priority: medium
created: 2026-12-01
---

## Goal

This story completes the Illustrated Instructions with the pages that show a teacher how to open a student's report, choose what it covers, and get it onto paper or into a file. It replaces the original's "Open and print a report" page, which described a separate report file fed a CSV.

---

## Scope

### In
- **Pages, using STR-031's illustrated layout:**
  - **Open a student's report:** reaching Report from the students list or the student page, the optional first and last name, From / Through and Show all dates.
  - **Print or save the report:**
    - Print report, Save printable copy, and the help line after saving;
    - Include teacher comments, with its comments field;
    - the individual-entries option;
    - the "Want paper or a PDF?" box, kept from the original: choose a printer, or Save to PDF / Print to PDF.

  These may be one page or two. Whichever fits the callouts legibly on letter.
- **Screen-list entries** for the report screen in the states pictured (for example, comments included with text typed), using the Student A fixture. **Label marks** on every on-screen label named.

### Out
- Teacher-only content as a subject. The finding and suggestion may appear in a cropped picture of the screen but get no callouts, because the Teacher Guide covers reading the report.
- The sample report (the Quick Start covers it).
- App changes. An app label that would confuse the persona is raised to the lead.

---

## Acceptance Criteria

- [ ] `pnpm release` produces these pages after STR-031's pages, so the Illustrated Instructions end with the report.
- [ ] Every screenshot is captured during the release from the built app's report screen at 1280 px, with the Student A fixture. Callouts follow their elements' captured positions, as in STR-031.
- [ ] Callouts carry over the original's wording for each control the rebuild keeps: name fields, dates, Print report, Save printable copy, Include teacher comments, the individual-entries option, and "Want paper or a PDF?". They use the rebuilt app's labels where those differ.
- [ ] Every on-screen label named is marked, and the label-conformance e2e passes for all of them.
- [ ] Nothing on these pages tells the reader to open a CSV in the report.
- [ ] The pages print legibly in black and white.

---

## Context & Decisions

- **Depends on the paper epic being built** (EPIC-008 ordering). These pages picture Print report, Save printable copy, teacher comments and the individual-entries option, which STR-024–STR-026 add.
- **The app's labels win over the original's** where they differ, for example the original's "Include incident details in print". The teacher sees the app.
- **The report comes from the device's own data** (design brief). The original's "Choose the data file" callout is replaced by reaching the report from the student.

---

## Dependencies

- **Depends on:** STR-031 (illustrated page layout); STR-024 (Print report, individual entries), STR-025 (teacher comments) and STR-026 (Save printable copy) — the controls pictured must exist.
- **Blocks:** none.

---

## Notes

- **Read in full:** `reference/Safe-Hands-Illustrated-Instructions.pdf`. Page 5 supplies the wording to carry over.
- **Code to look at:** `docs/ui.md` ("Report screen", "Report sections") and the EPIC-007 story files (`.artifacts/etwilson/stories/024-…`, `025-…`, `026-…`) for the controls' final labels and behavior.
