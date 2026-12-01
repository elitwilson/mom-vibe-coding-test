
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

## Task: Layout glue and styles

## Verdict: FLAGGED

**Gate order:** RED confirmed. layOutIllustrations is the earlier declared throwing stub (8/8 e2e fail), and guide.css has no illustrated rules (3/3 stylesheet tests fail). No glue or CSS implementation is present. screens.ts changes are test-support edits (see below).
**Test command run:** `pnpm exec playwright test e2e/guide-screens.e2e.ts -g "illustration layout"` (8 failed) and `pnpm exec vitest run tests/guide-stylesheet.test.ts -t "illustrated pages"` (3 failed), CI=true, both scoped
**Scope issues:** none (all three files are in scope_files)
**Coverage gaps:** none. Valid figure with measured arrow tips inside anchors, rerun without duplicate svg, the five glue failures naming page/screen/anchor, overflowing page, and the CSS rules (page size/break, visually-hidden, primary borders/stroke) are covered. Contrast and page-count checks belong to the print wiring in the release spec, not this task's tests.
**Other findings:**
1. e2e/support/screens.ts renames the screen entries back to `student` and `student-downloaded` (removing `student-page` and `student-download`), and the pictured-table test follows. The previous review flagged exactly this: the spec's markup, marks and criteria use `student-page` and `student-download`, and no key collision licenses the rename. The request does not mention it. Either restore the spec names or record the lead's approval in decisions.md before the guide markup is written against these names.
2. `skills` crop narrowed from paragraph + form to the form alone. The reasoning is sound (a 1008 px crop shown at 4.1 in is scale 0.39, under the 0.6 floor), but it departs from the spec table and the intro-paragraph is no longer in the picture. Record it in decisions.md and tell the lead; no test change needed.

Update (coder message): the lead approved reusing the existing `student` and `student-downloaded` entries when the pictured state matches, so finding 1 above is resolved. The union-crop case is the `students-list` test in 'screen capture'. Guide figures must use `student` and `student-downloaded` as their `data-screen`.

## Task: Six pages (guide structure test)

## Verdict: APPROVED

**Gate order:** RED confirmed (9 failed, 2 passed; only tests/illustrated-instructions.test.ts untracked, no guide or production edits)
**Test command run:** `pnpm exec vitest run tests/illustrated-instructions.test.ts` (CI=true) - non-zero, scoped
**Scope issues:** none
**Coverage gaps:** none. Six titles in order, per-page kicker/intro/footnote/figure-with-callout, img src = screenshots/<figure screen>.png and no other images, callout anchor/side/parent, no script or coordinates, and all seven carried passages verbatim are covered. Label conformance, anchors and layout are covered by the e2e and release runs.
**Note:** two tests pass vacuously on the empty guide (no-script, figure/img count), and the per-page it.each rows do not exist until sections exist. The titles test is the RED gate for the structure rows. The coder already disclosed this; once the guide is written, confirm the per-page rows appear (6 rows) in the GREEN run.

## Task: Arrow crossing check (lead-requested follow-up)

## Verdict: APPROVED

**Gate order:** RED confirmed (1 failed: expected [] to have length 1; 2 accept-cases pass vacuously by design). Only change to production file is the declared type-only addition of `end` to FigureGeometry callouts; no logic.
**Test command run:** `pnpm exec vitest run scripts/illustration-layout.test.ts -t "arrows that run across other elements"` (CI=true) - non-zero, scoped
**Scope issues:** none (both files in scope_files; spec itself is already marked complete, so this is a post-spec follow-up requested by the lead)
**Coverage gaps:** none. Crossing reported once naming page, screen, arrow anchor and crossed anchor; clear arrow accepted; containing/contained anchors not flagged.
**Note:** the containment accept-case passes today and only guards against false positives. The geometry keeps the crossed anchor level with the arrow, so a segment that grazes a corner is not exercised; fine given the spec.

## Task: Re-lay the figures whose arrows crossed controls (lead-requested follow-up)

## Verdict: APPROVED

**Gate order:** RED confirmed (2 failed / 10 passed: `student` anchors and the missing `student-actions` entry). The coder also reports the release run failing with 4 arrow-crossing problems, which is the real RED for the layout; I did not re-run the release. No production files touched (only e2e/guide-screens.e2e.ts).
**Test command run:** `pnpm exec playwright test e2e/guide-screens.e2e.ts -g "Illustrated Instructions screens"` (CI=true) - non-zero, scoped
**Scope issues:** none
**Coverage gaps:** none for the e2e change. It only pins config; behavior is proven by the generic anchor loop and the release layout check.
**Notes:** (1) The new `student-actions` entry and the dropped `report`/`skills` anchors depart from the spec's page 2 table; record in decisions.md. (2) The page 2 text still names Report and Skills as on-screen labels, so those marks must keep resolving to a screen that shows them, since label conformance must still pass. (3) Page 6's callout moving to `below` and page 3's `setting-step` anchor change are only checked by the release run.
