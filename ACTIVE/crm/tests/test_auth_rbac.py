#!/usr/bin/env python3
"""Integration checks for CRM authentication and role scoping."""

from __future__ import annotations

import http.cookiejar
import io
import importlib.util
import json
import os
import socket
import sqlite3
import subprocess
import tempfile
import time
import unittest
import urllib.error
import urllib.request
from unittest.mock import patch
from urllib.parse import parse_qs, quote, urlparse
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]


def load_server_module():
    spec = importlib.util.spec_from_file_location("crm_server_under_test", ROOT / "server.py")
    module = importlib.util.module_from_spec(spec)
    assert spec.loader is not None
    spec.loader.exec_module(module)
    return module


def free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


class Client:
    def __init__(self, base_url: str):
        self.base_url = base_url
        self.cookies = http.cookiejar.CookieJar()
        self.opener = urllib.request.build_opener(
            urllib.request.HTTPCookieProcessor(self.cookies)
        )

    def request(
        self,
        path: str,
        method: str = "GET",
        payload: dict | None = None,
        headers: dict | None = None,
    ):
        data = None
        request_headers = dict(headers or {})
        if payload is not None:
            data = json.dumps(payload).encode("utf-8")
            request_headers["Content-Type"] = "application/json"
        request = urllib.request.Request(
            f"{self.base_url}{path}",
            data=data,
            headers=request_headers,
            method=method,
        )
        try:
            with self.opener.open(request, timeout=5) as response:
                return response.status, json.load(response)
        except urllib.error.HTTPError as error:
            try:
                return error.code, json.load(error)
            finally:
                error.close()


class FakeYooKassaResponse:
    def __enter__(self):
        return self

    def __exit__(self, *_args):
        return False

    def read(self, *_args):
        return json.dumps(
            {
                "id": "yk-payment-123",
                "confirmation": {
                    "confirmation_url": "https://yoomoney.ru/checkout/payments/v2/contract"
                },
            }
        ).encode("utf-8")


class FakeYandexMetricaResponse:
    def __init__(self, payload: dict):
        self.payload = payload

    def __enter__(self):
        return self

    def __exit__(self, *_args):
        return False

    def read(self, *_args):
        return json.dumps(self.payload).encode("utf-8")


class YooKassaCheckoutTest(unittest.TestCase):
    def test_checkout_request_uses_credentials_metadata_and_confirmation_url(self):
        server = load_server_module()
        captured = {}

        def fake_urlopen(request, timeout=0):
            captured["request"] = request
            captured["timeout"] = timeout
            return FakeYooKassaResponse()

        with patch.dict(
            os.environ,
            {
                "CRM_YOOKASSA_SHOP_ID": "shop-1",
                "CRM_YOOKASSA_SECRET_KEY": "secret-1",
            },
        ), patch.object(server, "urlopen", fake_urlopen):
            result = server.create_yookassa_checkout(
                invoice_id="invoice-test-1",
                client_id="42",
                amount=5000,
                currency="RUB",
                purpose="Путь IQ Barakah",
                return_url="https://iq-barakah.ru/iq-barakah.html",
                client={"utmCampaign": "start", "referredBy": "IQB-1"},
            )

        self.assertEqual(result["providerPaymentId"], "yk-payment-123")
        self.assertEqual(
            result["paymentUrl"],
            "https://yoomoney.ru/checkout/payments/v2/contract",
        )
        request = captured["request"]
        self.assertEqual(request.get_method(), "POST")
        self.assertEqual(request.headers["Idempotence-key"], "invoice-test-1")
        self.assertIn("Basic ", request.headers["Authorization"])
        body = json.loads(request.data.decode("utf-8"))
        self.assertEqual(body["amount"]["value"], "5000.00")
        self.assertEqual(body["confirmation"]["return_url"], "https://iq-barakah.ru/iq-barakah.html")
        self.assertEqual(body["metadata"]["clientId"], "42")
        self.assertEqual(body["metadata"]["invoiceId"], "invoice-test-1")

    def test_yookassa_status_sync_matches_existing_provider_payment_id(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                server.upsert_record(
                    database,
                    "clients",
                    {
                        "id": 42,
                        "name": "Тестовый ученик",
                        "stage": "Ожидает оплату",
                        "status": "Ожидает",
                        "paid": 0,
                        "paymentDue": "2026-06-24",
                    },
                )
                server.upsert_record(
                    database,
                    "payments",
                    {
                        "id": "pay-invoice-test-1",
                        "clientId": 42,
                        "invoiceId": "invoice-test-1",
                        "providerPaymentId": "yk-payment-123",
                        "amount": 5000,
                        "status": "pending",
                        "provider": "ЮKassa",
                        "providerMode": "checkout",
                    },
                )
                result = server.apply_yookassa_payment(
                    database,
                    {
                        "event": "payment.succeeded",
                        "paymentId": "yk-payment-123",
                        "invoiceId": "invoice-test-1",
                        "clientId": "42",
                        "amount": 5000,
                        "currency": "RUB",
                        "status": "paid",
                        "paid": True,
                        "metadata": {"invoiceId": "invoice-test-1", "clientId": "42"},
                    },
                )
                payments = server.read_collection(database, "payments")
                client = server.read_collection(database, "clients")[0]

        self.assertEqual(len(payments), 1)
        self.assertEqual(result["payment"]["id"], "pay-invoice-test-1")
        self.assertEqual(result["payment"]["status"], "paid")
        self.assertEqual(client["stage"], "Оплачен")
        self.assertEqual(client["status"], "Активен")
        self.assertEqual(client["paid"], 5000)

    def test_yookassa_status_sync_response_redacts_provider_payment_id(self):
        server = load_server_module()

        def fake_fetch(_payment_id):
            return {
                "id": "yk-provider-secret-1",
                "status": "succeeded",
                "paid": True,
                "amount": {"value": "5000.00", "currency": "RUB"},
                "metadata": {"invoiceId": "invoice-redacted-1", "clientId": "42"},
            }

        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                server.upsert_record(
                    database,
                    "clients",
                    {
                        "id": 42,
                        "name": "Тестовый ученик",
                        "stage": "Ожидает оплату",
                        "status": "Ожидает",
                        "paid": 0,
                    },
                )
                server.upsert_record(
                    database,
                    "payments",
                    {
                        "id": "pay-redacted-1",
                        "clientId": 42,
                        "invoiceId": "invoice-redacted-1",
                        "providerPaymentId": "yk-provider-secret-1",
                        "amount": 5000,
                        "status": "pending",
                        "provider": "ЮKassa",
                        "providerMode": "checkout",
                        "paymentUrl": "https://pay.example/private-link",
                    },
                )
                with patch.object(server, "fetch_yookassa_payment", fake_fetch):
                    result = server.sync_yookassa_payments(database, {"id": "owner-1", "role": "owner"}, {})

        self.assertEqual(result["checked"], 1)
        self.assertEqual(result["paid"], 1)
        self.assertEqual(result["payments"][0]["paymentId"], "pay-redacted-1")
        payload = json.dumps(result, ensure_ascii=False).lower()
        self.assertNotIn("yk-provider-secret-1", payload)
        self.assertNotIn("https://pay.example", payload)
        self.assertNotIn("secret", payload)
        self.assertNotIn("token", payload)

    def test_yookassa_status_sync_error_response_redacts_raw_provider_error(self):
        server = load_server_module()

        def fake_fetch(_payment_id):
            raise RuntimeError(
                "yookassa_status_failed: 401 secret=top-secret https://pay.example/private"
            )

        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                server.upsert_record(
                    database,
                    "clients",
                    {
                        "id": 43,
                        "name": "Тестовый ученик",
                        "stage": "Ожидает оплату",
                        "status": "Ожидает",
                    },
                )
                server.upsert_record(
                    database,
                    "payments",
                    {
                        "id": "pay-redacted-error",
                        "clientId": 43,
                        "invoiceId": "invoice-redacted-error",
                        "providerPaymentId": "yk-provider-secret-error",
                        "amount": 5000,
                        "status": "pending",
                        "provider": "ЮKassa",
                        "providerMode": "checkout",
                    },
                )
                with patch.object(server, "fetch_yookassa_payment", fake_fetch):
                    result = server.sync_yookassa_payments(database, {"id": "owner-1", "role": "owner"}, {})

        self.assertEqual(result["checked"], 0)
        self.assertEqual(result["errors"][0]["paymentId"], "pay-redacted-error")
        self.assertEqual(result["errors"][0]["error"], "provider_status_unavailable")
        payload = json.dumps(result, ensure_ascii=False).lower()
        self.assertNotIn("yk-provider-secret-error", payload)
        self.assertNotIn("top-secret", payload)
        self.assertNotIn("https://pay.example", payload)


class YandexMetricaApiTest(unittest.TestCase):
    def test_fetch_yandex_metrica_api_maps_totals_sources_and_campaigns(self):
        server = load_server_module()
        responses = [
            {
                "query": {"date1": "2026-06-01", "date2": "2026-06-22"},
                "totals": [120, 90, 310, 12.5, 2.58, 73.4],
            },
            {
                "data": [
                    {
                        "dimensions": [{"name": "Переходы из поисковых систем"}],
                        "metrics": [70, 55, 180, 10.1],
                    }
                ]
            },
            {
                "data": [
                    {
                        "dimensions": [{"name": "telegram_post"}],
                        "metrics": [33, 27, 88, 8.4],
                    }
                ]
            },
        ]
        captured_urls = []

        def fake_urlopen(request, timeout=0):
            captured_urls.append(request.full_url)
            return FakeYandexMetricaResponse(responses.pop(0))

        with patch.object(server, "YANDEX_METRICA_COUNTER_ID", "109552020"), patch.object(
            server, "YANDEX_METRICA_TOKEN", "token-test"
        ), patch.object(server, "urlopen", fake_urlopen):
            report = server.fetch_yandex_metrica_api()

        self.assertEqual(report["status"], "ok")
        self.assertEqual(report["totals"]["visits"], 120)
        self.assertEqual(report["totals"]["users"], 90)
        self.assertEqual(report["totals"]["bounceRate"], 12.5)
        self.assertEqual(report["sources"][0]["source"], "Переходы из поисковых систем")
        self.assertEqual(report["campaigns"][0]["campaign"], "telegram_post")
        self.assertEqual(len(captured_urls), 3)
        self.assertTrue(all("ids=109552020" in url for url in captured_urls))


class AdminAccessSummaryUnitTest(unittest.TestCase):
    def test_access_summary_prioritizes_safe_risk_rows(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            old_created_at = "2026-05-01T00:00:00+00:00"
            with server.connect() as database:
                database.execute(
                    "update crm_users set created_at = ?",
                    (old_created_at,),
                )
                database.execute(
                    """
                    insert into crm_users
                      (user_id, login, display_name, role, password_hash, is_active, created_at)
                    values (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        "owner-extra",
                        "owner-extra",
                        "Второй owner",
                        "owner",
                        server.password_hash("owner-extra-password"),
                        1,
                        old_created_at,
                    ),
                )
                database.execute(
                    """
                    insert into crm_users
                      (user_id, login, display_name, role, password_hash, is_active, created_at)
                    values (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        "curator-blocked",
                        "curator-blocked",
                        "Бывший куратор",
                        "curator",
                        server.password_hash("blocked-curator-password"),
                        0,
                        old_created_at,
                    ),
                )
                invite_token, _ = server.create_access_token(
                    database,
                    "curator-blocked",
                    "invite",
                    ttl_hours=6,
                )
                server.upsert_record(
                    database,
                    "audit_log",
                    {
                        "id": "audit-owner-recent",
                        "actor": "Owner",
                        "actorId": "owner",
                        "role": "owner",
                        "action": "Изменён доступ сотрудника",
                        "entityType": "user",
                        "entityId": "owner",
                        "detail": "owner · owner",
                        "createdAt": "2026-07-01T00:00:00+00:00",
                    },
                )
                summary = server.access_admin_summary(database)

        self.assertEqual(summary["counts"]["pendingInvites"], 1)
        self.assertGreaterEqual(summary["counts"]["accessRiskRows"], 3)
        risk_types = [row["type"] for row in summary["riskRows"]]
        self.assertIn("pending_invite", risk_types)
        self.assertIn("extra_owner", risk_types)
        self.assertIn("blocked_user", risk_types)
        self.assertIn("stale_access_audit", risk_types)
        self.assertEqual(summary["riskRows"][0]["severity"], "danger")
        self.assertTrue(summary["counts"]["staleAccessAudit"] >= 1)
        payload = json.dumps(summary["riskRows"], ensure_ascii=False).lower()
        self.assertNotIn(invite_token.lower(), payload)
        self.assertNotIn("password", payload)
        self.assertNotIn("secret", payload)
        self.assertNotIn("https://", payload)


class AdminAccessSessionRevokeUnitTest(unittest.TestCase):
    def test_revoke_inactive_user_sessions_returns_safe_counts(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                database.execute(
                    """
                    insert into crm_users
                      (user_id, login, display_name, role, password_hash, is_active)
                    values (?, ?, ?, ?, ?, ?)
                    """,
                    (
                        "curator-disabled",
                        "curator-disabled",
                        "Отключенный куратор",
                        "curator",
                        server.password_hash("disabled-curator-password"),
                        0,
                    ),
                )
                database.execute(
                    """
                    insert into crm_sessions (token_hash, user_id, expires_at)
                    values (?, ?, ?)
                    """,
                    (
                        "disabled-session-hash",
                        "curator-disabled",
                        "2099-01-01T00:00:00+00:00",
                    ),
                )
                result = server.revoke_access_sessions(
                    database,
                    mode="inactive_users",
                    actor_user_id="owner",
                )
                summary = server.access_session_summary(database)

        self.assertEqual(result["status"], "revoked")
        self.assertEqual(result["revokedSessions"], 1)
        self.assertEqual(result["affectedUsers"], ["curator-disabled"])
        self.assertEqual(summary["counts"]["inactiveUserSessions"], 0)
        payload = json.dumps(result, ensure_ascii=False).lower()
        self.assertNotIn("disabled-session-hash", payload)
        self.assertNotIn("token", payload)
        self.assertNotIn("password", payload)
        self.assertNotIn("secret", payload)


class AdminIntegrationDiagnosticsUnitTest(unittest.TestCase):
    def test_integration_admin_diagnostics_returns_safe_owner_summary(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                server.upsert_record(
                    database,
                    "clients",
                    {
                        "id": 501,
                        "name": "Telegram Клиент",
                        "source": "Telegram",
                        "telegramId": "700500",
                        "status": "Ожидает",
                    },
                )
                server.upsert_record(
                    database,
                    "payments",
                    {
                        "id": "pay-checkout-open",
                        "clientId": 501,
                        "invoiceId": "invoice-open",
                        "providerMode": "checkout",
                        "provider": "ЮKassa",
                        "amount": 5000,
                        "status": "pending",
                    },
                )
                server.upsert_record(
                    database,
                    "payments",
                    {
                        "id": "bot-payment-open",
                        "clientId": 501,
                        "providerMode": "bot_payments",
                        "provider": "Telegram bot",
                        "amount": 5000,
                        "status": "pending",
                    },
                )
                server.upsert_record(
                    database,
                    "marketing_events",
                    {
                        "id": "site-lead-1",
                        "type": "lead.submit",
                        "source": "site.lead",
                        "utmCampaign": "site_launch",
                        "ymClientId": "1719050000000000000",
                    },
                )
                database.execute(
                    "insert into integration_events (event_type, payload) values (?, ?)",
                    ("lead.submit", json.dumps({"source": "site.lead"}, ensure_ascii=False)),
                )
                server.upsert_record(
                    database,
                    "notification_outbox",
                    {
                        "id": "notification-1",
                        "status": "pending",
                        "createdAt": "2026-07-02T01:00:00+00:00",
                        "updatedAt": "2026-07-02T01:00:00+00:00",
                    },
                )
                server.upsert_record(
                    database,
                    "audit_log",
                    {
                        "id": "audit-bot-sync",
                        "action": "Синхронизирован Telegram bot",
                        "createdAt": "2026-07-02T01:05:00+00:00",
                    },
                )
                diagnostics = server.integration_admin_diagnostics(database)

        self.assertIn("generatedAt", diagnostics)
        self.assertEqual(diagnostics["yandex"]["status"], "waiting_credentials")
        self.assertEqual(diagnostics["yookassa"]["checkoutOpenPayments"], 1)
        self.assertEqual(diagnostics["yookassa"]["botPendingPayments"], 1)
        self.assertEqual(diagnostics["botSync"]["telegramClients"], 1)
        self.assertEqual(diagnostics["siteInbox"]["siteLeadEvents"], 1)
        self.assertEqual(diagnostics["telegramOutbox"]["pending"], 1)
        self.assertTrue(diagnostics["nextChecks"])
        payload = json.dumps(diagnostics, ensure_ascii=False).lower()
        self.assertNotIn("password", payload)
        self.assertNotIn("secret", payload)
        self.assertNotIn("token-test", payload)


class AdminFinanceCollectionsUnitTest(unittest.TestCase):
    def test_finance_collections_summary_prioritizes_safe_owner_actions(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                server.upsert_record(
                    database,
                    "clients",
                    {
                        "id": 701,
                        "name": "Ученик платежей",
                        "status": "Ожидает",
                    },
                )
                server.upsert_record(
                    database,
                    "payments",
                    {
                        "id": "pay-overdue",
                        "clientId": 701,
                        "amount": 9000,
                        "status": "pending",
                        "dueAt": (server.date.today() - server.timedelta(days=10)).isoformat(),
                        "purpose": "Месячный платёж",
                        "paymentUrl": "https://pay.example/private-link",
                    },
                )
                server.upsert_record(
                    database,
                    "payments",
                    {
                        "id": "pay-checkout",
                        "clientId": 701,
                        "amount": 5000,
                        "status": "waiting",
                        "dueAt": (server.date.today() + server.timedelta(days=10)).isoformat(),
                        "provider": "ЮKassa",
                        "providerMode": "checkout",
                        "providerPaymentId": "provider-secret-id",
                        "paymentUrl": "https://pay.example/checkout",
                    },
                )
                server.upsert_record(
                    database,
                    "payments",
                    {
                        "id": "pay-missing-link",
                        "clientId": 701,
                        "amount": 3000,
                        "status": "pending",
                        "dueAt": (server.date.today() + server.timedelta(days=11)).isoformat(),
                    },
                )
                summary = server.finance_collections_summary(database)

        self.assertEqual(summary["totals"]["openPayments"], 3)
        self.assertEqual(summary["totals"]["overduePayments"], 1)
        self.assertEqual(summary["totals"]["checkoutOpenPayments"], 1)
        self.assertEqual(summary["totals"]["missingPaymentLink"], 1)
        self.assertEqual(summary["totals"]["syncCandidates"], 1)
        self.assertEqual([row["risk"] for row in summary["rows"]], [
            "overdue",
            "checkout_status",
            "missing_payment_link",
        ])
        self.assertTrue(summary["nextChecks"])
        payload = json.dumps(summary, ensure_ascii=False).lower()
        self.assertNotIn("https://pay.example", payload)
        self.assertNotIn("provider-secret-id", payload)
        self.assertNotIn("password", payload)
        self.assertNotIn("secret", payload)
        self.assertNotIn("token", payload)


class AdminTaskAccountabilityUnitTest(unittest.TestCase):
    def test_task_accountability_summary_prioritizes_owner_follow_up(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                server.upsert_record(
                    database,
                    "clients",
                    {
                        "id": 801,
                        "name": "Ученик задач",
                        "status": "Активен",
                    },
                )
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "task-overdue",
                        "title": "Просроченная задача",
                        "clientId": 801,
                        "assignee": "Куратор",
                        "status": "doing",
                        "dueAt": "2026-06-01",
                    },
                )
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "task-unassigned",
                        "title": "Без ответственного",
                        "clientId": 801,
                        "status": "todo",
                        "dueAt": (server.date.today() + server.timedelta(days=10)).isoformat(),
                    },
                )
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "task-ai",
                        "title": "AI follow-up",
                        "clientId": 801,
                        "assignee": "Рашид",
                        "status": "todo",
                        "source": "ai",
                        "aiSourceScreen": "finance",
                        "aiActionType": "collect_debt",
                    },
                )
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "task-done-empty",
                        "title": "Закрыто без результата",
                        "clientId": 801,
                        "assignee": "Рашид",
                        "status": "done",
                    },
                )
                summary = server.task_accountability_summary(database)

        self.assertEqual(summary["totals"]["totalTasks"], 4)
        self.assertEqual(summary["totals"]["activeTasks"], 3)
        self.assertEqual(summary["totals"]["overdueTasks"], 1)
        self.assertEqual(summary["totals"]["unassigned"], 1)
        self.assertEqual(summary["totals"]["aiNoResult"], 1)
        self.assertEqual(summary["totals"]["doneWithoutResult"], 1)
        self.assertEqual(summary["proofClosure"]["total"], 1)
        self.assertEqual(summary["proofClosure"]["rows"][0]["taskId"], "task-done-empty")
        self.assertIn("proof review", summary["proofClosure"]["ownerAction"])
        self.assertEqual(
            [row["risk"] for row in summary["rows"]],
            ["overdue", "unassigned", "ai_no_result", "done_without_result"],
        )
        self.assertEqual(summary["rows"][2]["followUpStatus"], "no_result")
        self.assertTrue(summary["nextChecks"])
        self.assertTrue(any("proof review" in check for check in summary["nextChecks"]))
        payload = json.dumps(summary, ensure_ascii=False).lower()
        self.assertNotIn("password", payload)
        self.assertNotIn("secret", payload)
        self.assertNotIn("token", payload)
        self.assertNotIn("https://", payload)


