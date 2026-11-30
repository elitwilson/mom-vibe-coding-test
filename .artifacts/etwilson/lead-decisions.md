# Lead decisions

Every place the lead developer's judgment stood in for the owner's, because the vision, roadmap, design brief, and original did not settle the question.

---

## 2026-11-30 — epic drafting, "The one file" (asked by: epic drafter)

- **How strongly to prove "opens from file://, no network".** Three layers: a static check on the build output, a Playwright test that opens the built file over `file://` and fails on any network request, and a Content-Security-Policy meta tag blocking network at runtime. Nothing told me how strong the proof must be; the vision makes "no network requests" absolute, and LEAD_DEVELOPER.md asks for headless-browser verification anyway, so the Playwright harness doubles as the screenshot/print tool for later themes.
- **Component tests set up now.** Vitest with a DOM environment and @testing-library/svelte, one example each of unit and component tests. Conventional for a Svelte codebase and serves O4; cheaper to set the pattern once than have each later spec invent it.
- **Layering rule.** Domain logic (episodes, counts, CSV, report rules, storage) is plain TypeScript with no Svelte imports, unit-tested directly. Conventional separation that makes the report rules — the part most worth testing — testable without a DOM.
- **ESLint + Prettier in the quality gate.** Not required by the vision; added because O4 asks for a codebase a newcomer can change safely, and a lint gate is the conventional way to keep many agents' code consistent.
- **Built file name `Safe-Hands-Log.html`.** The brief says the product name is used in filenames; the exact spelling (hyphens, matching the original's guide filenames) is my choice.
- **Pinned Node/pnpm in repo; no CI or git hooks.** Pinning is in-repo and helps reproducibility. CI would run off this machine, which the run's boundaries rule out.
- **Built file is not committed; the output directory is git-ignored.** Proposed by the drafter, accepted. Conventional for build output; the file is reproduced by the build command. The final report points to where it is built.

## 2026-11-30 — story drafting, EPIC-001 (asked by: story drafter)

- **Three stories, not four.** Lint/format folded into project setup; it touches the same config files and is not worth its own story.
- **Build-output check runs inside the build command.** A build that would produce a bad file fails, so nobody can produce one unnoticed.
- **Lint enforces the layering rule** (no Svelte imports under `src/lib/domain/`), so the rule is checked, not only documented.
- **Folder names fixed now:** `src/lib/domain/` and `src/lib/components/` — conventional, and lets stories agree without an architect choosing.

## 2026-11-30 — spec review, EPIC-001 (asked by: architects)

- **Node 24 LTS pinned (24.22.3), pnpm 10.32.0, TypeScript ~6.0.** Architect's call, accepted: the machine's Node 20 is end-of-life, 24 is the widely supported LTS, and TS 7 isn't yet accepted by svelte-check/typescript-eslint. I installed Node 24.22.3 via nvm on this machine (a dev-toolchain install outside the repo, like the pnpm store and Playwright's Chromium cache); the global nvm default was left at 20.
- **STR-002 runs before STR-003.** Added STR-002 to spec 003's `depends_on`, so the build check's unit tests use the real Vitest setup instead of a stopgap one.
