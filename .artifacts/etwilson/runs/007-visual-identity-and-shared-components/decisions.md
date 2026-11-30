# Decisions — 007-visual-identity-and-shared-components

- `@testing-library/user-event` is not installed; component tests use `fireEvent` (no new dependency).
- Dialog "opener left the document" test asserts the removed opener's `focus()` is not called, rather than that `document.body` has focus: jsdom does not blur content of a closed dialog, so activeElement stays inside it. The behaviour under test is the same (restore skipped).
- MenuButton item selection (Enter/Space) is handled on keydown with preventDefault so the browser's follow-up click does not select twice or reopen the menu from the trigger.
- Outside-click uses a window `click` listener that ignores clicks inside the component root.
