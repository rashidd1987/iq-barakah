#!/usr/bin/env python3
"""Local IQ Barakah CRM API and static server.

This dependency-free MVP persists CRM records in SQLite. The HTTP contract is
kept intentionally close to the planned PostgreSQL/FastAPI service so the
frontend can migrate without another redesign.
"""

from __future__ import annotations

import argparse
import base64
import hashlib
import hmac
import json
import os
import re
import secrets
import sqlite3
import threading
import time
from datetime import date, datetime, timedelta, timezone
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, quote, urlencode, urlparse
from urllib.request import Request, urlopen


ROOT = Path(__file__).resolve().parent
DATA_DIR = Path(os.environ.get("CRM_DATA_DIR", ROOT / "data"))
DB_PATH = DATA_DIR / "crm.sqlite3"
BACKUP_DIR = DATA_DIR / "backups"
DATABASE_URL = os.environ.get("DATABASE_URL", "").strip()
CRM_ENV = os.environ.get("CRM_ENV", "development").strip().lower()
DEMO_BOOTSTRAP_ENABLED = os.environ.get(
    "CRM_DEMO_BOOTSTRAP",
    "0" if CRM_ENV == "production" else "1",
).strip().lower() not in ("0", "false", "no", "off")
BOOTSTRAP_CREDENTIALS_PATH = DATA_DIR / "bootstrap-admin.txt"
SESSION_TTL_HOURS = int(os.environ.get("CRM_SESSION_TTL_HOURS", "12"))
LOGIN_ATTEMPT_LIMIT = int(os.environ.get("CRM_LOGIN_ATTEMPT_LIMIT", "5"))
LOGIN_WINDOW_SECONDS = int(os.environ.get("CRM_LOGIN_WINDOW_SECONDS", "900"))
TRUST_PROXY = os.environ.get("CRM_TRUST_PROXY", "").lower() in ("1", "true", "yes")
YOOKASSA_API_URL = os.environ.get(
    "CRM_YOOKASSA_API_URL",
    "https://api.yookassa.ru/v3/payments",
).strip()
YANDEX_METRICA_COUNTER_ID = os.environ.get("CRM_YANDEX_METRICA_COUNTER_ID", "").strip()
YANDEX_METRICA_TOKEN = os.environ.get("CRM_YANDEX_METRICA_TOKEN", "").strip()
YANDEX_METRICA_API_URL = os.environ.get(
    "CRM_YANDEX_METRICA_API_URL",
    "https://api-metrika.yandex.net/stat/v1/data",
).strip()
YANDEX_METRICA_DAYS = int(os.environ.get("CRM_YANDEX_METRICA_DAYS", "30"))
USD_RUB_RATE = float(os.environ.get("CRM_USD_RUB_RATE", "90"))
SONNET_NORMAL_USD_PER_100_PARTICIPANTS = float(
    os.environ.get("CRM_SONNET_NORMAL_USD_PER_100_PARTICIPANTS", "3")
)
MAX_JSON_BODY_BYTES = int(os.environ.get("CRM_MAX_JSON_BODY_BYTES", str(256 * 1024)))
BRIDGE_TOKEN = os.environ.get("CRM_BRIDGE_TOKEN", "").strip()
PUBLIC_EVENT_RATE_LIMIT = int(os.environ.get("CRM_PUBLIC_EVENT_RATE_LIMIT", "120"))
PUBLIC_EVENT_RATE_WINDOW_SECONDS = int(
    os.environ.get("CRM_PUBLIC_EVENT_RATE_WINDOW_SECONDS", "60")
)
LOGIN_ATTEMPTS: dict[str, list[float]] = {}
LOGIN_ATTEMPTS_LOCK = threading.Lock()
PUBLIC_EVENT_ATTEMPTS: dict[str, list[float]] = {}
PUBLIC_EVENT_ATTEMPTS_LOCK = threading.Lock()
DEFAULT_ALLOWED_ORIGINS = {
    "http://127.0.0.1:8788",
    "http://localhost:8788",
    "http://127.0.0.1:8796",
    "http://localhost:8796",
    "https://iq-barakah.ru",
    "https://www.iq-barakah.ru",
}
ALLOWED_ORIGINS = DEFAULT_ALLOWED_ORIGINS | {
    origin.strip()
    for origin in os.environ.get("CRM_ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
}

ROLE_PERMISSIONS = {
    "owner": {
        "state.read",
        "clients.read",
        "clients.write",
        "clients.import",
        "clients.progress",
        "tasks.read",
        "tasks.write",
        "actions.write",
        "bootstrap.write",
        "audit.read",
        "finance.read",
        "users.manage",
        "integrations.read",
    },
    "curator": {
        "state.read",
        "clients.read",
        "clients.progress",
        "tasks.read",
        "tasks.write",
        "actions.write",
    },
    "sales": {
        "state.read",
        "clients.read",
        "clients.write",
        "tasks.read",
        "tasks.write",
        "actions.write",
        "finance.pipeline",
        "integrations.read",
    },
    "methodologist": {
        "state.read",
        "clients.read",
        "clients.progress",
        "tasks.read",
        "tasks.write",
        "actions.write",
    },
}

TEAM_ROLE_META = {
    "owner": {
        "label": "Собственник",
        "routes": [
            "owner",
            "clients",
            "funnel",
            "finance",
            "marketing",
            "leaders",
            "barakah",
            "alerts",
            "tasks",
            "team",
            "reports",
            "jarvas",
            "access",
            "integrations",
        ],
        "note": "видит деньги, клиентов, маркетинг, команду и доступы",
        "aliases": {"рашид", "owner"},
    },
    "curator": {
        "label": "Куратор",
        "routes": ["owner", "clients", "tasks", "alerts", "reports"],
        "note": "видит только своих учеников, задачи и просрочки",
        "aliases": {"куратор амина", "куратор юсуф"},
    },
    "sales": {
        "label": "Продажи",
        "routes": ["owner", "clients", "funnel", "marketing", "leaders", "barakah", "tasks", "alerts", "reports"],
        "note": "видит лиды, оплаты, воронку и источники",
        "aliases": {"продажи", "cmo"},
    },
    "methodologist": {
        "label": "Методолог",
        "routes": ["owner", "clients", "tasks", "alerts", "team", "reports"],
        "note": "видит обучение, прогресс, задания и удержание",
        "aliases": {"методолог"},
    },
    "external_or_unmapped": {
        "label": "Внешние/не назначены",
        "routes": [],
        "note": "есть работа без явной CRM-роли",
        "aliases": set(),
    },
}

COLLECTIONS = {
    "clients": "clients",
    "leads": "leads",
    "payments": "payments",
    "progress": "learning_progress",
    "tasks": "tasks",
    "marketingEvents": "marketing_events",
    "budgets": "budgets",
    "alerts": "alerts",
    "notifications": "notification_outbox",
    "audit": "audit_log",
}


class Database:
    def __init__(self):
        DATA_DIR.mkdir(parents=True, exist_ok=True)
        self.backend = "postgresql" if DATABASE_URL else "sqlite"
        if self.backend == "postgresql":
            try:
                import psycopg
                from psycopg.rows import dict_row
            except ImportError as error:
                raise RuntimeError(
                    "DATABASE_URL is set, but psycopg is not installed. "
                    "Install requirements.txt."
                ) from error
            url = DATABASE_URL.replace(
                "postgresql+asyncpg://", "postgresql://", 1
            ).replace("postgres+asyncpg://", "postgresql://", 1)
            self.connection = psycopg.connect(url, row_factory=dict_row)
        else:
            self.connection = sqlite3.connect(DB_PATH)
            self.connection.row_factory = sqlite3.Row

    def prepare(self, query: str) -> str:
        return query.replace("?", "%s") if self.backend == "postgresql" else query

    def execute(self, query: str, parameters: tuple | list = ()):
        return self.connection.execute(self.prepare(query), parameters)

    def executemany(self, query: str, parameters: list[tuple]):
        if self.backend == "postgresql":
            cursor = self.connection.cursor()
            cursor.executemany(self.prepare(query), parameters)
            return cursor
        return self.connection.executemany(self.prepare(query), parameters)

    def __enter__(self):
        return self

    def __exit__(self, exception_type, exception, traceback):
        if exception_type is None:
            self.connection.commit()
        else:
            self.connection.rollback()
        self.connection.close()
        return False


class PayloadTooLargeError(ValueError):
    pass


def connect() -> Database:
    return Database()


def database_label() -> str:
    return "postgresql" if DATABASE_URL else str(DB_PATH.name)


def static_asset_manifest() -> dict:
    index_path = ROOT / "index.html"
    index_html = index_path.read_text(encoding="utf-8")
    asset_names = sorted(
        set(re.findall(r"""(?:href|src)=["']\./([^"'?]+\.(?:css|js))(?:\?[^"']*)?["']""", index_html))
    )
    assets = []
    for name in asset_names:
        path = ROOT / name
        kind = "javascript" if name.endswith(".js") else "stylesheet"
        canonical_name = ""
        canonical_match = None
        if name.startswith("app.") and name.endswith(".js"):
            canonical_name = "app.js"
        elif name.startswith("styles.") and name.endswith(".css"):
            canonical_name = "styles.css"
        canonical_path = ROOT / canonical_name if canonical_name else None
        if path.exists() and canonical_path and canonical_path.exists():
            canonical_match = path.read_bytes() == canonical_path.read_bytes()
        digest = ""
        size = 0
        if path.exists():
            content = path.read_bytes()
            digest = hashlib.sha256(content).hexdigest()
            size = len(content)
        assets.append(
            {
                "name": name,
                "kind": kind,
                "exists": path.exists(),
                "size": size,
                "sha256": digest,
                "canonical": canonical_name,
                "canonicalMatch": canonical_match,
            }
        )
    return {
        "index": "index.html",
        "assets": assets,
        "allReferencedAssetsExist": all(asset["exists"] for asset in assets),
        "allVersionedAssetsMatchCanonical": all(
            asset["canonicalMatch"] is not False for asset in assets
        ),
    }


def access_admin_summary(database: Database) -> dict:
    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()
    database.execute("delete from crm_access_tokens where expires_at <= ?", (now_iso,))
    users = [
        row_to_dict(row)
        for row in database.execute(
            """
            select user_id, login, display_name, role, is_active, created_at
            from crm_users
            order by created_at, display_name
            """
        ).fetchall()
    ]
    token_rows = database.execute(
        """
        select t.user_id, t.purpose, t.expires_at,
               u.display_name, u.role, u.is_active, u.created_at
        from crm_access_tokens t
        join crm_users u on u.user_id = t.user_id
        where t.expires_at > ?
        order by t.expires_at, u.display_name
        """,
        (now_iso,),
    ).fetchall()
    tokens_by_purpose = {"invite": [], "password_reset": []}
    for row in token_rows:
        expires_at = parse_datetime(row["expires_at"])
        expires_in_hours = 0.0
        if expires_at:
            expires_in_hours = round(
                max((expires_at - now).total_seconds(), 0) / 3600,
                1,
            )
        token_summary = {
            "userId": row["user_id"],
            "name": row["display_name"],
            "role": row["role"],
            "active": bool(row["is_active"]),
            "createdAt": str(row["created_at"] or ""),
            "expiresAt": str(row["expires_at"] or ""),
            "expiresInHours": expires_in_hours,
            "status": "expires_soon" if expires_in_hours <= 12 else "pending",
        }
        tokens_by_purpose.setdefault(str(row["purpose"]), []).append(token_summary)

    recent_access_audit = []
    access_actions = {
        "Создан сотрудник",
        "Создано приглашение",
        "Принято приглашение",
        "Создана ссылка сброса пароля",
        "Пароль изменён по ссылке",
        "Изменён доступ сотрудника",
    }
    for row in reversed(read_collection(database, "audit_log")):
        if row.get("entityType") != "user" and row.get("action") not in access_actions:
            continue
        recent_access_audit.append(
            {
                "id": row.get("id"),
                "action": row.get("action"),
                "actor": row.get("actor"),
                "role": row.get("role"),
                "detail": row.get("detail"),
                "createdAt": row.get("createdAt"),
            }
        )
        if len(recent_access_audit) >= 8:
            break

    last_access_audit_by_user: dict[str, datetime] = {}
    for row in read_collection(database, "audit_log"):
        if row.get("entityType") != "user" and row.get("action") not in access_actions:
            continue
        created_at = parse_datetime(row.get("createdAt"))
        if not created_at:
            continue
        searchable = " ".join(
            str(row.get(key) or "")
            for key in ("entityId", "detail", "actor", "actorId")
        ).lower()
        for user_row in users:
            user_keys = {
                str(user_row["user_id"]).lower(),
                str(user_row["login"]).lower(),
                str(user_row["display_name"]).lower(),
            }
            if not any(key and key in searchable for key in user_keys):
                continue
            previous = last_access_audit_by_user.get(str(user_row["user_id"]))
            if previous is None or created_at > previous:
                last_access_audit_by_user[str(user_row["user_id"])] = created_at

    active_users = [row for row in users if bool(row["is_active"])]
    blocked_users = [row for row in users if not bool(row["is_active"])]
    owner_users = [row for row in users if row["role"] == "owner"]
    pending_invites = tokens_by_purpose["invite"]
    pending_resets = tokens_by_purpose["password_reset"]
    next_checks = []
    if pending_invites:
        next_checks.append(
            f"Проверить {len(pending_invites)} приглашение(я) до истечения срока."
        )
    if pending_resets:
        next_checks.append(
            f"Подтвердить {len(pending_resets)} сброс(а) пароля и первый вход."
        )
    if len(owner_users) > 1:
        next_checks.append("Проверить, нужны ли все owner-учётки.")
    if blocked_users and not pending_invites:
        next_checks.append("Проверить, кого из заблокированных можно архивировать окончательно.")
    if not next_checks:
        next_checks.append("Доступы стабильны; держать owner-only контроль и свежий аудит.")
    risk_rows = []
    for row in pending_invites:
        risk_rows.append(
            {
                "type": "pending_invite",
                "severity": "warning" if row["status"] == "expires_soon" else "info",
                "userId": row["userId"],
                "name": row["name"],
                "role": row["role"],
                "active": row["active"],
                "ageDays": None,
                "expiresInHours": row["expiresInHours"],
                "lastAccessAuditAt": "",
                "ownerAction": "Проверить, дошло ли приглашение, и подтвердить первый вход.",
                "proof": "pending invite должен стать accepted audit или быть отменён.",
            }
        )
    for row in pending_resets:
        risk_rows.append(
            {
                "type": "pending_password_reset",
                "severity": "warning" if row["status"] == "expires_soon" else "info",
                "userId": row["userId"],
                "name": row["name"],
                "role": row["role"],
                "active": row["active"],
                "ageDays": None,
                "expiresInHours": row["expiresInHours"],
                "lastAccessAuditAt": "",
                "ownerAction": "Подтвердить, что пароль сменён владельцем учётки.",
                "proof": "password reset должен закрыться audit-фактом первого входа.",
            }
        )
    extra_owner_users = [row for row in active_users if row["role"] == "owner"][1:]
    for row in extra_owner_users:
        risk_rows.append(
            {
                "type": "extra_owner",
                "severity": "danger",
                "userId": row["user_id"],
                "name": row["display_name"],
                "role": row["role"],
                "active": True,
                "ageDays": None,
                "expiresInHours": None,
                "lastAccessAuditAt": "",
                "ownerAction": "Подтвердить, что эта owner-роль всё ещё нужна.",
                "proof": "оставить owner-role только при явной бизнес-необходимости.",
            }
        )
    for row in blocked_users:
        risk_rows.append(
            {
                "type": "blocked_user",
                "severity": "info",
                "userId": row["user_id"],
                "name": row["display_name"],
                "role": row["role"],
                "active": False,
                "ageDays": None,
                "expiresInHours": None,
                "lastAccessAuditAt": "",
                "ownerAction": "Решить, архивировать ли заблокированную учётку окончательно.",
                "proof": "blocked-user cleanup должен быть отражён в access audit.",
            }
        )
    stale_cutoff = now - timedelta(days=30)
    for row in active_users:
        created_at = parse_datetime(row["created_at"])
        if not created_at or created_at > stale_cutoff:
            continue
        last_audit_at = last_access_audit_by_user.get(str(row["user_id"]))
        if last_audit_at and last_audit_at >= stale_cutoff:
            continue
        risk_rows.append(
            {
                "type": "stale_access_audit",
                "severity": "warning",
                "userId": row["user_id"],
                "name": row["display_name"],
                "role": row["role"],
                "active": True,
                "ageDays": (now - created_at).days,
                "expiresInHours": None,
                "lastAccessAuditAt": last_audit_at.isoformat() if last_audit_at else "",
                "ownerAction": "Провести ручную ревизию роли и записать access audit.",
                "proof": "свежий audit по роли за последние 30 дней.",
            }
        )
    risk_priority = {"danger": 0, "warning": 1, "info": 2}
    risk_rows.sort(
        key=lambda row: (
            risk_priority.get(str(row["severity"]), 9),
            str(row["role"]),
            str(row["name"]),
        )
    )
    role_counts: dict[str, dict[str, int]] = {
        role: {"active": 0, "inactive": 0, "total": 0}
        for role in sorted(ROLE_PERMISSIONS)
    }
    for row in users:
        role = str(row["role"])
        if role not in role_counts:
            role_counts[role] = {"active": 0, "inactive": 0, "total": 0}
        key = "active" if row["is_active"] else "inactive"
        role_counts[role][key] += 1
        role_counts[role]["total"] += 1
    all_permissions = sorted(
        {permission for permissions in ROLE_PERMISSIONS.values() for permission in permissions}
    )
    return {
        "generatedAt": now_iso,
        "database": database_label(),
        "counts": {
            "totalUsers": len(users),
            "activeUsers": len(active_users),
            "blockedUsers": len(blocked_users),
            "ownerUsers": len(owner_users),
            "pendingInvites": len(pending_invites),
            "pendingPasswordResets": len(pending_resets),
            "accessRiskRows": len(risk_rows),
            "staleAccessAudit": len(
                [row for row in risk_rows if row["type"] == "stale_access_audit"]
            ),
        },
        "directory": [
            {
                "id": row["user_id"],
                "login": row["login"],
                "name": row["display_name"],
                "role": row["role"],
                "active": bool(row["is_active"]),
                "createdAt": str(row["created_at"] or ""),
            }
            for row in users
        ],
        "roleMatrix": [
            {
                "role": role,
                "permissions": sorted(ROLE_PERMISSIONS[role]),
                "activeUsers": role_counts[role]["active"],
                "inactiveUsers": role_counts[role]["inactive"],
                "totalUsers": role_counts[role]["total"],
                "canManageUsers": "users.manage" in ROLE_PERMISSIONS[role],
                "canReadFinance": "finance.read" in ROLE_PERMISSIONS[role],
                "canReadIntegrations": "integrations.read" in ROLE_PERMISSIONS[role],
            }
            for role in sorted(ROLE_PERMISSIONS)
        ],
        "permissionIndex": [
            {
                "permission": permission,
                "roles": sorted(
                    role
                    for role, role_permissions in ROLE_PERMISSIONS.items()
                    if permission in role_permissions
                ),
            }
            for permission in all_permissions
        ],
        "pendingInvites": pending_invites,
        "pendingPasswordResets": pending_resets,
        "recentAccessAudit": recent_access_audit,
        "riskRows": risk_rows[:12],
        "nextChecks": next_checks,
    }


def notification_outbox_accountability(database: Database) -> dict:
    rows = read_collection(database, "notification_outbox")
    now = datetime.now(timezone.utc)
    totals = {
        "totalNotifications": len(rows),
        "pending": 0,
        "sent": 0,
        "failed": 0,
        "cancelled": 0,
        "stalePending": 0,
        "needsOwnerAction": 0,
    }
    status_counts: dict[str, int] = {}
    action_rows = []
    for row in rows:
        status = str(row.get("status") or "pending").lower()
        status_counts[status] = status_counts.get(status, 0) + 1
        if status in totals:
            totals[status] += 1
        updated_at = parse_datetime(row.get("updatedAt") or row.get("createdAt"))
        age_hours = 0.0
        if updated_at:
            if updated_at.tzinfo is None:
                updated_at = updated_at.replace(tzinfo=timezone.utc)
            age_hours = round(max((now - updated_at).total_seconds(), 0) / 3600, 1)
        stale_pending = status == "pending" and age_hours >= 24
        if stale_pending:
            totals["stalePending"] += 1
        attempts = int(row.get("attempts") or 0)
        if status == "failed":
            risk = "failed"
            owner_action = "Разобрать ошибку bridge и повторить отправку после исправления"
        elif stale_pending:
            risk = "stale_pending"
            owner_action = "Проверить, почему Telegram bridge не забрал pending уведомление"
        elif status == "pending":
            risk = "pending"
            owner_action = "Держать в очереди bridge и сверить отправку в следующем smoke"
        elif status == "cancelled":
            risk = "cancelled"
            owner_action = "Проверить, что отмена связана с закрытым alert или решением owner"
        else:
            risk = "tracked"
            owner_action = "Оставить как доставленное или уже обработанное уведомление"
        if risk in {"failed", "stale_pending", "pending"}:
            totals["needsOwnerAction"] += 1
        action_rows.append(
            {
                "notificationId": str(row.get("id") or ""),
                "alertId": str(row.get("alertId") or ""),
                "channel": str(row.get("channel") or "telegram"),
                "status": status,
                "severity": str(row.get("severity") or ""),
                "title": str(row.get("title") or "Telegram notification")[:120],
                "targetRole": str(row.get("targetRole") or ""),
                "createdAt": row.get("createdAt") or "",
                "updatedAt": row.get("updatedAt") or "",
                "attempts": attempts,
                "ageHours": age_hours,
                "stalePending": stale_pending,
                "risk": risk,
                "ownerAction": owner_action,
                "proof": "status/attempts в notification_outbox после bridge smoke",
            }
        )
    rank = {
        "failed": 0,
        "stale_pending": 1,
        "pending": 2,
        "cancelled": 3,
        "tracked": 4,
    }
    action_rows.sort(
        key=lambda row: (
            rank.get(row["risk"], 9),
            -float(row["ageHours"] or 0),
            row["notificationId"],
        )
    )
    next_checks = []
    if totals["failed"]:
        next_checks.append(f"Разобрать failed Telegram outbox: {totals['failed']} уведомлений.")
    if totals["stalePending"]:
        next_checks.append(
            f"Проверить bridge: {totals['stalePending']} pending уведомлений старше 24 часов."
        )
    if totals["pending"] and not totals["stalePending"]:
        next_checks.append(
            f"Сверить Telegram bridge smoke: {totals['pending']} pending уведомлений ждут отправки."
        )
    if not next_checks:
        next_checks.append(
            "Telegram outbox управленчески трассируется; повторить контроль после новых alerts."
        )
    return {
        "generatedAt": utc_now(),
        "database": database_label(),
        "totals": totals,
        "statuses": [
            {"status": status, "count": count}
            for status, count in sorted(status_counts.items())
        ],
        "rows": action_rows[:25],
        "nextChecks": next_checks,
        "privacy": (
            "Only notification accountability metadata is returned; body text, "
            "provider payloads, bot credentials, contacts, access links, and "
            "credential material are omitted."
        ),
    }


def access_session_summary(database: Database) -> dict:
    now = datetime.now(timezone.utc)
    now_iso = now.isoformat()
    expired_cursor = database.execute(
        "delete from crm_sessions where expires_at <= ?",
        (now_iso,),
    )
    session_rows = database.execute(
        """
        select s.user_id, s.expires_at, s.created_at,
               u.login, u.display_name, u.role, u.is_active
        from crm_sessions s
        join crm_users u on u.user_id = s.user_id
        where s.expires_at > ?
        order by s.expires_at, u.display_name
        """,
        (now_iso,),
    ).fetchall()
    sessions = []
    role_counts: dict[str, int] = {}
    user_counts: dict[str, int] = {}
    expiring_soon = 0
    owner_sessions = 0
    inactive_user_sessions = 0
    for row in session_rows:
        expires_at = parse_datetime(row["expires_at"])
        created_at = parse_datetime(row["created_at"])
        expires_in_hours = 0.0
        age_hours = 0.0
        if expires_at:
            expires_in_hours = round(
                max((expires_at - now).total_seconds(), 0) / 3600,
                1,
            )
        if created_at:
            age_hours = round(max((now - created_at).total_seconds(), 0) / 3600, 1)
        role = str(row["role"] or "")
        user_id = str(row["user_id"] or "")
        active = bool(row["is_active"])
        if expires_in_hours <= 2:
            expiring_soon += 1
        if role == "owner":
            owner_sessions += 1
        if not active:
            inactive_user_sessions += 1
        role_counts[role] = role_counts.get(role, 0) + 1
        user_counts[user_id] = user_counts.get(user_id, 0) + 1
        status = "active"
        if not active:
            status = "inactive_user"
        elif expires_in_hours <= 2:
            status = "expires_soon"
        sessions.append(
            {
                "userId": user_id,
                "login": row["login"],
                "name": row["display_name"],
                "role": role,
                "activeUser": active,
                "createdAt": str(row["created_at"] or ""),
                "expiresAt": str(row["expires_at"] or ""),
                "ageHours": age_hours,
                "expiresInHours": expires_in_hours,
                "status": status,
            }
        )
    duplicate_user_sessions = sum(1 for count in user_counts.values() if count > 1)
    next_checks = []
    if inactive_user_sessions:
        next_checks.append(
            f"Отозвать {inactive_user_sessions} сессию(и) у заблокированных пользователей."
        )
    if duplicate_user_sessions:
        next_checks.append(
            f"Проверить {duplicate_user_sessions} пользователя(ей) с несколькими активными сессиями."
        )
    if owner_sessions > 1:
        next_checks.append("Проверить, почему owner имеет больше одной активной сессии.")
    if expiring_soon:
        next_checks.append(
            f"Предупредить команду: {expiring_soon} сессия(и) истекают в ближайшие 2 часа."
        )
    if not next_checks:
        next_checks.append("Сессии стабильны; повторить контроль после изменений доступов.")
    return {
        "generatedAt": now_iso,
        "database": database_label(),
        "sessionTtlHours": SESSION_TTL_HOURS,
        "counts": {
            "activeSessions": len(sessions),
            "ownerSessions": owner_sessions,
            "expiringSoon": expiring_soon,
            "inactiveUserSessions": inactive_user_sessions,
            "usersWithMultipleSessions": duplicate_user_sessions,
            "expiredSessionsPurged": max(expired_cursor.rowcount, 0),
        },
        "roleCounts": [
            {"role": role, "activeSessions": role_counts[role]}
            for role in sorted(role_counts)
        ],
        "sessions": sessions,
        "nextChecks": next_checks,
        "privacy": (
            "Sensitive credential material, cookie values, and private access "
            "handoff data are not returned."
        ),
    }


def revoke_access_sessions(
    database: Database,
    *,
    mode: str,
    actor_user_id: str,
    target_user_id: str = "",
) -> dict:
    now_iso = datetime.now(timezone.utc).isoformat()
    database.execute("delete from crm_sessions where expires_at <= ?", (now_iso,))
    if mode == "inactive_users":
        rows = database.execute(
            """
            select s.token_hash, s.user_id, u.login, u.display_name, u.role, u.is_active
            from crm_sessions s
            join crm_users u on u.user_id = s.user_id
            where s.expires_at > ? and u.is_active = 0
            order by u.display_name
            """,
            (now_iso,),
        ).fetchall()
        target = {
            "mode": mode,
            "label": "inactive_users",
            "userId": "",
            "login": "",
            "name": "Заблокированные пользователи",
            "role": "",
        }
    elif mode == "user":
        if not target_user_id:
            return {"error": "user_id_required"}
        if target_user_id == actor_user_id:
            return {"error": "cannot_revoke_current_user_sessions"}
        user_row = database.execute(
            "select user_id, login, display_name, role, is_active from crm_users where user_id = ?",
            (target_user_id,),
        ).fetchone()
        if not user_row:
            return {"error": "user_not_found"}
        rows = database.execute(
            """
            select s.token_hash, s.user_id, u.login, u.display_name, u.role, u.is_active
            from crm_sessions s
            join crm_users u on u.user_id = s.user_id
            where s.expires_at > ? and s.user_id = ?
            order by s.created_at
            """,
            (now_iso, target_user_id),
        ).fetchall()
        target = {
            "mode": mode,
            "label": "user",
            "userId": str(user_row["user_id"] or ""),
            "login": str(user_row["login"] or ""),
            "name": str(user_row["display_name"] or ""),
            "role": str(user_row["role"] or ""),
            "activeUser": bool(user_row["is_active"]),
        }
    else:
        return {"error": "invalid_revoke_mode"}
    for row in rows:
        database.execute(
            "delete from crm_sessions where token_hash = ?",
            (row["token_hash"],),
        )
    affected_users = sorted({str(row["user_id"] or "") for row in rows if row["user_id"]})
    return {
        "status": "revoked",
        "mode": mode,
        "target": target,
        "revokedSessions": len(rows),
        "affectedUsers": affected_users,
        "generatedAt": utc_now(),
        "privacy": (
            "Only revocation counts and safe user metadata are returned; session "
            "hashes, cookie values, and credential values are omitted."
        ),
    }


def task_accountability_summary(database: Database) -> dict:
    owner_user = {"id": "system-owner", "role": "owner", "name": "Owner"}
    state = scoped_state(database, owner_user)
    clients_by_id = {str(client.get("id")): client for client in state["clients"]}
    tasks = [enrich_ai_task(dict(task)) for task in state["tasks"]]
    active_tasks = [task for task in tasks if str(task.get("status") or "") != "done"]
    rows = []
    totals = {
        "totalTasks": len(tasks),
        "activeTasks": len(active_tasks),
        "overdueTasks": 0,
        "missingResult": 0,
        "aiNoResult": 0,
        "unassigned": 0,
        "doneWithoutResult": 0,
    }
    for task in tasks:
        status = str(task.get("status") or "todo")
        result = str(task.get("result") or "").strip()
        assignee = str(task.get("assignee") or "").strip()
        is_done = status == "done"
        is_overdue = not is_done and due_date_is_overdue(task.get("dueAt"))
        missing_result = not result
        ai_status = ai_task_followup_status(task) if str(task.get("source") or "") == "ai" else ""
        if is_overdue:
            totals["overdueTasks"] += 1
        if missing_result and not is_done:
            totals["missingResult"] += 1
        if not assignee:
            totals["unassigned"] += 1
        if is_done and missing_result:
            totals["doneWithoutResult"] += 1
        if ai_status == "no_result":
            totals["aiNoResult"] += 1
        if is_overdue:
            risk = "overdue"
            owner_action = "Попросить ответственного закрыть срок или переназначить задачу сегодня"
        elif not assignee:
            risk = "unassigned"
            owner_action = "Назначить ответственного до следующего owner review"
        elif ai_status == "no_result":
            risk = "ai_no_result"
            owner_action = "Проверить AI-задачу и записать результат follow-up"
        elif missing_result and not is_done:
            risk = "missing_result"
            owner_action = "Записать короткий результат или следующий контакт"
        elif is_done and missing_result:
            risk = "done_without_result"
            owner_action = "Дописать факт результата для закрытой задачи"
        else:
            risk = "tracked"
            owner_action = "Оставить в обычном task review"
        client_id = str(task.get("clientId") or "")
        client = clients_by_id.get(client_id, {})
        rows.append(
            {
                "taskId": str(task.get("id") or ""),
                "title": str(task.get("title") or "Задача")[:120],
                "clientId": client_id,
                "clientName": client.get("name") or task.get("client") or "",
                "assignee": assignee or "не назначен",
                "status": status,
                "dueAt": task.get("dueAt") or "",
                "overdue": is_overdue,
                "hasResult": bool(result),
                "source": task.get("source") or "manual",
                "aiSourceScreen": task.get("aiSourceScreen") or "",
                "aiActionType": task.get("aiActionType") or "",
                "followUpStatus": task.get("followUpStatus") or ai_status or "",
                "risk": risk,
                "ownerAction": owner_action,
                "proof": "нужен result/status в задаче" if risk != "tracked" else "задача уже имеет управленческий след",
            }
        )
    rank = {
        "overdue": 0,
        "unassigned": 1,
        "ai_no_result": 2,
        "missing_result": 3,
        "done_without_result": 4,
        "tracked": 5,
    }
    rows.sort(key=lambda row: (rank.get(row["risk"], 9), str(row["dueAt"] or "9999-12-31"), row["taskId"]))
    proof_closure_rows = [row for row in rows if row["risk"] == "done_without_result"]
    proof_closure = {
        "total": totals["doneWithoutResult"],
        "rows": proof_closure_rows[:10],
        "ownerAction": "Вернуть закрытые задачи без результата на proof review.",
        "proof": "done задача имеет result или audit fact до weekly review.",
    }
    next_checks = []
    if totals["overdueTasks"]:
        next_checks.append(f"Закрыть просрочку задач: {totals['overdueTasks']} активных задач с прошедшим сроком.")
    if totals["unassigned"]:
        next_checks.append(f"Назначить ответственных: {totals['unassigned']} задач без владельца.")
    if totals["aiNoResult"]:
        next_checks.append(f"Проверить AI follow-up: {totals['aiNoResult']} AI-задач без результата.")
    if totals["missingResult"]:
        next_checks.append(f"Дописать результаты: {totals['missingResult']} активных задач без result.")
    if totals["doneWithoutResult"]:
        next_checks.append(f"Вернуть на proof review: {totals['doneWithoutResult']} закрытых задач без result.")
    if not next_checks:
        next_checks.append("Задачи управленчески трассируются; повторить контроль после новых действий команды.")
    return {
        "generatedAt": utc_now(),
        "database": database_label(),
        "totals": totals,
        "proofClosure": proof_closure,
        "rows": rows[:25],
        "nextChecks": next_checks,
        "privacy": (
            "Only task accountability metadata is returned; access links, "
            "credential material, and private provider payloads are omitted."
        ),
    }


def team_accountability_summary(database: Database) -> dict:
    owner_user = {"id": "system-owner", "role": "owner", "name": "Owner"}
    state = scoped_state(database, owner_user)
    users = [
        row_to_dict(row)
        for row in database.execute(
            """
            select user_id, login, display_name, role, is_active, created_at
            from crm_users
            order by created_at, display_name
            """
        ).fetchall()
    ]
    members: dict[str, dict] = {}

    def member_key(name: str, fallback: str = "") -> str:
        normalized = str(name or "").strip()
        return normalized.lower() or fallback

    for row in users:
        key = member_key(row["display_name"], str(row["user_id"]))
        members[key] = {
            "userId": str(row["user_id"] or ""),
            "login": str(row["login"] or ""),
            "name": str(row["display_name"] or ""),
            "role": str(row["role"] or ""),
            "active": bool(row["is_active"]),
            "createdAt": str(row["created_at"] or ""),
            "assignedClients": 0,
            "openTasks": 0,
            "overdueTasks": 0,
            "missingResultTasks": 0,
            "doneWithoutResult": 0,
            "paymentRiskClients": 0,
            "learningRiskClients": 0,
            "openAlerts": 0,
            "riskScore": 0,
        }

    payments_by_client: dict[str, list[dict]] = {}
    for payment in state["payments"]:
        payments_by_client.setdefault(str(payment.get("clientId") or ""), []).append(payment)

    progress_by_client = {
        str(progress.get("clientId") or ""): progress for progress in state["progress"]
    }

    for client in state["clients"]:
        curator = str(client.get("curator") or "").strip()
        if not curator:
            continue
        key = member_key(curator)
        members.setdefault(
            key,
            {
                "userId": "",
                "login": "",
                "name": curator,
                "role": "external_or_unmapped",
                "active": True,
                "createdAt": "",
                "assignedClients": 0,
                "openTasks": 0,
                "overdueTasks": 0,
                "missingResultTasks": 0,
                "doneWithoutResult": 0,
                "paymentRiskClients": 0,
                "learningRiskClients": 0,
                "openAlerts": 0,
                "riskScore": 0,
            },
        )
        members[key]["assignedClients"] += 1
        client_id = str(client.get("id") or "")
        open_payments = [
            payment
            for payment in payments_by_client.get(client_id, [])
            if str(payment.get("status") or "").lower() not in {"paid", "refunded", "cancelled", "canceled"}
            and float(payment.get("amount") or 0) > 0
        ]
        if open_payments:
            members[key]["paymentRiskClients"] += 1
        progress = progress_by_client.get(client_id, {})
        if str(progress.get("retentionRisk") or client.get("retentionRisk") or "").lower() in {"high", "critical"}:
            members[key]["learningRiskClients"] += 1

    unassigned = {
        "userId": "",
        "login": "",
        "name": "не назначен",
        "role": "unassigned",
        "active": False,
        "createdAt": "",
        "assignedClients": 0,
        "openTasks": 0,
        "overdueTasks": 0,
        "missingResultTasks": 0,
        "doneWithoutResult": 0,
        "paymentRiskClients": 0,
        "learningRiskClients": 0,
        "openAlerts": 0,
        "riskScore": 0,
    }
    for task in [enrich_ai_task(dict(task)) for task in state["tasks"]]:
        assignee = str(task.get("assignee") or "").strip()
        target = members.get(member_key(assignee)) if assignee else unassigned
        if assignee and target is None:
            target = dict(unassigned)
            target["name"] = assignee
            target["role"] = "external_or_unmapped"
            target["active"] = True
            members[member_key(assignee)] = target
        status = str(task.get("status") or "todo")
        result = str(task.get("result") or "").strip()
        is_done = status == "done"
        is_overdue = not is_done and due_date_is_overdue(task.get("dueAt"))
        if not is_done:
            target["openTasks"] += 1
        if is_overdue:
            target["overdueTasks"] += 1
        if not result and not is_done:
            target["missingResultTasks"] += 1
        if is_done and not result:
            target["doneWithoutResult"] += 1

    for alert in state["alerts"]:
        if str(alert.get("status") or "") == "resolved":
            continue
        owner = str(alert.get("owner") or "").strip()
        if not owner:
            continue
        key = member_key(owner)
        members.setdefault(
            key,
            {
                **unassigned,
                "name": owner,
                "role": "external_or_unmapped",
                "active": True,
            },
        )
        members[key]["openAlerts"] += 1

    rows = list(members.values())
    if any(unassigned[key] for key in ("openTasks", "overdueTasks", "missingResultTasks", "doneWithoutResult")):
        rows.append(unassigned)
    for row in rows:
        row["riskScore"] = (
            row["overdueTasks"] * 4
            + row["missingResultTasks"] * 2
            + row["doneWithoutResult"] * 2
            + row["paymentRiskClients"] * 3
            + row["learningRiskClients"] * 3
            + row["openAlerts"] * 2
            + (2 if row["role"] == "unassigned" and row["openTasks"] else 0)
        )
        if not row["active"] and row["openTasks"]:
            row["ownerAction"] = "Переназначить задачи с неактивной учётки сегодня."
            row["proof"] = "активные задачи должны перейти на активного ответственного."
        elif row["role"] == "unassigned":
            row["ownerAction"] = "Назначить владельца задачам без ответственного."
            row["proof"] = "task.assignee заполнен и виден в task review."
        elif row["overdueTasks"]:
            row["ownerAction"] = "Разобрать просроченные задачи на ближайшем team review."
            row["proof"] = "due/status/result обновлены по просроченным задачам."
        elif row["paymentRiskClients"]:
            row["ownerAction"] = "Передать сотруднику контроль оплат и следующий контакт."
            row["proof"] = "payment/status или следующий follow-up зафиксирован."
        elif row["learningRiskClients"]:
            row["ownerAction"] = "Попросить куратора записать учебный план восстановления."
            row["proof"] = "learning progress и next task обновлены."
        elif row["missingResultTasks"]:
            row["ownerAction"] = "Дописать результаты по открытым задачам."
            row["proof"] = "result заполнен перед закрытием недели."
        else:
            row["ownerAction"] = "Оставить в обычном team review."
            row["proof"] = "нет критичного операционного разрыва по сотруднику."

    rows.sort(
        key=lambda row: (
            -int(row["riskScore"]),
            -int(row["overdueTasks"]),
            str(row["role"]),
            str(row["name"]),
        )
    )
    totals = {
        "teamMembers": len([row for row in rows if row["role"] != "unassigned"]),
        "activeUsers": len([row for row in users if bool(row["is_active"])]),
        "inactiveUsers": len([row for row in users if not bool(row["is_active"])]),
        "assignedClients": sum(int(row["assignedClients"]) for row in rows),
        "openTasks": sum(int(row["openTasks"]) for row in rows),
        "overdueTasks": sum(int(row["overdueTasks"]) for row in rows),
        "missingResultTasks": sum(int(row["missingResultTasks"]) for row in rows),
        "paymentRiskClients": sum(int(row["paymentRiskClients"]) for row in rows),
        "learningRiskClients": sum(int(row["learningRiskClients"]) for row in rows),
        "openAlerts": sum(int(row["openAlerts"]) for row in rows),
    }
    next_checks = []
    if totals["overdueTasks"]:
        next_checks.append(f"Team review: закрыть {totals['overdueTasks']} просроченных задач.")
    if totals["paymentRiskClients"]:
        next_checks.append(f"Оплаты: назначить контроль по {totals['paymentRiskClients']} клиентам с payment risk.")
    if totals["learningRiskClients"]:
        next_checks.append(f"Обучение: запросить планы восстановления по {totals['learningRiskClients']} клиентам.")
    if totals["missingResultTasks"]:
        next_checks.append(f"Результаты: дописать result по {totals['missingResultTasks']} открытым задачам.")
    if not next_checks:
        next_checks.append("Командная ответственность трассируется; повторить контроль после новых задач и оплат.")
    role_load_rows = []
    role_keys = list(ROLE_PERMISSIONS) + ["external_or_unmapped"]
    unresolved_alerts = [alert for alert in state["alerts"] if str(alert.get("status") or "") != "resolved"]
    active_task_rows = [enrich_ai_task(dict(task)) for task in state["tasks"]]
    for role_key in role_keys:
        meta = TEAM_ROLE_META[role_key]
        role_users = [row for row in users if str(row["role"] or "") == role_key]
        active_users = [row for row in role_users if bool(row["is_active"])]
        inactive_users = [row for row in role_users if not bool(row["is_active"])]
        people_rows = [row for row in rows if row["role"] == role_key]
        assigned_clients = [
            client for client in state["clients"] if team_role_for_name(str(client.get("curator") or ""), users) == role_key
        ]
        open_tasks = [
            task
            for task in active_task_rows
            if str(task.get("status") or "") != "done"
            and team_role_for_name(str(task.get("assignee") or ""), users) == role_key
        ]
        overdue_tasks = [task for task in open_tasks if due_date_is_overdue(task.get("dueAt"))]
        open_alerts = [
            alert for alert in unresolved_alerts if team_role_for_name(str(alert.get("owner") or ""), users) == role_key
        ]
        payment_risk = sum(int(row["paymentRiskClients"]) for row in people_rows)
        learning_risk = sum(int(row["learningRiskClients"]) for row in people_rows)
        proof_gap = sum(int(row["doneWithoutResult"]) for row in people_rows)
        risk_score = (
            len(overdue_tasks) * 4
            + payment_risk * 3
            + learning_risk * 3
            + proof_gap * 3
            + len(open_alerts) * 2
            + (
                6
                if role_key != "external_or_unmapped"
                and not active_users
                and (open_tasks or assigned_clients)
                else 0
            )
            + (4 if inactive_users and (open_tasks or assigned_clients) else 0)
            + (5 if role_key == "owner" and len(active_users) > 1 else 0)
        )
        proof = f"{len(active_users)} active users · {len(meta['routes'])} screens allowed."
        owner_action = "Оставить роль без изменений до следующей ревизии."
        if role_key == "external_or_unmapped" and (open_tasks or assigned_clients or open_alerts):
            owner_action = "Привязать внешнюю работу к CRM-роли или переназначить ответственному."
            proof = "у каждой задачи, клиента и alert есть сотрудник с понятной CRM-ролью."
        elif not active_users and (open_tasks or assigned_clients):
            owner_action = "Назначить активного сотрудника на роль или перенести работу."
            proof = "роль имеет активного пользователя либо workload переназначен."
        elif role_key == "owner" and len(active_users) > 1:
            owner_action = "Минимизировать owner-доступ и оставить только бизнес-необходимый."
            proof = "owner-role подтверждён в access audit, лишний owner снят или объяснён."
        elif overdue_tasks or proof_gap:
            owner_action = "Закрыть task proof по роли до расширения доступа."
            proof = "overdue/result обновлены, закрытые задачи имеют результат."
        elif payment_risk or learning_risk:
            owner_action = "Проверить, хватает ли роли доступа для закрытия риска."
            proof = "payment/learning risk закрыт или передан роли с нужным экраном."
        elif inactive_users and (open_tasks or assigned_clients):
            owner_action = "Проверить offboarding и переназначить хвосты."
            proof = "inactive user не владеет открытой работой или доступ отозван."
        role_load_rows.append(
            {
                "role": role_key,
                "label": meta["label"],
                "routes": meta["routes"],
                "note": meta["note"],
                "activeUsers": len(active_users),
                "inactiveUsers": len(inactive_users),
                "assignedClients": len(assigned_clients),
                "openTasks": len(open_tasks),
                "overdueTasks": len(overdue_tasks),
                "openAlerts": len(open_alerts),
                "paymentRiskClients": payment_risk,
                "learningRiskClients": learning_risk,
                "proofGapTasks": proof_gap,
                "riskScore": risk_score,
                "ownerAction": owner_action,
                "proof": proof,
            }
        )
    role_load_rows.sort(
        key=lambda row: (
            -int(row["riskScore"]),
            -int(row["openTasks"]),
            str(row["label"]),
        )
    )
    role_load_totals = {
        "rolesInFocus": len([row for row in role_load_rows if int(row["riskScore"]) > 0]),
        "rolesWithoutActiveOwner": len(
            [
                row
                for row in role_load_rows
                if not int(row["activeUsers"]) and (int(row["openTasks"]) or int(row["assignedClients"]))
            ]
        ),
        "overdueTasks": sum(int(row["overdueTasks"]) for row in role_load_rows),
        "proofGapTasks": sum(int(row["proofGapTasks"]) for row in role_load_rows),
        "extraOwnerUsers": max(
            0,
            next((int(row["activeUsers"]) for row in role_load_rows if row["role"] == "owner"), 0) - 1,
        ),
    }
    return {
        "generatedAt": utc_now(),
        "database": database_label(),
        "totals": totals,
        "rows": rows[:25],
        "roleLoad": {
            "totals": role_load_totals,
            "rows": role_load_rows,
        },
        "nextChecks": next_checks,
        "privacy": (
            "Only team accountability metadata is returned; contacts, access links, "
            "payment links, provider payloads, and credential material are omitted."
        ),
    }


def client_follow_up_summary(database: Database) -> dict:
    owner_user = {"id": "system-owner", "role": "owner", "name": "Owner"}
    state = scoped_state(database, owner_user)
    clients = state["clients"]
    progress_by_client = {
        str(progress.get("clientId")): progress for progress in state["progress"]
    }
    payments_by_client: dict[str, list[dict]] = {}
    for payment in state["payments"]:
        payments_by_client.setdefault(str(payment.get("clientId") or ""), []).append(payment)
    tasks_by_client: dict[str, list[dict]] = {}
    for task in [enrich_ai_task(dict(task)) for task in state["tasks"]]:
        tasks_by_client.setdefault(str(task.get("clientId") or ""), []).append(task)

    rows = []
    totals = {
        "totalClients": len(clients),
        "needsFollowUp": 0,
        "paymentRiskClients": 0,
        "progressRiskClients": 0,
        "taskRiskClients": 0,
        "overduePaymentAmount": 0.0,
        "openPaymentAmount": 0.0,
    }
    for client in clients:
        client_id = str(client.get("id") or "")
        client_payments = payments_by_client.get(client_id, [])
        open_payments = [payment for payment in client_payments if payment_is_open(payment)]
        overdue_payments = [
            payment
            for payment in open_payments
            if due_date_is_overdue(payment.get("dueAt") or payment.get("paymentDue"))
        ]
        open_payment_amount = sum(amount_value(payment) for payment in open_payments)
        overdue_payment_amount = sum(amount_value(payment) for payment in overdue_payments)
        progress = progress_by_client.get(client_id, {})
        raw_progress_score = progress.get("progress")
        if raw_progress_score is None:
            raw_progress_score = client.get("progress")
        progress_score = int(raw_progress_score or 0)
        retention_risk = str(
            progress.get("retentionRisk") or client.get("retentionRisk") or ""
        ).lower()
        has_progress_signal = raw_progress_score is not None or bool(retention_risk)
        progress_risk = retention_risk == "high" or (
            has_progress_signal and progress_score < 35
        )
        client_tasks = tasks_by_client.get(client_id, [])
        open_tasks = [
            task for task in client_tasks if str(task.get("status") or "") != "done"
        ]
        overdue_tasks = [
            task for task in open_tasks if due_date_is_overdue(task.get("dueAt"))
        ]
        missing_result_tasks = [
            task
            for task in open_tasks
            if not str(task.get("result") or "").strip()
        ]
        ai_follow_up_gaps = [
            task
            for task in client_tasks
            if str(task.get("source") or "") == "ai"
            and ai_task_followup_status(task) == "no_result"
        ]
        payment_risk = bool(open_payments)
        task_risk = bool(overdue_tasks or missing_result_tasks or ai_follow_up_gaps)
        if not (payment_risk or progress_risk or task_risk):
            continue
        risk_labels = []
        if overdue_payments:
            risk_labels.append("payment_overdue")
            owner_action = "Передать продажам контроль оплаты и срок следующего контакта"
        elif open_payments:
            risk_labels.append("payment_open")
            owner_action = "Проверить оплату и зафиксировать следующий follow-up"
        elif progress_risk:
            risk_labels.append("progress_risk")
            owner_action = "Попросить куратора записать учебный план восстановления"
        elif overdue_tasks:
            risk_labels.append("task_overdue")
            owner_action = "Закрыть просроченную задачу по клиенту сегодня"
        elif ai_follow_up_gaps:
            risk_labels.append("ai_follow_up_gap")
            owner_action = "Проверить AI follow-up и записать результат"
        else:
            risk_labels.append("missing_task_result")
            owner_action = "Дописать результат открытой задачи по клиенту"
        if progress_risk and "progress_risk" not in risk_labels:
            risk_labels.append("progress_risk")
        if overdue_tasks and "task_overdue" not in risk_labels:
            risk_labels.append("task_overdue")
        if missing_result_tasks and "missing_task_result" not in risk_labels:
            risk_labels.append("missing_task_result")
        if ai_follow_up_gaps and "ai_follow_up_gap" not in risk_labels:
            risk_labels.append("ai_follow_up_gap")
        totals["needsFollowUp"] += 1
        totals["paymentRiskClients"] += 1 if payment_risk else 0
        totals["progressRiskClients"] += 1 if progress_risk else 0
        totals["taskRiskClients"] += 1 if task_risk else 0
        totals["overduePaymentAmount"] += overdue_payment_amount
        totals["openPaymentAmount"] += open_payment_amount
        rows.append(
            {
                "clientId": client_id,
                "name": str(client.get("name") or "Клиент")[:120],
                "program": str(client.get("program") or ""),
                "status": str(client.get("status") or ""),
                "stage": str(client.get("stage") or ""),
                "curator": str(client.get("curator") or ""),
                "risk": risk_labels[0],
                "riskLabels": risk_labels,
                "openPayments": len(open_payments),
                "overduePayments": len(overdue_payments),
                "openPaymentAmount": open_payment_amount,
                "overduePaymentAmount": overdue_payment_amount,
                "progress": progress_score,
                "retentionRisk": retention_risk or "unknown",
                "openTasks": len(open_tasks),
                "overdueTasks": len(overdue_tasks),
                "missingResultTasks": len(missing_result_tasks),
                "aiFollowUpGaps": len(ai_follow_up_gaps),
                "ownerAction": owner_action,
                "proof": "обновить payment/progress/task result в CRM после follow-up",
            }
        )
    rank = {
        "payment_overdue": 0,
        "payment_open": 1,
        "progress_risk": 2,
        "task_overdue": 3,
        "ai_follow_up_gap": 4,
        "missing_task_result": 5,
    }
    rows.sort(
        key=lambda row: (
            rank.get(row["risk"], 9),
            -float(row["overduePaymentAmount"] or 0),
            -int(row["overdueTasks"] or 0),
            row["clientId"],
        )
    )
    totals["overduePaymentAmount"] = round(totals["overduePaymentAmount"], 2)
    totals["openPaymentAmount"] = round(totals["openPaymentAmount"], 2)
    next_checks = []
    if totals["paymentRiskClients"]:
        next_checks.append(
            f"Разобрать оплату: {totals['paymentRiskClients']} клиентов с открытыми счетами."
        )
    if totals["progressRiskClients"]:
        next_checks.append(
            f"Попросить кураторов восстановить прогресс: {totals['progressRiskClients']} клиентов в учебном риске."
        )
    if totals["taskRiskClients"]:
        next_checks.append(
            f"Закрыть клиентские task gaps: {totals['taskRiskClients']} клиентов с задачами без результата или сроком."
        )
    if not next_checks:
        next_checks.append("Клиентский follow-up стабилен; повторить проверку после новых оплат и задач.")
    return {
        "generatedAt": utc_now(),
        "database": database_label(),
        "totals": totals,
        "rows": rows[:25],
        "nextChecks": next_checks,
        "privacy": (
            "Only owner follow-up metadata is returned; contacts, payment links, "
            "provider payloads, private access URLs, and credential material are omitted."
        ),
    }


def learning_progress_accountability_summary(database: Database) -> dict:
    owner_user = {"id": "system-owner", "role": "owner", "name": "Owner"}
    state = scoped_state(database, owner_user)
    clients_by_id = {str(client.get("id") or ""): client for client in state["clients"]}
    progress_by_client = {
        str(progress.get("clientId") or ""): progress for progress in state["progress"]
    }
    tasks_by_client: dict[str, list[dict]] = {}
    for task in [enrich_ai_task(dict(task)) for task in state["tasks"]]:
        tasks_by_client.setdefault(str(task.get("clientId") or ""), []).append(task)

    candidate_client_ids = set(progress_by_client)
    for client in state["clients"]:
        client_id = str(client.get("id") or "")
        stage = str(client.get("stage") or "")
        status = str(client.get("status") or "")
        paid = float(client.get("paid") or 0)
        if status == "Активен" or stage in {"Оплачен", "Учится"} or paid > 0:
            candidate_client_ids.add(client_id)

    rows = []
    totals = {
        "students": 0,
        "trackedProgress": len(progress_by_client),
        "missingProgress": 0,
        "retentionHigh": 0,
        "lowProgress": 0,
        "staleActivity": 0,
        "missingLearningTask": 0,
        "overdueLearningTasks": 0,
    }
    stale_cutoff = date.today() - timedelta(days=7)
    for client_id in sorted(candidate_client_ids, key=lambda value: (len(value), value)):
        client = clients_by_id.get(client_id, {})
        progress = progress_by_client.get(client_id, {})
        if not client and not progress:
            continue
        totals["students"] += 1
        raw_progress_score = progress.get("progress")
        if raw_progress_score is None:
            raw_progress_score = client.get("progress")
        progress_score = int(raw_progress_score or 0)
        retention_risk = str(
            progress.get("retentionRisk") or client.get("retentionRisk") or ""
        ).lower()
        client_tasks = tasks_by_client.get(client_id, [])
        open_tasks = [
            task for task in client_tasks if str(task.get("status") or "") != "done"
        ]
        overdue_tasks = [
            task for task in open_tasks if due_date_is_overdue(task.get("dueAt"))
        ]
        last_activity = str(
            progress.get("lastActivity") or client.get("lastActivity") or ""
        ).strip()
        parsed_activity = parse_datetime(last_activity)
        activity_stale = False
        if parsed_activity:
            activity_stale = parsed_activity.date() <= stale_cutoff
        elif progress:
            activity_stale = True

        missing_progress = not progress
        low_progress = bool(progress) and progress_score < 35
        missing_learning_task = not open_tasks
        if missing_progress:
            risk = "progress_missing"
            owner_action = "Попросить куратора указать текущий шаг и прогресс активного ученика"
        elif retention_risk == "high":
            risk = "retention_high"
            owner_action = "Разобрать ученика на учебном созвоне и записать план восстановления"
        elif low_progress:
            risk = "progress_low"
            owner_action = "Поставить учебный next step и обновить lessons/tasks progress"
        elif overdue_tasks:
            risk = "learning_task_overdue"
            owner_action = "Закрыть просроченную учебную задачу и записать результат"
        elif activity_stale:
            risk = "activity_stale"
            owner_action = "Проверить последнюю активность и обновить учебный факт"
        elif missing_learning_task:
            risk = "missing_learning_task"
            owner_action = "Создать следующий учебный шаг с владельцем и сроком"
        else:
            risk = "tracked"
            owner_action = "Оставить в обычном учебном контроле"

        if missing_progress:
            totals["missingProgress"] += 1
        if retention_risk == "high":
            totals["retentionHigh"] += 1
        if low_progress:
            totals["lowProgress"] += 1
        if activity_stale:
            totals["staleActivity"] += 1
        if missing_learning_task:
            totals["missingLearningTask"] += 1
        totals["overdueLearningTasks"] += len(overdue_tasks)

        rows.append(
            {
                "clientId": client_id,
                "clientName": str(client.get("name") or "Клиент")[:120],
                "program": str(progress.get("program") or client.get("program") or ""),
                "level": str(progress.get("level") or client.get("level") or ""),
                "step": int(progress.get("step") or progress.get("week") or client.get("step") or client.get("week") or 0),
                "week": int(progress.get("week") or client.get("week") or 0),
                "curator": str(client.get("curator") or ""),
                "progress": progress_score,
                "lessonsDone": int(progress.get("lessonsDone") or 0),
                "tasksDone": int(progress.get("tasksDone") or client.get("tasksDone") or 0),
                "quranPages": int(progress.get("quranPages") or client.get("quranPages") or 0),
                "deeds": int(progress.get("deeds") or client.get("deeds") or 0),
                "retentionRisk": retention_risk or "unknown",
                "lastActivity": last_activity,
                "openLearningTasks": len(open_tasks),
                "overdueLearningTasks": len(overdue_tasks),
                "risk": risk,
                "ownerAction": owner_action,
                "proof": "обновить процент, шаг, последнюю активность и результат задачи после учебного контакта",
            }
        )
    rank = {
        "progress_missing": 0,
        "retention_high": 1,
        "progress_low": 2,
        "learning_task_overdue": 3,
        "activity_stale": 4,
        "missing_learning_task": 5,
        "tracked": 6,
    }
    rows.sort(
        key=lambda row: (
            rank.get(row["risk"], 9),
            -int(row["overdueLearningTasks"] or 0),
            int(row["progress"] or 0),
            row["clientId"],
        )
    )
    next_checks = []
    if totals["missingProgress"]:
        next_checks.append(
            f"Завести учебный прогресс: {totals['missingProgress']} активных учеников без progress record."
        )
    if totals["retentionHigh"] or totals["lowProgress"]:
        next_checks.append(
            f"Разобрать учебный риск: {totals['retentionHigh']} high-risk и {totals['lowProgress']} low-progress учеников."
        )
    if totals["overdueLearningTasks"]:
        next_checks.append(
            f"Закрыть учебные задачи: {totals['overdueLearningTasks']} просроченных learning task."
        )
    if totals["staleActivity"]:
        next_checks.append(
            f"Обновить активность: {totals['staleActivity']} progress records без свежего lastActivity."
        )
    if not next_checks:
        next_checks.append("Учебный прогресс трассируется; повторить контроль после новых уроков и задач.")
    return {
        "generatedAt": utc_now(),
        "database": database_label(),
        "totals": totals,
        "rows": rows[:25],
        "nextChecks": next_checks,
        "privacy": (
            "Only learning progress accountability metadata is returned; contacts, "
            "access links, payment links, provider payloads, prompts, and credential "
            "material are omitted."
        ),
    }


def sales_pipeline_summary(database: Database) -> dict:
    owner_user = {"id": "system-owner", "role": "owner", "name": "Owner"}
    state = scoped_state(database, owner_user)
    clients_by_id = {str(client.get("id") or ""): client for client in state["clients"]}
    payments_by_client: dict[str, list[dict]] = {}
    for payment in state["payments"]:
        payments_by_client.setdefault(str(payment.get("clientId") or ""), []).append(payment)
    tasks_by_client: dict[str, list[dict]] = {}
    for task in [enrich_ai_task(dict(task)) for task in state["tasks"]]:
        tasks_by_client.setdefault(str(task.get("clientId") or ""), []).append(task)
    marketing_by_client: dict[str, list[dict]] = {}
    for event in state["marketingEvents"]:
        marketing_by_client.setdefault(str(event.get("clientId") or ""), []).append(event)

    candidate_client_ids = {
        str(lead.get("clientId") or "")
        for lead in state["leads"]
        if str(lead.get("clientId") or "")
    }
    for client in state["clients"]:
        stage = str(client.get("stage") or "")
        status = str(client.get("status") or "")
        if stage != "Оплачен" or status in {"Новый", "Ожидает"}:
            candidate_client_ids.add(str(client.get("id") or ""))

    rows = []
    totals = {
        "pipelineClients": 0,
        "newLeads": 0,
        "qualificationDue": 0,
        "proposalDue": 0,
        "paymentDue": 0,
        "missingNextTask": 0,
        "overdueTasks": 0,
        "missingAttribution": 0,
        "openPaymentAmount": 0.0,
    }
    lead_stage_names = {"Новый лид", "Диагностика", "Предложение", "Ожидает оплату"}
    for client_id in sorted(candidate_client_ids, key=lambda value: (len(value), value)):
        client = clients_by_id.get(client_id)
        if not client:
            continue
        stage = str(client.get("stage") or "")
        if stage == "Оплачен":
            continue
        status = str(client.get("status") or "")
        source = str(client.get("source") or "")
        campaign = str(client.get("utmCampaign") or "")
        client_tasks = tasks_by_client.get(client_id, [])
        open_tasks = [
            task for task in client_tasks if str(task.get("status") or "") != "done"
        ]
        overdue_tasks = [
            task for task in open_tasks if due_date_is_overdue(task.get("dueAt"))
        ]
        open_payments = [
            payment
            for payment in payments_by_client.get(client_id, [])
            if payment_is_open(payment)
        ]
        overdue_payments = [
            payment
            for payment in open_payments
            if due_date_is_overdue(payment.get("dueAt") or payment.get("paymentDue"))
        ]
        open_amount = sum(amount_value(payment) for payment in open_payments)
        lead_events = [
            event
            for event in marketing_by_client.get(client_id, [])
            if marketing_event_type(event) in MARKETING_LEAD_EVENTS
        ]
        missing_attribution = not (source or campaign or lead_events)
        if stage in lead_stage_names or status in {"Новый", "Ожидает"}:
            totals["pipelineClients"] += 1
        if stage == "Новый лид":
            totals["newLeads"] += 1
        if stage == "Диагностика":
            totals["qualificationDue"] += 1
        if stage == "Предложение":
            totals["proposalDue"] += 1
        if stage == "Ожидает оплату" or open_payments:
            totals["paymentDue"] += 1
        if not open_tasks:
            totals["missingNextTask"] += 1
        if overdue_tasks:
            totals["overdueTasks"] += len(overdue_tasks)
        if missing_attribution:
            totals["missingAttribution"] += 1
        totals["openPaymentAmount"] += open_amount

        if overdue_payments:
            risk = "payment_overdue"
            owner_action = "Передать продажам дожим оплаты и записать следующий контакт"
        elif overdue_tasks:
            risk = "next_step_overdue"
            owner_action = "Закрыть просроченный следующий шаг по лиду сегодня"
        elif not open_tasks:
            risk = "missing_next_task"
            owner_action = "Создать задачу продаж с владельцем и сроком"
        elif missing_attribution:
            risk = "missing_attribution"
            owner_action = "Сверить источник лида и UTM перед оценкой канала"
        elif stage == "Новый лид":
            risk = "new_lead"
            owner_action = "Квалифицировать лид и перевести в диагностику или отказ"
        elif stage == "Диагностика":
            risk = "qualification_due"
            owner_action = "Провести диагностику и зафиксировать решение"
        elif stage == "Предложение":
            risk = "proposal_due"
            owner_action = "Отправить предложение и назначить дату follow-up"
        elif stage == "Ожидает оплату" or open_payments:
            risk = "payment_due"
            owner_action = "Проверить счет, статус оплаты и следующий контакт"
        else:
            risk = "tracked"
            owner_action = "Оставить в обычном sales review"
        rows.append(
            {
                "clientId": client_id,
                "clientName": str(client.get("name") or "Клиент")[:120],
                "stage": stage,
                "status": status,
                "program": str(client.get("program") or ""),
                "source": source or "unknown",
                "utmCampaign": campaign,
                "openTasks": len(open_tasks),
                "overdueTasks": len(overdue_tasks),
                "openPayments": len(open_payments),
                "overduePayments": len(overdue_payments),
                "openPaymentAmount": round(open_amount, 2),
                "leadEvents": len(lead_events),
                "missingAttribution": missing_attribution,
                "risk": risk,
                "ownerAction": owner_action,
                "proof": "обновить stage/task/payment/attribution после sales follow-up",
            }
        )
    rank = {
        "payment_overdue": 0,
        "next_step_overdue": 1,
        "missing_next_task": 2,
        "missing_attribution": 3,
        "new_lead": 4,
        "qualification_due": 5,
        "proposal_due": 6,
        "payment_due": 7,
        "tracked": 8,
    }
    rows.sort(
        key=lambda row: (
            rank.get(row["risk"], 9),
            -float(row["openPaymentAmount"] or 0),
            row["clientId"],
        )
    )
    totals["openPaymentAmount"] = round(totals["openPaymentAmount"], 2)
    next_checks = []
    if totals["paymentDue"]:
        next_checks.append(
            f"Дожать оплату: {totals['paymentDue']} лидов или клиентов ждут платежного решения."
        )
    if totals["overdueTasks"]:
        next_checks.append(
            f"Закрыть sales next step: {totals['overdueTasks']} просроченных задач в воронке."
        )
    if totals["missingNextTask"]:
        next_checks.append(
            f"Создать следующий шаг: {totals['missingNextTask']} лидов без открытой sales-задачи."
        )
    if totals["missingAttribution"]:
        next_checks.append(
            f"Починить атрибуцию: {totals['missingAttribution']} лидов без источника, UTM или lead-события."
        )
    if not next_checks:
        next_checks.append("Sales pipeline трассируется; повторить контроль после новых site/bot lead событий.")
    return {
        "generatedAt": utc_now(),
        "database": database_label(),
        "totals": totals,
        "rows": rows[:25],
        "nextChecks": next_checks,
        "privacy": (
            "Only sales pipeline metadata is returned; contacts, payment links, "
            "provider payloads, access links, and credential material are omitted."
        ),
    }


def referral_accountability_summary(database: Database) -> dict:
    owner_user = {"id": "system-owner", "role": "owner", "name": "Owner"}
    state = scoped_state(database, owner_user)
    clients = state["clients"]
    payments = state["payments"]
    cards = [referral_card_from_state(client, clients, payments) for client in clients]
    active_cards = [
        card
        for card in cards
        if card["stats"]["invited"] > 0 or card["stats"]["revenue"] > 0
    ]
    rows = []
    totals = {
        "referrers": len(active_cards),
        "invited": 0,
        "paidInvited": 0,
        "unpaidInvited": 0,
        "revenue": 0.0,
        "payout": 0,
        "charity": 0,
        "goodDeeds": 0,
        "quranPages": 0,
        "needsOwnerAction": 0,
    }
    for card in active_cards:
        stats = card["stats"]
        invited = stats["invited"]
        paid_invited = stats["paid"]
        unpaid_invited = max(0, invited - paid_invited)
        revenue = amount_value(stats, "revenue")
        if invited and not paid_invited:
            risk = "invited_without_payment"
            owner_action = "Передать продажам дожим приглашённых без оплаты"
        elif revenue and unpaid_invited:
            risk = "partial_conversion"
            owner_action = "Проверить, кого из приглашённых довести до оплаты"
        elif revenue:
            risk = "payout_ready"
            owner_action = "Сверить выплату, садаку и благодарность рефереру"
        else:
            risk = "tracked"
            owner_action = "Оставить в наблюдении до нового приглашения"
        if risk != "tracked":
            totals["needsOwnerAction"] += 1
        totals["invited"] += invited
        totals["paidInvited"] += paid_invited
        totals["unpaidInvited"] += unpaid_invited
        totals["revenue"] += revenue
        totals["payout"] += int(stats["payout"] or 0)
        totals["charity"] += int(stats["charity"] or 0)
        totals["goodDeeds"] += int(stats["goodDeeds"] or 0)
        totals["quranPages"] += int(stats["quranPages"] or 0)
        rows.append(
            {
                "referrerId": str(card["client"].get("id") or ""),
                "referrerName": str(card["client"].get("name") or "Клиент")[:120],
                "referralCode": str(card["client"].get("referralCode") or ""),
                "invited": invited,
                "paidInvited": paid_invited,
                "unpaidInvited": unpaid_invited,
                "revenue": round(revenue, 2),
                "payout": int(stats["payout"] or 0),
                "charity": int(stats["charity"] or 0),
                "goodDeeds": int(stats["goodDeeds"] or 0),
                "quranPages": int(stats["quranPages"] or 0),
                "familiesTouched": int(stats["familiesTouched"] or 0),
                "risk": risk,
                "ownerAction": owner_action,
                "proof": "сверить referral ledger, payment status и thank-you follow-up в CRM",
            }
        )
    rows.sort(
        key=lambda row: (
            {
                "invited_without_payment": 0,
                "partial_conversion": 1,
                "payout_ready": 2,
                "tracked": 3,
            }.get(row["risk"], 9),
            -float(row["revenue"] or 0),
            -int(row["invited"] or 0),
            row["referrerId"],
        )
    )
    totals["revenue"] = round(totals["revenue"], 2)
    next_checks = []
    if totals["unpaidInvited"]:
        next_checks.append(
            f"Дожать приглашённых без оплаты: {totals['unpaidInvited']} клиентов в реферальном контуре."
        )
    if totals["payout"] or totals["charity"]:
        next_checks.append(
            f"Сверить реферальные начисления: payout {totals['payout']} RUB, садака {totals['charity']} RUB."
        )
    if not next_checks:
        next_checks.append("Реферальный контур пуст или стабилен; повторить после новых share/lead/payment событий.")
    return {
        "generatedAt": utc_now(),
        "database": database_label(),
        "totals": totals,
        "rows": rows[:25],
        "nextChecks": next_checks,
        "privacy": (
            "Only referral accountability metadata is returned; share URLs, "
            "contacts, provider payloads, access links, and credential material are omitted."
        ),
    }


def data_quality_summary(database: Database) -> dict:
    sync_bot_records(database)
    state = {
        frontend_key: read_collection(database, table)
        for frontend_key, table in COLLECTIONS.items()
    }
    clients = state["clients"]
    client_ids = {str(client.get("id") or "") for client in clients}
    alert_ids = {str(alert.get("id") or "") for alert in state["alerts"]}
    client_names: dict[str, list[str]] = {}
    for client in clients:
        normalized_name = " ".join(str(client.get("name") or "").lower().split())
        if normalized_name:
            client_names.setdefault(normalized_name, []).append(str(client.get("id") or ""))

    issue_rows = []

    def add_issue(
        issue: str,
        collection: str,
        sample_ids: list[str],
        owner_action: str,
        proof: str,
        severity: str = "warning",
    ) -> None:
        if not sample_ids:
            return
        issue_rows.append(
            {
                "issue": issue,
                "collection": collection,
                "severity": severity,
                "count": len(sample_ids),
                "sampleIds": sample_ids[:10],
                "ownerAction": owner_action,
                "proof": proof,
            }
        )

    duplicate_client_ids = []
    for ids in client_names.values():
        if len(ids) > 1:
            duplicate_client_ids.extend(ids)
    add_issue(
        "duplicate_client_names",
        "clients",
        duplicate_client_ids,
        "Сверить карточки клиентов и объединить дубли до следующего импорта.",
        "один реальный клиент = одна CRM карточка",
        "danger",
    )
    add_issue(
        "clients_without_curator",
        "clients",
        [
            str(client.get("id") or "")
            for client in clients
            if not str(client.get("curator") or "").strip()
        ],
        "Назначить ответственного куратора или owner для каждой активной карточки.",
        "client.curator заполнен перед weekly review",
    )
    add_issue(
        "orphan_payments",
        "payments",
        [
            str(payment.get("id") or "")
            for payment in state["payments"]
            if str(payment.get("clientId") or "") not in client_ids
        ],
        "Привязать оплату к существующему клиенту или вынести в ручную сверку.",
        "payment.clientId существует в clients",
        "danger",
    )
    add_issue(
        "open_payments_without_amount",
        "payments",
        [
            str(payment.get("id") or "")
            for payment in state["payments"]
            if payment_is_open(payment) and amount_value(payment) <= 0
        ],
        "Уточнить сумму открытого счёта до отправки follow-up продажам.",
        "open payment имеет amount > 0",
    )
    add_issue(
        "orphan_tasks",
        "tasks",
        [
            str(task.get("id") or "")
            for task in state["tasks"]
            if str(task.get("clientId") or "").strip()
            and str(task.get("clientId") or "") not in client_ids
        ],
        "Перепривязать задачу к актуальной карточке или закрыть как ошибочную.",
        "task.clientId существует в clients",
        "danger",
    )
    add_issue(
        "tasks_without_owner",
        "tasks",
        [
            str(task.get("id") or "")
            for task in state["tasks"]
            if str(task.get("status") or "") != "done"
            and not str(task.get("assignee") or "").strip()
        ],
        "Назначить ответственного до ежедневного разбора задач.",
        "у каждой открытой задачи есть assignee",
    )
    add_issue(
        "orphan_progress",
        "learning_progress",
        [
            str(progress.get("clientId") or "")
            for progress in state["progress"]
            if str(progress.get("clientId") or "") not in client_ids
        ],
        "Привязать прогресс к существующему клиенту или удалить технический хвост.",
        "progress.clientId существует в clients",
    )
    add_issue(
        "orphan_leads",
        "leads",
        [
            str(lead.get("id") or "")
            for lead in state["leads"]
            if str(lead.get("clientId") or "") not in client_ids
        ],
        "Сверить лид с карточкой клиента перед передачей в продажи.",
        "lead.clientId существует в clients",
    )
    add_issue(
        "orphan_notifications",
        "notifications",
        [
            str(notification.get("id") or "")
            for notification in state["notifications"]
            if str(notification.get("alertId") or "").strip()
            and str(notification.get("alertId") or "") not in alert_ids
        ],
        "Сверить уведомление с alert или закрыть технический outbox-хвост.",
        "notification.alertId существует в alerts",
    )

    severity_rank = {"danger": 0, "warning": 1, "info": 2}
    issue_rows.sort(
        key=lambda row: (
            severity_rank.get(row["severity"], 9),
            -int(row["count"]),
            row["issue"],
        )
    )
    totals = {
        "clients": len(clients),
        "payments": len(state["payments"]),
        "tasks": len(state["tasks"]),
        "leads": len(state["leads"]),
        "progress": len(state["progress"]),
        "alerts": len(state["alerts"]),
        "notifications": len(state["notifications"]),
        "issues": len(issue_rows),
        "dangerIssues": sum(1 for row in issue_rows if row["severity"] == "danger"),
        "warningIssues": sum(1 for row in issue_rows if row["severity"] == "warning"),
    }
    next_checks = []
    if totals["dangerIssues"]:
        next_checks.append(
            f"Сначала закрыть критичные связи данных: {totals['dangerIssues']} issue."
        )
    if any(row["issue"] == "clients_without_curator" for row in issue_rows):
        next_checks.append("Назначить кураторов клиентам без ответственного.")
    if any(row["issue"] == "open_payments_without_amount" for row in issue_rows):
        next_checks.append("Проверить открытые счета без суммы до finance follow-up.")
    if not next_checks:
        next_checks.append("Качество CRM-данных стабильно; повторить после импорта или sync.")
    return {
        "generatedAt": utc_now(),
        "database": database_label(),
        "totals": totals,
        "rows": issue_rows[:25],
        "nextChecks": next_checks,
        "privacy": (
            "Only aggregate data-quality metadata and safe internal ids are returned; "
            "contacts, payment links, provider payloads, credential material, and "
            "raw client records are omitted."
        ),
    }


def ai_accountability_summary(database: Database) -> dict:
    owner_user = {"id": "system-owner", "role": "owner", "name": "Owner"}
    state = scoped_state(database, owner_user)
    ai_tasks = []
    for raw_task in state["tasks"]:
        task = enrich_ai_task(dict(raw_task))
        if (
            str(task.get("source") or "") == "ai"
            or bool(task.get("aiActionType"))
            or bool(task.get("aiSourceScreen"))
        ):
            ai_tasks.append(task)

    def is_owner_today_task(task: dict) -> bool:
        auto_key = str(task.get("autoKey") or "")
        return (
            str(task.get("source") or "") == "owner_today"
            or str(task.get("aiActionType") or "") == "owner_today_action"
            or auto_key.startswith("owner-today-")
        )

    ai_audit_rows = [
        row
        for row in read_collection(database, "audit_log")
        if str(row.get("id") or "").startswith("audit-ai-")
        or bool(row.get("aiActionType"))
        or "ai" in str(row.get("action") or "").lower()
    ]
    totals = {
        "aiTasks": len(ai_tasks),
        "noResult": 0,
        "needsFollowUp": 0,
        "done": 0,
        "overdueNoResult": 0,
        "aiAuditEvents": len(ai_audit_rows),
        "sourceScreens": 0,
        "actionTypes": 0,
    }
    source_counts: dict[str, int] = {}
    action_counts: dict[str, int] = {}
    rows = []
    for task in ai_tasks:
        follow_up_status = ai_task_followup_status(task)
        source_screen = str(task.get("aiSourceScreen") or "owner").strip() or "owner"
        action_type = str(task.get("aiActionType") or "ai_action").strip() or "ai_action"
        source_counts[source_screen] = source_counts.get(source_screen, 0) + 1
        action_counts[action_type] = action_counts.get(action_type, 0) + 1
        overdue = str(task.get("status") or "") != "done" and due_date_is_overdue(task.get("dueAt"))
        if follow_up_status == "done":
            totals["done"] += 1
            risk = "done"
            owner_action = "Оставить как закрытый AI action с результатом"
            proof = "есть result/status в задаче"
        elif follow_up_status == "follow_up":
            totals["needsFollowUp"] += 1
            risk = "follow_up"
            owner_action = "Проверить следующий контакт и закрыть follow-up фактом"
            proof = "есть результат, но нужен следующий шаг"
        else:
            totals["noResult"] += 1
            if overdue:
                totals["overdueNoResult"] += 1
                risk = "overdue_no_result"
                owner_action = "Закрыть просроченное AI-действие или переназначить сегодня"
                proof = "нужен result/status для просроченной AI-задачи"
            else:
                risk = "no_result"
                owner_action = "Записать первый результат AI-действия"
                proof = "нужен result в AI-задаче"
        rows.append(
            {
                "taskId": str(task.get("id") or ""),
                "title": str(task.get("title") or "AI действие")[:120],
                "status": str(task.get("status") or "todo"),
                "assignee": str(task.get("assignee") or "не назначен"),
                "dueAt": task.get("dueAt") or "",
                "aiSourceScreen": source_screen,
                "aiActionType": action_type,
                "followUpStatus": follow_up_status,
                "overdue": overdue,
                "risk": risk,
                "ownerAction": owner_action,
                "proof": proof,
            }
        )

    owner_today_tasks = [task for task in ai_tasks if is_owner_today_task(task)]
    owner_today_rows = []
    for task in owner_today_tasks:
        follow_up_status = ai_task_followup_status(task)
        overdue = str(task.get("status") or "") != "done" and due_date_is_overdue(task.get("dueAt"))
        owner_today_rows.append(
            {
                "taskId": str(task.get("id") or ""),
                "title": str(task.get("title") or "Owner today action")[:120],
                "status": str(task.get("status") or "todo"),
                "assignee": str(task.get("assignee") or "Owner")[:80],
                "dueAt": task.get("dueAt") or "",
                "followUpStatus": follow_up_status,
                "overdue": overdue,
                "proofState": "closed" if follow_up_status == "done" else "needs_result",
                "ownerAction": (
                    "Оставить закрытым: result/status уже записаны."
                    if follow_up_status == "done"
                    else "Закрыть owner_today задачу через Proof закрытия owner."
                ),
                "proof": (
                    "Задача должна иметь безопасный result и status done; "
                    "контакты, ссылки доступа, provider payloads и credentials не возвращаются."
                ),
            }
        )
    owner_today_rows.sort(
        key=lambda row: (
            row["proofState"] == "closed",
            not row["overdue"],
            str(row["dueAt"] or "9999-12-31"),
            row["taskId"],
        )
    )
    owner_today = {
        "total": len(owner_today_tasks),
        "open": sum(1 for task in owner_today_tasks if str(task.get("status") or "") != "done"),
        "closed": sum(1 for task in owner_today_tasks if str(task.get("status") or "") == "done"),
        "noResult": sum(1 for task in owner_today_tasks if not str(task.get("result") or "").strip()),
        "overdueNoResult": sum(
            1
            for task in owner_today_tasks
            if str(task.get("status") or "") != "done"
            and not str(task.get("result") or "").strip()
            and due_date_is_overdue(task.get("dueAt"))
        ),
        "rows": owner_today_rows[:10],
    }

    totals["sourceScreens"] = len(source_counts)
    totals["actionTypes"] = len(action_counts)
    rank = {
        "overdue_no_result": 0,
        "no_result": 1,
        "follow_up": 2,
        "done": 3,
    }
    rows.sort(key=lambda row: (rank.get(row["risk"], 9), str(row["dueAt"] or "9999-12-31"), row["taskId"]))
    source_rows = [
        {"source": source, "tasks": count}
        for source, count in sorted(source_counts.items(), key=lambda item: (-item[1], item[0]))
    ]
    action_rows = [
        {"actionType": action, "tasks": count}
        for action, count in sorted(action_counts.items(), key=lambda item: (-item[1], item[0]))
    ]
    recent_audit = [
        {
            "id": str(row.get("id") or ""),
            "action": str(row.get("action") or "AI действие")[:120],
            "actor": str(row.get("actor") or "Джарвас")[:80],
            "aiSourceScreen": str(row.get("aiSourceScreen") or row.get("screen") or ""),
            "aiActionType": str(row.get("aiActionType") or ""),
            "createdAt": str(row.get("createdAt") or row.get("timestamp") or ""),
        }
        for row in reversed(ai_audit_rows)
    ][:10]
    next_checks = []
    if totals["overdueNoResult"]:
        next_checks.append(
            f"Закрыть просроченные AI-действия без результата: {totals['overdueNoResult']}."
        )
    if totals["noResult"]:
        next_checks.append(
            f"Записать результат по AI-задачам: {totals['noResult']} без первого факта."
        )
    if totals["needsFollowUp"]:
        next_checks.append(
            f"Дожать AI follow-up: {totals['needsFollowUp']} задач требуют следующего шага."
        )
    if totals["aiTasks"] and not totals["aiAuditEvents"]:
        next_checks.append("Проверить, почему AI-задачи есть, а AI audit events отсутствуют.")
    if owner_today["noResult"]:
        next_checks.append(
            f"Закрыть owner_today задачи proof/result: {owner_today['noResult']} без результата."
        )
    if not next_checks:
        next_checks.append("AI accountability стабилен; повторить контроль после новых действий Джарваса.")
    return {
        "generatedAt": utc_now(),
        "database": database_label(),
        "totals": totals,
        "rows": rows[:25],
        "sources": source_rows,
        "actions": action_rows,
        "ownerToday": owner_today,
        "recentAudit": recent_audit,
        "nextChecks": next_checks,
        "privacy": (
            "Only AI action accountability metadata is returned; prompts, contacts, "
            "payment links, provider payloads, access links, and credential "
            "material are omitted."
        ),
    }


def integration_admin_diagnostics(database: Database) -> dict:
    now_iso = datetime.now(timezone.utc).isoformat()
    owner_user = {"id": "owner", "name": "Owner", "role": "owner"}
    snapshot = integration_snapshot(database)
    state = scoped_state(database, owner_user)
    yandex = yandex_metrica_report(database, owner_user)
    payments = state["payments"]
    marketing_events = state["marketingEvents"]
    notification_statuses = snapshot["notifications"]["statuses"]
    audit_log = list(reversed(read_collection(database, "audit_log")))

    checkout_open = [
        payment
        for payment in payments
        if payment.get("providerMode") == "checkout" and payment_is_open(payment)
    ]
    checkout_paid = [
        payment
        for payment in payments
        if payment.get("providerMode") == "checkout" and payment_is_paid(payment)
    ]
    bot_payments = [
        payment for payment in payments if payment.get("providerMode") == "bot_payments"
    ]
    bot_paid = [payment for payment in bot_payments if payment_is_paid(payment)]
    bot_pending = [payment for payment in bot_payments if payment_is_open(payment)]
    telegram_clients = [
        client
        for client in state["clients"]
        if str(client.get("telegramId") or "").strip()
        or str(client.get("source") or "").strip().lower() == "telegram"
    ]
    site_touch_events = [
        event
        for event in marketing_events
        if str(event.get("source") or "").startswith("site")
        or str(event.get("type") or "").startswith("site.")
    ]
    site_leads = [
        event
        for event in marketing_events
        if marketing_event_type(event) in MARKETING_LEAD_EVENTS
        and (
            str(event.get("source") or "").startswith("site")
            or str(event.get("type") or "").startswith("site.")
        )
    ]

    last_bot_sync_at = ""
    last_yookassa_sync_at = ""
    for row in audit_log:
        action = str(row.get("action") or "")
        if not last_bot_sync_at and action == "Синхронизирован Telegram bot":
            last_bot_sync_at = str(row.get("createdAt") or "")
        if not last_yookassa_sync_at and action == "Сверка статусов ЮKassa":
            last_yookassa_sync_at = str(row.get("createdAt") or "")
        if last_bot_sync_at and last_yookassa_sync_at:
            break

    top_sources = sorted(
        (
            {"source": source, "events": total}
            for source, total in snapshot["sources"].items()
            if source
        ),
        key=lambda row: (row["events"], row["source"]),
        reverse=True,
    )[:5]

    next_checks = []
    if yandex["status"] != "configured":
        next_checks.append(
            "Проверить CRM_YANDEX_METRICA_COUNTER_ID и CRM_YANDEX_METRICA_TOKEN перед live Yandex smoke."
        )
    if checkout_open:
        next_checks.append(
            f"Запустить owner-only POST /api/payments/sync-yookassa: открытых checkout-счетов {len(checkout_open)}."
        )
    if bot_pending:
        next_checks.append(
            f"Повторить owner-only sync bot и сверить pending bot_payments: {len(bot_pending)}."
        )
    if notification_statuses.get("failed", 0):
        next_checks.append(
            f"Разобрать failed Telegram outbox: {notification_statuses.get('failed', 0)}."
        )
    if not site_leads:
        next_checks.append("Сделать live site lead smoke и сверить лид, задачу и attribution в CRM.")
    if not next_checks:
        next_checks.append("Интеграционные агрегаты стабильны; держать owner-only smoke и живую parity-проверку.")

    return {
        "generatedAt": now_iso,
        "database": database_label(),
        "yandex": {
            "status": yandex["status"],
            "tokenConfigured": bool(yandex.get("tokenConfigured")),
            "counterConfigured": bool(yandex.get("counterId")),
            "crmLinkage": yandex["crmLinkage"],
            "topCampaign": (yandex.get("campaigns") or [{}])[0] if yandex.get("campaigns") else None,
        },
        "yookassa": {
            "checkoutOpenPayments": len(checkout_open),
            "checkoutPaidPayments": len(checkout_paid),
            "botPendingPayments": len(bot_pending),
            "botPaidPayments": len(bot_paid),
            "lastStatusSyncAt": last_yookassa_sync_at,
        },
        "botSync": {
            "telegramClients": len(telegram_clients),
            "botPaymentRecords": len(bot_payments),
            "lastSyncAt": last_bot_sync_at,
        },
        "siteInbox": {
            "integrationEvents": snapshot["totals"]["integrationEvents"],
            "siteLeadEvents": len(site_leads),
            "siteTouchEvents": len(site_touch_events),
            "topSources": top_sources,
        },
        "telegramOutbox": {
            "pending": notification_statuses.get("pending", 0),
            "sent": notification_statuses.get("sent", 0),
            "failed": notification_statuses.get("failed", 0),
            "cancelled": notification_statuses.get("cancelled", 0),
        },
        "nextChecks": next_checks,
    }


def row_to_dict(row: Any) -> dict:
    return dict(row)


def backup_payload(database: Database) -> dict:
    collections = {
        frontend_key: read_collection(database, table)
        for frontend_key, table in COLLECTIONS.items()
    }
    event_rows = database.execute(
        """
        select event_type, payload, created_at
        from integration_events
        order by created_at, id
        """
    ).fetchall()
    users = database.execute(
        """
        select user_id, login, display_name, role, is_active, created_at
        from crm_users
        order by created_at, user_id
        """
    ).fetchall()
    return {
        "format": "iq-barakah-crm-backup",
        "version": 1,
        "createdAt": datetime.now(timezone.utc).isoformat(),
        "database": database_label(),
        "collections": collections,
        "integrationEvents": [row_to_dict(row) for row in event_rows],
        "userDirectory": [row_to_dict(row) for row in users],
        "security": {
            "passwordHashesIncluded": False,
            "sessionsIncluded": False,
        },
    }


def backup_summary(payload: dict) -> dict:
    collections = payload.get("collections") if isinstance(payload.get("collections"), dict) else {}
    return {
        "format": payload.get("format"),
        "createdAt": payload.get("createdAt"),
        "database": payload.get("database"),
        "collections": {
            key: len(value) for key, value in collections.items() if isinstance(value, list)
        },
        "integrationEvents": len(payload.get("integrationEvents") or []),
        "users": len(payload.get("userDirectory") or []),
        "security": payload.get("security") or {},
    }


def write_backup(database: Database) -> dict:
    payload = backup_payload(database)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    path = BACKUP_DIR / f"iqb-crm-{stamp}.json"
    path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2, default=str) + "\n",
        encoding="utf-8",
    )
    try:
        path.chmod(0o600)
    except OSError:
        pass
    summary = backup_summary(payload)
    summary.update({"file": path.name, "path": str(path), "bytes": path.stat().st_size})
    return summary


