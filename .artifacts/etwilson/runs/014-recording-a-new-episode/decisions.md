# Decisions: 014-recording-a-new-episode

- Step indicator names are "Setting", "Just before", "Outcome" (the spec leaves them open).
- Choice-group selection is handled on the radio's `click`, not `change`: a browser fires click before change, and the advance re-renders the phone step in between, which would drop the change and lose the choice. Click also fires for arrow-key selection, so the arrow-key rule still applies.
- Tile outline is an inset ring (`inset-ring-*`) instead of a border: with a border the full-size input measured 42px and failed the 44px check.
- `resetForm` does not explicitly close the skill dialog. The dialog is modal, so Save and Clear cannot be pressed while it is open; there is nothing to close.
- Existing e2e tests (`students`, `delete-student`, `download-and-restore`) matched the student link by substring name and became ambiguous once each row gained "Record an episode for <label>". They were changed to `exact: true`, and the "one link" count in `download-and-restore` now counts the row's Record link. These files are outside the spec's listed scope but the change is required by the specified aria-label.
- The existing StudentsScreen unit test that read each row's single link now picks the student link by href, for the same reason.
- Done recording is a secondary `Button href` (44px tall).
- No extra vertical spacing was needed to meet the 390x664 no-scroll measure, including step 1 after a save.
- `Clock`-injected `now` is the only new RecordScreen prop beyond the spec's contract; `router` and `notices` are accepted but unused until the guard and edit stories.
- Gate order slip on the e2e and docs task: the e2e tests were written after the screen already existed, so there was no RED run or pre-implementation review for them. The unit-level tasks all followed RED, review, GREEN. The e2e tests added no production code; the only production change made while running them was the tile inset ring (see above).
