---
number: 028
story: STR-027
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: []
scope_files:
  - guides/guide.css
  - guides/quick-start.html
  - guides/teacher-guide.html
  - guides/faq.html
  - guides/illustrated-instructions.html
  - e2e/support/student-a.ts
  - e2e/support/screens.ts
  - e2e/support/guide-labels.ts
  - e2e/support/print.ts
  - e2e/guide-screens.e2e.ts
  - e2e/guide-labels.e2e.ts
  - e2e/fixtures/guides/**
  - e2e/release/guides.release.ts
  - playwright.release.config.ts
  - scripts/release.ts
  - scripts/release-check.ts
  - scripts/release-check.test.ts
  - tests/guide-stylesheet.test.ts
  - package.json
  - pnpm-lock.yaml
  - tsconfig.e2e.json
  - tsconfig.node.json
  - eslint.config.js
  - .prettierignore
  - .gitignore
  - CLAUDE.md
---

# Feature: Guide pipeline and release

## Summary
Builds the machinery every guide story relies on, without writing any guide content. It adds a `guides/` folder with one shared print stylesheet in the app's visual identity and four title-only guide sources. It adds one named screen list in the e2e support code, with the "Student A" pretend-student fixture. It defines a label-mark convention for guide HTML, and a label-conformance e2e in `pnpm test:e2e` that checks every marked label exists on its named screen in the built app. It adds `pnpm release`, which builds the app, captures each listed screen from that build, prints the four guides to letter PDFs, checks the PDFs, assembles `release/Safe Hands Log/`, zips it with `fflate`, and reads the zip back to check it. The app itself does not change.

---

## Requirements
- `guides/` holds `guide.css` and four sources: `quick-start.html`, `teacher-guide.html`, `faq.html`, `illustrated-instructions.html`. Each source links `guide.css` and contains only its title as an `<h1>`: "Quick Start", "Teacher Guide", "Frequently asked questions", "Illustrated Instructions".
- `guide.css` prints US letter pages. It uses the app's colour and type tokens, with the same names and values as `src/app.css`.
- One screen list in `e2e/support/screens.ts` names every screen a guide can mark or picture. Each entry gives a route hash, a width (390 or 1280), the students to seed, optional setup steps, and an optional element to crop the screenshot to.
- The "Student A" fixture (label "Student A", skills "Ask for help" and "Step away", a few episodes) lives in e2e support code only. Nothing under `src/` imports it.
- A guide marks an on-screen label it names with a `data-ui` attribute, and names the label's screen with `data-screen` on that element or an ancestor (convention below).
- `pnpm test:e2e` runs label conformance over all four guide sources. It fails when a marked label is not visible text or an accessible name on its named screen. It also fails when a mark names a screen not in the screen list, or names no screen at all.
- `pnpm test:e2e` also opens every screen-list entry from the built file. It fails if any entry makes a network request or its crop element is missing.
- `pnpm release` runs the seven steps in the story's order. Any failed check stops it with a plain one-line reason and a non-zero exit code.
- Screenshots are captured from the built file over `file://` with the network guard active. A network request during capture fails the release.
- Every page of every guide PDF is 612 x 792 pt. The Quick Start PDF is exactly one page.
- `release/Safe Hands Log/` holds exactly the five named files. The packaged HTML is byte-identical to `dist/Safe-Hands-Log.html` from the same run. The zip's entries are exactly `Safe Hands Log/` plus those five files under it.
- A guide that references an image that does not load fails the release.
- `pnpm build` is unchanged. `release/` and `guides/screenshots/` are git-ignored. `fflate` is a dev dependency only.
- `pnpm lint` and `pnpm type-check` cover all new TypeScript, HTML and CSS.

---

## Scope

### In Scope
- `guides/guide.css` and the four title-only sources.
- `e2e/support/student-a.ts`, `e2e/support/screens.ts` (with the screens the Quick Start needs), and `e2e/support/guide-labels.ts`.
- Label-conformance e2e with fixture guides proving each failure mode, and a screen-list smoke e2e.
- `pnpm release`: a Node orchestrator script, plus a separate Playwright config whose one spec captures screenshots and prints PDFs.
- Pure, unit-tested release checks in `scripts/release-check.ts`.
- An optional `printBackground` argument on `printToPdf`, so guide colours print.
- Ignore entries, tsconfig includes, the `fflate` dev dependency, and the CLAUDE.md Commands entry.

### Out of Scope
- Any guide content beyond the title (STR-028 to STR-032).
- Callout overlays and the Illustrated Instructions layout (STR-031).
- Any change under `src/`.
- Publishing the release anywhere.
- Screen-list entries that only later guides need. Later stories add them.

---

## Technical Approach

- **Entry points:**
  - `pnpm release` runs `node scripts/release.ts`. Node 24 strips TypeScript types natively, so no new runner is needed.
  - `pnpm test:e2e` is unchanged. It picks up the new `*.e2e.ts` files.
- **Why both a Node script and a Playwright project:**
  - The e2e support code imports app domain modules with extensionless imports (`src/lib/domain/storage.ts` imports `'./model'`). Node's type stripping cannot resolve those, but Playwright's runner can.
  - So the browser work (capture, print, PDF checks) runs as a Playwright project: `pnpm exec playwright test -c playwright.release.config.ts`.
  - The Node script orchestrates and does the file and zip work.
  - Every relative import in `scripts/release.ts` and `scripts/release-check.ts` must carry its `.ts` extension and use only erasable TypeScript syntax: no enums, namespaces or parameter properties. Add `"erasableSyntaxOnly": true` to `tsconfig.node.json` so type-check enforces this.
- **`scripts/release.ts`, in order:**
  1. Delete `release/` and `guides/screenshots/`, so a stale picture or PDF can never ship.
  2. Run `pnpm build`, with output inherited.
  3. Run `pnpm exec playwright test -c playwright.release.config.ts`. That spec does story steps 2 to 4: capture, print, and check the PDFs, writing PDFs straight into `release/Safe Hands Log/`.
  4. Copy `dist/Safe-Hands-Log.html` into the folder. Check the copy is byte-identical (`Buffer.equals`). Check the folder's file list with `folderProblems`.
  5. Build the zip with `buildReleaseZip` and write `release/Safe-Hands-Log.zip`.
  6. Read the zip back from disk with `zipEntryNames`, then check it with `zipEntryProblems`.
  - Spawn children with `spawnSync` and `stdio: 'inherit'`.
  - On a non-zero child exit, or any non-empty problem list, print `Release failed: <reason>` to stderr. The reason is one plain sentence, for example `Release failed: printing the guides failed; see the Playwright output above.` Then set `process.exitCode = 1` and stop.
  - On success, print the folder and zip paths.
- **`scripts/release-check.ts`:** pure functions and constants with no browser, unit-tested in `scripts/release-check.test.ts`. That file is already in the vitest unit project via `scripts/**/*.test.ts`.
- **`playwright.release.config.ts`:**
  - `testDir: 'e2e/release'`, `testMatch: '**/*.release.ts'`.
  - `workers: 1`, `forbidOnly: true`, `reporter: 'list'`.
  - Same chromium project as `playwright.config.ts`.
  - The main config's `testMatch: '**/*.e2e.ts'` does not match `*.release.ts`, so `pnpm test:e2e` never runs the release spec.
- **`e2e/release/guides.release.ts`:** `test.describe.configure({ mode: 'serial' })`, then two tests in order.
  - **"captures every screen in the screen list":**
    - For each entry, call `openGuideScreen`.
    - Save `guides/screenshots/<name>.png`: `crop(page).screenshot()` when the entry has `crop`, otherwise `page.screenshot({ fullPage: true })`.
    - Call `expectNoNetwork(record)`, then close the context.
  - **"prints every guide to a letter PDF":** for each `GUIDES` entry:
    - Open `pathToFileURL(source)` in a fresh page (`waitUntil: 'load'`).
    - Fail if any `<img>` has `naturalWidth === 0`, with the message `<source> shows an image that did not load: <src>`.
    - Fail on any request whose URL is not `file:` or `data:`.
    - Call `printToPdf(page, join(RELEASE_FOLDER, pdf), { printBackground: true })`.
    - Assert `pdfProblems(pdf, printed, { exactPageCount })` is `[]`, with the problems as the assertion message.
- **`e2e/support/print.ts`:** extend to `printToPdf(page, savePath?, options?: { printBackground?: boolean })`. Pass `printBackground: options?.printBackground ?? false` to `page.pdf`. Existing callers are unchanged. Do not write a second PDF reader.
- **`e2e/support/guide-labels.ts`:**
  - `readLabelMarks(page, htmlPath)` opens the guide over `file://`. It returns every `[data-ui]` element as a `LabelMark`.
  - `labelProblems(browser, htmlPath)` reads the marks and groups them by screen.
    - Unknown or missing screens are reported without opening the app.
    - For each known screen, it opens the screen with `openGuideScreen`, checks each label with `isLabelOnScreen`, then closes the context.
  - The guard registers `exposeBinding` once per context, so each screen needs a fresh context. That is why the function takes a `Browser`, not a `Page`.
