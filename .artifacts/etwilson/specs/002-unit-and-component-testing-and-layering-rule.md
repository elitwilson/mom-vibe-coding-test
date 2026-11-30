---
number: 002
story: STR-002
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-001]
scope_files:
  - package.json
  - pnpm-lock.yaml
  - vitest.config.ts
  - eslint.config.js
  - tsconfig.app.json
  - tsconfig.node.json
  - src/test-setup.ts
  - src/lib/domain/.gitkeep
  - src/lib/domain/example.ts
  - src/lib/domain/example.test.ts
  - src/lib/components/Placeholder.svelte.test.ts
  - tests/layering-rule.test.ts
  - CLAUDE.md
---

# Feature: Unit and component testing, and the layering rule

## Summary
Give the project a working test setup that every later theme copies: Vitest running plain unit tests in Node and Svelte 5 component tests in jsdom (browser build of Svelte, `@testing-library/svelte`), with one example of each. Add a lint rule, scoped to `src/lib/domain/`, that fails when domain code imports Svelte or a `.svelte` file, pin that rule's scoping with an automated test, and write the layering rule and the `pnpm test` command into `CLAUDE.md`. A developer runs `pnpm test`; no build is needed first.

---

## Requirements
- `pnpm test` runs every unit and component test once from source (no prior build, no watch mode) and exits non-zero if any test fails.
- The example unit test calls an exported function of `src/lib/domain/example.ts` directly, in a Node environment with no DOM.
- The example component test renders the placeholder component and finds "Safe Hands Log" by its accessible role and name, and asserts it is visible.
- Component tests run Svelte 5's browser build (rendering does not fail with Svelte's server-build `mount(...) is not available on the server` error).
- Making either example test's assertion false makes `pnpm test` fail.
- In any file under `src/lib/domain/`, importing `svelte`, any `svelte/*` subpath, any `.svelte` file, or any `.svelte.ts` / `.svelte.js` runes module makes `pnpm lint` fail, with an ESLint message that identifies the layering rule. Removing the import makes lint pass again.
- The same imports in files under `src/lib/components/` (or anywhere outside `src/lib/domain/`) do not trip the rule.
- Ordinary relative TypeScript imports inside `src/lib/domain/` do not trip the rule.
- `pnpm type-check`, `pnpm lint` and `pnpm build` from STR-001 still pass, with all new test, setup and config files covered by type-check and lint.
- `CLAUDE.md` states the layering rule and lists `pnpm test` under Commands, with STR-001's existing entries kept.

---

## Scope

### In Scope
- Vitest with two projects: a Node project for unit tests and a jsdom project for component tests
- `@testing-library/svelte` (with its Vite plugin for browser resolve conditions and auto-cleanup) and `@testing-library/jest-dom` matchers
- Trivial example domain module plus its unit test
- Component test for `src/lib/components/Placeholder.svelte`
- `no-restricted-imports` override in `eslint.config.js` for `src/lib/domain/**`
- An automated test that lints probe source through ESLint's Node API to pin the rule's scope in both directions
- Layering rule and `pnpm test` in `CLAUDE.md`

### Out of Scope
- Playwright and end-to-end tests, `*.e2e.ts` files (STR-003)
- `scripts/**` tests and their Vitest include (STR-003 extends the include)
- Real domain logic of any kind
- Coverage thresholds or reporting, watch-mode scripts, Vitest UI, browser-mode Vitest
- Catching dynamic `import('svelte')` in domain code (lint covers static imports and re-exports; dynamic imports are not a realistic path for this codebase)
- CI, git hooks

---

## Technical Approach

- **Contract consumed from STR-001** (from `.artifacts/etwilson/specs/001-project-setup-and-one-file-build.md`, which is `ready`):
  - `src/lib/components/Placeholder.svelte` renders `<h1>` with text exactly `Safe Hands Log`; no props.
  - `src/lib/domain/` exists, holding only `.gitkeep`.
  - `eslint.config.js` is a flat-config array (typescript-eslint, eslint-plugin-svelte, eslint-config-prettier last); this story appends an entry.
  - `tsconfig.app.json` includes `src/**/*.ts` and `src/**/*.svelte`; `tsconfig.node.json` includes `vite.config.ts` and `build/**/*.ts`.
  - Scripts `type-check` (`svelte-check --tsconfig ./tsconfig.app.json && tsc -p tsconfig.node.json`), `lint` (`prettier --check . && eslint .`), `build`.
  - Node 24.22.3 via `.nvmrc`; every command runs with it active (`source ~/.nvm/nvm.sh && nvm use` per shell).
  - If any of these differ in the merged tree, adapt to the real files and record the difference in `decisions.md`.

