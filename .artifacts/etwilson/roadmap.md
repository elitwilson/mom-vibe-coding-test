---
reviewed: 2026-11-30
---

# Roadmap: Safe Hands Log

> Direction, not a schedule. Themes are problems to solve, not features to build. Drafted and revised with `/roadmap`; links are added as work starts. Shipped and dropped themes come off — the work record is the history.

This period covers the whole vision: the complete rebuild of the original version in `reference/`, for all three personas.

## Objectives
What the product is pursuing in this period. Every theme below names one.

- **O1** — A teacher can do everything in the rebuilt app that they could in the original.
- **O2** — The product is one HTML file that a teacher opens from a folder and uses, with nothing to install and no network.
- **O3** — A teacher who loses their browser data gets their students back.
- **O4** — The codebase is one a developer who has never seen it can change safely: typed, tested, conventionally structured.
- **O5** — A teacher gets from the downloaded file to a first report using only the guides.
- **O6** — The app flows like a designed product: a teacher always knows where they are, what belongs to which student, and what to do next, on a phone or a computer.

## Focus
What gets favored when choices conflict.

- **Her substance, our structure.** The original in `reference/` is the authority for what the product does, its rules, and its wording. `docs/design-brief.md` is the authority for how the app is organized and how it looks. Where the two disagree about structure or appearance, the brief wins.
- **Nothing the original does is lost in the reorganization.** A capability may move; it may not disappear.
- **Lean into the report.** Its content, order, and wording are the original's strongest work and are preserved.
- **Data safety is never traded away** for convenience or simplicity.
- **No decision waits on a person.** When nothing settles a question: for behavior, choose the option closest to the original; for structure and appearance, choose what a conventional, well-designed web app would do. Record why.

---

## Now
Committed. Work has started, or it is the next thing to start.

### The one file
- **Problem:** Nothing yet turns the vision's stack into a single HTML file that opens offline from a folder, so no other work can be shown to meet the delivery constraint or be type-checked and tested.
- **Outcome:** Building the project produces one self-contained, minified HTML file that opens from `file://` with no network, and the project's type-check and tests run against a conventional structure that later work extends.
- **Objective:** O2, O4
- **Links:** none yet — next to start
- **Notes:** No prerequisites. Every other theme depends on this one.

## Next
Intended. Understood well enough to shape; no work yet.

### Records that survive
- **Problem:** Browser storage can vanish without warning, and a teacher has no way back to their students' records when it does.
- **Outcome:** Entries persist on the device between sessions; the teacher is told plainly when they are not being saved; a student's full log can be downloaded as a spreadsheet-safe CSV and restored completely from that file.
- **Objective:** O3
- **Notes:** Depends on The one file. The storage mechanism is undecided and is settled by the work, within the vision's constraint that browser storage is treated as losable and the CSV is the durable copy. Restore from CSV is the one capability the original does not have.

### A place for everything
- **Problem:** In the original, every task competes for attention on one page and the report lives in a separate file, so a teacher cannot tell where to start, where they are, or which student a control applies to — and the two halves do not look like one product.
- **Outcome:** The app opens on a list of students; a teacher adds, manages, and removes students and their skills there, and reaches everything else by choosing a student. Every screen shares one visual identity and works on a phone and a computer.
- **Objective:** O6, O1
- **Notes:** Depends on Records that survive. Establishes the navigation and the shared visual identity that every later theme builds its screens from, so it comes before them. Structure and appearance are decided in `docs/design-brief.md`.

### Recording in seconds
- **Problem:** A teacher supervising students has seconds to capture an episode — for the right student, with the skills that student is working on — and an entry made later or made wrong has to be correctable.
- **Outcome:** A teacher records an episode for a chosen student on a phone in a few taps without scrolling, sees that student's saved episodes, and can back-date, edit, or discard an entry without losing or mixing up anyone's records.
- **Objective:** O1, O6
- **Notes:** Depends on A place for everything.

### Recording without the app
- **Problem:** The adult with the student at recess or lunch is often not the teacher and does not have the app, so what they see goes unrecorded.
- **Outcome:** A teacher hands covering staff a one-page paper sheet for a specific student, carrying the same choices as the app and the team's own description of what counts as one episode, and enters what comes back.
- **Objective:** O1
- **Notes:** Depends on Recording in seconds.

### A report a family can act on
- **Problem:** Raw entries do not tell a family or school team what the student is learning, where it is already working, or what to try next — and the report has to reach the meeting on paper even when printing from the browser fails.
- **Outcome:** For one student and a chosen date range, from data on the device or a CSV brought from another device, the teacher gets a strengths-first report with plain-language patterns, a teacher-only finding and suggestion that families never receive, and a printed or standalone copy to share.
- **Objective:** O1
- **Notes:** Depends on Records that survive and A place for everything. The printed report's content, order, and wording, and the rules behind each finding and suggestion, carry over from the original.

### Starting alone
- **Problem:** A teacher with low technical comfort has no one to ask and only the guides to go on, and the original's guides describe an app that no longer matches.
- **Outcome:** The Quick Start, Teacher Guide, FAQ, and Illustrated Instructions describe the rebuilt app accurately, and a teacher who has never seen it reaches a first saved episode and a first report from them alone.
- **Objective:** O5
- **Notes:** Depends on every theme that changes what the teacher sees; comes after them. The originals exist only as PDFs with no source files. How the guides are authored, built to PDF, and illustrated is undecided and is settled by the work.

### Nothing missing
- **Problem:** A rebuild that reorganizes the app can silently drop a behavior, a rule, or a piece of wording, and nobody has checked the result against the original.
- **Outcome:** Every behavior of the original is accounted for in the rebuilt app — present where the design brief puts it, or changed for a recorded reason — and the vision's success measures can each be observed.
- **Objective:** O1
- **Notes:** Comes last; depends on all other themes.
