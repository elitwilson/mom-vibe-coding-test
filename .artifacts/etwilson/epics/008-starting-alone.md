---
id: EPIC-008
title: Starting alone
status: ready
created: 2026-12-01
---

## Goal
A teacher with low technical comfort has no one to ask and only the guides to go on. The original's four guides describe a different app: two files, a zip with both, "Logging for" at the top of one long page, and a separate report page fed a download. This epic rewrites the Quick Start, Teacher Guide, FAQ and Illustrated Instructions to match the rebuilt app. It builds them as PDFs from sources in the repo, with pictures captured from the built app, and packages them with the app as the thing a teacher receives. It also proves, without a human, that the guides alone take a teacher from the downloaded zip to a first saved episode and a first report.

---

## Scope In
- **Guide sources** in `guides/`. Each of the four guides is one HTML file, and all four share one print stylesheet.
  - The stylesheet uses the app's visual identity: the colours and type from `docs/ui.md` tokens. The guides read as the same product.
  - Pages are US letter.
- **The four guides, rewritten for the rebuilt app:**
  - **Quick Start.** Covers setting up from `Safe-Hands-Log.zip`, recording a first episode and getting a first report, on a computer.
    - Setup is written for someone unsure where Downloads is. The original Quick Start's level of hand-holding is the floor, not the ceiling.
    - One line points to the FAQ for using a phone.
  - **Teacher Guide.** Covers:
    - choosing how to record;
    - what counts as one episode;
    - recording hitting and skill use;
    - working with other staff;
    - the staff recording sheet;
    - entering paper observations later;
    - using the report at a meeting.

    Its guidance carries over; its references to the app's screens and controls are updated.
  - **FAQ.** Moving a log between phone and computer is rewritten around the app's own Download and Restore, replacing "open the report page and choose the CSV". The other original questions (where Downloads is on a phone, showing the report on a phone, several students, Excel, where to keep files) are kept and updated.
  - **Illustrated Instructions.** One page per current screen or task, so the page count may differ from the original's five. Each page has a captured screenshot and callouts in the original's style: numbered or titled boxes with arrows.
- **Illustrations.** Screenshots are captured from the built app every time the guides are built, using a pretend student, and cropped to the element being explained.
  - Callouts are HTML positioned over the image, never drawn into it.
  - The Record screen is shown at phone width, where it asks one question at a time. The students list, report and print controls are shown at computer width.
- **`pnpm release`.** One command, separate from `pnpm build`, that does all of these in order:
  1. builds the app;
  2. captures the screenshots from that build;
  3. prints the four guides to PDF with Chromium;
  4. assembles the git-ignored folder `release/Safe Hands Log/`, holding `Safe-Hands-Log.html` and the four PDFs;
  5. writes `release/Safe-Hands-Log.zip` of that folder.

  It publishes nothing; it only builds locally.
- **App text changes, limited to:**
  - The two strings lead-decisions deferred to this work: the download-location message ("Saved as <filename>. …") and the empty-state sentence on the Students screen.
  - Any app label that contradicts guide wording carried over from the originals.
- **Proof:**
  - **Quick Start walkthrough e2e.** Starting from a fresh browser opened on the built file, it follows the Quick Start's steps in their written order, using only the labels the guide names. It reaches a first saved episode, then a first report.
  - **Label-conformance e2e over all four guides.** Every UI label a guide marks as an on-screen label must exist as visible text or an accessible name on the screen where that guide places it.
  - **Page-count proofs.** The Quick Start is one letter page, matching the original. Every guide's pages are letter size.
  - **Zip proof.** A test reads `Safe-Hands-Log.zip` back and checks that its entries are exactly the app file and the four PDFs inside the `Safe Hands Log` folder.
  - **The built PDFs are kept** where the lead can read them.

