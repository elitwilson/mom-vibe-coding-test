---
id: STR-036
title: Phone card order and a required CSP
epic: EPIC-009
status: specced
priority: medium
created: 2026-12-01
---

## Goal

Two small fixes parked on this theme:
- On a phone, each student card shows its at-a-glance facts with the label, before the action buttons, as the brief describes.
- The build fails if the Content-Security-Policy that blocks network access at runtime is ever missing from the built file.

---

## Scope

### In
- **Phone student cards.** At phone width on the Students screen, put the episode count and last-episode lines directly under the student label, above the Record / Report / More actions. The computer table is unchanged.
- **CSP check.** Extend the build-output check that runs inside `pnpm build` so the build fails when `dist/Safe-Hands-Log.html` has no CSP meta, or has one that differs from the policy the build injects. Also make `cspPlugin` fail loudly, instead of skipping silently, when its `<meta charset>` anchor is not found.

### Out
- Any other change to the student card or the table.
- Changing the CSP policy itself.

---

## Acceptance Criteria

- [ ] At 390px, each student card reads, in order: label, episode count and last episode, then the actions. Screen checks (axe, overflow, target size) still pass.
- [ ] At 1280px, the Students table is unchanged.
- [ ] `pnpm build` fails, with a clear message, when the built HTML lacks the CSP meta or carries a different policy. A unit test proves both cases.
- [ ] `cspPlugin` throws when the HTML has no `<meta charset>` to anchor to. A unit test proves it.
- [ ] `pnpm build` passes on the current source.

---

## Context & Decisions

- **The two fixes are combined because each is small.** They share no files.
- **Card order:** spec 023 put the label on top and the actions beneath it. The counts were left below the actions, which reads as an afterthought. The brief says each row shows the label "and enough at a glance to be useful".
- **CSP:** the vision makes "no network requests" absolute, and the CSP is one of three layers of proof. A missing layer must not ship unnoticed.

---

## Dependencies

- **Depends on:** none
- **Blocks:** STR-038

---

## Notes

- Cards: `src/lib/screens/StudentsScreen.svelte` (the `episodes` / `lastEpisode` snippets, around line 127) and `src/lib/screens/StudentRowActions.svelte`. The layout goes through `ResponsiveList.svelte`.
- CSP: `cspPlugin` in `build/single-file.ts` (the regex replace on `<meta charset>`). The check goes in `scripts/build-output-check.ts`, with tests in `scripts/build-output-check.test.ts`; it is wired in `vite.config.ts`.
- If the guide screenshots show student cards at phone width, the next `pnpm release` re-captures them. No guide edits are expected.
