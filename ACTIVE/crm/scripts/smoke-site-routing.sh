#!/usr/bin/env bash
set -euo pipefail

WEBSITE_URL="${WEBSITE_URL:-http://127.0.0.1:8788}"
CRM_URL="${CRM_URL:-http://127.0.0.1:8765}"

echo "Website: ${WEBSITE_URL}"
echo "CRM: ${CRM_URL}"

fetch_with_retry() {
  local url="$1"
  local attempt
  for attempt in 1 2 3 4 5; do
    if curl -fsS "$url"; then
      return 0
    fi
    sleep 1
  done
  return 1
}

crm_health="$(fetch_with_retry "${CRM_URL%/}/api/health")"
echo "CRM health: ${crm_health}"
case "${crm_health}" in
  *'"service": "iq-barakah-crm"'*|*'"service":"iq-barakah-crm"'*) ;;
  *) echo "CRM health does not identify IQ Barakah CRM" >&2; exit 1 ;;
esac

website_html="$(curl -fsS "${WEBSITE_URL%/}/")"
case "${website_html}" in
  *"crm-bridge.js"*) echo "Website bridge tag: ok" ;;
  *) echo "Website bridge tag: missing" >&2; exit 1 ;;
esac

bridge_js="$(curl -fsS "${WEBSITE_URL%/}/crm-bridge.js")"
case "${bridge_js}" in
  *"IQBarakahCRM"*) echo "crm-bridge.js payload: ok" ;;
  *) echo "crm-bridge.js payload: unexpected" >&2; exit 1 ;;
esac

api_health="$(curl -fsS "${WEBSITE_URL%/}/api/health" || true)"
if [[ -n "${api_health}" ]]; then
  echo "Website /api routing: ${api_health}"
  case "${api_health}" in
    *'"service": "iq-barakah-crm"'*|*'"service":"iq-barakah-crm"'*) ;;
    *) echo "Website /api does not route to IQ Barakah CRM" >&2; exit 1 ;;
  esac
else
  echo "Website /api routing: not available from website origin"
  echo "Local fallback can still work, but production must route /api/* to CRM." >&2
fi
