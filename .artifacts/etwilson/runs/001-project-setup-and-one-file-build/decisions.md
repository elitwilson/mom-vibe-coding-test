# Decisions: 001-project-setup-and-one-file-build

## Process
- The spec has no test runner (Vitest arrives later), so there was no RED test to send to the reviewer. Each task was verified by running commands and inspecting output, as the spec directs. No review requests were sent and no reviewer verdicts exist for this run. Flagging for the lead.

## Assumptions carried from the spec
- Node 24 over 26; `connect-src 'none'`; rename via build hook; CSP injected at build time only.

## Deviations and findings
- `renameOutputPlugin` needs `enforce: 'post'`. `vite-plugin-singlefile` has `enforce: 'post'`, so a plugin without it runs earlier regardless of array order and saw the un-inlined chunks (build failed on the one-file assertion).
- `cspPlugin` inserts the meta by string replacement rather than the `HtmlTagDescriptor` form. The descriptor form HTML-escapes the quotes in the policy (`&#39;`), and singlefile's CSP check then mis-parsed it and warned that inline script/style was blocked. String insertion keeps the literal verbatim and silences the warning.
- Added `build.modulePreload: false`. Without it the Vite modulepreload polyfill was still inlined into the script.
- The inlined `<script type="module" crossorigin>` and `<style rel="stylesheet" crossorigin>` keep a harmless `crossorigin` attribute; the page renders fine over `file://`.
- `@types/node` was added (needed by `tsconfig.node.json` `types: ["node"]`); it installed as 26.x.
- Prettier choices: `singleQuote: true`, `printWidth: 100`.
- Shell note: `nvm use` could not be sourced in the sandboxed shell, so commands ran with `PATH` pointing at the Node 24.22.3 bin directory. Same Node, nvm default untouched.

## Manual checks (all passed)
- `pnpm type-check` exits 0; injected `const n: number = 'x'` in `src/main.ts` and in `Placeholder.svelte` each exit 1; reverted.
- `pnpm build` yields only `dist/Safe-Hands-Log.html`; no `<script src>`, no `<link>` stylesheet/modulepreload; inline minified script; inline style containing `.text-4xl`; CSP meta present with the exact literal and absent from `index.html`.
- Headless Chrome over `file://` renders `<h1>Safe Hands Log</h1>` with no CSP violations logged. `.font-bold` resolves to the bold weight token (700).
- Dev server serves the placeholder, and `index.html` served by dev has no CSP.
- `pnpm lint` exits 0; a collapsed-indentation `.svelte` file exits 1; an unused variable in a `.ts` file is reported by ESLint; reverted.
