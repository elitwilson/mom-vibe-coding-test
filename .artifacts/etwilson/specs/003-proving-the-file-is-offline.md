---
number: 003
story: STR-003
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-001, STR-002]
scope_files:
  - scripts/build-output-check.ts
  - scripts/build-output-check.test.ts
  - vite.config.ts
  - playwright.config.ts
  - e2e/**
  - package.json
  - pnpm-lock.yaml
  - tsconfig*.json
  - eslint.config.*
  - vitest.config.*
  - .gitignore
  - CLAUDE.md
---

# Feature: Proving the file is offline

## Summary
Two automated proofs that the shipped `Safe-Hands-Log.html` is one self-contained file that makes no network requests. First, the build command itself fails if the output folder holds anything but that one file, or if the file contains a reference that would load something external. Second, a Playwright end-to-end test opens the built file over `file://` in headless Chromium, checks the placeholder "Safe Hands Log" renders, and fails if the page attempts any request other than loading itself. The Playwright setup is a conventional config and test folder so later themes can add phone-width screenshot and print-to-PDF tests to it. Together with STR-001's CSP meta tag, these are the epic's three layers of defense.

---

## Requirements
- Running the build command on the project as it stands succeeds and leaves exactly `Safe-Hands-Log.html` in the output folder.
- The build command exits non-zero if the output folder contains any file other than `Safe-Hands-Log.html` (including files in subfolders), or if `Safe-Hands-Log.html` is missing. The message names each unexpected file (or the missing one).
- The build command exits non-zero if the built HTML contains an external load, and the message quotes the offending reference. External loads are:
  - a `src` or `href` attribute (or JS property assignment of the same form, e.g. `x.src="…"`) whose value is a remote target
  - a CSS `url(…)` whose argument is a remote target
  - a static `import … from "…"`, bare `import "…"`, CSS `@import "…"`, or dynamic `import("…")` of a remote target
  - a `fetch("…")` of a remote target
- A remote target is a URL beginning with a scheme other than `data:` or `blob:` (e.g. `http:`, `https:`, `ftp:`), or protocol-relative `//`. Matching is case-insensitive and tolerates whitespace and single, double, or backtick quotes, and unquoted attribute values.
- The check does not flag: bare words `import`, `fetch`, `href`, `src`; `data:` and `blob:` URLs; relative paths; namespace URI strings not in a load context (e.g. `xmlns="http://www.w3.org/2000/svg"`, `"http://www.w3.org/1999/xlink"` as a JS string argument).
- The end-to-end test opens the built file through a `file://` URL in headless Chromium and finds the text "Safe Hands Log".
- The end-to-end test fails if the page attempts any request whose URL is not the built file's own `file://` URL, excluding `data:` and `blob:` URLs. An attempt counts whether it reaches the network layer or is blocked by the CSP.
- One documented command in `CLAUDE.md` builds the file and runs the end-to-end tests.
- Following the Install entry in `CLAUDE.md` on a fresh checkout installs Playwright's Chromium.
- Type-check, lint, and unit tests still pass, and the new TypeScript files are covered by type-check and lint.

---

## Scope

### In Scope
- A pure TypeScript build-output checker plus a Vite plugin that runs it after every production build
- Unit tests for the checker
- Playwright (`@playwright/test`, dev dependency) with a Chromium-only config
- A reusable `e2e/support/` module: the built file's URL and a network guard that records request attempts and CSP violations
- The offline end-to-end test, plus a self-test proving the network guard detects a remote load (using small fixture HTML files)
- `CLAUDE.md` Install and Commands entries appended

### Out of Scope
- Firefox, WebKit, phone-width screenshots, print-to-PDF
- Changing STR-001's CSP, unless the e2e test shows it fails to block or allow what the epic requires (record any such change in `decisions.md`)
- CI, git hooks
- Any product behavior or UI change beyond what the negative-verification step temporarily adds (and reverts)

---

## Technical Approach

- **Entry points / interfaces:**
  - `pnpm build` (owned by STR-001) — the check runs inside it via a Vite plugin, so no script change is needed for the build itself.
  - `pnpm test:e2e` — new script: `pnpm build && playwright test`.
  - Install entry becomes `pnpm install && pnpm exec playwright install chromium` (append the second command; do not rewrite other parts of the entry).

- **Key modules / components:**
  - `scripts/build-output-check.ts` — pure functions plus the Vite plugin factory. No Svelte, no DOM. The plugin does the I/O (list the output folder recursively, read the HTML) and delegates all judgement to the pure functions so they test without a build or the filesystem.
  - `vite.config.ts` — add `buildOutputCheck()` to `plugins`, after the single-file plugin. Vite bundles the config and its relative imports itself, so the TS checker needs no separate runner (no `tsx`/`ts-node`).
  - `playwright.config.ts` — `testDir: 'e2e'`, `testMatch: '**/*.e2e.ts'`, one project using `devices['Desktop Chrome']`, headless, no `webServer`, `forbidOnly: true`. Later themes add projects (phone width) or tests to this config.
  - `e2e/support/built-file.ts` — resolves the built file path and its `file://` URL.
  - `e2e/support/network-guard.ts` — attaches listeners to a browser context and page, returns the recorded attempts.
  - `e2e/offline.e2e.ts` — the real test against the built file.
  - `e2e/network-guard.e2e.ts` + `e2e/fixtures/*.html` — proves the guard catches a remote load both when no CSP is present (request path) and when a CSP blocks it (violation path).

