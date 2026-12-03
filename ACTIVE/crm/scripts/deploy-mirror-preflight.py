#!/usr/bin/env python3
"""Validate that a local Amvera deploy mirror is safe for scoped CRM staging."""

from __future__ import annotations

import argparse
import json
import subprocess
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DEFAULT_MIRROR = Path("/private/tmp/iqb-crm-amvera-repo")
REQUIRED_CRM_FILES = (
    "ACTIVE/crm/server.py",
    "ACTIVE/crm/app.js",
    "ACTIVE/crm/styles.css",
    "ACTIVE/crm/index.html",
    "ACTIVE/crm/amvera.yml",
)


def run_git(mirror: Path, args: list[str]) -> tuple[int, str, str]:
    completed = subprocess.run(
        ["git", "-C", str(mirror), *args],
        check=False,
        capture_output=True,
        text=True,
    )
    return completed.returncode, completed.stdout.rstrip("\n"), completed.stderr.strip()


def parse_porcelain(output: str) -> list[dict[str, str]]:
    rows: list[dict[str, str]] = []
    for line in output.splitlines():
        if not line:
            continue
        status = line[:2]
        path = line[3:] if len(line) > 3 else ""
        if " -> " in path:
            path = path.split(" -> ", 1)[1]
        rows.append({"status": status, "path": path})
    return rows


def validate_mirror(mirror: Path, allow_unrelated_dirty: bool = False) -> dict:
    resolved = mirror.expanduser().resolve()
    failures: list[str] = []
    warnings: list[str] = []

    if not resolved.exists():
        failures.append("mirror path does not exist")
        return {
            "ok": False,
            "mirror": str(resolved),
            "gitRoot": "",
            "branch": "",
            "failures": failures,
            "warnings": warnings,
            "missingFiles": list(REQUIRED_CRM_FILES),
            "dirtyCrmPaths": [],
            "dirtyUnrelatedPaths": [],
        }

    code, top_level, error = run_git(resolved, ["rev-parse", "--show-toplevel"])
    if code != 0:
        failures.append(f"mirror path is not a git checkout: {error or top_level}")
        git_root = ""
    else:
        git_root = str(Path(top_level.strip()).resolve())
        if Path(git_root) != resolved:
            failures.append(
                f"mirror path resolves to parent git checkout {git_root}; use the repository root, not a nested folder"
            )

    code, branch, _error = run_git(resolved, ["branch", "--show-current"])
    if code != 0:
        branch = ""
    branch = branch.strip()
    if not branch:
        warnings.append("git branch is detached or unknown")

    missing_files = [relative for relative in REQUIRED_CRM_FILES if not (resolved / relative).is_file()]
    if missing_files:
        failures.append("required CRM deploy files are missing")

    code, status_output, error = run_git(resolved, ["status", "--porcelain", "--untracked-files=all"])
    dirty_rows = parse_porcelain(status_output) if code == 0 else []
    if code != 0:
        failures.append(f"cannot read git status: {error or status_output}")
    dirty_crm = [row for row in dirty_rows if row["path"].startswith("ACTIVE/crm/")]
    dirty_unrelated = [row for row in dirty_rows if not row["path"].startswith("ACTIVE/crm/")]
    if dirty_unrelated and not allow_unrelated_dirty:
        failures.append("mirror has dirty paths outside ACTIVE/crm; scoped deploy would be unsafe")

    return {
        "ok": not failures,
        "mirror": str(resolved),
        "gitRoot": git_root,
        "branch": branch,
        "failures": failures,
        "warnings": warnings,
        "missingFiles": missing_files,
        "dirtyCrmPaths": dirty_crm,
        "dirtyUnrelatedPaths": dirty_unrelated,
        "requiredFiles": list(REQUIRED_CRM_FILES),
    }


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Preflight a local Amvera mirror before staging CRM deploy files."
    )
    parser.add_argument("--mirror", default=str(DEFAULT_MIRROR))
    parser.add_argument(
        "--allow-unrelated-dirty",
        action="store_true",
        help="Report unrelated dirty files but do not fail on them.",
    )
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()

    report = validate_mirror(Path(args.mirror), allow_unrelated_dirty=args.allow_unrelated_dirty)
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        state = "ok" if report["ok"] else "failed"
        print(f"{state}: {report['mirror']}")
        for failure in report["failures"]:
            print(f"failure: {failure}")
        for warning in report["warnings"]:
            print(f"warning: {warning}")
        if report["dirtyCrmPaths"]:
            print(f"dirty CRM paths: {len(report['dirtyCrmPaths'])}")
        if report["dirtyUnrelatedPaths"]:
            print(f"dirty unrelated paths: {len(report['dirtyUnrelatedPaths'])}")
    return 0 if report["ok"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
