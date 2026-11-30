---
id: STR-003
title: Proving the file is offline
epic: EPIC-001
status: specced
priority: high
created: 2026-11-30
---

## Goal

Prove automatically that the shipped file is one self-contained file that opens from a folder and makes no network requests. The build itself refuses to produce a file with external references, and a real-browser test opens the file over `file://`. The same Playwright harness is the one later themes will use for phone-width screenshots and printing to PDF.

---

## Scope

### In
- A build-output check that runs as part of the build command and fails the build unless:
  - the output folder contains exactly one file, `Safe-Hands-Log.html`, and
  - that file contains no reference that would load something external
- Playwright (dev dependency only) with headless Chromium
- An end-to-end test that opens the built `Safe-Hands-Log.html` over `file://`, asserts the placeholder "Safe Hands Log" renders, and fails if the page makes any network request
- The end-to-end command added to the Commands section of `CLAUDE.md`
- The Playwright Chromium install step added to the Install entry of `CLAUDE.md`, next to `pnpm install`

### Out
- Other browsers (Firefox, WebKit) and phone-width or print tests (later themes reuse this harness for those)
- Changing the CSP from STR-001, except where this story finds it fails to block or allow what the epic requires
- CI, git hooks

---

## Acceptance Criteria

- [ ] The build command passes on the project as it stands
- [ ] If the build would emit a second file into the output folder (for example a separate JS or CSS chunk), the build command fails with a message saying what was found
- [ ] If the built HTML contains an external load, the build command fails with a message identifying the offending reference. External loads include:
  - a `src` or `href` pointing to a URL with a scheme (such as `http:` or `https:`) or protocol-relative `//`
  - a CSS `url()` with such a URL
  - a static or dynamic `import` of a remote URL
  - a `fetch` of a remote URL
- [ ] The check does not fail on the minified Svelte and Tailwind output the project currently builds. Plain occurrences of words like `import`, `fetch` or `href`, and non-loading URI strings such as XML namespace URIs (for example `http://www.w3.org/2000/svg`), are not treated as external loads
- [ ] The end-to-end test opens the built file through a `file://` URL in headless Chromium and finds "Safe Hands Log" on the page
- [ ] The end-to-end test fails if the page issues any request other than loading the file itself, which can be shown by temporarily adding an external image or `fetch` to the placeholder
- [ ] The end-to-end command builds the file first, or documents that it requires a prior build. Either way, one documented command in `CLAUDE.md` runs it
- [ ] Following the Install entry in `CLAUDE.md` on a fresh checkout installs Playwright's Chromium, so the end-to-end command runs with no further setup
- [ ] Type-check, lint and test still pass

---

## Context & Decisions

- **The check runs inside the build command.** A build that would produce a bad file fails, so nobody can produce one without noticing. It is not part of the test or end-to-end command.
- **The check targets real external loads, not bare words.** Minified framework code contains `import`, `fetch`, `href` and namespace URI strings that never load anything. Flagging those would make the check useless. Match on a load context (attribute, `url()`, `import`, `fetch`) combined with a remote target: a URL with a scheme, or protocol-relative `//`. `data:` and `blob:` URLs are allowed.
- **Three layers of defense (epic decision):** the CSP meta tag (STR-001), this build-output check, and the Playwright no-network test. Each catches what the others could miss.
- **The Playwright harness is set up for later themes as well.** Later themes will use it for phone-width screenshots and printing to PDF, so set it up conventionally (a standard Playwright config and test folder), not as a one-off script.
- **Playwright is a dev dependency only.** Nothing ships with it.
- **The Chromium download happens at install time on the developer's machine.** That is allowed. The vision's no-network rule applies to the app at runtime, not to dev tooling.
- **Network detection:** listen for requests on the page (and its context) and treat any request whose URL is not the built file's own `file://` URL as a failure. Inline `data:` loads, if any appear as requests, are not network.
- **Name tests by behavior**, not by story or change.

---

## Dependencies

- **Depends on:** STR-001 (the build, the output folder, the placeholder, the CSP)
- **Blocks:** none

---

## Notes

- STR-002 also edits `package.json` and `CLAUDE.md`. The executor serializes the two stories, so append to the Commands and Install entries rather than rewriting them.
- Unit tests for the external-reference matcher are worthwhile: given sample HTML, assert it flags a remote `src` and passes a namespace URI. Keep the matcher a small plain function so it can be tested without a build. If STR-002 has already landed, use its Vitest setup. If not, the architect decides how to test it.
- Chromium may apply extra restrictions to `file://` pages. If the CSP or the page behaves differently over `file://` than over `http://`, the `file://` behavior is the one that matters.
