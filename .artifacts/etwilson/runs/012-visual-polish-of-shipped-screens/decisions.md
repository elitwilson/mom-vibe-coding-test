
## Coder notes
- danger / danger-soft passes AA as a text pair, so the hover stays hover:bg-danger-soft (no fallback to surface-muted).
- The e2e layout tests and the delete-dialog confirm test are regression guards over already-implemented behavior; they passed on first run by design.
- Icon `more` is special-cased in Icon.svelte (three filled circles); other icons stay stroked paths.
- Header alignment is asserted structurally in the component test (jsdom cannot measure) and by bounding box in e2e.
