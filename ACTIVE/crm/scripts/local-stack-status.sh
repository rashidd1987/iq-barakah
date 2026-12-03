#!/usr/bin/env bash
set -euo pipefail

WEBSITE_URL="${WEBSITE_URL:-http://127.0.0.1:8788}"
CRM_URL="${CRM_URL:-http://127.0.0.1:8765}"

echo "IQ Barakah local stack"
echo "Website: ${WEBSITE_URL}"
echo "CRM: ${CRM_URL}"
echo

echo "Processes on CRM/site ports:"
if process_list="$(ps -axo pid,command 2>/dev/null)"; then
  while IFS= read -r line; do
    case "$line" in
      *"ACTIVE/crm/server.py --port 8765"*|*"dev-site-proxy.py --port 8788"*|*"uvicorn main:app"*|*"python3 -m http.server 8788"*) echo "$line" ;;
    esac
  done <<< "$process_list"
else
  echo "Process listing unavailable in this sandbox; continuing with health smoke."
fi
echo

echo "Routing smoke:"
"$(dirname "$0")/smoke-site-routing.sh"
