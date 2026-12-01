---
id: STR-027
title: Guide pipeline and release
epic: EPIC-008
status: specced
priority: high
created: 2026-12-01
---

## Goal

Build the machinery every guide story relies on. `pnpm release` builds the app, captures screenshots from it, prints the guides to PDF, and packages the app and the four PDFs into the folder and zip a teacher receives. Alongside it, a label-conformance test keeps the guides' words tied to the app's actual labels.

---

## Scope

### In
- **`guides/` directory:**
  - the shared print stylesheet, letter pages, using the app's visual identity (`docs/ui.md` tokens);
  - four skeleton guide sources, each with only its title, for later stories to fill. Their titles are Quick Start, Teacher Guide, Frequently asked questions, and Illustrated Instructions.
- **Screen list.** One list of named screens in the e2e support code. Each entry is a route plus setup steps and a width (390 or 1280). It also carries an optional element to crop to, which becomes that screen's screenshot.
  - The **"Student A" fixture** used to set screens up: skills "Ask for help" and "Step away", plus a few episodes. It is defined in this support code and never shipped in the app.
  - The list starts with the screens the Quick Start needs. Later stories add entries.
- **Label-mark convention.** A machine-readable way for guide HTML to mark an on-screen label it names, and which screen from the list that label is on.
- **Label-conformance e2e,** run as part of `pnpm test:e2e`. For every marked label in every guide source, it opens that screen in the built app and checks that the label exists as visible text or an accessible name.
- **`pnpm release`.** In order, it:
  1. runs the app build;
  2. captures the screenshot of every screen-list entry from that build;
  3. prints each guide source to PDF with Chromium;
  4. checks the PDFs: every page is letter size, and the Quick Start is exactly one page;
  5. assembles `release/Safe Hands Log/`, holding `Safe-Hands-Log.html`, `Safe-Hands-Log-Quick-Start.pdf`, `Safe-Hands-Log-Teacher-Guide.pdf`, `Safe-Hands-Log-FAQ.pdf` and `Safe-Hands-Log-Illustrated-Instructions.pdf`;
  6. writes `release/Safe-Hands-Log.zip` with `fflate`;
  7. reads the zip back and checks that its entries are exactly those five files inside `Safe Hands Log/`.

  Any failed check fails the command with a plain message.
- **`release/` and captured screenshots are git-ignored.**
- **CLAUDE.md Commands section** gains `pnpm release`.

### Out
- Writing any guide's content (STR-028–STR-032).
- Callout overlays and the Illustrated Instructions page layout (STR-031).
- Changes to the app.
- Publishing the release anywhere.

---

## Acceptance Criteria

- [ ] On a clean checkout, after install, `pnpm release` produces `release/Safe Hands Log/` with exactly the five files named above, and `release/Safe-Hands-Log.zip`.
- [ ] The zip's entries are exactly `Safe Hands Log/` plus those five files. The command itself reads the zip back to check this.
- [ ] The packaged `Safe-Hands-Log.html` is byte-identical to the `dist/` file built in the same run.
- [ ] Every page of every PDF measures US letter (612 x 792 pt). `pnpm release` fails if the Quick Start PDF is not exactly one page, or if any page is not letter size.
- [ ] Every PDF uses the guides' shared stylesheet, so all four look like the app: the same colours and type.
- [ ] The label-conformance e2e runs in `pnpm test:e2e`. It fails when:
  - a guide marks a label that does not exist on the named screen. Proved by a test with a fixture guide holding a deliberately wrong label.
  - a mark names a screen that is not in the screen list.
- [ ] Screenshots are captured from the built file over `file://` with the network guard active. A network request during capture fails the release.
- [ ] `pnpm build` is unchanged: it still writes only `dist/Safe-Hands-Log.html`, and its one-file check still passes.
- [ ] `release/` and the screenshot output are git-ignored. `fflate` is a dev dependency only and does not appear in the built app.
- [ ] `pnpm lint` and `pnpm type-check` cover the new scripts and support code.

---

## Context & Decisions

- **Guides are hand-written HTML with one shared print stylesheet,** and printing uses no new dependency (EPIC-008). Chromium through the existing Playwright install prints them. `e2e/support/print.ts` (`printToPdf`) already prints letter PDFs and reads their page count and sizes; reuse or extend it rather than writing a second PDF reader.
- **`pnpm release` is separate from `pnpm build`.** `pnpm build` fails if `dist/` holds anything but the one file, so PDFs never go in `dist/`. One command builds everything, so the guides always picture the app build that ships in the zip.
- **`fflate` for the zip** (lead decision over a hand-rolled writer). The read-back check is the zip's proof.
- **One screen list serves both the screenshots and label conformance** (lead decision). A label mark names a screen, so "the screen where the guide places it" is never ambiguous, and every picture comes from a screen that conformance also checks.
- **Where each proof runs** (lead decision):
  - Conformance runs in `pnpm test:e2e`, because it needs only guide sources and the built app.
  - Page counts, page size and the zip read-back run inside `pnpm release`, because the PDFs and zip exist only there.
- **Skeleton guides** (lead decision). The four sources start with just a title so the pipeline is complete from the first story. The release isn't handed to anyone until the epic is done, so a skeleton never ships alone.
- **The "Student A" fixture** matches the original illustrations' pretend student and the label the Quick Start tells teachers to type. It is separate from `SAMPLE_STUDENT`, the report's pretend log.
- **The exact marking convention is the architect's choice.** For example, a `data-ui` attribute holding the label, with a `data-screen` attribute on the element or on an enclosing section. It must be readable in a plain HTML file without running scripts, and must not change how the guide prints.
- **How the release script runs is the architect's choice**: a Node script, a Playwright project, or both. Constraint: no new runtime for running TypeScript beyond what the repo already has. Node 24 strips TypeScript types natively.

---

## Dependencies

- **Depends on:** none.
- **Blocks:** STR-028, STR-029, STR-030, STR-031, STR-032 (all need the stylesheet, the screen list, label marks and the release).

---

## Notes

- **Code to reuse:**
  - `e2e/support/app.ts`: `openApp` (seeding students before the app script runs, widths 390 and 1280) and the existing screenshot directory pattern (`e2e-output/` is already git-ignored).
  - `e2e/support/built-file.ts` and `network-guard.ts`: the `file://` URL and the network guard.
- **Prettier and ESLint** run over the whole repo (`pnpm lint`). The new HTML, CSS and scripts must pass them, or be excluded deliberately with a stated reason.
- **Guide images are relative files beside the guide source when printed.** Chromium printing a `file://` page loads local images; the network guard applies to the app, not to guide printing.