def table_schema(database: Database, table_names: list[str]) -> dict:
    if database.backend == "postgresql":
        rows = database.execute(
            """
            select table_name, column_name, data_type
            from information_schema.columns
            where table_schema = current_schema()
              and table_name in ({placeholders})
            order by table_name, ordinal_position
            """.replace("{placeholders}", ",".join("?" for _ in table_names)),
            tuple(table_names),
        ).fetchall()
        result: dict[str, list[dict]] = {table: [] for table in table_names}
        for row in rows:
            result[str(row["table_name"])].append(
                {"column": str(row["column_name"]), "type": str(row["data_type"])}
            )
        return result
    result = {}
    for table in table_names:
        rows = database.execute(f"pragma table_info({table})").fetchall()
        result[table] = [
            {"column": str(row["name"]), "type": str(row["type"])}
            for row in rows
        ]
    return result


def table_columns(database: Database, table: str) -> set[str]:
    if database.backend == "postgresql":
        rows = database.execute(
            """
            select column_name
            from information_schema.columns
            where table_schema = current_schema() and table_name = ?
            """,
            (table,),
        ).fetchall()
        return {str(row["column_name"]) for row in rows}
    rows = database.execute(f"pragma table_info({table})").fetchall()
    return {str(row["name"]) for row in rows}


