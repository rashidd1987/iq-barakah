#!/usr/bin/env python3
"""Create a deterministic website lead through the website-origin CRM API."""

from __future__ import annotations

import argparse
import json
import os
import sys
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import urlparse


DEFAULT_WEBSITE_URL = "http://127.0.0.1:8788"
DEFAULT_CLIENT_ID = "iqb-smoke-site-lead"
BOOTSTRAP_FILE = Path(__file__).resolve().parents[1] / "data" / "bootstrap-admin.txt"


def is_local_url(url: str) -> bool:
    host = urlparse(url).hostname or ""
    return host in {"127.0.0.1", "localhost", "::1"}


def post_json(url: str, payload: dict) -> tuple[int, dict]:
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    request = urllib.request.Request(
        url,
        data=body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            raw = response.read().decode("utf-8")
            return response.status, json.loads(raw)
    except urllib.error.HTTPError as exc:
        raw = exc.read().decode("utf-8", errors="replace")
        try:
            parsed = json.loads(raw)
        except json.JSONDecodeError:
            parsed = {"error": raw}
        return exc.code, parsed


def post_json_with_headers(url: str, payload: dict, headers: dict | None = None) -> tuple[int, dict, dict]:
    body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    request_headers = {"Content-Type": "application/json"}
    if headers:
        request_headers.update(headers)
    request = urllib.request.Request(url, data=body, headers=request_headers, method="POST")
    with urllib.request.urlopen(request, timeout=30) as response:
        raw = response.read().decode("utf-8")
        return response.status, json.loads(raw), dict(response.headers.items())


def get_json(url: str, headers: dict | None = None) -> tuple[int, dict]:
    request = urllib.request.Request(url, headers=headers or {}, method="GET")
    with urllib.request.urlopen(request, timeout=30) as response:
        raw = response.read().decode("utf-8")
        return response.status, json.loads(raw)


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


def session_cookie(headers: dict) -> str:
    cookie = headers.get("Set-Cookie") or headers.get("set-cookie") or ""
    if not cookie:
        return ""
    return cookie.split(";", 1)[0]


def verify_state(website_url: str, client_id: str, campaign: str) -> None:
    login = os.getenv("CRM_OWNER_LOGIN") or ""
    password = os.getenv("CRM_OWNER_PASSWORD") or ""
    if not (login and password) and is_local_url(website_url):
        credentials = read_bootstrap_credentials()
        if credentials:
            login, password = credentials
    if not (login and password):
        raise RuntimeError("CRM owner credentials unavailable for state verification")

    status, _login_payload, headers = post_json_with_headers(
        f"{website_url}/api/auth/login",
        {"login": login, "password": password},
    )
    if status != 200:
        raise RuntimeError(f"CRM login failed with HTTP {status}")
    cookie = session_cookie(headers)
    if not cookie:
        raise RuntimeError("CRM login did not return a session cookie")

    status, state = get_json(f"{website_url}/api/state", {"Cookie": cookie})
    if status != 200:
        raise RuntimeError(f"CRM state failed with HTTP {status}")

    status, integrations = get_json(f"{website_url}/api/integrations", {"Cookie": cookie})
    if status != 200:
        raise RuntimeError(f"CRM integrations failed with HTTP {status}")

    clients = state.get("clients") or []
    tasks = state.get("tasks") or []
    marketing_events = state.get("marketingEvents") or []
    client = next((item for item in clients if item.get("websiteClientId") == client_id), None)
    if not client:
        raise RuntimeError("Smoke client not found in CRM state")
    task = next((item for item in tasks if item.get("clientId") == client.get("id") and item.get("assignee") == "Продажи"), None)
    if not task:
        raise RuntimeError("Smoke sales task not found in CRM state")
    event = next(
        (
            item
            for item in marketing_events
            if item.get("type") == "lead.submit" and item.get("utmCampaign") == campaign
        ),
        None,
    )
    if not event:
        raise RuntimeError("Smoke lead.submit marketing event not found in CRM state")

    integration_event = next(
        (
            item
            for item in (integrations.get("events") or [])
            if item.get("type") == "lead.submit" and item.get("campaign") == campaign
        ),
        None,
    )
    if not integration_event:
        raise RuntimeError("Smoke lead.submit integration event not found in integrations inbox")

    print("CRM state verification: ok")
    print("CRM integrations verification: ok")


def main() -> int:
    parser = argparse.ArgumentParser(description="Smoke-test POST /api/site/leads through the website origin.")
    parser.add_argument("--website-url", default=os.getenv("WEBSITE_URL", DEFAULT_WEBSITE_URL))
    parser.add_argument("--client-id", default=os.getenv("SMOKE_SITE_CLIENT_ID", DEFAULT_CLIENT_ID))
    parser.add_argument("--campaign", default=os.getenv("SMOKE_UTM_CAMPAIGN", "local_site_lead_smoke"))
    parser.add_argument("--ref", default=os.getenv("SMOKE_REF", "IQB-SMOKE"))
    parser.add_argument("--skip-state-check", action="store_true")
    args = parser.parse_args()

    website_url = args.website_url.rstrip("/")
    if not is_local_url(website_url) and os.getenv("SMOKE_CREATE_LEAD") != "1":
        print(
            "Refusing to create a production website lead without SMOKE_CREATE_LEAD=1.",
            file=sys.stderr,
        )
        return 2

    payload = {
        "type": "lead.submit",
        "context": {
            "client_id": args.client_id,
            "utm_source": "smoke",
            "utm_medium": "site",
            "utm_campaign": args.campaign,
            "ref": args.ref,
            "landing_page": "/?smoke=site-lead",
        },
        "payload": {
            "name": "Smoke Lead IQ Barakah",
            "phone": "+70000000000",
            "telegram": "@iqb_smoke_lead",
            "program": "Диагностика",
            "offer": "Проверить свой потенциал — бесплатно",
            "button": "Проверить свой потенциал — бесплатно",
            "websiteClientId": args.client_id,
        },
    }

    status, response = post_json(f"{website_url}/api/site/leads", payload)
    if status != 201:
        print(f"Lead smoke failed: HTTP {status} {json.dumps(response, ensure_ascii=False)}", file=sys.stderr)
        return 1

    client = response.get("client") or {}
    event = response.get("event") or {}
    task = response.get("task") or {}
    checks = {
        "client.websiteClientId": client.get("websiteClientId") == args.client_id,
        "client.program": client.get("program") == "Диагностика",
        "event.type": event.get("type") == "lead.submit",
        "task.title": task.get("title") == "Связаться с новым лидом",
        "task.assignee": task.get("assignee") == "Продажи",
    }
    failed = [name for name, ok in checks.items() if not ok]
    if failed:
        print(f"Lead smoke failed checks: {', '.join(failed)}", file=sys.stderr)
        print(json.dumps(response, ensure_ascii=False, indent=2), file=sys.stderr)
        return 1

    print("Website lead smoke: ok")
    print(f"Client: {client.get('id')} · {client.get('name')} · {client.get('program')}")
    print(f"Event: {event.get('id')} · {event.get('type')} · {event.get('utmCampaign')}")
    print(f"Task: {task.get('id')} · {task.get('assignee')} · {task.get('status')}")
    if not args.skip_state_check:
        try:
            verify_state(website_url, args.client_id, args.campaign)
        except (RuntimeError, urllib.error.HTTPError, urllib.error.URLError) as exc:
            print(f"State verification failed: {exc}", file=sys.stderr)
            return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
