
## Footer mechanism
The Teacher Guide's built mechanism matches its declared contract (shared `@page` font rule, named page with `margin: 0.5in 0.5in 0.75in`, `body.guide-*` class, `GuideSource.footer`). The FAQ opts in identically; the only addition is the explicit bottom margin repeated in `@page faq`, as in the Teacher Guide's rule. No difference from the spec.

## Built labels
"Save printable copy" matches the built `SAVE_COPY_LABEL`; label conformance passes for all ten marks. Marks carry `data-screen` on the mark itself, and each answer's paragraphs are direct siblings of its h2. No new CSS beyond the `faq` page was needed (`.guide-subtitle`, h2 and `<strong>` steps already suffice).
