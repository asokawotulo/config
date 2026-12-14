---
name: to-spec
description: Turn settled discussion into a specification using this project's format and destination.
disable-model-invocation: true
---

# To spec

Follow symlinks before resolving relative links in this skill.

1. Resolve the project and its specification conventions using [project convention discovery](../../docs/software-workflow/project-contract.md). Follow a designated contract if present; otherwise use existing project instructions and authoritative specification rules. No formal setup document or readiness flag is required. If the intended format or destination remains missing or ambiguous, ask for that decision instead of choosing an arbitrary old spec or imposing a global template.
2. Read the designated rules, template, and relevant examples. Inspect the code needed to distinguish the agreed change from current behavior. Work from the settled discussion or the decision document the user supplied. Research facts; do not reopen settled choices or invent missing product decisions.
3. Synthesize the spec in the project's shape. Preserve the goal, agreed constraints, non-goals, and observable acceptance conditions without imposing global headings or an extensive user-story list. Flag unresolved decisions; do not present an incomplete design as settled.
4. Run an existing, permitted specification validator if provided. Otherwise check the document against the project rules and report that as document review, not an executed validator.
5. Save to the project's chosen location and naming convention. Tracker publication requires both a configured procedure and permission for that external write. Without it, present the draft and ask before publishing. Do not create labels, change tracker configuration, or assume GitHub.
6. Return the spec reference, validation performed, and unresolved items. Stop. The user owns the next invocation; this skill does not start `full-stop`.
