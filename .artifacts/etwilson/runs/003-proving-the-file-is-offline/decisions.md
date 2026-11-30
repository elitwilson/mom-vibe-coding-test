# Coder decisions (003)

- Adaptations to what 001/002 built: output folder is `dist/` (OUTPUT_DIR); Vitest `unit` project include extended with `scripts/**/*.test.ts`; `tsconfig.node.json` include extended with `scripts/**/*.ts` (type-check covers it; ESLint already covers all files).
- Plugin tests use a temp directory and call `configResolved`/`closeBundle` directly rather than running a full Vite build.
- Negative check, external src: temporary `<img src="https://example.com/x.png">` in index.html made `pnpm build` exit non-zero with `Build output check failed:` and the quoted URL. Reverted.
- Negative check, extra file: temporary `public/extra.txt` made `pnpm build` exit non-zero naming `extra.txt`. Reverted. A throw in `closeBundle` does fail `vite build` in the installed version, so no move to `writeBundle` was needed.
- `pnpm build` on the project as it stands passes; the current Svelte/Tailwind output does not trip the matcher.
- Added `tsconfig.e2e.json` (lib ES2023 + DOM, covering `e2e/` and `playwright.config.ts`), referenced from `tsconfig.json` and appended to the `type-check` script, because the guard's init script touches `document`/`window` and the node tsconfig has no DOM lib. Verified an introduced error in `e2e/support/built-file.ts` is reported by type-check.
- Offline e2e negative check: the offline test passed on first run (behavior pre-existing; regression guard). A literal `fetch("https://example.com/")` in the placeholder is stopped earlier by the build-output check, and the minifier constant-folds string concatenation into the same literal, so the verification used `fetch(atob('aHR0cHM6Ly9leGFtcGxlLmNvbS8='))`. That evades the regex, builds, and makes `pnpm test:e2e` fail with `CSP violations: https://example.com/` (the CSP blocks it before it becomes a request). Reverted.
- The no-CSP fixture includes a data: image so the guard test proves data: URLs are not recorded.
- STR-001's CSP needed no change.
