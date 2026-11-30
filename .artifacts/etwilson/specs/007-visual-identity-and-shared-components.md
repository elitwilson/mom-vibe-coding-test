---
number: 007
story: STR-007
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: []
scope_files:
  - src/app.css
  - src/test-setup.ts
  - src/lib/components/types.ts
  - src/lib/components/button-styles.ts
  - src/lib/components/media.ts
  - src/lib/components/Icon.svelte
  - src/lib/components/Button.svelte
  - src/lib/components/Button.svelte.test.ts
  - src/lib/components/IconButton.svelte
  - src/lib/components/IconButton.svelte.test.ts
  - src/lib/components/TextField.svelte
  - src/lib/components/TextField.svelte.test.ts
  - src/lib/components/ResponsiveList.svelte
  - src/lib/components/ResponsiveList.svelte.test.ts
  - src/lib/components/Dialog.svelte
  - src/lib/components/Dialog.svelte.test.ts
  - src/lib/components/PageHeader.svelte
  - src/lib/components/PageHeader.svelte.test.ts
  - src/lib/components/Banner.svelte
  - src/lib/components/Banner.svelte.test.ts
  - src/lib/components/MenuButton.svelte
  - src/lib/components/MenuButton.svelte.test.ts
  - src/lib/components/testing/match-media.ts
  - src/lib/components/testing/dialog-polyfill.ts
  - tests/theme-contrast.test.ts
  - tests/component-tokens.test.ts
  - docs/ui.md
---

# Feature: Visual identity and shared components

## Summary
Defines Safe Hands Log's single visual identity once: design tokens in `src/app.css` (Tailwind v4 `@theme`), a global focus style, the system font stack, and inline-SVG icons. On top of those it adds a small set of shared Svelte components: Button, IconButton, TextField, ResponsiveList, Dialog, PageHeader, Banner and MenuButton. Every screen in EPIC-003 and later themes is built from these. The teacher never sees this story directly. What they get is that every screen, whichever agent builds it, looks like one calm, legible product and works the same way by keyboard, screen reader and touch. STR-008 to STR-011 are being specced in parallel and build their screens only from the names, props and paths declared under **Exposed contract** below.

---

## Requirements
- Colours, type sizes, radii, the touch-target size and the focus colour are each defined once, as theme tokens in `src/app.css`. Tailwind's default colour palette, type scale and radii are switched off, so a one-off colour such as `bg-red-500` produces no CSS.
- Shared components use only token-backed utilities. They contain no hex colours and no arbitrary Tailwind values (`w-[13px]`, `bg-[#fff]`).
- Every text/background pair the components use meets WCAG AA: 4.5:1 for body text, and 3:1 for large text, control boundaries and the focus indicator.
- Every focusable element in the app shows a visible focus outline when reached by keyboard (`:focus-visible`). This covers elements screens add themselves, not only the shared components.
- Every interactive element the shared components render is at least 44 by 44 CSS pixels.
- The app uses the system font stack. No font, icon or stylesheet is fetched, and the existing build check and offline e2e test still pass.
- Button: primary, secondary and danger variants. It renders a `<button>` (default `type="button"`), or an `<a>` styled the same way when given `href`.
- IconButton: icon only, with a required accessible name.
- TextField: a visible label tied to the input. When a hint or error is present, the input's `aria-describedby` references it. When an error is present, the input has `aria-invalid="true"`.
- ResponsiveList: renders a `<table>` with column headers when the viewport is at least 48rem (768px) wide, and a list of rows when it is narrower. Each row has a primary target and an action area with room for two direct actions plus a "More" menu.
- Dialog, when opened, is modal and moves focus inside it. Tab and Shift+Tab stay inside it while it is open. Escape closes it. On close, focus returns to the element that had it when the dialog opened, and the `onclose` callback fires once.
- MenuButton follows the WAI-ARIA menu button pattern:
  - Enter, Space and Down Arrow on the button open the menu and focus the first item. Up Arrow opens it and focuses the last item.
  - Down and Up Arrow move between items and wrap. Home and End jump to the first and last item.
  - Escape closes the menu and returns focus to the button. Tab closes it, and focus moves on normally.
  - Choosing an item (click, Enter or Space) closes the menu, returns focus to the button, then runs the item's action.
  - Clicking outside the menu closes it.