class AdminTeamAccountabilityUnitTest(unittest.TestCase):
    def test_team_accountability_exposes_safe_role_load_summary(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                database.execute("delete from crm_users")
                for user in (
                    {
                        "user_id": "owner",
                        "login": "owner",
                        "display_name": "Рашид",
                        "role": "owner",
                        "password_hash": server.password_hash("owner-pass"),
                        "is_active": 1,
                    },
                    {
                        "user_id": "curator-1",
                        "login": "amina",
                        "display_name": "Куратор Амина",
                        "role": "curator",
                        "password_hash": server.password_hash("curator-pass"),
                        "is_active": 0,
                    },
                    {
                        "user_id": "sales-1",
                        "login": "sales",
                        "display_name": "Продажи",
                        "role": "sales",
                        "password_hash": server.password_hash("sales-pass"),
                        "is_active": 1,
                    },
                ):
                    database.execute(
                        """
                        insert into crm_users (
                            user_id,
                            login,
                            display_name,
                            role,
                            password_hash,
                            is_active,
                            created_at
                        ) values (?, ?, ?, ?, ?, ?, ?)
                        """,
                        (
                            user["user_id"],
                            user["login"],
                            user["display_name"],
                            user["role"],
                            user["password_hash"],
                            user["is_active"],
                            "2026-07-03T00:00:00+00:00",
                        ),
                    )
                server.upsert_record(
                    database,
                    "clients",
                    {
                        "id": 1001,
                        "name": "Клиент куратора",
                        "status": "Активен",
                        "curator": "Куратор Амина",
                    },
                )
                server.upsert_record(
                    database,
                    "payments",
                    {
                        "id": "payment-role-risk",
                        "clientId": 1001,
                        "status": "pending",
                        "amount": 5000,
                    },
                )
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "task-role-overdue",
                        "title": "Просроченная задача",
                        "clientId": 1001,
                        "assignee": "Куратор Амина",
                        "status": "todo",
                        "dueAt": "2026-07-01",
                    },
                )
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "task-role-proof-gap",
                        "title": "Закрыто без результата",
                        "clientId": 1001,
                        "assignee": "Куратор Амина",
                        "status": "done",
                    },
                )
                server.upsert_record(
                    database,
                    "alerts",
                    {
                        "id": "alert-role-open",
                        "title": "Нужен owner review",
                        "owner": "Куратор Амина",
                        "status": "open",
                    },
                )
                summary = server.team_accountability_summary(database)

        self.assertGreaterEqual(summary["totals"]["teamMembers"], 2)
        self.assertIn("roleLoad", summary)
        self.assertTrue(summary["roleLoad"]["rows"])
        curator_role = next(
            row for row in summary["roleLoad"]["rows"] if row["role"] == "curator"
        )
        self.assertEqual(curator_role["activeUsers"], 0)
        self.assertEqual(curator_role["inactiveUsers"], 1)
        self.assertEqual(curator_role["assignedClients"], 1)
        self.assertEqual(curator_role["openTasks"], 1)
        self.assertEqual(curator_role["overdueTasks"], 1)
        self.assertEqual(curator_role["proofGapTasks"], 1)
        self.assertEqual(curator_role["paymentRiskClients"], 1)
        self.assertEqual(curator_role["openAlerts"], 1)
        self.assertIn("Назначить активного сотрудника", curator_role["ownerAction"])
        self.assertEqual(
            summary["roleLoad"]["totals"]["rolesWithoutActiveOwner"],
            1,
        )
        payload = json.dumps(summary, ensure_ascii=False).lower()
        self.assertNotIn("password", payload)
        self.assertNotIn("secret", payload)
        self.assertNotIn("token", payload)
        self.assertNotIn("https://", payload)
        self.assertNotIn("paymenturl", payload)
        self.assertNotIn("accesslink", payload)


class AdminClientFollowUpUnitTest(unittest.TestCase):
    def test_client_follow_up_summary_prioritizes_safe_owner_actions(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                server.upsert_record(
                    database,
                    "clients",
                    {
                        "id": 901,
                        "name": "Ученик follow-up",
                        "program": "IQ Barakah Старт",
                        "status": "Ожидает",
                        "stage": "Ожидает оплату",
                        "curator": "Куратор",
                    },
                )
                server.upsert_record(
                    database,
                    "clients",
                    {
                        "id": 902,
                        "name": "Ученик прогресса",
                        "program": "Путь IQ Barakah - 5 000 ₽/мес",
                        "status": "Активен",
                        "stage": "Учится",
                        "curator": "Куратор",
                    },
                )
                server.upsert_record(
                    database,
                    "payments",
                    {
                        "id": "pay-client-overdue",
                        "clientId": 901,
                        "amount": 12000,
                        "status": "pending",
                        "dueAt": "2026-06-01",
                        "paymentUrl": "https://pay.example/client-secret-link",
                        "providerPaymentId": "provider-secret-id",
                    },
                )
                server.upsert_record(
                    database,
                    "learning_progress",
                    {
                        "clientId": 902,
                        "progress": 20,
                        "retentionRisk": "high",
                    },
                )
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "task-client-gap",
                        "title": "Позвонить ученику",
                        "clientId": 902,
                        "assignee": "Куратор",
                        "status": "todo",
                        "dueAt": "2026-06-02",
                    },
                )
                summary = server.client_follow_up_summary(database)

        self.assertEqual(summary["totals"]["needsFollowUp"], 2)
        self.assertEqual(summary["totals"]["paymentRiskClients"], 1)
        self.assertEqual(summary["totals"]["progressRiskClients"], 1)
        self.assertEqual(summary["totals"]["taskRiskClients"], 1)
        self.assertEqual(summary["totals"]["overduePaymentAmount"], 12000)
        self.assertEqual([row["risk"] for row in summary["rows"]], [
            "payment_overdue",
            "progress_risk",
        ])
        self.assertIn("task_overdue", summary["rows"][1]["riskLabels"])
        self.assertTrue(summary["nextChecks"])
        payload = json.dumps(summary, ensure_ascii=False).lower()
        self.assertNotIn("https://pay.example", payload)
        self.assertNotIn("provider-secret-id", payload)
        self.assertNotIn("password", payload)
        self.assertNotIn("secret", payload)
        self.assertNotIn("token", payload)
        self.assertNotIn("access link", payload)


class AdminLearningProgressUnitTest(unittest.TestCase):
    def test_learning_progress_summary_prioritizes_safe_owner_actions(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                for client in (
                    {
                        "id": 811,
                        "name": "Активный без прогресса",
                        "program": "IQ Barakah Старт",
                        "status": "Активен",
                        "stage": "Учится",
                        "curator": "Куратор",
                        "phone": "+79990000000",
                    },
                    {
                        "id": 812,
                        "name": "High risk ученик",
                        "program": "Путь IQ Barakah - 5 000 ₽/мес",
                        "status": "Активен",
                        "stage": "Оплачен",
                        "curator": "Куратор",
                        "email": "private@example.com",
                    },
                    {
                        "id": 813,
                        "name": "Просрочка задания",
                        "program": "Поток",
                        "status": "Активен",
                        "stage": "Учится",
                        "curator": "Методист",
                    },
                    {
                        "id": 814,
                        "name": "Нет учебной задачи",
                        "program": "Лидер Уммы",
                        "status": "Активен",
                        "stage": "Учится",
                        "curator": "Куратор",
                    },
                ):
                    server.upsert_record(database, "clients", client)
                server.upsert_record(
                    database,
                    "learning_progress",
                    {
                        "clientId": 812,
                        "progress": 20,
                        "retentionRisk": "high",
                        "week": 2,
                        "level": "I",
                        "lessonsDone": 1,
                        "tasksDone": 0,
                        "quranPages": 3,
                        "deeds": 1,
                        "lastActivity": "2020-01-01T00:00:00+00:00",
                        "accessLink": "https://crm.example/private-progress",
                    },
                )
                server.upsert_record(
                    database,
                    "learning_progress",
                    {
                        "clientId": 813,
                        "progress": 65,
                        "retentionRisk": "low",
                        "week": 4,
                        "level": "II",
                        "lastActivity": "2999-07-01T00:00:00+00:00",
                    },
                )
                server.upsert_record(
                    database,
                    "learning_progress",
                    {
                        "clientId": 814,
                        "progress": 80,
                        "retentionRisk": "low",
                        "week": 5,
                        "level": "III",
                        "lastActivity": "2999-07-01T00:00:00+00:00",
                    },
                )
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "task-learning-open",
                        "title": "Учебный план",
                        "clientId": 812,
                        "assignee": "Куратор",
                        "status": "todo",
                        "dueAt": "2999-08-01",
                        "accessLink": "https://crm.example/private-task",
                    },
                )
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "task-learning-overdue",
                        "title": "Проверить урок",
                        "clientId": 813,
                        "assignee": "Методист",
                        "status": "todo",
                        "dueAt": "2020-01-01",
                    },
                )
                summary = server.learning_progress_accountability_summary(database)

        self.assertEqual(summary["totals"]["students"], 4)
        self.assertEqual(summary["totals"]["trackedProgress"], 3)
        self.assertEqual(summary["totals"]["missingProgress"], 1)
        self.assertEqual(summary["totals"]["retentionHigh"], 1)
        self.assertEqual(summary["totals"]["lowProgress"], 1)
        self.assertGreaterEqual(summary["totals"]["staleActivity"], 1)
        self.assertEqual(summary["totals"]["missingLearningTask"], 2)
        self.assertEqual(summary["totals"]["overdueLearningTasks"], 1)
        self.assertEqual(
            [row["risk"] for row in summary["rows"]],
            [
                "progress_missing",
                "retention_high",
                "learning_task_overdue",
                "missing_learning_task",
            ],
        )
        self.assertTrue(summary["nextChecks"])
        payload = json.dumps(summary, ensure_ascii=False).lower()
        self.assertNotIn("+7999", payload)
        self.assertNotIn("private@example.com", payload)
        self.assertNotIn("https://crm.example", payload)
        self.assertNotIn("accesslink", payload)
        self.assertNotIn("paymenturl", payload)
        self.assertNotIn("providerpayload", payload)
        self.assertNotIn("password", payload)
        self.assertNotIn("secret", payload)
        self.assertNotIn("token", payload)