- **`isLabelOnScreen(page, mark)`:** true when any of the following has a visible match.
  - **`exact` mode:**
    - `page.getByText(label, { exact: true })`
    - `page.getByLabel(label, { exact: true })`
    - `page.getByRole(role, { name: label, exact: true })` for each role in `button`, `link`, `heading`, `radio`, `checkbox`, `textbox`, `combobox`, `tab`, `menuitem`, `dialog`, `region`, `list`.
  - **`contains` mode:** the same locators with a case-sensitive `RegExp` built from the escaped label.
  - Visible means `locator.filter({ visible: true }).count() > 0`.
- **`e2e/guide-labels.e2e.ts`:**
  - **"every label a guide marks is on its screen":** loop over `GUIDES` and assert `labelProblems` is `[]` for each. The problem list is the assertion message.
  - Fixture tests over `e2e/fixtures/guides/`. Each asserts the exact problem strings returned:
    - `good-labels.html`: one exact mark and one `contains` mark, both real → `[]`.
    - `wrong-label.html`: mark "Add a pupil" on `students-empty` → one problem naming the label and screen.
    - `unknown-screen.html`: `data-screen="no-such-screen"` → one problem naming the unknown screen.
    - `no-screen.html`: a mark with no `data-screen` ancestor → one problem.
