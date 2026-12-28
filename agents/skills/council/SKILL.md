---
name: council
description: Trigger this if the user says 'council'.
---

# Council

Review the updated implementation; don't defer known fixes until reviews return, unless a user-set minimum score applies (see Important Notes). If the user wants to discard the implementation and explore new ideas, skip fixes to code being replaced.

Bring in three delegates to help with the user's request, usually for review or feedback. Use one strong model from each of three different providers at high reasoning effort. If the user's instructions name council members, use those. Otherwise pick the latest flagship model (e.g. Claude Opus, GPT Sol, and Gemini Neon).

In T3, use `orchestrator_capabilities` to resolve actual models/options, then `delegate_task` to start one delegate per model in parallel. Follow the harness's capability-call rules. If three providers or a named member are unavailable, report the blocker instead of silently substituting.

Give each delegate the same request and relevant context. For review or feedback, keep their work read-only. Collect their responses and summarize the useful findings, disagreements, and recommended next steps.

In T3, use prepared worktree isolation for execution-based review after confirming the parent is at the candidate commit. Never create delegate checkouts with shell commands. Repro artifacts belong in each delegate's own scratch space, not in the submitted implementation. If isolation is unavailable, report that limitation and avoid mutating a shared checkout while reviews run.

Do not wait idle. When a result arrives, check its findings against the code at once and decide what to fix while the other delegates run. To decide what to fix, first assess what goes wrong for real users and how often; A finding that needs a rare setup is a low priority.
Do not edit files while a delegate still reviews the same checkout. If the user's instructions mark a delegate as non-blocking, do not wait for it; treat a late result as feedback and do not record its score.

For a code review, ask each delegate for a score out of 10.
Count each full review pass as one round.
A fresh review after fixes starts a new round.

## Reviewer brief

Ask each reviewer to:

- Review correctness, adherence to the intended behavior, broken callers, and unnecessary scope.
- Try to break the changed behavior with targeted tests, negative cases, or reproduction steps using the project's permitted verification methods. Choose attempts relevant to this diff rather than an unrelated audit.
- Report what was attempted, exact safe commands or steps, expected and observed results, evidence pointers, and unavailable coverage. Distinguish demonstrated defects from reasoned concerns and blocked tests. A concern is not disproven just because no repro was possible.
- Give a score out of 10 that incorporates the code review and these attempts, findings, and limitations. Keep numerical scoring; do not invent a weighting formula or a new passing threshold.
- Keep the candidate unchanged. Do not commit, push, publish, merge, comment on requests, start subagents, or watch PRs. Use only authorized non-production tests; scratch repros are separate from the candidate.

## Important Notes

If a delegate gives no score, write `no score`. Do not invent one.

Do not mention what the desired score from the reviewers are, we're trying to get an unbiased opinion of the changes made.

If you agree with their recommendations, make the changes and request a fresh review after. Without a minimum score from the user, continue this process until all delegates are satisfied with the outcome.

If the user sets a minimum score (e.g. "council ≥8"), it decides when to stop:

- While the current round can still pass, note findings but don't change the candidate. Once a score rules out a pass, fix as usual.
- Stop at the first round where every reviewer meets the minimum, or where the average does if the user asked for an average. This applies even if a reviewer still requests changes.
- After that round, leave the reviewed commit unchanged and start no further rounds. List the remaining findings in the MR or your report.
- If a remaining finding is serious (e.g. security, data loss, or a broken main flow), ask the user before fixing it and starting another round.
- Changes the user requests later are new work and can get their own review.

Do not let repeated reviews result in scope creep. It is your job to fight to keep scope limited.