def ensure_collection_table_compatible(database: Database, table: str) -> None:
    columns = table_columns(database, table)
    if not columns:
        return
    if {"record_id", "payload", "updated_at"}.issubset(columns):
        return
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d%H%M%S")
    database.execute(f"alter table {table} rename to {table}_legacy_{stamp}")


def production_issues() -> list[str]:
    if CRM_ENV != "production":
        return []
    issues = []
    if not DATABASE_URL:
        issues.append("DATABASE_URL is required in production")
    if not os.environ.get("CRM_OWNER_PASSWORD"):
        issues.append("CRM_OWNER_PASSWORD is required in production")
    public_url = os.environ.get("CRM_PUBLIC_URL", "")
    if not public_url.startswith("https://"):
        issues.append("CRM_PUBLIC_URL must use https:// in production")
    return issues


def production_warnings() -> list[str]:
    if CRM_ENV != "production":
        return []
    warnings = []
    shop_id, secret_key = yookassa_credentials()
    if not shop_id or not secret_key:
        warnings.append(
            "CRM_YOOKASSA_SHOP_ID and CRM_YOOKASSA_SECRET_KEY are required for YooKassa webhook verification"
        )
    if not BRIDGE_TOKEN:
        warnings.append(
            "CRM_BRIDGE_TOKEN is not configured; Telegram bridge automation is unavailable"
        )
    if YANDEX_METRICA_COUNTER_ID and not YANDEX_METRICA_TOKEN:
        warnings.append(
            "CRM_YANDEX_METRICA_TOKEN is missing for the configured Yandex.Metrica counter"
        )
    return warnings


def validate_production_config() -> None:
    issues = production_issues()
    if issues:
        raise RuntimeError("; ".join(issues))


def login_retry_after(client_key: str) -> int:
    now = time.monotonic()
    with LOGIN_ATTEMPTS_LOCK:
        recent = [
            attempted_at
            for attempted_at in LOGIN_ATTEMPTS.get(client_key, [])
            if now - attempted_at < LOGIN_WINDOW_SECONDS
        ]
        LOGIN_ATTEMPTS[client_key] = recent
        if len(recent) < LOGIN_ATTEMPT_LIMIT:
            return 0
        return max(1, int(LOGIN_WINDOW_SECONDS - (now - recent[0])))


def record_login_failure(client_key: str) -> None:
    now = time.monotonic()
    with LOGIN_ATTEMPTS_LOCK:
        recent = [
            attempted_at
            for attempted_at in LOGIN_ATTEMPTS.get(client_key, [])
            if now - attempted_at < LOGIN_WINDOW_SECONDS
        ]
        recent.append(now)
        LOGIN_ATTEMPTS[client_key] = recent


def clear_login_failures(client_key: str) -> None:
    with LOGIN_ATTEMPTS_LOCK:
        LOGIN_ATTEMPTS.pop(client_key, None)


def public_event_retry_after(client_key: str, path: str) -> int:
    if PUBLIC_EVENT_RATE_LIMIT <= 0:
        return 0
    now = time.monotonic()
    key = f"{path}:{client_key}"
    with PUBLIC_EVENT_ATTEMPTS_LOCK:
        recent = [
            attempted_at
            for attempted_at in PUBLIC_EVENT_ATTEMPTS.get(key, [])
            if now - attempted_at < PUBLIC_EVENT_RATE_WINDOW_SECONDS
        ]
        if len(recent) >= PUBLIC_EVENT_RATE_LIMIT:
            PUBLIC_EVENT_ATTEMPTS[key] = recent
            return max(1, int(PUBLIC_EVENT_RATE_WINDOW_SECONDS - (now - recent[0])))
        recent.append(now)
        PUBLIC_EVENT_ATTEMPTS[key] = recent
        return 0


def content_security_policy() -> str:
    return (
        "default-src 'self'; "
        "script-src 'self'; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "font-src 'self' https://fonts.gstatic.com; "
        "img-src 'self' data:; "
        "connect-src 'self'; "
        "base-uri 'self'; "
        "form-action 'self'; "
        "frame-ancestors 'self'"
    )