- **`e2e/guide-screens.e2e.ts`:** "every screen in the screen list opens offline".
  - For each entry: `openGuideScreen`, then expect `crop(page)` visible when `crop` is set, then `expectNoNetwork`.
  - This proves in `pnpm test:e2e` that entries added by later stories still work, rather than finding out only at release.
- **`tests/guide-stylesheet.test.ts`** (vitest unit project):
  - **Token sync:** every `--color-*` and `--font-sans` custom property declared in `guides/guide.css` has the same value as the same property in `src/app.css`'s `@theme`. Compare with whitespace collapsed, and fail on any name that is not in `app.css`.
  - **No stray colours:** `guide.css` has no hex colour literal outside its `:root` token block.
  - **Every source uses it:** each of the four guide sources contains `<link rel="stylesheet" href="guide.css">`.

- **Data model:**

```ts
// e2e/support/screens.ts
import type { Browser, BrowserContext, Locator, Page } from '@playwright/test';
import type { Student } from '../../src/lib/domain/model.ts';
import type { GuardRecord } from './network-guard.ts';
import type { ScreenWidth } from './app.ts';

export interface GuideScreen {
  /** Route hash, e.g. '#/students/student-a/record'. */
  hash: string;
  width: ScreenWidth;
  /** Viewport height; defaults to openApp's 900. */
  height?: number;
  /** Students seeded before the app script runs; [] for an empty app. */
  students: Student[];
  /** Steps after the route loads, e.g. opening a dialog. Must leave the screen as pictured. */
  setup?: (page: Page) => Promise<void>;
  /** Element the screenshot is cropped to; whole page when absent. */
  crop?: (page: Page) => Locator;
}
```

