---
id: EPIC-001
title: The one file
status: ready
created: 2026-11-30
---

## Goal
Turn the vision's stack into a project that builds to one self-contained, minified HTML file, `Safe-Hands-Log.html`, which opens from a folder over `file://` with no network. Set up the quality gates later themes inherit: type-check, lint, unit and component tests, an end-to-end browser harness, and a conventional structure with a written layering rule. Every other theme depends on this one. Without it, no other work can be shown to meet the delivery constraint, type-checked, or tested.

---

## Scope In
- Project setup on the vision's stack: TypeScript, plain Svelte 5 (not SvelteKit), Tailwind CSS, Vite, Vitest, pnpm
- A build that produces exactly one file, `Safe-Hands-Log.html`, with all script, style and assets inlined and minified
- A placeholder screen in that file that renders the product name "Safe Hands Log" through a Svelte component styled with Tailwind, proving the pipeline end to end
- A Content-Security-Policy meta tag in the built file that blocks network access at runtime
- An automated check on the build output: exactly one file, and no external `src`, `href`, `url()`, `import` or `fetch` references
- A Playwright end-to-end test that opens the built file over `file://` in headless Chromium, asserts the placeholder renders, and fails on any network request
- Unit testing for plain TypeScript and component testing for Svelte components (Vitest with a DOM environment and `@testing-library/svelte`), with one working example of each
- ESLint and Prettier with Svelte support
- Node and pnpm versions pinned in the repository (`engines` and `packageManager` in `package.json`, and an `.nvmrc`)
- The layering rule written into `CLAUDE.md`
- The Commands section of `CLAUDE.md` replaced with the exact commands for install, type-check, lint, test, end-to-end, and build

## Scope Out
- Hash-based navigation, the Back button, and any app shell (belongs to "A place for everything")
- Design tokens, the type scale, the visual identity, fonts, and shared components (belongs to "A place for everything")
- Any product behavior: students, skills, episodes, storage, CSV, report
- CI, GitHub Actions, git hooks, and anything that deploys or runs off the developer's machine
- Committing the built HTML file to the repository

---

## Key Decisions
- **Placeholder only.** The built file shows a minimal screen that renders "Safe Hands Log" through a Svelte component and a visibly applied Tailwind utility. Nothing beyond that is built.
- **Tailwind stops at configured and working.** No theme customization or design tokens. The later theme that sets the visual identity owns those.
- **Three layers prove "one file, offline, no network":**
  1. A build-output check: exactly one file, no external references.
  2. A Playwright test that loads the file over `file://` in headless Chromium, asserts the placeholder renders, and fails on any network request.
  3. A Content-Security-Policy meta tag that blocks network access at runtime, allowing inline script and style, and `data:` and `blob:` where needed.
- **Playwright is set up for later themes as well.** Later themes will use the same harness for phone-width screenshots and printing to PDF. It is a dev dependency only; nothing ships with it.
- **Two kinds of test from the start.** Plain unit tests and component tests (DOM environment plus `@testing-library/svelte`) are both configured, each with one example that later themes copy.
- **Layering rule.** Domain logic (episodes, counts, CSV, report rules, storage) is plain TypeScript with no Svelte imports, unit-tested directly, and kept apart from UI components. Everything else follows the standard Vite + Svelte layout. The rule goes in `CLAUDE.md`, where later agents will find it.
- **Lint is a quality gate.** Type-check, lint (with format check either inside lint or as its own script), tests, end-to-end and build each have one documented command in `CLAUDE.md`, and all must pass.
- **Shipped filename is `Safe-Hands-Log.html`**, following the design brief's retirement of the "No-Hitting" names.
- **Toolchain versions are pinned in the repo** through `engines`, `packageManager` and `.nvmrc`. Nothing runs off this machine. CI and git hooks are not set up.
- **The build output is not committed.** The output directory is git-ignored, and the shipped file is produced by the build command.