- **Data model:**
  ```ts
  type ExternalReferenceKind = 'attribute' | 'css-url' | 'import' | 'fetch';
  interface ExternalReference { kind: ExternalReferenceKind; match: string } // match = the offending source text, trimmed to ~120 chars
  interface GuardRecord { requests: string[]; cspViolations: string[] }      // URLs
  ```

- **Exposed contract** (later themes reuse the e2e support modules):
  - `scripts/build-output-check.ts`
    - `export const BUILT_FILE_NAME = 'Safe-Hands-Log.html'`
    - `export function findExternalReferences(html: string): ExternalReference[]`
    - `export function checkOutputFiles(relativePaths: string[]): string[]` — returns error messages; empty array means the folder contents are exactly `[BUILT_FILE_NAME]`. Paths use `/` separators.
    - `export function buildOutputCheck(): import('vite').Plugin` — `name: 'build-output-check'`, `apply: 'build'`, `enforce: 'post'`; captures `config.build.outDir` (resolved against `config.root`) in `configResolved`; in `closeBundle` lists the folder, runs both checks, and throws one `Error` whose message starts `Build output check failed:` followed by one line per problem.
  - `e2e/support/built-file.ts`
    - `export const builtFilePath: string` — absolute path to `<repo>/dist/Safe-Hands-Log.html`
    - `export const builtFileUrl: string` — `pathToFileURL(builtFilePath).href`
  - `e2e/support/network-guard.ts`
    - `export async function guardNetwork(context: BrowserContext, allowedUrl: string): Promise<GuardRecord>` — must be called before navigation. Returns a live record object that fills as the page runs.

- **Network guard mechanics:**
  - `context.on('request', …)` records every request URL except `allowedUrl` and URLs starting with `data:` or `blob:`. Compare URLs after normalizing with `new URL(...).href` so encoding differences in the path do not cause false failures. Other `file://` URLs (e.g. a relative `./x.js` that resolved next to the file) are recorded — they are not the file itself.
  - `context.route(url => isRecorded(url), route => route.abort())` so nothing recorded actually reaches the network during the test. (Route does not intercept `file://`; that is fine — local file reads are still caught by the request listener.)
  - `context.addInitScript` registers a `securitypolicyviolation` listener on `document` that pushes `e.blockedURI` onto a window array; `context.exposeBinding` (or `exposeFunction`) forwards each violation to the Node-side `cspViolations` list. This matters because Chromium blocks CSP-disallowed loads before they become requests, so a request listener alone would never see them — and with STR-001's CSP in place, that is exactly what happens to a stray external image or fetch.
  - The test asserts after the page is loaded and idle (`waitUntil: 'load'`, then a short `page.waitForLoadState('networkidle')`) that both lists are empty, printing the recorded URLs on failure.