- **Exposed contract (STR-028, STR-031 and later guide stories build on this):**
  - **Files:**
    - Stylesheet: `guides/guide.css`.
    - Sources: `guides/quick-start.html`, `guides/teacher-guide.html`, `guides/faq.html`, `guides/illustrated-instructions.html`.
    - Screenshots: `guides/screenshots/<screen-name>.png`, git-ignored, written only by `pnpm release`. A guide references one as `<img src="screenshots/<screen-name>.png" alt="…">`.
    - PDFs: `release/Safe Hands Log/Safe-Hands-Log-{Quick-Start,Teacher-Guide,FAQ,Illustrated-Instructions}.pdf`.
    - Zip: `release/Safe-Hands-Log.zip`.
  - **Screen list:**
    - `export const GUIDE_SCREENS = { ... } satisfies Record<string, GuideScreen>;`
    - `export type GuideScreenName = keyof typeof GUIDE_SCREENS;`
    - `export function openGuideScreen(browser: Browser, screen: GuideScreen): Promise<{ context: BrowserContext; page: Page; record: GuardRecord }>`. It creates a new context, calls `openApp` with the entry's width, height, hash and students, then runs `setup`. The caller closes the context.
    - Keys are kebab-case and are the names used in `data-screen` and in screenshot filenames. Later stories add entries to this object; they do not create a second list.
  - **Initial entries.** All use the Student A fixture where a student is needed.

    | Name | Hash | Width | Setup / crop |
    | --- | --- | --- | --- |
    | `students-empty` | `#/` | 1280 | no students |
    | `add-student-dialog` | `#/` | 1280 | no students; setup clicks "Add your first student"; crop to `getByRole('dialog', { name: 'Add a student' })` |
    | `students` | `#/` | 1280 | `[STUDENT_A]` |
    | `student` | `#/students/student-a` | 1280 | |
    | `record` | `#/students/student-a/record` | 390 | height 664 |
    | `report` | `#/students/student-a/report` | 1280 | |
  - **Fixture:** `e2e/support/student-a.ts` exports `STUDENT_A: Student`, with these fields:
    - `id: 'student-a'`, `label: 'Student A'`.
    - `skills: ['Ask for help', 'Step away']`.
    - `episodeDescription: DEFAULT_EPISODE_DESCRIPTION`.
    - Four episodes on fixed dates in one week of 2026-11. Mix hits and skill uses; each skill is used at least once, and at least one episode is a hit without a skill.
  - **Label-mark convention.** It is plain static attributes, readable without running scripts, and it has no effect on layout.
    - `data-ui` on an element marks its text content as an on-screen label. The label is the element's `textContent`, trimmed with whitespace collapsed. Guide wording and the app label must therefore match.
    - `data-ui` with no value, or `data-ui="exact"`, requires an exact match. `data-ui="contains"` allows the label to appear inside longer on-screen text, for example "Saved for" inside "Saved for Student A".
    - `data-screen="<GuideScreenName>"` names the screen. The nearest element carrying it, from the mark up through its ancestors, wins. Put it on a `<section>` to cover many marks, or on the mark itself to override.
    - `guide.css` styles `[data-ui]` bold, matching the original guides' bold labels. Guide sources contain no `<script>`.
    - Example: `<section data-screen="record"><p>Click <b data-ui>Save episode</b>.</p></section>`.

      ```ts
      export type LabelMatch = 'exact' | 'contains';
      export interface LabelMark { guide: string; label: string; match: LabelMatch; screen: string | null }
      export function readLabelMarks(page: Page, htmlPath: string): Promise<LabelMark[]>;
      export function labelProblems(browser: Browser, htmlPath: string): Promise<string[]>;
      ```

  - **Release constants** (`scripts/release-check.ts`):

    ```ts
    export const RELEASE_DIR = 'release';
    export const RELEASE_FOLDER_NAME = 'Safe Hands Log';
    export const RELEASE_ZIP_NAME = 'Safe-Hands-Log.zip';
    export interface GuideSource { source: string; pdf: string; title: string; exactPageCount?: number }
    export const GUIDES: readonly GuideSource[] = [
      { source: 'guides/quick-start.html', pdf: 'Safe-Hands-Log-Quick-Start.pdf', title: 'Quick Start', exactPageCount: 1 },
      { source: 'guides/teacher-guide.html', pdf: 'Safe-Hands-Log-Teacher-Guide.pdf', title: 'Teacher Guide' },
      { source: 'guides/faq.html', pdf: 'Safe-Hands-Log-FAQ.pdf', title: 'Frequently asked questions' },
      { source: 'guides/illustrated-instructions.html', pdf: 'Safe-Hands-Log-Illustrated-Instructions.pdf', title: 'Illustrated Instructions' },
    ];
    /** 'Safe-Hands-Log.html' (BUILT_FILE_NAME) then the four PDF names, in GUIDES order. */
    export const RELEASE_FILE_NAMES: readonly string[];
    export interface PdfPages { pageCount: number; pageSizesPt: { width: number; height: number }[] }
    export function pdfProblems(fileName: string, pdf: PdfPages, options?: { exactPageCount?: number }): string[];
    export function folderProblems(fileNames: string[]): string[];
    export function zipEntryProblems(entryNames: string[]): string[];
    export function buildReleaseZip(files: Record<string, Uint8Array>): Uint8Array; // keys are bare file names
    export function zipEntryNames(zip: Uint8Array): string[];
    ```

    `PdfPages` is structurally the same as `PrintedPdf`. It is declared here so the Node-side module needs no import from e2e code.
  - **Commands:**
    - `pnpm release`: the full pipeline.
    - `pnpm test:e2e`: includes conformance and the screen smoke test.
    - `pnpm exec playwright test -c playwright.release.config.ts`: capture and print only, against an existing `dist/`. Useful while writing a guide.

