---
id: STR-015
title: Unsaved-episode guard
epic: EPIC-004
status: specced
priority: high
created: 2026-11-30
---

## Goal

An unsaved episode is never lost silently: not by in-app navigation, not by the browser's Back button, and not by reloading or closing the tab. This replaces the original's "Save or clear the current incident before switching students" alert with a conventional choice to keep recording or discard.

---

## Scope

### In
- **Leave guard.** The Record screen, in both modes, registers a leave guard with the router while a draft is unsaved (new episode) or changed (edit). It unregisters when the draft ends or the screen unmounts.
- **Guard dialog** with "Keep recording" and "Discard episode".
- **Browser leave prompt.** A `beforeunload` handler is active only while a draft is unsaved or changed.
- **E2E coverage:** the guard on an in-app link, the browser Back button and the header back link; a screenshot and axe check of the dialog; the `beforeunload` prompt on reload.

### Out
- Guarding any other screen, such as Skills.
- Saving a draft automatically or restoring it after a reload.

---

## Acceptance Criteria

- [ ] **What triggers the dialog.**
  - With a new draft that is unsaved (per STR-012), activating any in-app navigation opens the guard dialog: the back link, a header link, or the browser's Back button.
  - With an edit draft that differs from its saved episode, the same happens.
  - With no unsaved or changed draft, navigation proceeds with no dialog.
- [ ] **The dialog itself.** It offers "Keep recording", which has initial focus, and "Discard episode".
- [ ] **Keep recording** closes the dialog. The teacher stays on the Record screen with every answer, the skill, Hit, the time and the current phone step unchanged. The URL still shows the Record screen's route.
- [ ] **Discard episode** closes the dialog and completes the navigation the teacher started. Nothing is written to the log.
- [ ] **Escape** closes the dialog as Keep recording does.
- [ ] **When the guard stops applying.** After Save episode, Save changes, Clear episode, Cancel edit, or a successful delete, navigation proceeds without the dialog.
- [ ] **Browser leave prompt.** While a draft is unsaved or changed, reloading or closing the tab triggers the browser's own leave prompt (`beforeunload` with `preventDefault`). With no such draft, it does not.
- [ ] **Accessibility.** axe reports no violations on the guard dialog at 390px and 1280px.

---

## Context & Decisions

- **The router already supports this.** `registerLeaveGuard` in `src/lib/navigation/router.ts` accepts an async guard (`(to) => boolean | Promise<boolean>`). A guard that resolves after the teacher answers the dialog fits as it is. For hash changes (Back), the router already rewrites the URL to the current route while the guard decides. Nothing in the router should need to change. If it does, the change belongs in this story, with tests.
- **Dialog wording.** "Keep recording" and "Discard episode" are the lead's decision. The dialog's title and body are new and the architect fixes them (for example, title "Discard this episode?" and a one-line body saying it has not been saved). Keep them in the original's plain register.
- **Escape follows the shared `Dialog`,** which closes on Escape. Escape must mean Keep recording, never discard.
- **Draft state comes from STR-012's rules.** This story adds no new definition of "unsaved".
- **What browsers show.** Browsers show their own generic text for `beforeunload`; custom text is not possible and is not attempted.

---

## Dependencies

- **Depends on:** STR-012 (unsaved/changed rules), STR-013 (Record screen, new mode), STR-014 (edit mode, Cancel edit, delete)
- **Blocks:** none

---

## Notes

- **Files this story shares with other stories.** Declare them in `scope_files`.
  - the Record screen component(s) created in STR-013 and extended in STR-014
  - `src/lib/navigation/router.ts`, only if a router change proves necessary (see above)
- **Delete inside the guard.** A delete navigates away after removing the episode, and the leave guard must not intercept it. Unregister the guard, or mark the draft ended, before navigating. Saving an edit and Cancel edit need the same treatment.
- **Testing `beforeunload` in Playwright.** Use `page.on('dialog')` with a `beforeunload` dialog type on reload. Chromium shows the prompt only after a user gesture on the page, so the e2e must tap a choice first. That tap is also what makes the draft unsaved.
