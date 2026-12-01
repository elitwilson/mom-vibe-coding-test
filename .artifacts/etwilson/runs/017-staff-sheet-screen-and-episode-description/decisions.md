# Decisions: 017-staff-sheet-screen-and-episode-description

- The e2e tests passed on arrival (behavior already built by the earlier tasks). Sent to the reviewer as a regression guard, not bent.
- Reviewer's e2e run flagged a 30s timeout at 390px on clicking the Student page "Staff recording sheet" link. Re-run alone 3 times: 2 of 2 passed each time (about 0.8s). The machine load average was about 61 at the time; concluded it was slowness, not a product defect.
- The Enter-in-setting-field component test is structural (the field is outside any form), because jsdom does no implicit submission.
- The branch name carries date suffix 20261201; the lead's prompt did not state it, and it matched the actual checkout.