- **Key design decisions:**
  - **Label = text content, with no separate attribute value for the label.** Guide wording therefore cannot silently diverge from the label it claims to name. `contains` exists only for labels the app shows with a variable tail.
  - **Marks are read through Chromium's DOM, not a regex or a new HTML-parser dependency.** Playwright is already installed and handles nesting and `closest()` correctly.
  - **The fixture is keyed `student-a`,** so routes in the screen list are stable, readable strings.
  - **Screenshots live beside the guides, in `guides/screenshots/`,** so a guide's relative `<img src>` works whether printed or opened in a browser. They are written only by the release run.
  - **Guide tokens are copied into `guide.css`,** not imported from `src/app.css`. `app.css` is Tailwind input and cannot be linked from plain HTML. A unit test keeps the copied values in sync.
  - **Guides print with backgrounds on.** This differs from the staff sheet's black on white because the epic requires the guides to "look like the app".

---

## Success Criteria
- [ ] On a clean checkout, after install, `pnpm release` exits 0. `release/Safe Hands Log/` then holds exactly `Safe-Hands-Log.html`, `Safe-Hands-Log-Quick-Start.pdf`, `Safe-Hands-Log-Teacher-Guide.pdf`, `Safe-Hands-Log-FAQ.pdf` and `Safe-Hands-Log-Illustrated-Instructions.pdf`, and `release/Safe-Hands-Log.zip` exists.
- [ ] `zipEntryNames` on the written zip returns exactly the set `Safe Hands Log/`, `Safe Hands Log/Safe-Hands-Log.html`, `Safe Hands Log/Safe-Hands-Log-Quick-Start.pdf`, `Safe Hands Log/Safe-Hands-Log-Teacher-Guide.pdf`, `Safe Hands Log/Safe-Hands-Log-FAQ.pdf`, `Safe Hands Log/Safe-Hands-Log-Illustrated-Instructions.pdf`. `zipEntryProblems` returns a problem for a missing entry, an extra entry, and an entry outside the folder (unit tests).
- [ ] `buildReleaseZip` → `zipEntryNames` round-trips: the returned names include the `Safe Hands Log/` directory entry (unit test).
- [ ] `folderProblems` returns `[]` for exactly the five names, and a problem for a missing or extra file (unit tests).
- [ ] The packaged `Safe-Hands-Log.html` is byte-identical to `dist/Safe-Hands-Log.html` from the same run. The release script checks this and fails otherwise.
- [ ] `pdfProblems` returns `[]` for all pages at 612 x 792. It returns a problem naming the file for a page at any other size (for example 595 x 842), and for a two-page PDF when `exactPageCount: 1` (unit tests).
- [ ] `pdfProblems` returns a problem for a zero-page PDF (unit test).
- [ ] The release run asserts `pdfProblems` for every guide, with `exactPageCount: 1` for the Quick Start only.
- [ ] Each of the four guide sources links `guide.css`. Every colour and font token in `guide.css` equals its `src/app.css` value, and `guide.css` has no hex colour outside its token block (`tests/guide-stylesheet.test.ts`).
- [ ] Guide PDFs are printed with `printBackground: true`. `printToPdf` called without the new options argument still prints exactly as before.
- [ ] `pnpm test:e2e` runs `e2e/guide-labels.e2e.ts`, which passes on the four skeleton guides. Its fixture tests assert:
  - `wrong-label.html` (mark "Add a pupil" on `students-empty`) yields exactly one problem naming "Add a pupil" and `students-empty`;
  - `unknown-screen.html` yields one problem naming `no-such-screen`;
  - `no-screen.html` yields one problem for the mark with no screen;
  - `good-labels.html`, with exact mark "Add your first student" on `students-empty` and contains mark "Student" on `students`, yields `[]`.