- **Dependencies** (all `devDependencies`): `vitest@^5`, `jsdom` (current major, Node 24.15+ compatible), `@testing-library/svelte@^5`, `@testing-library/dom@^10`, `@testing-library/jest-dom@^8` (its peer is `vitest >=5 <6`), and `@types/node` if STR-001 did not already add it.

- **`vitest.config.ts`** (project root; Vitest prefers it over `vite.config.ts`, so the build-only single-file/CSP/Tailwind plugins never load in tests):
  ```ts
  import { defineConfig } from 'vitest/config'
  import { svelte } from '@sveltejs/vite-plugin-svelte'
  import { svelteTesting } from '@testing-library/svelte/vite'

  export default defineConfig({
    plugins: [svelte()],
    test: {
      projects: [
        {
          extends: true,
          plugins: [svelteTesting()],
          test: {
            name: 'component',
            environment: 'jsdom',
            include: ['src/**/*.svelte.test.ts'],
            setupFiles: ['./src/test-setup.ts'],
          },
        },
        {
          extends: true,
          test: {
            name: 'unit',
            environment: 'node',
            include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
            exclude: ['src/**/*.svelte.test.ts'],
          },
        },
      ],
    },
  })
  ```
  This is the shape of the official Svelte CLI's Vitest setup (client/server split by the `.svelte.test.ts` suffix). If Vitest 5 renamed any of these options, achieve the same outcome (two environments, browser conditions only for component tests) and record it.

- **`src/test-setup.ts`**: `import '@testing-library/jest-dom/vitest'`. Lives under `src/` so `tsconfig.app.json` sees it and the jest-dom matcher types apply to the test files type-checked by `svelte-check`.

- **Example domain module — `src/lib/domain/example.ts`:**
  `export function sum(values: readonly number[]): number` — returns the total; `0` for an empty array. Top-of-file comment, in plain words: this module exists only to demonstrate the plain-TypeScript domain pattern and its unit test, and should be deleted once real domain logic lands. No story/spec numbers.

- **Unit test — `src/lib/domain/example.test.ts`:** imports `{ describe, it, expect }` from `vitest` and `sum`; asserts `sum([1, 2, 3])` is `6` and `sum([])` is `0`. Runs in the `unit` project (Node, no `document`).

- **Component test — `src/lib/components/Placeholder.svelte.test.ts`:** `render(Placeholder)` from `@testing-library/svelte`, then `expect(screen.getByRole('heading', { name: 'Safe Hands Log' })).toBeVisible()`. Runs in the `component` project.

- **Layering lint rule** — append to `eslint.config.js`, after the existing entries (order does not matter for an unrelated rule, but keep it after `eslint-config-prettier` so nothing resets it):
  ```js
  {
    files: ['src/lib/domain/**'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          group: ['svelte', 'svelte/*', '*.svelte', '*.svelte.ts', '*.svelte.js'],
          message: 'Layering rule: src/lib/domain/ is plain TypeScript and must not import Svelte or Svelte files. Put UI code in src/lib/components/.',
        }],
      }],
    },
  }
  ```
  Base `no-restricted-imports` covers `import`, `import type` and `export ... from`. ESLint prints the rule id `no-restricted-imports` alongside the message, so the output names both the ESLint rule and the layering rule.

- **Rule-scope test — `tests/layering-rule.test.ts`** (Node, `unit` project): constructs `new ESLint({ cwd: <repo root> })` (resolve the root from `import.meta.url`) and calls `lintText(source, { filePath })` with probe sources at non-existent paths. A helper returns the `no-restricted-imports` messages. Cases:
  - `src/lib/domain/probe.ts` with `import { onMount } from 'svelte'` → one message, containing `Layering rule`.
  - `src/lib/domain/probe.ts` with `import { writable } from 'svelte/store'` → flagged.
  - `src/lib/domain/probe.ts` with `import Placeholder from '../components/Placeholder.svelte'` → flagged.
  - `src/lib/domain/probe.ts` with `import { x } from './state.svelte.ts'` → flagged.
  - `src/lib/components/probe.ts` with the `svelte` and `.svelte` imports → not flagged.
  - `src/lib/domain/probe.ts` with `import { sum } from './example'` → not flagged.
  Give this file a generous timeout (e.g. 30 s) — loading the ESLint config and plugins takes a few seconds on first run.

