# Setup, profiles and shortcuts

| Command | Purpose |
| --- | --- |
| `cup auth` | Check authentication status |
| `cup favorite add <type> <id> [alias] [-n name]` | Add a local favorite |
| `cup favorite remove <alias>` | Remove a favorite |
| `cup favorite list [--type t]` | List favorites (optionally filter by type) |
| `cup profile list [--json]` | List all profiles |
| `cup profile add <name>` | Add a new profile (interactive) |
| `cup profile remove <name>` | Remove a profile |
| `cup profile use <name>` | Set the default profile |
| `cup config get <key>` / `set <key> <value>` / `path` | Manage config |
| `cup completion <shell>` | Shell completions (bash/zsh/fish) |

## Install & Configure

### Prerequisites

Node.js 22+ required.

### Install

```bash
npm install -g @krodak/clickup-cli
```

Or via Homebrew:

```bash
brew tap krodak/tap && brew install clickup-cli
```

### Get an API token

The user needs a personal API token from ClickUp:

1. Open https://app.clickup.com/settings/apps
2. Under "API Token", click "Generate" (or copy existing)
3. The token starts with `pk_`

### Configure

Use the interactive setup or an approved secret manager. Do not put an API token in chat, shell history or a command argument.

**Interactive (for humans in a terminal):**

```bash
cup init
```

**Environment variables (no config file needed):**

```bash
export CU_API_TOKEN="pk_..."
export CU_TEAM_ID="12345678"
```

### Verify

```bash
cup auth
```

This prints the authenticated username and workspace. If it fails, the token or config is invalid.

## Setup

Config stored at `~/.config/cup/config.json` with named profiles. Each profile has `apiToken` and `teamId`. Optional: `sprintFolderId` to pin sprint detection to a specific folder.

Multiple profiles supported - use `cup profile add <name>` to create, `cup profile use <name>` to switch, or `-p <name>` flag for one-off overrides.

`CU_PROFILE` environment variable selects a profile (overridden by `-p` flag).

## Saved Filters (Quick Shortcuts)

To discover workspace shortcuts, run `cup filter list`.

| Command | What it does |
| --- | --- |
| `cup filter list [--json]` | List all saved shortcuts with commands and descriptions |
| `cup filter run <name>` | Execute a saved shortcut (identical to running the full command) |
| `cup filter save <name> <cmd> [args...] [-d desc]` | Save a command shortcut |
| `cup filter delete <name>` | Remove a shortcut |
| `cup filter show <name> [--json]` | Show a single shortcut's details |

Example: `cup filter save sprint-tasks tasks --status "in progress" --list l1 -d "Current sprint tasks"`
Then: `cup filter run sprint-tasks` is equivalent to `cup tasks --status "in progress" --list l1`

## Output Modes

| Context | Default output | Override |
| --- | --- | --- |
| Terminal (TTY) | Interactive picker UI | `--json` for JSON |
| Piped / non-TTY | Markdown tables | `--json` for JSON |

- Default piped output is **Markdown** - optimized for agent context windows
- `cup task <id>` outputs a Markdown summary when piped; use `--json` for the full raw API object
- Set `CU_OUTPUT=json` to always get JSON when piped
- Agents typically don't need `--json` unless parsing structured data with `jq`

## Global Flags

| Flag | Description |
| --- | --- |
| `-p, --profile <n>` | Use a specific profile for this command |
| `--json` | Force JSON output (available on all commands) |

> **`-p` is always `--profile`, never `--parent`.** Global short flags win over subcommand
> ones, so `cup create -p <taskId>` fails with `Profile "<taskId>" not found`. Use
> `cup create --parent <taskId>`.

| Topic | Detail |
| --- | --- |
| Errors | Exit code 1 on errors. `cup auth --json` (also `CU_OUTPUT=json`) keeps authentication failures as JSON on stdout; other errors go to stderr. Strict parsing rejects excess/unknown arguments |
| Rate limiting | The client retries HTTP 429 with `Retry-After`-aware backoff (up to 3 retries). Transient 502/503/504 retries are limited to GET/HEAD reads. Mutations are not replayed after gateway errors or transport failures: check remote state before retrying. Warnings go to stderr |

## Interactive Mode (TTY)

When running in a terminal (not piped), task-listing commands (`cup tasks`, `cup search`, `cup sprint`, `cup overdue`, `cup assigned`, `cup inbox`, `cup summary`) present an interactive task picker:

- **↑/↓** or **j/k** to navigate the list
- **Space** to toggle task selection
- **Enter** to confirm and view details of selected tasks
- After viewing details, prompted to open tasks in browser

Other interactive prompts: sprint selection (when multiple match), workspace selection (`cup init`), agent selection (`cup skill`), destructive action confirmations (`cup delete`, `cup list-delete`, `cup folder-delete`, `cup space-delete`, `cup archive`, `cup view-delete`, `cup merge`, `cup webhook delete`).

When piped or called with `--json`, all commands output non-interactive markdown or JSON. Agents should always use `--json` for structured data or pipe for markdown.

### Profiles

```bash
cup profile add personal             # add a profile (interactive)
cup profile list                     # list all profiles
cup profile use personal             # switch default
cup tasks -p work                    # use specific profile for one command
```

### Favorites

```bash
cup favorite add sprint-folder 12345 --name "Team Sprint"  # favorite a sprint folder
cup favorite add space 67890 eng                           # favorite a space with alias
cup favorite list                                          # list all favorites
cup favorite list --type sprint-folder                     # list only sprint folders
cup favorite remove eng                                    # remove by alias
cup sprint                                                 # auto-uses favorited sprint folder
```