- [ ] `pnpm test:e2e` runs `e2e/guide-screens.e2e.ts`. Every `GUIDE_SCREENS` entry opens from the built file with no network request or CSP violation, and its crop element, if any, is visible.
- [ ] During `pnpm release`, each screen is captured through `openApp` (guard active) and followed by `expectNoNetwork`. `guides/screenshots/` holds one PNG per `GUIDE_SCREENS` key after the run.
- [ ] A failing step makes `pnpm release` exit non-zero, with stderr starting `Release failed:` followed by a plain sentence.
- [ ] `pnpm build` still writes only `dist/Safe-Hands-Log.html` and its output check passes. No release file appears in `dist/`.
- [ ] `git check-ignore release/x guides/screenshots/x` reports both as ignored. `fflate` is in `devDependencies` only, and nothing under `src/` imports `fflate` or `e2e/support/student-a.ts`.
- [ ] `pnpm lint` and `pnpm type-check` pass. `playwright.release.config.ts` and `e2e/release/**` are type-checked by `tsconfig.e2e.json`, and `scripts/release*.ts` by `tsconfig.node.json`.
- [ ] CLAUDE.md's Commands section lists `pnpm release` and what it produces.

---

## Tasks

- [ ] **Release checks and zip (pure):**
  - Add `fflate` as a dev dependency.
  - Write `scripts/release-check.ts` (constants, `pdfProblems`, `folderProblems`, `zipEntryProblems`, `buildReleaseZip`, `zipEntryNames`) test-first in `scripts/release-check.test.ts`.
  - Add `"erasableSyntaxOnly": true` to `tsconfig.node.json`.
  - Fully tested before the release script uses it.
