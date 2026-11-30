---
id: STR-001
title: Project setup and the one-file build
epic: EPIC-001
status: specced
priority: high
created: 2026-11-30
---

## Goal

Set up the project on the vision's stack so that building it produces one self-contained, minified `Safe-Hands-Log.html` showing a placeholder screen, with type-check and lint in place as quality gates. Every other story and theme builds on this.

---

## Scope

### In
- Project setup: TypeScript, plain Svelte 5 (not SvelteKit), Tailwind CSS, Vite, pnpm
- Node and pnpm versions pinned in the repo: `engines` and `packageManager` in `package.json`, and an `.nvmrc`
- A placeholder screen: a Svelte component in `src/lib/components/` that renders the product name "Safe Hands Log" with at least one visibly applied Tailwind utility class
- A build that produces exactly one file, `Safe-Hands-Log.html`, with all script, style and assets inlined and minified
- A Content-Security-Policy `<meta>` tag in the built file that blocks network access at runtime, while allowing inline script and style, and `data:` and `blob:` where needed
- Build output folder git-ignored
- Type-check command
- ESLint and Prettier with Svelte support. Format check either inside the lint command or as its own script
- Replace the "Commands" section of `CLAUDE.md` with the exact commands for install (`pnpm install`), type-check, lint (and format check, if separate), and build

### Out
- Vitest, unit tests and component tests (STR-002)
- The layering rule and its lint enforcement (STR-002)
- The build-output external-reference check and the Playwright test (STR-003)
- Hash navigation, app shell, design tokens, theme customization, fonts, shared components (later theme, "A place for everything")
- CI, GitHub Actions, git hooks

---

## Acceptance Criteria

- [ ] On a fresh checkout, following the Install entry in `CLAUDE.md` installs everything this story needs
- [ ] The build command produces exactly one file, `Safe-Hands-Log.html`, in the output folder
- [ ] The built file contains its script and style inline, and its script is minified
- [ ] Opening the built file directly from a folder (`file://`) in a current browser shows "Safe Hands Log", styled by a Tailwind utility
- [ ] The built file contains a CSP `<meta>` tag that blocks network fetches (`connect-src`, remote `script-src`, `style-src`, `img-src`, `font-src`, and so on) while the page still renders and runs
- [ ] The type-check command passes on the project, and fails when a type error is introduced into a `.ts` or `.svelte` file
- [ ] The lint command passes on the project, covers `.ts` and `.svelte` files, and fails on a formatting violation (whether format check sits inside lint or in its own documented script)
- [ ] `package.json` declares `engines` (Node) and `packageManager` (pnpm with exact version), and `.nvmrc` matches the Node version
- [ ] The build output folder is listed in `.gitignore`
- [ ] The Commands section of `CLAUDE.md` lists one exact command each for install, type-check, lint, build (and format check if separate), and nothing outdated remains of the placeholder text

---

## Context & Decisions

- **Plain Svelte 5, not SvelteKit.** The vision rules out URL-path routing, code splitting, lazy loading and service workers. A plain Vite + Svelte app is the conventional fit.
- **One file is a hard constraint.** Everything is inlined. No separate chunks, no asset files, no externally loaded fonts. A Vite single-file inlining plugin (for example `vite-plugin-singlefile`) is the usual approach. The architect chooses, but the output must be exactly one HTML file.
- **Filename is `Safe-Hands-Log.html`**, per the design brief. The original's "No-Hitting" names are retired.
- **CSP is one of three layers of defense.** The other two (the build-output check and the Playwright no-network test) come in STR-003. Inline script and style must be allowed, because the whole app is inline. `data:` and `blob:` may be allowed where needed (for example for future file downloads and inline images). Nothing with a network scheme is allowed.
- **Tailwind stops at configured and working.** No theme customization or design tokens. The later theme that sets the visual identity owns those.
- **Folder layout is fixed now:** `src/lib/components/` for Svelte components and `src/lib/domain/` for plain-TypeScript domain logic (populated in STR-002). The rest follows the standard Vite + Svelte layout.
- **Lint and format are part of setup**, not a separate story, because they touch the same `package.json` and config files.
- **Quality gates:** type-check, lint, test, end-to-end and build each get exactly one documented command in `CLAUDE.md`. This story adds install, type-check, lint and build. Later stories append test (STR-002) and end-to-end plus the Playwright browser install (STR-003).
- **Type-check must cover `.svelte` files.** Use the project's own type-check script (for example `svelte-check` with the project tsconfig), not a bare `tsc --noEmit`, which skips Svelte files and project-reference config.
- **Build output is not committed.** The shipped file is produced by the build command.

---

## Dependencies

- **Depends on:** none
- **Blocks:** STR-002 (needs the project, lint config and component folder), STR-003 (needs the build and the placeholder to assert against)

---

## Notes

- Repository has no code yet, only `.artifacts/`, `docs/` and `reference/`. Never modify or import from `reference/`.
- The build target must run in the current default browsers on Windows, macOS, Chromebooks, iPhone and Android (vision). Vite's default modern target fits.
- A CSP delivered by `<meta>` cannot use `frame-ancestors` or `report-uri`. Don't rely on them.
- If the single-file plugin inlines the module script, check that the CSP still allows it to execute (`script-src 'unsafe-inline'`). Hashes are possible but brittle with minified output.
