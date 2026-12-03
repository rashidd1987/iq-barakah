# IQ Barakah — handoff, 2026-12-03

PR64 (0c1d3077) and PR65 (7a37fa2) merged and published before this slice. API f6b70ec, CRM c439d0e, bot 7fb6ddf. Owner-authenticated comparison: MRashidd Б2 / III / global8; 3 confirmed acknowledgements, XP170, streak0; CRM tracker explicit false preserved. Referrals/deeds/account summaries matched after PR65. These are historical checks; personal records were not changed.

## Current slice: student quiz gate (publication pending)

Repeated audit reproduced actual bypasses: answerless API acknowledgements advanced 2→4; API served future lessons; PWA and Telegram completed failed/empty quizzes; bot weekly timer advanced unpassed steps and graduated the last step. Prior assurance of secure quiz gating was incorrect.

Now shared iqb_shared/quiz.py requires every answer and ≥2/3 correct. API validates assigned skill and current active program inside row lock; future lesson/quiz reads rejected. PWA/miniapp submit answers, reject failed/empty quiz. Telegram validates ordered current attempt/skill, locks participant row, honors insert conflict; timer only resends current lesson. Health header identifies bot gate release. Owner/manual access is preserved; no fabricated acknowledgements.

Main card uses clearly labelled current position (8/30,27%), confirmed completion remains 3/30,10%. Local title prefixes removed and navigation uses global step. Client map titles synchronized with canonical API content, checked in curriculum CI.

Current executed checks: API36 PostgreSQL tests; bot6 including 10 concurrent last callbacks and weekly reminder nonadvancement; 7 PWA Node suites; miniapp parity/syntax and curriculum; CRM panel regression; TypeScript and production PWA build. Browser synthetic account: 0/3 retakes, 2/3 advances exactly Б2→Б3, acks3→4, survives reload; miniapp same global9 and title. No production account writes. Graphify updated.

Next: commit PR, wait CI, merge; publish scoped API and Telegram bot mirrors, then PWA/miniapp workflows. Verify live build markers/hashes and owner read-only profile. Native installed builds need updated answer contract. Two physical-device fresh write/uncheck acceptance remains open; do not claim entire product audit closed. Original workspace contains unrelated dirty files; never sweep into commit.

## 2026-12-03 signed launch follow-up
Branch codex/miniapp-signed-launch in /tmp/iqb-miniapp-auth-fix. Reply cabinet button now requests an inline WebApp launch via msg_cabinet; /cabinet and /start cabinet supported. Old unsigned launches show account-connect notice and deep link. Added two executed callback/keyboard tests to CI; existing six bot gate tests (PG skipped), miniapp parity/curriculum, syntax/diff passed. Production publication and browser acceptance pending. Preserve production-only bot changes when deploying; GitHub source differs from Amvera. Physical two-device check remains open.

## Global numbering + tracker details, pending release
Branch codex/global-step-and-crm-marks: CRM all retained trackerRecords, explicit true/false expandable UI; global display/charts; client storage/edit keys unchanged. PWA profile/referrals and all WEEKS map numbers/subtitles, miniapp tracker labels use global1–30. New version app.steps-tracker-20261203b.js.107 CRM tests passed (optional PG skipped),Node/TS/build/parity/curriculum passed; synthetic browser sees checked/unchecked. Production authenticated Chrome currently unavailable; user asked to reopen while publishing. No personal mutations.

## iPhone Telegram login resume — 2026-12-03
PWA kept pending Telegram session but did not resume it after Safari navigation/reload. auth.web now checks pending session on startup/pageshow/focus, deduplicates requests, retains transient failures and removes expired/denied sessions. Native implementation is a noop. Added auth-resume regression. Current checks: TypeScript, eight Node suites, production PWA export, diff check and graphify update passed. Local browser fixture using actual auth module restored login after simulated confirmation and reload. Physical iPhone and brother account remain unverified; username not supplied. Publication pending. Do not overwrite production-only bot changes.
