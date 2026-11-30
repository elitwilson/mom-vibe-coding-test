---
number: 001
story: STR-001
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: []
scope_files:
  - package.json
  - pnpm-lock.yaml
  - .nvmrc
  - .gitignore
  - .prettierrc
  - .prettierignore
  - eslint.config.js
  - svelte.config.js
  - vite.config.ts
  - tsconfig.json
  - tsconfig.app.json
  - tsconfig.node.json
  - index.html
  - build/single-file.ts
  - src/main.ts
  - src/App.svelte
  - src/app.css
  - src/vite-env.d.ts
  - src/lib/components/Placeholder.svelte
  - src/lib/domain/.gitkeep
  - CLAUDE.md
---

# Feature: Project setup and the one-file build

## Summary
Stand up the project on the vision's stack (TypeScript, plain Svelte 5, Tailwind CSS v4, Vite, pnpm) so that `pnpm build` produces exactly one self-contained, minified file, `dist/Safe-Hands-Log.html`. Opened straight from a folder over `file://`, it shows a placeholder screen reading "Safe Hands Log", rendered by a Svelte component and styled with a Tailwind utility. The built file carries a Content-Security-Policy `<meta>` tag that blocks all network access at runtime. Type-check and lint (with Prettier format check) are in place as quality gates, Node and pnpm are pinned, and the Commands section of `CLAUDE.md` documents the exact commands. Every later story builds on this.

---

## Requirements
- `pnpm install` on a fresh checkout (with the pinned Node active) installs everything this story needs.
- `pnpm build` writes exactly one file to `dist/`: `dist/Safe-Hands-Log.html`. No `assets/` folder, no other files.
- The built file contains all script and all style inline (no `<script src>`, no `<link rel="stylesheet">`, no `<link rel="modulepreload">`), and the script is minified.
- Opening `dist/Safe-Hands-Log.html` via `file://` in a current browser shows the text "Safe Hands Log" in an `<h1>`, visibly styled by Tailwind utilities.
- The built file's `<head>` contains a CSP `<meta http-equiv="Content-Security-Policy">` whose policy is exactly the literal in Technical Approach, and the page still renders and runs under it.
- The CSP is applied to the built file only; the Vite dev server keeps working (HMR needs a websocket the CSP would block).
- `pnpm type-check` passes on the project, covers both `.ts` and `.svelte` files, and fails when a type error is introduced into either kind of file.
- `pnpm lint` passes on the project, lints `.ts` and `.svelte` files with ESLint, and fails on a Prettier formatting violation in a `.ts` or `.svelte` file.
- `pnpm format` rewrites files to Prettier style (the fix-it companion to the check inside `pnpm lint`).
- `package.json` declares `engines.node` and an exact `packageManager` pnpm version; `.nvmrc` names the same Node version `engines` accepts.
- `dist/` is git-ignored.
- The Commands section of `CLAUDE.md` lists exactly one command each for install, type-check, lint, format and build, with no placeholder text remaining.

---

## Scope

### In Scope
- Project scaffolding equivalent to the official `create-vite` `svelte-ts` template (plain Svelte, not SvelteKit), adapted as below
- Tailwind CSS v4 via `@tailwindcss/vite`, unconfigured beyond `@import "tailwindcss";`
- `vite-plugin-singlefile` for inlining, plus two small local Vite plugins: CSP injection (build only) and output rename
- Placeholder component `src/lib/components/Placeholder.svelte`, mounted by `src/App.svelte`
- Empty `src/lib/domain/` folder (kept with `.gitkeep`) so the layout STR-002 fills exists now
- ESLint (flat config) + Prettier with Svelte support; format check inside `pnpm lint`
- Node and pnpm pinning; `.gitignore`; `CLAUDE.md` Commands section

### Out of Scope
- Vitest, unit and component tests, the layering rule and its lint enforcement (STR-002)
- The build-output external-reference check and the Playwright `file://` test (STR-003)
- Hash navigation, app shell, design tokens, theme customization, fonts, shared components
- CI, GitHub Actions, git hooks, `engine-strict`
- Committing `dist/`
- Any edit to `reference/`

---

## Technical Approach

