---
id: STR-031
title: Illustrated Instructions, part 1: setting up and recording
epic: EPIC-008
status: specced
priority: medium
created: 2026-12-01
---

## Goal

The Illustrated Instructions show the teacher where to click, with a real picture of each screen and callouts beside it. This story builds the illustrated page layout and the pages for everything before the report. The pictures are captured from the built app at every release, so they can never show a screen that no longer exists.

---

## Scope

### In
- **The illustrated page layout** in the guides' stylesheet. It is modelled on the original:
  - kicker "SAFE HANDS LOG";
  - page title and a one-line intro;
  - a cropped screenshot on one side;
  - callout boxes beside it, each with a numbered or titled heading and short text, joined to the spot they explain by a connector line or arrow;
  - an optional tinted help box at the bottom;
  - the footnote "Illustration based on the Safe Hands Log screens. The example uses a pretend student."
- **Callouts are HTML positioned over or beside the image,** never drawn into it.
- **Pages, one per screen or task:**
  - **Meet the Students screen:** add a student, the row actions (Record an episode, Report, More), Restore.
  - **The student's page:** the episode table, Edit, and where Report, Staff recording sheet and the management actions are.
  - **Record an episode,** at phone width: the three questions one at a time, Hit / Used a skill and the skill dialog, Change time, Save, and the Saved confirmation. The original's guidance on "What happened just before?" is kept: record the peer interaction, and when to choose "Adult gave a direction or correction".
  - **Skills:** one to four skills, suggested wording, and saving.
  - **Print a staff recording sheet:** the description, Save, Print staff sheet, and the "Taking the sheet with you?" box.
  - **Download and restore:** Download log for Excel (.csv), "Where did the file go?" (from the original), and Restore on another device. Also deleting a student, which offers a download first.
- **Screen-list entries** for every pictured screen, using the Student A fixture. **Label marks** on every on-screen label named in page text or callouts.

### Out
- Report and print pages (STR-032).
- Any picture not captured from the built app.
- App changes. An app label that would confuse the persona is raised to the lead.

---

## Acceptance Criteria

- [ ] `pnpm release` produces the Illustrated Instructions with the six pages above, in that order, each on its own letter page.
- [ ] Every screenshot is captured during that release from the built app (STR-027's screen list), with the Student A fixture. No image file under `guides/` is committed.
- [ ] Each callout's connector points at the element it describes. The callout's position comes from the captured element's bounding box, not from fixed coordinates typed into the guide. If a pictured element moves in the app, the connector follows it in the next release.
- [ ] Recording is pictured at 390 px wide. The students list, student page, skills, staff sheet and download pages are pictured at 1280 px, cropped to the relevant region.
- [ ] Callout and page text carries over the original's wording where the rebuilt app keeps the behavior. It is written new only where the screen is new: the students list and the student page.
- [ ] Every on-screen label named in page text or callouts is marked, and the label-conformance e2e passes for all of them.
- [ ] The pages print legibly in black and white. Callout borders and connectors stay visible without colour.

---

## Context & Decisions

- **Pictures are never hand-made** (EPIC-008). This story must not commit screenshots.
- **One page per current screen or task** (EPIC-008). The original's five pages were organized around its one long page: Log screen, manage, staff sheet, open log, open report. The rebuild's screens replace that structure.
- **Form factor** (EPIC-008). The Record screen is shown at phone width, where it asks one question at a time; that is the arrangement a teacher uses in the moment. Everything else is shown at computer width.
- **Connectors track the element's captured position** (story-level decision). Hand-typed coordinates would drift silently when a screen changes, defeating the reason pictures are re-captured.
- **The original's visual language for callouts** (cream boxes with a rust border and arrows) is a starting point. It is restyled in the app's palette, under one product, one look.

---

## Dependencies

- **Depends on:** STR-027 (pipeline, screen list, label marks).
- **Blocks:** STR-032 (reuses the illustrated page layout).

---

## Notes

- **Read in full:** `reference/Safe-Hands-Illustrated-Instructions.pdf` (five pages). Its pages 1–4 supply the wording to carry over.
- **Capturing the skill dialog, or a phone step after earlier choices,** needs setup steps in the screen-list entry: tap the setting, tap the just-before choice, tap "Used a skill". Put these in the screen list so conformance checks the same state.
- **The Record screen's phone steps** are described in `docs/ui.md` ("Record screen"); only the current step's group renders below 48rem.