def initialize_database() -> None:
    with connect() as database:
        timestamp_type = "timestamptz" if database.backend == "postgresql" else "text"
        for table in COLLECTIONS.values():
            ensure_collection_table_compatible(database, table)
            database.execute(
                f"""
                create table if not exists {table} (
                    record_id text primary key,
                    payload text not null,
                    updated_at {timestamp_type} not null default current_timestamp
                )
                """
            )
        integration_id = (
            "bigserial primary key"
            if database.backend == "postgresql"
            else "integer primary key autoincrement"
        )
        database.execute(
            f"""
            create table if not exists integration_events (
                id {integration_id},
                event_type text not null,
                payload text not null,
                created_at {timestamp_type} not null default current_timestamp
            )
            """
        )
        database.execute(
            f"""
            create table if not exists crm_users (
                user_id text primary key,
                login text not null unique,
                display_name text not null,
                role text not null,
                password_hash text not null,
                is_active integer not null default 1,
                created_at {timestamp_type} not null default current_timestamp
            )
            """
        )
        database.execute(
            f"""
            create table if not exists crm_sessions (
                token_hash text primary key,
                user_id text not null references crm_users(user_id) on delete cascade,
                expires_at {timestamp_type} not null,
                created_at {timestamp_type} not null default current_timestamp
            )
            """
        )
        database.execute(
            f"""
            create table if not exists crm_access_tokens (
                token_hash text primary key,
                user_id text not null references crm_users(user_id) on delete cascade,
                purpose text not null,
                expires_at {timestamp_type} not null,
                created_at {timestamp_type} not null default current_timestamp
            )
            """
        )
        database.execute("delete from crm_sessions where expires_at <= ?", (utc_now(),))
        database.execute("delete from crm_access_tokens where expires_at <= ?", (utc_now(),))
        seed_users(database)


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def team_role_for_name(name: str, users: list[dict] | None = None) -> str:
    normalized = str(name or "").strip().lower()
    if not normalized:
        return "external_or_unmapped"
    for row in users or []:
        if normalized in {
            str(row.get("display_name") or "").strip().lower(),
            str(row.get("login") or "").strip().lower(),
        }:
            role = str(row.get("role") or "").strip()
            if role in TEAM_ROLE_META:
                return role
    for role, meta in TEAM_ROLE_META.items():
        if normalized in meta.get("aliases", set()):
            return role
    return "external_or_unmapped"


def parse_datetime(value: object) -> datetime | None:
    if not value:
        return None
    try:
        parsed = datetime.fromisoformat(str(value).replace("Z", "+00:00"))
    except ValueError:
        try:
            parsed = datetime.fromisoformat(f"{value}T00:00:00+00:00")
        except ValueError:
            return None
    if parsed.tzinfo is None:
        return parsed.replace(tzinfo=timezone.utc)
    return parsed


def password_hash(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, 240_000)
    return f"pbkdf2_sha256$240000${salt.hex()}${digest.hex()}"


def verify_password(password: str, encoded: str) -> bool:
    try:
        algorithm, iterations, salt_hex, digest_hex = encoded.split("$", 3)
        if algorithm != "pbkdf2_sha256":
            return False
        digest = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            bytes.fromhex(salt_hex),
            int(iterations),
        )
        return hmac.compare_digest(digest.hex(), digest_hex)
    except (ValueError, TypeError):
        return False


def configured_owner_login() -> str:
    return os.environ.get("CRM_OWNER_LOGIN", "owner").strip()


def configured_owner_password() -> str:
    return os.environ.get("CRM_OWNER_PASSWORD", "").strip()


def owner_env_password_matches(login: str, password: str) -> bool:
    owner_password = configured_owner_password()
    if not owner_password:
        return False
    return (
        login.strip().lower() in {configured_owner_login().lower(), "owner"}
        and hmac.compare_digest(password, owner_password)
    )


def sync_owner_from_env(database: Database) -> sqlite3.Row | None:
    owner_password = configured_owner_password()
    if not owner_password:
        return None
    owner_login = configured_owner_login()
    owner_name = os.environ.get("CRM_OWNER_NAME", "Рашид")
    owner_row = database.execute(
        "select * from crm_users where user_id = ? or lower(login) = ?",
        ("owner", owner_login.lower()),
    ).fetchone()
    if not owner_row:
        return None
    password_changed = not verify_password(owner_password, owner_row["password_hash"])
    database.execute(
        """
        update crm_users
        set login = ?, display_name = ?, role = 'owner', is_active = 1,
            password_hash = ?
        where user_id = ?
        """,
        (
            owner_login,
            owner_name,
            password_hash(owner_password) if password_changed else owner_row["password_hash"],
            owner_row["user_id"],
        ),
    )
    if password_changed:
        database.execute(
            "delete from crm_sessions where user_id = ?",
            (owner_row["user_id"],),
        )
    return database.execute(
        "select * from crm_users where user_id = ?",
        (owner_row["user_id"],),
    ).fetchone()


def owner_login_diagnostics(database: Database, login: str, password: str) -> dict:
    normalized_login = login.strip().lower()
    owner_login = configured_owner_login()
    owner_password = configured_owner_password()
    typed_password_present = bool(password)
    owner_row = database.execute(
        """
        select * from crm_users
        where user_id = ? or lower(login) = ? or role = 'owner'
        order by case when user_id = 'owner' then 0 else 1 end
        limit 1
        """,
        ("owner", owner_login.lower()),
    ).fetchone()
    submitted_row = database.execute(
        "select * from crm_users where lower(login) = ?",
        (normalized_login,),
    ).fetchone()
    return {
        "envPasswordConfigured": bool(owner_password),
        "configuredOwnerLogin": owner_login,
        "submittedLogin": normalized_login,
        "loginMatchesConfiguredOwner": normalized_login == owner_login.lower(),
        "loginIsOwnerAlias": normalized_login == "owner",
        "typedPasswordPresent": typed_password_present,
        "typedPasswordLength": len(password),
        "typedPasswordMatchesOwnerEnv": owner_env_password_matches(
            normalized_login,
            password,
        ) if typed_password_present else False,
        "ownerRowExists": bool(owner_row),
        "ownerRowActive": bool(owner_row and owner_row["is_active"]),
        "submittedLoginExists": bool(submitted_row),
        "submittedLoginActive": bool(submitted_row and submitted_row["is_active"]),
        "storedPasswordMatchesTyped": bool(
            submitted_row
            and typed_password_present
            and verify_password(password, submitted_row["password_hash"])
        ),
    }


def login_diagnostics_enabled() -> bool:
    return CRM_ENV != "production"


def seed_users(database: Database) -> None:
    existing = database.execute(
        "select count(*) as user_count from crm_users"
    ).fetchone()["user_count"]
    owner_password_from_env = configured_owner_password()
    if CRM_ENV == "production" and not owner_password_from_env:
        raise RuntimeError(
            "CRM_OWNER_PASSWORD is required when CRM_ENV=production"
        )
    generated_owner_password = not owner_password_from_env
    owner_login = configured_owner_login()
    owner_name = os.environ.get("CRM_OWNER_NAME", "Рашид")
    owner_password = owner_password_from_env or secrets.token_urlsafe(12)
    if sync_owner_from_env(database):
        return
    users = [
        (
            "owner",
            owner_login,
            owner_name,
            "owner",
            owner_password,
        )
    ]
    optional_users = [
        (
            "curator-amina",
            os.environ.get("CRM_CURATOR_LOGIN", "amina"),
            os.environ.get("CRM_CURATOR_NAME", "Куратор Амина"),
            "curator",
            os.environ.get(
                "CRM_CURATOR_PASSWORD",
                "" if CRM_ENV == "production" else "iqb-curator-demo",
            ),
        ),
        (
            "sales",
            os.environ.get("CRM_SALES_LOGIN", "sales"),
            os.environ.get("CRM_SALES_NAME", "Продажи"),
            "sales",
            os.environ.get(
                "CRM_SALES_PASSWORD",
                "" if CRM_ENV == "production" else "iqb-sales-demo",
            ),
        ),
        (
            "methodologist",
            os.environ.get("CRM_METHOD_LOGIN", "methodologist"),
            os.environ.get("CRM_METHOD_NAME", "Методолог"),
            "methodologist",
            os.environ.get(
                "CRM_METHOD_PASSWORD",
                "" if CRM_ENV == "production" else "iqb-method-demo",
            ),
        ),
    ]
    if not existing:
        users.extend(user for user in optional_users if user[4])
    existing_rows = database.execute(
        "select user_id, lower(login) as login from crm_users"
    ).fetchall()
    existing_user_ids = {row["user_id"] for row in existing_rows}
    existing_logins = {row["login"] for row in existing_rows}
    users_to_insert = [
        user for user in users
        if user[0] not in existing_user_ids and user[1].lower() not in existing_logins
    ]
    if users_to_insert:
        database.executemany(
            """
            insert into crm_users (user_id, login, display_name, role, password_hash)
            values (?, ?, ?, ?, ?)
            """,
            [
                (user_id, login, display_name, role, password_hash(password))
                for user_id, login, display_name, role, password in users_to_insert
            ],
        )
    if generated_owner_password and not existing and users_to_insert:
        BOOTSTRAP_CREDENTIALS_PATH.write_text(
            "\n".join(
                [
                    "IQ Barakah CRM initial owner access",
                    f"login={users_to_insert[0][1]}",
                    f"password={owner_password}",
                    "Change CRM_OWNER_PASSWORD before creating a production database.",
                ]
            )
            + "\n",
            encoding="utf-8",
        )
        try:
            BOOTSTRAP_CREDENTIALS_PATH.chmod(0o600)
        except OSError:
            pass


def public_user(row: Any) -> dict:
    return {
        "id": row["user_id"],
        "login": row["login"],
        "name": row["display_name"],
        "role": row["role"],
        "permissions": sorted(ROLE_PERMISSIONS.get(row["role"], set())),
    }


def cookie_value(cookie_header: str, name: str) -> str:
    for pair in cookie_header.split(";"):
        key, separator, value = pair.strip().partition("=")
        if separator and key == name:
            return value
    return ""


def session_user(database: Database, token: str) -> Any | None:
    if not token:
        return None
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    return database.execute(
        """
        select u.* from crm_sessions s
        join crm_users u on u.user_id = s.user_id
        where s.token_hash = ? and s.expires_at > ? and u.is_active = 1
        """,
        (token_hash, utc_now()),
    ).fetchone()


def create_access_token(
    database: Database,
    user_id: str,
    purpose: str,
    ttl_hours: int = 72,
) -> tuple[str, str]:
    token = secrets.token_urlsafe(32)
    expires = datetime.now(timezone.utc) + timedelta(hours=ttl_hours)
    database.execute(
        "delete from crm_access_tokens where user_id = ? and purpose = ?",
        (user_id, purpose),
    )
    database.execute(
        """
        insert into crm_access_tokens (token_hash, user_id, purpose, expires_at)
        values (?, ?, ?, ?)
        """,
        (
            hashlib.sha256(token.encode("utf-8")).hexdigest(),
            user_id,
            purpose,
            expires.isoformat(),
        ),
    )
    return token, expires.isoformat()


def consume_access_token(database: Database, token: str, purpose: str) -> Any | None:
    if not token:
        return None
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    row = database.execute(
        """
        select u.*, t.token_hash
        from crm_access_tokens t
        join crm_users u on u.user_id = t.user_id
        where t.token_hash = ? and t.purpose = ? and t.expires_at > ?
        """,
        (token_hash, purpose, utc_now()),
    ).fetchone()
    if row:
        database.execute("delete from crm_access_tokens where token_hash = ?", (token_hash,))
    return row


def client_has_direct_contact(client: dict) -> bool:
    return any(
        str(client.get(field) or "").strip()
        for field in ("phone", "username", "telegramId")
    )


def client_has_positive_value(client: dict, field: str) -> bool:
    try:
        return float(client.get(field) or 0) > 0
    except (TypeError, ValueError):
        return False


def is_anonymous_site_client(client: dict) -> bool:
    source = str(client.get("source") or "").strip().lower()
    if source not in {"site", "сайт"} or client_has_direct_contact(client):
        return False
    has_activity = any(
        (
            client_has_positive_value(client, "paid"),
            client_has_positive_value(client, "progress"),
            client_has_positive_value(client, "tasksDone"),
            bool(str(client.get("botUtmSource") or "").strip()),
            bool(str(client.get("botLastUtmSource") or "").strip()),
        )
    )
    return not has_activity


def visible_clients(clients: list[dict], user: dict) -> list[dict]:
    clients = [client for client in clients if not is_anonymous_site_client(client)]
    role = user["role"]
    if role == "curator":
        clients = [client for client in clients if client.get("curator") == user["name"]]
    elif role == "methodologist":
        clients = [
            client
            for client in clients
            if client.get("stage") == "Оплачен" or client.get("status") != "Ожидает"
        ]
    if role in ("curator", "methodologist"):
        redacted = []
        for client in clients:
            safe_client = dict(client)
            safe_client.pop("paid", None)
            safe_client.pop("lifetimeValue", None)
            safe_client.pop("paymentDue", None)
            redacted.append(safe_client)
        return redacted
    return clients


def bot_table_ready(database: Database, table: str, required_columns: set[str]) -> bool:
    return required_columns.issubset(table_columns(database, table))


BOT_LEVEL_WEEKS = {
    "А": 6,
    "A": 6,
    "Б": 8,
    "B": 8,
    "В": 8,
    "V": 8,
    "Г": 8,
    "G": 8,
    "I": 8,
    "II": 8,
    "III": 8,
}


def nonnegative_int(value: object) -> int:
    try:
        return max(0, int(value or 0))
    except (TypeError, ValueError):
        return 0


def bot_level_total_weeks(level: object) -> int:
    return BOT_LEVEL_WEEKS.get(str(level or "").strip().upper(), 8)


def latest_activity(*values: object) -> str:
    candidates = [str(value).strip() for value in values if str(value or "").strip()]
    return max(candidates) if candidates else ""


def bot_learning_rows(database: Database, table: str, date_column: str) -> dict[tuple[str, str], dict]:
    rows = database.execute(
        f"""
        select user_id, level, count(*) as total, max({date_column}) as last_activity
        from {table}
        group by user_id, level
        """
    ).fetchall()
    return {
        (str(row["user_id"]), str(row["level"])): {
            "total": nonnegative_int(row["total"]),
            "lastActivity": str(row["last_activity"] or ""),
        }
        for row in rows
    }


def bot_learning_history(database: Database) -> dict[str, dict]:
    """Read evidence only; never infer a historical skill from today's enrollment."""
    result: dict[str, dict] = {}
    for table, stamp, kind in (("week_acks", "acked_at", "lesson"),
                               ("task_completions", "completed_at", "task")):
        required = {"user_id", "level", "week", stamp}
        if kind == "task":
            required.add("task_index")
        if not bot_table_ready(database, table, required):
            continue
        columns = table_columns(database, table)
        skill_column = "skill" if "skill" in columns else None
        select = "user_id, level, week, " + stamp
        if kind == "task":
            select += ", task_index"
        if skill_column:
            select += ", skill"
        for row in database.execute(f"SELECT {select} FROM {table} ORDER BY {stamp}, level, week").fetchall():
            evidence = {"kind": kind, "level": str(row["level"]),
                        "week": nonnegative_int(row["week"]), "at": str(row[stamp] or ""),
                        "source": table}
            if kind == "task":
                evidence["taskIndex"] = nonnegative_int(row["task_index"])
                evidence["skill"] = str(row["skill"] or "") if skill_column else ""
            result.setdefault(str(row["user_id"]), {"learningHistory": []})["learningHistory"].append(evidence)
    return result


def stored_progress_by_client(database: Database) -> dict[str, dict]:
    result: dict[str, dict] = {}
    for row in read_collection(database, "learning_progress"):
        client_id = str(row.get("clientId") or "").strip()
        if not client_id:
            continue
        current = result.setdefault(client_id, {})
        for key in ("progress", "lessonsDone", "tasksDone", "quranPages", "deeds", "goodDeeds"):
            current[key] = max(nonnegative_int(current.get(key)), nonnegative_int(row.get(key)))
        for key in ("level", "program", "lastActivity", "retentionRisk"):
            if row.get(key):
                current[key] = row[key]
    return result


# server.py also runs from ACTIVE/crm under the deployment command.
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from iqb_shared.tracker import project_tracker, count_task_marks


def bot_tracker_rows(database: Database) -> dict[str, dict]:
    """Current snapshots, not cumulative maxima: an unchecked mark must disappear."""
    if not bot_table_ready(database, "tracker_records", {"user_id", "date", "habits"}):
        return {}
    grouped: dict[str, list] = {}
    for row in database.execute("select user_id, date, habits from tracker_records order by date asc").fetchall():
        try:
            raw = row['habits']
            habits = json.loads(raw) if isinstance(raw, str) else raw
            if not isinstance(habits, dict):
                continue
            grouped.setdefault(str(row['user_id']), []).append({'date': str(row['date']), 'habits': habits})
        except (ValueError, TypeError):
            continue
    result = {}
    for user_id, records in grouped.items():
        snapshots = list(reversed(project_tracker(records)))
        result[user_id] = {
            'trackerRecords': snapshots,
            'trackerMarks': sum(v is True for r in snapshots for items in r['habits'].values() for v in items.values()),
            'trackerLastDate': snapshots[0]['date'] if snapshots else '',
            'trackerDays': len(records),
            'trackerTasksDone': count_task_marks(records),
            'trackerDeeds': sum(isinstance(r['habits'].get('daily'), dict) and r['habits']['daily'].get('deed') is True for r in records),
        }
    return result



def bot_account_activity(database: Database) -> dict[str, dict]:
    """Read shared activity summaries only; never load private reflection answers."""
    result: dict[str, dict] = {}
    if bot_table_ready(database, "muhasaba_logs", {"user_id", "created_at"}):
        for row in database.execute(
            "select user_id, count(*) as total, max(created_at) as latest from muhasaba_logs group by user_id"
        ).fetchall():
            result.setdefault(str(row["user_id"]), {}).update({
                "muhasabaCount": int(row["total"]), "muhasabaLastAt": str(row["latest"] or ""),
            })
    if bot_table_ready(database, "wheel_records", {"user_id", "scores", "created_at"}):
        tie_breaker = ", id desc" if "id" in table_columns(database, "wheel_records") else ""
        rows = database.execute(
            "select user_id, scores, created_at from (select user_id, scores, created_at, "
            "row_number() over (partition by user_id order by created_at desc" + tie_breaker +
            ") as position from wheel_records) ranked where position=1"
        ).fetchall()
        for row in rows:
            try:
                raw = json.loads(row["scores"]) if isinstance(row["scores"], str) else row["scores"]
                scores = {str(k): v for k, v in raw.items()
                          if type(v) in (int, float) and 1 <= v <= 10} if isinstance(raw, dict) else {}
            except (ValueError, TypeError):
                scores = {}
            result.setdefault(str(row["user_id"]), {}).update({
                "wheelScores": scores or None, "wheelUpdatedAt": str(row["created_at"] or ""),
            })
    return result


def referral_codes(client: dict) -> set[str]:
    aliases = client.get("referralAliases")
    return {str(code) for code in [client.get("referralCode"), *(aliases if isinstance(aliases, list) else [])] if code}


def sync_bot_records(database: Database) -> dict:
    if not bot_table_ready(database, "users", {"id", "name"}):
        return {"status": "skipped", "reason": "bot_users_table_missing", "clients": 0, "payments": 0}

    has_participants = bot_table_ready(database, "participants", {"user_id", "level", "week"})
    has_payments = bot_table_ready(database, "bot_payments", {"id", "user_id", "amount", "status"})
    has_week_acks = bot_table_ready(
        database,
        "week_acks",
        {"user_id", "level", "week", "acked_at"},
    )
    has_task_completions = bot_table_ready(
        database,
        "task_completions",
        {"user_id", "level", "week", "task_index", "completed_at"},
    )
    user_columns = table_columns(database, "users")
    participant_columns = table_columns(database, "participants") if has_participants else set()
    referral_select = ", ".join(
        f"u.{column} as bot_{column}" if column in user_columns else f"NULL as bot_{column}"
        for column in ("referral_code", "referred_by")
    )
    utm_select = []
    if "utm_source" in user_columns:
        utm_select.append("u.utm_source as bot_utm_source")
    else:
        utm_select.append("'' as bot_utm_source")
    if "last_utm_source" in user_columns:
        utm_select.append("u.last_utm_source as bot_last_utm_source")
    else:
        utm_select.append("'' as bot_last_utm_source")
    participant_join = (
        "left join participants p on p.id = (select cp.id from participants cp where cp.user_id=u.id order by "
        + ("cp.is_active desc, " if "is_active" in participant_columns else "")
        + "cp.id desc limit 1)"
        if has_participants
        else ""
    )
    participant_select = ""
    if has_participants:
        participant_select = ", p.level as level, p.week as week"
        participant_select += (
            ", p.is_active as is_active"
            if "is_active" in participant_columns
            else ", 0 as is_active"
        )
        participant_select += (
            ", p.last_active as last_active"
            if "last_active" in participant_columns
            else ", '' as last_active"
        )
        participant_select += (
            ", p.graduated_at as graduated_at"
            if "graduated_at" in participant_columns
            else ", '' as graduated_at"
        )
    user_rows = database.execute(
        f"""
        select
          u.id as telegram_id,
          u.name as name,
          u.username as username,
          u.language_code as language_code,
          u.created_at as created_at,
          {', '.join(utm_select)}, {referral_select}
          {participant_select}
        from users u
        {participant_join}
        order by u.created_at, u.id
        """
    ).fetchall()
    week_acks = bot_learning_rows(database, "week_acks", "acked_at") if has_week_acks else {}
    task_completions = (
        bot_learning_rows(database, "task_completions", "completed_at")
        if has_task_completions
        else {}
    )
    tracker_by_user = bot_tracker_rows(database)
    history_by_user = bot_learning_history(database)
    tracker_available = bot_table_ready(database, "tracker_records", {"user_id", "date", "habits"})
    activity_by_user = bot_account_activity(database)
    wheel_available = bot_table_ready(database, "wheel_records", {"user_id", "scores", "created_at"})
    muhasaba_available = bot_table_ready(database, "muhasaba_logs", {"user_id", "created_at"})
    all_acks: dict[str, int] = {}
    all_tasks: dict[str, int] = {}
    for (uid, _), item in week_acks.items():
        all_acks[uid] = all_acks.get(uid, 0) + item["total"]
    for (uid, _), item in task_completions.items():
        all_tasks[uid] = all_tasks.get(uid, 0) + item["total"]
    stored_clients = {
        str(client.get("id")): client
        for client in read_collection(database, "clients")
        if client.get("id") is not None
    }
    stored_progress = stored_progress_by_client(database)
    referral_by_user = {
        str(row["telegram_id"]): str(row["bot_referral_code"] or stored_clients.get(str(row["telegram_id"]), {}).get("referralCode") or f"IQB-{row['telegram_id']}")
        for row in user_rows
    }
    payment_rows = []
    if has_payments:
        payment_rows = database.execute(
            """
            select id, user_id, tariff_id, amount, yoo_payment_id, tg_charge_id,
                   email_used, status, created_at, paid_at
            from bot_payments
            order by created_at, id
            """
        ).fetchall()

    paid_by_user: dict[str, float] = {}
    payments_by_user: dict[str, list[Any]] = {}
    for payment in payment_rows:
        user_id = str(payment["user_id"])
        payments_by_user.setdefault(user_id, []).append(payment)
        if str(payment["status"] or "").lower() == "paid":
            paid_by_user[user_id] = paid_by_user.get(user_id, 0) + float(payment["amount"] or 0)

    synced_clients = 0
    synced_payment_records = 0
    synced_paid_payments = 0
    synced_pending_payments = 0
    for row in user_rows:
        telegram_id = str(row["telegram_id"])
        history = history_by_user.get(telegram_id, {"learningHistory": []})
        history = {**history, "learningHistoryAvailable": has_week_acks and has_task_completions}
        tracker = tracker_by_user.get(telegram_id, {"trackerRecords": [], "trackerMarks": 0, "trackerLastDate": ""})
        level_value = row["level"] if has_participants and "level" in row.keys() else ""
        level = str(level_value or "I")
        week = int(row["week"] if has_participants and "week" in row.keys() and row["week"] else 1)
        is_active = bool(row["is_active"]) if has_participants and "is_active" in row.keys() else False
        is_graduated = bool(row["graduated_at"]) if has_participants and "graduated_at" in row.keys() else False
        total_weeks = bot_level_total_weeks(level)
        learning_key = (telegram_id, level)
        week_ack = week_acks.get(learning_key, {})
        task_completion = task_completions.get(learning_key, {})
        previous_client = stored_clients.get(telegram_id, {})
        previous_progress = stored_progress.get(telegram_id, {})
        previous_level = str(previous_progress.get("level") or previous_client.get("level") or "")
        same_level = not previous_level or previous_level == level
        # Confirmed acknowledgements only, over the same 30-step path as PWA.
        completed_weeks = min(30, all_acks.get(telegram_id, 0))
        progress_score = round(completed_weeks / 30 * 100)
        tasks_done = tracker_by_user.get(telegram_id, {}).get('trackerTasksDone', 0)
        season_lessons = min(total_weeks, nonnegative_int(week_ack.get("total")))
        quran_pages = max(
            nonnegative_int(previous_client.get("quranPages")),
            nonnegative_int(previous_progress.get("quranPages")),
        )
        deeds = max(
            nonnegative_int(previous_client.get("deeds")),
            nonnegative_int(previous_progress.get("deeds")),
            nonnegative_int(previous_progress.get("goodDeeds")),
        )
        last_activity = latest_activity(
            row["last_active"] if has_participants and "last_active" in row.keys() else "",
            week_ack.get("lastActivity"),
            task_completion.get("lastActivity"),
            tracker["trackerLastDate"],
            previous_client.get("lastActivity"),
            previous_progress.get("lastActivity"),
        )
        if tracker_available:
            deeds = tracker.get("trackerDeeds", 0)
        activity = {
            "wheelAvailable": wheel_available, "wheelScores": None, "wheelUpdatedAt": "",
            "muhasabaAvailable": muhasaba_available, "muhasabaCount": 0 if muhasaba_available else None,
            "muhasabaLastAt": "", **activity_by_user.get(telegram_id, {}),
        }
        referral_code = referral_by_user[telegram_id]
        aliases = sorted(referral_codes(previous_client) | {f"IQB-{telegram_id}", referral_code})
        parent_id = str(row["bot_referred_by"] or "")
        referred_by = referral_by_user.get(parent_id, "") if parent_id != telegram_id else ""
        if not referred_by and not previous_client.get("botReferredBy"):
            referred_by = str(previous_client.get("referredBy") or "")
        paid = paid_by_user.get(telegram_id, 0)
        bot_utm_source = str(row["bot_utm_source"] or "").strip()
        bot_last_utm_source = str(row["bot_last_utm_source"] or "").strip()
        bot_campaign = bot_utm_source or bot_last_utm_source or "telegram_bot"
        client = {
            "id": int(row["telegram_id"]),
            "telegramId": telegram_id,
            "name": row["name"] or f"Telegram {telegram_id}",
            "username": f"@{row['username']}" if row["username"] else "",
            "phone": "",
            "gender": "",
            "source": "Telegram",
            "utmCampaign": bot_campaign,
            "utmMedium": "bot",
            "botUtmSource": bot_utm_source,
            "botLastUtmSource": bot_last_utm_source,
            "referredBy": referred_by,
            "botReferredBy": parent_id if parent_id != telegram_id else "",
            "referralCode": referral_code,
            "referralAliases": aliases,
            "program": {"А": "IQ Barakah Старт", "Б": "IQ Barakah Сезон 1", "В": "IQ Barakah Сезон 2", "Г": "IQ Barakah Сезон 3"}.get(level, "IQ Barakah"),
            "level": level,
            "step": week,
            "week": week,
            "stage": "Оплачен" if paid else ("В обучении" if is_active else "Новый лид"),
            "status": "Активен" if is_active or paid else "Ожидает",
            "curator": "Куратор",
            "paid": paid,
            "progress": progress_score,
            "tasksDone": tasks_done,
            "legacyTasksDone": all_tasks.get(telegram_id, 0),
            **tracker,
            **history,
            **activity,
            "quranPages": quran_pages,
            "deeds": deeds,
            "createdAt": str(row["created_at"] or utc_now()),
            "lastActivity": last_activity,
            "nextAction": "Синхронизировано из Telegram-бота",
        }
        upsert_record(database, "clients", client)
        upsert_record(
            database,
            "leads",
            {
                "id": f"bot-lead-{telegram_id}",
                "clientId": client["id"],
                "name": client["name"],
                "source": "Telegram",
                "utmCampaign": bot_campaign,
                "utmMedium": "bot",
                "botUtmSource": bot_utm_source,
                "botLastUtmSource": bot_last_utm_source,
                "stage": client["stage"],
                "createdAt": client["createdAt"],
            },
        )
        upsert_record(
            database,
            "learning_progress",
            {
                "id": f"progress-{telegram_id}",
                "clientId": client["id"],
                "program": client["program"],
                "level": level,
                "step": week,
                "week": week,
                "progress": progress_score,
                "lessonsDone": completed_weeks,
                "seasonLessonsDone": season_lessons,
                "seasonProgress": round(season_lessons / total_weeks * 100),
                "tasksDone": tasks_done,
            "legacyTasksDone": all_tasks.get(telegram_id, 0),
                **tracker,
                **history,
                **activity,
                "quranPages": quran_pages,
                "deeds": deeds,
                "goodDeeds": deeds,
                "lastActivity": last_activity,
                "retentionRisk": "low" if is_active else "medium",
                "updatedAt": utc_now(),
            },
        )
        upsert_record(
            database,
            "marketing_events",
            {
                "id": f"ev-bot-start-{telegram_id}",
                "clientId": client["id"],
                "type": "bot.start",
                "source": "telegram",
                "utmCampaign": bot_campaign,
                "utmMedium": "bot",
                "botUtmSource": bot_utm_source,
                "botLastUtmSource": bot_last_utm_source,
                "ref": "",
                "page": "telegram",
                "value": 0,
                "createdAt": client["createdAt"],
            },
        )
        synced_clients += 1

    for payment in payment_rows:
        status = str(payment["status"] or "pending").lower()
        client_id = int(payment["user_id"])
        payment_record = {
            "id": f"bot-payment-{payment['id']}",
            "clientId": client_id,
            "amount": float(payment["amount"] or 0),
            "currency": "RUB",
            "purpose": payment["tariff_id"] or "Telegram bot",
            "status": "paid" if status == "paid" else status,
            "provider": "Telegram bot",
            "providerMode": "bot_payments",
            "providerPaymentId": payment["yoo_payment_id"] or payment["tg_charge_id"] or "",
            "invoiceId": f"bot-{payment['id']}",
            "paymentUrl": "",
            "dueAt": "",
            "createdAt": str(payment["created_at"] or utc_now()),
            "paidAt": str(payment["paid_at"] or "") if status == "paid" else "",
        }
        upsert_record(database, "payments", payment_record)
        if status == "paid":
            synced_paid_payments += 1
            client_row = database.execute(
                "select payload from clients where record_id = ?",
                (str(client_id),),
            ).fetchone()
            payment_campaign = "telegram_bot"
            payment_bot_utm_source = ""
            payment_bot_last_utm_source = ""
            if client_row:
                client_payload = json.loads(client_row["payload"])
                payment_campaign = client_payload.get("utmCampaign") or payment_campaign
                payment_bot_utm_source = client_payload.get("botUtmSource") or ""
                payment_bot_last_utm_source = client_payload.get("botLastUtmSource") or ""
            upsert_record(
                database,
                "marketing_events",
                {
                    "id": f"ev-bot-paid-{payment['id']}",
                    "clientId": client_id,
                    "type": "paid",
                    "source": "telegram",
                    "utmCampaign": payment_campaign,
                    "utmMedium": "bot",
                    "botUtmSource": payment_bot_utm_source,
                    "botLastUtmSource": payment_bot_last_utm_source,
                    "ref": "",
                    "page": "telegram",
                    "value": float(payment["amount"] or 0),
                    "createdAt": payment_record["paidAt"] or payment_record["createdAt"],
                },
            )
        else:
            synced_pending_payments += 1
        synced_payment_records += 1

    return {
        "status": "synced",
        "clients": synced_clients,
        "payments": synced_paid_payments,
        "paidPayments": synced_paid_payments,
        "pendingPayments": synced_pending_payments,
        "paymentRecords": synced_payment_records,
        "tables": {
            "users": True,
            "participants": has_participants,
            "bot_payments": has_payments,
            "week_acks": has_week_acks,
            "task_completions": has_task_completions,
        },
    }


