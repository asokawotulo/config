---
name: full-stop
description: Implement an agreed spec, verify it, obtain Council review, and publish an evidenced PR or MR without merging.
disable-model-invocation: true
---

# Full stop

If the user triggered this, it's because they are not watching this thread, and they want you to complete the work end-to-end autonomously. Your updates and your final message go unread until long after you stop. You own the work from its current state to a published PR.

Use [project convention discovery](../../docs/software-workflow/project-contract.md) and [the verification contract](../../docs/software-workflow/verification-contract.md). Follow existing project instructions, documented commands, and verification recipes where present; a formal setup file or readiness flag is not required. Use native Pi tools and the existing `tool-workflow` discipline. Do not introduce Fabric orchestration, a scheduler, or extra workers merely because a task is long.

## Preflight and checkpoint

1. Load the supplied spec and resolve the actual project, target repository/base, applicable instructions, and existing test/verification commands. Read an explicitly designated project contract if one exists, but do not require a new contract, setup step, or `ready` sections. Ask only for genuinely missing decisions or permissions. Record missing upload configuration early; it need not prevent authorized implementation and local verification, but must be resolved before publication.
2. Inspect worktree state and related existing requests. Preserve unrelated changes. Work on a task branch or an appropriately isolated checkout, never the default/protected branch. Do not stash, discard, or commit someone else's work. Ask if the scope cannot be separated safely.
3. Establish the durable task directory and copy [the task-run template](../../docs/software-workflow/templates/task-run.md) and [evidence template](../../docs/software-workflow/templates/evidence.json) for a new run. Resolve template fields; retain not-run status until observations exist. For continuation, read existing records and reconcile them with current Git/files/artifacts and remote state rather than trusting old summaries.
4. Record the permissions, any explicit time/cost/attempt limits, base, branch, and next safe step. Keep consequential decisions and checkpoints throughout the task. Do not infer additional permissions from being unattended.

## Implement and verify

Derive checks from the spec's acceptance criteria and the affected behavior. Capture the baseline at the recorded base before editing, including actual failures. Follow the spec and project conventions with the smallest coherent change. Use a focused failing regression test before a fix when a suitable inexpensive seam exists, and run relevant repository checks as work progresses.

Check each affected acceptance criterion on the candidate. For interactive checks, inspect the live UI and choose actions as you go using the tools in the verification contract. Assert outcomes and side effects, identify the candidate build, and capture comparable after evidence. If a required verification method cannot be run safely, record the limitation and checkpoint the blocker instead of claiming a pass. Keep scenario/attempt manifests and their history linked from the task record. Preserve failed attempts and limitations. When verification fails, diagnose, make the smallest justified fix, and rerun it. Inconclusive or wrong-build evidence is not a pass. Respect test-method permissions and approval prompts; this skill does not override them.

Commit only the task's candidate changes, including new task files, before isolated review. Record exact base/candidate revisions and proof coverage. If the base must change or a conflict needs resolving, re-assess affected proof and review before publication. Keep the original before evidence and its original base identity; record the new integration base separately when it differs.

## Council and publication loop

Read [council](../council/SKILL.md) and use its three-provider numerical review, including attempts to break the change. This replaces `sol-loop` and Matt's `code-review`; do not stack them on top.

For agreed findings: fix, reverify affected behavior, commit the new candidate, refresh evidence, and request fresh Council review. Resolve product ambiguity with the user rather than rewriting acceptance criteria. Keep disagreement and score history. Use Council's existing satisfaction rule, not an invented numerical cutoff. Honor any user-selected run limits; stop with a checkpoint if they are reached.

Once verification and Council cover the candidate, read [file-pr](../file-pr/SKILL.md). Publish only that tested/reviewed revision with accessible evidence and the Council table. A change needed during publication returns to verification/review, not a hidden rebase in the publisher. If publication partly fails, preserve successful upload/request references for retry and report the precise remaining blocker.

## Stop and report

After publication, return the request URL, final head, spec reference, verification/evidence references, Council score history, decisions made, and remaining limitations. State that remote checks/reviews were not handled. Do not call the request merge-ready on the strength of local checks.

Leave the request open and unmerged. Never merge, enable auto-merge, enter a merge queue, push to the default/protected branch, bypass protections, or delegate those actions. If an existing request is already scheduled to merge, stop before further pushes and ask. Do not watch CI, triage later review bots, or silently continue after the publication handoff.

If blocked, use the available question tool with the context and options. If unavailable or unanswered, take the safe path and leave a resumable checkpoint. Checkpoint before stopping for context/runtime limitations too. No skill can keep a terminated process alive or guarantee automatic restart.
