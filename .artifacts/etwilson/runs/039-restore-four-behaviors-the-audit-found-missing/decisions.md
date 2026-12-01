# Decisions

- The story's example "Mon, Nov 28, 2026" is wrong: Nov 28, 2026 is a Saturday. Tests use `Sat, Nov 28, 2026, 10:15 AM`.
- Download-note tests pin the exact note text as a literal rather than importing `DOWNLOAD_CONTENTS_NOTE`, so they fail before the constant exists and assert the contract.
- The ReportPaperControls bindable-help test uses accessor props (plain variable); the DOM does not re-render from a non-reactive parent, so it asserts the written-back value only.
- The new download note makes the delete-student dialog taller, which made the Illustrated Instructions "delete-student-dialog" figure overflow its page (release label/layout check failed). Fixed within this spec by shortening the page's help-aside and callout wording (no layout/CSS change). The guide's "Download a copy" callout also quoted the old note; reworded to match the new contents.
- The inventory's note row keeps the original's quoted text and records that the rebuild's note also names the episode description.
