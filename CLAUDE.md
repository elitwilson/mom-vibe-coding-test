# Safe Hands Log

A local-only web app, shipped as one self-contained HTML file, that lets a teacher log a student's hitting and replacement-skill use and produce a report for families. Product intent, constraints, and the stack are in `.artifacts/etwilson/vision.md`; direction and priorities are in `.artifacts/etwilson/roadmap.md`. Read the vision before making any product or technical choice.

## The original version

`reference/` holds the hand-built prototype this project rebuilds: two HTML apps and four PDF guides. It is the authority for what the product does, the rules it applies, and how it words things, wherever the vision is silent. Read it; never modify it, and never import from it.

It is not the authority for layout. The original puts every task on one page, and this project deliberately does not. How the app is organized and how it looks are decided in `docs/design-brief.md` — read it before building or changing any screen.

## This project is being built without a human present

The project's owner is not available during the build. A lead-developer agent (the root session) stands in for them. If your instructions tell you to ask, confirm with, or wait for "the human" or "the developer", direct that to the lead through your normal reporting channel — your team lead, or the final message of your turn — and do not wait on anyone else.

When something is not settled by your spec, the vision, the design brief, or the original: for behavior, choose the option closest to the original; for structure and appearance, choose what a conventional, well-designed web app would do. Record it where your workflow records assumptions (`decisions.md` in the run directory).

## Commands

The Node version in `.nvmrc` must be active first (`nvm use`).

- Install: `pnpm install && pnpm exec playwright install chromium`
- Type-check: `pnpm type-check`
- Lint (Prettier check + ESLint): `pnpm lint`
- Format (fix): `pnpm format`
- Build: `pnpm build` — writes the single file `dist/Safe-Hands-Log.html`
- Test: `pnpm test` — runs unit and component tests once from source; no build needed. `*.test.ts` runs in Node, `*.svelte.test.ts` runs in jsdom for component tests.
- End-to-end test: `pnpm test:e2e` — builds first, then opens `dist/Safe-Hands-Log.html` over `file://` in headless Chromium and fails on any network request or CSP violation. It also runs the accessibility check (axe-core default rules, no horizontal scroll, 44px targets) on each screen at 390px and 1280px and saves full-page screenshots to `e2e-output/screenshots/` (git-ignored). Needs the Chromium install from the Install entry. `pnpm build` itself also fails if `dist/` holds anything but the one file or the file references an external resource or lacks the build's Content-Security-Policy meta.
- Release: `pnpm release` — builds, captures every screen in `e2e/support/screens.ts` from the built file, prints the four guides in `guides/` to letter PDFs, then writes `release/Safe Hands Log/` (the app plus the four PDFs) and `release/Safe-Hands-Log.zip` (both git-ignored). Stops with `Release failed: <reason>` and a non-zero exit on any failed check. `pnpm exec playwright test -c playwright.release.config.ts` runs only the capture and print step against an existing `dist/`, which is useful while writing a guide.

## Layering rule

Domain logic (episodes, counts, CSV, report rules, storage) lives in `src/lib/domain/` as plain TypeScript with no Svelte imports, is unit-tested directly without a DOM, and is kept apart from UI components in `src/lib/components/`. Components call into domain code, never the reverse. Lint (a `no-restricted-imports` override in `eslint.config.js`) enforces the Svelte part — no `svelte`, `svelte/*`, `.svelte` or `.svelte.ts` imports under `src/lib/domain/`; keeping domain code from importing other UI modules is a convention reviewers check.
