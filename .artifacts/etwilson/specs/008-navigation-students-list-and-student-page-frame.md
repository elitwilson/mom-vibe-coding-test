---
number: 008
story: STR-008
status: complete
created: 2026-11-30
completed: 2026-11-30
base_branch: main
depends_on: [STR-007]
scope_files:
  - src/main.ts
  - src/App.svelte
  - src/App.svelte.test.ts
  - src/lib/navigation/routes.ts
  - src/lib/navigation/routes.test.ts
  - src/lib/navigation/router.ts
  - src/lib/navigation/router.test.ts
  - src/lib/domain/student-summary.ts
  - src/lib/domain/student-summary.test.ts
  - src/lib/screens/StudentsScreen.svelte
  - src/lib/screens/StudentsScreen.svelte.test.ts
  - src/lib/screens/StudentRowActions.svelte
  - src/lib/screens/StudentRowActions.svelte.test.ts
  - src/lib/screens/StudentScreen.svelte
  - src/lib/screens/StudentPageFrame.svelte
  - src/lib/screens/StudentPageFrame.svelte.test.ts
  - src/lib/components/Placeholder.svelte
  - src/lib/components/Placeholder.svelte.test.ts
  - e2e/support/app.ts
  - e2e/students.e2e.ts
  - e2e/offline.e2e.ts
  - package.json
  - pnpm-lock.yaml
  - .gitignore
  - CLAUDE.md
  - docs/ui.md
---

# Feature: Navigation, students list, and the Student page frame

## Summary
Replaces the placeholder with the app's structure. A tiny in-repo hash router gives two routes — the Students home screen (`#/`) and one student's page (`#/students/<id>`) — so Back and reload work over `file://`, and it offers a leave-guard hook for a later theme. The app shell opens one `StudentLog`, shows the other-window banner on any screen, and switches screens by route. The home screen lists students alphabetically (table on a computer, rows on a phone) with episode count and last episode, or an empty state with one action. The Student page is a frame with named areas that later stories fill. A Playwright helper opens the built file at 390px and 1280px, saves screenshots, and fails on any axe-core violation.

---

## Requirements

### Routing
- `#/` (and an empty hash) shows the Students home screen.
- `#/students/<id>` shows that student's page when a student with that id exists.
- Any other hash shows the home screen, and the address is rewritten to `#/` without adding a history entry.
- A student route whose id matches no student shows the home screen and rewrites the address to `#/` — on load, and also while the page is open (e.g. the student disappears after an other-window reload).
- The browser's Back button, the Student page's back link, and reload all behave as in a conventional web app: Back from a student returns to the list; reload on a student page stays on that student.
- Student ids in the hash are URI-encoded when written and decoded when read; a hash that cannot be decoded is an unknown route.
- When the route changes after first load, focus moves to the new screen's `h1`, and `document.title` becomes `Students – Safe Hands Log` on home and `<label> – Safe Hands Log` on a student page.

### Leave-guard
- A screen can register a guard; registering returns a function that unregisters it.
- While any registered guard refuses, navigation does not happen — through `navigate()`, a link, or the Back button — and the address shows the route the user is still on.
- When every registered guard allows (synchronously or by resolving a promise to `true`), navigation proceeds.
- After unregistering, navigation is unguarded again.
- No screen in this story registers a guard.

### App shell
- `main.ts` opens exactly one `StudentLog` with `openStudentLog()` and one router with `createRouter()`, and passes both to `App`.
- Every screen reads student data from the log's subscription snapshot, so a change from any source (save, other-window reload) re-renders the current screen.
- The shell has a slim header showing the product name "Safe Hands Log" (plain text, not a link, not the `h1`) and a single `<main>` containing the banner and the current screen.
- When the snapshot's `updatedFromAnotherWindow` is true, a banner reads exactly "Changes made in another Safe Hands Log window are now shown here." with a button "Dismiss". Dismiss calls `log.clearUpdatedFromAnotherWindow()`; the banner disappears when the flag clears. It shows on either screen.

