# agent

The shell uses Homebrew Pi. Local Pi libraries are development dependencies for extension typechecking and tests, not the shell's CLI installation. The brace-expansion override keeps nested copies on Pi 1.1.0's security fix.

## Development

Install dependencies and run checks from this directory:

```sh
bun install --ignore-scripts
bun run check
bun test
```

`settings.json` selects the main model, thinking level, theme, fullscreen UI, and compaction behavior. It loads FFF and `pi-t3code-reload` as Pi packages and enables native `codemode`. The local session manager and Supacode-managed extension are excluded. `pi update --extensions` reconciles the configured packages. Pi supplies host peers to packages rather than installing duplicate Pi libraries under `npm/`.

## Tool workflow

Use `/skill:tool-workflow` for bounded codemode batches, large-result filtering, and recovery after a partially applied edit batch. The skill is also available for automatic discovery.

For an opt-in medium-thinking trial on extraction or drafting, start a new task with `pi --thinking medium`. Keep high thinking for security review, migration decisions, and integration debugging. Compare correctness, follow-up fixes, recorded cost, and completion time before changing defaults or trying another provider.

Supacode 0.10.8 uses an older embedded libghostty with OSC 3008 patches. Keep the Supacode integration and leave `PI_PROGRAM_STATUS` unset until its embedded terminal and UI support OSC 7501.

## Software delivery

The [software workflow](docs/software-workflow/README.md) offers `/skill:setup-project` for optional onboarding, `/skill:grilling` for the interview, `/skill:to-spec` for specifications, and `/skill:full-stop` for delivery. Projects own their spec formats and verification instructions. Delivery stops after an evidenced PR/MR is published, without merging or CI babysitting.

Run `/reload` to discover added skills. Structural checks live in `tests/software-workflow.test.ts`. Verify capture and uploads on the actual project during onboarding.

## T3 Code

Use T3's `delegate_task` for child tasks and `t3_thread_list` or `t3_thread_send` to coordinate with existing T3 threads. Use Pi's native `codemode` for local tool batches.

Use FFF's native `find` and `grep` tools for search and Pi's native `read` tool for file contents. FFF cursors belong to their originating process; do not transfer them between workers. Leave `PI_FFF_MULTIGREP` unset unless specifically testing that opt-in tool. Keep FFF mode `override`; a resumed session's saved `/fff-mode` can override startup settings.

## Native MCP

`mcp.json` contains no servers. Add servers with `pi mcp add`, then check them with `pi mcp list`. Use `/mcp login` for authentication. Keep credentials in environment variables or a secret manager, never as literal tracked JSON values.

## Extensions

- `ask-user`: custom terminal questionnaires and native host questions through Pi RPC. In T3 Code, questions appear sequentially; multi-choice answers use option toggles followed by Done selecting. Both modes support written answers, skipped questions, and a final answer review.
- `firecrawl`: web search, scraping, and a shared cache.
- `session-manager`: temporarily disabled while trying Pi's native `/resume` selector. Its custom deletion gestures and implementation remain intact.
- `supacode-integration`: user-owned presence and notifications. Cancelled runs reset presence without sending completion alerts. The app-managed `supacode/index.ts` is excluded so it cannot send duplicate events.
- `ui-customization`: terminal sidebar with Git, model, context, and Pi session cost.
- `custom-markdown-code-blocks`: response diff fences and shared side-by-side rendering.
- `@ff-labs/pi-fff`: search overrides and file completion.

After changing Pi extensions in T3 Code, run `/t3-reload` while the session is idle, or start a new thread, to load them.

`tool-diffs` has been removed. Markdown diff fences still use `lib/side-by-side-diff/`.

Press `Ctrl+L` or run `/resume` to try the native session manager. It supports rename with `Ctrl+R` and delete with `Ctrl+D`, followed by confirmation. To restore the custom manager, remove `-extensions/session-manager/index.ts` from `settings.json` and remove `app.session.resume` from `keybindings.json`, then run `/reload`.

Supacode can recreate `extensions/supacode/index.ts`; that directory is ignored by Git and its entry point stays excluded in `settings.json`. Keep custom changes in `extensions/supacode-integration/`, without the app's managed-file marker.

## Shared UI

Reusable extension UI belongs in `shared/ui/`. Keep dialog framing, overlay defaults, and common lifecycle behavior there; keep extension-specific state and actions inside each extension directory.

Custom dialogs should use the shared dialog frame and `showDialog` overlay helper so backgrounds, borders, spacing, hints, configurable navigation keys, and once-only user notifications stay consistent.
