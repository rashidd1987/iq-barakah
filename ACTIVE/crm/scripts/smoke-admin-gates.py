#!/usr/bin/env python3
"""Verify production gates for owner-only CRM admin APIs.

By default this smoke intentionally uses no credentials. It proves only public
readiness and that owner-only admin diagnostics reject anonymous access.

Authenticated mode accepts an owner session cookie from an environment variable
or local file, validates closed owner reports, and prints only redacted metadata.
"""

from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path


DEFAULT_CRM_URL = "https://crm.iq-barakah.ru"
USER_AGENT = "iqb-crm-admin-gates-smoke/20260702"
SESSION_COOKIE_NAME = "iqb_crm_session"
ROOT = Path(__file__).resolve().parents[1]

SECRET_MARKERS = (
    "database_url",
    "yookassa",
    "yandex_token",
    "password_hash",
    "token_hash",
    "session_token",
    "client_secret",
    "secret_key",
    "private_key",
    "api_key",
    "bootstrap_password",
    "confirmationurl",
    "paymenturl",
    "providerpayload",
)

ADMIN_ENDPOINTS = (
    "/api/admin/static/assets",
    "/api/admin/access/summary",
    "/api/admin/access/sessions",
    "/api/admin/integrations/diagnostics",
    "/api/admin/notifications/accountability",
    "/api/admin/finance/collections",
    "/api/admin/tasks/accountability",
    "/api/admin/team/accountability",
    "/api/admin/clients/follow-up",
    "/api/admin/learning/progress",
    "/api/admin/sales/pipeline",
    "/api/admin/referrals/accountability",
    "/api/admin/data/quality",
    "/api/admin/ai/accountability",
)


def normalize_smoke_path(path: str) -> str:
    cleaned = path.strip()
    if not cleaned:
        return ""
    if cleaned.startswith("http://") or cleaned.startswith("https://"):
        parsed = urllib.parse.urlparse(cleaned)
        return parsed.path or "/"
    return cleaned if cleaned.startswith("/") else f"/{cleaned}"


def selected_admin_endpoints(paths: list[str]) -> tuple[list[str], list[str]]:
    if not paths:
        return list(ADMIN_ENDPOINTS), []
    selected: list[str] = []
    invalid: list[str] = []
    allowed = set(ADMIN_ENDPOINTS)
    for raw_path in paths:
        path = normalize_smoke_path(raw_path)
        if path in allowed:
            selected.append(path)
        elif path == "/api/ready":
            continue
        else:
            invalid.append(raw_path)
    return selected, invalid


def local_frontend_assets(index_path: Path | None = None) -> list[str]:
    path = index_path or ROOT / "index.html"
    index_html = path.read_text(encoding="utf-8")
    return sorted(
        set(re.findall(r"""(?:href|src)=["']\./([^"']+\.(?:css|js)(?:\?[^"']*)?)["']""", index_html))
    )


