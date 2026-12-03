#!/usr/bin/env python3
"""Unit tests for the CRM deploy mirror preflight helper."""

from __future__ import annotations

import importlib.util
import subprocess
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SCRIPT_PATH = ROOT / "scripts" / "deploy-mirror-preflight.py"


def load_preflight_module():
    spec = importlib.util.spec_from_file_location("deploy_mirror_preflight", SCRIPT_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError("Cannot load deploy-mirror-preflight.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def git(repo: Path, *args: str) -> None:
    subprocess.run(["git", "-C", str(repo), *args], check=True, capture_output=True, text=True)


def make_repo() -> Path:
    temp_dir = Path(tempfile.mkdtemp())
    git(temp_dir, "init")
    git(temp_dir, "config", "user.email", "crm-preflight@example.invalid")
    git(temp_dir, "config", "user.name", "CRM Preflight")
    for relative in (
        "ACTIVE/crm/server.py",
        "ACTIVE/crm/app.js",
        "ACTIVE/crm/styles.css",
        "ACTIVE/crm/index.html",
        "ACTIVE/crm/amvera.yml",
    ):
        path = temp_dir / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text("ok\n", encoding="utf-8")
    git(temp_dir, "add", ".")
    git(temp_dir, "commit", "-m", "initial crm mirror")
    return temp_dir


class DeployMirrorPreflightTest(unittest.TestCase):
    def test_valid_clean_mirror_passes(self):
        preflight = load_preflight_module()
        repo = make_repo()

        report = preflight.validate_mirror(repo)

        self.assertTrue(report["ok"], report)
        self.assertEqual(report["missingFiles"], [])
        self.assertEqual(report["dirtyCrmPaths"], [])
        self.assertEqual(report["dirtyUnrelatedPaths"], [])

    def test_nested_folder_inside_parent_checkout_is_rejected(self):
        preflight = load_preflight_module()
        repo = make_repo()
        nested = repo / "iq-barakah-crm-amvera"
        nested.mkdir()

        report = preflight.validate_mirror(nested)

        self.assertFalse(report["ok"])
        self.assertTrue(any("parent git checkout" in failure for failure in report["failures"]))

    def test_dirty_unrelated_paths_fail_by_default(self):
        preflight = load_preflight_module()
        repo = make_repo()
        (repo / "ACTIVE/site").mkdir(parents=True)
        (repo / "ACTIVE/site/index.html").write_text("dirty\n", encoding="utf-8")

        report = preflight.validate_mirror(repo)

        self.assertFalse(report["ok"])
        self.assertTrue(any("outside ACTIVE/crm" in failure for failure in report["failures"]))
        self.assertEqual(report["dirtyUnrelatedPaths"][0]["path"], "ACTIVE/site/index.html")

    def test_allow_unrelated_dirty_reports_but_does_not_fail(self):
        preflight = load_preflight_module()
        repo = make_repo()
        (repo / "ACTIVE/site").mkdir(parents=True)
        (repo / "ACTIVE/site/index.html").write_text("dirty\n", encoding="utf-8")

        report = preflight.validate_mirror(repo, allow_unrelated_dirty=True)

        self.assertTrue(report["ok"], report)
        self.assertEqual(report["dirtyUnrelatedPaths"][0]["path"], "ACTIVE/site/index.html")

    def test_modified_tracked_path_preserves_leading_porcelain_status_space(self):
        preflight = load_preflight_module()
        repo = make_repo()
        (repo / "ACTIVE/crm/index.html").write_text("changed\n", encoding="utf-8")

        report = preflight.validate_mirror(repo)

        self.assertTrue(report["ok"], report)
        self.assertEqual(report["dirtyCrmPaths"][0]["status"], " M")
        self.assertEqual(report["dirtyCrmPaths"][0]["path"], "ACTIVE/crm/index.html")


if __name__ == "__main__":
    unittest.main()
