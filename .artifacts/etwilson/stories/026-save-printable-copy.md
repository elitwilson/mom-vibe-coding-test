---
id: STR-026
title: Save printable copy
epic: EPIC-007
status: specced
priority: high
created: 2026-12-01
---

## Goal

When printing from the browser fails, a teacher can save the family-facing report as one self-contained HTML file. They can then reopen and print it later, on any device.

---

## Scope

### In
- **"Save printable copy" button** on the report screen and the sample report.
- **Generating and downloading the standalone file,** with the label-and-date filename.
- **The original's Downloads help message,** with the new filename.
- **Proof:**
  - Unit tests of the filename.
  - A static check on the generated file.
  - A Playwright e2e that saves the file, opens it over `file://` with the network guard, and prints it through `printToPdf`.

### Out
- Generating a PDF in the app.
- Any content beyond what the printed report shows.
- Storing anything about the save.

---

## Acceptance Criteria

- [ ] "Save printable copy" downloads `Safe-Hands-Log-Printable-Report-<label>-<YYYY-MM-DD>.html`. The label is sanitized as the CSV filename does it, and the date is today's local date. The typed first or last name never appears in the filename. The sample's file uses the label "Pretend student".
- [ ] After saving, the help line reads "Look in Downloads for <filename>. Open it in your browser and press Ctrl+P on Windows or Command+P on a Mac."
- [ ] The button is disabled when the chosen date range has no entries.
- [ ] Opened in a browser, the file shows:
  - the line "To print, press Ctrl+P on Windows or Command+P on a Mac.";
  - the same content, in the same order, as the printed report for the current choices, including the print-only title, the comments (when included) and the appendix (when included).
- [ ] Printed, the file produces the same content as Print report, without the Ctrl+P line. It passes the same letter-page proofs as STR-024.
- [ ] The file contains:
  - no `<script>`;
  - no URL or remote reference, such as `src`/`href` to anything outside the file, `@import` or `url()` to a remote resource;
  - no teacher-only content;
  - no "Setting and what happened just before" table;
  - no stored data beyond what the printed report shows.

  A static check on the generated file proves this.
- [ ] Opened over `file://` with the e2e network guard, the file makes no network requests.
- [ ] The file is readable on screen at 390px and 1280px, and its title is "Safe Hands Log · Printable report".

---

## Context & Decisions

- **Behaviour follows the original's `printableDocument` and its save handler** (lines 536–568 of `reference/No-Hitting-Report.html`):
  - clone the report;
  - remove the teacher-only and context sections;
  - include the comments and entries per the options;
  - wrap the result in a document with inline styles and the Ctrl+P line.
- **Filename** (lead decision): it carries the label and date, so copies for two students don't overwrite each other, and it matches the CSV's naming. The original's "No-Hitting-Printable-Report.html" is retired (design brief: product name in filenames).
- **The help message** is the original's wording with the new filename, not the app's generic "Saved as…" line.
- **How the file gets its styles is the architect's choice.** For example, it could take the rendered report plus the app's inlined CSS, or use a dedicated stylesheet. Two constraints apply: it must print the same as Print report, and it must be inert and self-contained.
- **The file is inert** (lead decision). It has no scripts and nothing remote, so it is safe to open anywhere and matches the product's no-network promise.

---

## Dependencies

- **Depends on:** STR-024 (the paper content rules and page proofs) and STR-025 (the copy includes the comments).
- **Blocks:** none.

---

## Notes

- **Code to reuse:**
  - `src/lib/browser/download.ts`: the existing download helper.
  - `src/lib/domain/csv.ts` (around line 73): the label sanitization used in the CSV filename. Reuse it rather than duplicating it.
- **Content Security Policy.** The built app carries a CSP meta tag that blocks network access. Generating a Blob download must still work under it. The CSV download already does this.
- **The e2e network guard** that proves the built app makes no requests is the one to reuse for the saved file.
