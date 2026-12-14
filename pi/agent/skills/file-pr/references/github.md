# GitHub publication

Follow [the publisher's request routing and linking rules](../SKILL.md#link-read-back-and-stop). For CLI fallback, use an already installed, authenticated `gh` and check its installed help. Do not install it automatically.

## Media is a separate prerequisite

A PR-creation tool is not a general GitHub media uploader. Require an approved evidence-publication method from project instructions or the explicit task agreement, and observed reviewer access. A formal project contract is optional. It might be existing project infrastructure, but a public host, a committed binary directory, or an expiring CI artifact must not be invented as a fallback. State its access and retention limitations accurately.

Upload only approved artifacts and record the returned durable references and hashes. A local path, T3 chat attachment, fabricated user-attachments URL, or inaccessible link is not PR evidence. If the uploader or access check is unavailable, return the blocker before claiming complete publication.

## Publish the reviewed head

Resolve the target repository, fork source, actual base, branch, and reviewed candidate. Confirm the permitted push publishes exactly that head. Search matching requests before creation and on retry, and reconcile closed/merged matches when recovering uncertain writes. A rebase or code fix belongs to the task owner and renews affected proof/review.

Create/update the description through the available request tool, respecting repository conventions and preserving concurrent user edits. With a CLI fallback, use the installed `gh pr create` command's body-file option instead of interpolating body text into shell source. Use explicit base and source selection for forks. Do not set automatic merging or enter a merge queue.

Read back the URL, open state, head/base, description, evidence references, and absence of automatic merge scheduling. Record partial success so retries reuse the same PR and uploads. Report unavailable fields or access honestly. Stop without watching checks, merging, or responding to later repository feedback.
