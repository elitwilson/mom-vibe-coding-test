---
id: STR-002
title: Unit and component testing, and the layering rule
epic: EPIC-001
status: specced
priority: high
created: 2026-11-30
---

## Goal

Give the project a working test setup, with plain unit tests for TypeScript and component tests for Svelte components, plus a lint-enforced rule that keeps domain logic free of Svelte. Every later theme then inherits a pattern to copy and a structure that stays testable.

---

## Scope

### In
- Vitest configured for the project, with a DOM environment for component tests
- `@testing-library/svelte` for component tests
- One example unit test, against a trivial plain-TypeScript module in `src/lib/domain/`
- One example component test, against the placeholder component from STR-001 in `src/lib/components/`
- An ESLint rule that fails when any file in `src/lib/domain/` imports from `svelte` (including `svelte/*`) or imports a `.svelte` file
- The layering rule written into `CLAUDE.md`
- The test command added to the Commands section of `CLAUDE.md`

### Out
- Playwright and end-to-end tests (STR-003)
- Any real domain logic: episodes, counts, CSV, report rules, storage (later themes)
- Coverage thresholds or coverage reporting
- CI, git hooks

---

## Acceptance Criteria

- [ ] The test command runs both the unit test and the component test, and both pass
- [ ] The example component test renders the placeholder component and asserts that "Safe Hands Log" is visible to the user (queried the way Testing Library recommends, not by implementation details)
- [ ] The example unit test exercises an exported function of a module in `src/lib/domain/` directly, without a DOM
- [ ] Making either example test's assertion false makes the test command fail
- [ ] Adding `import { onMount } from 'svelte'`, or an import of any `.svelte` file, to a file in `src/lib/domain/` makes the lint command fail with a message naming the rule. Removing it makes lint pass again
- [ ] The same imports in `src/lib/components/` do not trip the rule
- [ ] Type-check, lint and build from STR-001 still pass
- [ ] `CLAUDE.md` states the layering rule (domain logic is plain TypeScript with no Svelte imports, unit-tested directly, kept apart from UI components, and enforced by lint) and lists the exact test command under Commands

---

## Context & Decisions

- **The example domain module only proves the pattern.** It is deliberately trivial, and later work should delete or replace it with real domain logic. Say so in a short comment in the module, so nobody mistakes it for product behavior. That comment must not cite story or spec numbers.
- **The layering rule:** domain logic (episodes, counts, CSV, report rules, storage) is plain TypeScript with no Svelte imports, unit-tested directly, kept apart from UI components. It is checked by lint so it doesn't depend on agents reading documentation.
- **Folder names are fixed:** `src/lib/domain/` and `src/lib/components/`.
- **Lint already exists from STR-001.** This story adds a rule scoped to the domain folder, for example `no-restricted-imports` with patterns for `svelte`, `svelte/*` and `*.svelte`, applied through a files override for `src/lib/domain/**`. The architect chooses the exact mechanism.
- **The component test environment must run Svelte 5 components in their browser build.** Under Vitest, Svelte can resolve to its server build unless browser conditions are set. This is a known setup gotcha with Svelte 5 and Testing Library.
- **The test command must not depend on a prior build.** Unit and component tests run from source. End-to-end tests against the built file are STR-003's separate command.
- **Name tests by behavior**, not by story or change.

---

## Dependencies

- **Depends on:** STR-001 (project, lint config, placeholder component, `CLAUDE.md` Commands section)
- **Blocks:** none

---

## Notes

- STR-003 also edits `package.json` and `CLAUDE.md`. The executor serializes the two stories, so append to the Commands section rather than rewriting it.
- Keep the vision's quality gate in mind: tests passing is not enough. Type-check must also pass with the test files included.
