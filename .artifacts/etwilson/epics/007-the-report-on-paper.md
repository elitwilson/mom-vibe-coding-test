---
id: EPIC-007
title: The report on paper
status: ready
created: 2026-12-01
---

## Goal
A family meeting usually runs on paper, and printing from the browser does not always work on a school device. This epic gets the report built in EPIC-006 onto letter paper, and into a standalone file that can be printed later. It covers the original's optional teacher comments, the optional appendix of individual entries, and its print help. Paper never includes teacher-only content. This epic takes EPIC-006's content as given and does not re-decide it. It decides only what reaches paper and how it looks there.

---

## Scope In
- **Paper controls on the report screen and the sample report:**
  - Print report
  - Save printable copy
  - Include teacher comments, with its comments field
  - Include individual entries in print
  - The print help line
- **Print CSS for the report:**
  - a named `@page report`;
  - the report's element marked `data-print-root`;
  - teacher-only content and on-screen controls excluded.
- **Teacher comments section:** printed, and previewed on screen while it is included.
- **Individual-entries appendix:** printed on request.
- **"Save printable copy":** a self-contained HTML file with the same content as the printed report.
- **Proof:**
  - Unit tests for any rules this adds, such as the filename and the help messages.
  - Component tests of the controls and the preview.
  - Playwright e2e of:
    - printing;
    - the save flow;
    - the standalone file opened over `file://` with the network guard.
  - Letter-page PDF proofs through `printToPdf`.
  - Screenshots and axe-core checks of the controls at 390px and 1280px.

## Scope Out
- Any change to the report's content, order or wording on screen. That is EPIC-006's, and settled.
- Storing comments, the include options or names anywhere.
- Printing the "Setting and what happened just before" table, in any mode.
- A fixed page cap for the printed report.
- Generating a PDF in the app. Teachers use the browser's "Save to PDF", as the Illustrated Instructions describe.
- Opening a CSV on the report screen.
- Any change to the CSV format or the stored model.
- Rewriting the guides. That belongs to the "Starting alone" theme.

---

## Key Decisions
- **Paper content follows the original exactly.** The printed report and the standalone copy contain, in order:
  1. A print-only title, "Safe Hands Log · Student report".
  2. The summary without the teacher-only finding.
  3. The skills section, when it applies.
  4. The chart note.
  5. The four charts.
  6. "Teacher comments", only when included.
  7. The individual-entries appendix, only when included.

  The appendix starts on a new page under the heading "Episode details · <name>". The name follows the summary heading's rule: the full name if given, otherwise the student's label. The entries table prints open even if it is collapsed on screen.

  The following never reach paper or the standalone copy:
  - "What to try next week";
  - the teacher-only finding;
  - everything marked `[data-teacher-only]`;
  - the "Setting and what happened just before" table.
- **Teacher comments.**
  - Checking "Include teacher comments" shows a comments field. The original's label is "Teacher comments" and its placeholder is "Type comments to share with the family".
  - When included, the section sits after the four charts.
  - If the field is blank after trimming, the section prints three blank lines to write on. Otherwise it prints the typed text, keeping line breaks.
  - While the option is checked, the on-screen report previews the section in place, showing the text or the three lines.
- **Nothing on paper is stored.** The comment text, both include options and the names start empty or unchecked each time the screen opens. None of them is written to storage, the URL hash or any log. Neither option is checked when the screen opens.
- **Option labels** are the original's, with "incident" changed to "episode": "Include teacher comments" and "Include individual entries in print". The second matches the Teacher Guide's wording.
- **Print report** calls the browser's print. The help line is the original's:
  - Before printing: "If the print window doesn't open, click Save printable copy."
  - If printing throws: "Printing is unavailable here. Click Save printable copy."
- **Save printable copy.**
  - It downloads `Safe-Hands-Log-Printable-Report-<label>-<YYYY-MM-DD>.html`. The label is sanitized as the CSV filename does it, and the date is today's. The typed name never appears in the filename.
  - It then shows "Look in Downloads for <filename>. Open it in your browser and press Ctrl+P on Windows or Command+P on a Mac."
  - The file contains the paper content above, plus the on-screen line "To print, press Ctrl+P on Windows or Command+P on a Mac.", which is hidden in print. It is readable on screen and prints the same as Print report.
- **The standalone file is inert and self-contained.**
  - It has no `<script>` and no URLs or remote references. Styles and the SVG charts are inline.
  - It contains no teacher-only content and no stored data beyond what the printed report shows.
  - Proofs:
    - a static check on the generated file;
    - an e2e test that opens the file over `file://` with the network guard and finds no requests.
- **Both buttons are disabled when the date range has no entries**, as in the original. A student with no episodes has no paper controls, because EPIC-006 shows no controls for one.
- **Letter-page proofs, with no page cap.** `printToPdf` must show:
  - letter size, with the named `@page report` at the original's 0.52in margins;
  - no teacher-only text;
  - no setting × just-before table;
  - the appendix starting on a new page;
  - table rows never split across pages, with table headers repeated on each page;
  - a chart block (title, bars, caption, purpose) never split across pages;
  - no section heading left alone at the bottom of a page;
  - nothing clipped, scaled or hidden to fit.
- **The printed look is black on white.** Chart bars use the app's accent colour, forced with `print-color-adjust: exact`. They must still read without colour, through solid fills or outlines and count labels. That is checked on a greyscale render of the PDF. Other theme tokens are not used in print.
- **The sample report has the same paper controls** as a real report. Its file is named from the label "Pretend student".
