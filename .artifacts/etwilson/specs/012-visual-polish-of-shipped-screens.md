---
number: 012
status: complete
created: 2026-11-30
completed: 2026-11-30
base_branch: main
depends_on: []
scope_files:
  - src/App.svelte
  - src/App.svelte.test.ts
  - src/lib/components/types.ts
  - src/lib/components/button-styles.ts
  - src/lib/components/Button.svelte.test.ts
  - src/lib/components/Icon.svelte
  - src/lib/components/MenuButton.svelte
  - src/lib/components/MenuButton.svelte.test.ts
  - src/lib/components/ResponsiveList.svelte
  - src/lib/components/ResponsiveList.svelte.test.ts
  - src/lib/screens/StudentRowActions.svelte
  - src/lib/screens/StudentRowActions.svelte.test.ts
  - src/lib/screens/StudentScreen.svelte
  - src/lib/screens/StudentScreen.svelte.test.ts
  - src/lib/screens/StudentsScreen.svelte
  - src/lib/screens/StudentsScreen.svelte.test.ts
  - src/lib/screens/SkillsScreen.svelte
  - src/lib/screens/SkillsScreen.svelte.test.ts
  - tests/theme-contrast.test.ts
  - docs/ui.md
  - e2e/layout.e2e.ts
  - e2e/support/**
---

# Feature: Visual polish of the shipped screens

## Summary
A review of the Playwright screenshots of the Students, Student and Skills screens found five problems:

- The row "More" control on the Students list shows as a faint "…" and doesn't look like something you can press. On a phone it also takes up its own row at the bottom of every card.
- The Student page's management buttons sit at different heights.
- The solid red "Delete student" button dominates the Student page.
- The "Safe Hands Log" header text sits at the window edge, while the content is centred in a max-width column.
- The storage statement ("Entries are stored in this browser…") is the first thing on the Students and Skills screens, above the content it describes.

This spec fixes all five, at the shared component or token level where the problem is shared. It also cleans up three test-quality items from the earlier QA review that sit in files this work touches. Nothing changes about what the app does: no wording changes except the new visible "More" label, and every flow behaves as before.

---

## Requirements
- The row "More" menu trigger shows a visible text label "More" next to a clearly drawn dots icon, styled as a bordered secondary button. This applies on both the phone list and the computer table.
- The trigger's accessible name stays "More actions for <student label>". It contains the visible text "More", which satisfies WCAG label-in-name.
- On a phone (below 48rem), each student card shows the "More" trigger at the top-right, on the same line as the student label. There is no separate actions row at the bottom of the card.
- At 390px, a 24-character student label wraps onto further lines inside its own space. It never overlaps the "More" trigger and never pushes it off the card or below the label. The trigger keeps its full width and does not wrap.
- Phone cards use modestly tighter vertical spacing than now. The 44px touch target minimum still holds for the label link and the trigger.
- On the Student page, the management buttons (Skills, Download log for Excel (.csv), Delete student) all have the same height. Wherever they share a row, their tops are aligned.
- "Delete student" uses a new secondary danger button style: surface background, danger-coloured text and border, soft-danger background on hover. It comes last, with visibly more space before it than between the other buttons.
- The delete confirmation dialog's confirm button stays solid danger, and the row menu's "Delete" item keeps its danger tone. Neither changes.
- The Student page's status line (download result) is on its own line below the management buttons, not inside the button row.
- At 1280px, the left edge of the "Safe Hands Log" header text lines up with the left edge of the screen's `<h1>`. At narrow widths both keep the same 16px gutter they have now.
- On the Students screen, the storage statement comes after the primary content: after the student list, or after the empty-state explanation and its "Add your first student" button.
- On the Students screen, the action-result status line (restore, download, delete outcomes) stays where it is now, near the top under the page header.
- On the Skills screen, the storage statement comes after the form, below the "Save skill labels" button and the form's status line.
- Every new text/background colour pair passes WCAG AA in `tests/theme-contrast.test.ts`.

---

## Scope

### In Scope
- `MenuButton`: when given `text`, it shows the icon and the visible text together while keeping `label` as the accessible name.
- `Icon`: draws the `more` glyph as solid dots.
- `StudentRowActions`: passes `text="More"`.
- `ResponsiveList` phone layout: actions on the label line, label wraps, tighter spacing.
- New `danger-secondary` button variant (`types.ts`, `button-styles.ts`) and its contrast pair.
- Student page management layout and status line placement (`StudentScreen.svelte`).
- Shell header alignment (`App.svelte`).
- Storage statement placement on Students and Skills screens.
- `docs/ui.md`: document the `danger-secondary` variant and `MenuButton`'s icon-plus-text form; state the rule that the storage statement follows the screen's primary content.
- Three test cleanups:
  - delete the duplicate "puts the Download log for Excel button after Skills in the management area" test in `src/lib/screens/StudentScreen.svelte.test.ts`
  - replace "has room in the action area for two buttons and a More menu" in `src/lib/components/ResponsiveList.svelte.test.ts` (see Technical Approach)
  - delete "names the missing token when one is absent" in `tests/theme-contrast.test.ts`
- New e2e geometric layout checks at 390px and 1280px.

### Out of Scope
- Any change to behaviour, routes, menu contents, dialogs' content, or product wording other than the "More" label.
- The table layout of the Students list beyond the "More" trigger's new look.
- Restyling the Banner, dialogs, TextField, or the Skills form itself.
- Pixel-diff screenshot regression testing. The lead reviews the regenerated screenshots by hand.
- Other idea-backlog items (CSP build check, network-guard tidy, csv.test.ts fixtures).

---

## Technical Approach

- **Header alignment (`src/App.svelte`):** Keep the full-width `<header>` with its bottom border and surface background. Put the text in an inner wrapper that uses the same width rules as `<main>`: `mx-auto max-w-5xl px-4`, plus the existing vertical padding. Then the text's left edge matches `<main>`'s content edge at every width. The header text stays a `<p>`.

- **"More" icon (`src/lib/components/Icon.svelte`):** The current `more` path is three zero-length strokes. Draw it as three filled circles of radius 2 at (5,12), (12,12), (19,12) in `currentColor`. Do this either by allowing a filled-shape entry in the icon map or by special-casing `more`. Keep the other icons as stroked paths. The SVG stays `aria-hidden`.

- **MenuButton (`src/lib/components/MenuButton.svelte`):**
  - When `text` is supplied, the trigger uses `buttonClasses('secondary')`, renders `<Icon name="more" />` followed by `{text}`, and keeps `aria-label={label}`. Today `aria-label` is dropped in text mode; that changes. `title` stays unset in text mode, because the visible text makes a tooltip redundant.
  - Without `text`, the trigger keeps its icon-only form. It already has an accessible name via `label`. No caller uses that form after this change, but leave it for future use.
  - The menu's position (`absolute right-0 top-full`) is unchanged.
  - Update existing MenuButton tests that assert the text form has no `aria-label`.

- **StudentRowActions:** Pass `text="More"` and keep `label="More actions for {student.label}"`. Wording is passed in from the screen, per `docs/ui.md`.

- **ResponsiveList phone layout (`src/lib/components/ResponsiveList.svelte`):**
  - Each `<li>` gets a top row: `flex items-start justify-between gap-3`.
  - The row holds the primary cell (`min-w-0 flex-1`, long labels wrap with `break-words`) and then the actions container (`flex shrink-0 flex-wrap justify-end gap-2`). The `<dl>` follows below.
  - Remove the separate bottom actions row.
  - Tighten spacing modestly, e.g. the `<li>`'s internal gap from 3 to 2. Keep the `p-4` card padding unless it looks wrong in the 390 screenshot.
  - The primary label link keeps `min-h-target`.
  - Do not add `overflow: hidden` anywhere in the row (`docs/ui.md`: menus must not be clipped).
  - The table branch is unchanged.

- **danger-secondary variant:**
  - Add `'danger-secondary'` to `ButtonVariant` in `types.ts`.
  - In `button-styles.ts`, add `'bg-surface text-danger border border-danger hover:bg-danger-soft'`.
  - The border colour `danger` on `surface` is already a checked graphic pair. Add `['danger', 'danger-soft']` to `textPairs` in `tests/theme-contrast.test.ts` for the hover state. If it fails AA, use `hover:bg-surface-muted` instead and record that choice in `decisions.md`.
  - `Button.svelte` needs no change beyond the type.

- **Student page (`src/lib/screens/StudentScreen.svelte`):** The management snippet becomes:
  - An outer `div` with `flex flex-wrap items-center gap-x-6 gap-y-2`. Its first child is an inner `div` with `flex flex-wrap items-center gap-2` holding Skills and Download. Its second child is the Delete button with `variant="danger-secondary"`. The wider outer gap gives Delete its extra space before it, and nothing indents when Delete wraps to its own line on a phone. A margin on Delete would indent it when it wraps.
  - After that, the `<p role="status">` as its own block.
  - Then the `DeleteStudentDialog` as now.
  - `items-center` together with every button's `min-h-target` gives equal heights and aligned tops. Today the `<a>` and `<button>`s sit inline on the text baseline, which is what misaligns them.
  - `StudentPageFrame` is unchanged.

- **Storage statement placement:**
  - `StudentsScreen.svelte`: render order inside the root becomes `PageHeader` → `<p role="status">` → empty state or `ResponsiveList` → `<StorageStatus>`.
  - `SkillsScreen.svelte`: move `<StorageStatus>` to after the `<form>`.
  - `StorageStatus` itself is unchanged.

- **Test cleanups:**
  - Delete the two named tests outright.
  - In `ResponsiveList.svelte.test.ts`, replace the "has room…" test with one that proves the new phone layout: on a phone width, the actions snippet's rendered content sits in the same row container as the primary cell and comes before the `<dl>` in document order. Use `compareDocumentPosition`. Name it by behaviour, e.g. "puts a phone row's actions on the same line as its label, before the details".

- **E2E layout checks (`e2e/layout.e2e.ts`):**
  - Use the existing support helpers in `e2e/support/` to open the built file and seed students. Use bounding boxes from `locator.boundingBox()`.
  - At 1280: the header text's left x equals the `<h1>`'s left x (±1px) on the Students and Student screens.
  - At 1280 and 390, Student page: the three management controls have equal heights (±1px). At 1280, all three share one top (±1px).
  - At 390 and 1280, Students screen with students: the storage statement's top is below the list's bottom. With no students: it is below the "Add your first student" button.
  - At 390 and 1280, Skills screen: the storage statement is below "Save skill labels".
  - At 390, a student with a 24-character label: the "More" trigger's top is within the label link's vertical span. The trigger's box does not intersect the label link's box. The trigger's right edge is inside the card.
  - The existing per-screen accessibility, 44px-target and no-horizontal-scroll checks keep passing unchanged.

---

## Success Criteria
- [ ] Row "More" trigger shows visible "More" text plus solid dots, with a bordered secondary style, on both phone cards and the table. Its accessible name is still "More actions for <label>" (component test).
- [ ] At 390px the trigger sits on the label line at the card's top-right, and a 24-character label wraps without colliding with it (e2e geometry).
- [ ] Phone row actions render before the details list, in the same row as the label (replaced ResponsiveList test).
- [ ] Student page management controls have equal heights and, at 1280, a shared top (e2e geometry).
- [ ] "Delete student" uses `danger-secondary`, comes last, and has a wider gap before it. The dialog confirm is still solid danger (component tests).
- [ ] Student page status line is outside and below the button row (component test).
- [ ] Header text left edge equals `<h1>` left edge at 1280 (e2e geometry).
- [ ] Storage statement follows the list or empty state on Students and the form on Skills. The Students action-result status line stays under the header (component tests for order + e2e geometry).
- [ ] `tests/theme-contrast.test.ts` passes with the new hover pair.
- [ ] The duplicate StudentScreen test and the theme-contrast helper test are gone. The ResponsiveList "has room…" test is replaced.
- [ ] `docs/ui.md` documents `danger-secondary`, the icon-plus-text `MenuButton`, and the storage-statement placement rule.
- [ ] `pnpm type-check`, `pnpm lint`, `pnpm test`, `pnpm test:e2e` all pass. Regenerated screenshots in `e2e-output/screenshots/` are ready for the lead's review.

---

## Tasks

- [ ] **Shared components: More trigger, Icon, danger-secondary.** Update `Icon.svelte` (solid `more`), `MenuButton.svelte` (icon + text with `aria-label` kept), `types.ts` + `button-styles.ts` (`danger-secondary`), and `tests/theme-contrast.test.ts` (add the hover pair; delete the helper test). Update `MenuButton.svelte.test.ts` and `Button.svelte.test.ts`. This must pass unit tests before the screen tasks start.
- [ ] **ResponsiveList phone layout and row actions.** Move the actions to the label line with wrapping and tighter spacing in `ResponsiveList.svelte`. Replace the "has room…" test. Pass `text="More"` from `StudentRowActions.svelte` and update its test. Depends on task 1.
- [ ] **Student page management layout.** Restructure the management snippet in `StudentScreen.svelte` (grouped buttons, `danger-secondary` Delete, status line below). Delete the duplicate test and add assertions for the variant and the status line placement in `StudentScreen.svelte.test.ts`. Depends on task 1.
- [ ] **Shell header and storage statement placement.** Inner aligned wrapper in `App.svelte`. Reorder `StudentsScreen.svelte` and `SkillsScreen.svelte` so `StorageStatus` follows the primary content, with order assertions in their component tests. Update `docs/ui.md` for all three conventions from this spec.
- [ ] **E2E layout checks.** Add `e2e/layout.e2e.ts` with the geometric checks listed in Technical Approach. Run the full `pnpm test:e2e` so screenshots regenerate, and confirm the existing accessibility, target and scroll checks still pass. Depends on tasks 1–4.

---

## Considerations
- **Label-in-name:** axe can flag a visible label that doesn't match the accessible name. "More actions for amy" begins with the visible "More", so it passes. Don't change the accessible name to something that doesn't contain "More".
- **Focus after delete:** `StudentsScreen`'s `onStudentDeleted` focuses the first `a[href^="#/students/"]` or the `<h1>`. The layout change doesn't affect those selectors, but check it still works once the actions move into the label row.
- **Menu position on phone:** with the trigger at the card's top-right, the menu (`right-0`) opens downward over the card's details. That is intended. `z-10` must keep it above the next card.
- **Table width:** the "More" text makes the table's actions cell wider. That's fine at 1280. The table only appears from 48rem up, where there is room.
- **Doc conventions:** don't put spec numbers in test names or comments. Name new tests by behaviour (see the doc-patterns rule).
- **`e2e/support/` helpers:** extend the existing seeding helpers rather than duplicating them if a long-label student is needed. Check `e2e/students.e2e.ts` and `e2e/delete-student.e2e.ts` for how students are seeded.
