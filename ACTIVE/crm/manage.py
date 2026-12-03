#!/usr/bin/env python3
"""Operational commands for IQ Barakah CRM."""

from __future__ import annotations

import argparse
import json
import sys
from datetime import datetime
from pathlib import Path

import server


BACKUP_DIR = server.BACKUP_DIR


def export_data(output: Path) -> None:
    server.initialize_database()
    with server.connect() as database:
        payload = server.backup_payload(database)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2, default=str) + "\n",
        encoding="utf-8",
    )
    try:
        output.chmod(0o600)
    except OSError:
        pass
    print(f"Backup written: {output}")
    summary = server.backup_summary(payload)
    print("Records: " + ", ".join(f"{key}={value}" for key, value in summary["collections"].items()))


def import_data(source: Path, replace: bool) -> None:
    if not replace:
        raise SystemExit("Import requires --replace to confirm collection replacement")
    payload = json.loads(source.read_text(encoding="utf-8"))
    if payload.get("format") != "iq-barakah-crm-backup":
        raise SystemExit("Unsupported backup format")
    collections = payload.get("collections")
    if not isinstance(collections, dict):
        raise SystemExit("Backup collections are missing")
    server.initialize_database()
    with server.connect() as database:
        for frontend_key, table in server.COLLECTIONS.items():
            rows = collections.get(frontend_key, [])
            if not isinstance(rows, list):
                raise SystemExit(f"Collection {frontend_key} must be an array")
            server.replace_collection(database, table, rows)
        database.execute("delete from integration_events")
        for event in payload.get("integrationEvents", []):
            database.execute(
                """
                insert into integration_events (event_type, payload, created_at)
                values (?, ?, ?)
                """,
                (
                    event.get("event_type", "unknown"),
                    event.get("payload", "{}"),
                    event.get("created_at") or server.utc_now(),
                ),
            )
    print(f"Backup restored from: {source}")
    print("Users and sessions were not imported; production users come from secure environment variables.")


def doctor() -> int:
    issues = server.production_issues()
    checks = {
        "environment": server.CRM_ENV,
        "database": server.database_label(),
        "publicUrl": server.os.environ.get("CRM_PUBLIC_URL", ""),
        "allowedOrigins": sorted(server.ALLOWED_ORIGINS),
        "warnings": server.production_warnings(),
    }
    try:
        server.initialize_database()
        with server.connect() as database:
            counts = {
                key: database.execute(
                    f"select count(*) as record_count from {table}"
                ).fetchone()["record_count"]
                for key, table in server.COLLECTIONS.items()
            }
        checks["databaseConnection"] = "ok"
        checks["records"] = counts
    except Exception as error:
        checks["databaseConnection"] = "failed"
        issues.append(f"database check failed: {type(error).__name__}: {error}")
    checks["status"] = "ready" if not issues else "not_ready"
    checks["issues"] = issues
    print(json.dumps(checks, ensure_ascii=False, indent=2, default=str))
    return 0 if not issues else 1


def default_backup_path() -> Path:
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    return BACKUP_DIR / f"iqb-crm-{stamp}.json"


def main() -> None:
    parser = argparse.ArgumentParser(description="Manage IQ Barakah CRM")
    commands = parser.add_subparsers(dest="command", required=True)

    export_parser = commands.add_parser("export", help="Export business data")
    export_parser.add_argument("--output", type=Path, default=None)

    backup_parser = commands.add_parser("backup", help="Create a timestamped backup")
    backup_parser.add_argument("--output", type=Path, default=None)

    import_parser = commands.add_parser("import", help="Restore business data")
    import_parser.add_argument("source", type=Path)
    import_parser.add_argument("--replace", action="store_true")

    commands.add_parser("doctor", help="Check production readiness")
    args = parser.parse_args()

    if args.command in ("export", "backup"):
        export_data(args.output or default_backup_path())
    elif args.command == "import":
        import_data(args.source, args.replace)
    elif args.command == "doctor":
        sys.exit(doctor())


if __name__ == "__main__":
    main()