def scoped_state(database: Database, user: dict) -> dict:
    sync_bot_records(database)
    state = {
        frontend_key: read_collection(database, table)
        for frontend_key, table in COLLECTIONS.items()
    }
    anonymous_site_client_ids = {
        str(client.get("id"))
        for client in state["clients"]
        if is_anonymous_site_client(client)
    }
    clients = visible_clients(state["clients"], user)
    client_ids = {str(client.get("id")) for client in clients}
    state["clients"] = clients
    state["leads"] = [
        row for row in state["leads"] if str(row.get("clientId")) in client_ids
    ]
    state["progress"] = [
        row for row in state["progress"] if str(row.get("clientId")) in client_ids
    ]
    state["tasks"] = [
        row
        for row in state["tasks"]
        if str(row.get("clientId") or "") not in anonymous_site_client_ids
        and (
            str(row.get("clientId")) in client_ids
            or row.get("assignee") == user["name"]
            or user["role"] == "owner"
        )
    ]
    state["alerts"] = [
        row
        for row in state["alerts"]
        if str(row.get("clientId") or "") not in anonymous_site_client_ids
        and (
            not row.get("clientId")
            or str(row.get("clientId")) in client_ids
            or row.get("owner") == user["name"]
            or user["role"] == "owner"
        )
    ]
    if user["role"] not in ("owner", "sales"):
        state["payments"] = []
    else:
        state["payments"] = [
            row for row in state["payments"] if str(row.get("clientId")) in client_ids
        ]
    if user["role"] != "owner":
        state["budgets"] = []
        state["audit"] = []
    if user["role"] not in ("owner", "sales"):
        state["notifications"] = []
    return state


def normalize_integration_event(raw_payload: dict, event_type: str) -> dict:
    context = raw_payload.get("context") if isinstance(raw_payload.get("context"), dict) else {}
    payload = raw_payload.get("payload") if isinstance(raw_payload.get("payload"), dict) else {}
    ym_client_id = (
        raw_payload.get("ymClientId")
        or raw_payload.get("ym_client_id")
        or context.get("ym_client_id")
        or context.get("ymClientId")
        or payload.get("ymClientId")
        or payload.get("ym_client_id")
        or ""
    )
    return {
        "id": raw_payload.get("id") or f"event-{secrets.token_hex(8)}",
        "clientId": raw_payload.get("clientId") or payload.get("clientId") or "",
        "websiteClientId": (
            raw_payload.get("websiteClientId")
            or raw_payload.get("website_client_id")
            or context.get("client_id")
            or payload.get("websiteClientId")
            or payload.get("website_client_id")
            or ""
        ),
        "type": event_type,
        "source": raw_payload.get("source") or context.get("utm_source") or payload.get("source") or "api",
        "utmCampaign": raw_payload.get("utmCampaign") or context.get("utm_campaign") or "",
        "ref": raw_payload.get("ref") or context.get("ref") or "",
        "page": raw_payload.get("page") or context.get("landing_page") or "",
        "value": raw_payload.get("value") or payload.get("value") or 0,
        "ymClientId": str(ym_client_id),
        "createdAt": raw_payload.get("created_at") or raw_payload.get("createdAt") or utc_now(),
    }


def is_test_attribution(value: object) -> bool:
    text = str(value or "").lower()
    return "codex" in text or "smoke" in text or "iqb-live-bridge" in text


def clean_attribution(value: object, fallback: str = "") -> str:
    text = str(value or "").strip()
    if not text or is_test_attribution(text):
        return fallback
    return text


def integration_snapshot(database: Database) -> dict:
    rows = database.execute(
        """
        select id, event_type, payload, created_at
        from integration_events
        order by id desc
        limit 80
        """
    ).fetchall()
    events = []
    for row in rows:
        try:
            payload = json.loads(row["payload"])
        except (TypeError, json.JSONDecodeError):
            payload = {}
        context = payload.get("context") if isinstance(payload.get("context"), dict) else {}
        event_payload = payload.get("payload") if isinstance(payload.get("payload"), dict) else {}
        events.append(
            {
                "id": row["id"],
                "type": row["event_type"],
                "source": payload.get("source") or context.get("utm_source") or event_payload.get("source") or "api",
                "campaign": context.get("utm_campaign") or payload.get("utmCampaign") or "",
                "ref": context.get("ref") or payload.get("ref") or "",
                "page": payload.get("page") or context.get("landing_page") or "",
                "createdAt": str(row["created_at"]),
            }
        )
    counts: dict[str, int] = {}
    sources: dict[str, int] = {}
    for event in events:
        counts[event["type"]] = counts.get(event["type"], 0) + 1
        sources[event["source"]] = sources.get(event["source"], 0) + 1
    marketing_count = database.execute(
        "select count(*) as event_count from marketing_events"
    ).fetchone()["event_count"]
    lead_count = database.execute(
        "select count(*) as lead_count from leads"
    ).fetchone()["lead_count"]
    payment_count = database.execute(
        "select count(*) as payment_count from payments"
    ).fetchone()["payment_count"]
    notifications = sorted(
        read_collection(database, "notification_outbox"),
        key=lambda item: str(item.get("updatedAt") or item.get("createdAt") or ""),
        reverse=True,
    )
    notification_statuses: dict[str, int] = {}
    for notification in notifications:
        status = str(notification.get("status") or "pending")
        notification_statuses[status] = notification_statuses.get(status, 0) + 1
    pending_notifications = notification_statuses.get("pending", 0)
    failed_notifications = notification_statuses.get("failed", 0)
    connector_status = [
        {
            "id": "site",
            "name": "Сайт IQ Barakah",
            "status": "working" if marketing_count or counts else "waiting",
            "metric": marketing_count + sum(counts.values()),
            "hint": "UTM, клики, заявки и checkout events",
        },
        {
            "id": "crm-api",
            "name": "CRM API",
            "status": "working",
            "metric": lead_count,
            "hint": "Единая точка для лидов и клиентов",
        },
        {
            "id": "yookassa",
            "name": "ЮKassa",
            "status": "working" if counts.get("payment.succeeded") else "partial" if payment_count else "waiting",
            "metric": payment_count,
            "hint": "Webhook оплат готов: paid events обновляют CRM",
        },
        {
            "id": "telegram-bot",
            "name": "Telegram Bot",
            "status": "partial" if pending_notifications or failed_notifications else "waiting",
            "metric": counts.get("bot.start", 0) + len(notifications),
            "hint": "В CRM есть outbox уведомлений; дальше нужен bridge отправки в бот",
        },
        {
            "id": "telegram-outbox",
            "name": "Telegram Outbox",
            "status": "partial" if failed_notifications else "working" if notifications else "waiting",
            "metric": len(notifications),
            "hint": "Очередь исходящих уведомлений: просрочки, касса, задачи, обучение",
        },
        {
            "id": "miniapp",
            "name": "Telegram Mini App",
            "status": "waiting",
            "metric": counts.get("lesson.progress", 0),
            "hint": "Прогресс, задания, Коран, благие дела",
        },
        {
            "id": "ai",
            "name": "AI Actions",
            "status": "partial",
            "metric": database.execute(
                "select count(*) as audit_count from audit_log"
            ).fetchone()["audit_count"],
            "hint": "UI-действия есть, модельный endpoint впереди",
        },
    ]
    return {
        "events": events,
        "counts": counts,
        "sources": sources,
        "connectors": connector_status,
        "notifications": {
            "items": notifications[:12],
            "statuses": notification_statuses,
        },
        "totals": {
            "integrationEvents": sum(counts.values()),
            "marketingEvents": marketing_count,
            "leads": lead_count,
            "payments": payment_count,
            "notificationOutbox": len(notifications),
            "pendingNotifications": pending_notifications,
            "failedNotifications": failed_notifications,
        },
    }


def amount_value(record: dict, key: str = "amount") -> float:
    try:
        return float(record.get(key) or 0)
    except (TypeError, ValueError):
        return 0.0


def payment_is_paid(payment: dict) -> bool:
    return str(payment.get("status") or "").lower() in {"paid", "succeeded", "completed"}


def payment_is_open(payment: dict) -> bool:
    return str(payment.get("status") or "").lower() in {"pending", "overdue", "waiting"}


MARKETING_VIEW_EVENTS = {"view", "site.view", "page.view"}
MARKETING_CLICK_EVENTS = {"click", "cta.click", "checkout.click"}
MARKETING_LEAD_EVENTS = {"lead", "lead.submit", "contact.submit", "checkout.start", "invoice.created"}
MARKETING_PAID_EVENTS = {"paid", "payment.paid", "payment.succeeded", "payment.completed"}


def marketing_event_type(record: dict) -> str:
    return str(record.get("type") or record.get("event") or "").strip().lower()


def marketing_event_value(record: dict) -> float:
    return amount_value(record, "value") or amount_value(record, "revenue") or amount_value(record)


def due_date_is_overdue(value: object) -> bool:
    parsed = parse_datetime(str(value or ""))
    return bool(parsed and parsed.date() < date.today())


def ai_task_followup_status(task: dict) -> str:
    result = str(task.get("result") or "").strip()
    if str(task.get("status") or "") == "done" and result:
        return "done"
    if result:
        return "follow_up"
    return "no_result"


def enrich_ai_task(task: dict, *, action: str = "", screen: str = "") -> dict:
    if not isinstance(task, dict):
        return task
    is_ai = (
        str(task.get("source") or "") == "ai"
        or bool(task.get("aiActionType") or action)
        or bool(task.get("aiSourceScreen") or screen)
        or str(task.get("id") or "").startswith("task-ai-")
    )
    if not is_ai:
        return task
    task["source"] = "ai"
    if action and not task.get("aiActionType"):
        task["aiActionType"] = action
    if screen and not task.get("aiSourceScreen"):
        task["aiSourceScreen"] = screen
    task["followUpStatus"] = ai_task_followup_status(task)
    return task


def bot_token_forecast(clients: list[dict], usd_per_100: float = SONNET_NORMAL_USD_PER_100_PARTICIPANTS) -> int:
    active_count = len(
        [
            client
            for client in clients
            if client.get("status") == "Активен" or client.get("stage") == "Оплачен"
        ]
    )
    participants = max(active_count, len(clients), 0)
    return round(participants / 100 * usd_per_100 * USD_RUB_RATE)


def finance_report(database: Database, user: dict) -> dict:
    state = scoped_state(database, user)
    clients = state["clients"]
    payments = state["payments"]
    budgets = state["budgets"]
    paid_revenue = sum(amount_value(payment) for payment in payments if payment_is_paid(payment))
    receivables_total = sum(amount_value(payment) for payment in payments if payment_is_open(payment))
    overdue_total = sum(
        amount_value(payment)
        for payment in payments
        if payment_is_open(payment) and due_date_is_overdue(payment.get("dueAt"))
    )
    tax_reserve = round(paid_revenue * 0.06)
    referral_payouts = round(paid_revenue * 0.04)
    charity = round(paid_revenue * 0.20)
    payroll = round(paid_revenue * 0.09)
    bot_tokens = bot_token_forecast(clients)
    operating_expenses = payroll + referral_payouts + charity + bot_tokens
    net_cash = paid_revenue - tax_reserve - operating_expenses
    monthly_burn = max(1.0, operating_expenses / 3 if operating_expenses else paid_revenue * 0.12)
    receivables = [
        {
            "clientId": payment.get("clientId"),
            "client": next(
                (
                    client.get("name")
                    for client in clients
                    if str(client.get("id")) == str(payment.get("clientId"))
                ),
                "Клиент",
            ),
            "amount": amount_value(payment),
            "status": payment.get("status") or "pending",
            "dueAt": payment.get("dueAt") or "",
            "invoiceId": payment.get("invoiceId") or payment.get("id") or "",
            "overdue": due_date_is_overdue(payment.get("dueAt")),
        }
        for payment in payments
        if payment_is_open(payment)
    ]
    plan_fact = []
    category_fact = {
        "Налоговый резерв": tax_reserve,
        "Рефералки": referral_payouts,
        "Садака/фонд": charity,
        "Кураторы": payroll,
        "Токены бота": bot_tokens,
    }
    for budget in budgets:
        category = str(budget.get("category") or "")
        limit_pct = amount_value(budget, "limitPct")
        hard_limit_pct = amount_value(budget, "hardLimitPct") or limit_pct
        if category == "Садака/фонд":
            limit_pct = max(limit_pct, 20)
            hard_limit_pct = max(hard_limit_pct, 20)
        plan = round(paid_revenue * limit_pct / 100) if limit_pct else 0
        fact = category_fact.get(category, 0)
        plan_fact.append(
            {
                "id": budget.get("id") or category,
                "category": category,
                "owner": budget.get("owner") or "Команда",
                "plan": plan,
                "fact": fact,
                "variance": fact - plan,
                "limitPct": limit_pct,
                "hardLimitPct": hard_limit_pct,
                "status": "over_limit" if plan and fact > plan else "ok",
            }
        )
    return {
        "summary": {
            "paidRevenue": paid_revenue,
            "receivables": receivables_total,
            "overdue": overdue_total,
            "taxReserve": tax_reserve,
            "operatingExpenses": operating_expenses,
            "netCash": net_cash,
            "runwayMonths": round(max(0.0, net_cash) / monthly_burn, 1),
        },
        "pnl": {
            "revenue": paid_revenue,
            "payroll": payroll,
            "referralPayouts": referral_payouts,
            "charity": charity,
            "botTokens": bot_tokens,
            "taxReserve": tax_reserve,
            "netProfit": net_cash,
        },
        "cashForecast": {
            "currentCash": paid_revenue,
            "expectedReceivables": receivables_total,
            "projectedCash": paid_revenue + receivables_total - operating_expenses - tax_reserve,
            "monthlyBurn": round(monthly_burn),
        },
        "budgetPlanFact": plan_fact,
        "receivables": sorted(receivables, key=lambda item: (not item["overdue"], str(item["dueAt"]))),
    }


def finance_collections_summary(database: Database) -> dict:
    owner_user = {"id": "system-owner", "role": "owner", "name": "Owner"}
    state = scoped_state(database, owner_user)
    clients_by_id = {str(client.get("id")): client for client in state["clients"]}
    open_payments = [payment for payment in state["payments"] if payment_is_open(payment)]
    rows = []
    totals = {
        "openPayments": len(open_payments),
        "openAmount": 0.0,
        "overduePayments": 0,
        "overdueAmount": 0.0,
        "checkoutOpenPayments": 0,
        "missingPaymentLink": 0,
        "syncCandidates": 0,
    }
    for payment in open_payments:
        amount = amount_value(payment)
        client_id = str(payment.get("clientId") or "")
        client = clients_by_id.get(client_id, {})
        provider_mode = str(payment.get("providerMode") or "").strip()
        provider = str(payment.get("provider") or "").strip()
        has_payment_link = bool(payment.get("paymentUrl") or payment.get("confirmationUrl"))
        has_provider_payment_id = bool(payment.get("providerPaymentId") or payment.get("paymentId"))
        is_checkout = provider_mode == "checkout" or provider.lower() == "юkassa".lower()
        is_overdue = due_date_is_overdue(payment.get("dueAt"))
        if is_overdue:
            risk = "overdue"
            owner_action = "Дожать оплату сегодня и оставить результат в CRM"
        elif is_checkout and has_provider_payment_id:
            risk = "checkout_status"
            owner_action = "Запустить owner-only YooKassa status sync"
        elif not has_payment_link:
            risk = "missing_payment_link"
            owner_action = "Создать или переотправить платёжную ссылку"
        else:
            risk = "open_follow_up"
            owner_action = "Проверить обещанный срок оплаты"
        totals["openAmount"] += amount
        if is_overdue:
            totals["overduePayments"] += 1
            totals["overdueAmount"] += amount
        if is_checkout:
            totals["checkoutOpenPayments"] += 1
        if not has_payment_link:
            totals["missingPaymentLink"] += 1
        if is_checkout and has_provider_payment_id:
            totals["syncCandidates"] += 1
        rows.append(
            {
                "paymentId": str(payment.get("id") or ""),
                "clientId": client_id,
                "clientName": client.get("name") or "Клиент",
                "amount": amount,
                "status": payment.get("status") or "pending",
                "dueAt": payment.get("dueAt") or "",
                "purpose": payment.get("purpose") or "Оплата",
                "provider": provider or "manual",
                "providerMode": provider_mode or "manual",
                "overdue": is_overdue,
                "hasInvoiceId": bool(payment.get("invoiceId")),
                "hasPaymentLink": has_payment_link,
                "hasProviderPaymentId": has_provider_payment_id,
                "risk": risk,
                "ownerAction": owner_action,
                "proof": (
                    "status sync доступен"
                    if is_checkout and has_provider_payment_id
                    else "нужен результат контакта или новая ссылка"
                ),
            }
        )
    rank = {
        "overdue": 0,
        "checkout_status": 1,
        "missing_payment_link": 2,
        "open_follow_up": 3,
    }
    rows.sort(key=lambda row: (rank.get(row["risk"], 9), str(row["dueAt"]), -row["amount"]))
    totals["openAmount"] = round(totals["openAmount"], 2)
    totals["overdueAmount"] = round(totals["overdueAmount"], 2)
    next_checks = []
    if totals["overduePayments"]:
        next_checks.append(
            f"Закрыть просрочку: {totals['overduePayments']} счетов на {totals['overdueAmount']:.0f} RUB."
        )
    if totals["syncCandidates"]:
        next_checks.append(
            f"Запустить /api/payments/sync-yookassa для {totals['syncCandidates']} checkout-счетов с providerPaymentId."
        )
    if totals["missingPaymentLink"]:
        next_checks.append(
            f"Создать или переотправить ссылки оплаты: {totals['missingPaymentLink']} счетов без payment link."
        )
    if not next_checks:
        next_checks.append("Открытая дебиторка под контролем; повторить проверку после новых счетов.")
    return {
        "generatedAt": utc_now(),
        "database": database_label(),
        "totals": totals,
        "rows": rows[:20],
        "nextChecks": next_checks,
        "privacy": (
            "Only aggregate collection fields and safe internal ids are returned; "
            "payment links and credential material are omitted."
        ),
    }


def marketing_attribution(database: Database, user: dict) -> dict:
    state = scoped_state(database, user)
    clients = state["clients"]
    payments = state["payments"]
    events = state["marketingEvents"]
    by_client = {str(client.get("id")): client for client in clients}
    campaigns: dict[str, dict] = {}

    def row_for(campaign: str, source: str = "", medium: str = "", ref: str = "") -> dict:
        key = campaign or "unknown"
        row = campaigns.setdefault(
            key,
            {
                "campaign": key,
                "source": source,
                "medium": medium,
                "ref": ref,
                "views": 0,
                "clicks": 0,
                "leads": 0,
                "payments": 0,
                "revenue": 0.0,
            },
        )
        if source and not row["source"]:
            row["source"] = source
        if medium and not row["medium"]:
            row["medium"] = medium
        if ref and not row["ref"]:
            row["ref"] = ref
        return row

    for event in events:
        event_type = marketing_event_type(event)
        campaign = str(event.get("utmCampaign") or "unknown")
        row = row_for(campaign, str(event.get("source") or ""), "", str(event.get("ref") or ""))
        if event_type in MARKETING_VIEW_EVENTS:
            row["views"] += 1
        elif event_type in MARKETING_CLICK_EVENTS:
            row["clicks"] += 1
        elif event_type in MARKETING_LEAD_EVENTS:
            row["leads"] += 1
        elif event_type in MARKETING_PAID_EVENTS:
            row["payments"] += 1
            row["revenue"] += marketing_event_value(event)

    for client in clients:
        campaign = str(client.get("utmCampaign") or "unknown")
        row_for(
            campaign,
            str(client.get("source") or ""),
            "",
            str(client.get("referredBy") or ""),
        )["leads"] += 1

    for payment in payments:
        if not payment_is_paid(payment):
            continue
        client = by_client.get(str(payment.get("clientId")), {})
        campaign = str(client.get("utmCampaign") or "unknown")
        row = row_for(campaign, str(client.get("source") or ""), "", str(client.get("referredBy") or ""))
        row["payments"] += 1
        row["revenue"] += amount_value(payment)

    rows = sorted(campaigns.values(), key=lambda row: row["revenue"], reverse=True)
    for row in rows:
        row["leadConversion"] = round(row["leads"] / row["clicks"], 3) if row["clicks"] else 0
        row["payConversion"] = round(row["payments"] / row["leads"], 3) if row["leads"] else 0
    return {
        "campaigns": rows,
        "totals": {
            "campaigns": len(rows),
            "clicks": sum(row["clicks"] for row in rows),
            "leads": sum(row["leads"] for row in rows),
            "payments": sum(row["payments"] for row in rows),
            "revenue": sum(row["revenue"] for row in rows),
        },
    }


def marketing_channels(database: Database, user: dict) -> dict:
    attribution = marketing_attribution(database, user)
    channels: dict[str, dict] = {}
    for campaign in attribution["campaigns"]:
        source = campaign.get("source") or "unknown"
        row = channels.setdefault(
            source,
            {
                "source": source,
                "campaigns": 0,
                "clicks": 0,
                "leads": 0,
                "payments": 0,
                "revenue": 0.0,
                "spend": 0.0,
                "romi": None,
            },
        )
        row["campaigns"] += 1
        row["clicks"] += int(campaign.get("clicks") or 0)
        row["leads"] += int(campaign.get("leads") or 0)
        row["payments"] += int(campaign.get("payments") or 0)
        row["revenue"] += amount_value(campaign, "revenue")
    rows = sorted(channels.values(), key=lambda row: row["revenue"], reverse=True)
    for row in rows:
        row["leadConversion"] = round(row["leads"] / row["clicks"], 3) if row["clicks"] else 0
        row["payConversion"] = round(row["payments"] / row["leads"], 3) if row["leads"] else 0
    return {"channels": rows, "totals": attribution["totals"]}


def client_paid_revenue(client: dict, payments: list[dict]) -> float:
    client_id = str(client.get("id"))
    paid_payments = [
        amount_value(payment)
        for payment in payments
        if str(payment.get("clientId")) == client_id and payment_is_paid(payment)
    ]
    if paid_payments:
        return sum(paid_payments)
    return amount_value(client, "paid")


def referral_card_from_state(client: dict, clients: list[dict], payments: list[dict]) -> dict:
    referral_code = str(client.get("referralCode") or f"IQB-{client.get('id', '')}")
    invited = [
        invited_client
        for invited_client in clients
        if str(invited_client.get("referredBy") or "") in referral_codes(client)
        and str(invited_client.get("id")) != str(client.get("id"))
    ]
    invited_rows = []
    for invited_client in invited:
        revenue = client_paid_revenue(invited_client, payments)
        invited_rows.append(
            {
                "id": invited_client.get("id"),
                "name": invited_client.get("name") or "Клиент",
                "program": invited_client.get("program") or "",
                "stage": invited_client.get("stage") or "",
                "paid": revenue,
                "deeds": int(invited_client.get("deeds") or 0),
                "quranPages": int(invited_client.get("quranPages") or 0),
            }
        )
    revenue = sum(row["paid"] for row in invited_rows)
    deeds = sum(row["deeds"] for row in invited_rows)
    quran_pages = sum(row["quranPages"] for row in invited_rows)
    return {
        "client": {
            "id": client.get("id"),
            "name": client.get("name") or "Клиент",
            "username": client.get("username") or "",
            "referralCode": referral_code,
        },
        "shareUrl": f"https://iq-barakah.ru/?ref={quote(referral_code)}",
        "invited": invited_rows,
        "stats": {
            "invited": len(invited_rows),
            "paid": len([row for row in invited_rows if row["paid"] > 0]),
            "revenue": revenue,
            "payout": round(revenue * 0.10),
            "charity": round(revenue * 0.20),
            "goodDeeds": deeds,
            "quranPages": quran_pages,
            "familiesTouched": len(invited_rows) * 3,
        },
    }


def yandex_metric_value(row: dict, index: int, default: float = 0) -> float:
    metrics = row.get("metrics") if isinstance(row, dict) else []
    if not isinstance(metrics, list) or len(metrics) <= index:
        return default
    try:
        return float(metrics[index] or 0)
    except (TypeError, ValueError):
        return default


def yandex_dimension_name(row: dict, index: int = 0) -> str:
    dimensions = row.get("dimensions") if isinstance(row, dict) else []
    if not isinstance(dimensions, list) or len(dimensions) <= index:
        return "unknown"
    dimension = dimensions[index] or {}
    return str(dimension.get("name") or dimension.get("id") or "unknown")


def yandex_query(params: dict[str, str | int]) -> dict:
    query = {
        "ids": YANDEX_METRICA_COUNTER_ID,
        "date1": f"{max(1, YANDEX_METRICA_DAYS)}daysAgo",
        "date2": "today",
        "accuracy": "full",
        **params,
    }
    request = Request(
        f"{YANDEX_METRICA_API_URL}?{urlencode(query)}",
        headers={
            "Authorization": f"OAuth {YANDEX_METRICA_TOKEN}",
            "Accept": "application/json",
            "User-Agent": "IQBarakahCRM/1.0",
        },
    )
    with urlopen(request, timeout=10) as response:
        return json.loads(response.read().decode("utf-8"))


def fetch_yandex_metrica_api() -> dict:
    date_range = {"date1": f"{max(1, YANDEX_METRICA_DAYS)}daysAgo", "date2": "today"}
    empty = {"totals": {}, "sources": [], "campaigns": [], "dateRange": date_range}
    if not YANDEX_METRICA_COUNTER_ID or not YANDEX_METRICA_TOKEN:
        return {"status": "waiting_credentials", **empty}
    try:
        totals_response = yandex_query(
            {
                "metrics": ",".join(
                    [
                        "ym:s:visits",
                        "ym:s:users",
                        "ym:s:pageviews",
                        "ym:s:bounceRate",
                        "ym:s:pageDepth",
                        "ym:s:avgVisitDurationSeconds",
                    ]
                ),
                "limit": 1,
            }
        )
        source_response = yandex_query(
            {
                "dimensions": "ym:s:lastTrafficSource",
                "metrics": "ym:s:visits,ym:s:users,ym:s:pageviews,ym:s:bounceRate",
                "sort": "-ym:s:visits",
                "limit": 12,
            }
        )
        campaign_response = yandex_query(
            {
                "dimensions": "ym:s:UTMCampaign",
                "metrics": "ym:s:visits,ym:s:users,ym:s:pageviews,ym:s:bounceRate",
                "sort": "-ym:s:visits",
                "limit": 20,
            }
        )
    except HTTPError as error:
        return {
            "status": "api_error",
            "error": f"HTTP {error.code}",
            "message": error.reason,
            **empty,
        }
    except (URLError, TimeoutError, OSError, ValueError, json.JSONDecodeError) as error:
        return {
            "status": "api_error",
            "error": error.__class__.__name__,
            "message": str(error),
            **empty,
        }

    total_row = {"metrics": totals_response.get("totals") or []}
    sources = [
        {
            "source": yandex_dimension_name(row),
            "visits": round(yandex_metric_value(row, 0)),
            "users": round(yandex_metric_value(row, 1)),
            "pageviews": round(yandex_metric_value(row, 2)),
            "bounceRate": round(yandex_metric_value(row, 3), 2),
        }
        for row in source_response.get("data") or []
    ]
    campaigns = []
    for row in campaign_response.get("data") or []:
        campaign = yandex_dimension_name(row)
        campaigns.append(
            {
                "campaign": campaign if campaign and campaign != "unknown" else "(not set)",
                "visits": round(yandex_metric_value(row, 0)),
                "users": round(yandex_metric_value(row, 1)),
                "pageviews": round(yandex_metric_value(row, 2)),
                "bounceRate": round(yandex_metric_value(row, 3), 2),
            }
        )
    return {
        "status": "ok",
        "dateRange": {
            "date1": totals_response.get("query", {}).get("date1") or date_range["date1"],
            "date2": totals_response.get("query", {}).get("date2") or date_range["date2"],
        },
        "totals": {
            "visits": round(yandex_metric_value(total_row, 0)),
            "users": round(yandex_metric_value(total_row, 1)),
            "pageviews": round(yandex_metric_value(total_row, 2)),
            "bounceRate": round(yandex_metric_value(total_row, 3), 2),
            "pageDepth": round(yandex_metric_value(total_row, 4), 2),
            "avgVisitDurationSeconds": round(yandex_metric_value(total_row, 5), 2),
        },
        "sources": sources,
        "campaigns": campaigns,
    }


def yandex_metrica_report(database: Database, user: dict) -> dict:
    state = scoped_state(database, user)
    clients = state["clients"]
    events = state["marketingEvents"]
    clients_with_ym = [
        client for client in clients if str(client.get("ymClientId") or "").strip()
    ]
    events_with_ym = [
        event for event in events if str(event.get("ymClientId") or "").strip()
    ]
    client_ids = {str(client.get("ymClientId")) for client in clients_with_ym}
    event_ids = {str(event.get("ymClientId")) for event in events_with_ym}
    campaigns: dict[str, dict] = {}
    for event in events:
        campaign = str(event.get("utmCampaign") or "unknown")
        row = campaigns.setdefault(
            campaign,
            {"campaign": campaign, "events": 0, "ymEvents": 0, "leads": 0, "paid": 0},
        )
        row["events"] += 1
        if event.get("ymClientId"):
            row["ymEvents"] += 1
        if event.get("type") in {"lead", "lead.submit", "contact.submit"}:
            row["leads"] += 1
        if event.get("type") in {"paid", "payment.succeeded"}:
            row["paid"] += 1
    api_report = fetch_yandex_metrica_api()
    return {
        "provider": "yandex_metrica",
        "status": "configured" if api_report["status"] == "ok" else api_report["status"],
        "counterId": YANDEX_METRICA_COUNTER_ID or "",
        "tokenConfigured": bool(YANDEX_METRICA_TOKEN),
        "api": api_report,
        "crmLinkage": {
            "clientsWithYmClientId": len(clients_with_ym),
            "eventsWithYmClientId": len(events_with_ym),
            "uniqueYmClientIds": len(client_ids | event_ids),
        },
        "campaigns": sorted(campaigns.values(), key=lambda row: (row["paid"], row["leads"], row["ymEvents"]), reverse=True),
        "nextRequiredEnv": [
            "CRM_YANDEX_METRICA_COUNTER_ID",
            "CRM_YANDEX_METRICA_TOKEN",
        ],
        "note": (
            "CRM stores ymClientId from the website bridge. With Yandex "
            "credentials configured, this endpoint fetches visits, views, "
            "sources, campaigns, bounce rate, depth, and duration from the "
            "Yandex Metrica API."
        ),
    }


def referral_cards(database: Database, user: dict) -> list[dict]:
    state = scoped_state(database, user)
    clients = state["clients"]
    payments = state["payments"] if user["role"] in ("owner", "sales") else []
    return [referral_card_from_state(client, clients, payments) for client in clients]


