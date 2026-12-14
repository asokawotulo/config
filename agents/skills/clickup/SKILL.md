---
name: clickup
description: Use the cup CLI for ClickUp tasks, sprints, comments, Docs, Chat, time tracking, workspace administration and exports.
---

# ClickUp

Check `cup --version` and confirm the intended workspace with `cup auth`. These notes cover 1.46.2. Check `cup <command> --help` if flags differ. Don't install, upgrade or change profiles without permission.

Start with `cup task <id-or-url>`, `cup activity <id>` or `cup search "terms"`. Search defaults to your assignments. Use `--all` for team-wide results and `--include-closed` when relevant. Pipe for Markdown or pass `--json` for structured output.

Read only the relevant reference:

- [Tasks](references/tasks.md): search, create, update, assign, bulk operations, subtasks, fields and attachments.
- [Comments and Chat](references/comments.md): replies, mentions, channels and multiline messages.
- [Sprints](references/sprints.md): standups, goals, checklists and time tracking.
- [Docs and exports](references/docs.md): pages, archives and offboarding.
- [Workspace](references/workspace.md): members, spaces, folders, lists, views, tags and webhooks.
- [Setup](references/setup.md): authentication, profiles, saved filters and favorites.

Confirm the target before writing. For subtasks use `--parent`; `-p` means profile. Use file arguments for multiline text. Mentions notify people.

Always confirm the exact IDs with the user before deleting or merging anything, even with `--confirm`. Check remote state after an uncertain write before retrying. Never expose credentials.
