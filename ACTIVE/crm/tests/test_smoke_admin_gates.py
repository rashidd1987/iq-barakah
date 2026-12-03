#!/usr/bin/env python3
"""Unit tests for the no-secrets admin gate smoke helper."""

from __future__ import annotations

import importlib.util
import io
import json
import os
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest import mock


ROOT = Path(__file__).resolve().parents[1]
SCRIPT_PATH = ROOT / "scripts" / "smoke-admin-gates.py"


def load_smoke_module():
    spec = importlib.util.spec_from_file_location("smoke_admin_gates", SCRIPT_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError("Cannot load smoke-admin-gates.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class AdminGateSmokeTransportTest(unittest.TestCase):
    def test_failed_curl_fallback_is_reported_as_attempted_transport(self):
        smoke = load_smoke_module()
        with (
            mock.patch.object(smoke, "fetch", return_value={"error": "gaierror: dns", "transport": "urllib"}),
            mock.patch.object(
                smoke,
                "fetch_with_curl",
                return_value={"error": "curl: Could not resolve host", "transport": "curl"},
            ),
        ):
            result = smoke.fetch_with_retries(
                "https://crm.iq-barakah.ru/api/ready",
                timeout=1.0,
                retries=1,
                delay=0.0,
                allow_curl_fallback=True,
            )

        self.assertEqual(result["transport"], "urllib")
        self.assertEqual(result["attempted_transports"], ["urllib", "curl"])
        self.assertEqual(result["fallback_error"], "curl: Could not resolve host")

    def test_successful_curl_fallback_records_original_python_error(self):
        smoke = load_smoke_module()
        with (
            mock.patch.object(smoke, "fetch", return_value={"error": "TimeoutError: timeout", "transport": "urllib"}),
            mock.patch.object(
                smoke,
                "fetch_with_curl",
                return_value={
                    "status": 401,
                    "content_type": "application/json",
                    "cache_control": "no-store",
                    "body": '{"error":"authentication_required"}',
                    "transport": "curl",
                },
            ),
        ):
            result = smoke.fetch_with_retries(
                "https://crm.iq-barakah.ru/api/admin/static/assets",
                timeout=1.0,
                retries=1,
                delay=0.0,
                allow_curl_fallback=True,
            )

        self.assertEqual(result["transport"], "curl")
        self.assertEqual(result["attempted_transports"], ["urllib", "curl"])
        self.assertEqual(result["fallback_from"], "TimeoutError: timeout")


class AdminGateSmokePathSelectionTest(unittest.TestCase):
    def test_normalize_smoke_path_accepts_full_url_and_bare_path(self):
        smoke = load_smoke_module()

        self.assertEqual(
            smoke.normalize_smoke_path("https://crm.iq-barakah.ru/api/admin/team/accountability"),
            "/api/admin/team/accountability",
        )
        self.assertEqual(smoke.normalize_smoke_path("api/admin/data/quality"), "/api/admin/data/quality")

    def test_selected_admin_endpoints_rejects_unknown_paths(self):
        smoke = load_smoke_module()

        selected, invalid = smoke.selected_admin_endpoints(
            ["/api/admin/team/accountability", "/api/ready", "/api/admin/unknown"]
        )

        self.assertEqual(selected, ["/api/admin/team/accountability"])
        self.assertEqual(invalid, ["/api/admin/unknown"])

    def test_list_paths_returns_without_network_calls(self):
        smoke = load_smoke_module()
        buffer = io.StringIO()
        with (
            mock.patch.object(sys, "argv", ["smoke-admin-gates.py", "--list-paths", "--json"]),
            mock.patch.object(smoke, "fetch_with_retries") as fetch,
            redirect_stdout(buffer),
        ):
            status = smoke.main()

        self.assertEqual(status, 0)
        fetch.assert_not_called()
        payload = json.loads(buffer.getvalue())
        self.assertEqual(payload["readyPath"], "/api/ready")
        self.assertIn("/api/admin/team/accountability", payload["adminPaths"])

    def test_path_filter_checks_ready_and_selected_admin_path_only(self):
        smoke = load_smoke_module()
        calls: list[str] = []

        def fake_fetch(url, **_kwargs):
            calls.append(url)
            if url.endswith("/api/ready"):
                return {
                    "status": 200,
                    "content_type": "application/json",
                    "cache_control": "no-store",
                    "body": '{"status":"ready","service":"iq-barakah-crm"}',
                    "transport": "urllib",
                    "attempts": 1,
                    "attempted_transports": ["urllib"],
                }
            return {
                "status": 401,
                "content_type": "application/json",
                "cache_control": "no-store",
                "body": '{"error":"authentication_required"}',
                "transport": "urllib",
                "attempts": 1,
                "attempted_transports": ["urllib"],
            }

        buffer = io.StringIO()
        with (
            mock.patch.object(
                sys,
                "argv",
                [
                    "smoke-admin-gates.py",
                    "--path",
                    "/api/admin/team/accountability",
                    "--json",
                ],
            ),
            mock.patch.object(smoke, "fetch_with_retries", side_effect=fake_fetch),
            redirect_stdout(buffer),
        ):
            status = smoke.main()

        self.assertEqual(status, 0)
        self.assertEqual(
            calls,
            [
                "https://crm.iq-barakah.ru/api/ready",
                "https://crm.iq-barakah.ru/api/admin/team/accountability",
            ],
        )
        payload = json.loads(buffer.getvalue())
        self.assertEqual(
            [item["path"] for item in payload["results"]],
            ["/api/ready", "/api/admin/team/accountability"],
        )

    def test_invalid_path_returns_without_network_calls(self):
        smoke = load_smoke_module()
        buffer = io.StringIO()
        with (
            mock.patch.object(sys, "argv", ["smoke-admin-gates.py", "--path", "/api/admin/unknown", "--json"]),
            mock.patch.object(smoke, "fetch_with_retries") as fetch,
            redirect_stdout(buffer),
        ):
            status = smoke.main()

        self.assertEqual(status, 2)
        fetch.assert_not_called()
        payload = json.loads(buffer.getvalue())
        self.assertEqual(payload["error"], "invalid_smoke_path")
        self.assertEqual(payload["invalidPaths"], ["/api/admin/unknown"])

    def test_frontend_assets_check_uses_local_index_and_markers(self):
        smoke = load_smoke_module()
        calls: list[str] = []

        def fake_fetch(url, **_kwargs):
            calls.append(url)
            if url.endswith("/api/ready"):
                return {
                    "status": 200,
                    "content_type": "application/json",
                    "cache_control": "no-store",
                    "body": '{"status":"ready","service":"iq-barakah-crm"}',
                    "transport": "urllib",
                    "attempts": 1,
                    "attempted_transports": ["urllib"],
                }
            if url.endswith("/"):
                return {
                    "status": 200,
                    "content_type": "text/html",
                    "cache_control": "no-store",
                    "body": '<link href="./styles.owner-qa-20260703b.css"><script src="./app.owner-qa-20260703b.js">',
                    "transport": "urllib",
                    "attempts": 1,
                    "attempted_transports": ["urllib"],
                }
            if url.endswith("/app.owner-qa-20260703b.js"):
                return {
                    "status": 200,
                    "content_type": "application/javascript",
                    "cache_control": "public",
                    "body": "function teamReviewPanel() {}",
                    "transport": "urllib",
                    "attempts": 1,
                    "attempted_transports": ["urllib"],
                }
            return {
                "status": 200,
                "content_type": "text/css",
                "cache_control": "public",
                "body": "body { color: #111; }",
                "transport": "urllib",
                "attempts": 1,
                "attempted_transports": ["urllib"],
            }

        buffer = io.StringIO()
        with (
            mock.patch.object(sys, "argv", [
                "smoke-admin-gates.py",
                "--path",
                "/api/ready",
                "--frontend-assets",
                "--asset-marker",
                "app.owner-qa-20260703b.js:teamReviewPanel",
                "--json",
            ]),
            mock.patch.object(
                smoke,
                "local_frontend_assets",
                return_value=["app.owner-qa-20260703b.js", "styles.owner-qa-20260703b.css"],
            ),
            mock.patch.object(smoke, "fetch_with_retries", side_effect=fake_fetch),
            redirect_stdout(buffer),
        ):
            status = smoke.main()

        self.assertEqual(status, 0)
        self.assertEqual(
            calls,
            [
                "https://crm.iq-barakah.ru/api/ready",
                "https://crm.iq-barakah.ru/",
                "https://crm.iq-barakah.ru/app.owner-qa-20260703b.js",
                "https://crm.iq-barakah.ru/styles.owner-qa-20260703b.css",
            ],
        )
        payload = json.loads(buffer.getvalue())
        self.assertTrue(all(item["ok"] for item in payload["results"]))
        self.assertEqual(
            [item["path"] for item in payload["results"]],
            ["/api/ready", "/", "/app.owner-qa-20260703b.js", "/styles.owner-qa-20260703b.css"],
        )

    def test_local_frontend_assets_keeps_cache_busting_query(self):
        smoke = load_smoke_module()
        with tempfile.TemporaryDirectory() as temp_dir:
            index_path = Path(temp_dir) / "index.html"
            index_path.write_text(
                '<link href="./styles.owner-qa-20260705a.css?v=owner-cockpit-launch-20260705a">'
                '<script src="./app.owner-qa-20260705a.js?v=owner-cockpit-launch-20260705a"></script>',
                encoding="utf-8",
            )

            assets = smoke.local_frontend_assets(index_path)

        self.assertEqual(
            assets,
            [
                "app.owner-qa-20260705a.js?v=owner-cockpit-launch-20260705a",
                "styles.owner-qa-20260705a.css?v=owner-cockpit-launch-20260705a",
            ],
        )

    def test_frontend_assets_only_skips_admin_gate_batch(self):
        smoke = load_smoke_module()
        calls: list[str] = []

        def fake_fetch(url, **_kwargs):
            calls.append(url)
            if url.endswith("/api/ready"):
                return {
                    "status": 200,
                    "content_type": "application/json",
                    "cache_control": "no-store",
                    "body": '{"status":"ready","service":"iq-barakah-crm"}',
                    "transport": "urllib",
                    "attempts": 1,
                    "attempted_transports": ["urllib"],
                }
            if url.endswith("/"):
                return {
                    "status": 200,
                    "content_type": "text/html",
                    "cache_control": "no-store",
                    "body": (
                        '<link href="./styles.owner-qa-20260705a.css?v=owner-cockpit-launch-20260705a">'
                        '<script src="./app.owner-qa-20260705a.js?v=owner-cockpit-launch-20260705a">'
                    ),
                    "transport": "urllib",
                    "attempts": 1,
                    "attempted_transports": ["urllib"],
                }
            if "/app.owner-qa-20260705a.js" in url:
                return {
                    "status": 200,
                    "content_type": "application/javascript",
                    "cache_control": "public",
                    "body": "ownerCockpitLaunchRows",
                    "transport": "urllib",
                    "attempts": 1,
                    "attempted_transports": ["urllib"],
                }
            return {
                "status": 200,
                "content_type": "text/css",
                "cache_control": "public",
                "body": "body { color: #111; }",
                "transport": "urllib",
                "attempts": 1,
                "attempted_transports": ["urllib"],
            }

        buffer = io.StringIO()
        with (
            mock.patch.object(
                sys,
                "argv",
                [
                    "smoke-admin-gates.py",
                    "--frontend-assets-only",
                    "--asset-marker",
                    "app.owner-qa-20260705a.js:ownerCockpitLaunchRows",
                    "--json",
                ],
            ),
            mock.patch.object(
                smoke,
                "local_frontend_assets",
                return_value=[
                    "app.owner-qa-20260705a.js?v=owner-cockpit-launch-20260705a",
                    "styles.owner-qa-20260705a.css?v=owner-cockpit-launch-20260705a",
                ],
            ),
            mock.patch.object(smoke, "fetch_with_retries", side_effect=fake_fetch),
            redirect_stdout(buffer),
        ):
            status = smoke.main()

        self.assertEqual(status, 0)
        self.assertEqual(
            calls,
            [
                "https://crm.iq-barakah.ru/api/ready",
                "https://crm.iq-barakah.ru/",
                "https://crm.iq-barakah.ru/app.owner-qa-20260705a.js?v=owner-cockpit-launch-20260705a",
                "https://crm.iq-barakah.ru/styles.owner-qa-20260705a.css?v=owner-cockpit-launch-20260705a",
            ],
        )
        payload = json.loads(buffer.getvalue())
        self.assertEqual(
            [item["path"] for item in payload["results"]],
            [
                "/api/ready",
                "/",
                "/app.owner-qa-20260705a.js?v=owner-cockpit-launch-20260705a",
                "/styles.owner-qa-20260705a.css?v=owner-cockpit-launch-20260705a",
            ],
        )

    def test_frontend_asset_marker_failure_is_reported(self):
        smoke = load_smoke_module()

        failures = smoke.validate_frontend_asset(
            {"status": 200, "body": "function financeReconciliationPanel() {}"},
            marker="teamReviewPanel",
        )

        self.assertEqual(failures, ["asset body did not include marker teamReviewPanel"])


class AdminGateSmokeAuthenticatedModeTest(unittest.TestCase):
    def test_cookie_header_accepts_plain_session_value(self):
        smoke = load_smoke_module()

        self.assertEqual(
            smoke.cookie_header_from_value("owner-session-value"),
            "iqb_crm_session=owner-session-value",
        )
        self.assertEqual(
            smoke.cookie_header_from_value("iqb_crm_session=owner-session-value; Path=/"),
            "iqb_crm_session=owner-session-value; Path=/",
        )

    def test_missing_authenticated_cookie_returns_without_network(self):
        smoke = load_smoke_module()
        buffer = io.StringIO()
        with (
            mock.patch.dict(os.environ, {"CRM_OWNER_SESSION_COOKIE": ""}, clear=False),
            mock.patch.object(sys, "argv", ["smoke-admin-gates.py", "--authenticated-owner", "--json"]),
            mock.patch.object(smoke, "fetch_with_retries") as fetch,
            redirect_stdout(buffer),
        ):
            status = smoke.main()

        self.assertEqual(status, 2)
        fetch.assert_not_called()
        payload = json.loads(buffer.getvalue())
        self.assertFalse(payload["ok"])
        self.assertEqual(payload["error"], "missing_owner_session_cookie")

    def test_authenticated_json_output_redacts_cookie_and_response_body(self):
        smoke = load_smoke_module()
        secret_cookie = "owner-cookie-secret-value"

        def fake_fetch(url, **_kwargs):
            if url.endswith("/api/ready"):
                return {
                    "status": 200,
                    "content_type": "application/json",
                    "cache_control": "no-store",
                    "body": '{"status":"ready","service":"iq-barakah-crm"}',
                    "transport": "urllib",
                    "attempts": 1,
                    "attempted_transports": ["urllib"],
                }
            return {
                "status": 200,
                "content_type": "application/json",
                "cache_control": "no-store",
                "body": '{"counts":{"open":2},"items":[{"id":"safe"}],"nextChecks":["review"]}',
                "transport": "urllib",
                "attempts": 1,
                "attempted_transports": ["urllib"],
            }

        buffer = io.StringIO()
        with (
            mock.patch.dict(os.environ, {"CRM_OWNER_SESSION_COOKIE": secret_cookie}, clear=False),
            mock.patch.object(sys, "argv", ["smoke-admin-gates.py", "--authenticated-owner", "--json"]),
            mock.patch.object(smoke, "fetch_with_retries", side_effect=fake_fetch) as fetch,
            redirect_stdout(buffer),
        ):
            status = smoke.main()

        self.assertEqual(status, 0)
        output = buffer.getvalue()
        self.assertNotIn(secret_cookie, output)
        self.assertNotIn('"body"', output)
        payload = json.loads(output)
        self.assertTrue(payload["authenticatedOwner"])
        self.assertFalse(payload["cookieValueIncluded"])
        self.assertEqual(payload["cookieSource"], "env:CRM_OWNER_SESSION_COOKIE")
        first_admin_call = fetch.call_args_list[1].kwargs
        self.assertEqual(first_admin_call["cookie_header"], f"iqb_crm_session={secret_cookie}")
        self.assertEqual(first_admin_call["allow_curl_fallback"], True)
        admin_result = payload["results"][1]
        self.assertTrue(admin_result["ok"])
        self.assertEqual(admin_result["jsonSummary"]["counts"], ["open"])
        self.assertEqual(admin_result["jsonSummary"]["itemsCount"], 1)

    def test_curl_fallback_does_not_put_cookie_in_process_arguments(self):
        smoke = load_smoke_module()
        secret_cookie = "owner-cookie-secret-value"
        completed = mock.Mock(
            returncode=0,
            stdout=(
                "HTTP/2 401\r\n"
                "content-type: application/json\r\n"
                "cache-control: no-store\r\n"
                "\r\n"
                '{"error":"authentication_required"}'
            ),
            stderr="",
        )

        with (
            mock.patch.object(smoke.shutil, "which", return_value="/usr/bin/curl"),
            mock.patch.object(smoke.subprocess, "run", return_value=completed) as run,
        ):
            result = smoke.fetch_with_curl(
                "https://crm.iq-barakah.ru/api/admin/static/assets",
                timeout=1.0,
                cookie_header=f"iqb_crm_session={secret_cookie}",
            )

        command = run.call_args.args[0]
        self.assertNotIn(secret_cookie, " ".join(command))
        self.assertIn("--config", command)
        self.assertEqual(run.call_args.kwargs["input"], f'header = "Cookie: iqb_crm_session={secret_cookie}"\n')
        self.assertEqual(result["status"], 401)

    def test_authenticated_validator_rejects_sensitive_markers(self):
        smoke = load_smoke_module()

        failures = smoke.validate_authenticated_admin(
            {
                "status": 200,
                "content_type": "application/json",
                "body": '{"token_hash":"abc"}',
            }
        )

        self.assertIn("response included sensitive marker(s): token_hash", failures)


if __name__ == "__main__":
    unittest.main()
