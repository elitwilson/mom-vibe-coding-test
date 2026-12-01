---
id: STR-023
title: Sample report
epic: EPIC-006
status: specced
priority: medium
created: 2026-12-01
---

## Goal

A teacher who has no students yet can see what the report looks like, from the original's pretend data. They learn what the app produces before recording anything.

---

## Scope

### In
- **The original's pretend student as a constant.** It is a `Student` built in code and never stored.
- **Route** `#/sample-report`, rendering the STR-022 report screen with the pretend student and the status line "Showing a pretend log."
- **A link to the sample report** in the empty Students screen.
- **Proof:** a component test and a Playwright e2e that opens the sample from the empty screen. It checks the sample's known numbers, checks that Back returns home, and checks that nothing was stored.

### Out
- A sample link anywhere other than the empty Students screen.
- Printing the sample. That comes with "The report on paper", which applies to this screen the same way.

---

## Acceptance Criteria

- [ ] The empty Students screen offers a link to the sample report, alongside "Add your first student".
- [ ] The sample report shows the status "Showing a pretend log." and the same controls and sections as a real report. The label is "Pretend student".
- [ ] The pretend data is exactly the original's:
  - Skills: "Ask for help", "Walk away", "Ask for a break".
  - The eight episodes, all November 2026:

    | Date | Time | Setting | Just before | Hit | Skill |
    |---|---|---|---|---|---|
    | 16 | 10:38 | Recess | Waiting for a turn | yes | — |
    | 16 | 11:42 | Lunch | Unknown | yes | — |
    | 17 | 10:44 | Recess | Waiting for a turn | no | Ask for help |
    | 19 | 09:16 | Independent work | Adult gave a direction or correction | yes | — |
    | 19 | 10:41 | Recess | Waiting for a turn | yes | Ask for help |
    | 19 | 10:49 | Recess | Waiting for a turn | yes | — |
    | 20 | 11:08 | Recess | Peer teased, bumped or crowded | yes | — |
    | 20 | 12:55 | Centers / free play | Peer took an item | no | Walk away |
- [ ] With all dates, the counts read: 8 logged episodes, 5 hit only, 2 used a skill without hitting, 1 hit and also tried a skill.
- [ ] The finding names "Recess · Waiting for a turn" with 3 logged episodes with hitting across 2 day(s), and "Ask for help" recorded without hitting in 1 episode(s).
- [ ] Back from the sample returns to the empty Students screen.
- [ ] After viewing the sample, stored data is unchanged and the Students screen is still empty.
- [ ] axe-core reports no violations on the sample report at 390px and 1280px.

---

## Context & Decisions

- **The data comes verbatim from the original** (`sample`, lines 469–482 of `reference/No-Hitting-Report.html`). That includes the fixed November 2026 dates, so the sample reads the same as the original's and the guides' illustrations.
- **The sample uses the same screen as a real report** (STR-022). The pretend `Student` is passed in, with the status line. There is no separate sample renderer.
- **It is never stored.** The pretend student must not enter the student log, storage, or a CSV. It has a fixed id that cannot collide with generated ids. The architect chooses it, for example `'sample'`.
- **The entry is only on the empty Students screen** (design brief, epic decision). The link's wording is the architect's, in the original's register; the original's button said "Try a pretend log".
- **The finding numbers above are worked from the original's rules** as a cross-check. If the ported rules disagree, the original's rules win.

---

## Dependencies

- **Depends on:** STR-022 (the report screen).
- **Blocks:** none.

---

## Notes

- **Shared files:**
  - `routes.ts` (a non-student route variant)
  - `App.svelte`
  - `StudentsScreen.svelte` (the empty state)
  - `docs/ui.md`

  All of these are edited after STR-022.
- The empty state's existing sentence and "Add your first student" button are in `src/lib/screens/StudentsScreen.svelte` (around line 116).
