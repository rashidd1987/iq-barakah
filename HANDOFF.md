# IQ Barakah — handoff, 2026-12-03

PR #64 merged as 0c1d3077 and published to API/CRM/PWA/miniapp. API Amvera f6b70ec, CRM f5c887a; client release workflows 47047090543 and 47047152053 passed, public HTML/JS hashes matched. Owner-authenticated acceptance confirmed program, confirmed progress and explicit tracker unchecks. Full parity was not closed: referrals/deeds and CRM account summaries needed another slice.

## Current slice — PR #65

Branch codex/crm-account-parity. Canonical Telegram referral identities now populate CRM with legacy-code aliases; self-referrals excluded. Deeds follow all tracker history and decrease on uncheck; full trackerDays separate from 30 displayed snapshots. Client 360 shows saved wheel and muhasaba count/date only, never reflection answers. Empty records and unavailable tables have distinct states. Source student tables are read-only.

Files: ACTIVE/crm/server.py, app.js and app.account-parity-20261203a.js, versioned CSS/index, account tests and product-history; CI runs the new Node panel regression.

Current checks: 106 CRM tests passed; optional PostgreSQL test skipped in that standard run, then passed separately on disposable PostgreSQL. Node panel regressions and browser preview desktop/390px passed without horizontal overflow. Graphify update completed (7009 nodes). No production acceptance of PR65 yet.

Next: wait for PR65 CI, merge; publish only scoped CRM mirror /private/tmp/iqb-crm-amvera-repo with canonical/versioned assets and tests/docs. Verify ready and public asset hashes; then compare owner-authenticated production account in CRM with PWA and real Telegram miniapp. Do not modify personal lessons/marks to manufacture progress. Main original workspace has unrelated dirty files and must not be swept into commits.
