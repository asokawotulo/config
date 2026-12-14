# Comments, replies and Chat

| Command | Purpose |
| --- | --- |
| `cup comments <id>` | Comments on a task |
| `cup activity <id>` | Task details + comment history combined |
| `cup list-comments <listId>` | Comments on a list |
| `cup view-comments <viewId>` | Comments on a view |
| `cup chat channels [--all] [--type type]` | List chat channels |
| `cup chat channel <id>` | Show channel details |
| `cup chat messages <channelId> [--limit n]` | List channel messages |
| `cup chat members <channelId>` | List channel members |
| `cup chat followers <channelId>` | List channel followers |
| `cup chat replies <messageId>` | List message replies |
| `cup chat reactions <messageId>` | List reactions on a message |
| `cup comment <id> -m text\|--message-file path [--notify-all] [--mention user]` | Post comment (markdown auto-converted to rich text; `--message-file` reads from a file or `-` for stdin; `--mention` for real @mentions, repeatable) |
| `cup comment-edit <commentId> -m text\|--message-file path [--resolved] [--unresolved] [--mention user]` | Edit a comment (markdown auto-converted to rich text; `--mention` for real @mentions) |
| `cup comment-delete <commentId>` or `cup comment-delete --task <taskId> --mine [--match text]` | Delete a comment by ID or delete one of your task comments |
| `cup replies <commentId>` | List threaded replies |
| `cup reply <commentId> -m text\|--message-file path [--notify-all] [--mention user]` | Reply to a comment (markdown auto-converted to rich text; `--message-file` reads from a file or `-` for stdin; `--mention` for real @mentions) |
| `cup list-comment <listId> -m text [--notify-all] [--mention user]` | Post comment on a list (`--mention` for real @mentions) |
| `cup view-comment <viewId> -m text [--notify-all] [--mention user]` | Post comment on a view (`--mention` for real @mentions) |
| `cup chat send <channelId> -m <text> [--post --title t]` | Send message to channel |
| `cup chat reply <messageId> -m <text>` | Reply to a message |
| `cup chat react <messageId> --emoji <name>` | Add reaction |
| `cup chat unreact <messageId> --emoji <name>` | Remove reaction |
| `cup chat channel-create <name> [--private] [--topic t]` | Create channel |
| `cup chat dm <userIds...>` | Create/open DM |
| `cup chat channel-update <id> [--name n] [--topic t]` | Update channel |
| `cup chat channel-delete <id> [--confirm]` | Delete channel |
| `cup chat message-update <messageId> -m <text>` | Edit message |
| `cup chat message-delete <messageId> [--confirm]` | Delete message |

| Topic | Detail |
| --- | --- |
| Multiline markdown (`-d` / `-m` / field values) | **Best for agents:** use `--description-file <path>` / `--message-file <path>` / `--value-file <path>` (or `-` for stdin) to bypass shell quoting entirely — see the multiline example below. For inline multiline, use a **quoted heredoc** `"$(cat <<'EOF' … EOF)"` — it preserves backticks, newlines, and apostrophes. **Footgun:** never split a `$'...'` string with `'\''` for an apostrophe — the tail drops back to normal single quotes and `\n` becomes literal text (e.g. `$'…team'\''s…\n## Goals'` breaks). Plain double quotes execute backticks as commands. |
| `--mention <user>` | Real ClickUp @mention (notifies the user). Accepts ID, email, username, or `me`. Repeatable. Also: `<@userId>` inline token in `-m` for mid-sentence mentions. Bare `@Name` is NOT parsed (ambiguous). On `comment`, `reply`, `comment-edit`, `list-comment`, `view-comment` |
| Comment links | In comment messages, bare URLs (`https://...`) and markdown links (`[text](https://example.com)`) both render as clickable links. Unfurled preview cards are not supported (web-UI only) |

### Multiline markdown descriptions and comments

Agents produce structured markdown (headings, bullets, code, apostrophes). Shell quoting is the main failure point. Two robust patterns:

```bash
# 1. Best for agents: write markdown to a file, then reference it (no shell quoting at all)
cup create -n "Improve onboarding" -l <listId> --description-file /tmp/desc.md
cup update <taskId> --description-file /tmp/desc.md
cup comment <taskId> --message-file /tmp/comment.md
cup field <taskId> --set "Standup 4 - 6/25" --value-file /tmp/note.md
# "-" reads stdin:
printf '## Notes\n\nTeam'\''s update with `code`.' | cup update <taskId> --description-file -

# 2. Inline multiline: quoted heredoc preserves backticks, newlines, AND apostrophes
cup create -n "Improve onboarding" -l <listId> -d "$(cat <<'EOF'
## Overview

Refresh the team's onboarding docs. Use `init()` first.

## Goals

- Goal one
- Goal two
EOF
)"
```

Do **not** use `$'…team'\''s…\n\n## Goals'` — after the `'\''` apostrophe break the string is in normal single quotes, so `\n` is passed literally and headings/bullets render as `\n\n` text in ClickUp.
