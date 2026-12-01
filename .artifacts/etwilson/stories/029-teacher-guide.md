---
id: STR-029
title: Teacher Guide
epic: EPIC-008
status: specced
priority: medium
created: 2026-12-01
---

## Goal

The Teacher Guide's advice is the original author's domain expertise: what to record, working with other staff, and using the report at a meeting. This story carries that advice into the rebuild, with every reference to the app's screens and controls updated to match.

---

## Scope

### In
- **The Teacher Guide content** in `guides/`, with the original's sections in order:
  - **Intro:** what each guide is for.
  - **Choose how to record episodes:** computer or clipboard; phone.
  - **Agree on what counts as one episode:** Record hitting; Record skill use.
  - **Work with other staff:** choose a skill the student can use in the moment; hand off the staff recording sheet; enter paper observations later.
  - **Using the report at a family or team meeting:** read the report in context; start with the skill and agree on one next step.
- **Updated app references.** Each names where the control now lives. Examples:
  - "What counts as one episode?" is on the student's Staff recording sheet screen;
  - "the data-entry page" becomes the Record an episode screen;
  - Change time;
  - Unknown;
  - Teacher comments;
  - Individual entries;
  - Setting and what happened just before on the report screen.
- **Label marks** on every on-screen label named, and screen-list entries for the screens referenced.

### Out
- Changing the guidance itself: definitions, examples, meeting scripts, "Student said" advice.
- Screenshots or callouts.
- App changes. An app label that would confuse the persona is raised to the lead.

---

## Acceptance Criteria

- [ ] `pnpm release` prints the Teacher Guide on letter pages in the guides' shared style, with a running footer giving the guide name and page number, as in the original.
- [ ] Every section and paragraph of the original Teacher Guide is present, in order. Wording is unchanged except:
  - app references are updated to the rebuilt app's screens and labels;
  - "incident" becomes "episode";
  - the "Phone" paragraph reflects that the report is shown on the same phone from the app itself.
- [ ] Every on-screen label named is marked, and the label-conformance e2e passes for all of them. This includes Teacher comments and the individual-entries control, which exist once STR-024 and STR-025 are built.
- [ ] Nothing in the guide describes the original's layout: "Logging for", collapsed sections, a separate report page, or opening a CSV in the report.

---

## Context & Decisions

- **Guidance carries over; only app references change** (EPIC-008 Scope Out: changing what the original guides advise).
- **Report terms must match the built report.** The original guide uses "Include incident details in print" and "Individual entries". Name whatever label STR-024 shipped for the appendix control. If the original's wording and the app's label disagree, the app's label wins in the guide, because it is the one the teacher will see.
- **"Enter paper observations later"** maps to the Record screen with Change time. There is no batch entry (lead-decisions, "Recording without the app").

---

## Dependencies

- **Depends on:** STR-027 (pipeline and label marks); STR-024 (print report: the individual-entries control) and STR-025 (Teacher comments). Their labels must exist for conformance to pass.
- **Blocks:** none.

---

## Notes

- **Read in full:** `reference/Safe-Hands-Teacher-Guide.pdf` (three pages).
- **The meeting script uses "John"** as an example name. Keep it: it is guide prose, not stored data.
