# Decisions

- Card reorder applied in ResponsiveList for all phone cards (one card anatomy), per spec assumption.
- CSP check compares the raw content attribute exactly; an HTML-escaped equivalent fails by design.
- A test fixture originally used a single-quoted content attribute; the policy contains single quotes, so the fixture was invalid HTML and was corrected to a double-quoted content with a single-quoted http-equiv.
- Commit order slip: the first Phone card order commit briefly included docs; split back into separate Task commits before finishing.
