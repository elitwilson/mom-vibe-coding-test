
## Task: Footer opt-in

## Verdict: APPROVED

**Gate order:** RED confirmed (1 failed: GUIDES lacks the FAQ footer; only scripts/release-check.test.ts modified)
**Test command run:** `pnpm vitest run scripts/release-check.test.ts -t "running footer"` (CI=true) - non-zero, scoped
**Scope issues:** none
**Coverage gaps:** none. Exactly the Teacher Guide and the FAQ carry a footer with the pinned strings.

## Task: FAQ structure test

## Verdict: APPROVED

**Gate order:** RED confirmed (11 failed / 4 passed; only tests/faq.test.ts added, guide HTML and CSS untouched)
**Test command run:** `pnpm vitest run tests/faq.test.ts` (CI=true) - non-zero, scoped
**Scope issues:** none
**Coverage gaps:** none against the success criteria: h1/subtitle/six questions in order, body class guide-faq, six kept literals, example filename computed from `studentCsvFilename`, the four retired phrases, first answer (download mark, later restore mark, "asks before it replaces anything"), and the pinned 10 marks with match mode and screen in order.
**Notes:** the four retired-phrase cases pass vacuously on the placeholder, as the coder disclosed (guards, not bent tests). The first-answer test walks `h2.nextElementSibling` siblings, so the answer's paragraphs must be direct siblings of the h2 (no wrapping `<section>`); the coder must write the HTML that way or adjust that test deliberately. Bold file/folder names are not asserted; spec-permitted.