### Students home screen
- The page title (`h1`) is "Students".
- EPIC-002's `StorageStatus` is shown on the home screen.
- **Empty state** (no students): one sentence explaining the app — exactly "Safe Hands Log keeps a simple record of a student's hitting and their use of replacement skills, so you can share a clear picture with their family." — and one primary button "Add your first student". No table, no column headers, no empty list.
- **List** (one or more students): students ordered alphabetically by label ignoring case (`"amy"` before `"Ben"` before `"carl"`).
- Each row shows: the label; the episode count as "1 episode" or "<N> episodes" (including "0 episodes"); and the last episode's local date and time formatted in the browser's locale with `dateStyle: 'medium', timeStyle: 'short'` (en-US example: "Nov 28, 2026, 10:15 AM"), or "No episodes yet" when there are none. "Last episode" means the latest `localDateTime`, not the last array element.
- At 1280px the list is a `<table>` (accessible name "Students") with column headers "Student", "Episodes", "Last episode", and an actions column whose header text is "Actions" (visually hidden). At 390px it is a list of rows (named "Students") with no horizontal page scrolling.
- Each row's label is a link to `#/students/<id>`, so a click or Enter on it opens the student. On phone rows the link's hit area covers the row's primary area (STR-007's responsive list primary target).
- Each row has an action area with room for two direct actions (empty in this story) and an icon-only "More" menu button. The "More" button is rendered only when the row has at least one menu item; this story supplies none, so no "More" button appears yet. Its accessible name is "More actions for <label>".

### Student page
- The `h1` is the student's label. The header has a back link with visible text "Back to students" pointing to `#/`.
- The page contains no control for choosing a different student (no select, combobox, list of other students, or links to other student routes).
- The frame has four named areas, each rendered only when filled: primary action, links, management, main content. With none filled (this story) the page shows only the header — no empty headings, "coming soon" text, or empty containers.

### E2E harness
- A helper opens `dist/Safe-Hands-Log.html` over `file://` at a given width (390 or 1280) with the existing network guard active, optionally seeding the stored record first.
- A helper saves a full-page screenshot of the current screen to `e2e-output/screenshots/<screen>-<width>.png` (git-ignored) and runs axe-core with its default rule set, failing the test on any violation and listing each violation's id and target in the failure message.
- The same helper fails the test when the page scrolls horizontally, and when any visible interactive element (`a[href]`, `button`, `input`, `select`, `textarea`, `[role=button]`, `[role=menuitem]`) is smaller than 44×44 CSS px.
- Applied to: home empty, home with students, Student page — each at 390 and 1280.

---

## Scope

### In Scope
- Hash routes for home and student; unknown-route and unknown-id fallback; leave-guard hook (unit tested only).
- App shell, other-window banner, `main.ts` wiring.
- Students home screen: empty state, sorted responsive list, row content, row action area with conditional "More" menu, storage status.
- Student page frame with four named areas and a back link.
- Pure summary helpers: sort, count text, last episode, date formatting.
- Removal of `Placeholder.svelte` and its test; updating `e2e/offline.e2e.ts`, which asserts on the placeholder's text.
- E2E harness (screenshots, axe, horizontal-scroll and target-size checks) and its application to the three screens.
- `CLAUDE.md` Commands: note where screenshots land and that `pnpm test:e2e` includes the accessibility check. `docs/ui.md`: a short "Screens and navigation" section naming the routes file, the screens folder, and the two extension points below.

### Out of Scope
- Add-student dialog/flow (the empty-state button renders but its handler is an empty extension point), skills, download, restore, delete, and their menu items and management actions (later stories).
- Any record, report, or staff-sheet route, action, link, or placeholder, including the empty state's sample-report link.
- Registering a leave-guard on any screen; `beforeunload` handling.
- A cross-screen "flash message" mechanism (e.g. "<label> was deleted." after navigating home) — the story that first needs it adds it.
- Pixel-diff screenshot assertions.

