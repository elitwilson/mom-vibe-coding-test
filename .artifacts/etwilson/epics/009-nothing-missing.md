---
id: EPIC-009
title: Nothing missing
status: ready
created: 2026-12-01
---

## Goal
The rebuild reorganized the original around "pick a student, then act". Reorganizing like that can silently drop a behavior, a rule or a piece of wording, and nobody has checked the result against the original. This epic audits both originals against the rebuilt app and records a verdict for every behavior. It fixes anything found missing. It also makes each of the vision's success measures either observed by a test or honestly marked as needing a human. It closes the remaining defects and test debt that the idea backlog parked on this theme.

---

## Scope In
- **Behavior inventory** at `docs/original-inventory.md`, written for the owner to read when they return.
  - One table per original file: `No-Hitting-Log.html` and `No-Hitting-Report.html`.
  - One row per behavior or string group.
  - Columns: the behavior; its **verdict**; where it lives in the rebuild (a source location); and the reason or a lead-decisions pointer for anything not marked "present".
  - Verdicts: **present**, **moved** (to where the design brief puts it), **changed-for-a-recorded-reason**, or **missing**.
- **Audit depth:**
  - every user-visible string;
  - every rule and branch in both originals' scripts and markup (findings and next-week logic, chart captions, counts, date range, CSV validation and columns);
  - an **interaction pass** over every control and flow. Examples: the skill dialog with Clear skill; Change time / Done; Clear episode and Cancel edit; delete with download-first; staff sheet Save versus Print and the per-print setting; the report's name fields, date range, Show all dates and print options; Save printable copy; the contents and columns of the CSV download.
- **Success measures**, one section of the inventory, each marked **observed** (naming the test) or **needs a human** (naming the nearest automatic proxy):
  - Everything a teacher could do in the original → the inventory itself.
  - Record on a phone in a few taps without scrolling → `e2e/record-episode.e2e.ts`, already in place.
  - A first saved episode from the Quick Start alone → `e2e/quick-start-walkthrough.e2e.ts` (EPIC-008).
  - Recover students from downloaded CSVs after losing browser data → a new e2e for the whole journey:
    1. several students are each downloaded;
    2. browser storage is wiped and the app reloads;
    3. every student is restored;
    4. labels, skills, episode descriptions and episodes are compared with what was downloaded.
  - A family member can say what skill the student is working on and where it has been used → needs a human. The proxy is a new check on the printed family report's PDF text: it names the student's skills and shows where and when each was recorded.
  - The original's author finds nothing missing → needs a human. The proxy is the inventory.
- **Fixes for anything the inventory marks "missing"**, decided as below and added as stories with `/draft --stories` once the inventory is written.
- **Backlog items this theme fixes:**
  - Router Back quirk. After "Keep recording" on a Back press, the next Back does nothing once. The brief says Back works.
  - Phone student cards. Move the episode count and last-episode lines under the label, above the actions.
  - The build fails when the Content-Security-Policy meta is missing from `dist/Safe-Hands-Log.html`. Today `cspPlugin` skips it silently.
  - Test tidy-up covering every qa-review entry parked on this theme:
    - `e2e/network-guard.e2e.ts` (data: URL test, subsumed first test);
    - `csv.test.ts` (weekday fixtures are both Mondays, duplicate tests);
    - duplicate Back→Discard e2e, the possibly redundant StudentLog persistence block, and the native-link Enter test;
    - the staff-sheet constants and e2e worst-case fixture tautologies;
    - the ReportScreen duplicate and the ReportChart all-zero no-throw test.
- **Final verification** against a fresh `pnpm release` build, after EPIC-008 and every other story here has landed. The inventory and success-measure section are re-checked so they describe the app that ships.

## Scope Out
- The four guides. EPIC-008 owns them; the inventory covers only the two original HTML apps.
- Reading the original's stored data or CSV format. The vision rules this out.
- A test for every "present" row. Rows cite a source location; new tests are written only for rules that have none.
- Changing wording or structure that the design brief or lead-decisions already justifies. Those differences are recorded, not reverted.
- The shell header alignment and storage-status placement backlog entry. It was already fixed by the visual polish work (commit `aebd8ee`). The inventory and this epic record it as done; it is not redone.
- Usability studies, simulated readers, or any other stand-in for the owner or a family member.
- New features beyond the original.

---

## Key Decisions
- **The inventory is the first story and gates only the "missing" fixes.** Stories for anything it marks "missing" are drafted after it is written. The known fixes (recovery journey, family-PDF proxy, router Back, phone cards, CSP check, test tidy-up) do not depend on it and can run in parallel.
- **How a gap is settled:**
  - A behavior the original has and the rebuild lacks, or has differently without a recorded reason, becomes a fix story. The story chooses the behavior closest to the original.
  - A wording or structure difference the design brief justifies (for example "incident" → "episode", or the screens replacing the student switcher) gets a lead-decisions entry and a "changed-for-a-recorded-reason" verdict, not a code change.
- **Verdict rows point to where the behavior lives, not to its test.** This keeps the audit an audit. Where a "present" rule (findings, captions, counts, CSV validation) has no test, the inventory story adds one.
- **"Needs a human" is a legitimate verdict for a success measure,** as long as it names the nearest automatic proxy. No measure is claimed as observed unless a named test observes it.
- **The router fix tracks a history index** in state and uses `history.go(-delta)` when the teacher refuses to leave, instead of rewriting the current entry. This replaces the earlier decision to accept the quirk, because this theme's job is conformance with the brief, and the brief says Back works.
- **All test tidy-up is one story,** limited to the qa-review entries listed above. It removes or corrects tests only where the qa-review report shows the duplication or tautology, and it never lowers coverage of a distinct behavior.
- **Final verification runs on `pnpm release` output,** so the inventory describes the shipped `Safe-Hands-Log.html` and not a dev build. It depends on every other story in this epic and on EPIC-008.
- **First-pass evidence (2026-12-01):** a string-and-rule pass found every distinctive string and rule of both originals present or changed for a recorded reason, and nothing missing yet. The full audit, including the interaction pass, is still owed by the inventory story.
