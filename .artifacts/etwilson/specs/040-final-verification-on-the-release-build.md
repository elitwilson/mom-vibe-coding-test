---
number: 040
story: STR-038
status: complete
completed: 2026-11-30
created: 2026-11-30
base_branch: main
depends_on: [STR-027, STR-028, STR-029, STR-030, STR-031, STR-032, STR-033, STR-034, STR-035, STR-036, STR-037, STR-039]
scope_files:
  - scripts/inventory-check.ts
  - scripts/inventory-check.test.ts
  - docs/original-inventory.md
---

# Feature: Final verification on the release build

## Summary
The behavior inventory (`docs/original-inventory.md`) is the owner's evidence that the rebuild does everything the two originals did, and its Success measures section says which of the vision's measures a test observes. This spec makes that evidence true of the app that actually ships. It adds a small, repeatable inventory check that runs inside `pnpm test`: every source location the inventory cites must exist, every pointer to a recorded decision must resolve, no row may be `missing` without a recorded decision, and every `observed` success measure must name a test that exists. Then, from a clean tree, it runs `pnpm release` and the full gate, proves the end-to-end tests ran against the same bytes that went into the release folder, brings the inventory up to date (moved locations, the two now-named success-measure tests), and records the commit and date the release was verified against at the top of the inventory. Anything that fails and is not a documentation correction is reported to the lead as a new story, not fixed here.

---

## Requirements
- `pnpm test` fails, naming the row and the problem, when any of these is true of `docs/original-inventory.md`:
  - a backticked repository path anywhere in the document (one starting with `src/`, `e2e/`, `scripts/`, `docs/`, `guides/` or `.artifacts/`) does not exist (a directory path ending in `/` must be an existing directory);
  - a backticked non-path token in a row's "In the rebuild" cell (a symbol such as `chartBuckets`, `IMPORT_MESSAGES.notALog`, `@page report`) does not occur in any file that same cell cites;
  - a `lead decisions: \`X\`` pointer does not match a `## ` heading in `.artifacts/etwilson/lead-decisions.md` (the heading text equals `X` or starts with `X` followed by a space);
  - a `design brief: \`X\`` pointer does not equal the text of a `##` or `###` heading in `docs/design-brief.md`;
  - a row's verdict is not one of `present`, `moved`, `changed-for-a-recorded-reason`, `missing`;
  - a row whose verdict is not `present` has an empty Reason cell;
  - a row whose verdict is `missing` has no `lead decisions:` pointer in its Reason cell;
  - a numbered item in the Success measures section says "Observed" but does not name an existing `e2e/*.e2e.ts` file and at least one double-quoted test title that occurs in that file;
  - a numbered item in the Success measures section says "Needs a human" but does not name a nearest stand-in.
- The inventory names, at its top, the full commit hash and the date of the tree the release was built and verified from.
- The inventory's Success measures section names the recovery-journey test and the family-report PDF test by file and title, replacing the two "being added; filename confirmed in final verification" placeholders.
- Every inventory row's source location and verdict reflects the source the release was built from, including the rows changed by the restore-four-behaviors work (STR-039).
- The Missing section is empty, or lists only items that carry a recorded decision to leave them.
- A failure in `pnpm release` or the gate that is not a documentation correction to the inventory is not fixed in this spec. It is recorded in the run's `decisions.md` and reported to the lead as a proposed new story, and the verified-against line is not written.

---

## Scope

### In Scope
- `scripts/inventory-check.ts`: pure functions that parse the inventory and return a list of problems, with file access injected.
- `scripts/inventory-check.test.ts`: fixture-driven unit tests of those functions, plus one test that runs the check against the real repository and requires zero problems (this is what makes the check part of the gate from now on).
- Editing `docs/original-inventory.md`: moved source locations, verdicts for gaps closed by STR-039 if that run left any row stale, the two success-measure test names, the Missing section lead-in, and the verified-against line.
- Running `pnpm release`, `pnpm type-check`, `pnpm lint`, `pnpm test`, `pnpm test:e2e` from a clean tree and recording the outcome.

