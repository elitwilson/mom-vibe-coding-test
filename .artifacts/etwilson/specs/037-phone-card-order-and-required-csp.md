---
number: 037
story: STR-036
status: complete
completed: 2026-12-01
created: 2026-11-30
base_branch: main
depends_on: []
scope_files:
  - src/lib/components/ResponsiveList.svelte
  - src/lib/components/ResponsiveList.svelte.test.ts
  - src/lib/screens/StudentsScreen.svelte
  - e2e/layout.e2e.ts
  - build/single-file.ts
  - build/single-file.test.ts
  - scripts/build-output-check.ts
  - scripts/build-output-check.test.ts
  - vitest.config.ts
  - docs/ui.md
  - CLAUDE.md
---

# Feature: Phone card order and a required CSP

## Summary
Two small, unrelated fixes. (1) At phone width, a student card on the Students screen reads label, then the at-a-glance facts (episode count, last episode), then the Record / Report / More actions. Today the facts sit below the actions and read as an afterthought. (2) `pnpm build` fails, with a clear message, if the built `dist/Safe-Hands-Log.html` lacks the Content-Security-Policy meta or carries a policy that differs from the one the build injects. `cspPlugin` also stops skipping silently when its `<meta charset>` anchor is missing, and throws. The CSP is one of three layers proving "no network requests", so losing it must not ship unnoticed.

---

## Requirements

**Phone cards**
- At phone width (below the 48rem `WIDE_QUERY` breakpoint), each card in a `ResponsiveList` shows, in DOM and visual order: the primary label, then the column details (header + cell pairs), then the actions.
- On the Students screen at 390px, each card reads: student label, "Episodes" with its count, "Last episode" with its date (or "No episodes yet"), then "Record an episode" (full width), then "Report" and "More" sharing a line. Spec 023's action arrangement is otherwise unchanged.
- At 1280px (wide), the Students table and every other `ResponsiveList` table are unchanged.
- The screen checks (axe, no horizontal overflow, 44px targets) still pass for the Students and Student screens at 390px and 1280px.

