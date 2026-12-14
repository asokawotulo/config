---
name: setup-project
description: Configure a project for specification, verification, and publication using its existing instructions and tools.
disable-model-invocation: true
---

# Set up a project

Follow symlinks before resolving relative links in this skill.

Use the current project unless the user names another. Set up the project only; do not start specification writing or implementation.

## Inspect

Use [project convention discovery](../../docs/software-workflow/project-contract.md) to find existing instructions, spec rules, documented run and check commands, and the intended publication target.

Find how to start and isolate the agreed targets, reach the UI, identify the running build, and use safe test data. Check for T3 Browser Preview for web and the Device panel with `agent-device` for native mobile. Check what evidence storage and upload paths are available. Refer to credentials by name or source, never value.

## Propose

Present the sources, gaps, and any proposed edits. If the existing instructions cover setup, leave project files alone. Otherwise add only missing facts to an existing instruction or linked document. If none fits, propose one project-local setup note and add a pointer from existing instructions only if needed. Reuse existing skills and scripts instead of generating a separate contract, skill, or driver.

Record missing spec rules and destination; start/build commands, entry points, test data, readiness, and cleanup; or the intended publication target, uploader, and durable evidence location. Link to maintained instructions rather than duplicating them. Ask only for choices you cannot discover. Confirm the test targets and allowed side effects, evidence storage, and any upload permission before using them. Get approval before writing project files. Setup does not authorize dependency installation, public exposure, production access, or opening a PR/MR.

## Apply and prove

1. Apply only approved edits, if any. Keep project instructions concise and link to existing sources.
2. Follow [verification and evidence](../../docs/software-workflow/verification-contract.md) to smoke-check each agreed target. Identify the running build and choose one safe check with an observable outcome. Inspect the live UI and use its controls directly. Save a screenshot and short recording for UI targets, or proof of the output for nonvisual targets. Stop only owned resources and confirm the proof survives cleanup. Fix inaccurate instructions or report the blocker; leave product code unchanged.
3. Verify the approved upload path and intended-reviewer access at a permitted destination. Leave publication unverified if there is no authorized way to check it. Local files and chat attachments do not prove reviewer access.
4. Return changed paths or say none, the tested build and observed results, evidence locations, and what is ready or blocked for specification, verification, and publication separately. Stop after setup.