def referral_summary(database: Database, user: dict) -> dict:
    cards = referral_cards(database, user)
    active_cards = [
        card
        for card in cards
        if card["stats"]["invited"] > 0 or card["stats"]["revenue"] > 0
    ]
    ranking = sorted(
        active_cards,
        key=lambda card: (card["stats"]["revenue"], card["stats"]["invited"]),
        reverse=True,
    )
    totals = {
        "invited": sum(card["stats"]["invited"] for card in active_cards),
        "paid": sum(card["stats"]["paid"] for card in active_cards),
        "revenue": sum(card["stats"]["revenue"] for card in active_cards),
        "payout": sum(card["stats"]["payout"] for card in active_cards),
        "charity": sum(card["stats"]["charity"] for card in active_cards),
        "goodDeeds": sum(card["stats"]["goodDeeds"] for card in active_cards),
        "quranPages": sum(card["stats"]["quranPages"] for card in active_cards),
        "familiesTouched": sum(card["stats"]["familiesTouched"] for card in active_cards),
    }
    return {"totals": totals, "ranking": ranking}


def referral_card(database: Database, user: dict, client_id: str) -> dict | None:
    state = scoped_state(database, user)
    clients = state["clients"]
    client = next((item for item in clients if str(item.get("id")) == client_id), None)
    if not client:
        return None
    payments = state["payments"] if user["role"] in ("owner", "sales") else []
    return referral_card_from_state(client, clients, payments)


def referral_me(database: Database, user: dict, requested_client_id: str = "") -> dict | None:
    state = scoped_state(database, user)
    clients = state["clients"]
    client = None
    if requested_client_id:
        client = next(
            (item for item in clients if str(item.get("id")) == requested_client_id),
            None,
        )
    if not client:
        client = clients[0] if clients else None
    if not client:
        return None
    payments = state["payments"] if user["role"] in ("owner", "sales") else []
    return referral_card_from_state(client, clients, payments)


def referral_ledger(database: Database, user: dict) -> list[dict]:
    summary = referral_summary(database, user)
    ledger = []
    for card in summary["ranking"]:
        for invited in card["invited"]:
            revenue = amount_value(invited, "paid")
            ledger.append(
                {
                    "id": f"ref-{card['client']['id']}-{invited['id']}",
                    "referrerId": card["client"]["id"],
                    "referrer": card["client"]["name"],
                    "referralCode": card["client"]["referralCode"],
                    "invitedClientId": invited["id"],
                    "invitedClient": invited["name"],
                    "revenue": revenue,
                    "payout": round(revenue * 0.10),
                    "charity": round(revenue * 0.20),
                    "goodDeeds": invited["deeds"],
                    "quranPages": invited["quranPages"],
                }
            )
    return ledger


def build_ai_recommendation(database: Database, user: dict, payload: dict) -> dict:
    state = scoped_state(database, user)
    clients = state["clients"]
    tasks = state["tasks"]
    payments = state["payments"]
    action = str(payload.get("action") or "daily_focus")
    screen = str(payload.get("screen") or "owner")
    requested_client_id = str(payload.get("clientId") or payload.get("client_id") or "")
    client = next(
        (item for item in clients if str(item.get("id")) == requested_client_id),
        None,
    )
    client = (
        client
        or next((item for item in clients if item.get("status") == "Ожидает"), None)
        or next((item for item in clients if item.get("risk")), None)
        or (clients[0] if clients else {})
    )
    client_id = client.get("id", "")
    client_name = client.get("name") or "Клиент"
    first_name = str(client_name).split(" ")[0]
    curator = client.get("curator") or user["name"]
    receivables = sum(
        float(payment.get("amount") or 0)
        for payment in payments
        if payment.get("status") != "paid"
    )
    open_tasks = len([task for task in tasks if task.get("status") != "done"])
    action_map = {
        "freeze_budget": (
            "Зафиксировать лимит бюджета",
            "CFO",
            "Сначала резерв и обязательства, затем новые расходы.",
            "Не согласовывать новые траты без связи с оплатами или удержанием.",
            "high",
        ),
        "audit_marketing": (
            "Сверить маркетинг с оплатами",
            "CMO",
            "Собрать источник, UTM, заявки, оплаты и ROMI.",
            "Проверить кампании, где есть клики без оплат.",
            "normal",
        ),
        "collect_debt": (
            "Дожать ожидающие оплаты",
            "Продажи",
            f"В работе дебиторка {receivables:,.0f} ₽.",
            "Сделать список клиентов в ожидании оплаты и закрыть следующий шаг.",
            "high",
        ),
        "message_client": (
            "Отправить мягкое сообщение",
            curator,
            f"Подготовить текст для {client_name}.",
            "Написать клиенту без давления и предложить короткий созвон.",
            "normal",
        ),
        "scale_channel": (
            "Проверить масштабирование канала",
            "CMO",
            "Масштабировать только через отдельную UTM-ссылку.",
            "Увеличить бюджет на канал только после контроля заявки, оплаты и ROMI.",
            "normal",
        ),
        "pause_channel": (
            "Проверить слабый канал",
            "CMO",
            "Канал требует нового оффера, креатива или паузы.",
            "Остановить слив бюджета до проверки связки.",
            "high",
        ),
        "connect_events": (
            "Подключить события аналитики",
            "Операции",
            "Обязательные события: view/click/lead/checkout/paid/progress.",
            "Проверить, что сайт, бот, Mini App и оплаты пишут в CRM.",
            "high",
        ),
        "daily_focus": (
            "Фокус дня собственника",
            user["name"],
            f"Открыто задач: {open_tasks}. Начать с денег, рисков и команды.",
            "Разобрать кассу, просрочки оплат, рисковых учеников и задачи без результата.",
            "normal",
        ),
        "clean_tasks": (
            "Проверить задачи без результата",
            "COO",
            "У каждой задачи должен быть клиент, срок и измеримый результат.",
            "Убрать поручения без владельца, клиента или понятного результата.",
            "normal",
        ),
        "client_followup": (
            "Вернуть клиента в движение",
            curator,
            f"Связаться с {client_name} и поставить следующий шаг.",
            "Проверить обучение, оплату, задания, страницы Корана и благие дела.",
            "normal",
        ),
        "referral_followup": (
            "Активировать реферальную ссылку",
            "Продажи",
            f"Показать {client_name} личный вклад и механику садаки.",
            "Отправить реферальную ссылку и объяснить, кто пришёл и какая садака начисляется.",
            "normal",
        ),
        "alert_action": (
            "Закрыть уведомление",
            user["name"],
            f"Отработать ситуацию по {client_name}.",
            "Поставить владельца, срок и следующий контакт.",
            "high",
        ),
    }
    title, assignee, detail, next_action, priority = action_map.get(
        action,
        (
            "AI действие",
            user["name"],
            "Создано из рекомендации.",
            "Поставить задачу и зафиксировать результат.",
            "normal",
        ),
    )
    message_draft = (
        f"Ассаляму алейкум, {first_name}. Видел, что сейчас нужно спокойно "
        "сверить следующий шаг. Давайте выберем одно простое действие на сегодня: "
        "короткий созвон, сообщение или маленькое задание. Как вам удобнее?"
    )
    stamp = int(time.time() * 1000)
    task = {
        "id": f"task-ai-{stamp}-{secrets.token_hex(3)}",
        "title": title,
        "clientId": client_id,
        "client": client_name,
        "assignee": user["name"] if user["role"] != "owner" else assignee,
        "priority": priority,
        "status": "todo",
        "due": "Сегодня",
        "createdAt": utc_now(),
        "source": "ai",
        "aiActionType": action,
        "aiSourceScreen": screen,
    }
    task = enrich_ai_task(task, action=action, screen=screen)
    alert = {
        "id": f"alert-ai-{stamp}-{secrets.token_hex(3)}",
        "type": "AI создал действие",
        "severity": "warning" if priority == "high" else "done",
        "owner": task["assignee"],
        "clientId": client_id,
        "text": f"{title} · {client_name}",
        "action": detail,
        "aiActionType": action,
        "aiSourceScreen": screen,
    }
    audit = {
        "id": f"audit-ai-{stamp}-{secrets.token_hex(3)}",
        "at": utc_now(),
        "actor": user["name"],
        "actorId": user["id"],
        "role": user["role"],
        "action": title,
        "detail": detail,
        "clientId": client_id,
        "screen": screen,
        "aiActionType": action,
        "aiSourceScreen": screen,
    }
    return {
        "priority": priority,
        "recommendation": detail,
        "next_action": next_action,
        "message_draft": message_draft,
        "confidence": 0.82,
        "task": task,
        "alert": alert,
        "audit": audit,
        "created": False,
    }


def record_id(record: dict, fallback: int) -> str:
    value = record.get("id")
    if value is None:
        value = record.get("clientId")
    return str(value if value is not None else fallback)


def replace_collection(database: Database, table: str, rows: list[dict]) -> None:
    database.execute(f"delete from {table}")
    database.executemany(
        f"insert into {table} (record_id, payload) values (?, ?)",
        [
            (record_id(row, index), json.dumps(row, ensure_ascii=False))
            for index, row in enumerate(rows)
        ],
    )


def read_collection(database: Database, table: str) -> list[dict]:
    rows = database.execute(
        f"select payload from {table} order by updated_at, record_id"
    ).fetchall()
    return [json.loads(row["payload"]) for row in rows]


def upsert_record(database: Database, table: str, record: dict) -> None:
    key = record_id(record, 0)
    database.execute(
        f"""
        insert into {table} (record_id, payload, updated_at)
        values (?, ?, current_timestamp)
        on conflict(record_id) do update set
          payload = excluded.payload,
          updated_at = current_timestamp
        """,
        (key, json.dumps(record, ensure_ascii=False)),
    )


def notification_id(alert_id: object) -> str:
    return f"notify-telegram-{alert_id}"


def queue_alert_notification(database: Database, alert: dict) -> dict | None:
    if alert.get("status") == "resolved":
        return None
    if alert.get("severity") != "danger" and int(alert.get("slaHours") or 24) > 4:
        return None
    key = notification_id(alert.get("id"))
    row = database.execute(
        "select payload from notification_outbox where record_id = ?", (key,)
    ).fetchone()
    if row:
        existing = json.loads(row["payload"])
        if existing.get("status") in {"pending", "sent"}:
            return existing
    notification = {
        "id": key,
        "alertId": alert.get("id"),
        "channel": "telegram",
        "status": "pending",
        "targetRole": "owner",
        "targetName": alert.get("owner") or "Команда",
        "title": alert.get("type") or "Критичный сигнал",
        "message": f"{alert.get('text', '')} · {alert.get('action', '')}",
        "severity": alert.get("severity") or "warning",
        "createdAt": utc_now(),
        "updatedAt": utc_now(),
        "attempts": int(row and json.loads(row["payload"]).get("attempts") or 0),
    }
    upsert_record(database, "notification_outbox", notification)
    database.execute(
        "insert into integration_events (event_type, payload) values (?, ?)",
        (
            "telegram.notification.queued",
            json.dumps({"source": "crm", "notification": notification}, ensure_ascii=False),
        ),
    )
    return notification


def queue_ai_sales_telegram_message(database: Database, user: dict, raw_payload: dict) -> dict:
    client_id = str(raw_payload.get("clientId") or "").strip()
    message = str(raw_payload.get("message") or "").strip()
    title = str(raw_payload.get("title") or "AI-продажник").strip()[:120] or "AI-продажник"
    action_type = str(raw_payload.get("actionType") or "sales_message").strip()[:80] or "sales_message"
    if not client_id:
        raise ValueError("client_required")
    if not message:
        raise ValueError("message_required")
    if len(message) > 2000:
        raise ValueError("message_too_long")
    row = database.execute(
        "select payload from clients where record_id = ?", (client_id,)
    ).fetchone()
    if not row:
        raise LookupError("client_not_found")
    client = json.loads(row["payload"])
    telegram_id = str(client.get("telegramId") or client.get("telegram_id") or "").strip()
    if not telegram_id:
        raise ValueError("telegram_target_required")
    message_hash = hashlib.sha256(message.encode("utf-8")).hexdigest()[:12]
    key = f"notify-telegram-ai-sales-{client_id}-{message_hash}"
    existing_row = database.execute(
        "select payload from notification_outbox where record_id = ?", (key,)
    ).fetchone()
    if existing_row:
        existing = json.loads(existing_row["payload"])
        if existing.get("status") in {"pending", "sent"}:
            return {"notification": existing, "created": False}
    now = utc_now()
    notification = {
        "id": key,
        "channel": "telegram",
        "status": "pending",
        "source": "ai_sales_writer",
        "targetRole": "client",
        "targetName": str(client.get("name") or "Клиент")[:120],
        "targetClientId": client.get("id") or client_id,
        "targetTelegramId": telegram_id,
        "title": title,
        "message": message,
        "severity": "normal",
        "aiSourceScreen": "funnel",
        "aiActionType": action_type,
        "createdBy": user.get("id") or user.get("name") or "crm",
        "createdAt": now,
        "updatedAt": now,
        "attempts": int(existing_row and json.loads(existing_row["payload"]).get("attempts") or 0),
    }
    upsert_record(database, "notification_outbox", notification)
    database.execute(
        "insert into integration_events (event_type, payload) values (?, ?)",
        (
            "telegram.ai_sales.queued",
            json.dumps(
                {
                    "source": "crm",
                    "notificationId": key,
                    "clientId": client.get("id") or client_id,
                    "aiActionType": action_type,
                },
                ensure_ascii=False,
            ),
        ),
    )
    return {"notification": notification, "created": True}


def cancel_pending_notification(database: Database, alert_id: object, reason: str) -> dict | None:
    key = notification_id(alert_id)
    row = database.execute(
        "select payload from notification_outbox where record_id = ?", (key,)
    ).fetchone()
    if not row:
        return None
    notification = json.loads(row["payload"])
    if notification.get("status") != "pending":
        return notification
    notification.update(
        {
            "status": "cancelled",
            "cancelReason": reason,
            "updatedAt": utc_now(),
        }
    )
    upsert_record(database, "notification_outbox", notification)
    return notification


def alert_record(
    alert_id: str,
    client: dict,
    alert_type: str,
    severity: str,
    text: str,
    action: str,
    owner: str,
    source: str,
) -> dict:
    return {
        "id": alert_id,
        "clientId": client.get("id"),
        "owner": owner,
        "type": alert_type,
        "severity": severity,
        "text": text,
        "action": action,
        "source": source,
        "status": "open",
        "createdAt": utc_now(),
    }


def upsert_operational_alert(database: Database, alert: dict) -> dict:
    row = database.execute(
        "select payload from alerts where record_id = ?", (str(alert["id"]),)
    ).fetchone()
    if row:
        existing = json.loads(row["payload"])
        if existing.get("status") != "resolved":
            alert["createdAt"] = existing.get("createdAt") or alert["createdAt"]
        elif existing.get("source") == alert.get("source"):
            alert["reopenedAt"] = utc_now()
    upsert_record(database, "alerts", alert)
    queue_alert_notification(database, alert)
    return alert


def resolve_operational_alert(
    database: Database,
    alert_id: str,
    resolved_by: str,
    resolution: str,
) -> dict | None:
    row = database.execute(
        "select payload from alerts where record_id = ?", (alert_id,)
    ).fetchone()
    if not row:
        return None
    alert = json.loads(row["payload"])
    if alert.get("status") == "resolved":
        return alert
    alert.update(
        {
            "status": "resolved",
            "resolvedAt": utc_now(),
            "resolvedBy": resolved_by,
            "resolution": resolution,
        }
    )
    upsert_record(database, "alerts", alert)
    cancel_pending_notification(database, alert_id, resolution)
    return alert


def payment_alert_id(invoice_id: str) -> str:
    return f"alert-payment-{invoice_id}"


def learning_alert_id(client_id: object) -> str:
    return f"alert-learning-{client_id}"


def task_alert_id(task_id: object) -> str:
    return f"alert-task-{task_id}"


def alert_sla_hours(alert: dict) -> int:
    if alert.get("slaHours"):
        return int(alert["slaHours"])
    if alert.get("severity") == "danger":
        return 4
    if alert.get("severity") == "warning":
        return 24
    return 72


def decorate_alert(alert: dict) -> dict:
    enriched = dict(alert)
    sla_hours = alert_sla_hours(enriched)
    created_at = parse_datetime(enriched.get("createdAt"))
    resolved_at = parse_datetime(enriched.get("resolvedAt"))
    end_at = resolved_at or datetime.now(timezone.utc)
    age_hours = 0.0
    if created_at:
        if created_at.tzinfo is None:
            created_at = created_at.replace(tzinfo=timezone.utc)
        if end_at.tzinfo is None:
            end_at = end_at.replace(tzinfo=timezone.utc)
        age_hours = max(0.0, (end_at - created_at).total_seconds() / 3600)
    remaining_hours = sla_hours - age_hours
    if enriched.get("status") == "resolved":
        sla_status = "breached" if age_hours > sla_hours else "met"
    elif remaining_hours <= 0:
        sla_status = "breached"
    elif remaining_hours <= max(1, sla_hours * 0.25):
        sla_status = "due_soon"
    else:
        sla_status = "ok"
    if enriched.get("status") == "resolved":
        escalation_level = "closed"
        escalation_owner = enriched.get("resolvedBy") or "Команда"
        escalation_action = "Проверить качество закрытия в истории"
    elif sla_status == "breached" or enriched.get("severity") == "danger":
        escalation_level = "executive"
        escalation_owner = "Собственник"
        escalation_action = "Поднять на планёрку сейчас и зафиксировать ответственного"
    elif sla_status == "due_soon":
        escalation_level = "manager"
        escalation_owner = enriched.get("owner") or "Руководитель"
        escalation_action = "Поставить контроль до конца SLA"
    else:
        escalation_level = "owner"
        escalation_owner = enriched.get("owner") or "Команда"
        escalation_action = "Отработать по стандартному процессу"
    enriched.update(
        {
            "slaHours": sla_hours,
            "ageHours": round(age_hours, 1),
            "slaRemainingHours": round(remaining_hours, 1),
            "slaStatus": sla_status,
            "escalationLevel": escalation_level,
            "escalationOwner": escalation_owner,
            "escalationAction": escalation_action,
        }
    )
    return enriched


def task_is_late(task: dict) -> bool:
    if task.get("status") == "done":
        return False
    due_value = str(task.get("dueAt") or task.get("due") or "").strip().lower()
    if due_value in {"сегодня", "today", "просрочено", "overdue"}:
        return True
    parsed = parse_datetime(due_value)
    return bool(parsed and parsed.date() <= date.today())


def sync_task_alert(database: Database, task: dict, resolved_by: str) -> dict | None:
    alert_id = task_alert_id(task.get("id"))
    if task_is_late(task):
        client = {
            "id": task.get("clientId"),
            "name": task.get("client") or task.get("title") or "Задача",
        }
        return upsert_operational_alert(
            database,
            alert_record(
                alert_id,
                client,
                "Задача просрочена",
                "danger" if task.get("priority") == "high" else "warning",
                (
                    f"{task.get('title', 'Задача')} · "
                    f"{task.get('assignee', 'Ответственный')} · "
                    f"срок {task.get('dueAt') or task.get('due')}"
                ),
                "Закрыть задачу или переназначить срок",
                task.get("assignee") or "COO",
                "task",
            ),
        )
    return resolve_operational_alert(
        database,
        alert_id,
        resolved_by,
        "Задача закрыта или срок больше не нарушен",
    )


def finance_cash_snapshot(database: Database, reserve_floor: float) -> dict:
    payments = read_collection(database, "payments")
    paid_cash = sum(
        float(payment.get("amount") or 0)
        for payment in payments
        if payment.get("status") == "paid"
    )
    pending_cash = sum(
        float(payment.get("amount") or 0)
        for payment in payments
        if payment.get("status") in {"pending", "overdue"}
    )
    alert_id = "alert-cash-reserve"
    if paid_cash < reserve_floor:
        alert = upsert_operational_alert(
            database,
            {
                "id": alert_id,
                "clientId": None,
                "owner": "CFO",
                "type": "Кассовый резерв",
                "severity": "danger",
                "text": (
                    f"В кассе {paid_cash:.0f} RUB при минимуме "
                    f"{reserve_floor:.0f} RUB"
                ),
                "action": "Заморозить необязательные расходы и собрать оплаты",
                "source": "finance.reserve",
                "status": "open",
                "createdAt": utc_now(),
                "slaHours": 4,
            },
        )
    else:
        alert = resolve_operational_alert(
            database,
            alert_id,
            "CRM",
            "Кассовый резерв восстановлен",
        )
    return {
        "paidCash": paid_cash,
        "pendingCash": pending_cash,
        "reserveFloor": reserve_floor,
        "alert": alert,
    }


def yookassa_event(payload: dict) -> dict:
    payment_object = payload.get("object") if isinstance(payload.get("object"), dict) else {}
    metadata = (
        payment_object.get("metadata")
        if isinstance(payment_object.get("metadata"), dict)
        else {}
    )
    amount_payload = (
        payment_object.get("amount")
        if isinstance(payment_object.get("amount"), dict)
        else {}
    )
    amount = float(amount_payload.get("value") or payment_object.get("amount") or 0)
    event_name = str(payload.get("event") or "")
    status = str(payment_object.get("status") or "").lower()
    paid = bool(payment_object.get("paid")) or status == "succeeded" or event_name.endswith(".succeeded")
    client_id = (
        metadata.get("clientId")
        or metadata.get("client_id")
        or metadata.get("crm_client_id")
        or payload.get("clientId")
        or payload.get("client_id")
        or ""
    )
    invoice_id = (
        metadata.get("invoiceId")
        or metadata.get("invoice_id")
        or metadata.get("order_id")
        or payment_object.get("id")
        or payload.get("id")
        or f"yookassa-{secrets.token_hex(6)}"
    )
    return {
        "event": event_name or ("payment.succeeded" if paid else "payment.waiting"),
        "paymentId": payment_object.get("id") or payload.get("id") or invoice_id,
        "invoiceId": str(invoice_id),
        "clientId": str(client_id),
        "amount": amount,
        "currency": amount_payload.get("currency") or "RUB",
        "status": "paid" if paid else status or "pending",
        "paid": paid,
        "metadata": metadata,
    }


def verified_yookassa_event(payload: dict) -> dict:
    event = yookassa_event(payload)
    if CRM_ENV != "production":
        return event
    payment_id = str(event.get("paymentId") or "").strip()
    if not payment_id:
        raise ValueError("yookassa_payment_id_missing")
    raw_payment = fetch_yookassa_payment(payment_id)
    provider_payment_id = str(raw_payment.get("id") or "").strip()
    if provider_payment_id != payment_id:
        raise ValueError("yookassa_payment_id_mismatch")
    return yookassa_event(
        {
            "event": f"payment.{raw_payment.get('status') or 'waiting'}",
            "object": raw_payment,
        }
    )


def apply_yookassa_payment(database: Database, event: dict) -> dict:
    payments = read_collection(database, "payments")
    payment = next(
        (
            row
            for row in payments
            if str(row.get("invoiceId")) == event["invoiceId"]
            or str(row.get("paymentId")) == event["paymentId"]
            or str(row.get("providerPaymentId")) == event["paymentId"]
            or str(row.get("id")) == event["invoiceId"]
        ),
        None,
    )
    if not payment:
        payment = {
            "id": f"pay-yookassa-{event['paymentId']}",
            "clientId": event["clientId"],
            "purpose": event["metadata"].get("purpose") or "ЮKassa",
            "provider": "ЮKassa",
            "dueAt": "",
        }
    payment.update(
        {
            "clientId": payment.get("clientId") or event["clientId"],
            "invoiceId": event["invoiceId"],
            "paymentId": event["paymentId"],
            "amount": event["amount"] or float(payment.get("amount") or 0),
            "currency": event["currency"],
            "status": event["status"],
            "paidAt": date.today().isoformat() if event["paid"] else payment.get("paidAt", ""),
            "provider": "ЮKassa",
        }
    )
    upsert_record(database, "payments", payment)
    client = None
    if payment.get("clientId"):
        client_row = database.execute(
            "select payload from clients where record_id = ?",
            (str(payment["clientId"]),),
        ).fetchone()
        if client_row:
            client = json.loads(client_row["payload"])
            if event["paid"]:
                client["paid"] = max(
                    float(client.get("paid") or 0),
                    float(payment.get("amount") or 0),
                )
                client["stage"] = "Оплачен"
                client["status"] = "Активен"
                client["paidAt"] = payment["paidAt"]
                client["paymentDue"] = ""
                upsert_record(database, "clients", client)
                resolve_operational_alert(
                    database,
                    payment_alert_id(event["invoiceId"]),
                    "ЮKassa",
                    "Оплата получена, счёт закрыт автоматически",
                )
    marketing_event = {
        "id": f"ev-yookassa-{event['paymentId']}",
        "clientId": payment.get("clientId") or event["clientId"],
        "type": "paid" if event["paid"] else "payment.pending",
        "source": "yookassa",
        "utmCampaign": event["metadata"].get("utm_campaign") or "",
        "ref": event["metadata"].get("ref") or "",
        "value": float(payment.get("amount") or 0),
        "createdAt": utc_now(),
    }
    upsert_record(database, "marketing_events", marketing_event)
    return {"payment": payment, "client": client, "marketingEvent": marketing_event}


def yookassa_credentials() -> tuple[str, str]:
    shop_id = os.environ.get("CRM_YOOKASSA_SHOP_ID", "").strip()
    secret_key = os.environ.get("CRM_YOOKASSA_SECRET_KEY", "").strip()
    return shop_id, secret_key


def create_yookassa_checkout(
    *,
    invoice_id: str,
    client_id: str,
    amount: float,
    currency: str,
    purpose: str,
    return_url: str,
    client: dict,
) -> dict | None:
    shop_id, secret_key = yookassa_credentials()
    if not shop_id and not secret_key:
        return None
    if not shop_id or not secret_key:
        raise ValueError("yookassa_credentials_incomplete")
    body = {
        "amount": {"value": f"{amount:.2f}", "currency": currency},
        "capture": True,
        "confirmation": {"type": "redirect", "return_url": return_url},
        "description": purpose[:128],
        "metadata": {
            "clientId": client_id,
            "invoiceId": invoice_id,
            "utm_campaign": client.get("utmCampaign") or "",
            "ref": client.get("referredBy") or "",
        },
    }
    token = base64.b64encode(f"{shop_id}:{secret_key}".encode("utf-8")).decode("ascii")
    request = Request(
        YOOKASSA_API_URL,
        data=json.dumps(body, ensure_ascii=False).encode("utf-8"),
        headers={
            "Authorization": f"Basic {token}",
            "Content-Type": "application/json",
            "Idempotence-Key": invoice_id,
            "User-Agent": "iq-barakah-crm/1.0",
        },
        method="POST",
    )
    try:
        with urlopen(request, timeout=15) as response:
            result = json.load(response)
    except Exception as error:
        raise RuntimeError(f"yookassa_checkout_failed: {error}") from error
    confirmation_url = (
        result.get("confirmation", {}).get("confirmation_url")
        if isinstance(result, dict)
        else ""
    )
    if not confirmation_url:
        raise RuntimeError("yookassa_confirmation_url_missing")
    return {
        "providerPaymentId": str(result.get("id") or ""),
        "paymentUrl": confirmation_url,
        "raw": result,
    }


def fetch_yookassa_payment(payment_id: str) -> dict:
    shop_id, secret_key = yookassa_credentials()
    if not shop_id or not secret_key:
        raise ValueError("yookassa_credentials_missing")
    token = base64.b64encode(f"{shop_id}:{secret_key}".encode("utf-8")).decode("ascii")
    request = Request(
        f"{YOOKASSA_API_URL.rstrip('/')}/{quote(str(payment_id), safe='')}",
        headers={
            "Authorization": f"Basic {token}",
            "User-Agent": "iq-barakah-crm/1.0",
        },
        method="GET",
    )
    try:
        with urlopen(request, timeout=15) as response:
            return json.load(response)
    except HTTPError as error:
        body = error.read().decode("utf-8", "replace")
        raise RuntimeError(f"yookassa_status_failed: {error.code} {body}") from error
    except (URLError, TimeoutError, OSError) as error:
        raise RuntimeError(f"yookassa_status_failed: {error}") from error


def yookassa_sync_error_code(error: Exception) -> str:
    message = str(error)
    if "credentials" in message:
        return "credentials_missing"
    if "status_failed" in message:
        return "provider_status_unavailable"
    return "sync_failed"


def sync_yookassa_payments(database: Database, user: dict, payload: dict) -> dict:
    client_filter = str(payload.get("clientId") or payload.get("client_id") or "").strip()
    invoice_filter = str(payload.get("invoiceId") or payload.get("invoice_id") or "").strip()
    visible_ids = {
        str(item.get("id"))
        for item in visible_clients(read_collection(database, "clients"), user)
    }
    payments = read_collection(database, "payments")
    candidates = []
    for payment in payments:
        client_id = str(payment.get("clientId") or "")
        if client_id and client_id not in visible_ids:
            continue
        if client_filter and client_id != client_filter:
            continue
        if invoice_filter and str(payment.get("invoiceId") or "") != invoice_filter:
            continue
        provider_payment_id = str(payment.get("providerPaymentId") or payment.get("paymentId") or "").strip()
        if not provider_payment_id:
            continue
        if str(payment.get("provider") or "").lower() != "юkassa".lower() and payment.get("providerMode") != "checkout":
            continue
        if not payment_is_open(payment):
            continue
        candidates.append((payment, provider_payment_id))

    checked = []
    errors = []
    paid_count = 0
    for payment, provider_payment_id in candidates:
        try:
            raw_payment = fetch_yookassa_payment(provider_payment_id)
            event = yookassa_event(
                {
                    "event": f"payment.{raw_payment.get('status') or 'waiting'}",
                    "object": raw_payment,
                }
            )
            result = apply_yookassa_payment(database, event)
            if event["paid"]:
                paid_count += 1
            checked.append(
                {
                    "paymentId": str(result["payment"].get("id") or payment.get("id") or ""),
                    "invoiceId": result["payment"].get("invoiceId"),
                    "clientId": result["payment"].get("clientId"),
                    "status": result["payment"].get("status"),
                    "paid": event["paid"],
                    "amount": result["payment"].get("amount"),
                }
            )
            database.execute(
                "insert into integration_events (event_type, payload) values (?, ?)",
                (
                    "yookassa.status_sync",
                    json.dumps(
                        {
                            "source": "crm",
                            "requestedBy": user["id"],
                            "paymentId": provider_payment_id,
                            "invoiceId": result["payment"].get("invoiceId"),
                            "status": result["payment"].get("status"),
                        },
                        ensure_ascii=False,
                    ),
                ),
            )
        except (RuntimeError, ValueError) as error:
            errors.append(
                {
                    "paymentId": str(payment.get("id") or ""),
                    "invoiceId": payment.get("invoiceId"),
                    "error": yookassa_sync_error_code(error),
                }
            )
    return {
        "status": "synced",
        "checked": len(checked),
        "paid": paid_count,
        "openCandidates": len(candidates),
        "payments": checked,
        "errors": errors,
    }