def cookie_header_from_value(value: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        return ""
    if "=" in cleaned or ";" in cleaned:
        return cleaned
    return f"{SESSION_COOKIE_NAME}={cleaned}"


def load_owner_cookie(env_var: str, cookie_file: str) -> tuple[str, str]:
    if env_var and os.environ.get(env_var, "").strip():
        return cookie_header_from_value(os.environ[env_var]), f"env:{env_var}"
    if cookie_file:
        with open(cookie_file, "r", encoding="utf-8") as handle:
            return cookie_header_from_value(handle.read()), "file"
    return "", ""


def request_headers(cookie_header: str = "") -> dict[str, str]:
    headers = {"User-Agent": USER_AGENT}
    if cookie_header:
        headers["Cookie"] = cookie_header
    return headers


def fetch(url: str, timeout: float, cookie_header: str = "") -> dict:
    request = urllib.request.Request(url, headers=request_headers(cookie_header))
    try:
        with urllib.request.urlopen(request, timeout=timeout) as response:
            body = response.read(12000).decode("utf-8", errors="replace")
            return {
                "status": response.status,
                "content_type": response.headers.get("content-type", ""),
                "cache_control": response.headers.get("cache-control", ""),
                "body": body,
                "transport": "urllib",
            }
    except urllib.error.HTTPError as exc:
        body = exc.read(12000).decode("utf-8", errors="replace")
        return {
            "status": exc.code,
            "content_type": exc.headers.get("content-type", ""),
            "cache_control": exc.headers.get("cache-control", ""),
            "body": body,
            "transport": "urllib",
        }
    except urllib.error.URLError as exc:
        return {
            "error": f"{type(exc.reason).__name__}: {exc.reason}",
            "transport": "urllib",
        }
    except Exception as exc:  # pragma: no cover - defensive CLI boundary
        return {"error": f"{type(exc).__name__}: {exc}", "transport": "urllib"}


def parse_curl_response(raw: str) -> dict:
    header_text, separator, body = raw.rpartition("\r\n\r\n")
    if not separator:
        header_text, separator, body = raw.rpartition("\n\n")
    if not separator:
        return {"error": "curl response did not include headers"}

    header_blocks = [block for block in header_text.replace("\r\n", "\n").split("\n\n") if block]
    header_lines = header_blocks[-1].splitlines() if header_blocks else []
    if not header_lines:
        return {"error": "curl response did not include a status line"}

    parts = header_lines[0].split()
    if len(parts) < 2 or not parts[1].isdigit():
        return {"error": f"curl response status line was invalid: {header_lines[0]}"}

    headers: dict[str, str] = {}
    for line in header_lines[1:]:
        if ":" not in line:
            continue
        key, value = line.split(":", 1)
        headers[key.strip().lower()] = value.strip()

    return {
        "status": int(parts[1]),
        "content_type": headers.get("content-type", ""),
        "cache_control": headers.get("cache-control", ""),
        "body": body[:600],
        "transport": "curl",
    }


def curl_config_header(header: str) -> str:
    escaped = header.replace("\\", "\\\\").replace('"', '\\"')
    return f'header = "{escaped}"\n'


def fetch_with_curl(url: str, timeout: float, cookie_header: str = "") -> dict:
    if not shutil.which("curl"):
        return {"error": "curl fallback unavailable", "transport": "curl"}
    command = [
        "curl",
        "-i",
        "-sS",
        "--max-time",
        str(max(1.0, timeout)),
        "-H",
        f"User-Agent: {USER_AGENT}",
    ]
    stdin_config = ""
    if cookie_header:
        command.extend(["--config", "-"])
        stdin_config = curl_config_header(f"Cookie: {cookie_header}")
    command.append(url)
    try:
        completed = subprocess.run(
            command,
            check=False,
            capture_output=True,
            input=stdin_config if stdin_config else None,
            text=True,
        )
    except Exception as exc:  # pragma: no cover - defensive CLI boundary
        return {"error": f"curl fallback failed: {type(exc).__name__}: {exc}", "transport": "curl"}
    if completed.returncode != 0:
        stderr = completed.stderr.strip() or f"curl exited {completed.returncode}"
        return {"error": f"curl: {stderr}", "transport": "curl"}
    return parse_curl_response(completed.stdout)


def fetch_with_retries(
    url: str,
    timeout: float,
    retries: int,
    delay: float,
    allow_curl_fallback: bool,
    cookie_header: str = "",
) -> dict:
    result: dict = {}
    attempted_transports: list[str] = []
    for attempt in range(1, retries + 1):
        result = fetch(url, timeout, cookie_header=cookie_header)
        attempted_transports.append("urllib")
        result["attempts"] = attempt
        result["attempted_transports"] = attempted_transports[:]
        if "error" not in result:
            return result
        if allow_curl_fallback:
            fallback = fetch_with_curl(url, timeout, cookie_header=cookie_header)
            attempted_transports.append("curl")
            fallback["attempts"] = attempt
            fallback["attempted_transports"] = attempted_transports[:]
            if "error" not in fallback:
                fallback["fallback_from"] = result["error"]
                return fallback
            result["fallback_error"] = fallback["error"]
            result["attempted_transports"] = attempted_transports[:]
        if attempt < retries:
            time.sleep(delay)
    return result


def body_json(payload: dict) -> dict:
    body = payload.get("body") or ""
    try:
        value = json.loads(body)
    except json.JSONDecodeError:
        return {}
    return value if isinstance(value, dict) else {}


def safe_json_summary(payload: dict) -> dict:
    summary: dict = {"topLevelKeys": sorted(payload.keys())[:24]}
    for key in ("counts", "totals", "summary"):
        value = payload.get(key)
        if isinstance(value, dict):
            summary[key] = sorted(value.keys())[:24]
    for key in ("items", "sessions", "risks", "recommendations", "nextChecks"):
        value = payload.get(key)
        if isinstance(value, list):
            summary[f"{key}Count"] = len(value)
    return summary


def validate_frontend_root(result: dict, assets: list[str]) -> list[str]:
    failures: list[str] = []
    if result.get("status") != 200:
        failures.append(f"expected HTTP 200, got {result.get('status') or result.get('error')}")
        return failures
    body = str(result.get("body") or "")
    for asset in assets:
        if asset not in body:
            failures.append(f"root HTML did not reference {asset}")
    return failures


def validate_frontend_asset(result: dict, marker: str = "") -> list[str]:
    failures: list[str] = []
    if result.get("status") != 200:
        failures.append(f"expected HTTP 200, got {result.get('status') or result.get('error')}")
        return failures
    body = str(result.get("body") or "")
    if not body.strip():
        failures.append("asset body was empty")
    if marker and marker not in body:
        failures.append(f"asset body did not include marker {marker}")
    return failures


def leaked_markers(result: dict) -> list[str]:
    body = str(result.get("body") or "").lower()
    return [marker for marker in SECRET_MARKERS if marker in body]


def validate_ready(result: dict) -> list[str]:
    failures: list[str] = []
    if result.get("status") != 200:
        failures.append(f"expected HTTP 200, got {result.get('status') or result.get('error')}")
        return failures
    payload = body_json(result)
    if payload.get("status") != "ready":
        failures.append("ready payload did not report status=ready")
    if payload.get("service") != "iq-barakah-crm":
        failures.append("ready payload did not identify iq-barakah-crm")
    return failures


def validate_admin_gate(result: dict) -> list[str]:
    failures: list[str] = []
    if result.get("status") != 401:
        failures.append(f"expected HTTP 401, got {result.get('status') or result.get('error')}")
        return failures
    content_type = str(result.get("content_type", "")).lower()
    cache_control = str(result.get("cache_control", "")).lower()
    payload = body_json(result)
    if "application/json" not in content_type:
        failures.append("response was not application/json")
    if "no-store" not in cache_control:
        failures.append("response did not include cache-control no-store")
    if payload.get("error") != "authentication_required":
        failures.append("payload did not report authentication_required")
    return failures


def validate_authenticated_admin(result: dict) -> list[str]:
    failures: list[str] = []
    if result.get("status") != 200:
        failures.append(f"expected HTTP 200, got {result.get('status') or result.get('error')}")
        return failures
    content_type = str(result.get("content_type", "")).lower()
    if "application/json" not in content_type:
        failures.append("response was not application/json")
    payload = body_json(result)
    if not payload:
        failures.append("response did not include a JSON object")
    markers = leaked_markers(result)
    if markers:
        failures.append(f"response included sensitive marker(s): {', '.join(markers)}")
    return failures


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Smoke-test gates for owner-only admin diagnostics."
    )
    parser.add_argument("--crm-url", default=DEFAULT_CRM_URL)
    parser.add_argument("--timeout", type=float, default=20.0)
    parser.add_argument("--retries", type=int, default=3)
    parser.add_argument("--retry-delay", type=float, default=2.0)
    parser.add_argument(
        "--json",
        action="store_true",
        help="Print machine-readable results instead of a short text summary.",
    )
    parser.add_argument(
        "--no-curl-fallback",
        action="store_true",
        help="Disable system curl fallback when Python networking fails.",
    )
    parser.add_argument(
        "--path",
        action="append",
        default=[],
        help=(
            "Check only one owner-only admin endpoint. May be repeated. "
            "Accepts /api/... paths or full URLs. /api/ready is always checked first."
        ),
    )
    parser.add_argument(
        "--list-paths",
        action="store_true",
        help="Print the owner-only admin endpoints covered by this smoke and exit.",
    )
    parser.add_argument(
        "--frontend-assets",
        action="store_true",
        help=(
            "Also verify live root HTML references the local physical JS/CSS files "
            "from index.html and that those public assets return non-empty bodies."
        ),
    )
    parser.add_argument(
        "--frontend-assets-only",
        action="store_true",
        help=(
            "Verify only /api/ready plus live root HTML and public frontend assets. "
            "Implies --frontend-assets and skips anonymous/admin endpoint gates."
        ),
    )
    parser.add_argument(
        "--asset-marker",
        action="append",
        default=[],
        help=(
            "Require a marker inside a public frontend asset body. Format "
            "asset-name:marker, for example app.owner-qa.js:teamReviewPanel. "
            "May be repeated."
        ),
    )
    parser.add_argument(
        "--authenticated-owner",
        action="store_true",
        help=(
            "Use an owner session cookie to verify closed diagnostics. Reads "
            "CRM_OWNER_SESSION_COOKIE unless --cookie-file is provided."
        ),
    )
    parser.add_argument(
        "--cookie-env",
        default="CRM_OWNER_SESSION_COOKIE",
        help="Environment variable containing an iqb_crm_session value or Cookie header.",
    )
    parser.add_argument(
        "--cookie-file",
        default="",
        help="Local file containing an iqb_crm_session value or Cookie header.",
    )
    args = parser.parse_args()

    crm_url = args.crm_url.rstrip("/")
    if args.list_paths:
        payload = {"readyPath": "/api/ready", "adminPaths": list(ADMIN_ENDPOINTS)}
        if args.json:
            print(json.dumps(payload, ensure_ascii=False, indent=2))
        else:
            print("/api/ready")
            for path in ADMIN_ENDPOINTS:
                print(path)
        return 0

    frontend_assets_enabled = bool(args.frontend_assets or args.frontend_assets_only)
    admin_paths, invalid_paths = ([], []) if args.frontend_assets_only else selected_admin_endpoints(args.path)
    if invalid_paths:
        valid_paths = ", ".join(ADMIN_ENDPOINTS)
        print(
            json.dumps(
                {
                    "ok": False,
                    "error": "invalid_smoke_path",
                    "invalidPaths": invalid_paths,
                    "validAdminPaths": list(ADMIN_ENDPOINTS),
                },
                ensure_ascii=False,
                indent=2,
            )
            if args.json
            else f"failed: invalid smoke path(s): {', '.join(invalid_paths)}; valid admin paths: {valid_paths}"
        )
        return 2

    cookie_header = ""
    cookie_source = ""
    if args.authenticated_owner:
        cookie_header, cookie_source = load_owner_cookie(args.cookie_env, args.cookie_file)
        if not cookie_header:
            print(
                json.dumps(
                    {
                        "ok": False,
                        "error": "missing_owner_session_cookie",
                        "hint": "Set CRM_OWNER_SESSION_COOKIE or pass --cookie-file.",
                    },
                    ensure_ascii=False,
                    indent=2,
                )
                if args.json
                else "failed: missing owner session cookie; set CRM_OWNER_SESSION_COOKIE or pass --cookie-file"
            )
            return 2

    admin_validator = validate_authenticated_admin if args.authenticated_owner else validate_admin_gate
    checks = [("/api/ready", validate_ready)]
    checks.extend((path, admin_validator) for path in admin_paths)
    if frontend_assets_enabled:
        assets = local_frontend_assets()
        marker_by_asset: dict[str, str] = {}
        for raw_marker in args.asset_marker:
            asset, separator, marker = raw_marker.partition(":")
            if separator and asset.strip() and marker:
                marker_by_asset[asset.strip()] = marker
        checks.append(("/", lambda result, assets=assets: validate_frontend_root(result, assets)))
        checks.extend(
            (
                f"/{asset}",
                lambda result, marker=(
                    marker_by_asset.get(asset)
                    or marker_by_asset.get(asset.split("?", 1)[0], "")
                ): validate_frontend_asset(result, marker),
            )
            for asset in assets
        )

    results = []
    for path, validator in checks:
        result = fetch_with_retries(
            f"{crm_url}{path}",
            timeout=args.timeout,
            retries=max(1, args.retries),
            delay=max(0.0, args.retry_delay),
            allow_curl_fallback=not args.no_curl_fallback,
            cookie_header=cookie_header if path != "/api/ready" else "",
        )
        failures = validator(result) if "error" not in result else [result["error"]]
        if "error" in result and result.get("fallback_error"):
            failures.append(result["fallback_error"])
        results.append(
            {
                "path": path,
                "status": result.get("status"),
                "content_type": result.get("content_type", ""),
                "cache_control": result.get("cache_control", ""),
                "attempts": result.get("attempts", 1),
                "transport": result.get("transport", "urllib"),
                "attemptedTransports": result.get("attempted_transports", [result.get("transport", "urllib")]),
                "fallback_from": result.get("fallback_from", ""),
                "fallback_error": result.get("fallback_error", ""),
                "ok": not failures,
                "failures": failures,
                "jsonSummary": safe_json_summary(body_json(result))
                if args.authenticated_owner and result.get("status") == 200
                else {},
            }
        )

    if args.json:
        print(
            json.dumps(
                {
                    "crmUrl": crm_url,
                    "authenticatedOwner": bool(args.authenticated_owner),
                    "cookieSource": cookie_source if args.authenticated_owner else "",
                    "cookieValueIncluded": False,
                    "results": results,
                },
                ensure_ascii=False,
                indent=2,
            )
        )
    else:
        for item in results:
            state = "ok" if item["ok"] else "failed"
            detail = item["status"] if item["status"] else "; ".join(item["failures"])
            print(f"{state}: {item['path']} ({detail})")

    return 1 if any(not item["ok"] for item in results) else 0


if __name__ == "__main__":
    raise SystemExit(main())
