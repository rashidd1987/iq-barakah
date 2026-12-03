#!/usr/bin/env python3
"""Smoke a safe Telegram bridge worker over CRM notification_outbox.

The script does not call Telegram and does not read bot tokens. Actual delivery is not called.
It verifies the CRM bridge contract: a pending Telegram notification can be
claimed from the outbox and marked sent or failed through the existing status
endpoint.
"""

from __future__ import annotations

import argparse
import http.cookiejar
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path


DEFAULT_CRM_URL = "http://127.0.0.1:8776"
ROOT = Path(__file__).resolve().parents[1]


def is_local_url(url: str) -> bool:
    host = urllib.parse.urlparse(url).hostname or ""
    return host in {"127.0.0.1", "localhost", "::1"}


def read_bootstrap_credentials(crm_url: str) -> tuple[str, str] | None:
    if not is_local_url(crm_url):
        return None
    data_dir = Path(os.getenv("CRM_DATA_DIR") or ROOT / "data")
    file = data_dir / "bootstrap-admin.txt"
    if not file.exists():
        return None
    login = ""
    password = ""
    for line in file.read_text(encoding="utf-8").splitlines():
        if line.startswith("login="):
            login = line.split("=", 1)[1].strip()
        elif line.startswith("password="):
            password = line.split("=", 1)[1].strip()
    if login and password:
        return login, password
    return None


class Session:
    def __init__(self, crm_url: str, bridge_token: str = ""):
        self.crm_url = crm_url.rstrip("/")
        self.bridge_token = bridge_token
        self.cookies = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(self.cookies)
        )

    def request(
        self,
        path: str,
        method: str = "GET",
        payload: dict | None = None,
    ) -> tuple[int, dict | list]:
        body = None
        headers = {}
        if payload is not None:
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            headers["Content-Type"] = "application/json"
        if self.bridge_token:
            headers["X-CRM-Bridge-Token"] = self.bridge_token
        request = urllib.request.Request(
            f"{self.crm_url}{path}",
            data=body,
            headers=headers,
            method=method,
        )
        try:
            with self.opener.open(request, timeout=20) as response:
                raw = response.read().decode("utf-8")
                return response.status, json.loads(raw) if raw else {}
        except urllib.error.HTTPError as exc:
            raw = exc.read().decode("utf-8", errors="replace")
            try:
                payload = json.loads(raw)
            except json.JSONDecodeError:
                payload = {"error": raw}
            return exc.code, payload


def require_status(status: int, expected: int, payload: dict | list, step: str) -> None:
    if status != expected:
        raise RuntimeError(
            f"{step} failed: expected HTTP {expected}, got {status}: "
            f"{json.dumps(payload, ensure_ascii=False)}"
        )


def assert_dict(payload: dict | list, step: str) -> dict:
    if not isinstance(payload, dict):
        raise RuntimeError(f"{step} returned non-object payload")
    return payload


def assert_list(payload: dict | list, step: str) -> list:
    if not isinstance(payload, list):
        raise RuntimeError(f"{step} returned non-list payload")
    return payload


def login(session: Session, crm_url: str) -> None:
    credentials = read_bootstrap_credentials(crm_url)
    login_value = os.getenv("CRM_OWNER_LOGIN") or (credentials[0] if credentials else "")
    password_value = os.getenv("CRM_OWNER_PASSWORD") or (credentials[1] if credentials else "")
    if not login_value or not password_value:
        raise RuntimeError("CRM owner credentials are required for bridge worker smoke")
    status, payload = session.request(
        "/api/auth/login",
        "POST",
        {"login": login_value, "password": password_value},
    )
    require_status(status, 200, payload, "owner login")


