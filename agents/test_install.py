"""Exercise the global installer without touching real provider directories."""
import os
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


class InstallTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.home = Path(tmp.name).resolve()
        self.root = self.home / "config/agents"
        self.root.mkdir(parents=True)
        shutil.copy(Path(__file__).with_name("install.py"), self.root)
        self.shared = self.root / "skills/sample"
        self.shared.mkdir(parents=True)
        (self.shared / "SKILL.md").touch()

    def install(self, check=True):
        return subprocess.run(
            [sys.executable, self.root / "install.py"],
            env={**os.environ, "HOME": str(self.home)},
            check=check, text=True, capture_output=True,
        )

    def test_links_and_removal(self):
        for name in ("codex", "claude", "gemini", "pi"):
            skill = self.root / name / "skills" / name
            skill.mkdir(parents=True)
            (skill / "SKILL.md").touch()
        self.install()
        self.assertIn("0 links added", self.install().stdout)
        for provider in (".agents", ".claude", ".codex", ".gemini", ".pi/agent"):
            folder = self.home / provider / "skills"
            expected = set()
            if provider in (".agents", ".claude"):
                expected.add(self.shared)
            if provider != ".agents":
                name = provider.split("/")[0][1:]
                expected.add(self.root / name / "skills" / name)
            self.assertEqual({p.resolve(strict=True) for p in folder.iterdir()}, expected)

        unrelated = self.home / ".claude/skills/other"
        unrelated.symlink_to(self.home / "missing")
        shutil.rmtree(self.shared)
        self.install()
        self.assertTrue(unrelated.is_symlink())
        for provider in (".agents", ".claude"):
            self.assertFalse((self.home / provider / "skills/sample").is_symlink())

    def test_conflict_aborts_before_installing(self):
        existing = self.home / ".claude/skills/sample"
        existing.mkdir(parents=True)
        self.assertNotEqual(self.install(check=False).returncode, 0)
        self.assertFalse((self.home / ".agents/skills/sample").is_symlink())
        self.assertTrue(existing.is_dir())
        self.assertFalse(existing.is_symlink())


if __name__ == "__main__":
    unittest.main()