- **Key design decisions:**
  - **Check as a Vite plugin, not a post-build shell step.** It runs inside `pnpm build` with no extra script plumbing, reads the actual resolved `outDir` instead of hardcoding it, and lets the checker stay TypeScript without adding a TS runner dependency.
  - **Read the folder from disk in `closeBundle`**, not the in-memory bundle, so files copied from `public/` or emitted by other plugins are caught too.
  - **Load-context regexes, not a word search.** One regex per kind, each requiring a load context immediately followed by a remote target, so minified framework code and namespace strings pass.
  - **e2e files use `*.e2e.ts`**, not `*.spec.ts`/`*.test.ts`, so Vitest's default include never picks them up regardless of how STR-002 configures Vitest, and Playwright's `testMatch` never picks up unit tests.
  - **`test:e2e` builds first.** The test always runs against a fresh file; one command, no ordering to remember.
  - **Two detection paths in the guard** (requests and CSP violations) so the third layer of defense works whether or not the CSP is present — each layer catches what the others could miss.

---

## Success Criteria
- [ ] `pnpm build` passes on the project as it stands; afterwards `dist/` contains exactly `Safe-Hands-Log.html`.
- [ ] `checkOutputFiles(['Safe-Hands-Log.html'])` returns `[]`; `checkOutputFiles(['Safe-Hands-Log.html', 'assets/index.js'])` returns a message containing `assets/index.js`; `checkOutputFiles([])` returns a message saying `Safe-Hands-Log.html` is missing.
- [ ] `findExternalReferences` flags each of: `<img src="https://x.test/a.png">`, `<script src=//cdn.test/a.js>`, `<link href='HTTP://x.test/a.css'>`, `background:url( "https://x.test/f.woff2" )`, `@import "https://x.test/a.css"`, `import x from"https://x.test/m.js"`, `import("https://x.test/m.js")`, `` fetch(`https://x.test/api`) `` — and each result has the matching `kind`.
- [ ] `findExternalReferences` returns `[]` for each of: `xmlns="http://www.w3.org/2000/svg"`, `setAttributeNS("http://www.w3.org/1999/xlink",n,v)`, `<img src="data:image/png;base64,AAAA">`, `url(data:font/woff2;base64,AAAA)`, `fetch("blob:null/1")`, `<a href="#top">`, `import{a as b}from"./x.js"`, and text containing the bare words `import fetch href src`.
- [ ] The plugin is wired into the build: with a temporary `<img src="https://example.com/x.png">` in `index.html`, `pnpm build` exits non-zero and the output contains `Build output check failed:` and `https://example.com/x.png`. Reverted afterwards; the result is recorded in `decisions.md`.
- [ ] With a temporary file in `public/` (or a temporary config change that emits a second file), `pnpm build` exits non-zero naming the extra file. Reverted afterwards; recorded in `decisions.md`.
- [ ] `pnpm test:e2e` builds, then passes: the offline test opens `builtFileUrl` (a `file://` URL) in headless Chromium and finds the text "Safe Hands Log".
- [ ] The network-guard self-test passes: loading `e2e/fixtures/remote-image-no-csp.html` records the image URL in `requests`, and loading `e2e/fixtures/remote-image-with-csp.html` (CSP `default-src 'none'`) records it in `cspViolations`.
- [ ] Negative verification of the real test: temporarily adding `fetch("https://example.com/")` (or an external image) to the placeholder component makes `pnpm test:e2e` fail and print the offending URL. Reverted afterwards; recorded in `decisions.md`.
- [ ] `CLAUDE.md` Install entry includes `pnpm exec playwright install chromium` next to `pnpm install`, and the Commands section lists `pnpm test:e2e` as the end-to-end command, noting that it builds first. Existing entries (from STR-001/STR-002) are kept.
- [ ] `@playwright/test` is in `devDependencies` only; the built HTML does not contain the string `playwright`.
- [ ] The project's type-check command reports an error when one is introduced in `scripts/build-output-check.ts` or an `e2e/*.ts` file; lint covers those files; unit tests, type-check and lint all pass.

---

## Tasks

