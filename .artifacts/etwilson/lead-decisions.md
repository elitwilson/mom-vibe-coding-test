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

## 2026-11-30 — epic drafting, "Records that survive" (asked by: epic drafter)

- **No screens in this epic.** Storage, CSV, restore logic and a status component only; download/restore controls land with the students list in "A place for everything". The roadmap orders this theme before the navigation theme, so building throwaway screens would be waste; integration tests carry the proof instead.
- **Stable ids for students and episodes.** Episode ids are needed for single-episode edit/delete (design brief). Student ids decouple restore matching from the label. Conventional; the original matched nothing because it had no restore.
- **localStorage, one versioned record, plus best-effort `navigator.storage.persist()`.** Roadmap left the mechanism open; synchronous saves let failure be reported on the failing save, as the original does.
- **Cross-tab: reload on the `storage` event and tell the teacher.** The original ignores it; I chose not to because a silent wipe contradicts "data safety is never traded away".
- **Restore: replace-with-confirmation on id match, ask for a new label on a label clash, otherwise add. No merging.** Merging raises questions (diverging skills) with no good answer.
- **CSV columns:** original readable columns first ("Student code" → "Student label"), then Skill 1–4, episode description, and machine ids at the far right; student-level fields repeat on every row; a student with no episodes is still downloadable. The original omitted the description and sometimes the skills, which makes complete restore impossible.
- **No raw-data download when stored data is unreadable.** Beyond the original; kept to the original's "never overwrite what couldn't be read".
- **Story-level calls accepted (STR-004–006):** fix the original's formula-prefix round-trip loss (`'=x` came back as `=x`); a window that can't save ignores other windows' storage events (its memory may be the only copy); a newer stored schema is treated as unreadable (session-only, never overwritten); an id match whose label belongs to another stored student is a label conflict, not a replace. All lean toward never losing data.
- **Write failure retries; read failure doesn't (spec 004 review).** The story said one storage failure makes the session session-only. The original retries each save after a failed write and only refuses to write after an unreadable read. I took the original's behavior: retrying loses less data and the in-memory record is the whole state.

## 2026-11-30 — epic drafting, "A place for everything" (asked by: epic drafter)

- **No stub routes for later screens.** Each later theme adds its own route and its own buttons on the row and student page. Placeholder screens would ship a half-product between themes.
- **After adding a student, land on their Skills screen** with the original's four defaults filled in. The original adds with defaults and leaves setup to a collapsed section; nothing says where to go next, and the defaults are generic.
- **Download-location wording** ("Saved as <filename>. Your browser usually puts downloads in your Downloads folder.") is the drafter's; the original has none. The guides theme may refine it.
- **Visual identity:** green-leaning palette, system fonts, inline SVG icons, Tailwind theme tokens; WCAG AA contrast, visible focus, 44px touch targets. The brief allowed green and left the rest open.
- **`docs/ui.md`** names the tokens and shared components so later screens built by other agents don't drift — the brief's own stated risk.
- **axe-core accessibility check in e2e at 390px and 1280px**, failing on violations; screenshots are for the lead to inspect, not pixel diffs. Vision requires keyboard/screen-reader use; this makes it checked.
- **Other-window banner wording:** "Changes made in another Safe Hands Log window are now shown here." with "Dismiss". Mine; the original has no multi-window handling.
- **Students list ordered alphabetically (case-insensitive)**; the original used insertion order, invisible to the teacher. **Row management in a "More" menu** (Skills, Download, Delete) with room for Record/Report as direct actions later; **delete also on the Student page.** Conventional web-app patterns where the brief is silent.
- **No dark mode** (story-level, accepted): nothing asks for it and it doubles contrast work. **Label rules live in the domain, owned by STR-009; STR-010 depends on STR-009** so the restore label-clash dialog reuses them rather than duplicating.
- **Empty-state sentence** (spec 008): "Safe Hands Log keeps a simple record of a student's hitting and their use of replacement skills, so you can share a clear picture with their family." The original app has no intro sentence (its header says only "Incident log"); accepted the architect's wording. The guides theme may align it with the Quick Start.
- **Skills saved through a new non-destructive `setSkills`** (spec 009), not `replaceStudent`: replace refuses on save failure, which would make "Skill labels updated for this session." impossible. The original applies skill edits in memory when it cannot save; episodes keep their recorded wording, so nothing is lost. Cross-screen messages use `notice.svelte.ts` (`createNotices`), lasting one screen.
- **Restore wording and placement** (spec 010): Restore is always a secondary button in the home header, including the empty screen (a teacher who lost data starts there). Replace-dialog and result wording are the architect's, in the original's register; new-student restores reuse the original's "<label> added." A clash whose new label leads to an id match re-runs the decision and asks for replace confirmation.
- **Visual polish spec after screenshot review** (spec 012): "More" gets a visible text label beside the dots (a bare "…" is ambiguous for low-comfort users); destructive buttons outside dialogs use a new danger-secondary style; the storage-status line moves below primary content on every screen. Conventional-design calls where the brief only says "look as though a designer worked on it".

## 2026-11-30 — epic drafting, "Recording in seconds" (asked by: epic drafter)

- **Phone recording is stepped.** 9 settings + 7 just-before choices + outcome + Save cannot fit 390×664 at 44px targets, and the vision requires no scrolling. The brief frees the arrangement, so on phone one question shows at a time and a tap advances; on a computer all three show at once. Proven by e2e: each step fits at 390×664, ≤5 taps per episode.
- **Unsaved-episode guard is a dialog plus `beforeunload`.** The original blocks with an alert and has no reload protection; the brief says an unsaved episode is never lost silently, including by navigating away.
- **Edit counts as unsaved only when changed;** new episode counts once any choice is made.
- **After saving a new episode, stay on Record with the original's "Saved for…" line; after an edit, return to the Student page with a notice.** The brief says the teacher "can record another straight away or go back".
- **Single-episode delete lives on the edit screen,** with new wording ("Delete this episode?", "Episode deleted."); the original has no delete.
- **Episode table sorted by date/time, newest first** (the original used entry order, which misplaces back-dated entries).
- **A renamed/removed skill stays as recorded** and shows as the selected choice in the skill dialog when editing.
- **Wording settled before speccing (to avoid mid-draft churn):** episode table empty state "No episodes recorded yet."; guard dialog title "Leave without saving?", body "This episode hasn't been saved. If you leave now, it will be lost." with "Keep recording" / "Discard episode". Mine; the original used an alert.
- **Accepted router Back quirk** (spec 016): after "Keep recording" on a Back press, a later Back skips one history entry. No data is lost; fixing it means reworking the hash router, which the gain does not justify now.

## 2026-11-30 — epic drafting, "Recording without the app" (asked by: epic drafter)

- **Staff sheet is its own route with an on-screen preview** that is the same component that prints. The original prints blind; a conventional app shows what will print. On phone the preview may collapse so Print stays reachable.
- **Dropped the original's `previousEpisodeDescription` migration** — the vision rules out compatibility with the original's data.
- **No batch entry of paper episodes.** The Teacher Guide describes entering them one at a time with Change time, which the Record screen already supports.
- **One letter page guaranteed in the worst case, proved by a PDF page count.** The vision requires clean letter printing; the original never checked overflow.

## 2026-12-01 — epic drafting, "A report a family can act on" (asked by: epic drafter)

- **Theme split into two epics:** the report on screen (rules, route, full family-facing content, teacher-only finding, sample report) and the report on paper (print, comments, appendix, standalone copy, letter proofs). One epic could not be scoped in a sitting; the screen half is useful alone (the FAQ has teachers showing the report on screen).
- **Dates and times in the report are localized** via the app's formatter instead of the original's ISO/24-hour strings: formatting is not wording, and families read it.
- **Report for a student with no episodes opens to a message and a Record link** rather than the original's refusal; there is no file to load in the rebuild.
- **Charts are hand-rolled inline SVG** (no runtime fetch; avoids a dependency for four simple bar charts).
- **Sample report only from the empty Students screen**, per the brief; verbatim pretend data, never stored.
- **Report teacher-only label** (EPIC-006): "Only you see this. It is not part of the report families receive." — the drafter's wording, accepted; the original marks these sections only by being screen-only.
- **Report story calls accepted** (STR-018–023): tie order follows first appearance (it changes caption wording); the original's findings quirks are ported as-is; the "Skills used during these dates" fallback heading is not ported because every student has 1–4 saved skills (flag for the "Nothing missing" audit); report outcome wording is separate from the Record screen's.
- **Sample report link wording** (spec 024): "See a sample report" instead of the original's "Try a pretend log" — the rebuild shows a report from pretend data rather than loading a log, and the brief describes it as seeing the sample report. `#/sample-report` also works when real students exist; only the link is limited to the empty screen.

