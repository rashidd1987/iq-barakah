#!/usr/bin/env python3
"""Verify owner management APIs on a running local CRM stack."""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import urlparse


DEFAULT_CRM_URL = "http://127.0.0.1:8765"
BOOTSTRAP_FILE = Path(__file__).resolve().parents[1] / "data" / "bootstrap-admin.txt"


def is_local_url(url: str) -> bool:
    host = urlparse(url).hostname or ""
    return host in {"127.0.0.1", "localhost", "::1"}


def read_bootstrap_credentials() -> tuple[str, str] | None:
    if not BOOTSTRAP_FILE.exists():
        return None
    login = ""
    password = ""
    for line in BOOTSTRAP_FILE.read_text(encoding="utf-8").splitlines():
        if line.startswith("login="):
            login = line.split("=", 1)[1].strip()
        elif line.startswith("password="):
            password = line.split("=", 1)[1].strip()
    if login and password:
        return login, password
    return None


def request_json(
    url: str,
    method: str = "GET",
    payload: dict | None = None,
    cookie: str = "",
) -> tuple[int, dict, dict]:
    body = None
    headers = {}
    if payload is not None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        headers["Content-Type"] = "application/json"
    if cookie:
        headers["Cookie"] = cookie
    request = urllib.request.Request(url, data=body, headers=headers, method=method)
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            raw = response.read().decode("utf-8")
            return response.status, json.loads(raw), dict(response.headers.items())
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8", errors="replace")
        try:
            payload = json.loads(raw)
        except json.JSONDecodeError:
            payload = {"error": raw}
        return exc.code, payload, dict(exc.headers.items())


def session_cookie(headers: dict) -> str:
    cookie = headers.get("Set-Cookie") or headers.get("set-cookie") or ""
    return cookie.split(";", 1)[0] if cookie else ""


def assert_status(status: int, expected: int, payload: dict, label: str) -> None:
    if status != expected:
        raise RuntimeError(
            f"{label} failed: expected HTTP {expected}, got {status}: "
            f"{json.dumps(payload, ensure_ascii=False)}"
        )


def assert_key(payload: dict, key: str, label: str) -> None:
    if key not in payload:
        raise RuntimeError(f"{label} did not include `{key}`")


def main() -> int:
    parser = argparse.ArgumentParser(description="Smoke-test owner management APIs.")
    parser.add_argument("--crm-url", default=os.getenv("CRM_URL", DEFAULT_CRM_URL))
    args = parser.parse_args()

    crm_url = args.crm_url.rstrip("/")
    login = os.getenv("CRM_OWNER_LOGIN") or ""
    password = os.getenv("CRM_OWNER_PASSWORD") or ""
    if not (login and password) and is_local_url(crm_url):
        credentials = read_bootstrap_credentials()
        if credentials:
            login, password = credentials
    if not (login and password):
        print("CRM owner credentials unavailable for management smoke", file=sys.stderr)
        return 2

    status, health, _headers = request_json(f"{crm_url}/api/health")
    assert_status(status, 200, health, "health")
    if health.get("service") != "iq-barakah-crm":
        raise RuntimeError("health did not identify iq-barakah-crm")

    status, login_payload, headers = request_json(
        f"{crm_url}/api/auth/login",
        "POST",
        {"login": login, "password": password},
    )
    assert_status(status, 200, login_payload, "owner login")
    cookie = session_cookie(headers)
    if not cookie:
        raise RuntimeError("owner login did not return session cookie")

    checks = [
        ("finance", "/api/finance/report", ("summary", "pnl", "cashForecast", "budgetPlanFact")),
        ("marketing attribution", "/api/marketing/attribution", ("campaigns", "totals")),
        ("marketing channels", "/api/marketing/channels", ("channels", "totals")),
        ("budgets", "/api/budgets", ()),
        ("referrals summary", "/api/referrals/summary", ("totals", "ranking")),
        ("referrals me", "/api/referrals/me", ("client", "stats", "shareUrl")),
        ("integrations", "/api/integrations", ("events", "connectors", "totals")),
    ]
    results = {}
    for label, path, required_keys in checks:
        status, payload, _headers = request_json(f"{crm_url}{path}", cookie=cookie)
        assert_status(status, 200, payload, label)
        if required_keys:
            for key in required_keys:
                assert_key(payload, key, label)
        results[label] = payload

    finance = results["finance"]
    attribution = results["marketing attribution"]
    referrals = results["referrals summary"]
    integrations = results["integrations"]
    print("Management API smoke: ok")
    print(f"CRM: {crm_url}")
    print(f"Finance revenue: {finance['summary'].get('paidRevenue', 0)}")
    print(f"Marketing campaigns: {attribution['totals'].get('campaigns', 0)}")
    print(f"Referral invited: {referrals['totals'].get('invited', 0)}")
    print(f"Integration events: {integrations['totals'].get('integrationEvents', 0)}")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(f"Management API smoke failed: {exc}", file=sys.stderr)
        raise SystemExit(1)