- [ ] **External-reference matcher and output-file check (TDD):** Write `scripts/build-output-check.test.ts` covering the flag/pass cases in the criteria, then implement `findExternalReferences`, `checkOutputFiles`, and `BUILT_FILE_NAME` in `scripts/build-output-check.ts`. Make sure Vitest's include matches `scripts/**/*.test.ts` and the type-check and lint commands cover `scripts/` (adjust `tsconfig*.json` / `vitest.config.*` / `eslint.config.*` as needed). Must pass before the next task.
- [ ] **Wire the check into the build:** Add `buildOutputCheck()` to `scripts/build-output-check.ts` and register it in `vite.config.ts` after the single-file plugin. Run `pnpm build` (must pass), then do the two temporary negative checks (external `src`, extra output file), revert, and record results in `decisions.md`. If the current Svelte/Tailwind output trips the matcher, fix the matcher (with a new unit test for that input), never by allow-listing the build output.
- [ ] **Playwright harness and network guard:** Add `@playwright/test`, `playwright.config.ts`, `e2e/support/built-file.ts`, `e2e/support/network-guard.ts`, the two fixtures, and `e2e/network-guard.e2e.ts`. Add `test:e2e` to `package.json`. Ensure type-check and lint cover `e2e/` and `playwright.config.ts`, and add Playwright's output folders (`test-results/`, `playwright-report/`) to `.gitignore`.
- [ ] **Offline end-to-end test:** Write `e2e/offline.e2e.ts` using the guard and `builtFileUrl`; assert the text "Safe Hands Log" is visible and both guard lists are empty. Run `pnpm test:e2e` (must pass), do the temporary negative verification on the placeholder, revert, record in `decisions.md`.
- [ ] **Document commands:** Append the Playwright install to the Install entry and add the `pnpm test:e2e` line to the Commands section of `CLAUDE.md`. Run type-check, lint, unit tests, build and e2e one final time.

---

## Considerations
- **Contract assumed from STR-001** (its spec was drafted in parallel): the build script is `pnpm build`, the output folder is Vite's default `dist/`, the placeholder shows the text "Safe Hands Log", and the single-file plugin is in `vite.config.ts`. The plugin reads `outDir` from the resolved config, so only `e2e/support/built-file.ts` hardcodes `dist` — if STR-001 chose another folder, change that one constant and record it.
- **Unit-test runner:** the matcher tests use Vitest. If STR-002 has already landed, use its setup and only extend its include/excludes. If it has not, add `vitest` as a dev dependency and a `"test": "vitest run"` script (Node environment is enough for these tests) and record that in `decisions.md`; STR-002 will then extend rather than recreate it. Preferred: the executor runs STR-002 before this spec, since both touch `package.json` and `CLAUDE.md` and are serialized anyway.
- **Vite and errors in `closeBundle`:** confirm the thrown error makes `vite build` exit non-zero (it does in current Vite; verify with the temporary negative check rather than assuming). If it doesn't for the installed version, move the check into `writeBundle` and record why.
- **Remote-target regex must not flag `//` comments in minified JS by accident** — it only applies right after a load context (`src=`, `href=`, `url(`, `import`, `from`, `fetch(`), so plain `//` elsewhere is fine. Keep each regex anchored on its load context.
- **Chromium over `file://`:** the origin is opaque (`null`), so `blob:` URLs look like `blob:null/…`, and `'self'` in a CSP may not match the file. If STR-001's CSP stops the page from rendering or running over `file://`, the e2e test is where that shows up — fix the CSP minimally (allowed by the story) and record it.
- **Do not use `bypassCSP`** in the e2e context: the real file must be tested with its real CSP, and the guard's violation path is what observes CSP-blocked attempts.
- **`networkidle` is a backstop, not the assertion.** The guard records attempts as they happen; waiting for idle just gives late `fetch` calls in `onMount` a chance to fire before asserting.
- **Playwright browser install:** `playwright install chromium` downloads at install time, which the story allows (the no-network rule is for the app at runtime). No `--with-deps` is needed on macOS.
- **Names:** test titles describe behavior (e.g. "the built file renders its placeholder over file:// without any network request"), never story or spec numbers.