## 2026-12-01 — epic drafting, "The report on paper" (asked by: epic drafter)

- **Teacher comments preview in place on screen** while "Include teacher comments" is checked (the original hides them on screen); same reasoning as the staff-sheet preview.
- **Standalone copy filename includes label and date** (`Safe-Hands-Log-Printable-Report-<label>-<YYYY-MM-DD>.html`) instead of the original's fixed name, so two students' copies don't overwrite each other; never the typed name.
- **Standalone copy is checked like the app:** no scripts, no remote references, opened over file:// under the network guard.
- **No page cap for the printed report;** instead, structural print checks (no teacher-only text, appendix on a new page, rows and chart blocks never split, no orphaned headings, legible in black and white). Report length legitimately varies.
- **Skills table region renamed** (found in spec 023 e2e, fixed in that spec by lead authorization): the skills section and its table scroll region shared one accessible name, failing axe landmark-unique. The table region is now "Where and when each skill was recorded" (visually hidden caption; my wording). Spec 022's reviewer had flagged the duplicate name as a test inconvenience; it was a real accessibility defect.
- **Phone student rows** (spec 023): with Record, Report and More on each row, at phone width the label sits on top, "Record an episode" goes full-width beneath it as the row's primary action, and "Report" + "More" share the next line. The three buttons measure 376px against a 324px card, so one line was impossible without shrinking targets.
- **Report print proofs** (spec 025): test-only `pdfjs-dist` dependency to read PDF text; the black-and-white check is a computed bar-contrast check plus a saved greyscale render, not a rasterized PDF (that would need a native canvas dependency). I will look at the PDFs myself.

