# Docs and exports

| Command | Purpose |
| --- | --- |
| `cup docs [query]` | Workspace docs (optionally filter by name) |
| `cup doc <docId> [pageId]` | Doc metadata + page tree, or a specific page |
| `cup doc-pages <docId>` | All pages in a doc with content |
| `cup export user\|team\|roadmap\|initiatives\|docs\|all ... [--out dir] [--dry-run] [--item-id n] [--yes]` | Export tasks/docs to a local archive (lossless JSON + markdown). See Export below |
| `cup doc-create <title> [-c content]` | Create a doc (root page is named after the title; `-c` writes its markdown content) |
| `cup doc-page-create <docId> <name> [-c content\|--content-file path] [--parent-page pageId]` | Create doc page (`--content-file` reads markdown from a file or `-` for stdin) |
| `cup doc-page-edit <docId> <pageId> [--name text] [-c content\|--content-file path]` | Edit doc page (`--content-file` reads markdown from a file or `-` for stdin) |
| `cup doc-delete <docId>` | **Not supported** — ClickUp has no delete-Doc API (HTTP 405). Fails fast; delete Docs in the UI. Use `cup doc-page-delete` for a single page |
| `cup doc-page-delete <docId> <pageId>` | Delete doc page |

### Docs

```bash
cup docs "design"                              # search docs
cup doc <docId> <pageId>                       # view page
cup doc-create "Architecture Notes" -c "# Draft"
cup doc-page-create <docId> "Section" --parent-page <pageId>
cup doc-page-edit <docId> <pageId> -c "# Updated"
```

### Export (knowledge transfer / off-boarding)

Every task stored once (`tasks/<id>/task.json` + `task.md` + comments + attachments); each scope adds an index. Slices compose into one `--out` dir; shared tasks are fetched once. Re-runs skip what is already there.

```bash
cup export user me --out ./archive                    # my tasks, incl. closed + archived
cup export team "Atlas" --out ./archive             # every list in a space
cup export roadmap <listId> --item-id 1004 --out ./archive   # initiatives grouped with subtask trees
cup export docs --out ./archive                       # every doc as markdown page trees
cup export all --dry-run                              # plan: counts, estimated time
cup export all --yes --out ./archive                  # whole workspace (long-running; confirms)
```

- `--item-id` is the initiative `custom_item_id` (team convention; `cup task-types` lists them).
- `all` refuses to run non-interactively without `--yes`; always `--dry-run` first to see the estimate.
- Whiteboards, dashboards, automations have no API: export those from the UI by hand.