class AdminSalesPipelineUnitTest(unittest.TestCase):
    def test_sales_pipeline_summary_prioritizes_safe_owner_actions(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                for client in (
                    {
                        "id": 701,
                        "name": "Лид просрочка оплаты",
                        "stage": "Ожидает оплату",
                        "status": "Ожидает",
                        "program": "IQ Barakah Старт",
                        "source": "Сайт",
                        "utmCampaign": "launch",
                        "phone": "+79990000000",
                        "contact": "+79990000000",
                    },
                    {
                        "id": 702,
                        "name": "Лид просрочка шага",
                        "stage": "Диагностика",
                        "status": "Ожидает",
                        "source": "Telegram",
                    },
                    {
                        "id": 703,
                        "name": "Лид без задачи",
                        "stage": "Новый лид",
                        "status": "Новый",
                        "source": "Сайт",
                        "phone": "+79990000003",
                    },
                    {
                        "id": 704,
                        "name": "Лид без атрибуции",
                        "stage": "Предложение",
                        "status": "Ожидает",
                    },
                ):
                    server.upsert_record(database, "clients", client)
                    server.upsert_record(
                        database,
                        "leads",
                        {
                            "id": f"lead-{client['id']}",
                            "clientId": client["id"],
                            "source": client.get("source") or "",
                            "contact": "private-contact",
                        },
                    )
                server.upsert_record(
                    database,
                    "payments",
                    {
                        "id": "pay-sales-overdue",
                        "clientId": 701,
                        "amount": 15000,
                        "status": "pending",
                        "dueAt": "2026-06-01",
                        "paymentUrl": "https://pay.example/sales-secret-link",
                        "providerPayload": {"token": "provider-token"},
                    },
                )
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "task-sales-overdue",
                        "title": "Провести диагностику",
                        "clientId": 702,
                        "assignee": "Продажи",
                        "status": "todo",
                        "dueAt": "2026-06-02",
                    },
                )
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "task-sales-attribution",
                        "title": "Отправить предложение",
                        "clientId": 704,
                        "assignee": "Продажи",
                        "status": "todo",
                        "dueAt": (server.date.today() + server.timedelta(days=10)).isoformat(),
                    },
                )
                server.upsert_record(
                    database,
                    "marketing_events",
                    {
                        "id": "event-sales-lead",
                        "clientId": 701,
                        "type": "lead.submit",
                        "source": "site.lead",
                        "utmCampaign": "launch",
                        "contact": "secret-contact",
                    },
                )
                summary = server.sales_pipeline_summary(database)

        self.assertEqual(summary["totals"]["pipelineClients"], 4)
        self.assertEqual(summary["totals"]["newLeads"], 1)
        self.assertEqual(summary["totals"]["qualificationDue"], 1)
        self.assertEqual(summary["totals"]["proposalDue"], 1)
        self.assertEqual(summary["totals"]["paymentDue"], 1)
        self.assertEqual(summary["totals"]["missingNextTask"], 2)
        self.assertEqual(summary["totals"]["overdueTasks"], 1)
        self.assertEqual(summary["totals"]["missingAttribution"], 1)
        self.assertEqual(summary["totals"]["openPaymentAmount"], 15000)
        self.assertEqual(
            [row["risk"] for row in summary["rows"]],
            [
                "payment_overdue",
                "next_step_overdue",
                "missing_next_task",
                "missing_attribution",
            ],
        )
        self.assertTrue(summary["nextChecks"])
        payload = json.dumps(summary, ensure_ascii=False).lower()
        self.assertNotIn("+7999", payload)
        self.assertNotIn("private-contact", payload)
        self.assertNotIn("secret-contact", payload)
        self.assertNotIn("paymenturl", payload)
        self.assertNotIn("providerpayload", payload)
        self.assertNotIn("provider-token", payload)
        self.assertNotIn("password", payload)
        self.assertNotIn("secret", payload)
        self.assertNotIn("token", payload)
        self.assertNotIn("https://", payload)


class AdminReferralAccountabilityUnitTest(unittest.TestCase):
    def test_referral_accountability_summary_prioritizes_safe_owner_actions(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                for client in (
                    {
                        "id": 801,
                        "name": "Реферер без оплаты",
                        "referralCode": "IQB-REF-801",
                        "username": "private-user-token",
                    },
                    {
                        "id": 802,
                        "name": "Приглашённый ждёт оплату",
                        "referredBy": "IQB-REF-801",
                        "stage": "Ожидает оплату",
                        "contact": "+79990000000",
                    },
                    {
                        "id": 811,
                        "name": "Реферер частичный",
                        "referralCode": "IQB-REF-811",
                        "accessLink": "https://private.example/referrer",
                    },
                    {
                        "id": 812,
                        "name": "Оплаченный приглашённый",
                        "referredBy": "IQB-REF-811",
                        "stage": "Оплачен",
                        "deeds": 3,
                        "quranPages": 12,
                    },
                    {
                        "id": 813,
                        "name": "Второй приглашённый",
                        "referredBy": "IQB-REF-811",
                        "stage": "Ожидает оплату",
                    },
                    {
                        "id": 821,
                        "name": "Реферер к выплате",
                        "referralCode": "IQB-REF-821",
                    },
                    {
                        "id": 822,
                        "name": "Оплачен полностью",
                        "referredBy": "IQB-REF-821",
                        "stage": "Оплачен",
                    },
                ):
                    server.upsert_record(database, "clients", client)
                for payment in (
                    {
                        "id": "pay-ref-812",
                        "clientId": 812,
                        "amount": 20000,
                        "status": "paid",
                        "paymentUrl": "https://pay.example/ref-secret-link",
                        "providerPayload": {"token": "provider-token"},
                    },
                    {
                        "id": "pay-ref-822",
                        "clientId": 822,
                        "amount": 10000,
                        "status": "paid",
                    },
                ):
                    server.upsert_record(database, "payments", payment)
                summary = server.referral_accountability_summary(database)

        self.assertEqual(summary["totals"]["referrers"], 3)
        self.assertEqual(summary["totals"]["invited"], 4)
        self.assertEqual(summary["totals"]["paidInvited"], 2)
        self.assertEqual(summary["totals"]["unpaidInvited"], 2)
        self.assertEqual(summary["totals"]["revenue"], 30000)
        self.assertEqual(summary["totals"]["payout"], 3000)
        self.assertEqual(summary["totals"]["charity"], 6000)
        self.assertEqual(summary["totals"]["needsOwnerAction"], 3)
        self.assertEqual(
            [row["risk"] for row in summary["rows"]],
            ["invited_without_payment", "partial_conversion", "payout_ready"],
        )
        self.assertEqual(summary["rows"][0]["referralCode"], "IQB-REF-801")
        self.assertTrue(summary["nextChecks"])
        payload = json.dumps(summary, ensure_ascii=False).lower()
        self.assertNotIn("shareurl", payload)
        self.assertNotIn("private-user-token", payload)
        self.assertNotIn("+7999", payload)
        self.assertNotIn("https://", payload)
        self.assertNotIn("providerpayload", payload)
        self.assertNotIn("provider-token", payload)
        self.assertNotIn("password", payload)
        self.assertNotIn("secret", payload)
        self.assertNotIn("token", payload)


class AdminDataQualityUnitTest(unittest.TestCase):
    def test_data_quality_summary_prioritizes_safe_owner_actions(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                for client in (
                    {
                        "id": 701,
                        "name": "Дубль клиента",
                        "status": "Активен",
                        "curator": "",
                        "phone": "+79990000000",
                    },
                    {
                        "id": 702,
                        "name": "  дубль   клиента ",
                        "status": "Активен",
                        "curator": "Куратор",
                        "email": "private@example.com",
                    },
                ):
                    server.upsert_record(database, "clients", client)
                server.upsert_record(
                    database,
                    "payments",
                    {
                        "id": "pay-orphan-secret",
                        "clientId": 999,
                        "amount": 0,
                        "status": "pending",
                        "paymentUrl": "https://pay.example/private",
                        "providerPayload": {"secret": "provider-secret"},
                    },
                )
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "task-no-owner",
                        "clientId": 701,
                        "status": "todo",
                        "assignee": "",
                        "accessLink": "https://crm.example/private-task",
                    },
                )
                server.upsert_record(
                    database,
                    "learning_progress",
                    {"clientId": 999, "progress": 15},
                )
                server.upsert_record(
                    database,
                    "leads",
                    {"id": "lead-orphan", "clientId": 999, "contact": "secret-contact"},
                )
                server.upsert_record(
                    database,
                    "notification_outbox",
                    {
                        "id": "notify-orphan",
                        "alertId": "alert-missing",
                        "message": "Private notification body",
                    },
                )
                summary = server.data_quality_summary(database)

        issues = {row["issue"]: row for row in summary["rows"]}
        self.assertEqual(summary["totals"]["clients"], 2)
        self.assertGreaterEqual(summary["totals"]["dangerIssues"], 2)
        self.assertEqual(issues["duplicate_client_names"]["count"], 2)
        self.assertEqual(issues["orphan_payments"]["sampleIds"], ["pay-orphan-secret"])
        self.assertEqual(issues["clients_without_curator"]["sampleIds"], ["701"])
        self.assertEqual(issues["tasks_without_owner"]["sampleIds"], ["task-no-owner"])
        self.assertEqual(issues["orphan_progress"]["sampleIds"], ["999"])
        self.assertEqual(issues["orphan_leads"]["sampleIds"], ["lead-orphan"])
        self.assertEqual(issues["orphan_notifications"]["sampleIds"], ["notify-orphan"])
        self.assertTrue(summary["nextChecks"])
        payload = json.dumps(summary, ensure_ascii=False).lower()
        self.assertNotIn("+7999", payload)
        self.assertNotIn("private@example.com", payload)
        self.assertNotIn("https://pay.example", payload)
        self.assertNotIn("provider-secret", payload)
        self.assertNotIn("private notification body", payload)
        self.assertNotIn("password", payload)
        self.assertNotIn("token", payload)


class AiTaskMetadataUnitTest(unittest.TestCase):
    def test_ai_task_metadata_and_follow_up_status_are_persisted(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                server.upsert_record(
                    database,
                    "clients",
                    {
                        "id": 2,
                        "name": "Ученик оплаты",
                        "status": "Ожидает",
                        "stage": "Ожидает оплату",
                        "curator": "Продажи",
                        "paid": 0,
                    },
                )
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "task-existing-1",
                        "title": "Старый контроль",
                        "clientId": 2,
                        "client": "Ученик оплаты",
                        "assignee": "Продажи",
                        "status": "todo",
                    },
                )
                server.upsert_record(
                    database,
                    "payments",
                    {
                        "id": "pay-existing-1",
                        "clientId": 2,
                        "amount": 5000,
                        "status": "pending",
                    },
                )
                recommendation = server.build_ai_recommendation(
                    database,
                    {"id": "owner-1", "name": "Рашид", "role": "owner"},
                    {"screen": "finance", "action": "collect_debt", "clientId": 2},
                )

        self.assertEqual(recommendation["task"]["aiActionType"], "collect_debt")
        self.assertEqual(recommendation["task"]["aiSourceScreen"], "finance")
        self.assertEqual(recommendation["task"]["followUpStatus"], "no_result")
        self.assertEqual(recommendation["alert"]["aiActionType"], "collect_debt")
        self.assertEqual(recommendation["audit"]["aiSourceScreen"], "finance")

        task = dict(recommendation["task"])
        task["result"] = "Собран список оплат и следующий шаг."
        task = server.enrich_ai_task(task)
        self.assertEqual(task["followUpStatus"], "follow_up")

        task["status"] = "done"
        task = server.enrich_ai_task(task)
        self.assertEqual(task["followUpStatus"], "done")


class AdminAiAccountabilityUnitTest(unittest.TestCase):
    def test_ai_accountability_summary_prioritizes_safe_owner_actions(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "ai-overdue",
                        "title": "AI просрочил оплату",
                        "assignee": "Рашид",
                        "status": "todo",
                        "dueAt": "2026-06-01",
                        "source": "ai",
                        "aiSourceScreen": "finance",
                        "aiActionType": "collect_debt",
                        "detail": "secret token https://private.example",
                    },
                )
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "ai-follow-up",
                        "title": "AI нужен дожим",
                        "assignee": "CMO",
                        "status": "doing",
                        "source": "ai",
                        "aiSourceScreen": "marketing",
                        "aiActionType": "audit_marketing",
                        "result": "Первый контакт есть, нужен следующий шаг",
                    },
                )
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "owner-today-open",
                        "title": "Owner today проверить факт",
                        "assignee": "Owner",
                        "status": "todo",
                        "dueAt": "2026-06-01",
                        "source": "owner_today",
                        "aiSourceScreen": "reports",
                        "aiActionType": "owner_today_action",
                        "autoKey": "owner-today-risk",
                        "detail": "secret token https://private.example",
                    },
                )
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "owner-today-done",
                        "title": "Owner today закрыт",
                        "assignee": "Owner",
                        "status": "done",
                        "dueAt": "2026-07-04",
                        "source": "owner_today",
                        "aiSourceScreen": "reports",
                        "aiActionType": "owner_today_action",
                        "autoKey": "owner-today-done",
                        "result": "Proof закрыт без ссылок",
                    },
                )
                server.upsert_record(
                    database,
                    "tasks",
                    {
                        "id": "manual-task",
                        "title": "Ручная задача",
                        "status": "todo",
                    },
                )
                server.upsert_record(
                    database,
                    "audit_log",
                    {
                        "id": "audit-ai-test",
                        "actor": "Джарвас",
                        "action": "AI создал действие",
                        "detail": "password secret token https://private.example",
                        "aiSourceScreen": "finance",
                        "aiActionType": "collect_debt",
                        "createdAt": "2026-07-02T08:00:00+03:00",
                    },
                )
                summary = server.ai_accountability_summary(database)

        self.assertEqual(summary["totals"]["aiTasks"], 4)
        self.assertEqual(summary["totals"]["noResult"], 2)
        self.assertEqual(summary["totals"]["needsFollowUp"], 1)
        self.assertEqual(summary["totals"]["done"], 1)
        self.assertEqual(summary["totals"]["overdueNoResult"], 2)
        self.assertEqual(summary["totals"]["aiAuditEvents"], 1)
        self.assertEqual(summary["totals"]["sourceScreens"], 3)
        self.assertEqual(summary["totals"]["actionTypes"], 3)
        self.assertEqual(
            [row["risk"] for row in summary["rows"]],
            ["overdue_no_result", "overdue_no_result", "follow_up", "done"],
        )
        self.assertEqual(summary["rows"][0]["aiSourceScreen"], "finance")
        self.assertEqual(summary["ownerToday"]["total"], 2)
        self.assertEqual(summary["ownerToday"]["open"], 1)
        self.assertEqual(summary["ownerToday"]["closed"], 1)
        self.assertEqual(summary["ownerToday"]["noResult"], 1)
        self.assertEqual(summary["ownerToday"]["overdueNoResult"], 1)
        self.assertEqual(summary["ownerToday"]["rows"][0]["taskId"], "owner-today-open")
        self.assertEqual(summary["ownerToday"]["rows"][0]["proofState"], "needs_result")
        self.assertTrue(any("owner_today" in check for check in summary["nextChecks"]))
        source_counts = {row["source"]: row["tasks"] for row in summary["sources"]}
        self.assertEqual(source_counts["reports"], 2)
        self.assertEqual(source_counts["finance"], 1)
        self.assertEqual(source_counts["marketing"], 1)
        self.assertTrue(summary["recentAudit"])
        self.assertTrue(summary["nextChecks"])
        payload = json.dumps(summary, ensure_ascii=False).lower()
        self.assertNotIn("password", payload)
        self.assertNotIn("secret", payload)
        self.assertNotIn("token", payload)
        self.assertNotIn("https://", payload)