## 2026-12-01 — epic drafting, "Starting alone" (asked by: epic drafter)

- **Guides authored as HTML + shared print stylesheet in `guides/`, built to PDF by a separate `pnpm build:guides`** using the existing Playwright harness. The roadmap left authoring open; this reuses tooling already in the repo, adds no dependency, and keeps `pnpm build`'s one-file check intact.
- **Illustrations are always re-captured from the built app** with HTML callout overlays, and a test fails if a label a guide names is missing from its screen — the only way screenshots stay true as the UI changes.
- **Deliverable is a git-ignored `release/Safe Hands Log/` folder (app + four PDFs) and `Safe-Hands-Log.zip`**, not committed (same reasoning as the built HTML; binary churn). The original shipped a zip of two apps and guides.
- **"From the guides alone" verified by a Quick Start walkthrough e2e, label conformance across all guides, a page cap matching the original, and the lead reading the PDFs.** No simulated reader.
- **One `pnpm release` command builds app, screenshots, PDFs, folder and zip together** so guides can never be built from a different app build than the one shipped. **Zip via the dev-only `fflate` dependency** rather than a hand-rolled writer (less risk; ships nothing at runtime). **Quick Start covers the computer path** like the original; recording pictures are at phone width.
- **One running-footer mechanism for the guides:** the Teacher Guide and FAQ specs were drafted in parallel and each invented a footer (CSS page-margin box vs Chromium header/footer template). I kept the CSS one and had the FAQ spec reuse it.

## 2026-12-01 — inventory findings (EPIC-009 audit)

- **Seconds in episode times (original's `step="1"` time field; CSV Time column) stay dropped.** Minute precision was decided in the stored model; seconds add nothing a teacher or family uses and would complicate the phone time editor. Changed for this reason, not restored.
- **Three missing behaviors are restored** as one fix story: the edit screen opens with the time editor open (as the original's edit did); the note under the CSV download ("The download includes recorded episodes and …"), worded for what the rebuilt file contains; and the report's print/save help line clears when the report is redrawn by a change of range or options.
- **Weekday restored in episode dates** (Student page table, Record time line), added to the same fix story — the audit's reason for dropping it was borrowed from the report's date decision and doesn't apply.

## 2026-12-01 — original behavior inventory (asked by: inventory audit)

Differences found while checking the rebuild against the originals. The design brief justifies each one but nothing recorded it, so each is recorded here.

- **Owner lines "Recording sheet for X" and "Replacement skills for X".** The original printed these inside collapsed sections to say whose data a form edited. The staff sheet and the skills form are now their own screens, titled "Staff recording sheet for X" and "Skills for X", so the title does that job. Brief: "Skills, staff sheet, and data".
- **The original remembered which student was open (stored with the data) and reopened on that student.** The rebuild opens on the Students list and a student is named by the screen reached from it; the browser's Back and reload keep the place. Brief: "Students — the home screen" and "Student — one student's page".
- **"Cancel edit" returns to the Student page.** The original's form stayed in place after Cancel edit. Editing now has its own screen reached from the Student page, so cancelling goes back there, as saving an edit already does. Brief: "Record an episode" (editing uses the recording screen) and "Student — one student's page".
- **"Include incident details in print" is now "Include individual entries in print".** "Incident" becomes "episode" everywhere (brief: "Words"), and the table this option adds to the printout is titled "Individual entries" on screen and "Episode details" on paper; the option names what it adds. Brief: "Words".
- **The original's two alerts, "Save or clear the current incident before editing a saved incident" and "…before switching students", no longer exist.** Editing an entry and choosing another student are separate screens, so neither situation can arise; leaving a screen with an unsaved episode is guarded by the dialog already recorded under "Recording in seconds". Brief: "Student — one student's page" and "Record an episode".
- **Edit screen keeps the app's heading focus** while opening with the time editor open — the one deliberate difference from the original's focus() on edit, to keep screen-reader users oriented after navigation. The localized-date decision applies to the report only; episode dates elsewhere use one shared format with the weekday.

## 2026-11-30 — Back after "Keep recording" (spec 036)

- **The router Back quirk accepted earlier (spec 016) is fixed and that decision is replaced.** Each history entry now carries an index in `history.state`, and a refused Back/Forward is undone with `history.go` instead of rewriting an entry, so no duplicate or dead entry is left. The design brief says Back always works; leaving the quirk contradicted it, and this theme is conformance with the brief.