## Scope Out
- New screens, in-app help, or links from the app to the guides. The app is one file with no network, so it cannot open a separate PDF.
- Changing any app label beyond the two deferred strings and labels that contradict carried-over guide wording. An app label that would confuse the persona is raised to the lead, not changed by this epic.
- Committing built PDFs, screenshots, the release folder or the zip.
- Publishing, hosting or distributing the release anywhere.
- A simulated "naive reader" agent or other human-substitute usability study.
- Guides for covering staff, families or the school team. The guides are for the teacher only, as in the original.
- Translations.
- Changing what the original guides advise: definitions, recording rules, meeting guidance. Only their references to the app change.
- The audit of the rebuild against the original (the "Nothing missing" theme).

---

## Key Decisions
- **Source format: hand-written HTML with one shared print stylesheet, no new dependency for authoring or PDF output.** Chromium in the existing Playwright harness already prints HTML to letter PDF (`e2e/support/print.ts`). The Illustrated Instructions' side-by-side callout layout does not fit Markdown.
- **`pnpm release` is separate from `pnpm build`.** `pnpm build` stays fast and keeps its check that `dist/` holds exactly one file, so guide PDFs never go in `dist/`. One command builds the app, guides, folder and zip together, so a release cannot pair guides with a different app build than the one in the zip.
- **The zip is written with `fflate`, a dev-only dependency.** It is pure JS with no dependencies of its own and ships nothing at runtime. The lead chose it over a hand-rolled zip writer as lower risk. A test reads the zip back and checks its entries.
- **Release layout and names are fixed:**
  - Folder: `release/Safe Hands Log/`, git-ignored, and the zip is `release/Safe-Hands-Log.zip`.
  - App: `Safe-Hands-Log.html`.
  - Guides: `Safe-Hands-Log-Quick-Start.pdf`, `Safe-Hands-Log-Teacher-Guide.pdf`, `Safe-Hands-Log-FAQ.pdf`, `Safe-Hands-Log-Illustrated-Instructions.pdf`.
  - The design brief retires "No-Hitting" filenames.
  - The Quick Start's setup describes extracting this zip and opening `Safe-Hands-Log.html` from the extracted folder.
- **Built output is not committed.** This matches the decision for the built app. Screenshot rendering would also churn binary diffs. `pnpm release` reproduces everything.
- **Illustrations are never hand-made.** Every release re-captures them from the built app with a pretend student, so a picture can never show a screen that no longer exists. Callouts are HTML overlays, so the text in them is guide wording and is checked like guide wording.
- **Guide text marks every on-screen label it names** in a machine-readable way. The label-conformance test reads those marks, so a renamed button fails the test instead of silently leaving a guide wrong. The exact marking convention is left to the stories.
- **Same four guides, same jobs.** Wording carries over from the originals and changes only where the reorganization requires it. Two examples: "incident" becomes "episode", and "Logging for" becomes choosing the student from the list. The Illustrated Instructions are restructured to one page per current screen or task.
- **Guides use the app's visual identity**, not the original's navy and green print styles. The vision's "one product, one look" extends to what ships beside the app.
- **Form factor:**
  - The Quick Start describes the computer path, as the original does, and points to the FAQ for phone use.
  - Illustrations show the Record screen at phone width (390) and the students list, report and print controls at computer width (1280).
- **Phone-to-computer moves go through Restore.** In the rebuild a log reaches the report on another device by being restored from its CSV, so the FAQ and Illustrated Instructions describe Download on one device and Restore on the other. The original's "open the CSV in the report page" no longer exists.
- **"From the guides alone" is proved in three layers:**
  - the Quick Start walkthrough e2e, run in written step order;
  - label conformance on all four guides;
  - page-count proofs: the Quick Start is capped at one page because the original is one page, and every page is letter size.

  The lead reads the built PDFs. No simulated reader.
- **App text changes are narrow.** The download-location message and the empty-state sentence may be reworded to match the guides. An app label that contradicts carried-over guide wording is fixed in the app. An app label that is consistent but would confuse the persona is raised to the lead and not changed.
- **Ordering.** Stories that describe or picture the printed report (Print report, Save printable copy, teacher comments, individual entries) depend on EPIC-007 being complete. The release pipeline, the Quick Start's setup and recording steps, the FAQ and the Teacher Guide do not wait on it.
