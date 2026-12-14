# Workspace, views and webhooks

| Command | Purpose |
| --- | --- |
| `cup spaces [--name partial] [--my] [--archived]` | List/filter workspace spaces |
| `cup lists <spaceId> [--name partial] [--archived]` | Lists in a space (including folder lists) |
| `cup folders <spaceId> [--name partial] [--archived]` | Folders in a space (with their lists); JSON includes `parent_folder` for subfolders |
| `cup members` | Workspace members (username, ID, email) |
| `cup groups` | User groups/teams (handle, name, UUID, member count) for `--group-assignee` flags |
| `cup plan` | Show workspace plan and usage |
| `cup tags <spaceId>` | Tags available in a space |
| `cup templates` | Task templates (for `--template`) |
| `cup list-templates` | List templates (for `list-from-template`) |
| `cup folder-templates` | Folder templates |
| `cup views <id> [--space\|--folder\|--workspace]` | List views on a list (default), space, folder, or workspace (`cup views any --workspace`) |
| `cup view <viewId>` | Get view details |
| `cup view-tasks <viewId> [--me]` | List tasks in a view (`--me` filters to you) |
| `cup webhook list` | List webhooks in workspace |
| `cup shared` | Shared spaces, folders, and lists |
| `cup list-delete <listId> [--confirm]` | Delete list (DESTRUCTIVE, requires --confirm in non-interactive) |
| `cup folder-delete <folderId> [--confirm]` | Delete folder (DESTRUCTIVE, requires --confirm in non-interactive) |
| `cup space-delete <spaceId> [--confirm]` | Delete space (DESTRUCTIVE, requires --confirm in non-interactive) |
| `cup space-create <name>` | Create a space |
| `cup list-create <spaceId> <name> [--folder folderId] [--copy-statuses-from id]` | Create a list in a space or folder |
| `cup folder-create <spaceId> <name>` | Create a folder in a space |
| `cup list-rename <listId> <newName>` | Rename a list |
| `cup folder-rename <folderId> <newName>` | Rename a folder |
| `cup space-rename <spaceId> <newName>` | Rename a space |
| `cup tag-create <spaceId> <name> [--fg color] [--bg color]` | Create space tag |
| `cup tag-update <spaceId> <tagName> --name <newName> [--fg c] [--bg c]` | Update space tag |
| `cup tag-delete <spaceId> <name>` | Delete space tag |
| `cup list-from-template <name> --template <id> [--space id] [--folder id]` | Create list from template |
| `cup view-create <listId> <name> -t <type> [--group-by field]` | Create a view on a list |
| `cup view-update <viewId> [-n name] [--group-by field]` | Update a view |
| `cup view-delete <viewId> [--confirm]` | Delete a view (DESTRUCTIVE) |
| `cup webhook create --url <url> --events <events> [--space\|--folder\|--list\|--task <id>]` | Create a webhook |
| `cup webhook update <webhookId> [--url u] [--events e] [--status s]` | Update a webhook |
| `cup webhook delete <webhookId> [--confirm]` | Delete a webhook (DESTRUCTIVE) |

### Workspace structure

```bash
cup spaces --name "Engineering"      # find space ID
cup folders <spaceId>                # folders with their lists
cup lists <spaceId>                  # lists in a space
cup space-create "New Space"         # create a space
cup folder-create <spaceId> "Q2"     # create a folder
cup list-create <spaceId> "Backlog"  # create a list
cup list-create <spaceId> "Sprint" --folder <folderId>
cup space-rename <spaceId> "Platform"   # rename a space
cup folder-rename <folderId> "Q3"       # rename a folder
cup list-rename <listId> "Sprint 12"    # rename a list
cup members                          # workspace members
cup groups                           # user groups/teams (for --group-assignee)
cup fields <listId>                  # custom fields on a list
cup task-types                       # custom task types
cup templates                        # task templates
```
