# Decisions

- Every citation in the inventory already resolved when the real-repo test was first run; only Success measures items 1-5 needed editing (items 2-5 to the spec's exact wording).
- Measure 1: the lead instructed it stay "Observed" (spec text said "Needs a human"). The check requires an Observed item to name an e2e file, so the check accepts `scripts/*.test.ts` as well as `e2e/*.e2e.ts`, and measure 1 names the real-repo inventory test by title. Alternative (reverting to Needs a human) was rejected on the lead's instruction.

## Verification run
- Verified commit: 06545f0a9a4743585db2a7180255717c1aa440e6; date 2026-11-30 (clean tree at start and after).
- pnpm release: exit 0 (printed Release folder and Release zip). release SHA-256 69da7ffe2ecd3d1c78bb41d025f7be3d657524a56f88894013fabc81fbad6367
- pnpm type-check: exit 0. pnpm lint: exit 0. pnpm test: exit 0. pnpm test:e2e: exit 0 (208 passed).
- dist/ SHA-256 after test:e2e: 69da7ffe2ecd3d1c78bb41d025f7be3d657524a56f88894013fabc81fbad6367 — identical to the release file; build is byte-reproducible, no fallback needed.
- Verified-against commit: 287845e5fa29581b45fa47d91548028c65c7dfcb; `git diff <hash> HEAD --stat` showed only docs/original-inventory.md.