**CSP**
- `pnpm build` fails when the built HTML has no Content-Security-Policy meta in its document head, and the failure message says the CSP meta is missing from `Safe-Hands-Log.html`.
- `pnpm build` fails when the head's CSP meta carries a `content` value not exactly equal to `CONTENT_SECURITY_POLICY`, and the failure message says the policy differs and quotes what was found.
- A CSP meta that appears only inside inlined script (for example the printable copy's HTML template string in the bundle) does not count as the page's CSP and never satisfies the check.
- `cspPlugin`'s HTML transform throws an error naming the missing `<meta charset>` anchor when the HTML has none, rather than returning the HTML unchanged.
- `pnpm build` passes on the current source.

---

## Scope

### In Scope
- Reordering the phone-width card layout in `ResponsiveList.svelte` (label, details, actions).
- Updating the existing component test and the 390px layout e2e to pin the new order.
- A pure CSP-check function in `scripts/build-output-check.ts`, wired into the existing `closeBundle` problem list.
- Making `cspPlugin` throw when no `<meta charset>` is found, with a unit test.

### Out of Scope
- Any other change to the student card or table (content, actions, styling beyond the reorder).
- Changing the CSP policy itself.
- The wide-viewport table layout.
- Checking CSP metas in generated printable copies (already covered by `printable-report` tests).

---

## Technical Approach

- **Entry points / interfaces:** `ResponsiveList.svelte` (narrow branch); `cspPlugin()` in `build/single-file.ts`; `buildOutputCheck()` in `scripts/build-output-check.ts` (already wired in `vite.config.ts`; no change needed there).

- **Card order — `ResponsiveList.svelte`:** in the `{:else}` (narrow) branch, restructure each `<li>` so its children are, in order: the primary block (`min-w-0 break-words text-lg font-semibold`), the `<dl>` of column details, then the actions row (`flex flex-wrap gap-2`). Drop the inner wrapper `div` that currently groups label + actions. The `<li>` keeps `flex flex-col rounded-lg border border-border bg-surface p-4` with `gap-3` (the spacing that separated label from actions today). The `<dl>` keeps `flex flex-col gap-1 text-base`. The wide branch is untouched. `StudentsScreen.svelte` should need no change; touch it only if the `directActions` comment ("where it is the row's first line of actions") needs rewording to stay accurate — it remains accurate (Record is still the first line *of actions*), so a change is not expected.

- **Card order applies to the shared primitive, so the Student screen's episode cards also become When → details → Edit.** This is deliberate: `ResponsiveList` is the app's one record-card component, and the brief's "label and enough at a glance" reasoning applies to every card. An opt-in prop for a single consumer would split the card anatomy in two. Recorded as an assumption below.

- **CSP check — `scripts/build-output-check.ts`:**
  - Import `CONTENT_SECURITY_POLICY` from `../build/single-file.ts`.
  - Exposed contract (new export):
    ```ts
    export function checkContentSecurityPolicy(html: string): string[];
    ```
    Returns `[]` when valid, otherwise exactly one problem string.
  - Algorithm: take the portion of `html` before the first `<script` (case-insensitive; the whole string if there is none). In that portion, find the first `<meta …>` tag whose `http-equiv` attribute is `Content-Security-Policy` (case-insensitive, either quote style). A CSP meta only governs content that follows it, so a policy that appears after the first script is not protecting the page — and this also excludes the printable copy's template string (`<meta http-equiv="Content-Security-Policy" content="${…}">`), which lives inside the inlined bundle.
    - None found → `Missing Content-Security-Policy meta in Safe-Hands-Log.html (it must appear in the head before any script)`.
    - Found, but its `content` attribute value (raw, no entity decoding) `!== CONTENT_SECURITY_POLICY` (including a missing `content`) → `Content-Security-Policy in Safe-Hands-Log.html differs from the policy the build injects. Found: <value, trimmed to MAX_MATCH_LENGTH>`.
  - Use `BUILT_FILE_NAME` for the file name in messages.
  - In `closeBundle`, inside the existing `if (files.includes(BUILT_FILE_NAME))` block, push `...checkContentSecurityPolicy(html)` onto `problems`. The existing `Build output check failed:\n…` throw then carries it.

- **Loud anchor — `build/single-file.ts`:** in `cspPlugin().transformIndexHtml`, test the charset regex first; if it does not match, `throw new Error('cspPlugin: no <meta charset> tag found in index.html to anchor the Content-Security-Policy meta')`. Otherwise insert as today. Export nothing new; tests call `transformIndexHtml` via the plugin object (it is a plain function, so cast as `(html: string) => string`, the same way the existing plugin test casts `closeBundle`).

- **Key design decisions:**
  - Exact string comparison against the exported constant, not a semantic parse of directives: the plugin inserts the literal unescaped (see its comment), so any drift — reordering, escaping, edits — is worth a failed build and a human look.
  - The check reads the file from disk in `closeBundle`, like the existing checks, so it sees exactly what ships.

---

## Success Criteria

- [ ] `ResponsiveList` narrow-viewport component test: in the first list item, the primary link precedes the `<dl>`, and the `<dl>` precedes the actions (`compareDocumentPosition` FOLLOWING for each pair). The existing test "puts a phone row's actions in the label's block, before the details" is replaced by this one, not kept alongside it.
- [ ] `e2e/layout.e2e.ts` 390px card test (the long-label test, extended, not a new parallel describe): the "0 episodes" text and the "No episodes yet" text each sit at or below the label's bottom edge and at or above the Record link's top edge; Record still spans the row; Report and More still share a line; no horizontal overflow.
- [ ] The existing Students/Student screen checks (`home-students`, `student-episodes`, at 390 and 1280) still pass.
- [ ] `checkContentSecurityPolicy` returns `[]` for HTML whose head contains `<meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}" />` before the first `<script`.
- [ ] `checkContentSecurityPolicy` returns one problem matching `/Missing Content-Security-Policy meta/` for HTML with no CSP meta.
- [ ] `checkContentSecurityPolicy` returns the missing problem when the only CSP meta appears after the first `<script` (e.g. inside a script's template string) — this pins that the printable template does not satisfy the check.
- [ ] `checkContentSecurityPolicy` returns one problem matching `/differs from the policy the build injects/` that includes the found value, for a head CSP meta with `content="default-src *"`.
- [ ] The `buildOutputCheck` plugin test: a built file with external-free HTML but no CSP meta makes `closeBundle` throw `/^Build output check failed:[\s\S]*Content-Security-Policy/`. Existing plugin tests that write a "clean" built file (`'<p>Safe Hands Log</p>'`, `'<p>ok</p>'`) are updated to include a valid CSP meta so they keep testing what their names say.
- [ ] `cspPlugin().transformIndexHtml` throws `/meta charset/` for `'<html><head><title>x</title></head></html>'`.
- [ ] `cspPlugin().transformIndexHtml` on `'<head><meta charset="UTF-8" /></head>'` returns HTML containing `<meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}" />` after the charset meta, and passing that output to `checkContentSecurityPolicy` returns `[]` (proves injector and checker agree).
- [ ] `pnpm build`, `pnpm test`, `pnpm type-check`, `pnpm lint` and `pnpm test:e2e` pass.

---

## Tasks

- [ ] **CSP check function and plugin wiring:** Add `checkContentSecurityPolicy` to `scripts/build-output-check.ts` and push its problems in `closeBundle`. Tests in `scripts/build-output-check.test.ts`: a new `describe('checkContentSecurityPolicy')` block for the pure-function cases, one new case in the existing `buildOutputCheck plugin` block, and update the plugin block's clean-file fixtures to carry a valid CSP meta (a small helper building `<head><meta charset="utf-8"><meta http-equiv=… content="${CONTENT_SECURITY_POLICY}" /></head>` keeps this tidy). Fully tested before the next task.
- [ ] **Loud `cspPlugin` anchor:** Throw in `transformIndexHtml` when no `<meta charset>` matches. New test file `build/single-file.test.ts` (none exists) with the two `cspPlugin` cases above. `vitest.config.ts`'s `unit` project includes only `src/`, `tests/` and `scripts/`, so add `'build/**/*.test.ts'` to its `include`, then confirm the new test runs under `pnpm test`. Then run `pnpm build` to confirm the current source still passes.
- [ ] **Phone card order:** Restructure the narrow branch of `ResponsiveList.svelte`; replace the component-order test in `ResponsiveList.svelte.test.ts`; extend the 390px long-label test in `e2e/layout.e2e.ts` (rename its title to describe the full order, e.g. "a long student label wraps above its episode facts, then a full-width Record action, then Report and More on one line").
- [ ] **Docs:** In `docs/ui.md`, extend the `ResponsiveList` row to state the phone card order (label, details, actions). In `CLAUDE.md`'s Build command entry, add that `pnpm build` also fails if the built file lacks the build's CSP meta. Run the full gate (`pnpm lint`, `pnpm type-check`, `pnpm test`, `pnpm build`, `pnpm test:e2e`).

---

## Considerations

- **The bundle contains a second CSP meta string.** `src/lib/domain/printable-report.ts` builds the printable copy's HTML with `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${…}">`, and that template is inlined into `dist/Safe-Hands-Log.html` (at roughly byte 90k today, after the first `<script` at ~514). A naive "find any CSP meta" regex passes even if the real one is gone, and a naive "first CSP meta" works only by accident of ordering. Scope the search to before the first `<script`.
- **The charset regex in `cspPlugin` is non-global and runs at `transformIndexHtml` time, before scripts are inlined,** so it only ever sees `index.html`'s own `<meta charset>`. Do not make it global.
- **Throwing inside `transformIndexHtml` fails the Vite build,** which is the intended loud failure; no `this.error` context is available in that hook form.
- **Episode cards on the Student screen change order too** (When, then the three details, then Edit). The `student-episodes` screen check at 390px covers it; no Student-screen e2e asserts the old order. If the guide screenshots include a phone-width Student or Students screen, the next `pnpm release` recaptures them; no guide edits expected (`e2e/support/screens.ts` captures `students` and `student` at 1280 today).
- Card spacing: with the inner wrapper gone, use `gap-3` on the `<li>` so label → details → actions spacing matches today's label → actions spacing.
- Do not cite spec/story numbers in test names or comments.

**Assumptions (record in `decisions.md`):**
- The reorder is made in `ResponsiveList` for all phone cards rather than behind a Students-only prop — one card anatomy, conventional card order; the story's Out-of-scope concerns the student card/table contents, which this does not otherwise touch.
- The CSP check compares the raw `content` attribute exactly; an HTML-escaped but equivalent policy fails the build by design.
