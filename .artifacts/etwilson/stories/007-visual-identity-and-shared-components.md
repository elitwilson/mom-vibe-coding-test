---
id: STR-007
title: Visual identity and shared components
epic: EPIC-003
status: specced
priority: high
created: 2026-11-30
---

## Goal

Define the app's single visual identity once, as design tokens plus a small set of shared components. Every screen in this epic and in later themes is built from them. Screens are built by different agents at different times, and this is what keeps them looking like one product.

---

## Scope

### In
- **Tailwind theme tokens.**
  - Colour: a green-leaning palette with neutrals, a primary, a danger colour, and surfaces.
  - Type scale, spacing, radius, and focus ring.
  - Defined once in `src/app.css`, using Tailwind v4 `@theme`.
- **Shared Svelte components** in `src/lib/components/`:
  - button: primary, secondary, and danger variants, plus an icon-only form with an accessible name
  - text field: label, hint, and error message wired for screen readers
  - responsive table/list: a table on a computer, rows on a phone
  - dialog: modal with focus trap, Escape to close, focus returned to the opener
  - page header: title, an optional back link, and an action area
  - banner: informational, with an optional dismiss action
  - menu button: an accessible "More" menu, keyboard operable
- **The system font stack.**
- **An inline-SVG icon approach** for the few icons needed. Nothing is fetched.
- **`docs/ui.md`.** A short reference listing the tokens and components, with when to use each.
- **A component test for each component's behaviour:**
  - dialog focus and Escape
  - menu keyboard operation
  - field error association
  - banner dismiss

### Out
- Any screen, route, or app content (STR-008 onward)
- Print styles for the report or staff sheet (their themes)
- Dark mode. Nothing asks for it, and it doubles the contrast work.

---

## Acceptance Criteria

- [ ] **Tokens.** Colours, type sizes, and spacing are defined once as theme tokens. Components use only tokens, with no hard-coded hex values or one-off sizes.
- [ ] **Contrast.** Text and control colours meet WCAG AA against their backgrounds:
  - 4.5:1 for body text
  - 3:1 for large text and for control boundaries and focus indicators
- [ ] **Focus.** Every interactive component shows a visible focus style when reached by keyboard.
- [ ] **Touch targets.** Every interactive component is at least 44 by 44 CSS pixels.
- [ ] **Dialog:**
  - opens modally and moves focus inside
  - keeps Tab inside while open
  - closes on Escape
  - returns focus to the element that opened it
- [ ] **Menu button** follows the WAI-ARIA menu button pattern:
  - Enter, Space, and Down Arrow open it
  - the arrow keys move between items
  - Escape closes it and returns focus to the button
  - choosing an item runs its action
- [ ] **Text field.** An error message is associated with its input (`aria-describedby` and `aria-invalid`), so a screen reader announces it.
- [ ] **Banner.** A banner with a dismiss action calls back when dismissed.
- [ ] **Responsive table/list.**
  - Renders as a `<table>` with headers at 1280px wide.
  - Renders as a list of rows at 390px wide.
  - Each row has a primary target and an action area with room for two direct actions plus the "More" menu.
- [ ] **No network.** No font, icon, or stylesheet is fetched. The existing build check and offline e2e test still pass.
- [ ] **`docs/ui.md`** names every token group and component, says when to use each, and stays short (a page or two).

---

## Context & Decisions

- **Look and feel.**
  - The design brief asks for calm and legible over decorative, a single identity across every screen, and a green palette as acceptable.
  - The original used green for the log and navy/cream for the report. The rebuild uses one palette for both.
- **Fonts and icons.**
  - System font stack only, because webfonts would have to be inlined and add weight for little gain.
  - Icons are inline SVG only. No icon font, no icon CDN.
- **Accessibility minimums are epic-level requirements:**
  - WCAG AA contrast
  - visible focus styles
  - 44px minimum targets, from the vision's "large enough to hit while standing in a hallway"
- **Native `<dialog>` is acceptable.** Its `showModal()` gives focus containment and Escape. The original uses it too. Its focus return and labelling must still be verified.
- **The menu button is here, not in STR-008,** because it is a shared component. The students list row (STR-008) uses it, and later themes may too.
- **Room on the row.** The responsive list/table must leave room on each row for two direct actions beside "More". The later "Recording in seconds" and report themes put "Record an episode" and "Open report" there.
- **Wording.** Components carry no product wording. Screens pass it in.

---

## Dependencies

- **Depends on:** none
- **Blocks:** STR-008, STR-009, STR-010, STR-011 (every screen is built from these components)

---

## Notes

- Tailwind v4 is already set up (`@import 'tailwindcss'` in `src/app.css`, the `@tailwindcss/vite` plugin).
- Component tests follow the existing pattern in `src/lib/components/*.svelte.test.ts`, using @testing-library/svelte. jsdom does not compute layout or colour. So:
  - Prove contrast by checking the token values. A small unit test computing contrast ratios of the token pairs actually used is a good fit.
  - Prove the 44px targets through the e2e check in STR-008, or by asserting on the classes used.
- `src/lib/components/Placeholder.svelte` is removed or replaced by STR-008, not here.
- Files: `src/app.css`, new files under `src/lib/components/`, `docs/ui.md`.