def create_invoice_record(database: Database, user: dict, payload: dict) -> dict:
    client_id = str(payload.get("clientId") or payload.get("client_id") or "").strip()
    if not client_id:
        raise ValueError("client_id_required")
    client_row = database.execute(
        "select payload from clients where record_id = ?", (client_id,)
    ).fetchone()
    if not client_row:
        raise ValueError("client_not_found")
    client = json.loads(client_row["payload"])
    visible_ids = {
        str(item.get("id"))
        for item in visible_clients(read_collection(database, "clients"), user)
    }
    if client_id not in visible_ids:
        raise PermissionError("client_out_of_scope")
    amount = float(payload.get("amount") or payload.get("value") or client.get("paid") or 0)
    if amount <= 0:
        raise ValueError("amount_required")
    invoice_id = str(payload.get("invoiceId") or f"invoice-{secrets.token_hex(8)}")
    purpose = str(payload.get("purpose") or client.get("paymentPurpose") or client.get("program") or "Счёт IQ Barakah").strip()
    if purpose == "IQ Barakah":
        purpose = "Счёт IQ Barakah"
    due_at = str(payload.get("dueAt") or payload.get("due_at") or date.today().isoformat())
    currency = str(payload.get("currency") or "RUB")
    return_url = os.environ.get(
        "CRM_PAYMENT_RETURN_URL",
        "https://iq-barakah.ru/iq-barakah.html",
    )
    placeholder_url = f"{return_url}?invoice={quote(invoice_id)}&client={quote(client_id)}"
    checkout = create_yookassa_checkout(
        invoice_id=invoice_id,
        client_id=client_id,
        amount=amount,
        currency=currency,
        purpose=purpose,
        return_url=return_url,
        client=client,
    )
    payment_url = (
        payload.get("paymentUrl")
        or payload.get("confirmation_url")
        or (checkout or {}).get("paymentUrl")
        or placeholder_url
    )
    provider_mode = "checkout" if checkout else "placeholder"
    provider_payment_id = (checkout or {}).get("providerPaymentId") or ""
    payment = {
        "id": f"pay-{invoice_id}",
        "clientId": int(client_id) if client_id.isdigit() else client_id,
        "amount": amount,
        "currency": currency,
        "purpose": purpose,
        "status": "pending",
        "provider": "ЮKassa",
        "providerMode": provider_mode,
        "providerPaymentId": provider_payment_id,
        "invoiceId": invoice_id,
        "paymentUrl": payment_url,
        "dueAt": due_at,
        "createdAt": utc_now(),
        "createdBy": user["name"],
    }
    upsert_record(database, "payments", payment)
    client["stage"] = "Ожидает оплату"
    client["status"] = "Ожидает"
    client["paymentDue"] = due_at
    client["lastInvoiceId"] = invoice_id
    client["lastPaymentUrl"] = payment_url
    upsert_record(database, "clients", client)
    upsert_operational_alert(
        database,
        alert_record(
            payment_alert_id(invoice_id),
            client,
            "Ожидает оплату",
            "warning",
            f"{client['name']} · {amount:.0f} RUB · срок {due_at}",
            "Отправить ссылку и проконтролировать оплату",
            "Продажи",
            "invoice",
        ),
    )
    event = {
        "id": f"ev-invoice-{invoice_id}",
        "clientId": payment["clientId"],
        "type": "invoice.created",
        "source": "crm",
        "utmCampaign": client.get("utmCampaign") or "",
        "ref": client.get("referredBy") or "",
        "value": amount,
        "createdAt": utc_now(),
    }
    upsert_record(database, "marketing_events", event)
    database.execute(
        "insert into integration_events (event_type, payload) values (?, ?)",
        (
            "invoice.created",
            json.dumps(
                {
                    "source": "crm",
                    "payment": payment,
                    "clientId": client_id,
                    "createdBy": user["id"],
                    "providerMode": provider_mode,
                },
                ensure_ascii=False,
            ),
        ),
    )
    return {"payment": payment, "client": client, "paymentUrl": payment_url}


def save_learning_progress(database: Database, user: dict, payload: dict) -> dict:
    client_id = str(payload.get("clientId") or payload.get("client_id") or "").strip()
    if not client_id:
        raise ValueError("client_id_required")
    client_row = database.execute(
        "select payload from clients where record_id = ?", (client_id,)
    ).fetchone()
    if not client_row:
        raise ValueError("client_not_found")
    client = json.loads(client_row["payload"])
    visible_ids = {
        str(item.get("id"))
        for item in visible_clients(read_collection(database, "clients"), user)
    }
    if client_id not in visible_ids:
        raise PermissionError("client_out_of_scope")
    existing_row = database.execute(
        "select payload from learning_progress where record_id = ?", (client_id,)
    ).fetchone()
    progress = json.loads(existing_row["payload"]) if existing_row else {"clientId": client["id"]}
    integer_fields = ("lessonsDone", "tasksDone", "quranPages", "deeds", "week")
    for key in integer_fields:
        if key in payload:
            progress[key] = max(0, int(payload.get(key) or 0))
    if "step" in payload:
        progress["week"] = max(1, int(payload.get("step") or 1))
    progress["step"] = max(
        1,
        int(progress.get("step") or progress.get("week") or client.get("step") or client.get("week") or 1),
    )
    progress["week"] = progress["step"]
    progress.update(
        {
            "clientId": client["id"],
            "program": payload.get("program") or progress.get("program") or client.get("program"),
            "level": payload.get("level") or progress.get("level") or client.get("level"),
            "lastActivity": payload.get("lastActivity") or date.today().isoformat(),
            "retentionRisk": str(payload.get("retentionRisk") or progress.get("retentionRisk") or "low").lower(),
            "updatedAt": utc_now(),
        }
    )
    progress_score = int(payload.get("progress") or client.get("progress") or 0)
    client.update(
        {
            "progress": progress_score,
            "step": progress["step"],
            "week": progress.get("week", client.get("week", 1)),
            "tasksDone": progress.get("tasksDone", 0),
            "quranPages": progress.get("quranPages", 0),
            "deeds": progress.get("deeds", 0),
            "lastActivity": progress["lastActivity"],
        }
    )
    high_risk = progress["retentionRisk"] == "high" or progress_score < 35
    client["risk"] = high_risk
    upsert_record(database, "learning_progress", progress)
    upsert_record(database, "clients", client)
    alert_id = learning_alert_id(client["id"])
    if high_risk:
        alert = upsert_operational_alert(
            database,
            alert_record(
                alert_id,
                client,
                "Не занимается",
                "danger" if progress_score < 20 else "warning",
                f"{client['name']} · прогресс {progress_score}% · активность {progress['lastActivity']}",
                "Связаться, дать маленький шаг и вернуть в обучение",
                client.get("curator") or "Методолог",
                "learning.progress",
            ),
        )
    else:
        alert = resolve_operational_alert(
            database,
            alert_id,
            user["name"],
            "Активность восстановлена по данным обучения",
        )
    event = {
        "id": f"ev-progress-{client_id}-{secrets.token_hex(4)}",
        "clientId": client["id"],
        "type": "lesson.progress",
        "source": "crm",
        "value": progress_score,
        "createdAt": utc_now(),
    }
    upsert_record(database, "marketing_events", event)
    database.execute(
        "insert into integration_events (event_type, payload) values (?, ?)",
        (
            "lesson.progress",
            json.dumps(
                {"source": "crm", "progress": progress, "clientId": client["id"]},
                ensure_ascii=False,
            ),
        ),
    )
    return {"progress": progress, "client": client, "alert": alert}


def next_client_id(database: Database) -> int:
    ids = []
    for row in database.execute("select payload from clients").fetchall():
        try:
            ids.append(int(json.loads(row["payload"]).get("id", 0)))
        except (TypeError, ValueError, json.JSONDecodeError):
            continue
    return max(ids or [779999999]) + 1


def existing_client_id(database: Database, raw: dict) -> int | None:
    phone = str(raw.get("phone") or "").replace(" ", "").replace("-", "")
    username = str(raw.get("username") or "").strip().lower()
    telegram_id = str(raw.get("telegramId") or raw.get("telegram_id") or "").strip()
    website_client_id = str(raw.get("websiteClientId") or raw.get("website_client_id") or "").strip()
    if not phone and not username and not telegram_id and not website_client_id:
        return None
    for row in database.execute("select payload from clients").fetchall():
        try:
            client = json.loads(row["payload"])
        except json.JSONDecodeError:
            continue
        saved_phone = str(client.get("phone") or "").replace(" ", "").replace("-", "")
        saved_username = str(client.get("username") or "").strip().lower()
        saved_telegram = str(client.get("telegramId") or "").strip()
        saved_website = str(client.get("websiteClientId") or "").strip()
        if phone and phone == saved_phone:
            return int(client["id"])
        if username and username == saved_username:
            return int(client["id"])
        if telegram_id and telegram_id == saved_telegram:
            return int(client["id"])
        if website_client_id and website_client_id == saved_website:
            return int(client["id"])
    return None


def client_bundle(database: Database, raw: dict) -> dict:
    client_id = int(raw.get("id") or existing_client_id(database, raw) or next_client_id(database))
    paid = float(raw.get("paid") or 0)
    learning_step = max(1, int(raw.get("step") or raw.get("week") or 1))
    today = date.today().isoformat()
    created_at = raw.get("createdAt") or raw.get("created_at") or raw.get("created") or today
    client = {
        "id": client_id,
        "name": str(raw.get("name") or "").strip(),
        "gender": raw.get("gender") or "Не указан",
        "phone": raw.get("phone") or "",
        "username": raw.get("username") or "",
        "telegramId": raw.get("telegramId") or raw.get("telegram_id") or "",
        "websiteClientId": raw.get("websiteClientId") or raw.get("website_client_id") or "",
        "ymClientId": raw.get("ymClientId") or raw.get("ym_client_id") or "",
        "source": raw.get("source") or "CRM",
        "utmCampaign": raw.get("utmCampaign") or "",
        "referralCode": raw.get("referralCode") or f"IQB-{client_id}",
        "referredBy": raw.get("referredBy") or "",
        "program": raw.get("program") or "IQ Barakah Старт",
        "level": raw.get("level") if raw.get("level") in ("I", "II", "III") else "I",
        "step": learning_step,
        "week": learning_step,
        "paid": paid,
        "status": raw.get("status") or "Активен",
        "curator": raw.get("curator") or "Рашид",
        "stage": raw.get("stage") or ("Оплачен" if paid > 0 else "Новый лид"),
        "progress": int(raw.get("progress") or 0),
        "risk": bool(raw.get("risk", False)),
        "tasksDone": int(raw.get("tasksDone") or 0),
        "quranPages": int(raw.get("quranPages") or 0),
        "deeds": int(raw.get("deeds") or 0),
        "nextAction": raw.get("nextAction") or "Связаться и определить следующий шаг",
        "created": created_at,
        "createdAt": created_at,
        "lastActivity": raw.get("lastActivity") or today,
        "paymentDue": raw.get("paymentDue") or "",
        "lifetimeValue": float(raw.get("lifetimeValue") or paid),
    }
    if not client["name"]:
        raise ValueError("client_name_required")

    lead = {
        "id": f"lead-{client_id}",
        "clientId": client_id,
        "source": client["source"],
        "utmSource": str(client["source"]).lower(),
        "utmMedium": raw.get("utmMedium") or "manual",
        "utmCampaign": client["utmCampaign"],
        "ymClientId": client["ymClientId"],
        "firstTouch": client["created"],
        "page": raw.get("page") or "/crm",
        "status": client["stage"],
    }
    progress = {
        "clientId": client_id,
        "program": client["program"],
        "level": client["level"],
        "step": client["step"],
        "week": client["week"],
        "lessonsDone": int(raw.get("lessonsDone") or 0),
        "tasksDone": client["tasksDone"],
        "quranPages": client["quranPages"],
        "deeds": client["deeds"],
        "lastActivity": client["lastActivity"],
        "retentionRisk": "high" if client["risk"] else "low",
    }
    payment = None
    if paid > 0:
        payment = {
            "id": f"pay-{client_id}",
            "clientId": client_id,
            "amount": paid,
            "status": "paid" if client["stage"] == "Оплачен" else "pending",
            "provider": raw.get("provider") or "manual",
            "invoiceId": raw.get("invoiceId") or f"manual-{client_id}",
            "paidAt": raw.get("paidAt") or (today if client["stage"] == "Оплачен" else ""),
            "dueAt": client["paymentDue"],
        }
    return {"client": client, "lead": lead, "progress": progress, "payment": payment}


def save_client_bundle(database: Database, bundle: dict) -> None:
    upsert_record(database, "clients", bundle["client"])
    upsert_record(database, "leads", bundle["lead"])
    upsert_record(database, "learning_progress", bundle["progress"])
    if bundle.get("payment"):
        upsert_record(database, "payments", bundle["payment"])


