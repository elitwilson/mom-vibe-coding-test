
# Coder decisions (002)

- Two Vitest projects (unit/Node, component/jsdom) split by the `.svelte.test.ts` suffix, as specified. Runes modules (`*.svelte.ts`/`*.svelte.js`) are also banned from domain imports.
- tsconfig.node.json include was extended (vitest.config.ts, tests/**/*.ts) in the layering task rather than the later type-check task, because oxc could not load a tsconfig for files under `tests/` without it.
- Negative checks (all reverted): expected heading "Safe Hands Logs" fails the component test; `import { onMount } from 'svelte'` in example.ts makes `pnpm lint` report `no-restricted-imports` with "Layering rule", and removing it restores a passing lint. The `sum` expected-value check was not separately run; the unit test uses plain toBe assertions.
- Prettier reformatted tests/config files; eslint.config.js override added verbatim from the spec.
