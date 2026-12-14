# Sprints, goals, time and checklists

| Command | Purpose |
| --- | --- |
| `cup sprint [--status s] [--space nameOrId] [--folder id] [--include-closed]` | Tasks in active sprint (auto-detected) |
| `cup sprints [--space nameOrId]` | List all sprints (marks active with \*) |
| `cup summary [--hours n]` | Standup: completed, in-progress, overdue |
| `cup goals` | Workspace goals with progress |
| `cup key-results <goalId>` | Key results for a goal |
| `cup checklist view <id>` | View checklists on a task |
| `cup checklist create <id> <name>` | Create a checklist |
| `cup checklist delete <checklistId>` | Delete a checklist |
| `cup checklist add-item <checklistId> <name> [--parent itemId]` | Add item to checklist (nest under parent via `--parent`) |
| `cup checklist edit-item <checklistId> <itemId> [--name n] [--resolved] [--unresolved] [--assignee id] [--parent itemId\|null]` | Edit checklist item (reparent with `--parent`, use `"null"` to unnest) |
| `cup checklist delete-item <checklistId> <itemId>` | Delete checklist item |
| `cup time start <taskId> [-d desc]` | Start timer |
| `cup time stop` | Stop running timer |
| `cup time status` | Show running timer |
| `cup time log <taskId> <duration> [-d desc]` | Log manual entry (e.g. "2h", "30m") |
| `cup time list [--days n] [--task id] [--all]` | List my recent time entries (--all for team) |
| `cup time update <timeEntryId> [-d desc] [--duration dur]` | Update time entry |
| `cup time delete <timeEntryId>` | Delete time entry |
| `cup goal-create <name> [-d desc] [--color hex]` | Create a goal |
| `cup goal-update <goalId> [-n name] [-d desc] [--color hex]` | Update a goal |
| `cup goal-delete <goalId>` | Delete a goal |
| `cup key-result-create <goalId> <name> [--type t] [--target n]` | Create key result |
| `cup key-result-update <keyResultId> [--progress n] [--note text]` | Update key result |
| `cup key-result-delete <keyResultId>` | Delete key result |
| `cup time estimate-by-user <taskId> <userId> <duration> [--replace]` | Set per-user time estimate |

### Goals

```bash
cup goals
cup goal-create "Ship v2" -d "Release version 2"
cup key-results g123
cup key-result-create g123 "API coverage" --type percentage --target 80
cup key-result-update kr456 --progress 60 --note "On track"
```

### Standup

```bash
cup summary                          # completed / in progress / overdue
cup summary --hours 48               # wider window
```
