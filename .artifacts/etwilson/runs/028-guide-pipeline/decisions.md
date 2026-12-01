
- Scope extension: added one test to `e2e/print.e2e.ts` (not in scope_files) proving `printToPdf`'s new `printBackground` option, since the spec lists no test for it and the reviewer gate needs a RED to drive the change.
- Problem-string format for label conformance (spec leaves it open): `<guide basename>: "<label>" is not on screen "<screen>"` / `names unknown screen "<screen>"` / `names no screen`.
- `<link rel="stylesheet" href="guide.css">` is matched tolerant of self-closing form, because Prettier rewrites it to `... />`.
- The printBackground test's page must not set print-color-adjust:exact, which forces backgrounds on regardless of the option.
