# QA Review — 028-guide-pipeline (six-spec guides run, 2026-11-30)

Files read in full: e2e/guide-labels.e2e.ts, e2e/guide-screens.e2e.ts (screen-list, capture, layout and walkthrough blocks skimmed by title and body where large), e2e/print.e2e.ts, e2e/quick-start-walkthrough.e2e.ts, e2e/release/guides.release.ts, e2e/teacher-guide.e2e.ts, scripts/illustration-layout.test.ts, scripts/release-check.test.ts, tests/faq.test.ts, tests/guide-stylesheet.test.ts, tests/illustrated-instructions.test.ts.

## Duplicate coverage

1. `illustrationProblems > arrows that run across other elements > it('accepts an arrow into an anchor that contains or is contained by another anchor')` vs `illustrationProblems > it('reports nothing for valid geometry')` (both in scripts/illustration-layout.test.ts). The first calls `illustrationProblems([validPage()])` and expects `[]`, the same call and assertion as the second. validPage already nests `skill` inside `save`, so the extra `Object.keys` check only pins fixture shape. Either drop it or give it a fixture that differs from validPage.

2. `Teacher Guide > it('the printed Teacher Guide carries the running footer on every page')` (e2e/teacher-guide.e2e.ts) vs `it('prints every guide to a letter PDF')` (e2e/release/guides.release.ts). The release test prints the Teacher Guide and runs `footerProblems` with the same footer string (`guide.footer`). The e2e test does the same on the same file. Moderate confidence, since the release test runs in a separate build-time project. Keep if the regular e2e suite must stand alone.

## Pointless / incorrect tests

None.
