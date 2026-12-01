---
id: STR-038
title: Final verification on the release build
epic: EPIC-009
status: specced
priority: medium
created: 2026-12-01
---

## Goal

Make sure the inventory and the success measures describe the app that actually ships, the `pnpm release` output, after every other change in this epic and the guides epic has landed.

---

## Scope

### In
- Run `pnpm release` from a clean tree, then the full gate: `pnpm type-check`, `pnpm lint`, `pnpm test`, `pnpm test:e2e`.
- Re-check every row of `docs/original-inventory.md` against the source the release was built from. Update source locations that moved, and update verdicts for gaps that fix stories closed.
- Re-check the Success measures section: each `observed` measure names a test that exists and passed in this run; each `needs a human` measure names its proxy.
- Confirm the Missing section is empty, or lists only items with a recorded decision to leave them.
- Record the release build it was checked against (commit hash and date) at the top of the inventory.

### Out
- New fixes. A gap found here is reported to the lead as a new story, not fixed in this one.
- Publishing or distributing the release.

---

## Acceptance Criteria

- [ ] `pnpm release` and the full gate pass from a clean tree.
- [ ] Every source location in the inventory exists at the verified commit.
- [ ] No row is marked `missing` without a recorded decision.
- [ ] Every `observed` success measure names an existing, passing test.
- [ ] The inventory names the commit and date it was verified against.

---

## Context & Decisions

- **It verifies the release output, not a dev build,** because the inventory is the owner's evidence about what they will receive.
- **Fix stories drafted from STR-033's Missing section are added to this story's dependencies when they are written.**

---

## Dependencies

- **Depends on:** STR-033, STR-034, STR-035, STR-036, STR-037, STR-039 (fixes from STR-033's Missing section), any further fix stories drafted from STR-033's Missing section, and EPIC-008, because the release build includes the guides
- **Blocks:** none

---

## Notes

- `pnpm release` runs `scripts/release.ts`. It builds the app, captures screenshots, prints the guides and writes `release/Safe Hands Log/` and `release/Safe-Hands-Log.zip`, all git-ignored.
