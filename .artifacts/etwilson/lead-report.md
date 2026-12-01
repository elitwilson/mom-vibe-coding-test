# Lead report: Safe Hands Log, autonomous run

Run dates: 2026-11-30 16:10 to 22:15 local (about six hours). Final commit on `main`: `723e3d0` (pushed to `origin`).
Every roadmap theme shipped, and the roadmap's Now and Next sections are empty. Retros were dropped partway through at your instruction (see "Process").

## What shipped

**The app.** One self-contained HTML file, about 180 KB (58 KB gzipped). It opens from a folder over `file://` and makes no network request. Everything the original's two files did is in it, reorganized per the design brief:
- **Students list.** This is the home screen. It has add, restore from CSV, and a sample report from pretend data. Each row offers Record an episode and Report, and a More menu holds Skills, Staff recording sheet, Download and Delete.
- **Student page.** It shows the student's episodes newest first, with Edit and single-episode delete.
- **Record screen.** On a phone it asks one question at a time. On a computer all three questions show at once. It has the skill dialog, Change time, and an unsaved-episode guard (a dialog plus the browser's leave prompt).
- **Skills screen.**
- **Staff recording sheet.** It shows a live preview and prints as one letter page.
- **Report.** It carries the original's content, order and wording: the summary and counts, the skills section, four charts with captions, the teacher-only finding and "What to try next week", the setting × just-before table and individual entries. It can be printed on letter paper, with optional teacher comments and an appendix of entries. "Save printable copy" saves a self-contained, script-free file.
- **Storage.** Data is saved in browser storage. The app says plainly when it isn't saving, and handles a change made in another window. A CSV copy can be downloaded and restores the student completely.

**The guides.** All four are rewritten for the rebuilt app: Quick Start (1 page), Teacher Guide (3 pages), FAQ, and Illustrated Instructions (8 pages). Every screenshot is re-captured from the built app on each release, so the pictures can't drift from the app.

**Where to find them.** Build output is git-ignored, so the deliverables are produced by commands rather than committed:
- `pnpm build` writes `dist/Safe-Hands-Log.html`.
- `pnpm release` writes `release/Safe Hands Log/`, which holds the HTML plus `Safe-Hands-Log-Quick-Start.pdf`, `Safe-Hands-Log-Teacher-Guide.pdf`, `Safe-Hands-Log-FAQ.pdf` and `Safe-Hands-Log-Illustrated-Instructions.pdf`. It also writes `release/Safe-Hands-Log.zip`, which is what a teacher receives.
- Both currently exist in the working copy on this machine, built from `723e3d0`.

**Other documents.**
- `docs/original-inventory.md` audits all 152 behaviours of the original, each with a verdict and a source location. It currently finds **nothing missing**. A check in `pnpm test` keeps every citation in it honest.
- `docs/ui.md` describes the design system and screen conventions.
- `.artifacts/etwilson/lead-decisions.md` holds about 80 judgement calls.
- `.artifacts/etwilson/idea-backlog.md` holds the remaining small follow-ups.

## Gates, final run on `main` at `723e3d0`

| Gate | Command | Result |
|---|---|---|
| Type-check | `pnpm type-check` | exit 0: `COMPLETED 296 FILES 0 ERRORS 0 WARNINGS` |
| Lint | `pnpm lint` | exit 0: Prettier check and ESLint clean |
| Unit and component tests | `pnpm test` | exit 0: `Test Files 85 passed (85)`, `Tests 1249 passed (1249)` |
| Build | `pnpm build` | exit 0: `dist/Safe-Hands-Log.html 179.52 kB │ gzip: 57.76 kB`. The build fails on a second output file, on any external reference, or on a missing or altered CSP |
| End-to-end | `pnpm test:e2e` | exit 0: `208 passed (45.1s)` in headless Chromium over `file://`. A network guard and CSP-violation listener runs on every test, and axe-core plus 44 px target and no-horizontal-scroll checks run at 390 and 1280 px |
| Release | `pnpm release` | exit 0. Page-count, letter-size, footer, label-conformance and callout-layout checks pass, and the zip reads back correctly |

The final verification story re-ran all of this from a clean tree. It confirmed that the end-to-end suite ran against byte-identical copies of the shipped HTML (the same SHA-256 in `dist/` and the release folder). That result is recorded at the top of `docs/original-inventory.md`.

**One file, no network.** Three layers enforce this:
1. A CSP meta (`default-src 'none'`, `connect-src 'none'`) in the built file.
2. A build-output check that fails the build on any external `src`, `href`, `url()`, `import` or `fetch` target, or on a missing CSP.
3. The Playwright network guard on every e2e test.

## Success measures

1. **Everything a teacher could do with the original, they can do with this one.** Observed, by proxy. The inventory covers every string, rule and interaction in both originals: 152 rows, 0 missing. Five gaps the audit found were restored. Two items were dropped on purpose and recorded: seconds in recorded times, and the matching CSV column. Each claim is checked by `scripts/inventory-check.test.ts`. This is an audit, not a teacher using it.
2. **A teacher records an episode on a phone in a few taps, without scrolling.** Observed. `e2e/record-episode.e2e.ts` shows that at 390×664 every recording step fits without scrolling. A hit takes 4 taps and a skill takes 5. Hit plus a skill takes 6. I also looked at the phone screenshots.
3. **A teacher who has never seen the app gets from the downloaded file to a first saved episode using only the Quick Start.** Partly observed. `e2e/quick-start-walkthrough.e2e.ts` follows the Quick Start's 21 steps in order from an empty browser, using only the labels the guide names. It ends with a saved episode, a downloaded CSV and a report. I read the Quick Start PDF. The unzip and folder steps (File Explorer, Extract All, Finder) can't be tested in a browser.
4. **A family member reads the printed report and can say what skill the student is working on and where it has been used.** Not observable without a human. Nearest proxy: a test checks that the printed family PDF names every skill and its where-and-when entries (`e2e/report-print.e2e.ts`, "family report PDF names each skill and where and when it was recorded"). I read the printed sample report.
5. **A teacher who loses their browser data gets their students back from the CSV files they downloaded.** Observed. `e2e/recovery-journey.e2e.ts` downloads four varied students and wipes storage, confirming it is empty. It then restores each file through the UI and checks that the stored data matches exactly, including ids, episode order, renamed skills and hostile text.
6. **The author of the original uses the rebuilt one and finds nothing missing.** Needs the author. The inventory is the stand-in.

## What could not be verified

- **Real browsers other than Chromium.** Every e2e test runs in headless Chromium only. Not exercised: Safari on iPhone, Chrome on Android, Firefox, Edge, and ChromeOS. The biggest open risk is iPhone. Opening a local HTML file from the Files app, and whether Safari keeps `localStorage` for a `file://` page, behave differently from desktop Chromium. The app reports honestly when it can't save, but it has not been seen on a phone.
- **Screen readers.** axe-core runs on every screen, focus is managed on route changes, and dialogs trap focus. No one has used the app with VoiceOver, TalkBack or NVDA.
- **Physical printing.** The letter-page layouts are proven by PDF page counts and checks for split blocks and orphaned headings. I read the PDFs. Nothing was printed on a real printer, and Safari's or Firefox's print engines may paginate differently.
- **The guides' operating-system steps.** The Windows and Mac unzip and file-location instructions are written from general knowledge.
- **Locale.** Dates are formatted for `en-US`. Other locales were not checked.
- **Human judgement.** "Looks professionally designed" and "makes sense to someone unsure where Downloads is" rest on my reading of screenshots and PDFs. I sent work back four times on visual grounds:
  - the student cards and buttons;
  - the staff sheet's mid-word breaks and lack of spare room;
  - the report's three-page chart layout;
  - guide arrows crossing controls.

  That is still one reader's opinion.

## Process: what helped, what got in the way, what I would change

**What helped**
- **The epic and story interviews.** They did real work when I pushed back. Examples: cutting a four-story setup epic to three, insisting the report keep all of its family-facing content on screen, and moving the phone recording flow to steps once the arithmetic showed 9 + 7 choices can't fit 664 px.
- **The test-first gate with a separate reviewer.** Across 40 runs, reviewers recorded 129 RED-confirmed tasks, 17 where the behaviour already existed (mostly e2e written after the screen) and 4 order violations. All four violations were disclosed. Reviewers caught things coders would have shipped:
  - tests that couldn't fail (a weekday test using only Mondays);
  - a test title claiming coverage it didn't have;
  - over-strict assertions;
  - missing network checks;
  - a flaky Back test.
- **Specs that pinned exact strings from the original.** This let reviewers check wording against `reference/` directly. That, plus the final inventory, is why I'm fairly confident the report's wording and rules carried over.
- **Looking at the output myself.** Several real defects only showed up in screenshots and PDFs, and the pipeline then fixed them:
  - "Independen / t work" in the staff sheet;
  - only 1% spare room on the sheet's page;
  - a duplicate-landmark accessibility failure;
  - a three-button phone row that couldn't fit;
  - guide arrows crossing controls.

**What got in the way**
- **The skills assume tools this harness doesn't have.** There are no team or task-list tools, so "create an agent team" became spawning named agents directly. The shutdown protocol needs a structured object, which no skill says.
- **Worktrees inside the repo leaked into the main checkout.** Worktrees under `.claude/worktrees/` made the main checkout look dirty, which breaks `/execute`'s preflight, and polluted `pnpm lint` on main. I fixed both locally: a `.git/info/exclude` entry, and a one-line lint/format ignore committed as tooling.
- **Parallel architects with chained dependencies churned.** Contracts were invented mid-draft and then revised: the cross-screen notice, and the guide footer, where two mechanisms were written in parallel. Staggering architects, so upstream specs land first, fixed most of it.
- **Setup and docs-only specs fit the RED-first loop poorly.** The first spec had no test runner, so the reviewer sat idle until I asked for an end-of-run review. E2e tasks often arrive already passing. Reviewers sensibly recorded these as "behaviour pre-existing", but the skill doesn't say that's allowed.
- **My own mistakes.**
  - Two chained shell commands pushed or proceeded past a failed step. One pushed despite a lint failure. One cut a worktree from a main still mid-merge, and its coder briefly started on the wrong base.
  - Twice I `cd`'d into a worktree and the harness then treated my session as worktree-isolated.

  After the second incident I switched to a `set -e` merge script that installs dependencies, runs every gate, and pushes only on success.
- **Retros were cancelled mid-run.** The EPIC-001 analyzers had already finished and found two real issues: a CSP injection that could fail silently, and a CLAUDE.md overclaim. I fixed the overclaim and backlogged the CSP issue, which the final theme then fixed. Without retros, cross-epic lessons depended on me noticing them.

**What I would change**
1. **Put worktrees outside the repo, or have `/execute` add them to the ignore files.** Make Step 5's merge stop on any conflict or gate failure, rather than leaving that to the conductor.
2. **Give `/auto-plan` an explicit dependency-ordered mode.** Spec upstream stories first and pass their contracts to downstream architects, instead of running all architects in parallel and hoping.
3. **Give specs with no new code an explicit review path.** That covers setup specs, e2e-only tasks and docs-only tasks: "verify the stated checks and show the output", instead of a RED gate that can't apply.
4. **Add a "look at it" step to `/execute` for anything visual.** Save screenshots and PDFs and require the conductor to open them before merging. Most of my real interventions came from doing this by hand.
5. **Keep a lightweight post-epic QA pass even without retros.** The qa-review pass was cheap and found real test-quality issues every time.

## Small follow-ups left in the idea backlog

- Two minor duplicate tests in the guides suite.
- One guide arrow whose tip lands beside "Outcome" rather than "Setting" (Illustrated Instructions page 3).

None affects correctness. The app items earlier entries listed are done: header alignment, phone card order, the CSP guard, the router Back fix and the test tidy-ups.
