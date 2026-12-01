
## Task: Pure layout engine

## Verdict: APPROVED

**Gate order:** RED confirmed (27/27 fail against throwing stubs; the only production file is the declared scaffolding scripts/illustration-layout.ts, stubs only, no logic)
**Test command run:** `pnpm exec vitest run scripts/illustration-layout.test.ts` (CI=true) - failed, scoped
**Scope issues:** none
**Coverage gaps:** none. Every unit-test bullet in the spec is covered: layoutFigure (right centring/flush/line, 8px stacking in anchor order, above band + bottom-alignment, below shift-left, line endpoints on edges, figure height, input order), anchorFractions, boxWithin tolerance, illustrationProblems (valid, callout overlap, callout over image, block outside page, tip 3px out, scale 0.55, low-contrast stroke), contrastWithWhite. Extras (callout outside figure, block overlap, tip within 2px accepted) are distinct behaviors from the spec's read-back list. Note: all geometry is assumed to share one coordinate space, which matches the spec's "measured page geometry".

## Task: Screen list and capture

## Verdict: FLAGGED

**Gate order:** RED confirmed (15 failed / 4 passed; the 4 passes are the pre-existing Quick Start state tests; stubs in e2e/support/illustrations.ts are the declared scaffolding; screens.ts untouched)
**Test command run:** `pnpm exec playwright test e2e/guide-screens.e2e.ts` (CI=true) - exit non-zero, scoped to the file
**Scope issues:** none (guide-screens.e2e.ts, illustrations.ts are in scope_files)
**Coverage gaps:**
1. Union crop is not proven. The padding test uses `add-student-dialog` (single element), but the spec requires the crop to be the union of every element `crop(page)` matches. Add a case on a multi-match crop (e.g. `students-list`: main + menu, or `skills`) asserting the rect covers all matches plus 8 px.
**Other findings:**
2. Entry naming deviates from the spec's contract without a key collision. The spec's page markup, marks and success criteria use `student-page` and `student-download` as screen names; the coder proposes `student` and `student-downloaded`. Only `skills` (state matches, reuse) and `record-saved` (state differs, rename) collide per the spec's sibling rule. Use the spec names (`student-page`, `student-download`), or get the lead to approve the rename in decisions.md, since the guide markup and later wording tests depend on these names. `record-saved-phone` rename is licensed by the collision rule.
3. The per-entry "pictured" table test asserts config values (hash/width/keys) rather than behavior; acceptable as a contract pin, since the generic loop proves behavior. Not flagged further.
