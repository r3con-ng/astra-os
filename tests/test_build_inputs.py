import contextlib
import io
import json
import pathlib
import shutil
import subprocess
import sys
import tempfile
import unittest

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
import check_build_inputs  # noqa: E402  (module in tests/, invoked via python3)

ROOT = pathlib.Path(__file__).resolve().parents[1]


def load_lock():
    return json.loads((ROOT / "build" / "inputs.lock.json").read_text())


def make_temp_root():
    """Copy the real lock and recipe into a scratch tree for mutation tests."""
    tmp = tempfile.TemporaryDirectory()
    root = pathlib.Path(tmp.name)
    (root / "build").mkdir()
    shutil.copy(ROOT / "build" / "inputs.lock.json", root / "build" / "inputs.lock.json")
    shutil.copy(ROOT / "build" / "Containerfile", root / "build" / "Containerfile")
    return tmp, root


def run_checker(root):
    buf = io.StringIO()
    with contextlib.redirect_stdout(buf):
        code = check_build_inputs.main(root)
    return code, buf.getvalue()


class BuildInputsTests(unittest.TestCase):
    def test_lock_pins_verified_base_image(self):
        image = load_lock()["base_image"]
        self.assertEqual(image["reference"], "debian:trixie-slim")
        self.assertRegex(image["platform_manifest_digest"], r"^sha256:[0-9a-f]{64}$")
        self.assertEqual(image["platform"], "linux/amd64")

    def test_lock_pins_live_build_version(self):
        lb = load_lock()["packages"]["live-build"]
        self.assertEqual(lb["version"], "1:20250505+deb13u1")
        self.assertRegex(lb["binary_sha1"], r"^[0-9a-f]{40}$")
        self.assertIn("debootstrap", lb["depends"])

    def test_recipe_matches_lock(self):
        lock = load_lock()
        recipe = (ROOT / "build" / "Containerfile").read_text()
        self.assertIn(lock["base_image"]["platform_manifest_digest"], recipe)
        self.assertIn(lock["apt"]["snapshot_timestamp"], recipe)
        self.assertIn(f"LIVE_BUILD_VERSION={lock['packages']['live-build']['version']}", recipe)
        self.assertIn(f"WORKDIR {lock['build_workspace']['container_path']}", recipe)

    def test_recipe_avoids_privileged_and_host_access(self):
        recipe = (ROOT / "build" / "Containerfile").read_text()
        for token in ("--privileged", "--device", "docker run", "-v ", "--volume "):
            self.assertNotIn(token, recipe)

    def test_offline_checker_passes(self):
        code, output = run_checker(ROOT)
        self.assertEqual(code, 0, msg=output)

    def test_scripts_are_executable_and_syntax_clean(self):
        for script in ("scripts/validate-build-inputs.sh", "scripts/build-env.sh"):
            path = ROOT / script
            self.assertTrue(path.stat().st_mode & 0o111, f"{script} must be executable")
            subprocess.run(["bash", "-n", str(path)], check=True)

    def test_build_runner_dry_runs_by_default(self):
        script = (ROOT / "scripts/build-env.sh").read_text()
        self.assertIn("--execute", script)
        self.assertIn("Dry run only", script)
        self.assertIn("REFUSED", script)


class BuildInputsNegativeTests(unittest.TestCase):
    """Malformed inputs must fail with exit code 1, never with a traceback."""

    def assert_checker_fails_with(self, root, fragment):
        code, output = run_checker(root)
        self.assertEqual(code, 1, msg=output)
        self.assertIn(fragment, output)

    def test_malformed_lock_json(self):
        tmp, root = make_temp_root()
        with tmp:
            (root / "build" / "inputs.lock.json").write_text("{ not json")
            self.assert_checker_fails_with(root, "lock file is valid JSON")

    def test_missing_lock_file(self):
        tmp, root = make_temp_root()
        with tmp:
            (root / "build" / "inputs.lock.json").unlink()
            self.assert_checker_fails_with(root, "lock file present")

    def test_missing_required_field(self):
        tmp, root = make_temp_root()
        with tmp:
            lock_path = root / "build" / "inputs.lock.json"
            lock = json.loads(lock_path.read_text())
            del lock["base_image"]["platform_manifest_digest"]
            lock_path.write_text(json.dumps(lock, indent=2))
            self.assert_checker_fails_with(root, "base image platform manifest digest format")

    def test_non_object_section(self):
        tmp, root = make_temp_root()
        with tmp:
            lock_path = root / "build" / "inputs.lock.json"
            lock = json.loads(lock_path.read_text())
            lock["base_image"] = ["debian:trixie-slim"]
            lock_path.write_text(json.dumps(lock, indent=2))
            self.assert_checker_fails_with(root, "base image section is an object")

    def test_lock_recipe_digest_mismatch(self):
        tmp, root = make_temp_root()
        with tmp:
            recipe_path = root / "build" / "Containerfile"
            recipe = recipe_path.read_text()
            bogus = "sha256:" + "0" * 64
            self.assertNotIn(bogus, recipe)
            recipe_path.write_text(recipe.replace(
                load_lock()["base_image"]["platform_manifest_digest"], bogus))
            self.assert_checker_fails_with(root, "recipe pins platform manifest digest")

    def test_unsafe_recipe_token(self):
        tmp, root = make_temp_root()
        with tmp:
            recipe_path = root / "build" / "Containerfile"
            recipe_path.write_text(recipe_path.read_text() + "\nRUN echo hi --privileged\n")
            self.assert_checker_fails_with(
                root, "no obvious privileged/host-mount/download patterns")

    def test_missing_recipe(self):
        tmp, root = make_temp_root()
        with tmp:
            (root / "build" / "Containerfile").unlink()
            self.assert_checker_fails_with(root, "container recipe present")


if __name__ == "__main__":
    unittest.main()