def ensure_pending_ai_sales_notification(session: Session) -> dict:
    smoke_id = int(time.time() * 1000)
    telegram_id = f"780{str(smoke_id)[-6:]}"
    status, payload = session.request(
        "/api/clients",
        "POST",
        {
            "name": f"Bridge Smoke {smoke_id}",
            "telegramId": telegram_id,
            "program": "IQ Barakah Старт",
            "level": "I",
            "week": 1,
            "paid": 0,
            "source": "Telegram",
            "curator": "Продажи",
            "stage": "Ожидает оплату",
            "status": "Ожидает",
            "nextAction": "Bridge smoke: verify outbox worker",
        },
    )
    require_status(status, 201, payload, "create smoke client")
    client = assert_dict(payload, "create smoke client").get("client") or {}
    client_id = client.get("id")
    status, payload = session.request(
        "/api/sales/telegram/outbox",
        "POST",
        {
            "clientId": client_id,
            "title": "Bridge worker smoke",
            "message": "Ас-саляму алейкум! Это безопасный bridge smoke CRM.",
            "actionType": "bridge_worker_smoke",
        },
    )
    require_status(status, 201, payload, "queue smoke notification")
    notification = assert_dict(payload, "queue smoke notification").get("notification") or {}
    if notification.get("status") != "pending":
        raise RuntimeError("queued smoke notification is not pending")
    return notification


def pick_pending(session: Session, notification_id: str) -> dict:
    status, payload = session.request("/api/notifications/outbox?status=pending")
    require_status(status, 200, payload, "list pending outbox")
    rows = assert_list(payload, "list pending outbox")
    notification = next((row for row in rows if row.get("id") == notification_id), None)
    if not notification:
        raise RuntimeError("queued smoke notification was not visible in pending outbox")
    if notification.get("channel") != "telegram":
        raise RuntimeError("pending smoke notification is not telegram channel")
    if not str(notification.get("targetTelegramId") or "").strip():
        raise RuntimeError("pending smoke notification has no Telegram target")
    return notification


def mark_notification(session: Session, notification_id: str, result: str) -> dict:
    payload = {"status": result}
    if result == "sent":
        payload["providerMessageId"] = "bridge-smoke-redacted"
    else:
        payload["error"] = "bridge_smoke_provider_failed"
    status, response = session.request(
        f"/api/notifications/outbox/{urllib.parse.quote(notification_id)}/mark",
        "POST",
        payload,
    )
    require_status(status, 200, response, "mark outbox notification")
    marked = assert_dict(response, "mark outbox notification")
    if marked.get("status") != result:
        raise RuntimeError("marked notification did not keep requested status")
    if int(marked.get("attempts") or 0) < 1:
        raise RuntimeError("marked notification did not increment attempts")
    return marked


def main() -> int:
    parser = argparse.ArgumentParser(description="Smoke a safe Telegram bridge worker.")
    parser.add_argument("--crm-url", default=os.getenv("CRM_URL", DEFAULT_CRM_URL))
    parser.add_argument("--result", choices=("sent", "failed"), default=os.getenv("BRIDGE_SMOKE_RESULT", "sent"))
    parser.add_argument("--bridge-token", default=os.getenv("CRM_BRIDGE_TOKEN", ""))
    args = parser.parse_args()

    session = Session(args.crm_url, args.bridge_token)
    owner_session = session
    if args.bridge_token:
        owner_session = Session(args.crm_url)
    login(owner_session, args.crm_url)
    queued = ensure_pending_ai_sales_notification(owner_session)
    pending = pick_pending(session, str(queued["id"]))
    marked = mark_notification(session, str(pending["id"]), args.result)

    print(
        json.dumps(
            {
                "status": "ok",
                "crmUrl": args.crm_url.rstrip("/"),
                "bridgeWorkerSmoke": {
                    "claimedStatus": pending.get("status"),
                    "marked": marked.get("status"),
                    "attempts": marked.get("attempts"),
                    "channel": marked.get("channel"),
                    "source": marked.get("source"),
                    "targetTelegramId": "present",
                    "providerMessageId": "redacted" if marked.get("providerMessageId") else "",
                    "error": marked.get("error") or "",
                },
            },
            ensure_ascii=False,
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as error:
        print(
            json.dumps(
                {"status": "failed", "error": str(error)},
                ensure_ascii=False,
                indent=2,
            ),
            file=sys.stderr,
        )
        raise SystemExit(1)