- Banner: info, success and error tones. When given an `ondismiss` callback, it shows a dismiss button that calls it.
- PageHeader: an `<h1>` title, an optional back link, and an optional action area.
- No component contains product wording. Every visible or accessible string, including "Dismiss", close labels and column headers, is passed in by the screen.
- `docs/ui.md` names every token group and component and says when to use each, in a page or two.

---

## Scope

### In Scope
- Tokens, base styles (body background and text colour, font, global focus outline) in `src/app.css`
- The components listed under Exposed contract, with a component test for each behaviour named in Requirements
- `Icon.svelte` with a small set of hand-authored inline SVG icons
- jsdom test support: a `matchMedia` stub and a `<dialog>` `showModal`/`close` polyfill, both test-only
- A unit test that checks the contrast of every token pair in use, and a unit test that scans components for hard-coded colours and arbitrary values
- `docs/ui.md`

### Out of Scope
- Any screen, route or app content. `App.svelte` and `Placeholder.svelte` are left untouched (STR-008 replaces them).
- Restyling or relocating `StorageStatus.svelte` (screens place it)
- Print styles (the report and staff-sheet themes)
- Dark mode
- A select/radio/checkbox component. Later themes (recording) own those controls and use the same tokens.
- Toasts and other transient notifications (Banner covers the epic's notices)
- Closing a dialog by clicking its backdrop. It is deliberately not supported, so typed input is never lost by a stray tap.
- Menu typeahead

---

## Technical Approach

- **Entry points / interfaces:** `src/app.css` (already imported by `src/main.ts`) carries the tokens and base styles. Screens import components directly by relative file path, as the existing code does (there is no `$lib` alias), for example `import Button from '../lib/components/Button.svelte'`. Shared types come from `src/lib/components/types.ts`.

- **Tokens.** Add the following to `src/app.css` after `@import 'tailwindcss';`. These are the exact starting values; their contrast was pre-computed against the pairs in the contrast test. An implementer may adjust a value only if the contrast test still passes, and must record the change in `decisions.md`.

  ```css
  @theme {
    --color-*: initial;
    --text-*: initial;
    --radius-*: initial;

    --font-sans: system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif,
      'Apple Color Emoji', 'Segoe UI Emoji';

    /* surfaces */
    --color-canvas: #f6f8f5;          /* page background */
    --color-surface: #ffffff;         /* cards, tables, dialogs, menus, inputs */
    --color-surface-muted: #eef3ee;   /* table header, row/secondary-button hover */
    --color-border: #d5ded7;          /* decorative dividers only, never a control boundary */
    --color-control-border: #6b7d71;  /* input and secondary-button boundary (>=3:1) */
    /* text */
    --color-ink: #1c2a22;
    --color-ink-muted: #4b5c52;
    /* primary (green) */
    --color-primary: #1f6b43;
    --color-primary-hover: #175535;
    --color-primary-soft: #e3f1e8;
    --color-on-primary: #ffffff;
    /* danger */
    --color-danger: #b42318;
    --color-danger-hover: #912018;
    --color-danger-soft: #fdecea;
    --color-on-danger: #ffffff;
    /* info */
    --color-info: #1a5fb4;
    --color-info-soft: #e8f0fb;
    /* focus */
    --color-focus: #1a5fb4;

    /* type scale: size + line-height */
    --text-sm: 0.875rem;   --text-sm--line-height: 1.25rem;
    --text-base: 1rem;     --text-base--line-height: 1.5rem;
    --text-lg: 1.125rem;   --text-lg--line-height: 1.75rem;
    --text-xl: 1.375rem;   --text-xl--line-height: 1.875rem;
    --text-2xl: 1.75rem;   --text-2xl--line-height: 2.25rem;

    --radius-sm: 0.375rem;
    --radius-md: 0.5rem;
    --radius-lg: 0.75rem;

    --spacing-target: 2.75rem;   /* 44px minimum touch target: min-h-target, min-w-target, size-target */
    --shadow-overlay: 0 10px 30px rgb(28 42 34 / 0.18);  /* dialogs and menus */
  }

  @layer base {
    body { background-color: var(--color-canvas); color: var(--color-ink); font-family: var(--font-sans); }
    :focus-visible { outline: 3px solid var(--color-focus); outline-offset: 2px; }
  }
  ```
  Spacing keeps Tailwind's default single `--spacing` multiplier (0.25rem steps), which is itself a token. Breakpoints keep Tailwind's defaults. `md` (48rem) is the table/list switch. The outline offset matters: it puts a strip of the surrounding surface between the ring and a primary button, because the focus colour and the primary colour have nearly equal luminance.

- **Key modules / components:**
  - `button-styles.ts`: `buttonClasses(variant: ButtonVariant): string` and `iconButtonClasses: string`. These are the one place button look is defined, shared by Button, IconButton, MenuButton and Dialog's close button.
    - All variants: `inline-flex items-center justify-center gap-2 min-h-target px-4 rounded-md text-base font-semibold`, plus a disabled style (`disabled:opacity-60 disabled:cursor-not-allowed`).
    - primary: `bg-primary text-on-primary hover:bg-primary-hover`.
    - secondary: `bg-surface text-ink border border-control-border hover:bg-surface-muted`.
    - danger: `bg-danger text-on-danger hover:bg-danger-hover`.
    - Icon button: `size-target rounded-md text-ink hover:bg-surface-muted`.
  - `media.ts`: `export const WIDE_QUERY = '(min-width: 48rem)'`, mirroring Tailwind `md`.
  - `Icon.svelte`: an inline `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">` drawn with `stroke="currentColor"`, 2px stroke and round caps. The paths are hand-authored in a `Record<IconName, string>` inside the file. There is no icon library dependency.
  - `testing/match-media.ts`: `setViewportWide(wide: boolean): void` replaces `window.matchMedia` with a stub. The stub's `matches` equals `wide` for any query, and it has no-op `addEventListener`/`removeEventListener`/`addListener`/`removeListener`. `src/test-setup.ts` calls `setViewportWide(true)` in a `beforeEach`, so the default is a computer.
  - `testing/dialog-polyfill.ts`: if `HTMLDialogElement.prototype.showModal` is missing (jsdom 31 has none), it defines `showModal()`, which sets the `open` attribute, and `close()`, which removes `open` and dispatches a `close` event only if the dialog was open. `src/test-setup.ts` imports it. It is never imported from app code.

- **Data model:** none. The components are presentational, and state is owned by screens and domain code.

- **Exposed contract** (siblings integrate against exactly this):

  `src/lib/components/types.ts`
  ```ts
  import type { Snippet } from 'svelte';
  export type IconName = 'back' | 'more' | 'close' | 'plus' | 'download' | 'upload' | 'trash' | 'edit';
  export type ButtonVariant = 'primary' | 'secondary' | 'danger';
  export type BannerTone = 'info' | 'success' | 'error';
  export interface MenuItem { label: string; onselect: () => void; tone?: 'default' | 'danger'; }
  export interface ListColumn<T> { header: string; cell: Snippet<[T]>; }
  ```

  | Component (path under `src/lib/components/`) | Props | Notes |
  |---|---|---|
  | `Icon.svelte` | `{ name: IconName; class?: string }` | Default size `size-5`. Always `aria-hidden`; the accessible name belongs on the control. |
  | `Button.svelte` | `{ variant?: ButtonVariant = 'secondary'; type?: 'button' \| 'submit' = 'button'; href?: string; disabled?: boolean; icon?: IconName; onclick?: (e: MouseEvent) => void; children: Snippet; ...rest }` | `href` renders `<a href>` with the same classes (use it for hash navigation such as "Record an episode"). `icon` is a leading icon. `...rest` spreads onto the element, for `data-initial-focus`, `aria-*`, `form` and similar. |
  | `IconButton.svelte` | `{ label: string; icon: IconName; onclick?: (e: MouseEvent) => void; disabled?: boolean; ...rest }` | `label` becomes `aria-label` and a native `title`. 44 by 44. |
  | `TextField.svelte` | `{ label: string; value?: string ($bindable, default ''); hint?: string; error?: string; type?: 'text' \| 'search' \| 'email' \| 'number' \| 'date' \| 'time' \| 'datetime-local' = 'text'; multiline?: boolean; rows?: number; name?: string; required?: boolean; maxlength?: number; autocomplete?: string; inputmode?: string; id?: string; ...rest }` | The id defaults to `$props.id()`. The hint has id `${id}-hint` and the error has id `${id}-error`. `aria-describedby` lists the present ids, hint first. `aria-invalid="true"` only when `error` is non-empty. The error is shown in `text-danger` under the input. `multiline` renders `<textarea>`. `...rest` goes on the input. |
  | `ResponsiveList.svelte` (`generics="T"`) | `{ items: T[]; key: (item: T) => string; caption: string; primaryHeader: string; primary: Snippet<[T]>; columns: ListColumn<T>[]; actionsHeader: string; actions: Snippet<[T]> }` | Wide: a `<table>` with `<caption class="sr-only">{caption}</caption>`. The header row is `primaryHeader`, each `column.header`, then `actionsHeader` (that last `<th>` is `sr-only`). Each row's primary cell is `<th scope="row">`, and the action cell is right-aligned. Narrow: `<ul aria-label={caption}>` with one `<li>` per item, holding the primary snippet (block, full width), then the columns as a `<dl>` (muted `dt` = header, `dd` = cell), then the actions in a `flex flex-wrap gap-2` row. Exactly one of the two layouts is in the DOM at a time, chosen by `new MediaQuery(WIDE_QUERY)` from `svelte/reactivity`. With empty `items` it renders nothing; the screen owns the empty state. |
  | `Dialog.svelte` | `{ open: boolean ($bindable); title: string; children: Snippet; actions?: Snippet; closeLabel?: string; onclose?: () => void }` | Native `<dialog>` with `aria-labelledby` pointing at an `<h2>` title. Body is `children`; `actions` is a right-aligned footer row that stacks full-width on narrow screens. If `closeLabel` is given, an IconButton (`close` icon) in the header closes the dialog. See the behaviour notes below. |
  | `PageHeader.svelte` | `{ title: string; back?: { href: string; label: string }; actions?: Snippet }` | The back link is an `<a>` with the `back` icon plus visible `label`, `min-h-target`. The title is an `<h1 class="text-2xl font-semibold">`. Actions sit beside the title from `md` up and wrap below it on narrow screens. |
  | `Banner.svelte` | `{ tone?: BannerTone = 'info'; children: Snippet } & ({ ondismiss?: undefined; dismissLabel?: undefined } \| { ondismiss: () => void; dismissLabel: string })` | Soft background (`info-soft`, `primary-soft` or `danger-soft`), `text-ink`, and a 4px left border in `info`, `primary` or `danger`. `role="status"` for info and success, `role="alert"` for error. The dismiss Button (secondary) is shown only when `ondismiss` is given, with text `dismissLabel`. The props type makes `dismissLabel` required whenever `ondismiss` is given. The Banner does not hide itself: the screen removes it, usually by clearing the domain state it reflects. |
  | `MenuButton.svelte` | `{ label: string; items: MenuItem[]; text?: string }` | Trigger button: `aria-haspopup="menu"`, `aria-expanded`, `aria-controls`. With `text`, it shows that text and `aria-label` is omitted. Without `text`, it is icon-only (`more`) with `aria-label={label}`. Menu: `<ul role="menu" aria-labelledby={triggerId}>` positioned absolutely below the trigger and right-aligned, using `bg-surface shadow-overlay rounded-md`. Each item is `<li role="none"><button role="menuitem" tabindex="-1">` at `min-h-target`. `tone: 'danger'` items use `text-danger`. |

- **Dialog behaviour:**
  - Opening: an `$effect` on `open`. When it becomes `true`, record `document.activeElement` as the opener and call `showModal()`. Then move focus to the first `[data-initial-focus]` element in the dialog if there is one, otherwise to the first focusable element, otherwise to the dialog itself (`tabindex="-1"`). Screens put `data-initial-focus` on the safe button, for example Cancel in a delete confirmation.
  - Tab containment: a `keydown` handler on the dialog. Tab on the last focusable element moves focus to the first. Shift+Tab on the first moves focus to the last. Both call `preventDefault`. "Focusable" means `a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])`.
  - Escape: the `keydown` handler catches it, calls `preventDefault`, and calls `dialog.close()`. The `cancel` event is also handled (`preventDefault`, then `close()`) as a belt-and-braces path.
  - Closing: every path — Escape, the close button, or the screen setting `open = false` — ends in the native `close` event. Its handler sets `open = false`, focuses the recorded opener if it is still connected, and calls `onclose` once.

- **MenuButton ordering:** when an item is chosen, the component closes the menu and focuses the trigger first, then calls `onselect`. A dialog opened by that action therefore records the trigger as its opener, so focus comes back to "More" when the dialog closes.

- **Key design decisions:**
  - *Native `<dialog>` plus an explicit Tab wrap.* `showModal()` gives inertness and top-layer stacking. The explicit wrap makes "Tab stays inside" deterministic: Chromium otherwise lets Tab leave into the browser chrome. It also makes the behaviour testable in jsdom, which has no `showModal` and no native Tab movement.
  - *One layout in the DOM at a time, chosen by `matchMedia`.* The alternative was rendering both layouts and hiding one with CSS. That duplicates every row's links and menus in the DOM, and jsdom does not apply CSS, so every STR-008 Testing Library query would find two matches. Restyling a single `<table>` with `display:block` was also rejected, because it strips table semantics in some screen readers.
  - *Tailwind defaults reset* (`--color-*: initial` and the others). This makes "tokens only" enforced by the build rather than by review: a default utility simply generates no CSS.
  - *Global `:focus-visible` outline in the base layer,* rather than a per-component class, so focus is visible on everything screens add as well.
  - *Hand-authored icons in one component,* so no dependency or licence question arises. Later themes add a name to `IconName` and a path to the map.

---

## Success Criteria
- [ ] `src/app.css` contains an `@theme` block that resets `--color-*`, `--text-*` and `--radius-*` to `initial` and defines the tokens listed in Technical Approach, including `--color-primary: #1f6b43`, `--color-ink: #1c2a22`, `--color-focus: #1a5fb4` and `--spacing-target: 2.75rem` (or adjusted values recorded in `decisions.md` that still pass the contrast test).
- [ ] `src/app.css` sets `:focus-visible { outline: 3px solid var(--color-focus); outline-offset: 2px; }` and sets the body background, text colour and `font-family: var(--font-sans)` in `@layer base`.
- [ ] `tests/theme-contrast.test.ts` reads the colour tokens from `src/app.css` and asserts each pair below. It fails with a clear message if a named token is missing from the file.
  - At least 4.5:1:
    - ink on surface, canvas, surface-muted, primary-soft, danger-soft and info-soft
    - ink-muted on surface, canvas and surface-muted
    - on-primary on primary and on primary-hover
    - on-danger on danger and on danger-hover
    - primary on surface and on canvas (link text)
    - danger on surface and on canvas (error text)
  - At least 3:1:
    - control-border on surface and on canvas
    - focus on surface, canvas and surface-muted
    - primary on primary-soft, danger on danger-soft and info on info-soft (banner accents)
- [ ] `tests/component-tokens.test.ts` scans every `src/lib/components/*.svelte` and `button-styles.ts` and fails on any hex colour (`#[0-9a-fA-F]{3,8}\b`) or arbitrary Tailwind value (`-[`…`]`).
- [ ] Button test: by default it renders a `<button type="button">`. With `href="#/x"` it renders a link with that href. `onclick` fires on click. The primary variant carries `bg-primary`, danger carries `bg-danger`, and every variant carries `min-h-target`.
- [ ] IconButton test: it has the accessible name given by `label` (found by `getByRole('button', { name })`), it carries `size-target`, and its svg is `aria-hidden`.
- [ ] TextField test:
  - the input is found by its label
  - with `hint` and `error`, `aria-describedby` equals `"<id>-hint <id>-error"`, `aria-invalid` is `"true"`, and the error text is in the element with id `<id>-error`
  - with no error, `aria-invalid` is absent and the error id is not referenced
  - typing updates the bound value
- [ ] ResponsiveList test, wide (`setViewportWide(true)`):
  - a `table` with the caption as its accessible name
  - `columnheader`s in the order primaryHeader, column headers, actionsHeader
  - one row per item, whose `rowheader` contains the primary snippet
  - the actions snippet rendered inside each row
- [ ] ResponsiveList test, narrow (`setViewportWide(false)`):
  - no `table`
  - a `list` named by the caption with one `listitem` per item
  - each item contains the primary snippet, each column's header and cell, and the actions
  - a fixture with two Buttons plus a MenuButton in `actions` renders all three in that row
- [ ] Dialog test:
  - setting `open` moves focus to the `[data-initial-focus]` element, or to the first focusable element when there is none
  - Tab on the last focusable element focuses the first, and Shift+Tab on the first focuses the last
  - Escape closes it: the `open` attribute is removed and `onclose` is called once
  - after closing (by Escape, by the `closeLabel` button, and by the parent setting `open = false`), focus is on the button that opened it
  - the dialog's accessible name is `title`
- [ ] MenuButton test:
  - Enter, Space and ArrowDown on the trigger each open the menu (`aria-expanded="true"`) and focus the first menuitem; ArrowUp opens it and focuses the last
  - ArrowDown and ArrowUp move focus between items and wrap
  - Escape closes the menu and focuses the trigger
  - clicking a menuitem, and pressing Enter on one, calls that item's `onselect` once, closes the menu and leaves focus on the trigger
  - a click outside closes it
- [ ] Banner test: with `ondismiss` and `dismissLabel="Dismiss"`, clicking the "Dismiss" button calls `ondismiss` once. Without `ondismiss`, no button is rendered. The error tone has `role="alert"` and info has `role="status"`.
- [ ] PageHeader test: the title is the level-1 heading. With `back`, a link named by `back.label` points at `back.href`. Without `back`, no link is rendered. The `actions` snippet renders.
- [ ] `docs/ui.md` exists, names every token group (colour, type, radius, spacing/target, shadow, focus) and every component above with one-line "use when" guidance, notes the `data-initial-focus` and wording-passed-in conventions, and fits in about two pages.
- [ ] `pnpm type-check`, `pnpm lint`, `pnpm test`, `pnpm build` and `pnpm test:e2e` all pass. The existing offline e2e test and build-output check are unchanged and green.

---

## Tasks
- [ ] **Tokens, base styles and the token tests:** Add the `@theme` block and the base layer to `src/app.css`. Write `tests/theme-contrast.test.ts` (with a small relative-luminance helper inside the test) and `tests/component-tokens.test.ts`. Confirm `pnpm build` still produces one file that passes the build check. This must be green before the component tasks begin.
- [ ] **Foundations:** Add `types.ts`, `button-styles.ts`, `media.ts`, `Icon.svelte`, `testing/match-media.ts` and `testing/dialog-polyfill.ts`, and wire both test helpers into `src/test-setup.ts`. Build `Button.svelte` and `IconButton.svelte` with their tests.
- [ ] **Form and layout components:** Build `TextField.svelte`, `PageHeader.svelte`, `Banner.svelte` and `ResponsiveList.svelte` with their tests. The ResponsiveList narrow test uses MenuButton, so stub the actions with Buttons until the MenuButton task lands, then add the MenuButton fixture.
- [ ] **Overlay components:** Build `Dialog.svelte` and `MenuButton.svelte` with their tests, including the focus-then-onselect ordering.
- [ ] **Reference doc and full gate:** Write `docs/ui.md`. Run type-check, lint, test, build and e2e.

---

## Considerations
- **jsdom gaps.** jsdom has no `showModal`/`close`, no `matchMedia`, no layout, no computed colours and no native Tab focus movement. The polyfill and stub cover the first two. Contrast is proven from token values, not rendering. The 44px size is asserted through classes here, and STR-008's e2e and axe pass check the real rendering at 390px and 1280px. Tab containment is tested by firing `keydown` Tab and asserting the component's own wrap.
- **Svelte a11y lint.** Don't use the `autofocus` attribute for initial focus, because Svelte's a11y check (`a11y_autofocus`) warns on it in `svelte-check` and the lint config. That is why the convention is `data-initial-focus`.
- **Tab wrap must use `preventDefault`,** otherwise the browser moves focus too, after the wrap.
- **Opener may be gone.** If a dialog's action deletes the row that opened it, the opener is disconnected on close. Skip the focus restore then. The screen is responsible for moving focus somewhere sensible, such as the page heading. Note this in `docs/ui.md`.
- **The menu must not be clipped.** It is positioned absolutely, so the table cell and list row containing it must not set `overflow: hidden`. ResponsiveList must not set it either.
- **Phone action row.** At 390px, "Record an episode", "Open report" and the icon-only More (44px) may not fit on one line. The action area wraps (`flex-wrap`) rather than truncating. Screens may shorten visible text only through the wording they pass in.
- **Generic Svelte component.** ResponsiveList uses `<script lang="ts" generics="T">`. Screens pass snippets defined with `{#snippet name(item)}` as `columns={[{ header: 'Episodes', cell: episodesCell }]}`.
- **`StorageStatus.svelte` is not restyled here.** It renders a bare `<p role="status">`, which inherits the body text colour and font. Screens decide where it sits.
- **Tailwind v4 named spacing.** `--spacing-target` generates `min-h-target`, `min-w-target`, `size-target` and `h-target`. Check one in the built CSS during Task 1, so a misnamed token is caught before components depend on it.
- **Wording.** Components never default a string. A missing required label is a type error, not a fallback "More" or "Close".