### Out of Scope
- Any change under `src/`, `e2e/`, `guides/`, or to `scripts/release.ts` / `scripts/release-check.ts`. A failing behavior is reported, not fixed.
- New e2e tests for `present` rows (the epic rules this out).
- Checking that a cited symbol is the one that does the work; the check proves the citation resolves, not that the audit's judgment is right.
- Checking the four guides' content (EPIC-008 owns them; the release build already checks their PDFs).
- Publishing or distributing `release/`.
- Validating the format of the verified-against line in code; the reviewer reads it.

---

## Technical Approach
- **Entry points / interfaces:** `pnpm test` (vitest `unit` project already includes `scripts/**/*.test.ts`; `tsconfig.node.json` already type-checks `scripts/**/*.ts`). `pnpm release` (`scripts/release.ts`) for the build.
- **Key modules / components:**
  - `scripts/inventory-check.ts`, following the shape of `scripts/build-output-check.ts` and `scripts/release-check.ts`: exported pure functions returning `string[]` problems, no process exit, no direct `fs` use in the parsing logic.
  - `scripts/inventory-check.test.ts`: fixtures are small inline markdown strings plus an in-memory file map; the real-repo test builds the `InventorySources` from `node:fs` rooted at `resolve(import.meta.dirname, '..')`.
- **Data model:**
  ```ts
  export interface InventoryRow {
    section: string;      // the nearest preceding ### heading, for problem messages
    behavior: string;
    verdict: string;
    rebuild: string;      // raw "In the rebuild" cell
    reason: string;       // raw Reason cell
  }
  export interface SuccessMeasure {
    number: number;
    text: string;         // the whole numbered item
  }
  export interface InventorySources {
    exists(repoPath: string): 'file' | 'dir' | false;
    read(repoPath: string): string;   // only called for paths exists() reported as 'file'
  }
  ```
- **Exposed contract:**
  - `parseInventoryRows(markdown: string): InventoryRow[]` — every data row of every table whose header is exactly `| Behavior | Verdict | In the rebuild | Reason |`; columns located by header name; separator rows skipped; cells split on `|` and trimmed.
  - `parseSuccessMeasures(markdown: string): SuccessMeasure[]` — the numbered items under `## Success measures`, up to the next `## ` heading.
  - `inventoryProblems(markdown: string, sources: InventorySources): string[]` — all problems listed under Requirements, each message naming the section and the behavior text (or the measure number) and the offending token. Empty array means the inventory resolves.
  - No other module consumes these; they are exported for the test.
- **Matching rules:**
  - Repository path token: a backticked token starting with one of `src/`, `e2e/`, `scripts/`, `docs/`, `guides/`, `.artifacts/`. Tokens like `No-Hitting-Log.html` (the originals, in `reference/`) and commit hashes are not paths.
  - Symbol token: any other backticked token in the "In the rebuild" cell. It must occur as a whole word in at least one file the cell cites: not immediately preceded or followed by `[A-Za-z0-9_$]`. A dotted token `A.b` passes when each segment occurs as a whole word in the same cited file. If the cell cites only directories, symbol tokens are not checked.
  - Decision pointers: regexes `lead decisions: \`([^\`]+)\`` and `design brief: \`([^\`]+)\`` applied to the Reason cell (and to Success measures and Missing items).
  - Observed measure: the item contains "Observed" (case-insensitive), at least one backticked `e2e/…e2e.ts` path, and at least one `"…"` title; each such title must occur verbatim in one of the named e2e files.
  - Needs-a-human measure: the item contains "Needs a human" and "Nearest stand-in".
- **Success measures wording after this spec** (the format the check reads):
  2. `Observed, by \`e2e/record-episode.e2e.ts\` ("each step fits the viewport without scrolling", "a hit takes four taps", "a skill takes five taps").`
  3. `Observed, by \`e2e/quick-start-walkthrough.e2e.ts\` ("following the guide marks from an empty browser reaches Student A report").`
  4. `Observed, by \`e2e/recovery-journey.e2e.ts\` ("restores every student from their downloaded logs after browser data is lost").`
  5. `Needs a human. Nearest stand-in: \`e2e/report-print.e2e.ts\` ("family report PDF names each skill and where and when it was recorded").`
  1 and 6 keep "Needs a human. Nearest stand-in: this inventory." Measure 1 stays "needs a human" even with zero missing rows: the inventory is a stand-in for the author's judgment, not an observation of it.
