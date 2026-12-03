#!/usr/bin/env python3
"""Serve the root website and proxy /api/* to the local CRM backend."""

from __future__ import annotations

import argparse
import http.client
import mimetypes
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit


DEFAULT_SITE_PORT = 8788
DEFAULT_CRM_HOST = "127.0.0.1"
DEFAULT_CRM_PORT = 8765


class SiteProxyHandler(BaseHTTPRequestHandler):
    server_version = "IQBarakahSiteProxy/0.1"
    site_root: Path
    crm_host: str
    crm_port: int

    def do_GET(self) -> None:
        if self.path.startswith("/api/"):
            self.proxy_to_crm()
            return
        self.serve_static()

    def do_HEAD(self) -> None:
        if self.path.startswith("/api/"):
            self.proxy_to_crm(head_only=True)
            return
        self.serve_static(head_only=True)

    def do_POST(self) -> None:
        if self.path.startswith("/api/"):
            self.proxy_to_crm()
            return
        self.send_error(404, "Not found")

    def do_OPTIONS(self) -> None:
        if self.path.startswith("/api/"):
            self.proxy_to_crm()
            return
        self.send_response(204)
        self.end_headers()

    def serve_static(self, head_only: bool = False) -> None:
        url_path = urlsplit(self.path).path
        relative = url_path.lstrip("/") or "index.html"
        requested = (self.site_root / relative).resolve()
        if not str(requested).startswith(str(self.site_root.resolve())):
            self.send_error(403, "Forbidden")
            return
        if requested.is_dir():
            requested = requested / "index.html"
        if not requested.exists():
            requested = self.site_root / "index.html"

        content_type = mimetypes.guess_type(str(requested))[0] or "application/octet-stream"
        data = requested.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store" if requested.name == "index.html" else "public, max-age=300")
        self.end_headers()
        if not head_only:
            self.wfile.write(data)

    def proxy_to_crm(self, head_only: bool = False) -> None:
        body_length = int(self.headers.get("Content-Length") or "0")
        body = self.rfile.read(body_length) if body_length else None
        headers = {
            key: value
            for key, value in self.headers.items()
            if key.lower() not in {"host", "connection", "content-length"}
        }
        headers["Host"] = f"{self.crm_host}:{self.crm_port}"
        headers["X-Forwarded-For"] = self.client_address[0]
        headers["X-Forwarded-Proto"] = "http"
        if body is not None:
            headers["Content-Length"] = str(len(body))

        connection = http.client.HTTPConnection(self.crm_host, self.crm_port, timeout=30)
        try:
            connection.request(self.command, self.path, body=body, headers=headers)
            response = connection.getresponse()
            response_body = response.read()
        except OSError as exc:
            self.send_error(502, f"CRM backend unavailable: {exc}")
            return
        finally:
            connection.close()

        self.send_response(response.status, response.reason)
        for key, value in response.getheaders():
            if key.lower() in {"connection", "transfer-encoding"}:
                continue
            self.send_header(key, value)
        self.end_headers()
        if not head_only:
            self.wfile.write(response_body)

    def log_message(self, fmt: str, *args: object) -> None:
        print(f"{self.address_string()} - {fmt % args}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Serve root IQ Barakah site with /api proxy to CRM.")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=int(os.getenv("SITE_PORT", DEFAULT_SITE_PORT)))
    parser.add_argument("--crm-host", default=os.getenv("CRM_HOST", DEFAULT_CRM_HOST))
    parser.add_argument("--crm-port", type=int, default=int(os.getenv("CRM_PORT", DEFAULT_CRM_PORT)))
    parser.add_argument("--site-root", default=str(Path(__file__).resolve().parents[3]))
    args = parser.parse_args()

    handler = type(
        "ConfiguredSiteProxyHandler",
        (SiteProxyHandler,),
        {
            "site_root": Path(args.site_root).resolve(),
            "crm_host": args.crm_host,
            "crm_port": args.crm_port,
        },
    )
    server = ThreadingHTTPServer((args.host, args.port), handler)
    print(f"IQ Barakah site proxy: http://{args.host}:{args.port}/")
    print(f"Root: {handler.site_root}")
    print(f"API proxy: /api/* -> http://{args.crm_host}:{args.crm_port}/api/*")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping site proxy")


if __name__ == "__main__":
    main()
