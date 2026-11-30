# Lead process notes

Running notes for the final report: where the process helped, where it got in the way.

- **No team/task tools in this harness.** `/auto-plan` and `/execute` say "create an agent team" and "create tasks in the shared task list"; this session has no TeamCreate/TaskCreate tools — the session has one implicit team. Agents were spawned by name directly; task-list steps were skipped.
- **Shutdown protocol frame.** Sending `shutdown_request` as a JSON string is rejected; it must go as a structured object. Minor, but a skill that says "ask each teammate to shut down via SendMessage" doesn't say how.
- **Auto-plan context briefs.** The skill says to paste each story's full contents into the architect prompt. I passed product/epic context inline and the story by path ("read in full first") to avoid tripling the story text through the lead's context. Same information, one indirection.
- **Epic + stories drafting went fast** with one subagent holding both sessions; the interviewer surfaced real decisions (build-check placement, lint-enforced layering, file name) rather than padding.
