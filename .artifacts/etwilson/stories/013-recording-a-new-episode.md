---
id: STR-013
title: Recording a new episode
epic: EPIC-004
status: specced
priority: high
created: 2026-11-30
---

## Goal

A teacher who has chosen a student records a new episode on a phone in a few taps, with no scrolling within a step, or on a computer with every question in view. This is the product's core task and the vision's headline success measure.

---

## Scope

### In
- **Route `#/students/<id>/record`**, with its `Route` variant, `parseHash` and `hrefFor` cases, and an `App.svelte` branch.
  - An unknown student id redirects home, as the existing student routes do.
  - Document title: "Record an episode for <label> – Safe Hands Log".
- **Record screen** for a new episode:
  - a page header with the student's label and a back link to the Student page
  - the three questions
  - on a phone, one question per step, with a summary and step indicator
  - on a computer, a multi-column layout with all three questions
  - the skill chooser dialog
  - the time line, with Change time and the "Episode date and time" field
  - Save episode and Clear episode
  - the result status line after saving, with a link back to the student
  - the storage status after the form
- **Entry points:**
  - "Record an episode" as a direct action on each home row, using `directActions` on `StudentRowActions`
  - "Record an episode" as the Student page's primary action, in the frame's `primaryAction` area
- **E2E coverage:**
  - the no-scroll assertion at 390×664
  - the tap-count assertion
  - screenshots and axe checks of each phone step, the desktop layout, and the skill dialog at 390px and 1280px

### Out
- Editing and deleting an episode, and the episode table (STR-014).
- The unsaved-episode guard and the browser leave prompt (STR-015). Until STR-015 ships, leaving discards the draft.
- Report and staff-sheet links.

---

## Acceptance Criteria

- [ ] **Entry points.** "Record an episode" on a home row and on the Student page both open `#/students/<id>/record` for that student.
- [ ] **Questions and choices.**
  - The screen asks "What was happening?" (the nine settings), "What happened just before?" (the seven just-before choices, with "Adult gave a direction or correction" set apart from the peer choices), and "What did the student do?" ("Hit" and "Used a skill").
  - All wording and order are the original's.
- [ ] **Stamping the time.**
  - Before any setting or just-before choice, the time line reads "Time fills in on your first tap" and there is no Change time button.
  - The first such choice shows the current time, formatted, and a "Change time" button.
- [ ] **Changing the time.** "Change time" reveals an "Episode date and time" field and becomes "Done". Changing the field updates the time line, and "Done" hides the field.
- [ ] **Save is enabled only when the episode is complete**, per STR-012's completeness rule. "Save episode" is otherwise disabled.
- [ ] **Skill chooser dialog.** "Used a skill" opens a dialog titled "Which skill did the student use?" that lists the student's current skills, with "Cancel".
  - Choosing a skill closes the dialog, shows the skill's name on the button, and sets the button's pressed state.
  - When a skill is chosen, the dialog also offers "Clear skill", which resets the button to "Used a skill", not pressed.
- [ ] **Clear episode** resets every answer, the skill, Hit and the time to the starting state, without confirmation.
- [ ] **After saving.**
  - The episode is added through `addEpisode`.
  - The form returns to the starting state, with the time unstamped and the phone on the first step.
  - The status line shows "Saved for <label> · <summary>", or the kept-for-session message when storage is not saving.
  - A link back to the student is visible. Recording another episode needs no navigation.
- [ ] **Phone steps (below 48rem):**
  - Only one question's choices are visible at a time.
  - Choosing a setting moves to the just-before step, and choosing a just-before answer moves to the outcome step.
  - The outcome step holds Hit, Used a skill, the time line and Save episode.
  - A summary and step indicator shows the answers chosen so far. Activating an earlier step returns to it with its answer still selected.
  - The browser's Back button leaves the screen; it does not step back through the questions.
- [ ] **No scrolling.** At a 390×664 viewport, each step's choices and its primary action are fully within the viewport without scrolling. For the first two steps the primary action is the choices themselves; for the outcome step it is Save episode.
- [ ] **Tap count.** In e2e at 390×664:
  - Hit only takes 4 taps: setting, just before, Hit, Save episode.
  - A skill only takes 5 taps: setting, just before, Used a skill, the skill, Save episode.
- [ ] **Computer (48rem and up).** All three questions are visible at once in a multi-column layout, at 1280px with no horizontal scrolling. Save episode, Clear episode and the time line are visible in the same view.
- [ ] **Storage status.** The storage statement appears after the form.
- [ ] **Accessibility.**
  - Every choice is a 44px target and is reachable and operable by keyboard.
  - Each question is a group labelled by its question text.
  - axe reports no violations on any phone step, the desktop layout, or the skill dialog.

---

## Context & Decisions

- **Use STR-012's domain pieces rather than re-implementing them:** the draft model, completeness, the time-stamp rule, the messages, and `addEpisode`.
- **Phone steps live on one route.** The steps are screen state, not separate routes or history entries, so Back leaves the screen (lead decision). The epic records why steps are needed: 9 + 7 choices plus the outcome controls at 44px targets do not fit 664px.
- **Moving between steps.** Only choosing a setting or a just-before answer advances. On the outcome step, Hit and Used a skill do not advance; Save does the work.
- **Choice controls.** The original uses visually hidden radio inputs inside label "choice" tiles. That keeps native radio-group semantics and keyboard behavior, and is a sound default. The architect may choose another accessible pattern.
- **Skill dialog.** Use the shared `Dialog` component; the skill list is the student's current skills only. Showing a recorded but no-longer-current skill is STR-014.
- **The 390×664 viewport** approximates an iPhone with Safari's toolbars showing (lead decision).
- **Results stay on the screen.** Same-screen results go in the screen's own `role="status"` line, not the `notices` store, per `docs/ui.md`.

---

## Dependencies

- **Depends on:** STR-012 (draft rules, `addEpisode`, messages)
- **Blocks:** STR-014 (extends the Record screen and routes), STR-015 (guards the Record screen)

---

## Notes

- **Files this story shares with later stories.** Declare them in `scope_files`. The stories run one after another, so no merge conflict is expected.
  - `src/lib/navigation/routes.ts` and `routes.test.ts` (STR-014 adds the edit route)
  - `src/App.svelte` (STR-014 adds the edit route branch)
  - `src/lib/screens/StudentScreen.svelte` (STR-014 fills the main content area with the table)
  - the new Record screen component(s) in `src/lib/screens/` (STR-014 adds edit mode; STR-015 adds the guard)
  - `docs/ui.md` (document the new route and screen)
- **Files only this story edits:** `src/lib/screens/StudentsScreen.svelte` (the `directActions` snippet) and `StudentRowActions.svelte` if it needs changes.
- **E2E:** add a new spec file under `e2e/`. Reuse `e2e/support` for screenshots and axe, and extend `e2e/layout.e2e.ts` only if its geometry checks need the new screen.
- **Size.** This is the epic's largest story. If the architect judges it too big for one run, the natural split is: (a) route, entry points and the desktop layout with save and clear; (b) phone steps with the no-scroll and tap-count proof. Say so in the spec rather than trimming the criteria.