---

## Technical Approach

- **Entry points:** `src/main.ts` → `App.svelte` (props `log`, `router`) → `StudentsScreen` or `StudentScreen` by route.

- **Key modules:**
  - `src/lib/navigation/routes.ts` — route table: the `Route` union, `parseHash`, `hrefFor`. Plain TS; the one place a later story adds a route (e.g. `{ name: 'skills'; studentId }` for `#/students/<id>/skills`).
  - `src/lib/navigation/router.ts` — plain TS router over an injectable window: hashchange listening, normalization, leave-guards, subscription. No Svelte imports (it is not under `domain/`, but keep it framework-free so it is unit-testable).
  - `src/lib/domain/student-summary.ts` — pure helpers for the list (domain: counts and dates are report-adjacent rules).
  - `src/lib/screens/` — new folder for route-level screens and screen-specific parts. `src/lib/components/` stays for STR-007's shared components and `StorageStatus`.
  - `src/App.svelte` — subscribes to `log` and `router`; renders shell header, `<main>`, banner, current screen; redirects unknown student ids with `router.replace({ name: 'home' })`; sets `document.title`; moves focus to `main h1` after a route change (not on first render), adding `tabindex="-1"` to the `h1` if it lacks one.
  - `StudentsScreen.svelte` — `PageHeader` "Students", `StorageStatus`, empty state or the responsive list.
  - `StudentRowActions.svelte` — a row's action area: optional direct-actions snippet, then the `MenuButton` only when `menuItems.length > 0`.
  - `StudentPageFrame.svelte` — the reusable frame; `StudentScreen.svelte` — the route screen that composes the frame for one student and fills its areas (nothing in this story).

- **Data model:** reads `Student` / `Episode` from `src/lib/domain/model.ts` and `LogSnapshot` from `student-log.ts`. Nothing new is stored. E2E seeds `localStorage['safe-hands-log']` with `{ "schemaVersion": 1, "students": [...] }` (`STORAGE_KEY` in `storage.ts`).

- **Exposed contract** (later stories build against these exact names):
  ```ts
  // src/lib/navigation/routes.ts
  export type Route = { name: 'home' } | { name: 'student'; studentId: string };
  /** Hash including '#', e.g. '#/students/abc'. '' and '#/' → home; unknown or undecodable → null. */
  export function parseHash(hash: string): Route | null;
  /** '#/' for home; '#/students/' + encodeURIComponent(id) for a student. */
  export function hrefFor(route: Route): string;

  // src/lib/navigation/router.ts
  export type LeaveGuard = (to: Route) => boolean | Promise<boolean>;
  export type RouterWindow = Pick<Window, 'location' | 'history' | 'addEventListener' | 'removeEventListener'>;
  export interface Router {
    readonly current: Route;
    /** Calls listener immediately with the current route, then after every route change. */
    subscribe(listener: (route: Route) => void): () => void;
    /** Consults guards; on allow pushes a history entry and resolves true; on refuse resolves false and changes nothing. */
    navigate(to: Route): Promise<boolean>;
    /** Redirect: replaces the current history entry, no guard check. */
    replace(to: Route): void;
    /** Returns an unregister function. */
    registerLeaveGuard(guard: LeaveGuard): () => void;
    destroy(): void;
  }
  export function createRouter(win?: RouterWindow): Router; // defaults to globalThis.window

  // src/lib/domain/student-summary.ts
  export function sortStudentsByLabel(students: readonly Student[]): Student[]; // new array, input untouched
  export function episodeCountText(count: number): string;          // '1 episode' | `${n} episodes`
  export function lastEpisodeDateTime(student: Student): LocalDateTime | null;
  export function formatLocalDateTime(value: LocalDateTime, locale?: string): string;
  export function lastEpisodeText(student: Student, locale?: string): string; // formatted or 'No episodes yet'
  ```
  Svelte props:
  - `App.svelte`: `{ log: StudentLog; router: Router }`
  - `StudentsScreen.svelte`: `{ log: StudentLog; router: Router; students: readonly Student[] }`
  - `StudentScreen.svelte`: `{ log: StudentLog; router: Router; student: Student }`
  - `StudentRowActions.svelte`: `{ student: Student; menuItems: MenuItem[]; directActions?: Snippet<[Student]> }` (`MenuItem` from `src/lib/components/types.ts`)
  - `StudentPageFrame.svelte`: `{ student: Student; primaryAction?: Snippet; links?: Snippet; management?: Snippet; children?: Snippet }`
  - `e2e/support/app.ts`:
    ```ts
    export type ScreenWidth = 390 | 1280;
    export const SCREEN_WIDTHS: readonly ScreenWidth[];
    export function openApp(page: Page, context: BrowserContext,
      options: { width: ScreenWidth; hash?: string; students?: Student[] }): Promise<GuardRecord>;
    export function checkScreen(page: Page, name: string, width: ScreenWidth): Promise<void>; // screenshot + axe + scroll + targets
    export function expectNoNetwork(record: GuardRecord): void;
    ```

