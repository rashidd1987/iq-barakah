#!/usr/bin/env python3
"""Rehearse CRM real-data mode in an isolated temporary database."""

from __future__ import annotations

import http.cookiejar
import json
import os
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
OWNER_LOGIN = "owner"
OWNER_PASSWORD = "real-data-smoke-password"


def free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return int(sock.getsockname()[1])


class Session:
    def __init__(self, base_url: str):
        self.base_url = base_url.rstrip("/")
        self.cookies = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(self.cookies)
        )

    def request(self, path: str, method: str = "GET", payload: dict | None = None) -> tuple[int, dict]:
        body = None
        headers = {}
        if payload is not None:
            body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
            headers["Content-Type"] = "application/json"
        request = urllib.request.Request(
            f"{self.base_url}{path}",
            data=body,
            headers=headers,
            method=method,
        )
        try:
            with self.opener.open(request, timeout=10) as response:
                raw = response.read().decode("utf-8")
                return response.status, json.loads(raw)
        except urllib.error.HTTPError as exc:
            raw = exc.read().decode("utf-8", errors="replace")
            try:
                payload = json.loads(raw)
            except json.JSONDecodeError:
                payload = {"error": raw}
            return exc.code, payload


def wait_for_health(base_url: str) -> dict:
    for _ in range(80):
        try:
            with urllib.request.urlopen(f"{base_url}/api/health", timeout=1) as response:
                return json.loads(response.read().decode("utf-8"))
        except OSError:
            time.sleep(0.1)
    raise RuntimeError("CRM real-data smoke server did not start")


def require_status(status: int, expected: int, payload: dict, step: str) -> None:
    if status != expected:
        raise RuntimeError(
            f"{step} failed: expected HTTP {expected}, got {status}: "
            f"{json.dumps(payload, ensure_ascii=False)}"
        )


