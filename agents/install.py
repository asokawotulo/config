#!/usr/bin/env python3
"""Link global skills without replacing other installers' files."""
from pathlib import Path

root = Path(__file__).resolve().parent
home = Path.home()
# Codex, Pi and Gemini discover the shared Agent Skills directory directly.
targets = {
    root / "skills": [home / ".agents/skills", home / ".claude/skills"],
    root / "claude/skills": [home / ".claude/skills"],
    root / "codex/skills": [home / ".codex/skills"],
    root / "gemini/skills": [home / ".gemini/skills"],
    root / "pi/skills": [home / ".pi/agent/skills"],
}

# Check every destination before changing any of them.
links = {}
stale = set()
for source, directories in targets.items():
    for directory in directories:
        for entry in directory.glob("*"):
            if entry.is_symlink() and entry.readlink() == source / entry.name and not (entry / "SKILL.md").is_file():
                stale.add(entry)
        for file in source.glob("*/SKILL.md"):
            name = file.parent.name
            if source != root / "skills" and (root / "skills" / name / "SKILL.md").exists():
                raise SystemExit(f"Already a shared skill: {name}")
            target = directory / name
            if target.is_symlink() and target.readlink() == file.parent:
                continue
            if target.exists() or target.is_symlink():
                raise SystemExit(f"Refusing to replace {target}")
            links[target] = file.parent

for target in stale:
    target.unlink()
for target, source in links.items():
    target.parent.mkdir(parents=True, exist_ok=True)
    target.symlink_to(source, target_is_directory=True)

print(
    f"Global skills: {len(links)} links added, {len(stale)} stale links removed.")
