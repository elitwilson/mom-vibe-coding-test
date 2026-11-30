# Decisions

- Built code matched the spec's assumptions about the spec-004 contract (private read-locked flag was `readonly`; made mutable so a reload failure can lock writing).
- Notifications are coalesced: a commit that changes both students and mode notifies once (mode setter notifies; commit notifies itself only when the mode did not change).
- A listener unsubscribed by an earlier listener during a notification pass is skipped (checked against the live set), in addition to iterating a copy.
- `LogStatusSource` lives in student-log.ts as declared in the spec; the component needs no adapter.
- A `svelte-ignore state_referenced_locally` comment on the one-time read of the `log` prop is intentional (spec: prop read once).
- "opens without listening when window events are null" passed at RED (option ignored before the change); kept as a regression guard.