class CRMHandler(SimpleHTTPRequestHandler):
    server_version = "IQBarakahCRM/0.2"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def send_json(
        self,
        payload: object,
        status: int = HTTPStatus.OK,
        headers: dict[str, str] | None = None,
    ) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        for key, value in (headers or {}).items():
            self.send_header(key, value)
        self.end_headers()
        self.wfile.write(body)

    def cors_origin(self) -> str | None:
        origin = self.headers.get("Origin")
        if origin in ALLOWED_ORIGINS:
            return origin
        return None

    def read_json(self) -> dict:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError as error:
            raise json.JSONDecodeError("invalid_content_length", "", 0) from error
        if not length:
            return {}
        if length > MAX_JSON_BODY_BYTES:
            raise PayloadTooLargeError("json_body_too_large")
        return json.loads(self.rfile.read(length).decode("utf-8"))

    def current_user(self) -> dict | None:
        token = cookie_value(self.headers.get("Cookie", ""), "iqb_crm_session")
        with connect() as database:
            row = session_user(database, token)
        return public_user(row) if row else None

    def client_key(self) -> str:
        if TRUST_PROXY:
            forwarded = self.headers.get("X-Forwarded-For", "")
            if forwarded:
                return forwarded.split(",", 1)[0].strip()
        return self.client_address[0]

    def require_user(self, permission: str | None = None) -> dict | None:
        user = self.current_user()
        if not user:
            self.send_json({"error": "authentication_required"}, HTTPStatus.UNAUTHORIZED)
            return None
        if permission and permission not in ROLE_PERMISSIONS.get(user["role"], set()):
            self.send_json(
                {"error": "permission_denied", "permission": permission},
                HTTPStatus.FORBIDDEN,
            )
            return None
        return user

    def bridge_user(self) -> dict | None:
        provided = self.headers.get("X-CRM-Bridge-Token", "").strip()
        if not BRIDGE_TOKEN or not provided:
            return None
        if not hmac.compare_digest(provided, BRIDGE_TOKEN):
            return None
        return {"id": "bridge-worker", "name": "CRM bridge", "role": "bridge"}

    def require_notification_access(self, *, bridge_allowed: bool = False) -> dict | None:
        if bridge_allowed:
            bridge = self.bridge_user()
            if bridge:
                return bridge
        return self.require_user("integrations.read")

    def session_cookie(self, token: str, max_age: int) -> str:
        secure = self.headers.get("X-Forwarded-Proto", "").lower() == "https"
        flags = [
            f"iqb_crm_session={token}",
            "Path=/",
            "HttpOnly",
            "SameSite=Strict",
            f"Max-Age={max_age}",
        ]
        if secure:
            flags.append("Secure")
        return "; ".join(flags)

    def public_base_url(self) -> str:
        configured = os.environ.get("CRM_PUBLIC_URL", "").strip().rstrip("/")
        if configured:
            return configured
        protocol = self.headers.get("X-Forwarded-Proto", "http").split(",", 1)[0]
        host = self.headers.get("Host", f"127.0.0.1:{self.server.server_port}")
        return f"{protocol}://{host}"

    def access_url(self, mode: str, token: str) -> str:
        return f"{self.public_base_url()}/?{mode}={quote(token)}"

    def record_audit(
        self,
        database: Database,
        user: dict,
        action: str,
        entity_type: str,
        entity_id: str,
        detail: str,
    ) -> None:
        row = {
            "id": f"audit-{datetime.now(timezone.utc).timestamp()}-{secrets.token_hex(3)}",
            "actor": user["name"],
            "actorId": user["id"],
            "role": user["role"],
            "action": action,
            "entityType": entity_type,
            "entityId": entity_id,
            "detail": detail,
            "createdAt": utc_now(),
        }
        upsert_record(database, "audit_log", row)

    def do_GET(self) -> None:
        parsed_url = urlparse(self.path)
        path = parsed_url.path
        if path.startswith("/data/") or "/." in path:
            self.send_error(HTTPStatus.NOT_FOUND)
            return
        if path == "/api/health":
            self.send_json(
                {
                    "status": "ok",
                    "service": "iq-barakah-crm",
                    "database": database_label(),
                    "environment": CRM_ENV,
                    "demoBootstrap": DEMO_BOOTSTRAP_ENABLED,
                }
            )
            return
        if path == "/api/ready":
            issues = production_issues()
            warnings = production_warnings()
            try:
                with connect() as database:
                    database.execute("select 1 as ready").fetchone()
            except Exception as error:
                issues.append(f"database unavailable: {type(error).__name__}")
            self.send_json(
                {
                    "status": "ready" if not issues else "not_ready",
                    "service": "iq-barakah-crm",
                    "database": database_label(),
                    "environment": CRM_ENV,
                    "issues": issues,
                    "warnings": warnings,
                },
                HTTPStatus.OK if not issues else HTTPStatus.SERVICE_UNAVAILABLE,
            )
            return
        if path == "/api/me":
            user = self.require_user()
            if user:
                self.send_json({"user": user})
            return
        if path == "/api/state":
            user = self.require_user("state.read")
            if not user:
                return
            with connect() as database:
                state = scoped_state(database, user)
            self.send_json(state)
            return
        if path == "/api/clients":
            user = self.require_user("clients.read")
            if not user:
                return
            with connect() as database:
                self.send_json(visible_clients(read_collection(database, "clients"), user))
            return
        if path == "/api/tasks":
            user = self.require_user("tasks.read")
            if not user:
                return
            with connect() as database:
                self.send_json(scoped_state(database, user)["tasks"])
            return
        if path.startswith("/api/progress/"):
            user = self.require_user("clients.read")
            if not user:
                return
            client_id = path.rsplit("/", 1)[-1]
            with connect() as database:
                visible_ids = {
                    str(client.get("id"))
                    for client in visible_clients(
                        read_collection(database, "clients"), user
                    )
                }
                if client_id not in visible_ids:
                    self.send_json(
                        {"error": "progress_not_found"}, HTTPStatus.NOT_FOUND
                    )
                    return
                row = database.execute(
                    "select payload from learning_progress where record_id = ?",
                    (client_id,),
                ).fetchone()
            if not row:
                self.send_json({"error": "progress_not_found"}, HTTPStatus.NOT_FOUND)
                return
            self.send_json(json.loads(row["payload"]))
            return
        if path == "/api/alerts":
            user = self.require_user("state.read")
            if not user:
                return
            query = parse_qs(parsed_url.query)
            status_filter = str(query.get("status", ["active"])[0]).strip().lower()
            sla_filter = str(query.get("sla", [""])[0]).strip().lower()
            severity_filter = str(query.get("severity", [""])[0]).strip().lower()
            owner_filter = str(query.get("owner", [""])[0]).strip().lower()
            search = str(query.get("q", [""])[0]).strip().lower()
            if status_filter not in {"active", "resolved", "all"}:
                self.send_json({"error": "invalid_alert_status"}, HTTPStatus.BAD_REQUEST)
                return
            if sla_filter and sla_filter not in {"ok", "due_soon", "breached", "met"}:
                self.send_json({"error": "invalid_alert_sla"}, HTTPStatus.BAD_REQUEST)
                return
            with connect() as database:
                alerts = scoped_state(database, user)["alerts"]
            if status_filter == "active":
                alerts = [
                    alert for alert in alerts if alert.get("status") != "resolved"
                ]
            elif status_filter == "resolved":
                alerts = [
                    alert for alert in alerts if alert.get("status") == "resolved"
                ]
            if severity_filter:
                alerts = [
                    alert
                    for alert in alerts
                    if str(alert.get("severity", "")).lower() == severity_filter
                ]
            if owner_filter:
                alerts = [
                    alert
                    for alert in alerts
                    if owner_filter in str(alert.get("owner", "")).lower()
                ]
            if search:
                alerts = [
                    alert
                    for alert in alerts
                    if search
                    in " ".join(
                        str(alert.get(key, ""))
                        for key in ("type", "text", "action", "resolution")
                    ).lower()
                ]
            alerts = [decorate_alert(alert) for alert in alerts]
            if sla_filter:
                alerts = [
                    alert for alert in alerts if alert.get("slaStatus") == sla_filter
                ]
            self.send_json(alerts)
            return
        if path == "/api/users":
            user = self.require_user("users.manage")
            if not user:
                return
            with connect() as database:
                rows = database.execute(
                    """
                    select user_id, login, display_name, role, is_active, created_at
                    from crm_users
                    order by created_at, display_name
                    """
                ).fetchall()
            self.send_json(
                [
                    {
                        "id": row["user_id"],
                        "login": row["login"],
                        "name": row["display_name"],
                        "role": row["role"],
                        "active": bool(row["is_active"]),
                        "createdAt": str(row["created_at"]),
                    }
                    for row in rows
                ]
            )
            return
        if path == "/api/integrations":
            user = self.require_user("integrations.read")
            if not user:
                return
            with connect() as database:
                self.send_json(integration_snapshot(database))
            return
        if path == "/api/admin/db/schema":
            user = self.require_user("audit.read")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            with connect() as database:
                self.send_json(
                    {
                        "database": database_label(),
                        "tables": table_schema(database, ["payments", "bot_payments"]),
                    }
                )
            return
        if path == "/api/admin/static/assets":
            user = self.require_user("audit.read")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            self.send_json(static_asset_manifest())
            return
        if path == "/api/admin/access/summary":
            user = self.require_user("audit.read")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            with connect() as database:
                self.send_json(access_admin_summary(database))
            return
        if path == "/api/admin/access/sessions":
            user = self.require_user("audit.read")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            with connect() as database:
                self.send_json(access_session_summary(database))
            return
        if path == "/api/admin/integrations/diagnostics":
            user = self.require_user("audit.read")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            with connect() as database:
                self.send_json(integration_admin_diagnostics(database))
            return
        if path == "/api/admin/notifications/accountability":
            user = self.require_user("integrations.read")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            with connect() as database:
                self.send_json(notification_outbox_accountability(database))
            return
        if path == "/api/admin/finance/collections":
            user = self.require_user("finance.read")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            with connect() as database:
                self.send_json(finance_collections_summary(database))
            return
        if path == "/api/admin/tasks/accountability":
            user = self.require_user("tasks.read")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            with connect() as database:
                self.send_json(task_accountability_summary(database))
            return
        if path == "/api/admin/team/accountability":
            user = self.require_user("tasks.read")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            with connect() as database:
                self.send_json(team_accountability_summary(database))
            return
        if path == "/api/admin/clients/follow-up":
            user = self.require_user("clients.read")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            with connect() as database:
                self.send_json(client_follow_up_summary(database))
            return
        if path == "/api/admin/learning/progress":
            user = self.require_user("clients.progress")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            with connect() as database:
                self.send_json(learning_progress_accountability_summary(database))
            return
        if path == "/api/admin/sales/pipeline":
            user = self.require_user("clients.read")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            with connect() as database:
                self.send_json(sales_pipeline_summary(database))
            return
        if path == "/api/admin/referrals/accountability":
            user = self.require_user("clients.read")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            with connect() as database:
                self.send_json(referral_accountability_summary(database))
            return
        if path == "/api/admin/data/quality":
            user = self.require_user("audit.read")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            with connect() as database:
                self.send_json(data_quality_summary(database))
            return
        if path == "/api/admin/ai/accountability":
            user = self.require_user("audit.read")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            with connect() as database:
                self.send_json(ai_accountability_summary(database))
            return
        if path == "/api/marketing/attribution":
            user = self.require_user("integrations.read")
            if not user:
                return
            with connect() as database:
                self.send_json(marketing_attribution(database, user))
            return
        if path == "/api/marketing/channels":
            user = self.require_user("integrations.read")
            if not user:
                return
            with connect() as database:
                self.send_json(marketing_channels(database, user))
            return
        if path == "/api/marketing/yandex":
            user = self.require_user("integrations.read")
            if not user:
                return
            with connect() as database:
                self.send_json(yandex_metrica_report(database, user))
            return
        if path == "/api/finance/report":
            user = self.require_user("finance.read")
            if not user:
                return
            with connect() as database:
                self.send_json(finance_report(database, user))
            return
        if path == "/api/budgets":
            user = self.require_user("finance.read")
            if not user:
                return
            with connect() as database:
                self.send_json(scoped_state(database, user)["budgets"])
            return
        if path == "/api/referrals/summary":
            user = self.require_user("integrations.read")
            if not user:
                return
            with connect() as database:
                self.send_json(referral_summary(database, user))
            return
        if path == "/api/referrals/me":
            user = self.require_user("clients.read")
            if not user:
                return
            query = parse_qs(parsed_url.query)
            requested_client_id = str(query.get("client_id", [""])[0]).strip()
            with connect() as database:
                card = referral_me(database, user, requested_client_id)
            if not card:
                self.send_json({"error": "referral_client_not_found"}, HTTPStatus.NOT_FOUND)
                return
            self.send_json(card)
            return
        if path.startswith("/api/referrals/"):
            user = self.require_user("clients.read")
            if not user:
                return
            client_id = path.rsplit("/", 1)[-1]
            with connect() as database:
                card = referral_card(database, user, client_id)
            if not card:
                self.send_json({"error": "referral_client_not_found"}, HTTPStatus.NOT_FOUND)
                return
            self.send_json(card)
            return
        if path == "/api/notifications/outbox":
            user = self.require_notification_access(bridge_allowed=True)
            if not user:
                return
            query = parse_qs(parsed_url.query)
            status_filter = str(query.get("status", ["pending"])[0]).strip().lower()
            if status_filter not in {"pending", "sent", "failed", "cancelled", "all"}:
                self.send_json(
                    {"error": "invalid_notification_status"},
                    HTTPStatus.BAD_REQUEST,
                )
                return
            with connect() as database:
                rows = read_collection(database, "notification_outbox")
            if status_filter != "all":
                rows = [
                    row for row in rows if str(row.get("status", "")).lower() == status_filter
                ]
            self.send_json(rows)
            return
        super().do_GET()

    def end_headers(self) -> None:
        origin = self.cors_origin()
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("X-Frame-Options", "SAMEORIGIN")
        self.send_header("Referrer-Policy", "same-origin")
        self.send_header("Content-Security-Policy", content_security_policy())
        if urlparse(self.path).path == "/crm-bridge.js":
            self.send_header("Cache-Control", "no-cache, max-age=0")
        super().end_headers()

    def do_OPTIONS(self) -> None:
        if not self.cors_origin():
            self.send_error(HTTPStatus.FORBIDDEN)
            return
        self.send_response(HTTPStatus.NO_CONTENT)
        self.end_headers()

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        try:
            payload = self.read_json()
        except PayloadTooLargeError:
            self.send_json({"error": "json_body_too_large"}, HTTPStatus.REQUEST_ENTITY_TOO_LARGE)
            return
        except (json.JSONDecodeError, UnicodeDecodeError):
            self.send_json({"error": "invalid_json"}, HTTPStatus.BAD_REQUEST)
            return

        if path == "/api/auth/diagnose-login":
            if not login_diagnostics_enabled():
                self.send_json({"error": "not_found"}, HTTPStatus.NOT_FOUND)
                return
            login = str(payload.get("login") or "").strip().lower()
            password = str(payload.get("password") or "")
            retry_after = login_retry_after(self.client_key())
            with connect() as database:
                diagnostics = owner_login_diagnostics(database, login, password)
            diagnostics["rateLimited"] = bool(retry_after)
            diagnostics["retryAfter"] = retry_after
            self.send_json(diagnostics)
            return

        if path == "/api/auth/login":
            login = str(payload.get("login") or "").strip().lower()
            password = str(payload.get("password") or "")
            owner_env_match = owner_env_password_matches(login, password)
            client_key = self.client_key()
            retry_after = login_retry_after(client_key)
            if retry_after and not owner_env_match:
                self.send_json(
                    {"error": "too_many_login_attempts", "retryAfter": retry_after},
                    HTTPStatus.TOO_MANY_REQUESTS,
                    headers={"Retry-After": str(retry_after)},
                )
                return
            with connect() as database:
                row = database.execute(
                    "select * from crm_users where lower(login) = ? and is_active = 1",
                    (login,),
                ).fetchone()
                if owner_env_match and (
                    not row or not verify_password(password, row["password_hash"])
                ):
                    row = sync_owner_from_env(database)
                if not row or not verify_password(password, row["password_hash"]):
                    record_login_failure(client_key)
                    self.send_json({"error": "invalid_credentials"}, HTTPStatus.UNAUTHORIZED)
                    return
                clear_login_failures(client_key)
                token = secrets.token_urlsafe(32)
                expires = datetime.now(timezone.utc) + timedelta(hours=SESSION_TTL_HOURS)
                database.execute(
                    "insert into crm_sessions (token_hash, user_id, expires_at) values (?, ?, ?)",
                    (
                        hashlib.sha256(token.encode("utf-8")).hexdigest(),
                        row["user_id"],
                        expires.isoformat(),
                    ),
                )
                user = public_user(row)
                self.record_audit(
                    database,
                    user,
                    "Вход в CRM",
                    "session",
                    row["user_id"],
                    f"Роль: {row['role']}",
                )
            self.send_json(
                {"user": user, "expiresAt": expires.isoformat()},
                headers={
                    "Set-Cookie": self.session_cookie(
                        token, SESSION_TTL_HOURS * 60 * 60
                    )
                },
            )
            return

        if path == "/api/auth/logout":
            token = cookie_value(self.headers.get("Cookie", ""), "iqb_crm_session")
            if token:
                with connect() as database:
                    database.execute(
                        "delete from crm_sessions where token_hash = ?",
                        (hashlib.sha256(token.encode("utf-8")).hexdigest(),),
                    )
            self.send_json(
                {"status": "signed_out"},
                headers={"Set-Cookie": self.session_cookie("", 0)},
            )
            return

        if path == "/api/auth/accept-invite":
            token = str(payload.get("token") or "")
            password = str(payload.get("password") or "")
            if len(password) < 10:
                self.send_json({"error": "password_too_short"}, HTTPStatus.BAD_REQUEST)
                return
            with connect() as database:
                row = consume_access_token(database, token, "invite")
                if not row:
                    self.send_json({"error": "invalid_or_expired_token"}, HTTPStatus.BAD_REQUEST)
                    return
                database.execute(
                    """
                    update crm_users
                    set password_hash = ?, is_active = 1
                    where user_id = ?
                    """,
                    (password_hash(password), row["user_id"]),
                )
                database.execute(
                    "delete from crm_sessions where user_id = ?", (row["user_id"],)
                )
                self.record_audit(
                    database,
                    {"id": "system", "name": "CRM", "role": "system"},
                    "Принято приглашение",
                    "user",
                    row["user_id"],
                    f"{row['display_name']} · {row['role']}",
                )
            self.send_json({"status": "password_set"})
            return

        if path == "/api/auth/reset-password":
            token = str(payload.get("token") or "")
            password = str(payload.get("password") or "")
            if len(password) < 10:
                self.send_json({"error": "password_too_short"}, HTTPStatus.BAD_REQUEST)
                return
            with connect() as database:
                row = consume_access_token(database, token, "password_reset")
                if not row:
                    self.send_json({"error": "invalid_or_expired_token"}, HTTPStatus.BAD_REQUEST)
                    return
                database.execute(
                    "update crm_users set password_hash = ? where user_id = ?",
                    (password_hash(password), row["user_id"]),
                )
                database.execute(
                    "delete from crm_sessions where user_id = ?", (row["user_id"],)
                )
                self.record_audit(
                    database,
                    {"id": "system", "name": "CRM", "role": "system"},
                    "Пароль изменён по ссылке",
                    "user",
                    row["user_id"],
                    row["display_name"],
                )
            self.send_json({"status": "password_set"})
            return

        if path == "/api/users":
            user = self.require_user("users.manage")
            if not user:
                return
            login = str(payload.get("login") or "").strip().lower()
            display_name = str(payload.get("name") or "").strip()
            role = str(payload.get("role") or "").strip()
            password = str(payload.get("password") or "")
            invite = bool(payload.get("invite"))
            if not login or not display_name:
                self.send_json({"error": "login_and_name_required"}, HTTPStatus.BAD_REQUEST)
                return
            if role not in ROLE_PERMISSIONS:
                self.send_json({"error": "invalid_role"}, HTTPStatus.BAD_REQUEST)
                return
            if not invite and len(password) < 10:
                self.send_json({"error": "password_too_short"}, HTTPStatus.BAD_REQUEST)
                return
            user_id = f"{role}-{secrets.token_hex(6)}"
            invitation: dict[str, str] | None = None
            try:
                with connect() as database:
                    database.execute(
                        """
                        insert into crm_users
                          (user_id, login, display_name, role, password_hash, is_active)
                        values (?, ?, ?, ?, ?, 1)
                        """,
                        (
                            user_id,
                            login,
                            display_name,
                            role,
                            password_hash(password or secrets.token_urlsafe(18)),
                        ),
                    )
                    if invite:
                        database.execute(
                            "update crm_users set is_active = 0 where user_id = ?",
                            (user_id,),
                        )
                        token, expires_at = create_access_token(database, user_id, "invite")
                        invitation = {
                            "url": self.access_url("invite", token),
                            "expiresAt": expires_at,
                        }
                    self.record_audit(
                        database,
                        user,
                        "Создано приглашение" if invite else "Создан сотрудник",
                        "user",
                        user_id,
                        f"{display_name} · {role}",
                    )
            except Exception as error:
                if "unique" in str(error).lower() or "duplicate" in str(error).lower():
                    self.send_json({"error": "login_already_exists"}, HTTPStatus.CONFLICT)
                    return
                raise
            self.send_json(
                {
                    "id": user_id,
                    "login": login,
                    "name": display_name,
                    "role": role,
                    "active": not invite,
                    "invitation": invitation,
                },
                HTTPStatus.CREATED,
            )
            return

        if path.startswith("/api/users/") and path.endswith("/reset-link"):
            user = self.require_user("users.manage")
            if not user:
                return
            user_id = path.split("/")[-2]
            with connect() as database:
                row = database.execute(
                    "select * from crm_users where user_id = ?", (user_id,)
                ).fetchone()
                if not row:
                    self.send_json({"error": "user_not_found"}, HTTPStatus.NOT_FOUND)
                    return
                token, expires_at = create_access_token(
                    database, user_id, "password_reset", ttl_hours=24
                )
                database.execute(
                    "delete from crm_sessions where user_id = ?", (user_id,)
                )
                self.record_audit(
                    database,
                    user,
                    "Создана ссылка сброса пароля",
                    "user",
                    user_id,
                    row["display_name"],
                )
            self.send_json(
                {
                    "url": self.access_url("reset", token),
                    "expiresAt": expires_at,
                }
            )
            return

        if path == "/api/clients":
            user = self.require_user("clients.write")
            if not user:
                return
            try:
                with connect() as database:
                    bundle = client_bundle(database, payload)
                    save_client_bundle(database, bundle)
                    self.record_audit(
                        database,
                        user,
                        "Создан клиент",
                        "client",
                        str(bundle["client"]["id"]),
                        bundle["client"]["name"],
                    )
            except (TypeError, ValueError) as error:
                self.send_json({"error": str(error)}, HTTPStatus.BAD_REQUEST)
                return
            self.send_json(bundle, HTTPStatus.CREATED)
            return

        if path == "/api/clients/import":
            user = self.require_user("clients.import")
            if not user:
                return
            rows = payload.get("clients")
            if not isinstance(rows, list):
                self.send_json({"error": "clients_array_required"}, HTTPStatus.BAD_REQUEST)
                return
            imported = []
            errors = []
            with connect() as database:
                for index, row in enumerate(rows):
                    try:
                        bundle = client_bundle(database, row)
                        save_client_bundle(database, bundle)
                        imported.append(bundle["client"])
                    except (TypeError, ValueError) as error:
                        errors.append({"row": index + 2, "error": str(error)})
                self.record_audit(
                    database,
                    user,
                    "Импорт клиентов",
                    "client",
                    "bulk",
                    f"Импортировано: {len(imported)}, ошибок: {len(errors)}",
                )
            self.send_json(
                {"imported": imported, "errors": errors},
                HTTPStatus.CREATED if imported else HTTPStatus.BAD_REQUEST,
            )
            return

        if path == "/api/payments/invoice":
            user = self.require_user("clients.write")
            if not user:
                return
            if user["role"] not in ("owner", "sales"):
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            try:
                with connect() as database:
                    result = create_invoice_record(database, user, payload)
                    self.record_audit(
                        database,
                        user,
                        "Создан счёт на оплату",
                        "payment",
                        str(result["payment"]["id"]),
                        (
                            f"{result['client'].get('name', 'Клиент')} · "
                            f"{result['payment']['amount']:.0f} {result['payment']['currency']}"
                        ),
                    )
            except PermissionError:
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            except (TypeError, ValueError) as error:
                self.send_json({"error": str(error)}, HTTPStatus.BAD_REQUEST)
                return
            except RuntimeError as error:
                self.send_json({"error": str(error)}, HTTPStatus.BAD_GATEWAY)
                return
            self.send_json(result, HTTPStatus.CREATED)
            return

        if path == "/api/payments/sync-yookassa":
            user = self.require_user("clients.write")
            if not user:
                return
            if user["role"] not in ("owner", "sales"):
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            try:
                with connect() as database:
                    result = sync_yookassa_payments(database, user, payload)
                    self.record_audit(
                        database,
                        user,
                        "Сверка статусов ЮKassa",
                        "payment",
                        str(payload.get("invoiceId") or payload.get("clientId") or "batch"),
                        f"Проверено: {result['checked']}, оплачено: {result['paid']}",
                    )
            except PermissionError:
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            except ValueError as error:
                self.send_json({"error": str(error)}, HTTPStatus.BAD_REQUEST)
                return
            except RuntimeError as error:
                self.send_json({"error": str(error)}, HTTPStatus.BAD_GATEWAY)
                return
            self.send_json(result)
            return

        if path == "/api/sales/telegram/outbox":
            user = self.require_user("clients.write")
            if not user:
                return
            if user["role"] not in ("owner", "sales"):
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            try:
                with connect() as database:
                    result = queue_ai_sales_telegram_message(database, user, payload)
                    notification = result["notification"]
                    self.record_audit(
                        database,
                        user,
                        "AI-продажник поставил Telegram-сообщение",
                        "notification",
                        str(notification["id"]),
                        (
                            f"{notification.get('targetName', 'Клиент')} · "
                            f"{notification.get('aiActionType', 'sales_message')}"
                        ),
                    )
            except LookupError as error:
                self.send_json({"error": str(error)}, HTTPStatus.NOT_FOUND)
                return
            except ValueError as error:
                self.send_json({"error": str(error)}, HTTPStatus.BAD_REQUEST)
                return
            self.send_json(result, HTTPStatus.CREATED if result["created"] else HTTPStatus.OK)
            return

        if path.startswith("/api/alerts/") and path.endswith("/resolve"):
            user = self.require_user("actions.write")
            if not user:
                return
            alert_id = path.split("/")[-2]
            with connect() as database:
                visible_alert_ids = {
                    str(alert.get("id"))
                    for alert in scoped_state(database, user)["alerts"]
                }
                if alert_id not in visible_alert_ids:
                    self.send_json({"error": "alert_not_found"}, HTTPStatus.NOT_FOUND)
                    return
                row = database.execute(
                    "select payload from alerts where record_id = ?", (alert_id,)
                ).fetchone()
                if not row:
                    self.send_json({"error": "alert_not_found"}, HTTPStatus.NOT_FOUND)
                    return
                alert = json.loads(row["payload"])
                alert.update(
                    {
                        "status": "resolved",
                        "resolvedAt": utc_now(),
                        "resolvedBy": user["name"],
                        "resolution": str(payload.get("resolution") or "Отработано"),
                    }
                )
                upsert_record(database, "alerts", alert)
                self.record_audit(
                    database,
                    user,
                    "Закрыто уведомление",
                    "alert",
                    alert_id,
                    f"{alert.get('type', 'Уведомление')} · {alert['resolution']}",
                )
            self.send_json(alert)
            return

        if path == "/api/site/leads":
            context = payload.get("context") if isinstance(payload.get("context"), dict) else {}
            fields = payload.get("payload") if isinstance(payload.get("payload"), dict) else {}
            incoming_event_type = str(payload.get("type") or "lead.submit").strip().lower()
            event_type = "cta.intent" if incoming_event_type == "lead.intent" else incoming_event_type
            utm_campaign = clean_attribution(context.get("utm_campaign"))
            utm_medium = clean_attribution(context.get("utm_medium"), "site")
            referred_by = clean_attribution(context.get("ref"))
            website_client_id = str(context.get("client_id") or fields.get("websiteClientId") or "").strip()
            ym_client_id = str(context.get("ym_client_id") or fields.get("ymClientId") or fields.get("ym_client_id") or "").strip()
            if not website_client_id:
                self.send_json({"error": "website_client_id_required"}, HTTPStatus.BAD_REQUEST)
                return
            phone = str(fields.get("phone") or fields.get("tel") or "").strip()
            username = str(fields.get("username") or fields.get("telegram") or "").strip()
            telegram_id = str(fields.get("telegram_id") or fields.get("telegramId") or "").strip()
            name = str(
                fields.get("name")
                or fields.get("fio")
                or fields.get("full_name")
                or fields.get("first_name")
                or username
                or (f"Заявка {phone[-4:]}" if phone else "")
                or f"Лид с сайта {website_client_id[-6:]}"
            ).strip()
            raw = {
                "name": name,
                "phone": phone,
                "username": username,
                "telegramId": telegram_id,
                "websiteClientId": website_client_id,
                "ymClientId": ym_client_id,
                "source": "Сайт",
                "utmCampaign": utm_campaign,
                "utmMedium": utm_medium,
                "referredBy": referred_by,
                "page": context.get("landing_page") or payload.get("page") or "/",
                "program": fields.get("program") or "IQ Barakah Старт",
                "stage": "Новый лид",
                "status": "Ожидает",
                "curator": "Продажи",
                "nextAction": "Связаться и квалифицировать заявку",
                "createdAt": payload.get("created_at") or payload.get("createdAt") or utc_now(),
            }
            event_key = re.sub(r"[^a-z0-9]+", "-", event_type).strip("-") or "event"
            event = {
                "id": f"site-{event_key}-{hashlib.sha256(website_client_id.encode('utf-8')).hexdigest()[:16]}",
                "clientId": "",
                "websiteClientId": website_client_id,
                "type": event_type,
                "source": "site",
                "utmCampaign": raw["utmCampaign"],
                "ymClientId": raw["ymClientId"],
                "ref": raw["referredBy"],
                "page": raw["page"],
                "createdAt": payload.get("created_at") or payload.get("createdAt") or utc_now(),
            }
            client_event_types = {"lead.submit", "contact.submit", "diagnostic.submit", "checkout.start"}
            has_direct_contact = bool(phone or username or telegram_id)
            if event_type not in client_event_types or not has_direct_contact:
                reason = "intent_only" if event_type not in client_event_types else "contact_required"
                tracked_payload = payload | {
                    "type": event_type,
                    "websiteClientId": website_client_id,
                }
                with connect() as database:
                    upsert_record(database, "marketing_events", event)
                    database.execute(
                        "insert into integration_events (event_type, payload) values (?, ?)",
                        (event_type, json.dumps(tracked_payload, ensure_ascii=False)),
                    )
                self.send_json(
                    {
                        "status": "tracked",
                        "created": False,
                        "reason": reason,
                        "event": event,
                    },
                    HTTPStatus.ACCEPTED,
                )
                return
            try:
                with connect() as database:
                    existing_id = existing_client_id(database, raw)
                    if existing_id:
                        existing_row = database.execute(
                            "select payload from clients where record_id = ?",
                            (str(existing_id),),
                        ).fetchone()
                        existing = json.loads(existing_row["payload"]) if existing_row else {}
                        raw["id"] = existing_id
                        for field in ("phone", "username", "telegramId", "ymClientId"):
                            if not raw.get(field) and existing.get(field):
                                raw[field] = existing[field]
                        if existing.get("name") and raw["name"].startswith("Лид с сайта"):
                            raw["name"] = existing["name"]
                        raw["createdAt"] = existing.get("createdAt") or existing.get("created") or raw["createdAt"]
                    bundle = client_bundle(database, raw)
                    save_client_bundle(database, bundle)
                    event["clientId"] = bundle["client"]["id"]
                    task = {
                        "id": f"task-site-lead-{bundle['client']['id']}",
                        "clientId": bundle["client"]["id"],
                        "client": bundle["client"]["name"],
                        "assignee": "Продажи",
                        "title": "Связаться с новым лидом",
                        "status": "todo",
                        "priority": "high",
                        "due": date.today().isoformat(),
                        "dueAt": date.today().isoformat(),
                        "source": "site.lead",
                        "detail": (
                            f"{raw['source']} · {raw['utmCampaign']} · "
                            f"{raw['page']} · {raw['phone'] or raw['username']}"
                        ),
                    }
                    upsert_record(database, "marketing_events", event)
                    upsert_record(database, "tasks", task)
                    database.execute(
                        "insert into integration_events (event_type, payload) values (?, ?)",
                        (
                            event["type"],
                            json.dumps(
                                payload
                                | {
                                    "type": event_type,
                                    "clientId": bundle["client"]["id"],
                                    "websiteClientId": website_client_id,
                                },
                                ensure_ascii=False,
                            ),
                        ),
                    )
                    self.record_audit(
                        database,
                        {"id": "site", "name": "Сайт IQ Barakah", "role": "integration"},
                        "Получена заявка с сайта",
                        "client",
                        str(bundle["client"]["id"]),
                        f"{bundle['client']['name']} · {raw['phone'] or raw['username']}",
                    )
            except (TypeError, ValueError) as error:
                self.send_json({"error": str(error)}, HTTPStatus.BAD_REQUEST)
                return
            self.send_json(
                {**bundle, "created": True, "task": task, "event": event},
                HTTPStatus.CREATED,
            )
            return

        if path == "/api/bootstrap":
            user = self.require_user("bootstrap.write")
            if not user:
                return
            with connect() as database:
                existing = database.execute(
                    "select count(*) as client_count from clients"
                ).fetchone()["client_count"]
                if not existing:
                    for frontend_key, table in COLLECTIONS.items():
                        replace_collection(database, table, payload.get(frontend_key, []))
            self.send_json({"status": "ready"}, HTTPStatus.CREATED)
            return

        if path == "/api/admin/backup":
            user = self.require_user("audit.read")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            with connect() as database:
                result = write_backup(database)
                self.record_audit(
                    database,
                    user,
                    "Создан backup CRM",
                    "backup",
                    result["file"],
                    f"{result['bytes']} bytes · {result['database']}",
                )
            self.send_json(result, HTTPStatus.CREATED)
            return

        if path == "/api/admin/sync/bot":
            user = self.require_user("audit.read")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            with connect() as database:
                result = sync_bot_records(database)
                self.record_audit(
                    database,
                    user,
                    "Синхронизирован Telegram bot",
                    "integration",
                    "telegram-bot",
                    f"clients={result.get('clients', 0)} payments={result.get('payments', 0)}",
                )
            self.send_json(result, HTTPStatus.CREATED)
            return

        if path == "/api/admin/access/sessions/revoke":
            user = self.require_user("audit.read")
            if not user:
                return
            if user["role"] != "owner":
                self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                return
            mode = str(payload.get("mode") or "").strip()
            target_user_id = str(payload.get("userId") or "").strip()
            with connect() as database:
                result = revoke_access_sessions(
                    database,
                    mode=mode,
                    actor_user_id=str(user["id"]),
                    target_user_id=target_user_id,
                )
                if result.get("error") == "invalid_revoke_mode":
                    self.send_json(result, HTTPStatus.BAD_REQUEST)
                    return
                if result.get("error") == "user_id_required":
                    self.send_json(result, HTTPStatus.BAD_REQUEST)
                    return
                if result.get("error") == "cannot_revoke_current_user_sessions":
                    self.send_json(result, HTTPStatus.BAD_REQUEST)
                    return
                if result.get("error") == "user_not_found":
                    self.send_json(result, HTTPStatus.NOT_FOUND)
                    return
                self.record_audit(
                    database,
                    user,
                    "Отозваны CRM-сессии",
                    "session",
                    result["target"]["userId"] or result["target"]["label"],
                    f"{result['target']['name']} · revoked={result['revokedSessions']}",
                )
            self.send_json(result, HTTPStatus.CREATED)
            return

        if path == "/api/tasks":
            user = self.require_user("tasks.write")
            if not user:
                return
            if user["role"] != "owner":
                payload["assignee"] = user["name"]
            payload = enrich_ai_task(payload)
            with connect() as database:
                upsert_record(database, "tasks", payload)
                alert = sync_task_alert(database, payload, user["name"])
                self.record_audit(
                    database,
                    user,
                    "Создана задача",
                    "task",
                    str(payload.get("id", "")),
                    str(payload.get("title", "")),
                )
            self.send_json({"task": payload, "alert": alert}, HTTPStatus.CREATED)
            return

        if path == "/api/actions":
            user = self.require_user("actions.write")
            if not user:
                return
            with connect() as database:
                for key, table in (
                    ("task", "tasks"),
                    ("alert", "alerts"),
                    ("audit", "audit_log"),
                ):
                    record = payload.get(key)
                    if record:
                        if key == "task" and user["role"] != "owner":
                            record["assignee"] = user["name"]
                        if key == "task":
                            record = enrich_ai_task(record)
                        upsert_record(database, table, record)
                self.record_audit(
                    database,
                    user,
                    "Создано AI-действие",
                    "action",
                    str(payload.get("task", {}).get("id", "")),
                    str(payload.get("task", {}).get("title", "AI action")),
                )
            self.send_json({"status": "created"}, HTTPStatus.CREATED)
            return

        if path == "/api/ai/recommendation":
            user = self.require_user("actions.write")
            if not user:
                return
            with connect() as database:
                recommendation = build_ai_recommendation(database, user, payload)
                if payload.get("create"):
                    for key, table in (
                        ("task", "tasks"),
                        ("alert", "alerts"),
                        ("audit", "audit_log"),
                    ):
                        upsert_record(database, table, recommendation[key])
                    self.record_audit(
                        database,
                        user,
                        "AI создал действие",
                        "task",
                        str(recommendation["task"].get("id", "")),
                        str(recommendation["task"].get("title", "")),
                    )
                    recommendation["created"] = True
            self.send_json(
                recommendation,
                HTTPStatus.CREATED if recommendation["created"] else HTTPStatus.OK,
            )
            return

        if path == "/api/progress":
            user = self.require_user("clients.progress")
            if not user:
                return
            try:
                with connect() as database:
                    result = save_learning_progress(database, user, payload)
                    self.record_audit(
                        database,
                        user,
                        "Обновлён прогресс обучения",
                        "client",
                        str(result["client"].get("id", "")),
                        (
                            f"{result['client'].get('name', 'Ученик')} · "
                            f"{result['client'].get('progress', 0)}%"
                        ),
                    )
            except PermissionError:
                self.send_json({"error": "client_out_of_scope"}, HTTPStatus.FORBIDDEN)
                return
            except (TypeError, ValueError) as error:
                self.send_json({"error": str(error)}, HTTPStatus.BAD_REQUEST)
                return
            self.send_json(result, HTTPStatus.CREATED)
            return

        if path == "/api/finance/check":
            user = self.require_user("finance.read")
            if not user:
                return
            reserve_floor = float(payload.get("reserveFloor") or 100000)
            with connect() as database:
                result = finance_cash_snapshot(database, reserve_floor)
                self.record_audit(
                    database,
                    user,
                    "Проверен резерв кассы",
                    "finance",
                    "cash-reserve",
                    f"Касса {result['paidCash']:.0f} / резерв {reserve_floor:.0f}",
                )
            self.send_json(result, HTTPStatus.CREATED)
            return

        if path.startswith("/api/notifications/outbox/") and path.endswith("/mark"):
            user = self.require_notification_access(bridge_allowed=True)
            if not user:
                return
            notification_key = path.split("/")[-2]
            status = str(payload.get("status") or "").strip().lower()
            if status not in {"sent", "failed", "cancelled"}:
                self.send_json(
                    {"error": "invalid_notification_status"},
                    HTTPStatus.BAD_REQUEST,
                )
                return
            with connect() as database:
                row = database.execute(
                    "select payload from notification_outbox where record_id = ?",
                    (notification_key,),
                ).fetchone()
                if not row:
                    self.send_json(
                        {"error": "notification_not_found"},
                        HTTPStatus.NOT_FOUND,
                    )
                    return
                notification = json.loads(row["payload"])
                notification.update(
                    {
                        "status": status,
                        "updatedAt": utc_now(),
                        "attempts": int(notification.get("attempts") or 0)
                        + (1 if status in {"sent", "failed"} else 0),
                        "providerMessageId": payload.get("providerMessageId")
                        or notification.get("providerMessageId", ""),
                        "error": payload.get("error") or "",
                    }
                )
                upsert_record(database, "notification_outbox", notification)
                self.record_audit(
                    database,
                    user,
                    "Обновлено Telegram-уведомление",
                    "notification",
                    notification_key,
                    status,
                )
            self.send_json(notification)
            return

        if path == "/api/webhooks/yookassa":
            try:
                event = verified_yookassa_event(payload)
            except ValueError as error:
                self.send_json({"error": str(error)}, HTTPStatus.BAD_REQUEST)
                return
            except (RuntimeError, URLError, TimeoutError, OSError):
                self.send_json(
                    {"error": "provider_verification_unavailable"},
                    HTTPStatus.SERVICE_UNAVAILABLE,
                )
                return
            with connect() as database:
                database.execute(
                    "insert into integration_events (event_type, payload) values (?, ?)",
                    (
                        event["event"],
                        json.dumps(
                            {
                                "source": "yookassa",
                                "event": event,
                                "payload": payload,
                            },
                            ensure_ascii=False,
                        ),
                    ),
                )
                result = apply_yookassa_payment(database, event)
                self.record_audit(
                    database,
                    {"id": "system", "name": "ЮKassa", "role": "integration"},
                    "Получена оплата ЮKassa" if event["paid"] else "Событие ЮKassa",
                    "payment",
                    str(result["payment"].get("id", "")),
                    f"{event['status']} · {event['amount']:.0f} {event['currency']}",
                )
            self.send_json(
                {
                    "status": "accepted",
                    "event": event["event"],
                    "payment": result["payment"],
                    "clientUpdated": bool(result["client"]),
                },
                HTTPStatus.ACCEPTED,
            )
            return

        if path == "/api/events":
            retry_after = public_event_retry_after(self.client_key(), path)
            if retry_after:
                self.send_json(
                    {"error": "public_event_rate_limited", "retryAfter": retry_after},
                    HTTPStatus.TOO_MANY_REQUESTS,
                    headers={"Retry-After": str(retry_after)},
                )
                return
            event_type = payload.get("type") or payload.get("event_type") or "unknown"
            with connect() as database:
                database.execute(
                    "insert into integration_events (event_type, payload) values (?, ?)",
                    (event_type, json.dumps(payload, ensure_ascii=False)),
                )
                upsert_record(
                    database,
                    "marketing_events",
                    normalize_integration_event(payload, event_type),
                )
            self.send_json({"status": "accepted"}, HTTPStatus.ACCEPTED)
            return

        if path == "/api/referrals/share-event":
            retry_after = public_event_retry_after(self.client_key(), path)
            if retry_after:
                self.send_json(
                    {"error": "public_event_rate_limited", "retryAfter": retry_after},
                    HTTPStatus.TOO_MANY_REQUESTS,
                    headers={"Retry-After": str(retry_after)},
                )
                return
            event = normalize_integration_event(payload, "referral.share")
            event["type"] = "referral.share"
            event["ref"] = event.get("ref") or payload.get("referralCode") or payload.get("ref") or ""
            with connect() as database:
                database.execute(
                    "insert into integration_events (event_type, payload) values (?, ?)",
                    (
                        "referral.share",
                        json.dumps(payload | {"source": "referral"}, ensure_ascii=False),
                    ),
                )
                upsert_record(database, "marketing_events", event)
            self.send_json({"status": "accepted", "event": event}, HTTPStatus.ACCEPTED)
            return

        if path == "/api/referrals/recalculate":
            user = self.require_user("finance.read")
            if not user:
                return
            with connect() as database:
                ledger = referral_ledger(database, user)
                summary = referral_summary(database, user)
                self.record_audit(
                    database,
                    user,
                    "Пересчитана реферальная ведомость",
                    "referral",
                    "ledger",
                    f"Строк: {len(ledger)}, выручка: {summary['totals']['revenue']:.0f}",
                )
            self.send_json({"summary": summary, "ledger": ledger}, HTTPStatus.CREATED)
            return

        self.send_json({"error": "not_found"}, HTTPStatus.NOT_FOUND)

    def do_PATCH(self) -> None:
        path = urlparse(self.path).path
        is_task = path.startswith("/api/tasks/")
        is_client = path.startswith("/api/clients/")
        is_user = path.startswith("/api/users/")
        is_budget = path.startswith("/api/budgets/")
        if not is_task and not is_client and not is_user and not is_budget:
            self.send_json({"error": "not_found"}, HTTPStatus.NOT_FOUND)
            return
        permission = (
            "users.manage"
            if is_user
            else "finance.read"
            if is_budget
            else "clients.write"
            if is_client
            else "tasks.write"
        )
        user = self.require_user(permission)
        if not user:
            return
        try:
            payload = self.read_json()
        except PayloadTooLargeError:
            self.send_json({"error": "json_body_too_large"}, HTTPStatus.REQUEST_ENTITY_TOO_LARGE)
            return
        except (json.JSONDecodeError, UnicodeDecodeError):
            self.send_json({"error": "invalid_json"}, HTTPStatus.BAD_REQUEST)
            return
        record_key = path.rsplit("/", 1)[-1]
        with connect() as database:
            if is_budget:
                if user["role"] != "owner":
                    self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                    return
                row = database.execute(
                    "select payload from budgets where record_id = ?", (record_key,)
                ).fetchone()
                if not row:
                    self.send_json({"error": "budget_not_found"}, HTTPStatus.NOT_FOUND)
                    return
                budget = json.loads(row["payload"])
                for key in ("limitPct", "hardLimitPct"):
                    if key in payload:
                        try:
                            value = float(payload[key])
                        except (TypeError, ValueError):
                            self.send_json(
                                {"error": f"invalid_{key}"},
                                HTTPStatus.BAD_REQUEST,
                            )
                            return
                        if value < 0 or value > 100:
                            self.send_json(
                                {"error": f"invalid_{key}"},
                                HTTPStatus.BAD_REQUEST,
                            )
                            return
                        budget[key] = value
                for key in ("category", "owner"):
                    if key in payload:
                        value = str(payload[key] or "").strip()
                        if not value:
                            self.send_json(
                                {"error": f"{key}_required"},
                                HTTPStatus.BAD_REQUEST,
                            )
                            return
                        budget[key] = value
                budget["updatedAt"] = utc_now()
                budget["updatedBy"] = user["name"]
                upsert_record(database, "budgets", budget)
                self.record_audit(
                    database,
                    user,
                    "Обновлён бюджет",
                    "budget",
                    record_key,
                    (
                        f"{budget.get('category', 'Бюджет')} · "
                        f"лимит {budget.get('limitPct', 0)}%"
                    ),
                )
                self.send_json(budget)
                return
            if is_user:
                row = database.execute(
                    "select * from crm_users where user_id = ?", (record_key,)
                ).fetchone()
                if not row:
                    self.send_json({"error": "user_not_found"}, HTTPStatus.NOT_FOUND)
                    return
                if record_key == user["id"] and payload.get("active") is False:
                    self.send_json(
                        {"error": "cannot_disable_current_user"},
                        HTTPStatus.BAD_REQUEST,
                    )
                    return
                updates = {
                    "display_name": str(
                        payload.get("name", row["display_name"])
                    ).strip(),
                    "role": str(payload.get("role", row["role"])).strip(),
                    "is_active": (
                        1 if payload.get("active", bool(row["is_active"])) else 0
                    ),
                }
                if not updates["display_name"]:
                    self.send_json({"error": "name_required"}, HTTPStatus.BAD_REQUEST)
                    return
                if updates["role"] not in ROLE_PERMISSIONS:
                    self.send_json({"error": "invalid_role"}, HTTPStatus.BAD_REQUEST)
                    return
                password = str(payload.get("password") or "")
                if password and len(password) < 10:
                    self.send_json({"error": "password_too_short"}, HTTPStatus.BAD_REQUEST)
                    return
                if password:
                    database.execute(
                        """
                        update crm_users
                        set display_name = ?, role = ?, is_active = ?, password_hash = ?
                        where user_id = ?
                        """,
                        (
                            updates["display_name"],
                            updates["role"],
                            updates["is_active"],
                            password_hash(password),
                            record_key,
                        ),
                    )
                else:
                    database.execute(
                        """
                        update crm_users
                        set display_name = ?, role = ?, is_active = ?
                        where user_id = ?
                        """,
                        (
                            updates["display_name"],
                            updates["role"],
                            updates["is_active"],
                            record_key,
                        ),
                    )
                if password or not updates["is_active"]:
                    database.execute(
                        "delete from crm_sessions where user_id = ?", (record_key,)
                    )
                self.record_audit(
                    database,
                    user,
                    "Изменён доступ сотрудника",
                    "user",
                    record_key,
                    (
                        f"{updates['display_name']} · {updates['role']} · "
                        f"{'активен' if updates['is_active'] else 'заблокирован'}"
                    ),
                )
                self.send_json(
                    {
                        "id": record_key,
                        "login": row["login"],
                        "name": updates["display_name"],
                        "role": updates["role"],
                        "active": bool(updates["is_active"]),
                    }
                )
                return
            if is_client:
                row = database.execute(
                    "select payload from clients where record_id = ?", (record_key,)
                ).fetchone()
                if not row:
                    self.send_json({"error": "client_not_found"}, HTTPStatus.NOT_FOUND)
                    return
                client = json.loads(row["payload"])
                if user["role"] != "owner" and user["role"] != "sales":
                    self.send_json({"error": "permission_denied"}, HTTPStatus.FORBIDDEN)
                    return
                if "step" in payload:
                    payload["week"] = payload["step"]
                elif "week" in payload:
                    payload["step"] = payload["week"]
                client.update(payload)
                try:
                    bundle = client_bundle(database, client)
                except (TypeError, ValueError) as error:
                    self.send_json({"error": str(error)}, HTTPStatus.BAD_REQUEST)
                    return
                save_client_bundle(database, bundle)
                self.record_audit(
                    database,
                    user,
                    "Обновлён клиент",
                    "client",
                    record_key,
                    bundle["client"]["name"],
                )
                self.send_json(bundle)
                return
            row = database.execute(
                "select payload from tasks where record_id = ?", (record_key,)
            ).fetchone()
            if not row:
                self.send_json({"error": "task_not_found"}, HTTPStatus.NOT_FOUND)
                return
            task = json.loads(row["payload"])
            if user["role"] != "owner" and task.get("assignee") != user["name"]:
                self.send_json({"error": "task_not_visible"}, HTTPStatus.FORBIDDEN)
                return
            previous_status = str(task.get("status") or "")
            result_in_payload = "result" in payload
            if result_in_payload:
                payload["result"] = str(payload.get("result") or "").strip()[:320]
                payload["resultAt"] = utc_now()
                payload["resultBy"] = user["name"]
            task.update(payload)
            task = enrich_ai_task(task)
            upsert_record(database, "tasks", task)
            alert = sync_task_alert(database, task, user["name"])
            current_status = str(task.get("status") or "")
            detail = str(task.get("title", ""))
            if "status" in payload and previous_status != current_status:
                detail = (
                    f"{task.get('title', '')} · статус: "
                    f"{previous_status or 'нет'} → {current_status or 'нет'}"
                )
            if result_in_payload:
                result = str(task.get("result") or "")
                detail = (
                    f"{task.get('title', '')} · результат: "
                    f"{result or 'очищен'}"
                )
            self.record_audit(
                database,
                user,
                "Обновлена задача",
                "task",
                record_key,
                detail,
            )
        self.send_json({"task": task, "alert": alert})

    def log_message(self, message_format: str, *args) -> None:
        print(f"[crm] {self.address_string()} - {message_format % args}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Run IQ Barakah CRM locally")
    parser.add_argument("--host", default=os.environ.get("CRM_HOST", "127.0.0.1"))
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", os.environ.get("CRM_PORT", "8765"))))
    args = parser.parse_args()

    validate_production_config()
    initialize_database()
    server = ThreadingHTTPServer((args.host, args.port), CRMHandler)
    print(f"IQ Barakah CRM: http://{args.host}:{args.port}/")
    print(f"SQLite: {DB_PATH}")
    if BOOTSTRAP_CREDENTIALS_PATH.exists():
        print(f"Initial access: {BOOTSTRAP_CREDENTIALS_PATH}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