- **Extension points for later stories** (each marked with a short comment in the file stating its intended use — no story numbers):
  - Row "More" menu: `function rowMenuItems(student: Student): MenuItem[]` in `StudentsScreen.svelte`, returning `[]`. Later stories append Skills, Download, Delete items, and put any dialogs they open in this screen.
  - Row direct actions: the `directActions` snippet passed to `StudentRowActions` from `StudentsScreen.svelte` (not passed in this story; later "Record an episode" / "Open report").
  - Empty-state add action: `function openAddStudent(): void {}` in `StudentsScreen.svelte`, bound to "Add your first student". The page-header action area is left free for a later "Add student" / "Restore" action.
  - Student page areas: the `primaryAction`, `links`, `management`, and `children` (main content) snippets of `StudentPageFrame`, filled from `StudentScreen.svelte`.
  - New routes: a variant in `Route`, a case in `parseHash`/`hrefFor`, and a branch in `App.svelte`'s screen switch (including the unknown-id redirect for any student-scoped route).

- **Router algorithm (hash, with guards):**
  - On creation: parse `location.hash`; if `null`, or the hash is `''`, `history.replaceState(null, '', '#/')` and treat as home. Listen for `hashchange`.
  - `navigate(to)`: if any guard refuses → return false (address untouched). Else set `location.hash = hrefFor(to)` and let the resulting hashchange update `current` — mark it so it is not re-guarded.
  - On a `hashchange` not caused by `navigate`/`replace`: resolve the target (`null` → home). With no guards, update `current` (and `replaceState('#/')` for an unknown hash). With guards: first `history.replaceState(null, '', hrefFor(current))` so the address shows where the user still is, then await all guards; if all allow, `history.replaceState(null, '', hrefFor(target))` and update `current`; otherwise leave it. `replaceState` fires no `hashchange`, so there is no loop. This works for links and Back alike: refusing a Back press leaves a duplicate entry of the current page behind it, which is harmless; allowing it leaves the history stack exactly as an unguarded Back would.
  - While a guard decision is pending, further hashchanges are reverted to `current` and ignored.
  - `replace(to)`: `history.replaceState(null, '', hrefFor(to))`, update `current`, notify.

