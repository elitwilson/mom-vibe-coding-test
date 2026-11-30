# QA Review — 007-visual-identity-and-shared-components (2026-11-30)

All 36 listed files read in full (existing and new blocks).

## Duplicate coverage

- `StudentScreen` — "puts the Download log for Excel button after Skills in the management area" vs "lists Skills, Download log for Excel and Delete student in that order in the management area" (both in `src/lib/screens/StudentScreen.svelte.test.ts`). The second asserts the exact ordered list `['Skills', 'Download log for Excel (.csv)', 'Delete student']`, which already proves Download follows Skills; the first is dead weight.

## Pointless / incorrect tests

- "has room in the action area for two buttons and a More menu" (`src/lib/components/ResponsiveList.svelte.test.ts`): the test mounts three buttons itself via a custom snippet and asserts three buttons exist. It makes no layout or space assertion (jsdom has none), so it only proves the test's own setup and contradicts its title.
- "names the missing token when one is absent" (`tests/theme-contrast.test.ts`): exercises the test file's own `token()` helper with a fake name, not any project code.