- **Entry points / interfaces:**
  - `index.html` (project root, standard Vite entry) with `<div id="app"></div>` and `<script type="module" src="/src/main.ts">`. `<html lang="en">`, `<meta charset="UTF-8">`, viewport meta, `<title>Safe Hands Log</title>`. No CSP in the source file.
  - `src/main.ts` imports `./app.css` and mounts `App` with Svelte 5's `mount(App, { target: document.getElementById('app')! })`.
  - `src/App.svelte` renders `<Placeholder />`.
  - `src/lib/components/Placeholder.svelte` renders `<h1 class="...">Safe Hands Log</h1>` using at least `text-4xl font-bold` (more utilities allowed, e.g. a padding class; no custom theme).
  - `src/app.css` contains only `@import "tailwindcss";`.

- **Key modules / components:**
  - `build/single-file.ts` — owns everything that makes the build "one file, offline":
    - the CSP literal and the output filename (exported constants, below);
    - `cspPlugin(): Plugin` — `apply: 'build'`, `transformIndexHtml` that inserts `<meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}">` as the first child of `<head>` after `<meta charset>` (use the `HtmlTagDescriptor` return form with `injectTo: 'head-prepend'`, or equivalent);
    - `renameOutputPlugin(): Plugin` — `apply: 'build'`, `generateBundle: { order: 'post', handler }` that finds the emitted `index.html` asset and changes its `fileName` to `OUTPUT_FILENAME`. `order: 'post'` puts it after `vite-plugin-singlefile`, which also works in `generateBundle`.
  - `vite.config.ts` — plugins in order: `svelte()`, `tailwindcss()`, `viteSingleFile()`, `cspPlugin()`, `renameOutputPlugin()`. `base: './'`. Keep Vite's default `build.target` and minification (esbuild/oxc, whatever Vite 8 defaults to). Let `vite-plugin-singlefile` apply its recommended build config (it inlines dynamic imports, raises `assetsInlineLimit`, disables CSS code split and modulepreload).
  - `svelte.config.js` — `vitePreprocess()` from `@sveltejs/vite-plugin-svelte`.
  - TypeScript config as in the `create-vite` `svelte-ts` template: `tsconfig.json` with references to `tsconfig.app.json` (extends `@tsconfig/svelte`, includes `src/**/*.ts`, `src/**/*.svelte`) and `tsconfig.node.json` (includes `vite.config.ts` and `build/**/*.ts`). `strict: true` in both.
  - `eslint.config.js` (flat config): `@eslint/js` recommended, `typescript-eslint` recommended, `eslint-plugin-svelte` `configs.recommended` with `svelte-eslint-parser` + TS parser for `<script lang="ts">`, `eslint-config-prettier` (and `eslint-plugin-svelte`'s `configs.prettier`) last, `globals.browser` + `globals.node`. Ignores: `dist/`, `reference/`, `.artifacts/`, `.serena/`, `docs/`.
  - `.prettierrc` with `plugins: ["prettier-plugin-svelte"]` and an `overrides` entry mapping `*.svelte` to the `svelte` parser. Other options at Prettier defaults (pick and record if a choice is needed).
  - `.prettierignore`: `dist/`, `reference/`, `.artifacts/`, `docs/`, `.serena/`, `*.md`, `pnpm-lock.yaml`.

- **Scripts (`package.json`):**
  - `"dev": "vite"`
  - `"build": "vite build"`
  - `"type-check": "svelte-check --tsconfig ./tsconfig.app.json && tsc -p tsconfig.node.json"`
  - `"lint": "prettier --check . && eslint ."`
  - `"format": "prettier --write ."`
  - `"type": "module"`, `"private": true`, `"name": "safe-hands-log"`.

- **Versions:**
  - Node `24.22.3` (current Node 24 LTS) in `.nvmrc`; `engines.node: ">=24.22.3 <25"`.
  - `packageManager: "pnpm@10.32.0"` (the pnpm installed on the build machine); `engines.pnpm` optional.
  - TypeScript **`~6.0.3`**, not 7.x: `typescript-eslint` (8.74) requires `typescript <6.1.0` and `svelte-check` (4.7) requires `^5 || ^6`. The latest `typescript` on npm is 7.0.2, so a bare `pnpm add -D typescript` will pick an incompatible version.
  - Others at current majors: `vite@^8`, `svelte@^5`, `@sveltejs/vite-plugin-svelte@^7`, `tailwindcss@^4` + `@tailwindcss/vite@^4`, `vite-plugin-singlefile@^2`, `svelte-check@^4`, `@tsconfig/svelte@^5`, `eslint@^10` (fall back to `^9` if a plugin breaks), `@eslint/js`, `typescript-eslint@^8`, `eslint-plugin-svelte@^3`, `eslint-config-prettier@^10`, `globals`, `prettier@^3`, `prettier-plugin-svelte@^3 || ^4`. The shipped file has no runtime dependencies (everything is bundled), so put every package, `svelte` included, in `devDependencies`.

- **Data model:** none.

- **Exposed contract** (STR-002 and STR-003 build on these):
  - `build/single-file.ts`:
    - `export const OUTPUT_FILENAME: 'Safe-Hands-Log.html'` (declare `as const`)
    - `export const OUTPUT_DIR: 'dist'` (declare `as const`; also used as Vite's `build.outDir`)
    - `export const CONTENT_SECURITY_POLICY: string` with exactly this value (directives joined by `"; "`):
      ```
      default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; manifest-src 'none'; base-uri 'none'; form-action 'none'
      ```
    - `export function cspPlugin(): Plugin` and `export function renameOutputPlugin(): Plugin` (`Plugin` from `vite`).
  - The built file is `dist/Safe-Hands-Log.html`; the placeholder is an `<h1>` whose text is exactly `Safe Hands Log`.
  - `src/lib/components/` holds Svelte components; `src/lib/domain/` exists, empty.
  - `package.json` scripts `build`, `type-check`, `lint`, `format`, `dev` as above. STR-002 adds `test`; STR-003 adds `test:e2e` and extends `build` with the output check.
  - `eslint.config.js` is a flat-config array that STR-002 appends a layering rule to.

- **Key design decisions:**
  - **CSP injected at build time, not written into `index.html`.** A CSP in the source would block the dev server's HMR websocket and Vite's dev-time style injection. A build-only `transformIndexHtml` keeps dev working and still guarantees the shipped file carries the policy.
  - **No `'self'` in the CSP.** On `file://`, what `'self'` matches differs between browsers and can allow reading sibling local files. Everything the page needs is inline or `data:`/`blob:`, so `'self'` is unnecessary.
  - **`'unsafe-inline'` rather than hashes** for script and style: the whole app is one inline module script and inline style; hashes would have to be computed after minification and break on every build change. Svelte 5 and Tailwind need no `'unsafe-eval'`.
  - **`connect-src 'none'`** (not `blob:`): nothing in scope fetches; a later theme that genuinely needs `fetch(blob:)` can loosen it deliberately. File downloads via `<a download href="blob:...">` are navigations, not governed by fetch directives.
  - **Rename in `generateBundle` rather than naming the source `Safe-Hands-Log.html`**: keeps the conventional `index.html` entry and dev URL; the rename is one small post-order hook.
  - **Format check inside `pnpm lint`** (one gate command), with `pnpm format` to fix.
  - **Node 24 LTS** over Node 26 (newer active LTS) for broadest tool compatibility, maintained into 2028. Node 20 (the only version currently on the build machine) is end-of-life and is not pinned.

---

## Success Criteria
- [ ] `pnpm install && pnpm build` on a clean clone exits 0, and `ls dist` lists exactly one entry: `Safe-Hands-Log.html`.
- [ ] `dist/Safe-Hands-Log.html` contains no `<script ... src=`, no `<link rel="stylesheet"`, no `<link rel="modulepreload"`; it contains an inline `<script type="module">` whose body has no multi-line indented source (minified), and an inline `<style>` containing a rule for `.text-4xl`.
- [ ] `dist/Safe-Hands-Log.html` contains `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; connect-src 'none'; object-src 'none'; frame-src 'none'; worker-src 'none'; manifest-src 'none'; base-uri 'none'; form-action 'none'">` inside `<head>`, and `index.html` (source) does not.
- [ ] Opening `dist/Safe-Hands-Log.html` over `file://` in headless Chromium (a one-off manual check with Playwright or a browser — the automated test is STR-003) shows an `<h1>` with text `Safe Hands Log` whose computed `font-weight` is `700`, with no console CSP violations.
- [ ] `pnpm dev` starts and serves the placeholder without CSP errors (manual check).
- [ ] `pnpm type-check` exits 0; adding `const n: number = 'x'` to `src/main.ts` makes it exit non-zero; adding the same line inside `<script lang="ts">` of `Placeholder.svelte` makes it exit non-zero (manual checks, then reverted).
- [ ] `pnpm lint` exits 0; breaking formatting in a `.svelte` file (e.g. collapsing indentation) makes it exit non-zero; an unused variable in a `.ts` file makes ESLint report it (manual checks, then reverted).
- [ ] `package.json` has `"packageManager": "pnpm@10.32.0"`, `"engines": { "node": ">=24.22.3 <25" }`; `.nvmrc` contains `24.22.3`.
- [ ] `.gitignore` contains `dist/` and `node_modules/`.
- [ ] `CLAUDE.md`'s Commands section lists `pnpm install`, `pnpm type-check`, `pnpm lint`, `pnpm format`, `pnpm build` (plus a one-line note that the built file is `dist/Safe-Hands-Log.html` and that the Node in `.nvmrc` must be active, e.g. `nvm use`), and the sentence "Not established yet…" is gone.

---

## Tasks

This story has no test runner (Vitest arrives in STR-002), so verification is by running the commands and inspecting the build output as listed in Success Criteria. Record each manual check and its result in the run's `decisions.md` / review notes.

- [ ] **Toolchain and scaffold:** Activate Node 24.22.3 (`nvm install 24.22.3 && nvm use`, without changing the machine's nvm default). Create `package.json` (name, `type: module`, `private`, `engines`, `packageManager`, scripts), `.nvmrc`, `.gitignore` (`node_modules/`, `dist/`, `*.local`, `.DS_Store`), `index.html`, `src/main.ts`, `src/App.svelte`, `src/vite-env.d.ts`, `svelte.config.js`, the three tsconfigs, `src/lib/domain/.gitkeep`. Install dependencies with the pinned versions (TypeScript `~6.0.3`). `pnpm type-check` passes, including the two injected-error checks.
- [ ] **Tailwind and placeholder:** Add `@tailwindcss/vite`, `src/app.css`, `src/lib/components/Placeholder.svelte` with `text-4xl font-bold`. `pnpm dev` shows the styled heading.
- [ ] **One-file build with CSP:** Add `vite-plugin-singlefile` and `build/single-file.ts` (constants, `cspPlugin`, `renameOutputPlugin`); wire `vite.config.ts` with `build.outDir: OUTPUT_DIR`. Verify the build criteria: one file, inline + minified, CSP literal present, renders over `file://` with no CSP violations. Confirm `pnpm dev` still works.
- [ ] **Lint and format:** Add ESLint flat config, Prettier config and ignore file; run `pnpm format` once so the tree is clean; `pnpm lint` passes and fails on the injected formatting/unused-variable checks. Confirm `pnpm type-check` still passes.
- [ ] **Commands in CLAUDE.md:** Replace the Commands section with the exact commands. Edit only that section.

---

## Considerations
- **TypeScript 7 trap:** latest `typescript` is 7.x, which `typescript-eslint` and `svelte-check` do not yet accept. Pin `~6.0.3` explicitly.
- **Node on this machine:** only Node 20.19.3 is installed and is nvm's default. Install 24.22.3 via nvm and run every command in a shell where it is active (`source ~/.nvm/nvm.sh && nvm use` in each Bash call, since agent shells do not persist state). Do not set `engine-strict` and do not change the nvm default alias.
- **Vite 8 + singlefile:** Vite 8 bundles with Rolldown; `vite-plugin-singlefile@2.3.4` declares `vite ^8` support. If the plugin does not fully inline under Vite 8 (any leftover file in `dist/` other than the HTML), drop to `vite@^7` with `@sveltejs/vite-plugin-svelte@^6`, and record why.
- **Plugin order matters:** the rename must run after singlefile has inlined and deleted the JS/CSS chunks; use `generateBundle` with `order: 'post'`, and assert there is exactly one key left in the bundle after renaming during development.
- **Inline module scripts work over `file://`;** external module scripts do not (CORS). This is why the output must be fully inlined; any residual `crossorigin`/`type="module" src` tag will break the file.
- **No external fonts:** Tailwind v4's default `font-sans` is a system-font stack; do not add a webfont.
- **Prettier must not touch `reference/` or `.artifacts/`.** `reference/` is read-only by project rule; the ignore file protects it from `pnpm format`.
- **`<meta>` CSP limits:** `frame-ancestors`, `report-uri`, `sandbox` are ignored in a meta CSP — not used.
- **No spec/story numbers in code, comments or config.** Name things by what they do.
- Assumptions taken in this spec (Node 24 over 26, `connect-src 'none'`, rename-via-hook, CSP build-only) should be copied into the run's `decisions.md`.
