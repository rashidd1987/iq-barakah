#!/usr/bin/env python3
"""Verify that CRM backups can move business data between clean databases."""

from __future__ import annotations

import json
import os
import sqlite3
import subprocess
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


class BackupRoundtripTest(unittest.TestCase):
    def run_manage(self, data_dir: Path, *arguments: str):
        environment = os.environ.copy()
        environment["CRM_DATA_DIR"] = str(data_dir)
        return subprocess.run(
            ["python3", "manage.py", *arguments],
            cwd=ROOT,
            env=environment,
            check=True,
            capture_output=True,
            text=True,
        )

    def test_backup_roundtrip(self):
        with tempfile.TemporaryDirectory() as temporary:
            base = Path(temporary)
            source_dir = base / "source"
            target_dir = base / "target"
            backup_path = base / "backup.json"

            self.run_manage(source_dir, "doctor")
            with sqlite3.connect(source_dir / "crm.sqlite3") as database:
                database.execute(
                    "insert into clients (record_id, payload) values (?, ?)",
                    (
                        "42",
                        json.dumps(
                            {
                                "id": 42,
                                "name": "Тестовый клиент",
                                "level": "II",
                            },
                            ensure_ascii=False,
                        ),
                    ),
                )

            self.run_manage(
                source_dir,
                "backup",
                "--output",
                str(backup_path),
            )
            exported = json.loads(backup_path.read_text(encoding="utf-8"))
            self.assertFalse(exported["security"]["passwordHashesIncluded"])
            self.assertFalse(exported["security"]["sessionsIncluded"])
            self.assertEqual(exported["collections"]["clients"][0]["id"], 42)

            self.run_manage(
                target_dir,
                "import",
                str(backup_path),
                "--replace",
            )
            with sqlite3.connect(target_dir / "crm.sqlite3") as database:
                restored = json.loads(
                    database.execute(
                        "select payload from clients where record_id = ?",
                        ("42",),
                    ).fetchone()[0]
                )
            self.assertEqual(restored["name"], "Тестовый клиент")
            self.assertEqual(restored["level"], "II")


if __name__ == "__main__":
    unittest.main()
