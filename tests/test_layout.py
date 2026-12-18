import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]

class LayoutTests(unittest.TestCase):
    def test_required_docs(self):
        for name in ("README.md", "ROADMAP.md", "docs/phase-1a.md", "docs/AI-DEVELOPMENT.md", "CONTRIBUTING.md"):
            with self.subTest(name=name):
                self.assertTrue((ROOT / name).is_file())

    def test_phase_1b_checklist_linked(self):
        checklist = ROOT / "docs/phase-1b-prerequisites.md"
        self.assertTrue(checklist.is_file())
        self.assertIn("docs/phase-1b-prerequisites.md", (ROOT / "ROADMAP.md").read_text())
        self.assertIn("Status: planned", checklist.read_text())

    def test_no_build_claim(self):
        readme = (ROOT / "README.md").read_text()
        self.assertIn("No bootable ISO", readme)

    def test_host_script_is_non_destructive(self):
        script = (ROOT / "scripts/check-host.sh").read_text()
        for forbidden in ("pacman -S", "apt install", "mkfs.", "parted ", "docker run"):
            self.assertNotIn(forbidden, script)

if __name__ == "__main__":
    unittest.main()
