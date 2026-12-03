#!/usr/bin/env python3
"""Production preflight checks for IQ Barakah CRM.

The script is intentionally dependency-free so it can run locally, in CI, or
inside the hosting shell before real users are routed to the CRM.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parents[1]
PROJECT_ROOT = ROOT.parents[1]
REQUIRED_ENV = (
    "CRM_ENV",
    "CRM_PUBLIC_URL",
    "CRM_ALLOWED_ORIGINS",
    "CRM_OWNER_LOGIN",
    "CRM_OWNER_NAME",
    "CRM_OWNER_PASSWORD",
    "DATABASE_URL",
)
PLACEHOLDER_MARKERS = (
    "replace-with",
    "<",
    ">",
    "password",
    "secret",
)


def check(name: str, ok: bool, detail: str, severity: str = "error") -> dict:
    return {
        "name": name,
        "ok": bool(ok),
        "severity": severity,
        "detail": detail,
    }


def read_text(path: Path) -> str:
    try:
        return path.read_text(encoding="utf-8")
    except OSError:
        return ""


def fetch_json(url: str, timeout: int = 5) -> tuple[bool, str, dict | None]:
    request = Request(url, headers={"Accept": "application/json"})
    try:
        with urlopen(request, timeout=timeout) as response:
            body = response.read().decode("utf-8", errors="replace")
            try:
                return True, body, json.loads(body)
            except json.JSONDecodeError:
                return False, body, None
    except HTTPError as error:
        body = error.read().decode("utf-8", errors="replace")
        return False, f"HTTP {error.code}: {body}", None
    except URLError as error:
        return False, str(error.reason), None
    except OSError as error:
        return False, str(error), None


def environment_checks() -> list[dict]:
    results: list[dict] = []
    for name in REQUIRED_ENV:
        value = os.environ.get(name, "").strip()
        results.append(check(f"env:{name}", bool(value), "set" if value else "missing"))
        if value and name.endswith(("PASSWORD", "URL")):
            lower = value.lower()
            looks_placeholder = any(marker in lower for marker in PLACEHOLDER_MARKERS)
            results.append(
                check(
                    f"env:{name}:real_value",
                    not looks_placeholder,
                    "looks real" if not looks_placeholder else "looks like a placeholder",
                )
            )

    crm_env = os.environ.get("CRM_ENV", "").strip().lower()
    public_url = os.environ.get("CRM_PUBLIC_URL", "").strip()
    allowed_origins = os.environ.get("CRM_ALLOWED_ORIGINS", "")
    results.append(
        check(
            "env:CRM_ENV:production",
            crm_env == "production",
            f"current={crm_env or 'missing'}",
        )
    )
    results.append(
        check(
            "env:CRM_PUBLIC_URL:https",
            public_url.startswith("https://"),
            public_url or "missing",
        )
    )
    results.append(
        check(
            "env:CRM_ALLOWED_ORIGINS:site",
            "https://iq-barakah.ru" in allowed_origins,
            allowed_origins or "missing",
        )
    )
    return results


def file_checks() -> list[dict]:
    root_index = PROJECT_ROOT / "index.html"
    root_bridge = PROJECT_ROOT / "crm-bridge.js"
    crm_amvera = ROOT / "amvera.yml"
    dockerfile = ROOT / "Dockerfile"
    schema = ROOT / "backend-schema.sql"
    deployment = ROOT / "docs" / "DEPLOYMENT.md"
    routing = ROOT / "docs" / "WEBSITE_ROUTING.md"

    index_html = read_text(root_index)
    bridge_js = read_text(root_bridge)

    return [
        check("file:root_index", root_index.exists(), str(root_index)),
        check("file:root_bridge", root_bridge.exists(), str(root_bridge)),
        check(
            "site:bridge_tag",
            "crm-bridge.js" in index_html,
            "root index includes crm-bridge.js" if "crm-bridge.js" in index_html else "missing bridge tag",
        ),
        check(
            "site:correct_bot",
            "@iqbaraka_bot" in index_html or "iqbaraka_bot" in index_html,
            "site points to @iqbaraka_bot" if "iqbaraka_bot" in index_html else "bot handle not found",
        ),
        check(
            "site:start_program",
            "IQ Barakah Старт" in index_html,
            "IQ Barakah Старт present" if "IQ Barakah Старт" in index_html else "program label not found",
        ),
        check(
            "bridge:api_client",
            "IQBarakahCRM" in bridge_js and "/api" in bridge_js,
            "bridge can send relative /api events"
            if "IQBarakahCRM" in bridge_js and "/api" in bridge_js
            else "bridge API client not ready",
        ),
        check("deploy:amvera_manifest", crm_amvera.exists(), str(crm_amvera)),
        check("deploy:dockerfile", dockerfile.exists(), str(dockerfile)),
        check("deploy:schema", schema.exists(), str(schema)),
        check("docs:deployment", deployment.exists(), str(deployment)),
        check("docs:website_routing", routing.exists(), str(routing)),
    ]


def live_checks(website_url: str | None, crm_url: str | None) -> list[dict]:
    results: list[dict] = []
    if crm_url:
        health_url = f"{crm_url.rstrip('/')}/api/health"
        ok, body, payload = fetch_json(health_url)
        service_ok = bool(ok and payload and payload.get("service") == "iq-barakah-crm")
        results.append(
            check(
                "live:crm_health",
                service_ok,
                health_url if service_ok else f"{health_url}: {body[:240]}",
            )
        )
        ready_url = f"{crm_url.rstrip('/')}/api/ready"
        ok, body, payload = fetch_json(ready_url)
        ready_ok = bool(ok and payload and payload.get("status") == "ready")
        results.append(
            check(
                "live:crm_ready",
                ready_ok,
                ready_url if ready_ok else f"{ready_url}: {body[:240]}",
            )
        )
    else:
        results.append(
            check("live:crm_health", False, "skipped: pass --crm-url", "warning")
        )

    if website_url:
        api_url = f"{website_url.rstrip('/')}/api/health"
        ok, body, payload = fetch_json(api_url)
        routed_ok = bool(ok and payload and payload.get("service") == "iq-barakah-crm")
        results.append(
            check(
                "live:website_api_routing",
                routed_ok,
                api_url if routed_ok else f"{api_url}: {body[:240]}",
            )
        )
    else:
        results.append(
            check("live:website_api_routing", False, "skipped: pass --website-url", "warning")
        )
    return results


def summarize(results: list[dict]) -> dict:
    errors = [item for item in results if not item["ok"] and item["severity"] == "error"]
    warnings = [item for item in results if not item["ok"] and item["severity"] == "warning"]
    return {
        "status": "ready" if not errors else "not_ready",
        "errors": len(errors),
        "warnings": len(warnings),
        "checks": results,
    }


def print_human(report: dict) -> None:
    icon = "OK" if report["status"] == "ready" else "BLOCKED"
    print(f"IQ Barakah CRM production preflight: {icon}")
    print(f"errors={report['errors']} warnings={report['warnings']}")
    for item in report["checks"]:
        marker = "ok" if item["ok"] else item["severity"]
        print(f"- [{marker}] {item['name']}: {item['detail']}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Check IQ Barakah CRM production readiness")
    parser.add_argument("--website-url", default=os.environ.get("WEBSITE_URL", ""))
    parser.add_argument("--crm-url", default=os.environ.get("CRM_URL", ""))
    parser.add_argument("--json", action="store_true", help="Print JSON report")
    args = parser.parse_args()

    results = environment_checks() + file_checks() + live_checks(
        args.website_url or None,
        args.crm_url or None,
    )
    report = summarize(results)
    if args.json:
        print(json.dumps(report, ensure_ascii=False, indent=2))
    else:
        print_human(report)
    return 0 if report["status"] == "ready" else 1


if __name__ == "__main__":
    sys.exit(main())