- **Type-check / lint coverage:** add `vitest.config.ts` and `tests/**/*.ts` to `tsconfig.node.json`'s `include` (with `"types": ["node"]` if not already there). Test files under `src/` are already in `tsconfig.app.json`. `eslint .` and `prettier --check .` already cover all new files; check that the `.svelte.test.ts` file is linted as TypeScript (it is a `.ts` file; eslint-plugin-svelte's runes-module handling for `*.svelte.ts` must not break it — if it does, add the file pattern to the TS parser config).

- **Scripts:** add `"test": "vitest run"` to `package.json`.

- **`CLAUDE.md`:**
  - Append to the existing Commands section (do not rewrite it): `pnpm test` — runs unit and component tests once from source; no build needed. Note the naming convention: `*.test.ts` runs in Node, `*.svelte.test.ts` runs in jsdom for component tests.
  - Add a new `## Layering rule` section: domain logic (episodes, counts, CSV, report rules, storage) lives in `src/lib/domain/` as plain TypeScript with no Svelte imports, is unit-tested directly without a DOM, and is kept apart from UI components in `src/lib/components/`. Components call into domain code, never the reverse. Enforced by lint (`no-restricted-imports` override in `eslint.config.js`), not by convention.

- **Exposed contract** (STR-003 and later themes build on these):
  - `pnpm test` → `vitest run`.
  - `vitest.config.ts` with projects named `unit` (Node; `include: ['src/**/*.test.ts', 'tests/**/*.test.ts']`, excluding `*.svelte.test.ts`) and `component` (jsdom; `include: ['src/**/*.svelte.test.ts']`). STR-003 adds `scripts/**/*.test.ts` to the `unit` include; its `*.e2e.ts` files match neither project.
  - Naming convention: `*.test.ts` = Node unit test; `*.svelte.test.ts` = component test.

