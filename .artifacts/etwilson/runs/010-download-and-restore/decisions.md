# Decisions: 010-download-and-restore

- The Students screen already had a `role="status"` (StorageStatus), so the new status line is a second one. The existing test using `getByRole('status')` now uses `getAllByRole('status')[0]`; new tests read all status texts.
- RestoreStudent renders the label dialog's form only while open. Both the Add dialog and the restore label dialog contain a "New student label" field, so an always-rendered closed one made label queries ambiguous (tests and e2e). The e2e tests scope to the dialog by name.
- Spec 009's `notices` store is not used for these results; they stay in the screen's local status line as the spec says.
- The download-and-restore e2e tests passed on first run since behavior was built in tasks 1-3 (disclosed to the reviewer).
- The target-size check in `checkScreen` now excludes `input[type=file]` (hidden 1x1 restore input).
- One test in download.test.ts first compared `blob.text()`, which strips the BOM; fixed to decode bytes with `ignoreBOM`. Two commits landed with a failing test before the follow-up fix (a sed mishap and the BOM); both fixed in the next commit.