- **Verification run (the procedure Task 3 follows):**
  1. Clean tree on the integration branch with Tasks 1–2 committed: `git status --porcelain` empty. Record `git rev-parse HEAD` and today's date.
  2. `pnpm release`. It must end by printing `Release folder:` and `Release zip:`. Record `shasum -a 256 "release/Safe Hands Log/Safe-Hands-Log.html"`.
  3. `pnpm type-check`, `pnpm lint`, `pnpm test`, `pnpm test:e2e`, in that order, each must exit 0.
  4. `pnpm test:e2e` rebuilds `dist/`. Record `shasum -a 256 dist/Safe-Hands-Log.html` and compare with step 2. Equal means the e2e suite ran against the shipped bytes. If they differ (the build is not reproducible), copy the release file over `dist/Safe-Hands-Log.html`, run `pnpm exec playwright test` (no rebuild), require exit 0, and record in `decisions.md` that the build is not byte-reproducible.
  5. Confirm `git status --porcelain` is still empty (release output, `dist/` and `e2e-output/` are git-ignored).
  6. Only if steps 2–5 all passed: add the verified-against line (below) in a commit whose diff touches only `docs/original-inventory.md`. Because a commit cannot contain its own hash, the recorded hash is the commit before it; `git diff <recorded-hash> HEAD --stat` must show only that file.
- **Verified-against line**, placed directly under the document's `#` title:
  `**Verified against the release build** of commit \`<40-character hash>\` on <YYYY-MM-DD>: \`pnpm release\`, \`pnpm type-check\`, \`pnpm lint\`, \`pnpm test\` and \`pnpm test:e2e\` all passed, and the end-to-end tests ran against the same \`Safe-Hands-Log.html\` that is in the release folder.`
  If step 4 needed the fallback, the last clause still holds and stays; `decisions.md` records how.
- **Key design decisions:**
  - **A coded check, not a one-off read.** 270 rows of citations will drift on the next refactor; a check inside `pnpm test` keeps "every source location exists" true after this spec, at near-zero cost. It is tooling for verification, not a product fix, so it fits the story's "no new fixes" rule.
  - **Prove the e2e suite ran on the shipped bytes by hash** rather than repointing the e2e helpers at `release/`. `scripts/release.ts` already requires the release copy to be byte-identical to `dist/`; comparing hashes after `pnpm test:e2e` closes the remaining gap without touching `e2e/support/built-file.ts`.
  - **Inventory edits land before the verified commit,** so the gate's real-repo inventory test runs against the corrected inventory, and only the verified-against line comes after.

---

## Success Criteria
- [ ] `inventoryProblems` reports a cited `src/` file that does not exist, naming the section, behavior and path.
- [ ] `inventoryProblems` reports a symbol in an "In the rebuild" cell that occurs in none of that cell's cited files, and does not report one that occurs only as part of a longer identifier as present (for example, `clear` cited against a file that contains only `clearSkill` is a problem).
- [ ] `inventoryProblems` accepts `IMPORT_MESSAGES.notALog` against a file containing `IMPORT_MESSAGES` and `notALog` as separate identifiers, and accepts `@page report` against a stylesheet containing `@page report {`.
- [ ] `inventoryProblems` reports a `lead decisions:` pointer with no matching heading, and accepts `2026-12-01 — original behavior inventory` against the heading `## 2026-12-01 — original behavior inventory (asked by: inventory audit)`.
- [ ] `inventoryProblems` reports a `design brief:` pointer that is not a `##`/`###` heading, and accepts `Words` against `## Words`.
- [ ] `inventoryProblems` reports a `missing` row with no `lead decisions:` pointer, a non-`present` row with an empty Reason, and an unknown verdict.
- [ ] `inventoryProblems` reports an "Observed" measure whose e2e file does not exist, and one whose quoted title is not in the named file; it reports a "Needs a human" measure with no "Nearest stand-in".
- [ ] `inventoryProblems` returns `[]` for a fixture that has a directory citation (`src/lib/components/`) with no symbols, and a non-`present` row whose Reason is a plain sentence with no pointer.
- [ ] A test in `scripts/inventory-check.test.ts` runs `inventoryProblems` against the real `docs/original-inventory.md` and repository and requires `[]`; it passes at the verified commit.
- [ ] `docs/original-inventory.md` Success measures items 2–5 read exactly as given under Technical Approach, and items 1 and 6 still read "Needs a human. Nearest stand-in: this inventory."
- [ ] `docs/original-inventory.md` has no row with verdict `missing`, or every such row carries a `lead decisions:` pointer; the Missing section's lead-in states the true count.
- [ ] `docs/original-inventory.md` carries the verified-against line under its title, with a 40-character hash that `git cat-file -t` reports as a commit, and `git diff <hash> HEAD --stat` lists only `docs/original-inventory.md`.
- [ ] `decisions.md` in the run directory records the hash, the date, both SHA-256 values from the verification run and whether they matched, and the exit status of each of the five commands.