class AdminNotificationAccountabilityUnitTest(unittest.TestCase):
    def test_notification_outbox_accountability_prioritizes_safe_owner_actions(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                for notification in (
                    {
                        "id": "notify-stale",
                        "alertId": "alert-stale",
                        "channel": "telegram",
                        "status": "pending",
                        "targetRole": "owner",
                        "targetName": "Рашид",
                        "title": "Просрочка оплаты",
                        "message": "secret token https://private.example",
                        "severity": "danger",
                        "createdAt": "2026-06-01T00:00:00+00:00",
                        "updatedAt": "2026-06-01T00:00:00+00:00",
                        "attempts": 0,
                        "providerPayload": {"token": "token-test"},
                    },
                    {
                        "id": "notify-failed",
                        "alertId": "alert-failed",
                        "channel": "telegram",
                        "status": "failed",
                        "targetRole": "owner",
                        "title": "Bridge error",
                        "message": "password secret",
                        "severity": "warning",
                        "createdAt": "2026-07-02T00:00:00+00:00",
                        "updatedAt": "2026-07-02T00:00:00+00:00",
                        "attempts": 2,
                        "error": "token invalid",
                    },
                    {
                        "id": "notify-sent",
                        "alertId": "alert-sent",
                        "channel": "telegram",
                        "status": "sent",
                        "targetRole": "owner",
                        "title": "Delivered",
                        "providerMessageId": "telegram-secret-id",
                        "createdAt": "2026-07-02T01:00:00+00:00",
                        "updatedAt": "2026-07-02T01:00:00+00:00",
                    },
                ):
                    server.upsert_record(database, "notification_outbox", notification)
                summary = server.notification_outbox_accountability(database)

        self.assertEqual(summary["totals"]["totalNotifications"], 3)
        self.assertEqual(summary["totals"]["failed"], 1)
        self.assertEqual(summary["totals"]["pending"], 1)
        self.assertEqual(summary["totals"]["sent"], 1)
        self.assertEqual(summary["totals"]["stalePending"], 1)
        self.assertEqual(summary["totals"]["needsOwnerAction"], 2)
        self.assertEqual(
            [row["risk"] for row in summary["rows"]],
            ["failed", "stale_pending", "tracked"],
        )
        self.assertEqual(summary["rows"][0]["notificationId"], "notify-failed")
        self.assertTrue(summary["nextChecks"])
        payload = json.dumps(summary, ensure_ascii=False).lower()
        self.assertNotIn("message", payload)
        self.assertNotIn("providerpayload", payload)
        self.assertNotIn("providermessageid", payload)
        self.assertNotIn("password", payload)
        self.assertNotIn("secret", payload)
        self.assertNotIn("token", payload)
        self.assertNotIn("https://", payload)


class MarketingAttributionAliasTest(unittest.TestCase):
    def test_intent_is_not_counted_as_a_submitted_lead(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                user = {"role": "owner", "name": "Owner"}
                for event in (
                    {
                        "id": "ev-view",
                        "type": "site.view",
                        "utmCampaign": "alias_campaign",
                        "source": "telegram",
                    },
                    {
                        "id": "ev-click",
                        "type": "cta.click",
                        "utmCampaign": "alias_campaign",
                        "source": "telegram",
                    },
                    {
                        "id": "ev-intent",
                        "type": "cta.intent",
                        "utmCampaign": "alias_campaign",
                        "source": "telegram",
                    },
                    {
                        "id": "ev-lead",
                        "type": "lead.submit",
                        "utmCampaign": "alias_campaign",
                        "source": "telegram",
                    },
                    {
                        "id": "ev-paid",
                        "type": "payment.completed",
                        "utmCampaign": "alias_campaign",
                        "source": "telegram",
                        "amount": 5000,
                    },
                ):
                    server.upsert_record(database, "marketing_events", event)
                result = server.marketing_attribution(database, user)

        row = next(item for item in result["campaigns"] if item["campaign"] == "alias_campaign")
        self.assertEqual(row["views"], 1)
        self.assertEqual(row["clicks"], 1)
        self.assertEqual(row["leads"], 1)
        self.assertEqual(row["payments"], 1)
        self.assertEqual(row["revenue"], 5000)


class BotProgressSyncTest(unittest.TestCase):
    def test_bot_sync_uses_confirmed_global_progress_and_current_participant(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as database:
                database.connection.executescript(
                    """
                    create table users (
                        id integer primary key,
                        name text not null,
                        username text,
                        language_code text,
                        created_at text
                    );
                    create table participants (
                        id integer primary key autoincrement,
                        user_id integer not null,
                        level text,
                        week integer,
                        is_active integer,
                        last_active text,
                        graduated_at text
                    );
                    create table week_acks (
                        id integer primary key autoincrement,
                        user_id integer not null,
                        level text,
                        week integer,
                        acked_at text
                    );
                    create table task_completions (
                        id integer primary key autoincrement,
                        user_id integer not null,
                        level text,
                        week integer,
                        task_index integer,
                        completed_at text
                    );
                    """
                )
                database.execute(
                    "insert into users (id, name, username, language_code, created_at) values (?, ?, ?, ?, ?)",
                    (780000222, "Telegram Прогресс", "tg_progress", "ru", "2026-07-01T09:00:00+00:00"),
                )
                database.execute(
                    """
                    insert into participants
                    (user_id, level, week, is_active, last_active, graduated_at)
                    values (?, ?, ?, ?, ?, ?)
                    """,
                    (780000222, "I", 3, 1, "2026-07-02T09:00:00+00:00", None),
                )
                for completed_week in (1, 2):
                    database.execute(
                        "insert into week_acks (user_id, level, week, acked_at) values (?, ?, ?, ?)",
                        (780000222, "I", completed_week, f"2026-07-0{completed_week}T10:00:00+00:00"),
                    )
                for task_index in range(3):
                    database.execute(
                        """
                        insert into task_completions
                        (user_id, level, week, task_index, completed_at)
                        values (?, ?, ?, ?, ?)
                        """,
                        (780000222, "I", 2, task_index, "2026-07-03T11:00:00+00:00"),
                    )

                # An inactive later row must not override the active program.
                database.execute("insert into participants(user_id,level,week,is_active,last_active) values (?,?,?,?,?)",(780000222,"II",7,0,"2026-07-01"))
                database.execute("insert into week_acks(user_id,level,week,acked_at) values (?,?,?,?)",(780000222,"II",1,"2026-07-01"))
                database.execute("insert into task_completions(user_id,level,week,task_index,completed_at) values (?,?,?,?,?)",(780000222,"II",1,0,"2026-07-01"))
                result = server.sync_bot_records(database)
                client = next(
                    row for row in server.read_collection(database, "clients")
                    if row["id"] == 780000222
                )
                progress = next(
                    row for row in server.read_collection(database, "learning_progress")
                    if row["clientId"] == 780000222
                )

                self.assertTrue(result["tables"]["week_acks"])
                self.assertTrue(result["tables"]["task_completions"])
                self.assertEqual(client["progress"], 10)
                self.assertEqual(client["step"], 3)
                self.assertEqual(client["tasksDone"], 0)
                self.assertEqual(client["legacyTasksDone"], 4)
                self.assertEqual(progress["progress"], 10)
                self.assertEqual(progress["step"], 3)
                self.assertEqual(progress["lessonsDone"], 3)
                self.assertEqual(progress["tasksDone"], 0)
                self.assertEqual(progress["legacyTasksDone"], 4)

                client["progress"] = 63
                server.upsert_record(database, "clients", client)
                server.sync_bot_records(database)
                client_after_refresh = next(
                    row for row in server.read_collection(database, "clients")
                    if row["id"] == 780000222
                )
                self.assertEqual(client_after_refresh["progress"], 10)

                database.execute(
                    """
                    update participants
                    set week = ?, is_active = ?, graduated_at = ?
                    where user_id = ? and is_active = 1
                    """,
                    (8, 0, "2026-07-18T12:00:00+00:00", 780000222),
                )
                server.sync_bot_records(database)
                graduated_client = next(
                    row for row in server.read_collection(database, "clients")
                    if row["id"] == 780000222
                )
                self.assertEqual(graduated_client["progress"], 10)


class TrackerSyncTest(unittest.TestCase):
    def test_current_marks_replace_snapshot_including_uncheck(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.initialize_database()
            with server.connect() as db:
                db.execute("CREATE TABLE tracker_records(user_id INTEGER,date TEXT,habits TEXT)")
                db.execute("INSERT INTO tracker_records VALUES(?,?,?)", (123,"2026-12-01",json.dumps({"namaz":{"fajr":True},"daily":{"quran":False}})))
                current = server.bot_tracker_rows(db)["123"]
                self.assertEqual(current["trackerMarks"],1)
                self.assertFalse(current["trackerRecords"][0]["habits"]["daily"]["quran"])
                db.execute("UPDATE tracker_records SET habits=?",(json.dumps({"namaz":{"fajr":False}}),))
                self.assertEqual(server.bot_tracker_rows(db)["123"]["trackerMarks"],0)
                self.assertNotIn("456",server.bot_tracker_rows(db))


class AnonymousSiteClientTest(unittest.TestCase):
    def test_contactless_site_visit_is_not_an_operational_client(self):
        server = load_server_module()
        anonymous = {
            "id": 1,
            "name": "Лид с сайта abc123",
            "source": "Сайт",
            "websiteClientId": "web-abc123",
            "paid": 0,
            "progress": 0,
        }
        self.assertTrue(server.is_anonymous_site_client(anonymous))
        self.assertEqual(
            server.visible_clients([anonymous], {"role": "owner", "name": "Owner"}),
            [],
        )

    def test_site_client_with_contact_or_activity_stays_visible(self):
        server = load_server_module()
        base = {
            "id": 1,
            "name": "Лид с сайта abc123",
            "source": "Сайт",
            "websiteClientId": "web-abc123",
            "paid": 0,
            "progress": 0,
        }
        self.assertFalse(server.is_anonymous_site_client(base | {"phone": "+70000000000"}))
        self.assertFalse(server.is_anonymous_site_client(base | {"telegramId": "123456"}))
        self.assertFalse(server.is_anonymous_site_client(base | {"progress": 10}))


class SeedUsersTest(unittest.TestCase):
    def test_local_seed_users_is_idempotent_without_owner_env_password(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.CRM_ENV = "development"
            with patch.dict(
                os.environ,
                {
                    "CRM_OWNER_LOGIN": "owner",
                    "CRM_OWNER_PASSWORD": "",
                },
            ):
                server.initialize_database()
                server.initialize_database()

            with server.connect() as database:
                total = database.execute(
                    "select count(*) as total from crm_users"
                ).fetchone()["total"]
                distinct_logins = database.execute(
                    "select count(distinct login) as total from crm_users"
                ).fetchone()["total"]

            self.assertEqual(total, 4)
            self.assertEqual(distinct_logins, total)

    def test_owner_env_password_updates_existing_owner_and_sessions(self):
        server = load_server_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            server.DATA_DIR = Path(temp_dir)
            server.DB_PATH = Path(temp_dir) / "crm.sqlite3"
            server.DATABASE_URL = ""
            server.CRM_ENV = "production"
            with patch.dict(
                os.environ,
                {
                    "CRM_OWNER_LOGIN": "owner",
                    "CRM_OWNER_NAME": "Рашид",
                    "CRM_OWNER_PASSWORD": "old-owner-password",
                },
            ):
                server.initialize_database()

            with server.connect() as database:
                row = database.execute(
                    "select * from crm_users where user_id = 'owner'"
                ).fetchone()
                self.assertTrue(
                    server.verify_password("old-owner-password", row["password_hash"])
                )
                database.execute(
                    """
                    insert into crm_sessions (token_hash, user_id, expires_at)
                    values (?, ?, ?)
                    """,
                    ("session-hash", "owner", "2099-01-01T00:00:00+00:00"),
                )

            with patch.dict(
                os.environ,
                {
                    "CRM_OWNER_LOGIN": "owner",
                    "CRM_OWNER_NAME": "Рашид",
                    "CRM_OWNER_PASSWORD": "new-owner-password",
                },
            ):
                self.assertTrue(
                    server.owner_env_password_matches("owner", "new-owner-password")
                )
                self.assertTrue(
                    server.owner_env_password_matches("OWNER", "new-owner-password")
                )
                self.assertFalse(
                    server.owner_env_password_matches("owner", "old-owner-password")
                )
                with server.connect() as database:
                    diagnostics = server.owner_login_diagnostics(
                        database,
                        "owner",
                        "new-owner-password",
                    )
                    server.seed_users(database)
                    row = database.execute(
                        "select * from crm_users where user_id = 'owner'"
                    ).fetchone()
                    sessions = database.execute(
                        """
                        select count(*) as total
                        from crm_sessions
                        where user_id = 'owner'
                        """
                    ).fetchone()["total"]

            self.assertFalse(
                server.verify_password("old-owner-password", row["password_hash"])
            )
            self.assertTrue(diagnostics["envPasswordConfigured"])
            self.assertTrue(diagnostics["typedPasswordMatchesOwnerEnv"])
            self.assertTrue(diagnostics["ownerRowExists"])
            self.assertTrue(
                server.verify_password("new-owner-password", row["password_hash"])
            )
            self.assertEqual(sessions, 0)


class SecurityHardeningUnitTest(unittest.TestCase):
    def test_production_warnings_cover_unconfigured_integrations_without_failing_readiness(self):
        server = load_server_module()
        original = {
            "CRM_ENV": server.CRM_ENV,
            "BRIDGE_TOKEN": server.BRIDGE_TOKEN,
            "YANDEX_METRICA_COUNTER_ID": server.YANDEX_METRICA_COUNTER_ID,
            "YANDEX_METRICA_TOKEN": server.YANDEX_METRICA_TOKEN,
        }
        try:
            server.CRM_ENV = "production"
            server.BRIDGE_TOKEN = ""
            server.YANDEX_METRICA_COUNTER_ID = "counter-test"
            server.YANDEX_METRICA_TOKEN = ""
            with patch.dict(
                os.environ,
                {
                    "CRM_YOOKASSA_SHOP_ID": "",
                    "CRM_YOOKASSA_SECRET_KEY": "",
                },
                clear=False,
            ):
                warnings = server.production_warnings()
            self.assertTrue(any("YOOKASSA_SHOP_ID" in item for item in warnings))
            self.assertTrue(any("BRIDGE_TOKEN" in item for item in warnings))
            self.assertTrue(any("YANDEX_METRICA_TOKEN" in item for item in warnings))
        finally:
            for key, value in original.items():
                setattr(server, key, value)

    def test_production_webhook_uses_provider_status_instead_of_custom_header(self):
        server = load_server_module()
        original_env = server.CRM_ENV
        try:
            server.CRM_ENV = "production"
            with patch.object(
                server,
                "fetch_yookassa_payment",
                return_value={
                    "id": "yk-verified-1",
                    "status": "succeeded",
                    "paid": True,
                    "amount": {"value": "1490.00", "currency": "RUB"},
                    "metadata": {"clientId": "7", "invoiceId": "invoice-7"},
                },
            ) as fetch_payment:
                event = server.verified_yookassa_event(
                    {
                        "event": "payment.waiting_for_capture",
                        "object": {
                            "id": "yk-verified-1",
                            "status": "waiting_for_capture",
                            "amount": {"value": "1.00", "currency": "RUB"},
                        },
                    }
                )
            fetch_payment.assert_called_once_with("yk-verified-1")
            self.assertTrue(event["paid"])
            self.assertEqual(event["amount"], 1490.0)
            self.assertEqual(event["clientId"], "7")
        finally:
            server.CRM_ENV = original_env

    def test_login_diagnostics_are_disabled_in_production(self):
        server = load_server_module()
        original_env = server.CRM_ENV
        try:
            server.CRM_ENV = "development"
            self.assertTrue(server.login_diagnostics_enabled())
            server.CRM_ENV = "production"
            self.assertFalse(server.login_diagnostics_enabled())
        finally:
            server.CRM_ENV = original_env

    def test_read_json_rejects_oversized_body_before_reading_payload(self):
        server = load_server_module()
        original_limit = server.MAX_JSON_BODY_BYTES
        try:
            server.MAX_JSON_BODY_BYTES = 8
            handler = server.CRMHandler.__new__(server.CRMHandler)
            handler.headers = {"Content-Length": "64"}
            handler.rfile = io.BytesIO(b'{"payload":"too-large"}')
            with self.assertRaises(server.PayloadTooLargeError):
                handler.read_json()
        finally:
            server.MAX_JSON_BODY_BYTES = original_limit

    def test_public_event_rate_limit_is_isolated_by_path_and_client(self):
        server = load_server_module()
        original_limit = server.PUBLIC_EVENT_RATE_LIMIT
        original_window = server.PUBLIC_EVENT_RATE_WINDOW_SECONDS
        original_attempts = server.PUBLIC_EVENT_ATTEMPTS
        try:
            server.PUBLIC_EVENT_RATE_LIMIT = 2
            server.PUBLIC_EVENT_RATE_WINDOW_SECONDS = 60
            server.PUBLIC_EVENT_ATTEMPTS = {}
            self.assertEqual(server.public_event_retry_after("client-a", "/api/events"), 0)
            self.assertEqual(server.public_event_retry_after("client-a", "/api/events"), 0)
            self.assertGreater(server.public_event_retry_after("client-a", "/api/events"), 0)
            self.assertEqual(server.public_event_retry_after("client-a", "/api/referrals/share-event"), 0)
            self.assertEqual(server.public_event_retry_after("client-b", "/api/events"), 0)
        finally:
            server.PUBLIC_EVENT_RATE_LIMIT = original_limit
            server.PUBLIC_EVENT_RATE_WINDOW_SECONDS = original_window
            server.PUBLIC_EVENT_ATTEMPTS = original_attempts

    def test_security_headers_include_csp_without_external_scripts(self):
        server = load_server_module()
        policy = server.content_security_policy()
        self.assertIn("script-src 'self'", policy)
        self.assertIn("https://fonts.googleapis.com", policy)
        self.assertIn("https://fonts.gstatic.com", policy)
        self.assertIn("frame-ancestors 'self'", policy)


class AuthRBACTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp_dir = tempfile.TemporaryDirectory()
        cls.port = free_port()
        environment = os.environ.copy()
        environment.update(
            {
                "CRM_DATA_DIR": cls.temp_dir.name,
                "CRM_OWNER_LOGIN": "owner",
                "CRM_OWNER_PASSWORD": "owner-test-password",
                "CRM_CURATOR_PASSWORD": "curator-test-password",
                "CRM_BRIDGE_TOKEN": "bridge-test-token",
            }
        )
        cls.process = subprocess.Popen(
            ["python3", "server.py", "--port", str(cls.port)],
            cwd=ROOT,
            env=environment,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
        )
        cls.base_url = f"http://127.0.0.1:{cls.port}"
        for _ in range(50):
            try:
                with urllib.request.urlopen(f"{cls.base_url}/api/health", timeout=1):
                    break
            except OSError:
                time.sleep(0.1)
        else:
            raise RuntimeError("CRM test server did not start")

    @classmethod
    def tearDownClass(cls):
        cls.process.terminate()
        cls.process.wait(timeout=5)
        if cls.process.stdout:
            cls.process.stdout.close()
        cls.temp_dir.cleanup()

    def test_authentication_and_role_scope(self):
        anonymous = Client(self.base_url)
        status, health = anonymous.request("/api/health")
        self.assertEqual(status, 200)
        self.assertTrue(health["demoBootstrap"])
        status, payload = anonymous.request("/api/state")
        self.assertEqual(status, 401)
        self.assertEqual(payload["error"], "authentication_required")

        owner = Client(self.base_url)
        status, payload = owner.request(
            "/api/auth/login",
            "POST",
            {"login": "owner", "password": "owner-test-password"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(payload["user"]["role"], "owner")

        bootstrap = {
            "clients": [
                {
                    "id": 1,
                    "name": "Ученица Амины",
                    "curator": "Куратор Амина",
                    "stage": "Оплачен",
                    "status": "Активен",
                },
                {
                    "id": 2,
                    "name": "Другой ученик",
                    "curator": "Рашид",
                    "stage": "Оплачен",
                    "status": "Активен",
                },
            ],
            "leads": [
                {"id": "lead-1", "clientId": 1},
                {"id": "lead-2", "clientId": 2},
            ],
            "payments": [
                {"id": "pay-1", "clientId": 1, "amount": 10000},
                {
                    "id": "pay-2",
                    "clientId": 2,
                    "amount": 20000,
                    "status": "pending",
                    "providerMode": "checkout",
                    "providerPaymentId": "yk-open-fixture-1",
                },
            ],
            "progress": [
                {"clientId": 1, "tasksDone": 3},
                {"clientId": 2, "tasksDone": 5},
            ],
            "tasks": [
                {
                    "id": "task-1",
                    "clientId": 1,
                    "assignee": "Куратор Амина",
                    "title": "Связаться",
                },
                {
                    "id": "task-2",
                    "clientId": 2,
                    "assignee": "Рашид",
                    "title": "Проверить",
                },
            ],
            "marketingEvents": [],
            "budgets": [{"id": "budget-1", "category": "Маркетинг"}],
            "alerts": [
                {
                    "id": "alert-1",
                    "clientId": 1,
                    "owner": "Куратор Амина",
                    "type": "Не занимается",
                    "severity": "warning",
                    "text": "Нет активности",
                    "action": "Связаться",
                    "createdAt": "2026-06-18T00:00:00+00:00",
                },
                {
                    "id": "alert-2",
                    "clientId": 2,
                    "owner": "Рашид",
                    "type": "Просрочка оплаты",
                    "severity": "danger",
                    "text": "Нет оплаты",
                    "action": "Проверить счёт",
                    "createdAt": "2020-01-01T00:00:00+00:00",
                },
            ],
            "notifications": [
                {
                    "id": "notify-telegram-bootstrap",
                    "alertId": "alert-2",
                    "channel": "telegram",
                    "status": "pending",
                    "targetRole": "owner",
                    "targetName": "Рашид",
                    "title": "Просрочка оплаты",
                    "message": "Нет оплаты · Проверить счёт",
                    "severity": "danger",
                    "createdAt": "2026-07-02T00:00:00+03:00",
                    "updatedAt": "2026-07-02T00:00:00+03:00",
                    "attempts": 0,
                },
            ],
            "audit": [],
        }
        status, _ = owner.request("/api/bootstrap", "POST", bootstrap)
        self.assertEqual(status, 201)
        status, owner_state = owner.request("/api/state")
        self.assertEqual(status, 200)
        self.assertEqual(len(owner_state["clients"]), 2)
        self.assertEqual(len(owner_state["payments"]), 2)
        self.assertEqual(len(owner_state["budgets"]), 1)
        status, schema = owner.request("/api/admin/db/schema")
        self.assertEqual(status, 200)
        self.assertIn("payments", schema["tables"])
        self.assertTrue(
            any(column["column"] == "record_id" for column in schema["tables"]["payments"])
        )
        status, assets = owner.request("/api/admin/static/assets")
        self.assertEqual(status, 200)
        self.assertTrue(assets["allReferencedAssetsExist"])
        self.assertTrue(assets["allVersionedAssetsMatchCanonical"])
        self.assertIn("index.html", assets["index"])
        asset_names = {asset["name"] for asset in assets["assets"]}
        self.assertIn("app.task-marks-20261204a.js", asset_names)
        self.assertIn("styles.account-parity-20261203a.css", asset_names)
        for asset in assets["assets"]:
            self.assertNotIn("token", json.dumps(asset).lower())
            self.assertNotIn("password", json.dumps(asset).lower())
            if asset["name"].startswith("app."):
                self.assertEqual(asset["canonical"], "app.js")
                self.assertTrue(asset["canonicalMatch"])
            if asset["name"].startswith("styles."):
                self.assertEqual(asset["canonical"], "styles.css")
                self.assertTrue(asset["canonicalMatch"])
        status, access_summary = owner.request("/api/admin/access/summary")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(access_summary["counts"]["totalUsers"], 4)
        self.assertGreaterEqual(access_summary["counts"]["ownerUsers"], 1)
        self.assertEqual(access_summary["counts"]["pendingInvites"], 0)
        self.assertEqual(access_summary["counts"]["pendingPasswordResets"], 0)
        self.assertIn("generatedAt", access_summary)
        self.assertIn("Доступы стабильны", access_summary["nextChecks"][0])
        role_matrix = {entry["role"]: entry for entry in access_summary["roleMatrix"]}
        self.assertEqual(set(role_matrix), {"curator", "methodologist", "owner", "sales"})
        self.assertTrue(role_matrix["owner"]["canManageUsers"])
        self.assertTrue(role_matrix["owner"]["canReadFinance"])
        self.assertFalse(role_matrix["curator"]["canReadFinance"])
        self.assertIn("users.manage", role_matrix["owner"]["permissions"])
        self.assertGreaterEqual(role_matrix["owner"]["activeUsers"], 1)
        permission_index = {
            entry["permission"]: set(entry["roles"])
            for entry in access_summary["permissionIndex"]
        }
        self.assertEqual(permission_index["users.manage"], {"owner"})
        self.assertEqual(permission_index["finance.read"], {"owner"})
        self.assertEqual(permission_index["finance.pipeline"], {"sales"})
        self.assertEqual(
            permission_index["clients.progress"],
            {"curator", "methodologist", "owner"},
        )
        self.assertNotIn("password", json.dumps(access_summary["roleMatrix"]).lower())
        self.assertNotIn("token", json.dumps(access_summary["permissionIndex"]).lower())
        for entry in access_summary["directory"]:
            payload = json.dumps(entry, ensure_ascii=False).lower()
            self.assertNotIn("password", payload)
            self.assertNotIn("token", payload)
        status, access_sessions = owner.request("/api/admin/access/sessions")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(access_sessions["counts"]["activeSessions"], 1)
        self.assertGreaterEqual(access_sessions["counts"]["ownerSessions"], 1)
        self.assertGreater(access_sessions["sessionTtlHours"], 0)
        self.assertTrue(access_sessions["nextChecks"])
        self.assertTrue(
            any(session["role"] == "owner" for session in access_sessions["sessions"])
        )
        access_sessions_payload = json.dumps(access_sessions, ensure_ascii=False).lower()
        self.assertNotIn("token_hash", access_sessions_payload)
        self.assertNotIn("iqb_crm_session", access_sessions_payload)
        self.assertNotIn("password", access_sessions_payload)
        self.assertNotIn("secret", access_sessions_payload)
        sqlite_path = Path(self.temp_dir.name) / "crm.sqlite3"
        with sqlite3.connect(sqlite_path) as db:
            db.execute(
                """
                insert into crm_users
                  (user_id, login, display_name, role, password_hash, is_active)
                values (?, ?, ?, ?, ?, ?)
                """,
                (
                    "curator-revoke-fixture",
                    "curator-revoke-fixture",
                    "Куратор для отзыва",
                    "curator",
                    "fixture-hash",
                    0,
                ),
            )
            db.execute(
                """
                insert into crm_sessions (token_hash, user_id, expires_at)
                values (?, ?, ?)
                """,
                (
                    "curator-revoke-session-hash",
                    "curator-revoke-fixture",
                    "2099-01-01T00:00:00+00:00",
                ),
            )
            db.commit()
        status, revoked = owner.request(
            "/api/admin/access/sessions/revoke",
            "POST",
            {"mode": "inactive_users"},
        )
        self.assertEqual(status, 201)
        self.assertEqual(revoked["revokedSessions"], 1)
        self.assertEqual(revoked["affectedUsers"], ["curator-revoke-fixture"])
        revoked_payload = json.dumps(revoked, ensure_ascii=False).lower()
        self.assertNotIn("curator-revoke-session-hash", revoked_payload)
        self.assertNotIn("token", revoked_payload)
        self.assertNotIn("password", revoked_payload)
        self.assertNotIn("secret", revoked_payload)
        with sqlite3.connect(sqlite_path) as db:
            db.execute(
                "delete from crm_users where user_id = ?",
                ("curator-revoke-fixture",),
            )
            db.commit()
        status, payload = owner.request(
            "/api/admin/access/sessions/revoke",
            "POST",
            {"mode": "user", "userId": "owner"},
        )
        self.assertEqual(status, 400)
        self.assertEqual(payload["error"], "cannot_revoke_current_user_sessions")
        status, integration_diagnostics = owner.request("/api/admin/integrations/diagnostics")
        self.assertEqual(status, 200)
        self.assertIn("generatedAt", integration_diagnostics)
        self.assertEqual(integration_diagnostics["yandex"]["status"], "waiting_credentials")
        self.assertGreaterEqual(integration_diagnostics["yookassa"]["checkoutOpenPayments"], 1)
        self.assertGreaterEqual(integration_diagnostics["telegramOutbox"]["pending"], 1)
        self.assertTrue(integration_diagnostics["nextChecks"])
        diagnostics_payload = json.dumps(integration_diagnostics, ensure_ascii=False).lower()
        self.assertNotIn("password", diagnostics_payload)
        self.assertNotIn("secret", diagnostics_payload)
        self.assertNotIn("token-test", diagnostics_payload)
        status, notification_accountability = owner.request(
            "/api/admin/notifications/accountability"
        )
        self.assertEqual(status, 200)
        self.assertGreaterEqual(notification_accountability["totals"]["pending"], 1)
        self.assertTrue(notification_accountability["nextChecks"])
        notification_payload = json.dumps(
            notification_accountability, ensure_ascii=False
        ).lower()
        self.assertNotIn("message", notification_payload)
        self.assertNotIn("providerpayload", notification_payload)
        self.assertNotIn("password", notification_payload)
        self.assertNotIn("secret", notification_payload)
        self.assertNotIn("token", notification_payload)
        status, collections = owner.request("/api/admin/finance/collections")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(collections["totals"]["openPayments"], 1)
        self.assertGreaterEqual(collections["totals"]["openAmount"], 5000)
        self.assertTrue(collections["nextChecks"])
        collections_payload = json.dumps(collections, ensure_ascii=False).lower()
        self.assertNotIn("paymenturl", collections_payload)
        self.assertNotIn("confirmationurl", collections_payload)
        self.assertNotIn("password", collections_payload)
        self.assertNotIn("secret", collections_payload)
        self.assertNotIn("token", collections_payload)
        status, task_accountability = owner.request("/api/admin/tasks/accountability")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(task_accountability["totals"]["totalTasks"], 1)
        self.assertTrue(task_accountability["nextChecks"])
        task_accountability_payload = json.dumps(task_accountability, ensure_ascii=False).lower()
        self.assertNotIn("password", task_accountability_payload)
        self.assertNotIn("secret", task_accountability_payload)
        self.assertNotIn("token", task_accountability_payload)
        self.assertNotIn("https://", task_accountability_payload)
        status, team_accountability = owner.request("/api/admin/team/accountability")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(team_accountability["totals"]["teamMembers"], 1)
        self.assertGreaterEqual(team_accountability["totals"]["openTasks"], 1)
        self.assertTrue(team_accountability["nextChecks"])
        team_rows = {row["name"]: row for row in team_accountability["rows"]}
        self.assertIn("Куратор Амина", team_rows)
        self.assertGreaterEqual(team_rows["Куратор Амина"]["assignedClients"], 1)
        self.assertGreaterEqual(team_rows["Куратор Амина"]["openTasks"], 1)
        self.assertIn("roleLoad", team_accountability)
        self.assertTrue(team_accountability["roleLoad"]["rows"])
        role_load = {
            row["role"]: row for row in team_accountability["roleLoad"]["rows"]
        }
        self.assertIn("owner", role_load)
        self.assertIn("curator", role_load)
        self.assertIn("external_or_unmapped", role_load)
        self.assertIn("rolesInFocus", team_accountability["roleLoad"]["totals"])
        team_accountability_payload = json.dumps(team_accountability, ensure_ascii=False).lower()
        self.assertNotIn("paymenturl", team_accountability_payload)
        self.assertNotIn("accesslink", team_accountability_payload)
        self.assertNotIn("providerpayload", team_accountability_payload)
        self.assertNotIn("password", team_accountability_payload)
        self.assertNotIn("secret", team_accountability_payload)
        self.assertNotIn("token", team_accountability_payload)
        self.assertNotIn("https://", team_accountability_payload)
        status, client_follow_up = owner.request("/api/admin/clients/follow-up")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(client_follow_up["totals"]["needsFollowUp"], 1)
        self.assertGreaterEqual(client_follow_up["totals"]["paymentRiskClients"], 1)
        self.assertTrue(client_follow_up["nextChecks"])
        client_follow_up_payload = json.dumps(client_follow_up, ensure_ascii=False).lower()
        self.assertNotIn("paymenturl", client_follow_up_payload)
        self.assertNotIn("confirmationurl", client_follow_up_payload)
        self.assertNotIn("password", client_follow_up_payload)
        self.assertNotIn("secret", client_follow_up_payload)
        self.assertNotIn("token", client_follow_up_payload)
        self.assertNotIn("https://", client_follow_up_payload)
        status, learning_progress = owner.request("/api/admin/learning/progress")
        self.assertEqual(status, 200)
        self.assertIn("totals", learning_progress)
        self.assertTrue(learning_progress["nextChecks"])
        learning_progress_payload = json.dumps(learning_progress, ensure_ascii=False).lower()
        self.assertNotIn("paymenturl", learning_progress_payload)
        self.assertNotIn("accesslink", learning_progress_payload)
        self.assertNotIn("providerpayload", learning_progress_payload)
        self.assertNotIn("password", learning_progress_payload)
        self.assertNotIn("secret", learning_progress_payload)
        self.assertNotIn("token", learning_progress_payload)
        self.assertNotIn("https://", learning_progress_payload)
        status, sales_pipeline = owner.request("/api/admin/sales/pipeline")
        self.assertEqual(status, 200)
        self.assertIn("totals", sales_pipeline)
        self.assertTrue(sales_pipeline["nextChecks"])
        sales_pipeline_payload = json.dumps(sales_pipeline, ensure_ascii=False).lower()
        self.assertNotIn("paymenturl", sales_pipeline_payload)
        self.assertNotIn("confirmationurl", sales_pipeline_payload)
        self.assertNotIn("password", sales_pipeline_payload)
        self.assertNotIn("secret", sales_pipeline_payload)
        self.assertNotIn("token", sales_pipeline_payload)
        self.assertNotIn("https://", sales_pipeline_payload)
        status, referral_accountability = owner.request("/api/admin/referrals/accountability")
        self.assertEqual(status, 200)
        self.assertIn("totals", referral_accountability)
        self.assertTrue(referral_accountability["nextChecks"])
        referral_accountability_payload = json.dumps(
            referral_accountability, ensure_ascii=False
        ).lower()
        self.assertNotIn("shareurl", referral_accountability_payload)
        self.assertNotIn("password", referral_accountability_payload)
        self.assertNotIn("secret", referral_accountability_payload)
        self.assertNotIn("token", referral_accountability_payload)
        self.assertNotIn("https://", referral_accountability_payload)
        status, data_quality = owner.request("/api/admin/data/quality")
        self.assertEqual(status, 200)
        self.assertIn("totals", data_quality)
        self.assertTrue(data_quality["nextChecks"])
        data_quality_payload = json.dumps(data_quality, ensure_ascii=False).lower()
        self.assertNotIn("password", data_quality_payload)
        self.assertNotIn("secret", data_quality_payload)
        self.assertNotIn("token", data_quality_payload)
        self.assertNotIn("https://", data_quality_payload)
        status, ai_accountability = owner.request("/api/admin/ai/accountability")
        self.assertEqual(status, 200)
        self.assertIn("totals", ai_accountability)
        self.assertTrue(ai_accountability["nextChecks"])
        ai_accountability_payload = json.dumps(ai_accountability, ensure_ascii=False).lower()
        self.assertNotIn("password", ai_accountability_payload)
        self.assertNotIn("secret", ai_accountability_payload)
        self.assertNotIn("token", ai_accountability_payload)
        self.assertNotIn("https://", ai_accountability_payload)
        status, backup = owner.request("/api/admin/backup", "POST", {})
        self.assertEqual(status, 201)
        self.assertEqual(backup["format"], "iq-barakah-crm-backup")
        self.assertEqual(backup["collections"]["clients"], 2)
        self.assertFalse(backup["security"]["passwordHashesIncluded"])
        self.assertIn("file", backup)
        sqlite_path = Path(self.temp_dir.name) / "crm.sqlite3"
        with sqlite3.connect(sqlite_path) as db:
            db.executescript(
                """
                create table if not exists users (
                    id integer primary key,
                    name text not null,
                    username text,
                    language_code text,
                    utm_source text,
                    last_utm_source text,
                    created_at text
                );
                create table if not exists participants (
                    id integer primary key autoincrement,
                    user_id integer not null,
                    level text,
                    week integer,
                    is_active integer,
                    last_active text
                );
                create table if not exists bot_payments (
                    id integer primary key autoincrement,
                    user_id integer not null,
                    tariff_id text,
                    amount integer,
                    yoo_payment_id text,
                    tg_charge_id text,
                    email_used text,
                    status text,
                    created_at text,
                    paid_at text
                );
                """
            )
            db.execute(
                """
                insert into users
                (id, name, username, language_code, utm_source, last_utm_source, created_at)
                values (?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    780000111,
                    "Telegram Ученик",
                    "tg_student",
                    "ru",
                    "utm__instagram__reels__iq_barakah_start",
                    "utm__telegram__post__reminder",
                    "2026-06-22T10:00:00+00:00",
                ),
            )
            db.execute(
                "insert into participants (user_id, level, week, is_active, last_active) values (?, ?, ?, ?, ?)",
                (780000111, "I", 2, 1, "2026-06-22T11:00:00+00:00"),
            )
            db.execute(
                """
                insert into bot_payments
                (user_id, tariff_id, amount, yoo_payment_id, tg_charge_id, email_used, status, created_at, paid_at)
                values (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    780000111,
                    "start",
                    5000,
                    "yk-bot-1",
                    "",
                    "student@example.com",
                    "paid",
                    "2026-06-22T10:05:00+00:00",
                    "2026-06-22T10:06:00+00:00",
                ),
            )
            db.execute(
                """
                insert into bot_payments
                (user_id, tariff_id, amount, yoo_payment_id, tg_charge_id, email_used, status, created_at, paid_at)
                values (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    780000111,
                    "start",
                    5000,
                    "yk-bot-2",
                    "",
                    "student@example.com",
                    "pending",
                    "2026-06-22T10:07:00+00:00",
                    "",
                ),
            )
        status, bot_sync = owner.request("/api/admin/sync/bot", "POST", {})
        self.assertEqual(status, 201)
        self.assertEqual(bot_sync["clients"], 1)
        self.assertEqual(bot_sync["payments"], 1)
        self.assertEqual(bot_sync["paidPayments"], 1)
        self.assertEqual(bot_sync["pendingPayments"], 1)
        self.assertEqual(bot_sync["paymentRecords"], 2)
        status, state_after_bot_sync = owner.request("/api/state")
        self.assertEqual(status, 200)
        bot_client = next(
            client for client in state_after_bot_sync["clients"] if client["id"] == 780000111
        )
        self.assertEqual(bot_client["source"], "Telegram")
        self.assertEqual(bot_client["telegramId"], "780000111")
        self.assertEqual(bot_client["utmCampaign"], "utm__instagram__reels__iq_barakah_start")
        self.assertEqual(bot_client["utmMedium"], "bot")
        self.assertEqual(bot_client["botUtmSource"], "utm__instagram__reels__iq_barakah_start")
        self.assertEqual(bot_client["botLastUtmSource"], "utm__telegram__post__reminder")
        self.assertEqual(bot_client["paid"], 5000)
        self.assertTrue(
            any(
                payment.get("id") == "bot-payment-1"
                and payment.get("providerMode") == "bot_payments"
                for payment in state_after_bot_sync["payments"]
            )
        )
        self.assertTrue(
            any(
                event.get("id") == "ev-bot-paid-1"
                and event.get("utmCampaign") == "utm__instagram__reels__iq_barakah_start"
                and event.get("botLastUtmSource") == "utm__telegram__post__reminder"
                for event in state_after_bot_sync["marketingEvents"]
            )
        )

        curator = Client(self.base_url)
        status, payload = curator.request(
            "/api/auth/login",
            "POST",
            {"login": "amina", "password": "curator-test-password"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(payload["user"]["role"], "curator")
        status, payload = curator.request("/api/admin/db/schema")
        self.assertEqual(status, 403)
        status, payload = curator.request("/api/admin/static/assets")
        self.assertEqual(status, 403)
        status, payload = curator.request("/api/admin/access/summary")
        self.assertEqual(status, 403)
        status, payload = curator.request("/api/admin/access/sessions")
        self.assertEqual(status, 403)
        status, payload = curator.request(
            "/api/admin/access/sessions/revoke",
            "POST",
            {"mode": "inactive_users"},
        )
        self.assertEqual(status, 403)
        status, payload = curator.request("/api/admin/integrations/diagnostics")
        self.assertEqual(status, 403)
        status, payload = curator.request("/api/admin/notifications/accountability")
        self.assertEqual(status, 403)
        status, payload = curator.request("/api/admin/finance/collections")
        self.assertEqual(status, 403)
        status, payload = curator.request("/api/admin/tasks/accountability")
        self.assertEqual(status, 403)
        status, payload = curator.request("/api/admin/team/accountability")
        self.assertEqual(status, 403)
        status, payload = curator.request("/api/admin/clients/follow-up")
        self.assertEqual(status, 403)
        status, payload = curator.request("/api/admin/learning/progress")
        self.assertEqual(status, 403)
        status, payload = curator.request("/api/admin/sales/pipeline")
        self.assertEqual(status, 403)
        status, payload = curator.request("/api/admin/referrals/accountability")
        self.assertEqual(status, 403)
        status, payload = curator.request("/api/admin/data/quality")
        self.assertEqual(status, 403)
        status, payload = curator.request("/api/admin/ai/accountability")
        self.assertEqual(status, 403)
        status, payload = curator.request("/api/admin/backup", "POST", {})
        self.assertEqual(status, 403)
        status, curator_state = curator.request("/api/state")
        self.assertEqual(status, 200)
        self.assertEqual(
            [client["name"] for client in curator_state["clients"]],
            ["Ученица Амины"],
        )
        self.assertNotIn("paid", curator_state["clients"][0])
        self.assertEqual(curator_state["payments"], [])
        self.assertEqual(curator_state["budgets"], [])
        self.assertEqual(
            [task["id"] for task in curator_state["tasks"]],
            ["task-1"],
        )
        status, curator_alerts = curator.request("/api/alerts")
        self.assertEqual(status, 200)
        self.assertEqual([alert["id"] for alert in curator_alerts], ["alert-1"])
        status, resolved_alert = curator.request(
            "/api/alerts/alert-1/resolve",
            "POST",
            {"resolution": "Связались с ученицей"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(resolved_alert["status"], "resolved")
        self.assertEqual(resolved_alert["resolvedBy"], "Куратор Амина")
        status, curator_alerts = curator.request("/api/alerts")
        self.assertEqual(status, 200)
        self.assertEqual(curator_alerts, [])
        status, resolved_curator_alerts = curator.request(
            "/api/alerts?status=resolved"
        )
        self.assertEqual(status, 200)
        self.assertEqual(
            [alert["id"] for alert in resolved_curator_alerts],
            ["alert-1"],
        )
        self.assertEqual(
            resolved_curator_alerts[0]["resolution"],
            "Связались с ученицей",
        )
        status, all_curator_alerts = curator.request("/api/alerts?status=all")
        self.assertEqual(status, 200)
        self.assertEqual([alert["id"] for alert in all_curator_alerts], ["alert-1"])
        status, warning_curator_alerts = curator.request(
            f"/api/alerts?status=all&severity=warning&q={quote('ученицей')}"
        )
        self.assertEqual(status, 200)
        self.assertEqual(
            [alert["id"] for alert in warning_curator_alerts],
            ["alert-1"],
        )
        status, payload = curator.request("/api/alerts?status=unknown")
        self.assertEqual(status, 400)
        self.assertEqual(payload["error"], "invalid_alert_status")
        status, payload = curator.request(
            "/api/alerts/alert-2/resolve",
            "POST",
            {"resolution": "Не должно сработать"},
        )
        self.assertEqual(status, 404)
        self.assertEqual(payload["error"], "alert_not_found")

        status, payload = curator.request(
            "/api/clients/import",
            "POST",
            {"clients": [{"name": "Запрещённый импорт"}]},
        )
        self.assertEqual(status, 403)
        self.assertEqual(payload["error"], "permission_denied")

        status, payload = curator.request("/api/users")
        self.assertEqual(status, 403)
        self.assertEqual(payload["error"], "permission_denied")
        status, payload = curator.request("/api/integrations")
        self.assertEqual(status, 403)
        self.assertEqual(payload["error"], "permission_denied")
        status, payload = curator.request("/api/notifications/outbox")
        self.assertEqual(status, 403)
        self.assertEqual(payload["error"], "permission_denied")
        status, payload = curator.request(
            "/api/payments/invoice",
            "POST",
            {"clientId": 1, "amount": 27000},
        )
        self.assertEqual(status, 403)
        self.assertEqual(payload["error"], "permission_denied")
        status, payload = curator.request(
            "/api/sales/telegram/outbox",
            "POST",
            {
                "clientId": 1,
                "title": "Запрещённый AI sales",
                "message": "Не должно уйти",
                "actionType": "payment_followup",
            },
        )
        self.assertEqual(status, 403)
        self.assertEqual(payload["error"], "permission_denied")

        status, ai_curator = curator.request(
            "/api/ai/recommendation",
            "POST",
            {"action": "client_followup", "clientId": 2, "create": True},
        )
        self.assertEqual(status, 201)
        self.assertTrue(ai_curator["created"])
        self.assertEqual(ai_curator["task"]["clientId"], 1)
        self.assertEqual(ai_curator["task"]["assignee"], "Куратор Амина")
        self.assertEqual(ai_curator["task"]["aiActionType"], "client_followup")
        self.assertEqual(ai_curator["task"]["aiSourceScreen"], "owner")
        self.assertEqual(ai_curator["task"]["followUpStatus"], "no_result")
        status, low_progress = curator.request(
            "/api/progress",
            "POST",
            {
                "clientId": 1,
                "progress": 18,
                "lessonsDone": 2,
                "tasksDone": 1,
                "quranPages": 12,
                "deeds": 4,
                "retentionRisk": "high",
                "lastActivity": "2026-06-10",
            },
        )
        self.assertEqual(status, 201)
        self.assertTrue(low_progress["client"]["risk"])
        self.assertEqual(low_progress["alert"]["id"], "alert-learning-1")
        self.assertEqual(low_progress["alert"]["status"], "open")
        status, curator_active_after_progress = curator.request("/api/alerts")
        self.assertEqual(status, 200)
        self.assertIn(
            "alert-learning-1",
            [alert["id"] for alert in curator_active_after_progress],
        )
        status, payload = curator.request(
            "/api/progress",
            "POST",
            {"clientId": 2, "progress": 80, "retentionRisk": "low"},
        )
        self.assertEqual(status, 403)
        self.assertEqual(payload["error"], "client_out_of_scope")
        status, recovered_progress = curator.request(
            "/api/progress",
            "POST",
            {
                "clientId": 1,
                "progress": 72,
                "lessonsDone": 8,
                "tasksDone": 7,
                "quranPages": 30,
                "deeds": 11,
                "retentionRisk": "low",
            },
        )
        self.assertEqual(status, 201)
        self.assertFalse(recovered_progress["client"]["risk"])
        self.assertEqual(recovered_progress["alert"]["status"], "resolved")
        self.assertEqual(
            recovered_progress["alert"]["resolution"],
            "Активность восстановлена по данным обучения",
        )
        status, visible_progress = curator.request("/api/progress/1")
        self.assertEqual(status, 200)
        self.assertEqual(visible_progress["tasksDone"], 7)
        self.assertEqual(visible_progress["quranPages"], 30)
        status, payload = curator.request("/api/progress/2")
        self.assertEqual(status, 404)
        self.assertEqual(payload["error"], "progress_not_found")

        status, users = owner.request("/api/users")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(len(users), 4)
        status, owner_alerts = owner.request("/api/alerts")
        self.assertEqual(status, 200)
        self.assertIn("alert-2", [alert["id"] for alert in owner_alerts])
        self.assertNotIn("alert-1", [alert["id"] for alert in owner_alerts])
        status, owner_alert_history = owner.request("/api/alerts?status=resolved")
        self.assertEqual(status, 200)
        self.assertIn("alert-1", [alert["id"] for alert in owner_alert_history])
        resolved_history = next(
            alert for alert in owner_alert_history if alert["id"] == "alert-1"
        )
        self.assertEqual(resolved_history["escalationLevel"], "closed")
        status, owner_payment_alerts = owner.request(
            f"/api/alerts?status=active&severity=danger&q={quote('просрочка')}"
        )
        self.assertEqual(status, 200)
        self.assertEqual(
            [alert["id"] for alert in owner_payment_alerts],
            ["alert-2"],
        )
        self.assertEqual(owner_payment_alerts[0]["slaStatus"], "breached")
        self.assertEqual(owner_payment_alerts[0]["escalationLevel"], "executive")
        self.assertEqual(owner_payment_alerts[0]["escalationOwner"], "Собственник")
        self.assertIn("планёрку", owner_payment_alerts[0]["escalationAction"])
        status, breached_alerts = owner.request("/api/alerts?sla=breached")
        self.assertEqual(status, 200)
        self.assertIn("alert-2", [alert["id"] for alert in breached_alerts])
        status, payload = owner.request("/api/alerts?sla=late")
        self.assertEqual(status, 400)
        self.assertEqual(payload["error"], "invalid_alert_sla")
        status, task_result = owner.request(
            "/api/tasks",
            "POST",
            {
                "id": "task-late-1",
                "clientId": 2,
                "client": "Другой ученик",
                "assignee": "Рашид",
                "title": "Просроченная задача продаж",
                "status": "todo",
                "priority": "high",
                "dueAt": "2020-01-02",
            },
        )
        self.assertEqual(status, 201)
        self.assertEqual(task_result["alert"]["id"], "alert-task-task-late-1")
        self.assertEqual(task_result["alert"]["severity"], "danger")
        status, pending_notifications = owner.request("/api/notifications/outbox")
        self.assertEqual(status, 200)
        self.assertIn(
            "notify-telegram-alert-task-task-late-1",
            [item["id"] for item in pending_notifications],
        )
        status, sent_notification = owner.request(
            "/api/notifications/outbox/notify-telegram-alert-task-task-late-1/mark",
            "POST",
            {"status": "sent", "providerMessageId": "tg-test-1"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(sent_notification["status"], "sent")
        self.assertEqual(sent_notification["attempts"], 1)
        status, payload = owner.request(
            "/api/notifications/outbox/notify-telegram-alert-task-task-late-1/mark",
            "POST",
            {"status": "unknown"},
        )
        self.assertEqual(status, 400)
        self.assertEqual(payload["error"], "invalid_notification_status")
        status, client_with_telegram = owner.request(
            "/api/clients/2",
            "PATCH",
            {"telegramId": "780000222"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(client_with_telegram["client"]["telegramId"], "780000222")
        status, queued_sales_message = owner.request(
            "/api/sales/telegram/outbox",
            "POST",
            {
                "clientId": 2,
                "title": "AI-продажник тест",
                "message": "Ас-саляму алейкум! Готов короткий следующий шаг.",
                "actionType": "payment_followup",
            },
        )
        self.assertEqual(status, 201)
        self.assertTrue(queued_sales_message["created"])
        self.assertEqual(queued_sales_message["notification"]["channel"], "telegram")
        self.assertEqual(queued_sales_message["notification"]["status"], "pending")
        self.assertEqual(queued_sales_message["notification"]["source"], "ai_sales_writer")
        self.assertEqual(queued_sales_message["notification"]["targetTelegramId"], "780000222")
        self.assertEqual(queued_sales_message["notification"]["aiActionType"], "payment_followup")
        sales_notification_id = queued_sales_message["notification"]["id"]
        bridge = Client(self.base_url)
        status, payload = bridge.request("/api/notifications/outbox")
        self.assertEqual(status, 401)
        status, payload = bridge.request(
            "/api/notifications/outbox",
            headers={"X-CRM-Bridge-Token": "wrong-token"},
        )
        self.assertEqual(status, 401)
        status, bridge_pending = bridge.request(
            "/api/notifications/outbox",
            headers={"X-CRM-Bridge-Token": "bridge-test-token"},
        )
        self.assertEqual(status, 200)
        self.assertIn(sales_notification_id, [item["id"] for item in bridge_pending])
        status, bridge_marked = bridge.request(
            f"/api/notifications/outbox/{quote(sales_notification_id)}/mark",
            "POST",
            {"status": "sent", "providerMessageId": "bridge-test-redacted"},
            headers={"X-CRM-Bridge-Token": "bridge-test-token"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(bridge_marked["status"], "sent")
        self.assertEqual(bridge_marked["attempts"], 1)
        queued_payload = json.dumps(queued_sales_message, ensure_ascii=False).lower()
        self.assertNotIn("token", queued_payload)
        self.assertNotIn("secret", queued_payload)
        self.assertNotIn("password", queued_payload)
        status, duplicate_sales_message = owner.request(
            "/api/sales/telegram/outbox",
            "POST",
            {
                "clientId": 2,
                "title": "AI-продажник тест",
                "message": "Ас-саляму алейкум! Готов короткий следующий шаг.",
                "actionType": "payment_followup",
            },
        )
        self.assertEqual(status, 200)
        self.assertFalse(duplicate_sales_message["created"])
        self.assertEqual(
            duplicate_sales_message["notification"]["id"],
            queued_sales_message["notification"]["id"],
        )
        status, no_telegram_payload = owner.request(
            "/api/sales/telegram/outbox",
            "POST",
            {
                "clientId": 1,
                "title": "AI-продажник тест",
                "message": "Ас-саляму алейкум! Готов короткий следующий шаг.",
                "actionType": "payment_followup",
            },
        )
        self.assertEqual(status, 400)
        self.assertEqual(no_telegram_payload["error"], "telegram_target_required")
        status, task_alerts = owner.request(
            f"/api/alerts?status=active&q={quote('Просроченная задача')}"
        )
        self.assertEqual(status, 200)
        self.assertIn(
            "alert-task-task-late-1",
            [alert["id"] for alert in task_alerts],
        )
        status, task_done = owner.request(
            "/api/tasks/task-late-1",
            "PATCH",
            {"status": "done"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(task_done["alert"]["status"], "resolved")
        self.assertEqual(
            task_done["alert"]["resolution"],
            "Задача закрыта или срок больше не нарушен",
        )
        status, owner_state_after_task_done = owner.request("/api/state")
        self.assertEqual(status, 200)
        updated_task_audit = next(
            row
            for row in owner_state_after_task_done["audit"]
            if row.get("entityId") == "task-late-1"
            and row["action"] == "Обновлена задача"
        )
        self.assertIn("todo → done", updated_task_audit["detail"])
        status, task_result_saved = owner.request(
            "/api/tasks/task-late-1",
            "PATCH",
            {"result": "Клиенту написали, ждём ответ до вечера."},
        )
        self.assertEqual(status, 200)
        self.assertEqual(
            task_result_saved["task"]["result"],
            "Клиенту написали, ждём ответ до вечера.",
        )
        self.assertEqual(task_result_saved["task"]["resultBy"], "Рашид")
        status, owner_state_after_task_result = owner.request("/api/state")
        self.assertEqual(status, 200)
        updated_task = next(
            task
            for task in owner_state_after_task_result["tasks"]
            if task["id"] == "task-late-1"
        )
        self.assertEqual(
            updated_task["result"],
            "Клиенту написали, ждём ответ до вечера.",
        )
        result_audit = next(
            row
            for row in owner_state_after_task_result["audit"]
            if row.get("entityId") == "task-late-1"
            and "результат:" in row["detail"]
        )
        self.assertIn("Клиенту написали", result_audit["detail"])
        status, reserve_low = owner.request(
            "/api/finance/check",
            "POST",
            {"reserveFloor": 50000},
        )
        self.assertEqual(status, 201)
        self.assertEqual(reserve_low["alert"]["id"], "alert-cash-reserve")
        self.assertEqual(reserve_low["alert"]["status"], "open")
        self.assertLess(reserve_low["paidCash"], reserve_low["reserveFloor"])
        status, pending_notifications = owner.request("/api/notifications/outbox")
        self.assertEqual(status, 200)
        self.assertIn(
            "notify-telegram-alert-cash-reserve",
            [item["id"] for item in pending_notifications],
        )
        status, accepted = owner.request(
            "/api/events",
            "POST",
            {
                "type": "click",
                "source": "site",
                "context": {
                    "utm_source": "telegram",
                    "utm_campaign": "night_test",
                    "ref": "IQB-TEST",
                    "landing_page": "/iq-barakah.html",
                },
            },
        )
        self.assertEqual(status, 202)
        self.assertEqual(accepted["status"], "accepted")
        status, integrations = owner.request("/api/integrations")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(integrations["totals"]["integrationEvents"], 1)
        self.assertGreaterEqual(integrations["totals"]["marketingEvents"], 1)
        self.assertEqual(integrations["events"][0]["type"], "click")
        self.assertEqual(integrations["events"][0]["source"], "site")
        self.assertEqual(integrations["events"][0]["campaign"], "night_test")
        self.assertGreaterEqual(integrations["totals"]["notificationOutbox"], 2)
        self.assertGreaterEqual(integrations["totals"]["pendingNotifications"], 1)
        self.assertGreaterEqual(integrations["notifications"]["statuses"].get("sent", 0), 1)
        self.assertGreaterEqual(integrations["notifications"]["statuses"].get("pending", 0), 1)
        self.assertTrue(
            any(
                connector["id"] == "telegram-outbox"
                and connector["metric"] >= 2
                for connector in integrations["connectors"]
            )
        )
        status, site_lead = anonymous.request(
            "/api/site/leads",
            "POST",
            {
                "context": {
                    "client_id": "web-client-001",
                    "utm_source": "telegram",
                    "utm_campaign": "site_launch",
                    "utm_medium": "cpc",
                    "ref": "IQB-REF",
                    "landing_page": "/iq-barakah.html",
                    "ym_client_id": "1719050000000000000",
                },
                "payload": {
                    "name": "Лид с сайта",
                    "phone": "+79991234567",
                    "telegram": "@site_lead",
                    "program": "IQ Barakah Старт",
                },
            },
        )
        self.assertEqual(status, 201)
        self.assertEqual(site_lead["client"]["stage"], "Новый лид")
        self.assertEqual(site_lead["client"]["source"], "Сайт")
        self.assertEqual(site_lead["client"]["ymClientId"], "1719050000000000000")
        self.assertIn("T", site_lead["client"]["createdAt"])
        self.assertEqual(site_lead["client"]["created"], site_lead["client"]["createdAt"])
        self.assertEqual(site_lead["event"]["ymClientId"], "1719050000000000000")
        self.assertEqual(site_lead["event"]["type"], "lead.submit")
        self.assertEqual(site_lead["task"]["assignee"], "Продажи")
        self.assertEqual(site_lead["task"]["status"], "todo")
        status, owner_state_after_site_lead = owner.request("/api/state")
        self.assertEqual(status, 200)
        self.assertTrue(
            any(
                client.get("websiteClientId") == "web-client-001"
                and client.get("phone") == "+79991234567"
                and client.get("ymClientId") == "1719050000000000000"
                for client in owner_state_after_site_lead["clients"]
            )
        )
        self.assertTrue(
            any(
                task.get("id") == f"task-site-lead-{site_lead['client']['id']}"
                and task.get("assignee") == "Продажи"
                for task in owner_state_after_site_lead["tasks"]
            )
        )
        self.assertTrue(
            any(
                event.get("type") == "lead.submit"
                and event.get("utmCampaign") == "site_launch"
                and event.get("ymClientId") == "1719050000000000000"
                for event in owner_state_after_site_lead["marketingEvents"]
            )
        )
        status, yandex_report = owner.request("/api/marketing/yandex")
        self.assertEqual(status, 200)
        self.assertEqual(yandex_report["status"], "waiting_credentials")
        self.assertGreaterEqual(yandex_report["crmLinkage"]["clientsWithYmClientId"], 1)
        self.assertGreaterEqual(yandex_report["crmLinkage"]["eventsWithYmClientId"], 1)
        status, curator_yandex = curator.request("/api/marketing/yandex")
        self.assertEqual(status, 403)
        status, legacy_anonymous = owner.request(
            "/api/clients",
            "POST",
            {
                "name": "Лид с сайта legacy",
                "source": "Сайт",
                "websiteClientId": "web-client-legacy",
                "status": "Ожидает",
                "stage": "Новый лид",
            },
        )
        self.assertEqual(status, 201)
        legacy_client_id = legacy_anonymous["client"]["id"]
        status, qualified_legacy = anonymous.request(
            "/api/site/leads",
            "POST",
            {
                "type": "lead.submit",
                "context": {
                    "client_id": "web-client-legacy",
                    "utm_source": "site",
                    "utm_campaign": "qualified_legacy",
                    "landing_page": "/",
                },
                "payload": {
                    "name": "Хамза",
                    "telegram": "@qualified_legacy",
                    "program": "Диагностика",
                },
            },
        )
        self.assertEqual(status, 201)
        self.assertEqual(qualified_legacy["client"]["id"], legacy_client_id)
        status, state_after_legacy_merge = owner.request("/api/state")
        self.assertEqual(status, 200)
        merged_legacy = [
            client
            for client in state_after_legacy_merge["clients"]
            if client.get("websiteClientId") == "web-client-legacy"
        ]
        self.assertEqual(len(merged_legacy), 1)
        self.assertEqual(merged_legacy[0]["username"], "@qualified_legacy")
        self.assertEqual(
            sum(
                task.get("id") == f"task-site-lead-{legacy_client_id}"
                for task in state_after_legacy_merge["tasks"]
            ),
            1,
        )
        status, smoke_lead = anonymous.request(
            "/api/site/leads",
            "POST",
            {
                "type": "lead.intent",
                "context": {
                    "client_id": "web-client-smoke",
                    "utm_source": "codex",
                    "utm_campaign": "smoke",
                    "utm_medium": "site",
                    "ref": "IQB-LIVE-BRIDGE",
                    "landing_page": "/",
                },
                "payload": {
                    "name": "Тестовый лид",
                    "program": "IQ Barakah Старт",
                },
            },
        )
        self.assertEqual(status, 202)
        self.assertFalse(smoke_lead["created"])
        self.assertEqual(smoke_lead["reason"], "intent_only")
        self.assertEqual(smoke_lead["event"]["type"], "cta.intent")
        self.assertEqual(smoke_lead["event"]["utmCampaign"], "")
        self.assertEqual(smoke_lead["event"]["ref"], "")
        status, contactless_submit = anonymous.request(
            "/api/site/leads",
            "POST",
            {
                "type": "lead.submit",
                "context": {
                    "client_id": "web-client-no-contact",
                    "utm_source": "site",
                    "utm_campaign": "contactless",
                    "landing_page": "/",
                },
                "payload": {"program": "Диагностика"},
            },
        )
        self.assertEqual(status, 202)
        self.assertFalse(contactless_submit["created"])
        self.assertEqual(contactless_submit["reason"], "contact_required")
        status, owner_state_after_contactless = owner.request("/api/state")
        self.assertEqual(status, 200)
        self.assertFalse(
            any(
                client.get("websiteClientId") in {"web-client-smoke", "web-client-no-contact"}
                for client in owner_state_after_contactless["clients"]
            )
        )
        status, ai_owner = owner.request(
            "/api/ai/recommendation",
            "POST",
            {
                "screen": "finance",
                "action": "collect_debt",
                "clientId": 2,
                "create": True,
            },
        )
        self.assertEqual(status, 201)
        self.assertTrue(ai_owner["created"])
        self.assertEqual(ai_owner["task"]["title"], "Дожать ожидающие оплаты")
        self.assertEqual(ai_owner["task"]["aiActionType"], "collect_debt")
        self.assertEqual(ai_owner["task"]["aiSourceScreen"], "finance")
        self.assertEqual(ai_owner["task"]["followUpStatus"], "no_result")
        status, owner_state_after_ai = owner.request("/api/state")
        self.assertEqual(status, 200)
        self.assertTrue(
            any(
                task.get("id") == ai_owner["task"]["id"]
                for task in owner_state_after_ai["tasks"]
            )
        )
        ai_owner_task = next(
            task
            for task in owner_state_after_ai["tasks"]
            if task["id"] == ai_owner["task"]["id"]
        )
        self.assertEqual(ai_owner_task["followUpStatus"], "no_result")
        status, ai_owner_result = owner.request(
            f"/api/tasks/{quote(ai_owner['task']['id'])}",
            "PATCH",
            {"result": "Собран список оплат и следующий контакт."},
        )
        self.assertEqual(status, 200)
        self.assertEqual(ai_owner_result["task"]["followUpStatus"], "follow_up")
        status, ai_owner_done = owner.request(
            f"/api/tasks/{quote(ai_owner['task']['id'])}",
            "PATCH",
            {"status": "done"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(ai_owner_done["task"]["followUpStatus"], "done")
        status, invoice = owner.request(
            "/api/payments/invoice",
            "POST",
            {
                "clientId": 2,
                "amount": 77000,
                "purpose": "IQ Barakah Старт",
                "dueAt": "2026-06-20",
            },
        )
        self.assertEqual(status, 201)
        self.assertEqual(invoice["payment"]["status"], "pending")
        self.assertEqual(invoice["payment"]["providerMode"], "placeholder")
        self.assertIn("invoice=", invoice["paymentUrl"])
        status, invoice_state = owner.request("/api/state")
        self.assertEqual(status, 200)
        invoice_client = next(
            client for client in invoice_state["clients"] if client["id"] == 2
        )
        self.assertEqual(invoice_client["stage"], "Ожидает оплату")
        self.assertEqual(invoice_client["paymentDue"], "2026-06-20")
        status, invoice_alerts = owner.request(
            f"/api/alerts?status=active&q={quote(invoice['payment']['invoiceId'])}"
        )
        self.assertEqual(status, 200)
        self.assertEqual(len(invoice_alerts), 0)
        status, invoice_alerts = owner.request(
            f"/api/alerts?status=active&q={quote('77000')}"
        )
        self.assertEqual(status, 200)
        self.assertTrue(
            any(
                alert.get("id")
                == f"alert-payment-{invoice['payment']['invoiceId']}"
                for alert in invoice_alerts
            )
        )
        self.assertTrue(
            any(
                event.get("type") == "invoice.created"
                and event.get("source") == "crm"
                for event in invoice_state["marketingEvents"]
            )
        )
        status, integrations_after_invoice = owner.request("/api/integrations")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(
            integrations_after_invoice["counts"].get("invoice.created", 0),
            1,
        )
        status, webhook = anonymous.request(
            "/api/webhooks/yookassa",
            "POST",
            {
                "type": "notification",
                "event": "payment.succeeded",
                "object": {
                    "id": "yk-test-payment-1",
                    "status": "succeeded",
                    "paid": True,
                    "amount": {"value": "77000.00", "currency": "RUB"},
                    "metadata": {
                        "clientId": "2",
                        "invoiceId": invoice["payment"]["invoiceId"],
                        "utm_campaign": "night_test",
                        "ref": "IQB-TEST",
                    },
                },
            },
        )
        self.assertEqual(status, 202)
        self.assertEqual(webhook["status"], "accepted")
        self.assertTrue(webhook["clientUpdated"])
        status, paid_state = owner.request("/api/state")
        self.assertEqual(status, 200)
        paid_client = next(
            client for client in paid_state["clients"] if client["id"] == 2
        )
        self.assertEqual(paid_client["stage"], "Оплачен")
        self.assertGreaterEqual(paid_client["paid"], 77000)
        status, referrer_client = owner.request(
            "/api/clients/1",
            "PATCH",
            {"referralCode": "IQB-AMINA"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(referrer_client["client"]["referralCode"], "IQB-AMINA")
        status, referred_client = owner.request(
            "/api/clients/2",
            "PATCH",
            {"referredBy": "IQB-AMINA"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(referred_client["client"]["referredBy"], "IQB-AMINA")
        status, resolved_payment_alerts = owner.request(
            f"/api/alerts?status=resolved&q={quote('Оплата получена')}"
        )
        self.assertEqual(status, 200)
        payment_alert = next(
            alert
            for alert in resolved_payment_alerts
            if alert.get("id") == f"alert-payment-{invoice['payment']['invoiceId']}"
        )
        self.assertEqual(payment_alert["resolvedBy"], "ЮKassa")
        status, reserve_restored = owner.request(
            "/api/finance/check",
            "POST",
            {"reserveFloor": 50000},
        )
        self.assertEqual(status, 201)
        self.assertGreaterEqual(
            reserve_restored["paidCash"], reserve_restored["reserveFloor"]
        )
        self.assertEqual(reserve_restored["alert"]["status"], "resolved")
        self.assertEqual(
            reserve_restored["alert"]["resolution"],
            "Кассовый резерв восстановлен",
        )
        status, cancelled_notifications = owner.request(
            "/api/notifications/outbox?status=cancelled"
        )
        self.assertEqual(status, 200)
        self.assertIn(
            "notify-telegram-alert-cash-reserve",
            [item["id"] for item in cancelled_notifications],
        )
        self.assertTrue(
            any(
                payment.get("paymentId") == "yk-test-payment-1"
                and payment.get("status") == "paid"
                for payment in paid_state["payments"]
            )
        )
        self.assertTrue(
            any(
                event.get("type") == "paid"
                and event.get("source") == "yookassa"
                for event in paid_state["marketingEvents"]
            )
        )
        status, integrations_after_payment = owner.request("/api/integrations")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(
            integrations_after_payment["counts"].get("payment.succeeded", 0),
            1,
        )
        self.assertGreaterEqual(
            integrations_after_payment["notifications"]["statuses"].get("cancelled", 0),
                1,
        )
        status, referral_summary = owner.request("/api/referrals/summary")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(referral_summary["totals"]["invited"], 1)
        self.assertGreaterEqual(referral_summary["totals"]["revenue"], 77000)
        self.assertIn(
            "IQB-AMINA",
            [row["client"]["referralCode"] for row in referral_summary["ranking"]],
        )
        status, referral_card = owner.request("/api/referrals/1")
        self.assertEqual(status, 200)
        self.assertEqual(referral_card["client"]["referralCode"], "IQB-AMINA")
        self.assertEqual(referral_card["stats"]["invited"], 1)
        self.assertIn("ref=IQB-AMINA", referral_card["shareUrl"])
        status, referral_me = owner.request("/api/referrals/me?client_id=1")
        self.assertEqual(status, 200)
        self.assertEqual(referral_me["client"]["id"], 1)
        status, share_event = anonymous.request(
            "/api/referrals/share-event",
            "POST",
            {
                "referralCode": "IQB-AMINA",
                "context": {
                    "utm_source": "miniapp",
                    "utm_campaign": "share_test",
                    "ref": "IQB-AMINA",
                },
            },
        )
        self.assertEqual(status, 202)
        self.assertEqual(share_event["event"]["type"], "referral.share")
        status, recalculated = owner.request("/api/referrals/recalculate", "POST", {})
        self.assertEqual(status, 201)
        self.assertGreaterEqual(len(recalculated["ledger"]), 1)
        self.assertEqual(recalculated["ledger"][0]["referralCode"], "IQB-AMINA")
        status, finance_report = owner.request("/api/finance/report")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(finance_report["summary"]["paidRevenue"], 77000)
        self.assertIn("netProfit", finance_report["pnl"])
        self.assertTrue(
            any(
                row["category"] == "Маркетинг"
                for row in finance_report["budgetPlanFact"]
            )
        )
        status, budgets = owner.request("/api/budgets")
        self.assertEqual(status, 200)
        self.assertEqual(budgets[0]["id"], "budget-1")
        status, updated_budget = owner.request(
            "/api/budgets/budget-1",
            "PATCH",
            {"limitPct": 12, "hardLimitPct": 15, "owner": "CFO"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(updated_budget["limitPct"], 12.0)
        self.assertEqual(updated_budget["hardLimitPct"], 15.0)
        self.assertEqual(updated_budget["owner"], "CFO")
        status, invalid_budget = owner.request(
            "/api/budgets/budget-1",
            "PATCH",
            {"limitPct": 150},
        )
        self.assertEqual(status, 400)
        self.assertEqual(invalid_budget["error"], "invalid_limitPct")
        status, attribution = owner.request("/api/marketing/attribution")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(attribution["totals"]["revenue"], 77000)
        self.assertIn(
            "night_test",
            [row["campaign"] for row in attribution["campaigns"]],
        )
        status, channels = owner.request("/api/marketing/channels")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(channels["totals"]["payments"], 1)
        self.assertTrue(
            any(row["source"] in {"telegram", "yookassa"} for row in channels["channels"])
        )
        sales = Client(self.base_url)
        status, payload = sales.request(
            "/api/auth/login",
            "POST",
            {"login": "sales", "password": "iqb-sales-demo"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(payload["user"]["role"], "sales")
        status, sales_attribution = sales.request("/api/marketing/attribution")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(sales_attribution["totals"]["leads"], 1)
        status, sales_referrals = sales.request("/api/referrals/summary")
        self.assertEqual(status, 200)
        self.assertGreaterEqual(sales_referrals["totals"]["invited"], 1)
        status, payload = sales.request("/api/finance/report")
        self.assertEqual(status, 403)
        self.assertEqual(payload["error"], "permission_denied")
        status, payload = sales.request("/api/budgets")
        self.assertEqual(status, 403)
        self.assertEqual(payload["error"], "permission_denied")
        status, payload = sales.request(
            "/api/budgets/budget-1",
            "PATCH",
            {"limitPct": 9},
        )
        self.assertEqual(status, 403)
        self.assertEqual(payload["error"], "permission_denied")
        status, created_user = owner.request(
            "/api/users",
            "POST",
            {
                "login": "new-curator",
                "name": "Новый куратор",
                "role": "curator",
                "password": "new-curator-password",
            },
        )
        self.assertEqual(status, 201)
        self.assertTrue(created_user["active"])

        new_curator = Client(self.base_url)
        status, payload = new_curator.request(
            "/api/auth/login",
            "POST",
            {"login": "new-curator", "password": "new-curator-password"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(payload["user"]["role"], "curator")

        status, changed_user = owner.request(
            f"/api/users/{created_user['id']}",
            "PATCH",
            {"active": False},
        )
        self.assertEqual(status, 200)
        self.assertFalse(changed_user["active"])
        status, payload = new_curator.request("/api/me")
        self.assertEqual(status, 401)
        self.assertEqual(payload["error"], "authentication_required")

        status, invited_user = owner.request(
            "/api/users",
            "POST",
            {
                "login": "invite-curator",
                "name": "Куратор по приглашению",
                "role": "curator",
                "invite": True,
            },
        )
        self.assertEqual(status, 201)
        self.assertFalse(invited_user["active"])
        status, invite_summary = owner.request("/api/admin/access/summary")
        self.assertEqual(status, 200)
        self.assertEqual(invite_summary["counts"]["pendingInvites"], 1)
        self.assertEqual(invite_summary["counts"]["blockedUsers"], 2)
        self.assertTrue(
            any(
                row["name"] == "Куратор по приглашению"
                and row["role"] == "curator"
                and row["status"] in {"pending", "expires_soon"}
                for row in invite_summary["pendingInvites"]
            )
        )
        self.assertTrue(
            any(
                row["action"] == "Создано приглашение"
                and row["detail"] == "Куратор по приглашению · curator"
                for row in invite_summary["recentAccessAudit"]
            )
        )
        invite_token = parse_qs(urlparse(invited_user["invitation"]["url"]).query)[
            "invite"
        ][0]
        invite_curator = Client(self.base_url)
        status, payload = invite_curator.request(
            "/api/auth/login",
            "POST",
            {"login": "invite-curator", "password": "invite-curator-password"},
        )
        self.assertEqual(status, 401)
        status, payload = invite_curator.request(
            "/api/auth/accept-invite",
            "POST",
            {"token": invite_token, "password": "invite-curator-password"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(payload["status"], "password_set")
        status, payload = invite_curator.request(
            "/api/auth/login",
            "POST",
            {"login": "invite-curator", "password": "invite-curator-password"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(payload["user"]["role"], "curator")

        status, reset = owner.request(
            f"/api/users/{invited_user['id']}/reset-link",
            "POST",
            {},
        )
        self.assertEqual(status, 200)
        status, reset_summary = owner.request("/api/admin/access/summary")
        self.assertEqual(status, 200)
        self.assertEqual(reset_summary["counts"]["pendingInvites"], 0)
        self.assertEqual(reset_summary["counts"]["pendingPasswordResets"], 1)
        self.assertTrue(
            any(
                row["name"] == "Куратор по приглашению"
                and row["role"] == "curator"
                and row["status"] in {"pending", "expires_soon"}
                for row in reset_summary["pendingPasswordResets"]
            )
        )
        self.assertTrue(
            any(
                row["action"] == "Принято приглашение"
                for row in reset_summary["recentAccessAudit"]
            )
        )
        self.assertTrue(
            any(
                row["action"] == "Создана ссылка сброса пароля"
                for row in reset_summary["recentAccessAudit"]
            )
        )
        reset_token = parse_qs(urlparse(reset["url"]).query)["reset"][0]
        status, payload = invite_curator.request("/api/me")
        self.assertEqual(status, 401)
        status, payload = invite_curator.request(
            "/api/auth/reset-password",
            "POST",
            {"token": reset_token, "password": "invite-curator-new-password"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(payload["status"], "password_set")
        status, payload = invite_curator.request(
            "/api/auth/login",
            "POST",
            {"login": "invite-curator", "password": "invite-curator-new-password"},
        )
        self.assertEqual(status, 200)
        self.assertEqual(payload["user"]["role"], "curator")

        attacker = Client(self.base_url)
        for _ in range(5):
            status, payload = attacker.request(
                "/api/auth/login",
                "POST",
                {"login": "sales", "password": "wrong-password"},
            )
            self.assertEqual(status, 401)
        status, payload = attacker.request(
            "/api/auth/login",
            "POST",
            {"login": "sales", "password": "wrong-password"},
        )
        self.assertEqual(status, 429)
        self.assertEqual(payload["error"], "too_many_login_attempts")


if __name__ == "__main__":
    unittest.main()
