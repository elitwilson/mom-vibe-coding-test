# Decisions: 032-illustrated-instructions-app

- Layout engine tests: two test-data slips fixed after reviewer approval, before GREEN committed (a below-callout shift test used anchors too far left to overflow, so a `far2` anchor was added; an above-anchor expectation used the wrong y). No assertion was weakened.
- Quick Start (spec 029) as built has no pictures, so the padded-crop change does not alter it. Its one-page fit is checked at release.
- Screen names: `skills` reuses the existing entry (same state) and gains crop and anchors. `record-saved` already exists at 1280 wide for the Quick Start, so the phone state is `record-saved-phone`. `student-page` and `student-download` are new entries as in the spec, even though `student` and `student-downloaded` have the same setup; the crops and anchors differ.
- Phone tiles advance on click, so setups use `click()` rather than `check()` (check waits for a state that disappears). "Used a skill" is a button in the app, not a checkbox as the spec's table implied.