- **Key design decisions:**
  - **In-repo router, no library.** Two routes plus a guard is ~100 lines; a library adds bundle weight and its own guard semantics. Injectable window keeps it unit-testable in jsdom.
  - **Guard is async-capable** so the later recording theme can show a confirm dialog. Its signature does not touch `beforeunload`; that theme can add a `beforeunload` listener alongside without changing the router.
  - **Screens get `log` and `router` as props, not context** — explicit, and component tests pass test doubles directly.
  - **"More" hidden while empty.** An empty `role="menu"` fails axe (`aria-required-children`) and a button opening nothing would mislead; the action area itself still exists, so later stories only add items.
  - **Frame vs. screen split.** `StudentPageFrame` owns layout and the "render only when filled" rule once; `StudentScreen` is the single file later stories edit to add actions.
  - **Sort:** `a.label.localeCompare(b.label, undefined, { sensitivity: 'base', numeric: true })`, falling back to a plain code-unit comparison on a tie. `numeric` puts "Student 2" before "Student 10", which a teacher would expect.
  - **Date format:** `new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' })` applied to `new Date(y, m - 1, d, h, min)` built from the stored local wall-clock fields, so the shown time never shifts with the time zone.
  - **Focus and title on route change** are conventional SPA accessibility practice; the vision requires screen-reader use.

### Depended-on contract (STR-007)
Built only from spec 007's **Exposed contract** (`.artifacts/etwilson/specs/007-visual-identity-and-shared-components.md`); paths are under `src/lib/components/`, imported by relative path (no `$lib` alias). Types from `types.ts`: `MenuItem { label: string; onselect: () => void; tone?: 'default' | 'danger' }`, `ListColumn<T> { header: string; cell: Snippet<[T]> }`.

| Component | Used here as |
|---|---|
| `PageHeader` `{ title; back?: { href; label }; actions?: Snippet }` | Home: `title="Students"`, no back. Student page: `title={student.label}`, `back={{ href: '#/', label: 'Back to students' }}`. `actions` left unset (free for later actions). |
| `ResponsiveList` `{ items; key; caption; primaryHeader; primary; columns; actionsHeader; actions }` | `items` = sorted students, `key` = `s => s.id`, `caption="Students"`, `primaryHeader="Student"`, `primary` = label link snippet, `columns` = `[{ header: 'Episodes', cell }, { header: 'Last episode', cell }]`, `actionsHeader="Actions"`, `actions` = snippet rendering `StudentRowActions`. Table at ≥ 48rem (768px), rows below — so 1280 = table, 390 = rows. |
| `MenuButton` `{ label; items; text? }` | Icon-only (no `text`), `label="More actions for <label>"`, `items={rowMenuItems(student)}`. |
| `Banner` `{ tone?; children; ondismiss?; dismissLabel? }` | `tone="info"` (role `status`), `ondismiss` → `log.clearUpdatedFromAnotherWindow()`, `dismissLabel="Dismiss"`. |
| `Button` `{ variant?; href?; onclick?; children }` | `variant="primary"` "Add your first student". |

Component tests: `src/test-setup.ts` defaults to `setViewportWide(true)`; call `setViewportWide(false)` from `src/lib/components/testing/match-media.ts` before `render` to test the phone layout. ResponsiveList renders nothing for empty `items`, which suits the empty state (the screen renders the empty state instead).

If the implemented components differ from spec 007's contract, follow the code and record the difference in `decisions.md`. If one lacks something needed here, extend it minimally in its own style (and keep its tests green) rather than building a one-off.

---