---

## Tasks
- [ ] **Inventory check:** write `scripts/inventory-check.ts` (`parseInventoryRows`, `parseSuccessMeasures`, `inventoryProblems`, `InventorySources`) and the fixture-driven tests in `scripts/inventory-check.test.ts` covering each Success Criterion about `inventoryProblems`. Name tests by behavior (for example `reports a cited symbol that no cited file contains`). Fully tested before the next task.
- [ ] **Bring the inventory up to date and wire the real-repo test:** add the real-repo test (`the shipped inventory resolves against the repository`) and run it. For each problem it reports, correct `docs/original-inventory.md`: update a moved path or renamed symbol to where the behavior now lives (read the code to confirm it is the same behavior); fix a pointer that names a heading inexactly. If a problem shows a behavior is actually gone, do not edit the row to hide it: set the verdict to `missing`, leave the check failing, record it in `decisions.md`, and report it to the lead as a proposed story. Rewrite Success measures items 2–5 to the exact wording under Technical Approach. Confirm STR-039's rows read `present` with locations and the Missing section matches the remaining rows. Commit (code and doc together are fine).
- [ ] **Verification run:** follow the six-step procedure under Technical Approach exactly, from a clean tree. Record every command's exit status, the two SHA-256 values, the hash and the date in `decisions.md`. If any step fails, stop: do not write the verified-against line; record the failure and the proposed story for the lead in `decisions.md`; leave the spec `ready` rather than `complete` and report.
- [ ] **Record the verified build:** only after a fully passing run, add the verified-against line under the inventory's title in its own commit touching only `docs/original-inventory.md`, and confirm `git diff <hash> HEAD --stat`.

---

## Considerations
- `docs/` and `*.md` are in `.prettierignore`, so `pnpm lint` does not reformat or check the inventory; keep its existing unaligned table style.
- Tables use `| --- |` separators and contain no escaped `\|` today; split cells on `|` and trim. If an escaped pipe ever appears, treat `\|` as cell text.
- Some "In the rebuild" cells mix a file with a parenthetical of several symbols for that file and then another file (`` `a.ts` (`x`, `y`), `b.svelte` ``). The rule is deliberately per-cell, not per-file: a symbol passes if any file in the cell contains it. That avoids parsing which parenthetical belongs to which file.
- Short symbols (`clear`, `load`, `leave`, `episode`, `commit`, `download`) are why whole-word matching matters; plain substring matching would pass almost anything.
- STR-039 (spec 039) is being built in parallel and edits the same inventory rows and Missing section. This spec depends on it and must start after it merges; if the real-repo test fails on a STR-039 row, that row is corrected here only when the code shows the behavior is present.
- The verified hash is necessarily one commit behind the commit that writes it. The `git diff --stat` criterion is what proves nothing but the line changed between them.
- `pnpm release` deletes and regenerates `release/` and `guides/screenshots/`; both are git-ignored, so the tree stays clean. If `git status` shows changes after the run, something wrote into tracked files and that is itself a finding to report.
- Do not cite this spec, its story or its epic by number in the check's code, test names or comments; name tests after the behavior they prove.
