# Verification and evidence

## Run a check

Use existing project instructions and test commands. Project setup gives the agent commands, entry points, test data, and limits. Choose checks at run time from the spec's acceptance criteria and the affected behavior. No prewritten UI flows or selectors are required.

- **Prepare:** non-production configuration, seeded accounts/data, authentication references, fixtures, and allowed side effects.
- **Start:** exact commands, migrations/seed steps, readiness, and how this instance is isolated by port, profile, data directory, or other owned resources.
- **Doctor:** check ownership, dependencies, authentication, and the application build/revision. A responding stale server is not proof about the candidate.
- **Drive and assert:** inspect the live UI, locate the relevant controls, and choose the actions needed to check the expected result. Assert the outcome and any relevant side effect. A screenshot of a success message does not prove that the right data was saved.
- **Capture:** relevant screenshots or a short video, action/result coverage, logs and output artifacts, and permitted file types/sizes. Inspect for secrets and personal data before upload. Label any redaction.
- **Publish:** the approved uploader, target project, access checks, and retention expectations. Local paths and chat attachments are not PR/MR evidence URLs.
- **Cleanup:** stop only owned resources, including after failed attempts. Keep proof artifacts outside disposable state. Never kill processes by name or delete evidence as cleanup.

For authorized interactive UI checks in T3 Code, use Browser Preview for web and the Device panel with `agent-device` for native mobile. Use their snapshots, input, and capture tools directly. Keep running the project's existing automated checks. If the native tools are unavailable, use an existing approved runner or report the blocker. Add a driver or flow script only if separately requested.

If parallel instances cannot be isolated, state the exclusive-use constraint and do not drive a shared user session concurrently.

## Baseline and candidate

Capture the relevant before scenarios at the recorded base before editing. Preserve baseline failures, including the reported bug, rather than demanding a green baseline. For a new feature, the baseline may show the missing capability. Never recreate the before image from memory after implementing.

Check every affected acceptance criterion on the candidate. For before/after comparisons, repeat the same behavioral check with comparable data and settings; controls can differ if the UI changed. Record the fixture, relevant viewport or device settings, application build, and code revision. Use nonvisual evidence when there is no meaningful visible result, and record why.

Before Council, commit only the task's candidate changes so isolated reviewers can inspect the actual candidate. Account for untracked implementation files. Tests, media, and review must cover the same candidate; a later code change or meaningful conflict resolution invalidates affected proof and review. A changed revision must be recorded and assessed even if a rerun is unnecessary for a purely descriptive change.

## Evidence manifest

Start from [the evidence template](templates/evidence.json) in the durable task directory. Keep a manifest per scenario/attempt, or append observations without replacing previous results; the task record links the current and earlier manifests. It is an unexecuted record, not a schema validator or proof that checks ran.

- `schemaVersion` identifies this local record format.
- `taskId`, `scenarioId`, and `repository` identify the task, check, and repository. Assign the check ID during the run; it need not come from a catalog.
- `baseRevision` identifies the original before evidence; `candidateRevision` identifies the tested code. `integrationBaseRevision` records the current integration base if it differs from the original baseline. `buildIdentity` identifies the application actually driven.
- `status` is `not-run`, `pass`, `fail`, or `inconclusive`. Only an observed assertion result supports `pass`.
- `checks` records the commands or UI actions actually taken, expected and observed results, outcomes, and log pointers. Redact credentials from commands and output.
- `artifacts` records each item's phase (`before` or `after`), kind, local path, SHA-256, and published URL/returned Markdown. URLs remain null until a real upload succeeds. Record the target upload project as well.
- `limitations` records missing coverage, unavailable tools, baseline failures, and any reason media is not applicable.

A pass requires verified behavior and identified code/build. A manifest with no checks, a stale build, or missing required evidence is not a completed verification. Retain failing and inconclusive results; do not overwrite a failed attempt to make the history look successful.

## Recoverable task state

Use [the task-run template](templates/task-run.md). Keep one canonical owner-written record outside disposable checkouts. Append consequential decisions, experiments, rejected fixes, and verification checkpoints with evidence pointers. Correct a wrong entry with a superseding entry, not rewritten history. Keep the spec, manifest, and Council report authoritative for their own content rather than copying them into the log.

On continuation, reconcile the record with current files, Git history, artifact existence, and remote state. An old summary is context, not current proof. Checkpoint after useful units and before a resumable handoff. Delegates write separate reports; the owner incorporates their verified results. A task record does not supply automatic restart, scheduling, or unlimited context.
