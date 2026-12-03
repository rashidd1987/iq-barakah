# IQ Barakah parity fixes — 2026-12-03

GitHub baseline now includes reviewed deployed API/PWA fixes, the active CRM implementation and the published standalone miniapp, before the new parity corrections. Legacy CRM main.py/templates and modular miniapp sources are retained.

Progress is the number of confirmed week_acks / 30. Position is access permission, not evidence of completion. Active participants take precedence over inactive history. Per-step acknowledgements power both maps. Miniapp waits for server acknowledgement before showing success and advancing.

Tracker writes preserve explicit false values and merge bucket deltas atomically. Weekly values carry within the Monday-based week; one-time values carry until unchecked. API and CRM use iqb_shared.tracker. Tasks use level:week:skill:index; ambiguous legacy task keys are retained without guessing a skill. Local calendar dates and true values determine streaks and activity.

Miniapp wheel and muhasaba now use authenticated mobile API routes. Failed writes remain visible and do not claim success. Embedded task/content fallbacks are synchronized from API content with `python3 ACTIVE/miniapp/sync_curriculum.py --check`. ACTIVE/miniapp.html is canonical; the legacy modular builder requires a separate preview output and cannot overwrite it.

## Deployment order

Deploy API and CRM first, including the root iqb_shared Python package on PYTHONPATH. For the flat CRM deployment mirror, copy iqb_shared/ beside server.py; its Dockerfile copies the whole prepared mirror. Do not deploy server.py alone. Then build/publish PWA and publish ACTIVE/miniapp.html. No database backfill or destructive migration is needed. Keep prior artifacts for rollback.

## Verification performed

- 34 API tests against isolated PostgreSQL, including atomic concurrent tracker edits, acknowledgement idempotency and current-program selection.
- 102 CRM tests; PWA TypeScript and six JavaScript regression suites; miniapp function/endpoint/date regressions; curriculum consistency check.
- Real browser PWA and signed synthetic Telegram fixture against real isolated API/PostgreSQL: check in PWA → miniapp; uncheck in miniapp → PWA; miniapp lesson quiz → server next step and 4/30 (13%) in both clients. Sparse acknowledgements do not mark skipped lessons complete.
- Miniapp wheel save → PWA reload; miniapp muhasaba persisted. CRM projection from the same database confirmed 13%, Season 1/week 3, explicit false mark and five task marks.

These are isolated integration checks, not a claim that new code is deployed or tested on two physical devices. Production MRashidd acceptance and production deployment remain separate. No production records were changed for these checks.

Production PWA export passed with the production API URL; no local fixture URL remains in the generated bundle. `graphify update .` completed using local AST extraction (6,226 nodes).
