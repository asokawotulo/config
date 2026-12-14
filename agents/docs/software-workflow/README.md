# Software workflow

This is a reusable skill setup, not an unattended execution service. Use existing project commands and instructions. For UI checks, derive the steps from the spec and live app instead of requiring prewritten flows. Ask for missing decisions rather than guessing commands or requiring a new setup format.

## Commands

These examples use Pi syntax. See [global skills](../../README.md) for the other providers.

- [`/skill:setup-project`](../../skills/setup-project/SKILL.md) checks project conventions, proposes changes only where needed, and smoke-tests the agreed targets.
- `/skill:grilling <idea>` runs the existing interview directly and ends with decisions.
- `/skill:to-spec` synthesizes those decisions using the project's specification rules.
- `/skill:full-stop <spec reference>` implements, verifies, obtains Council review, publishes an evidenced PR/MR, and stops.

`setup-project`, `to-spec`, and `full-stop` require explicit invocation. `grilling` remains available both through its command and its existing automatic triggers. Completing the interview does not start a spec or implementation. `council` and `file-pr` are reusable helpers within authorized tasks and also have explicit skill commands.

## Project setup

Run `/skill:setup-project` in the target project when you want to check how it is run and verified. It uses [project convention discovery](project-contract.md) and [verification and evidence](verification-contract.md). It reuses existing docs, asks before writing, and creates at most one setup note if there is no suitable home. It reports what it proved and stops.

No completed contract or readiness flags are required. `to-spec` follows the project's specification conventions; `full-stop` discovers documented test and verification procedures. A missing upload method does not prevent authorized local implementation, but it must be resolved before publication. Actual missing permissions or inability to verify are still blockers; metadata must never substitute for observed evidence.

## Completion and permissions

Successful delivery means the specified behavior was verified, Council completed on the candidate, and an open PR/MR contains accessible evidence and review results. It does not mean remote checks passed or the request is merge-ready.

The agent leaves merging to the user. It never enables auto-merge, enters a merge queue, pushes to a protected/default branch, bypasses protection, or delegates these actions. It does not monitor CI or act on later repository review feedback. CI may run normally.

Task state belongs in the project's durable artifact directory, outside disposable checkouts and outside the global skills. Only the task owner updates the canonical run record; delegates use separate output locations. Records are evidence pointers, not a second copy of the spec or the whole conversation.

These instructions are not a security sandbox. Apply repository permissions separately. Long tasks need a live execution environment. Checkpoints support continuation, not automatic process restart. Existing runtime, model, approval, and compaction settings remain unchanged.

## Validation and limits

[Acceptance scenarios](acceptance.md) separate structural tests from behavioral rehearsals and real-project validation. The global setup alone does not prove browser automation, video playback, upload permissions, or reviewer access for an application.

[Sources and notices](SOURCES.md) record the upstream material and local changes. These are locally maintained adaptations, not auto-updating upstream installs.

## Deferred work

- Formal verification. Revisit only after explicit user approval; do not install tools or generate models as part of this workflow.
- CI babysitting and automated repository review-feedback handling.
- Scheduling, automatic restart, and a durable factory queue.
- A real-project trial of interactive verification, evidence capture, and publication.
- Numerical Council cutoffs, weighted scoring, and default review-round budgets. Preserve the existing Council behavior unless the user chooses a policy.
