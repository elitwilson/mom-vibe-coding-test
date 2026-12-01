# Decisions

- Every citation in the inventory already resolved when the real-repo test was first run; only Success measures items 1-5 needed editing (items 2-5 to the spec's exact wording).
- Measure 1: the lead instructed it stay "Observed" (spec text said "Needs a human"). The check requires an Observed item to name an e2e file, so the check accepts `scripts/*.test.ts` as well as `e2e/*.e2e.ts`, and measure 1 names the real-repo inventory test by title. Alternative (reverting to Needs a human) was rejected on the lead's instruction.
