---
name: file-pr
description: Publish an authorized tested revision as a PR or MR with verification evidence and Council scores. Use when asked to file a request or within an authorized full-stop task.
---

# File a PR or MR

Follow symlinks before resolving relative links in this skill.

Use [project convention discovery](../../docs/software-workflow/project-contract.md) and [the verification contract](../../docs/software-workflow/verification-contract.md). Follow existing repository publication conventions or a designated contract if present. Require a confirmed target, an approved working evidence-upload method, and task authority for the push/upload/request writes, not a formal readiness flag. This is a publisher, not an implementation or review loop.

## Validate the target and candidate

Resolve the host, target project/repository, source project for forks, branch, actual target base, and candidate SHA. Read current Git and remote state. Confirm the candidate was verified and Council reviewed that revision, or report a missing prerequisite. All task files must be committed; unrelated dirty work must remain excluded. Confirm any permitted task-branch push publishes exactly the reviewed head.

Check for a request matching this source/target before creating or retrying. Ambiguous matches need a decision. A closed/merged request is not permission to reopen or replace it. An existing request scheduled for automatic merging is a blocker before more pushes. Do not rebase, modify candidate code, or resolve conflicts here; return those needs to the task owner so proof can be renewed.

Use T3's `pull_request_*` tools for request operations when available. Discover deferred tools by name and verify that their arguments and thread context match the confirmed target, including fork and base. Use the documented CLI fallback only when there is no applicable T3 tool. Follow [GitLab publication](references/gitlab.md) or [GitHub publication](references/github.md) for the uploader and host-specific steps. Unsupported hosts or missing upload capabilities are blockers, not permission to install a CLI, publish publicly, or put a local/chat path in the description.

## Evidence and description

Inspect the manifest against actual artifacts, safe test data, candidate/build identity, checks, and the required before/after scenario. Do not upload secrets, customer data, unrelated files, fabricated comparisons, or stale proof. Include meaningful nonvisual evidence when the project records that media is not applicable.

Use the approved uploader. Record each successful reference, file hash, and target project as it arrives. Reuse matching recorded uploads on retry instead of blindly uploading again. An uncertain write outcome requires readback/reconciliation before retry. Verification passing while upload fails is a partial result, not completed publication.

Follow repository title/body conventions. Lead with the user-facing problem and solution, then evidence and local verification. Include the spec, base/head identities, limitations, and the actual Council score history. Use the reported model/harness identity without guessing. Never claim remote CI/review success that was not observed. Use body files or structured arguments; never interpolate untrusted prose into shell source.

For an existing request, preserve user-authored content outside the agreed generated section and do not overwrite concurrent edits. Use one canonical description rather than adding repetitive comments. Opening a normal reviewable request is appropriate after local gates, unless the project or user requires draft status.

## Link, read back, and stop

T3's `pull_request_create` links the request it creates. Do not link it again for that creation. Resolve an existing request's full URL before taking it over or pushing to it. After either action or CLI creation, call `link_pull_request` next with the full URL when available. For a stack use one `link_pull_requests` call with every layer's full URL. Report linking failures. Reading a request alone does not link it.

Read back the remote request, checking the intended head/base, description, open state, media references, and no automatic merge scheduling. Verify media access according to the project policy; an uploader's access alone is insufficient. A rendered playback/access check may be needed during project onboarding.

Return the request URL, head, evidence references, and any failure/limitation. Leave it open and unmerged. Never enable auto-merge, merge, enter a merge queue, bypass protections, or delegate those actions. Do not watch CI or process later repository feedback. If a required postcondition fails, report incomplete publication even if the request itself exists.