- [ ] **Guides and stylesheet:**
  - Write `guides/guide.css`: `@page { size: letter; margin: … }`, a `:root` token block copied from `src/app.css`, `print-color-adjust: exact`, headings in primary green, `[data-ui]` bold, `img { max-width: 100% }`, and a screen-only preview at letter width on the canvas colour.
  - Write the four title-only sources: `<!doctype html>`, `<meta charset>`, `<title>Safe Hands Log – <title></title>`, the `guide.css` link and the `<h1>`.
  - Write `tests/guide-stylesheet.test.ts` first.
  - Files must pass Prettier.
- [ ] **Screen list, fixture and conformance:**
  - Write `e2e/support/student-a.ts`, `e2e/support/screens.ts` (`GUIDE_SCREENS`, `openGuideScreen`) and `e2e/support/guide-labels.ts`.
  - Write the fixture guides in `e2e/fixtures/guides/`, plus `e2e/guide-labels.e2e.ts` and `e2e/guide-screens.e2e.ts`.
  - Confirm each initial entry's labels against the app (`Add your first student`, `Add a student`) by running the smoke test.
- [ ] **Capture, print and release orchestration:**
  - Extend `printToPdf` with `options.printBackground`.
  - Add `playwright.release.config.ts` and `e2e/release/guides.release.ts`.
  - Write `scripts/release.ts` and add `"release": "node scripts/release.ts"` to `package.json`.
  - Add `playwright.release.config.ts` to the `tsconfig.e2e.json` include list.
  - Run `pnpm release` end to end on a clean tree, and check that a deliberately broken guide image or a two-page Quick Start makes it fail with a plain message. Revert the breakage afterwards.
- [ ] **Ignores and docs:**
  - Add `release/` and `guides/screenshots/` to `.gitignore`, and both to `.prettierignore`.
  - Add `release/` and `guides/screenshots/` to the `eslint.config.js` ignores.
  - Add the `pnpm release` entry, and the release-only Playwright command, to CLAUDE.md Commands.

---

## Considerations
- **Seeded students persist per context.** `openApp`'s seeding init script and `guardNetwork`'s `exposeBinding` are both per-context, and `exposeBinding` throws if registered twice. Every screen therefore needs its own `browser.newContext()`. Close it afterwards.
- **`page.pdf` drops backgrounds by default.** Without `printBackground: true`, the guides' tinted panels and any filled headings print white. The existing staff sheet and report prints must keep the default (`false`).
- **`preferCSSPageSize: true` is already set in `printToPdf`.** `guide.css` must declare `@page { size: letter }` (unnamed). Do not reuse the app's named `staff-sheet` page.
- **Directory entries in `fflate`.** fflate's nested-object input does not emit a directory entry for the folder. Build a flat map that includes the key `'Safe Hands Log/'` with `new Uint8Array(0)`, then the five `'Safe Hands Log/<name>'` keys. The read-back check expects the directory entry.
- **Node type stripping is strict.** `scripts/release.ts` cannot import anything under `e2e/` or `src/`. It may import `scripts/build-output-check.ts` for `BUILT_FILE_NAME`: that file imports only `node:` modules and a type from `vite`. Type-only imports are erased, but keep `import type` explicit.
- **Skeleton guides have no marks,** so the real-guide conformance test passes trivially for now. The fixture tests are what prove the check works. Do not weaken them.
- **The Quick Start skeleton is one page by construction.** The one-page check becomes meaningful when STR-028 fills it in.
- **"No-Hitting" filenames are retired.** Nothing produced here uses the original's names.
- **Release output is the lead's reading copy.** The PDFs stay in `release/Safe Hands Log/` after the run. Do not delete them on success.
- **Assumption (record in decisions.md):** guide `<h1>` text is exactly the story's titles. The `<title>` element carries the product name, "Safe Hands Log – Quick Start". STR-028 and later may reword the visible heading to match the original (for example "Safe Hands Log Quick Start").