## Success Criteria
- [ ] `parseHash('')` and `parseHash('#/')` → `{ name: 'home' }`; `parseHash('#/students/a%2Fb')` → `{ name: 'student', studentId: 'a/b' }`; `parseHash('#/nope')`, `parseHash('#/students/')`, `parseHash('#/students/%E0%A4%A')` → `null`; `hrefFor({ name: 'student', studentId: 'a/b' })` → `'#/students/a%2Fb'`.
- [ ] Router: an unknown starting hash becomes `#/` with `current` home, and history length is unchanged.
- [ ] Router: a hashchange to a student route updates `current` and notifies subscribers; `subscribe` calls the listener immediately with the current route.
- [ ] Leave-guard: with a guard returning `false`, `navigate()` resolves `false`, `current` and `location.hash` are unchanged; a manual hash change (link/Back) is reverted so `location.hash` equals `hrefFor(current)` and `current` is unchanged.
- [ ] Leave-guard: a guard returning `true` or `Promise.resolve(true)` lets both `navigate()` and a manual hash change proceed; the guard receives the target `Route`.
- [ ] Leave-guard: after calling the unregister function, a previously refusing guard no longer blocks navigation.
- [ ] `sortStudentsByLabel` orders `['carl', 'Ben', 'amy']` as `['amy', 'Ben', 'carl']` and does not mutate its input.
- [ ] `episodeCountText(0)` → `'0 episodes'`, `(1)` → `'1 episode'`, `(5)` → `'5 episodes'`.
- [ ] `lastEpisodeDateTime` returns the latest `localDateTime` regardless of array order, and `null` for no episodes; `lastEpisodeText` returns `'No episodes yet'` for no episodes.
- [ ] `formatLocalDateTime('2026-11-28T10:15', 'en-US')` equals `'Nov 28, 2026, 10:15 AM'` after normalizing U+202F/U+00A0 to a plain space (ICU inserts a narrow no-break space before "AM").
- [ ] App with no students: shows `h1` "Students", the sentence "Safe Hands Log keeps a simple record of a student's hitting and their use of replacement skills, so you can share a clear picture with their family.", a button "Add your first student", the storage status text, and no `table`/column headers.
- [ ] App with students: rows appear in case-insensitive label order and each shows label, count text, and last-episode text (or "No episodes yet"); with `setViewportWide(true)` there is a `table` named "Students" with column headers "Student", "Episodes", "Last episode", "Actions"; with `setViewportWide(false)` there is no `table` and a `list` named "Students".
- [ ] Each row's label is a link whose `href` is `#/students/<encoded id>`; no "More" button is rendered in this story.
- [ ] `StudentRowActions` renders a "More" button named "More actions for <label>" when given one or more items (and choosing an item calls its `onselect`), and no "More" button when given none.
- [ ] App on `#/students/<id>`: `h1` is the label, a "Back to students" link points to `#/`, `document.title` is `<label> – Safe Hands Log`, and no `select`/`combobox` or link to another student route exists.
- [ ] App on `#/students/<missing id>`: shows the home screen and `location.hash` becomes `#/`; the same happens when the open student disappears after `log.reloadFromOtherWindow()`.
- [ ] Banner: after `log.reloadFromOtherWindow()` with changed stored data, the text "Changes made in another Safe Hands Log window are now shown here." and a "Dismiss" button appear and the list shows the reloaded students; clicking Dismiss removes the banner and `log.updatedFromAnotherWindow` is `false`. The banner also appears on a Student page.
- [ ] `StudentPageFrame` with no snippets renders only the header; with each snippet supplied, its content appears inside that area.
- [ ] E2E (built file, `file://`, network guard records no request or CSP violation): empty home; seeded home ordering and row text; clicking a row link and pressing Enter on a focused row link each open `#/students/<id>` with the label as `h1`; browser Back returns to the list; the back link returns to the list; reload on a student page stays on it; `#/nope` and `#/students/missing` show the list.
- [ ] E2E other window: with two pages of the same context open on the built file, saving in one (writing the stored record via `page.evaluate`) makes the banner appear in the other with the new data; Dismiss removes it.
- [ ] E2E harness: `checkScreen` runs for home-empty, home-students, and student at 390 and 1280; screenshots exist under `e2e-output/screenshots/`; zero axe violations; no horizontal scroll; all visible interactive elements ≥ 44×44. At 1280 the home list is a `table` with column headers; at 390 it is not a `table`.
- [ ] `Placeholder.svelte` and its test are deleted; `axe-core` tooling is a devDependency only and the build output check still passes; `pnpm type-check`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm test:e2e` all pass.

---

## Tasks

- [ ] **Routes and router:** `src/lib/navigation/routes.ts` + `routes.test.ts` (node), `router.ts` + `router.test.ts` (add `// @vitest-environment jsdom` at the top of the file; inject `window`). Covers parsing, normalization, subscription, navigate/replace, and the leave-guard criteria. Fully tested before App work begins.
- [ ] **Student summary helpers:** `src/lib/domain/student-summary.ts` + test (node). Sort, count text, last episode, formatting.
- [ ] **Screens and frame:** `src/lib/screens/StudentPageFrame.svelte`, `StudentScreen.svelte`, `StudentRowActions.svelte`, `StudentsScreen.svelte`, with component tests for the frame, row actions, and screen (empty state, ordering, row content, row links). Built on spec 007's components (see Depended-on contract); test the phone layout with `setViewportWide(false)`. Component tests that need snippets use `createRawSnippet` from `svelte`.
- [ ] **App shell and wiring:** rewrite `src/App.svelte` and `src/main.ts`; `src/App.svelte.test.ts` (render with a `StudentLog` over `MemoryStore` and a router over jsdom's `window`; reset `location.hash` between tests) covering route switching, unknown-id redirect, title, banner, no switcher. Delete `Placeholder.svelte` and its test.
- [ ] **E2E harness and screen e2e:** add `@axe-core/playwright` (devDependency); `e2e/support/app.ts`; `e2e/students.e2e.ts`; update `e2e/offline.e2e.ts` to assert the home `h1` "Students" instead of the placeholder text (and drop "placeholder" from its title); add `e2e-output/` to `.gitignore`; update `CLAUDE.md` Commands and add the short "Screens and navigation" section to `docs/ui.md`. Run the full gate.

---

## Considerations
- **CSP and axe.** The built file's CSP allows only inline scripts. `@axe-core/playwright` injects axe through Playwright's evaluate, which CSP does not block; do not set `bypassCSP` on the context (it would hide real CSP violations the network guard checks). If injection fails anyway, record why in `decisions.md` rather than weakening the guard.
- **Seeding.** Use `context.addInitScript` to write `localStorage` before the app script runs; guard it (e.g. only when the key is absent, or via a flag in `sessionStorage`) so a reload test does not re-seed over changes. `file://` pages in one Chromium context share `localStorage` and receive each other's `storage` events, which the other-window e2e relies on — the page that writes does not receive its own event, as in production.
- **Hash on first load.** Opening the built file has an empty hash; the router rewrites it to `#/` with `replaceState`, so the first Back press leaves the app as usual rather than bouncing.
- **jsdom hashchange is async.** In router/App tests, await a `hashchange` event (or `vi.waitFor`) after setting `location.hash`; reset to `#/` in `afterEach` and destroy the router so listeners don't leak across tests.
- **Narrow no-break space.** Current ICU formats en-US times as `10:15 AM`; e2e assertions on row date text should either normalize whitespace or compute the expected string with the same `Intl.DateTimeFormat` call in the page.
- **Banner focus.** Dismiss removes the focused button; move focus to `main h1` afterwards so keyboard users are not dropped to `<body>`.
- **axe default rules include best-practice checks** (`region`, `landmark-one-main`, `page-has-heading-one`, `empty-table-header`): every screen needs exactly one `main`, an `h1`, all content inside landmarks (shell header in `<header>`), and a non-empty (visually hidden) actions column header.
- **No stubs.** The empty-state button's handler is empty in this story; that is a transitional state inside the epic, not a shipped stub, because the add flow lands before the epic ships. Do not add "coming soon" text, disabled placeholders, or record/report links.
- **Target-size check scope.** Inline text links inside sentences are WCAG-exempt; none exist on these screens. If a later screen adds one, it can exclude it explicitly in the helper call rather than shrinking the rule.
- **Layering.** `student-summary.ts` lives in `domain/` and must not import Svelte; the router is plain TS too. Screens import from both, never the reverse.
