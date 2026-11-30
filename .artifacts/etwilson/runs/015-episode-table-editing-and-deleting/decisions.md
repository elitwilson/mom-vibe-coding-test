# Decisions

- The built RecordScreen matched the spec's stated names; the only change was that `router` and `notices` are now destructured (they were declared but unused).
- Task 1: the h1 and focus assertions for the edit screen were deferred to the edit-mode task because the heading comes from RecordScreen's edit mode.
- `StudentScreen` passes the episode table as implicit children: the lint rule `svelte/no-useless-children-snippet` rejects an explicit `{#snippet children()}`.
- The Delete episode button is wrapped in a `<div>` so it does not stretch across the page's flex column.
- The e2e file passed on arrival (behavior already built); sent to the reviewer regardless.