def main() -> int:
    with tempfile.TemporaryDirectory(prefix="iqb-crm-real-data-") as temp_dir:
        port = free_port()
        base_url = f"http://127.0.0.1:{port}"
        env = os.environ.copy()
        env.update(
            {
                "CRM_DATA_DIR": temp_dir,
                "CRM_DEMO_BOOTSTRAP": "0",
                "CRM_OWNER_LOGIN": OWNER_LOGIN,
                "CRM_OWNER_PASSWORD": OWNER_PASSWORD,
            }
        )
        process = subprocess.Popen(
            ["python3", "server.py", "--port", str(port)],
            cwd=ROOT,
            env=env,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
        )
        try:
            health = wait_for_health(base_url)
            if health.get("demoBootstrap") is not False:
                raise RuntimeError(f"demoBootstrap should be false, got {health!r}")

            owner = Session(base_url)
            status, payload = owner.request(
                "/api/auth/login",
                "POST",
                {"login": OWNER_LOGIN, "password": OWNER_PASSWORD},
            )
            require_status(status, 200, payload, "owner login")

            status, state = owner.request("/api/state")
            require_status(status, 200, state, "initial state")
            if state.get("clients") or state.get("payments") or state.get("marketingEvents"):
                raise RuntimeError("real-data database is not empty before import")

            clients = [
                {
                    "name": "Амина Салихова",
                    "phone": "+79990000001",
                    "username": "@amina_iqb",
                    "gender": "Женщины",
                    "source": "telegram",
                    "utmMedium": "post",
                    "utmCampaign": "real_data_rehearsal",
                    "program": "IQ Barakah Старт",
                    "level": "I",
                    "week": 1,
                    "paid": 77000,
                    "status": "Активен",
                    "stage": "Оплачен",
                    "curator": "Куратор Амина",
                    "tasksDone": 4,
                    "quranPages": 18,
                    "deeds": 7,
                },
                {
                    "name": "Юсуф Каримов",
                    "phone": "+79990000002",
                    "username": "@yusuf_iqb",
                    "gender": "Мужчины",
                    "source": "site",
                    "utmMedium": "cpc",
                    "utmCampaign": "real_data_rehearsal",
                    "program": "Путь IQ Barakah",
                    "level": "II",
                    "week": 3,
                    "paid": 0,
                    "status": "Ожидает",
                    "stage": "Новый лид",
                    "curator": "Продажи",
                    "referredBy": "IQB-770000001",
                },
                {
                    "name": "Марьям Халид",
                    "phone": "+79990000003",
                    "username": "@maryam_iqb",
                    "gender": "Женщины",
                    "source": "referral",
                    "utmMedium": "referral",
                    "utmCampaign": "student_share",
                    "program": "Поток",
                    "level": "III",
                    "week": 6,
                    "paid": 39000,
                    "status": "Активен",
                    "stage": "Оплачен",
                    "curator": "Куратор Амина",
                    "referredBy": "IQB-770000001",
                    "tasksDone": 9,
                    "quranPages": 42,
                    "deeds": 15,
                },
                {
                    "name": "Юсуф Каримов",
                    "phone": "+79990000002",
                    "username": "@yusuf_iqb",
                    "source": "site",
                    "utmCampaign": "real_data_rehearsal_update",
                    "program": "IQ Barakah Старт",
                    "level": "I",
                    "week": 1,
                    "paid": 19000,
                    "status": "Ожидает",
                    "stage": "Ожидает оплату",
                    "paymentDue": "2026-06-25",
                    "curator": "Продажи",
                },
            ]
            status, imported = owner.request("/api/clients/import", "POST", {"clients": clients})
            require_status(status, 201, imported, "client import")
            if imported.get("errors"):
                raise RuntimeError(f"unexpected import errors: {imported['errors']!r}")

            status, state = owner.request("/api/state")
            require_status(status, 200, state, "state after import")
            crm_clients = state.get("clients") or []
            if len(crm_clients) != 3:
                raise RuntimeError(f"expected 3 deduplicated clients, got {len(crm_clients)}")
            if any(str(client.get("name", "")).startswith("Нура") for client in crm_clients):
                raise RuntimeError("demo client leaked into real-data database")

            yusuf = next(client for client in crm_clients if client["name"] == "Юсуф Каримов")
            status, invoice = owner.request(
                "/api/payments/invoice",
                "POST",
                {
                    "clientId": yusuf["id"],
                    "amount": 58000,
                    "purpose": "IQ Barakah Старт",
                    "dueAt": "2026-06-25",
                },
            )
            require_status(status, 201, invoice, "invoice creation")

            amina = next(client for client in crm_clients if client["name"] == "Амина Салихова")
            status, progress = owner.request(
                "/api/progress",
                "POST",
                {
                    "clientId": amina["id"],
                    "progress": 64,
                    "lessonsDone": 5,
                    "tasksDone": 6,
                    "quranPages": 24,
                    "deeds": 11,
                    "retentionRisk": "low",
                },
            )
            require_status(status, 201, progress, "progress update")

            status, event = owner.request(
                "/api/events",
                "POST",
                {
                    "type": "click",
                    "source": "site",
                    "context": {
                        "utm_source": "telegram",
                        "utm_medium": "post",
                        "utm_campaign": "real_data_rehearsal",
                        "ref": "IQB-REAL-SMOKE",
                        "landing_page": "/",
                    },
                },
            )
            require_status(status, 202, event, "marketing event")

            status, state = owner.request("/api/state")
            require_status(status, 200, state, "final state")
            status, integrations = owner.request("/api/integrations")
            require_status(status, 200, integrations, "integrations")
            if not any(
                alert.get("clientId") == yusuf["id"]
                and alert.get("type") == "Ожидает оплату"
                for alert in state.get("alerts") or []
            ):
                raise RuntimeError("invoice alert was not created for unpaid client")
            if integrations.get("counts", {}).get("click", 0) < 1:
                raise RuntimeError("marketing click was not visible in integrations")

            paid_cash = sum(
                float(payment.get("amount") or 0)
                for payment in state.get("payments") or []
                if payment.get("status") in {"paid", "pending"}
            )
            print("Real-data smoke: ok")
            print(f"Base URL: {base_url}")
            print(f"Clients: {len(state.get('clients') or [])}")
            print(f"Payments: {len(state.get('payments') or [])} · tracked {paid_cash:.0f} RUB")
            print(f"Tasks: {len(state.get('tasks') or [])}")
            print(f"Integrations: {integrations.get('totals', {}).get('integrationEvents', 0)} raw events")
            print("Demo bootstrap: disabled and verified empty before import")
            return 0
        finally:
            process.terminate()
            try:
                process.wait(timeout=5)
            except subprocess.TimeoutExpired:
                process.kill()
                process.wait(timeout=5)
            if process.stdout:
                process.stdout.close()


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except Exception as exc:
        print(f"Real-data smoke failed: {exc}", file=sys.stderr)
        raise SystemExit(1)