- **Key design decisions:**
  - **Two Vitest projects instead of one jsdom environment for everything:** the story requires the unit test to run without a DOM, and keeping domain tests in Node catches accidental DOM dependencies in domain code. Split by filename suffix (the Svelte CLI's convention) rather than by folder, so future component folders (e.g. screens) need no config change.
  - **Separate `vitest.config.ts`** rather than a `test` block in `vite.config.ts`: tests never load the single-file, CSP or Tailwind plugins, and the build config stays about the build.
  - **`svelteTesting()` only in the component project:** it sets the `browser` resolve condition (fixing Svelte 5's server-build gotcha) and registers auto-cleanup; Node tests have no need of either.
  - **Automated rule-scope test** rather than only a manual check: the lint override is our configuration, and a test is the only way to keep its scoping (fires in domain, silent in components) from silently regressing when `eslint.config.js` is edited later.
  - **Runes modules (`*.svelte.ts`/`*.svelte.js`) are also banned from domain imports:** they are Svelte code, so allowing them would defeat the rule's intent.

---

## Success Criteria
- [ ] `pnpm test` exits 0 and its output shows tests from both the `unit` and `component` projects passing, with no prior `pnpm build` (verify with `dist/` removed).
- [ ] `src/lib/domain/example.test.ts` asserts `sum([1, 2, 3])` is `6` and `sum([])` is `0`, runs in the `unit` project, and `typeof document` is `'undefined'` in that environment.
- [ ] `src/lib/components/Placeholder.svelte.test.ts` uses `screen.getByRole('heading', { name: 'Safe Hands Log' })` and `toBeVisible()`, and passes.
- [ ] Changing the expected value in either example test (e.g. `6` → `7`, or the heading name to `Safe Hands Logs`) makes `pnpm test` exit non-zero (manual check, reverted, recorded in `decisions.md`).
- [ ] `tests/layering-rule.test.ts` passes, covering: domain + `svelte` flagged with a message containing `Layering rule`; domain + `svelte/store` flagged; domain + `../components/Placeholder.svelte` flagged; domain + `./state.svelte.ts` flagged; components + `svelte` and + `.svelte` not flagged; domain + `./example` not flagged.
- [ ] Adding `import { onMount } from 'svelte'` to `src/lib/domain/example.ts` makes `pnpm lint` exit non-zero with output containing `no-restricted-imports` and `Layering rule`; removing it makes `pnpm lint` exit 0 (manual check, recorded).
- [ ] `pnpm type-check`, `pnpm lint` and `pnpm build` all exit 0 with the new files present; `vitest.config.ts` and `tests/layering-rule.test.ts` are within `tsconfig.node.json`'s `include`.
- [ ] `src/lib/domain/example.ts` has a comment saying it only demonstrates the pattern and should be replaced by real domain logic, with no story/spec numbers anywhere in the new code, comments or test names.
- [ ] `src/lib/domain/.gitkeep` is removed (the folder now has real files).
- [ ] `CLAUDE.md` Commands lists `pnpm test` alongside STR-001's unchanged entries, and a Layering rule section states: domain logic is plain TypeScript in `src/lib/domain/` with no Svelte imports, unit-tested directly, kept apart from `src/lib/components/`, enforced by lint.

---

## Tasks

- [ ] **Vitest and the unit-test pattern:** With Node from `.nvmrc` active, add `vitest`, `jsdom`, `@testing-library/svelte`, `@testing-library/dom`, `@testing-library/jest-dom` (and `@types/node` if missing). Create `vitest.config.ts` with both projects, `src/test-setup.ts`, and the `test` script. TDD: write `src/lib/domain/example.test.ts` first (fails — module missing), then `src/lib/domain/example.ts` with its comment; delete `src/lib/domain/.gitkeep`. `pnpm test` passes. Must pass before the next task.
- [ ] **Component-test pattern:** Write `src/lib/components/Placeholder.svelte.test.ts`. Confirm it passes against the existing placeholder (it is a characterization test of STR-001's component, so RED is shown by the negative check: temporarily change the expected name, see it fail, revert). If it fails with a server-build error, the browser condition is not applied — fix the config, not the test.
- [ ] **Layering lint rule (TDD):** Write `tests/layering-rule.test.ts` with the six cases; the "flagged" cases fail first. Append the `no-restricted-imports` override to `eslint.config.js`; all cases pass. Do the manual `pnpm lint` negative check on `example.ts` and record it.
- [ ] **Type-check and lint coverage:** Extend `tsconfig.node.json` include for `vitest.config.ts` and `tests/**/*.ts`; run `pnpm format`, then `pnpm type-check`, `pnpm lint`, `pnpm test`, `pnpm build` — all must pass.
- [ ] **CLAUDE.md:** Append `pnpm test` to Commands and add the Layering rule section. Edit nothing else in the file.

---

## Considerations
- **Svelte 5 server-build gotcha:** without the `browser` resolve condition, `render()` fails with `lifecycle_function_unavailable` / "mount(...) is not available on the server". `svelteTesting()` from `@testing-library/svelte/vite` sets it; keep it in the component project.
- **`*.svelte.test.ts` is processed by vite-plugin-svelte as a runes-enabled module.** That is intended (future component tests may use `$state`), and harmless for this test.
- **pnpm strictness:** `@testing-library/jest-dom` peers on `@testing-library/dom`; install it explicitly rather than relying on auto-installed peers.
- **Versions:** latest `vitest` is 5.x and `@testing-library/jest-dom` 8.x requires `vitest >=5 <6` — keep them in step. Both require Node 22.12+/24; this is why every command must run under the `.nvmrc` Node, not the machine default Node 20.
- **ESLint `lintText` with a non-existent `filePath`** applies config by path without reading the file; the rule-scope test must not write files into `src/`. Filter results by `ruleId === 'no-restricted-imports'` so unrelated rules (e.g. unused imports in probe code) do not affect assertions.
- **No numbers in names:** test titles describe behavior (e.g. `flags a Svelte import in domain code`, `allows Svelte imports in components`), never story/spec IDs.
- **STR-003 runs after this** and edits `package.json`, `vitest.config.ts`, `eslint.config.js` and `CLAUDE.md`; keep entries easy to append to and do not reorder STR-001's content.
- Record assumptions (two-project split, suffix convention, runes-module ban, automated rule-scope test) in the run's `decisions.md`.
