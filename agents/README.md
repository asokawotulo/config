# Global skills

Edit shared skills in `~/config/agents/skills/<name>/SKILL.md`. Keep references and scripts next to the skill. The [software workflow](docs/software-workflow/README.md) also uses shared contracts and templates under `docs/`.

Run `python3 ~/config/agents/install.py` after adding, renaming or removing a skill. The repository's `setup.sh` also runs it. Edits to existing files go through immediately, but start a fresh T3 session to refresh the catalogue.

| Source under agents/ | Discovery directory |
| --- | --- |
| `skills/` | `~/.agents/skills/` for Codex, Pi and Gemini, plus `~/.claude/skills/` for Claude |
| `codex/skills/` | `~/.codex/skills/` |
| `claude/skills/` | `~/.claude/skills/` |
| `pi/skills/` | `~/.pi/agent/skills/` |
| `gemini/skills/` | `~/.gemini/skills/` for Gemini CLI |

T3's Gemini provider uses Antigravity. Its `~/.gemini/config/skills.json` points directly at the shared and Gemini source directories under `~/config/agents/`.

Leave provider folders empty unless a skill depends on that provider. Use unique names and match the directory name to the frontmatter. The installer links each skill separately, refuses to replace unrelated entries and prunes only its own obsolete links. Never add project skills here.

## Explicit workflows

[setup-project](skills/setup-project/SKILL.md), [to-spec](skills/to-spec/SKILL.md) and [full-stop](skills/full-stop/SKILL.md) require an explicit request. They are intentionally absent from automatic suggestions. Keep both `disable-model-invocation: true` and Codex's `agents/openai.yaml` policy.

Use the provider's skill selector, for example `$to-spec` in Codex, `/to-spec` in Claude Code or `/skill:to-spec` in Pi. If the client doesn't offer a selector, give the file path directly: "Use ~/config/agents/skills/to-spec/SKILL.md for the agreed changes."

## Checks

Run `python3 agents/test_install.py` from the repository root and `bun test tests/software-workflow.test.ts` from `pi/agent`. These check installation in a temporary home, skill metadata, invocation policy, local documentation links and templates.
