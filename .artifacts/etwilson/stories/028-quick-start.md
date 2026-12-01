---
id: STR-028
title: Quick Start guide
epic: EPIC-008
status: specced
priority: high
created: 2026-12-01
---

## Goal

A teacher who has never seen the app takes the zip they were given and reaches a first saved episode and a first report, using only this one page. This is the vision's success measure for the guides. A walkthrough e2e proves the steps work as written.

---

## Scope

### In
- **The Quick Start content** in `guides/`, on one letter page, with sections in the original's order:
  - **Intro lines:** the original's two lead paragraphs, updated:
    - the staff recording sheet for clipboard use;
    - logging on a phone is optional, with a pointer to the FAQ;
    - try it with one pretend episode first.
  - **Set it up once:**
    - find `Safe-Hands-Log.zip` in Downloads, written for someone unsure where Downloads is;
    - extract it (Extract All on Windows; double-click on a Mac);
    - keep the zip as a clean master copy;
    - move the `Safe Hands Log` folder to Documents or where the school keeps student records;
    - double-click `Safe-Hands-Log.html` to open it.
  - **Record an episode:**
    - add the first student with a short label such as *Student A*, and why a label rather than a name;
    - save their skills;
    - record an episode: what was happening, what happened just before, what the student did;
    - Change time for entries made later;
    - how to tell it saved.
  - **Keep a copy:**
    - Download log for Excel (.csv);
    - where the file went, and moving it into the `Safe Hands Log` folder;
    - the file is the copy that brings the student back if browser data is lost.
  - **When you want a report:** open the student's report from the students list or the student page; From and Through.
  - **Want to see a sample first?** See a sample report.
- **Label marks** on every on-screen label the page names, and screen-list entries for every screen it references.
- **Quick Start walkthrough e2e.** In `pnpm test:e2e`, starting from a fresh browser with no stored data, opened on the built file at 1280, it:
  1. follows the "Record an episode", "Keep a copy" and "When you want a report" steps in their written order;
  2. at each step, acts only on the labels that step marks;
  3. ends with a saved episode for Student A, a downloaded CSV, and the report on screen for Student A.
- **The two app strings deferred to this epic:**
  - the empty-state sentence on the Students screen;
  - the download-location message after a CSV download (`savedAsMessage`).

  Each is reworded only if it disagrees with how the Quick Start explains the same thing; otherwise it stays as is.

### Out
- Phone-specific steps, which go in the FAQ (STR-030).
- Screenshots or callouts. The original Quick Start has none.
- Printing the report, which is in the Teacher Guide, FAQ and Illustrated Instructions.
- Any other app text change. An app label that would confuse the persona is raised to the lead, not changed.

---

## Acceptance Criteria

- [ ] `pnpm release` prints the Quick Start as exactly one letter page, styled with the guides' shared stylesheet.
- [ ] The page has the sections listed above, in that order. Its wording carries over from the original Quick Start, changed only where the rebuilt app requires it:
  - "incident" becomes "episode";
  - one file instead of two;
  - choosing the student from the list instead of "Logging for";
  - the report comes from the app's own data rather than from opening a CSV.
- [ ] Set it up once:
  - names `Safe-Hands-Log.zip` and `Safe-Hands-Log.html` exactly;
  - tells the reader how to find Downloads on Windows and on a Mac;
  - says what extracting looks like on each.
- [ ] Every on-screen label the page names is marked, and the label-conformance e2e passes for it.
- [ ] The walkthrough e2e passes. It acts on the page's marked labels in their written order, from no stored data to a saved episode, a downloaded CSV and Student A's report on screen. It fails if a step's label cannot be found, or if the steps in written order do not reach the next state.
- [ ] If the empty-state sentence or the download-location message changes, the app's existing tests are updated to the new wording, and the lead-decisions entries that deferred them are cited in the spec's decisions.

---

## Context & Decisions

- **Success measure** (vision): a teacher who has never seen the app gets from the downloaded file to a first saved episode using only the Quick Start. The epic extends this to a first report.
- **Persona** (vision): low technical comfort; needs to be told where a downloaded file went and how to open it. The original Quick Start's hand-holding is the floor, not the ceiling (lead).
- **One page,** because the original is one page (lead: match the original's count).
- **Computer path only.** As in the original, phone use is a pointer to the FAQ.
- **"Keep a copy" replaces the original's download step** (lead decision). On one computer the rebuilt report needs no download, but the vision treats browser storage as losable and the CSV as the durable copy.
- **The walkthrough starts at the opened app.** The zip and extraction steps cannot be driven by a browser test; STR-027's zip read-back proves the zip holds what the setup steps describe.
- **App strings** (lead-decisions, "A place for everything" and spec 008): both the empty-state sentence and the download-location message were written by agents and explicitly deferred to the guides work to align.

---

## Dependencies

- **Depends on:** STR-027 (stylesheet, screen list, label marks, release).
- **Blocks:** none.

---

## Notes

- **Read in full:** `reference/No-Hitting-Quick-Start.pdf`.
- **Code to look at:**
  - `src/lib/browser/download.ts` (`savedAsMessage`) and the empty Students screen (`src/lib/screens/`) for the two strings.
  - `docs/ui.md` and the screens, for the labels the page must name.

  Examples include "Add your first student", the skills screen's save button, "Record an episode", "Change time", "Download log for Excel (.csv)", "Report" and "See a sample report". Verify every label against the built app; don't take these spellings from this note.
- **Recording at 1280 shows all three questions at once.** The walkthrough runs at 1280 because the Quick Start describes the computer path.
- **Fitting one page** may need tight but legible type. Never shrink content below the stylesheet's body size to force the count.
