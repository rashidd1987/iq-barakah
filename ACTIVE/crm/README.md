# IQ Barakah CRM

Premium static CRM rebuild for owner operations, clients, funnel, finance, marketing, tasks, team KPIs, reports, integrations, and AI recommendations.

The `Продажи` screen includes `AI-продажник`: a CRM-side writer that prepares
copyable sales messages on command for hot leads, payment follow-up,
diagnostics, reactivation, and opinion-leader activation. It can also put an
approved message into the existing Telegram `notification_outbox` through
`POST /api/sales/telegram/outbox` when the client has a Telegram ID. The CRM
does not expose bot tokens or call Telegram from the browser; actual delivery
is handled by the Telegram bridge/bot through the existing outbox status flow.
Copied text omits contacts, access links, payment links, provider payloads,
cookies, tokens, credentials, and private client data.

The owner home screen includes `Панель собственника`: a first-screen owner
cockpit that combines today's focus, money, clients, marketing, team, risks,
and results, then keeps the copyable launch queue for the next concrete owner
actions. The owner navigation is intentionally calm and primary:
`Главная`, `Клиенты`, `Продажи`, `Финансы`, `Команда`, `Задачи`, and
`Отчёты`. Numbers live inside cards instead of the navigation. The cockpit
cards include direct links to existing sections such as `Проверить оплаты`,
`Открыть follow-up`, `Посмотреть нагрузку`, `Разобрать задачи`, and
`Посмотреть риски`. It reuses existing CRM helpers without adding another
report wrapper or backend endpoint, and copied text omits contacts, access
links, payment links, provider payloads, cookies, tokens, credentials, and
private client data.
The visible first screen is intentionally owner-facing: internal QA/evidence
daily-pulse panels are not rendered on Главная, and technical helper words
such as `proof`, `SLA`, `owner_today`, and `smoke` are converted into readable
Russian management copy before display or copy export.

## Run

From this repository:

```bash
python3 ACTIVE/crm/server.py --port 8765
```

Open:

```text
http://127.0.0.1:8765/
```

For the full local website plus CRM stack:

```bash
python3 ACTIVE/crm/server.py --port 8765
python3 ACTIVE/crm/scripts/dev-site-proxy.py --port 8788
ACTIVE/crm/scripts/local-stack-status.sh
python3 ACTIVE/crm/scripts/smoke-management-api.py
```

To verify production readiness and anonymous owner-only admin gates without
using credentials:

```bash
python3 ACTIVE/crm/scripts/smoke-admin-gates.py
```

## Production Package

The CRM now supports two storage modes:

- SQLite when `DATABASE_URL` is empty, for local development.
- PostgreSQL when `DATABASE_URL` is set, for persistent production hosting.

Production files:

- `Dockerfile`;
- `docker-compose.yml`;
- `.env.example`;
- `amvera.yml`;
- `manage.py`;
- `scripts/backup.sh`;
- `docs/DEPLOYMENT.md`;
- `docs/OPERATIONS.md`.

Check readiness:

```bash
python3 ACTIVE/crm/manage.py doctor
curl http://127.0.0.1:8765/api/ready
```

Before staging or pushing a CRM-only Amvera deploy, verify the local mirror is
an actual git checkout root and has no unrelated dirty files:

```bash
python3 ACTIVE/crm/scripts/deploy-mirror-preflight.py \
  --mirror /private/tmp/iqb-crm-amvera-repo
```

The preflight intentionally fails if the path is a nested folder that resolves
to a parent repository, because that can stage bot, site, Mini App, or other
non-CRM changes by accident.

Create a portable backup:

```bash
cd ACTIVE/crm
python3 manage.py backup
```

The backup excludes password hashes and active sessions. See
`docs/DEPLOYMENT.md` for SQLite-to-PostgreSQL migration and domain steps.
One-time invitation and password reset tokens are operational secrets and are
not part of the portable backup contract.

Owner-only production operations are also available through an authenticated
CRM session:

```text
GET /api/admin/db/schema
GET /api/admin/static/assets
GET /api/admin/access/summary
GET /api/admin/access/sessions
POST /api/admin/access/sessions/revoke
GET /api/admin/integrations/diagnostics
GET /api/admin/notifications/accountability
GET /api/admin/finance/collections
GET /api/admin/tasks/accountability
GET /api/admin/team/accountability
GET /api/admin/clients/follow-up
GET /api/admin/learning/progress
GET /api/admin/sales/pipeline
GET /api/admin/referrals/accountability
GET /api/admin/data/quality
GET /api/admin/ai/accountability
POST /api/admin/backup
POST /api/admin/sync/bot
POST /api/sales/telegram/outbox
```

The schema endpoint reports only column names and types for `payments` and
`bot_payments`. The backup endpoint writes a portable backup on the server and
returns counts plus the filename; it does not send the backup contents over
HTTP.
The static assets endpoint reports only the physical JS/CSS files referenced by
`index.html`, whether those files exist in the CRM package, their SHA-256
digests, and whether versioned frontend bundles match canonical `app.js` /
`styles.css`. It is owner-only and does not return environment variables,
tokens, passwords, private client data, or provider payloads.
The access summary endpoint is owner-only too. It reports the safe user
directory, pending invites, pending password resets, recent access-audit facts,
next owner checks, a role/permission matrix with aggregate user counts, and
safe access-risk rows for pending invite/reset handoffs, extra owner roles,
blocked users, and stale access-audit gaps. It does not return invitation URLs,
reset URLs, passwords, tokens, or credential secrets.
The access sessions endpoint is owner-only too. It reports active session
counts by role/user, expiring sessions, duplicate active user sessions, stale
blocked-user sessions, and next owner checks. It does not return session token
hashes, cookie values, invitation links, reset links, passwords, tokens, or
credential material.
The access session revoke endpoint is owner-only too. It lets the owner revoke
active CRM sessions for blocked users or for one selected user, records an audit
fact, and refuses to revoke the current owner user by accident. It returns only
safe user metadata and revocation counts; session hashes, cookie values, and
credential values are omitted.
The Access screen's `Передача доступов owner` workflow ranks owner-review,
onboarding, offboarding, and stale-access rows before ordinary active users. It
copies only safe role/status/proof guidance, including when to verify blocked
user sessions through the owner-only revoke API, and still omits invitation
links, reset links, passwords, tokens, cookies, session hashes, and private
client data. The same handoff can create dated owner access tasks through the
existing `/api/tasks` path with stable `access-handoff-*` duplicate protection,
`source: access_handoff`, `aiActionType: access_review`, and
`aiSourceScreen: access`, without copying invitation links, reset links,
passwords, tokens, cookies, session hashes, contacts, or private client data.
The integrations diagnostics endpoint is owner-only too. It reports safe
aggregates for Yandex linkage/config status, YooKassa checkout backlog, bot
sync footprint, site lead inbox counts, Telegram outbox statuses, and next
owner smoke actions. It does not return tokens, secrets, private contacts,
provider payloads, access links, or credential details.
The notifications accountability endpoint is owner-only too. It reports
Telegram outbox status counts, failed rows, stale pending rows, attempts, age,
safe alert ids, and next owner checks. It omits notification body text,
provider payloads, bot credentials, contacts, access links, and credential
material.
The Integrations screen can also create dated Telegram delivery tasks from the
existing outbox when a notification is failed or pending for more than 24
hours. It uses the existing `/api/tasks` path with `notification-delivery-*`
duplicate protection and still omits notification body text, provider payloads,
bot credentials, tokens, contacts, access links, and private client data.
The finance collections endpoint is owner-only too. It reports open
receivables by overdue, checkout status-sync, missing payment-link, and
follow-up risk, with safe internal ids, aggregate amounts, and next owner
checks. It omits payment links, provider payloads, credential material, and
raw payment-provider response bodies.
The `/api/payments/sync-yookassa` action updates existing open YooKassa
checkout payments by provider status, but its HTTP response returns only safe
internal payment ids, invoice/client ids, statuses, amounts, paid flags, and
coarse error categories. It does not return provider payment ids, payment
links, raw provider errors, tokens, secrets, or provider payloads.
The task accountability endpoint is owner-only too. It reports overdue tasks,
missing results, unassigned work, AI follow-up without result, and closed tasks
that still need a result fact. It also returns a `proofClosure` section so the
owner can send closed/no-result tasks back to proof review before weekly
review. It returns safe task accountability metadata and omits secrets, access
links, tokens, credential material, and private provider payloads.
The team accountability endpoint is owner-only too. It reports safe employee
and responsible-person workload rows across assigned clients, open/overdue
tasks, missing task results, payment-risk clients, learning-risk clients, and
open alerts. It also includes a safe `roleLoad` summary aligned with `Role load
owner`: roles in focus, roles without an active owner, proof-gap pressure,
owner-access minimization, and route coverage by role, without exposing
contacts, invite/reset links, cookies, access links, provider payloads,
tokens, passwords, or credential material.
The client follow-up endpoint is owner-only too. It reports clients that need
payment, learning-progress, task-result, overdue-task, or AI follow-up action,
with safe client ids, aggregate payment amounts, CRM statuses, responsible
curator names, and next owner checks. It omits contacts, payment links,
provider payloads, private access URLs, credential material, and raw provider
response bodies.
The Clients screen's `Клиентский follow-up owner` workflow ranks payment,
task, learning-progress, and missing next-touch risks in one copyable owner
queue. Rows now include a risk type and next-touch proof gate, so active or
paid clients without a dated next contact are assigned back to an owner/curator
without copying contacts, payment links, provider payloads, access links,
tokens, or private client data. The same panel can create missing next-touch
tasks through the existing task persistence path, using a stable `autoKey` per
client so repeated clicks skip already-open next-touch tasks.
The Client 360 drawer also includes `Передача клиента owner`, a copyable
handoff for the opened client. It compresses payment, task, progress, source,
responsible person, next owner action, and proof requirement into one safe note
for curator/sales work, while omitting contacts, payment URLs, access links,
provider payloads, tokens, cookies, and private client data.
The learning progress endpoint is owner-only too. It reports active students
with missing progress records, high retention risk, low progress, stale
activity, overdue learning tasks, and missing next learning tasks. It returns
safe student/progress metadata and omits contacts, access links, payment links,
provider payloads, prompts, tokens, passwords, and credential material.
The sales pipeline endpoint is owner-only too. It reports non-paid lead and
pipeline clients by stage, next-step task pressure, overdue payment pressure,
open payment amount, missing attribution, and next owner checks. It omits
contacts, payment links, provider payloads, access links, and credential
material.
The Sales screen now has `Sales next step owner`: a task-creation queue inside
the existing `Продажи` workflow for overdue payment follow-up, overdue sales
next steps, missing next tasks, missing attribution, and active pipeline
follow-up. It writes through the existing `/api/tasks` path with stable
`sales-next-step-*` duplicate protection and stores only safe stage, task,
payment, attribution, owner action, and proof metadata; contacts, payment
links, provider payloads, access links, cookies, tokens, and private client
data are omitted.
The referrals accountability endpoint is owner-only too. It reports referrers,
invited counts, paid/unpaid invited clients, revenue, payout, charity, Barakah
contribution, and next owner checks. It omits share URLs, contacts, provider
payloads, access links, and credential material.
The Barakah screen includes `Referral payout owner`: a copyable owner queue for
referral payout, sadaqa proof, and unpaid invited-client follow-up. It extends
the existing referral dashboard instead of creating another report wrapper and
omits share URLs, contacts, payment links, provider payloads, access links,
cookies, tokens, and private client data. The same panel can create payout
review and invited-without-payment follow-up tasks through the existing
`/api/tasks` path with stable `referral-payout-review-*` duplicate protection.
The data quality endpoint is owner-only too. It reports duplicate client-name
risk, missing client owners, orphan payments/tasks/progress/leads/notifications,
and open payment amount gaps with aggregate counts, safe internal ids, and next
owner checks. It omits contacts, payment links, provider payloads, credentials,
credential material, and raw client records.
The AI accountability endpoint is owner-only too. It reports AI-created tasks
by source screen, action type, follow-up state, overdue/no-result risk, recent
AI audit facts, and next owner checks. It also returns an `ownerToday` section
for tasks created from `План на сегодня owner`, with total/open/closed,
no-result, overdue-no-result, safe task rows, and the owner proof action needed
to close the Reports -> Tasks loop. It omits prompts, contacts, payment links,
provider payloads, access links, tokens, passwords, and credential material.
Use `scripts/smoke-admin-gates.py` to prove `/api/ready` and the anonymous
HTTP 401 / JSON / `no-store` gate for all owner-only admin diagnostics. The
default smoke does not read or send owner credentials. The current gate list
includes static assets, access summary, access sessions, integrations diagnostics, notification
accountability, finance collections, task accountability, team accountability,
client follow-up, learning progress, sales pipeline, referrals accountability,
data quality, and AI accountability. The smoke uses Python networking first and
falls back to the system `curl` command on transient Python resolver/network
errors. JSON output includes the successful `transport`, every
`attemptedTransports` value, and the `fallback_error` when curl was attempted
but also failed; pass `--no-curl-fallback` when the fallback itself must be
disabled.
For focused route proof after a deploy, pass `--path /api/admin/...`; the
option may be repeated and always keeps `/api/ready` as the first check. Use
`--list-paths` to print the supported owner-only admin paths without making
network calls.
The Integrations screen also has `Connector diagnostics owner`: it ranks
Yandex Metrica, YooKassa payments, Telegram bot sync, Site/API inbox, and
Telegram outbox by owner gate before ordinary monitoring. The copied handoff
names the first proof gate and next safe action, while omitting tokens, keys,
provider payloads, access links, private contacts, and credentials.
For production frontend asset parity, add `--frontend-assets`. The helper reads
the local physical JS/CSS filenames from `index.html`, verifies live root HTML
references those same files, and fetches each public asset body. Use
`--asset-marker asset-name:marker` to require a known JS marker such as the
current owner workflow function name. This mode is no-secrets and does not use
owner cookies. For a deploy retry where only frontend parity is in question,
use `--frontend-assets-only` to check `/api/ready`, live root HTML, and the
query-bearing public JS/CSS asset URLs without running the full anonymous
admin-gate batch.

For local browser/click proof of the newest owner copy controls, run
`scripts/smoke-copy-buttons.js` against a temporary local CRM. The script logs
in with `CRM_OWNER_LOGIN` / `CRM_OWNER_PASSWORD`, or reads the local ignored
`CRM_DATA_DIR/bootstrap-admin.txt` when the target is `127.0.0.1` /
`localhost`. It clicks the available owner copy controls, including
`Контроль оплат owner`, `Сверка оплат owner`, `Денежный фокус owner`,
`Connector diagnostics owner`, `AI follow-up owner`, `critical handoff`, and
`План на сегодня owner`,
verifies `Создать критичное` by checking the visible batch status on the Tasks
screen, verifies `Создать задачи на сегодня` by checking the visible
task-creation status and scoped `owner_today` task queue, then closes one
created `owner_today` task through `Закрыть proof`, checks the visible
proof-closure status, returns to Reports, copies `Owner digest export`, and can
use `Показать owner_today` to return to the same task slice. It prints only
visible status text plus safe pass/fail metadata. It does not print cookies,
session values, bootstrap credentials, provider payloads, contacts, tokens, or
passwords.

For a private owner-session response proof, pass `--authenticated-owner` and
provide the current session cookie through `CRM_OWNER_SESSION_COOKIE` or
`--cookie-file`. The script accepts either the raw `iqb_crm_session` value or a
full `Cookie` header, sends it only to admin endpoints, and never prints the
cookie value or response bodies. When Python networking falls back to `curl`,
the cookie is passed through curl stdin config instead of process arguments.
Authenticated JSON output reports only status, transport metadata, safe
top-level JSON keys, list counts, and sensitive-marker failures.

The bot sync endpoint mirrors existing Telegram bot tables into CRM without
changing the bot code. It reads `users`, optional `participants`, and optional
`bot_payments`, then creates/updates CRM clients, leads, learning shells,
marketing events, and CRM payment records with `providerMode: bot_payments`.
When the bot `users` table has `utm_source` and `last_utm_source`, CRM mirrors
them into the client, lead, bot start event, and paid attribution event so the
marketing screen can connect content -> bot lead -> payment.
The sync response separates real paid rows from technical payment records:
`paidPayments` / `payments` count only `status=paid`, while `paymentRecords`
counts every row mirrored from `bot_payments` including pending records.
When the owner opens `/api/state`, CRM also attempts the same sync safely; if
bot tables are absent, it skips with no data changes.

From a logged-in owner browser console:

```js
await fetch("/api/admin/sync/bot", { method: "POST" }).then((r) => r.json())
```

Or directly in the CRM UI:

```text
Интеграции → Telegram bot → CRM → Синхронизировать бот
```

Yandex Metrica linkage starts at the website bridge. The bridge stores `_ym_uid`
as `ym_client_id` together with UTM/ref/client id and sends it to CRM events and
site leads. The owner/sales diagnostic endpoint:

```text
GET /api/marketing/yandex
```

shows how many CRM clients and events already have `ymClientId`. To fetch
official visits, goals, sources, devices, bounce rate, and ad metrics from the
Yandex API, configure these production variables:

```bash
CRM_YANDEX_METRICA_COUNTER_ID=...
CRM_YANDEX_METRICA_TOKEN=...
CRM_YANDEX_METRICA_DAYS=30
```

When credentials are present, `/api/marketing/yandex` calls the Yandex Metrica
Reports API and returns totals, traffic sources, UTM campaigns, visits, users,
pageviews, bounce rate, page depth, and average visit duration. If credentials
are missing or Yandex returns an error, CRM keeps working and shows the exact
connection status in the marketing dashboard.

The Marketing screen also includes `Marketing action owner`, a copyable owner
handoff that turns CRM marketing events, UTM builder defaults, Yandex Metrica
aggregates, leads, paid revenue, and spend decisions into concrete actions for
CMO/sales: what to scale, what to repair, when to pause budget, which proof
supports it, and which UTM link to use. The copied text is intentionally
limited to channel, action, proof, budget gate, and UTM URL; it does not
include tokens, provider payloads, private contacts, payment keys, access
links, or secrets.
The same queue can now create dated `marketing tasks` through the existing
`/api/tasks` path with stable `marketing-action-*` duplicate protection.
Created fields stay no-secrets: channel, label, assignee, budget gate, owner
action, proof, due date, source `marketing_action`, and action type
`marketing_owner_action`; UTM links, tokens, provider payloads, cookies,
private contacts, and secrets are not persisted into tasks.

The same Marketing screen includes `Marketing launch owner`, a copyable
24-hour launch plan that turns the action queue into concrete launch steps:
channel, offer, owner, budget gate, proof, and UTM. It reuses the current
marketing events, UTM builder, channel ranking, and Metrica aggregates, and it
does not copy tokens, provider payloads, private contacts, cookies, keys, or
secrets.

## First Login

On the first start, the server creates an owner account and writes the initial
credentials to:

```text
ACTIVE/crm/data/bootstrap-admin.txt
```

For a clean production database, set the credentials before the first start:

```bash
CRM_OWNER_LOGIN=owner \
CRM_OWNER_PASSWORD='use-a-long-unique-password' \
python3 ACTIVE/crm/server.py --host 127.0.0.1 --port 8765
```

The bootstrap credential file and SQLite database are ignored by git.

Production hardening:

- `/api/auth/diagnose-login` is a local repair endpoint only. In
  `CRM_ENV=production`, it returns `not_found` and does not expose login or
  password diagnostics.
- JSON request bodies are capped by `CRM_MAX_JSON_BODY_BYTES` before parsing.
  Oversized requests return `json_body_too_large`.
- Public site/referral events are rate-limited per client and endpoint by
  `CRM_PUBLIC_EVENT_RATE_LIMIT` within `CRM_PUBLIC_EVENT_RATE_WINDOW_SECONDS`.
  Limited requests return `public_event_rate_limited` with `Retry-After`.
- CRM responses include a Content Security Policy that keeps scripts on
  `self`, allows the current Google Fonts styles/fonts, and keeps frame
  ancestors on `self`.
- Telegram bridge workers should use `CRM_BRIDGE_TOKEN` in the
  `X-CRM-Bridge-Token` header for notification delivery status updates instead
  of sharing an owner or sales session.

## Real Data Mode

Local demos can still seed generated CRM data on an empty database. For real
people, disable that behavior before the first run:

```bash
CRM_DEMO_BOOTSTRAP=0 python3 ACTIVE/crm/server.py --port 8765
```

In production `CRM_ENV=production` disables demo bootstrap by default. The
frontend reads `/api/health`; when `demoBootstrap=false` and the database is
empty, CRM stays empty until clients are created manually or imported from CSV.

Rehearse the real-data flow without touching the local CRM database:

```bash
python3 ACTIVE/crm/scripts/smoke-real-data.py
```

The smoke starts a temporary CRM with `CRM_DEMO_BOOTSTRAP=0`, verifies the
database is empty, imports deduplicated client rows, creates an invoice, updates
learning progress, writes a marketing event, and checks `/api/state` plus
`/api/integrations`.

## Scope

- Does not touch `bot/`, `bot_v2/`, `miniapp/`, or `site/`.
- First local demo run can seed generated demo data into
  `ACTIVE/crm/data/crm.sqlite3` unless `CRM_DEMO_BOOTSTRAP=0`.
- Tasks and AI-created actions persist through the local JSON API.
- AI-created tasks persist `aiSourceScreen`, `aiActionType`, and
  `followUpStatus`, so `Джарвас` and `Отчёты` can show which screen created the
  action and whether the team recorded a result or closed the loop.
- `Джарвас` also includes a copyable `AI follow-up owner` handoff inside the
  existing AI task panel. It respects the current source/follow-up filters and
  copies only safe task title, source, action type, status, assignee, owner
  action, and proof requirement; it omits contacts, access links, payment
  links, provider payloads, prompts, cookies, tokens, credentials, and private
  client data. The shared local copy-button smoke includes this handoff so the
  next Playwright-capable run can click the existing
  `data-copy-jarvas-follow-up` control and verify the visible
  `AI follow-up скопирован` status. The same panel can now create dated
  `jarvas_follow_up` CRM tasks through the existing `/api/tasks` path for
  filtered AI tasks that are not closed with proof, using stable
  `jarvas-follow-up-*` duplicate protection, safe task metadata only, and a
  guard that excludes already-created Jarvas follow-up tasks from becoming
  follow-up-of-follow-up work.
- The Clients screen includes `Клиентский follow-up owner`, a copyable filtered
  queue for clients who need payment, progress, or task follow-up. It reuses
  CRM clients, payments, tasks, and progress, opens the existing Client 360
  drawer from each row, can create missing next-touch tasks without duplicates,
  and keeps copied text free of secrets, payment keys, access links, and
  private credential details.
- The Client 360 drawer includes `Передача клиента owner`, a copyable handoff
  for the selected client that tells curator/sales what to do next and what
  proof to write back, without copying contacts, payment URLs, access links,
  provider payloads, tokens, cookies, or private client data.
- The owner API also exposes `GET /api/admin/clients/follow-up`, an
  authenticated client follow-up summary for production smoke checks and owner
  operations. It prioritizes payment overdue/open, learning-progress risk,
  overdue tasks, missing task results, and AI follow-up gaps without returning
  contacts, payment links, provider payloads, private access URLs, credential
  material, or raw provider responses.
- The main `Главная` dashboard includes a copyable `daily pulse owner` block
  that compresses weekly summary risk, follow-up owner rows, open task result
  gaps, alert/SLA pressure, and the next integration smoke into one current-day
  owner note with visible last-copy evidence. The same dashboard includes
  `QA daily pulse owner`, a copyable browser/click QA checklist for the daily
  pulse selector and expected post-click evidence. `Evidence daily pulse owner`
  adds a compact proof window for the same flow: current pulse signals, session
  copy statuses, source helpers, and the browser/click gap that must still be
  closed before claiming a pass. Local Chrome DOM QA has verified that the
  refreshed Главная dashboard loads without the render fallback and that the
  daily pulse, QA daily pulse, and evidence daily pulse copy controls update
  visible last-copy evidence.
- The Tasks screen can copy the current open slice as a day plan or weekly
  plan for Telegram/team chat; the weekly export groups work by assignee so the
  owner can delegate without reopening the CRM.
- The `Автозадачи` block also has a no-secrets `critical handoff` export and a
  one-click `Создать критичное` batch for the current high-priority
  suggestions. The batch reuses the existing task persistence, skips already
  open `autoKey` duplicates, and refocuses the owner onto today's task slice.
- The Tasks screen has a `Гигиена` slice for open work without an assignee,
  due date, or client link, and copied plans include the same missing-field
  context. If an assignee is missing, the card and copied plans also suggest a
  recommended owner and let the owner assign that person in one click. If a
  due date is missing, the same card now suggests the next deadline and lets
  the owner set it in one click. If client context is missing and the task
  text matches a clear CRM client, the same hygiene flow suggests that client
  and lets the owner bind the task in one click. If no safe client match exists,
  CRM marks the task for manual client verification in the card, copied plans,
  and hygiene counter instead of guessing. The Tasks screen also has a
  `Разбор гигиены` owner review block with a copied text export, so unresolved
  hygiene work can be sorted by risk and delegated without opening every task.
  A separate `Сводка гигиены` block groups the same gaps by missing field and
  assignee, with a copied summary for owner planning. A `Передача гигиены`
  block groups the same cleanup by recommended role or owner, with a copied
  handoff note for team chat. Each handoff row can also open the matching
  hygiene task slice by recommended recipient, even when the task is still
  assigned to someone else or has no assignee yet. The handoff block shows what
  will be copied and keeps a visible last-copy confirmation with recipients,
  task count, overdue/stale pressure, and manual client-check count. The Tasks
  screen also has a `QA задач` checklist that turns the current hygiene,
  handoff, one-click fix, manual-client, and copied-text state into a copyable
  browser/click QA plan for the owner or tester. A separate `QA отчёт задач`
  block turns the same current slice into a short copyable owner summary of
  open task pressure, one-click fixes, manual client checks, handoff readiness,
  and browser-QA work still requiring real clicks. The same screen now includes
  `Контроль ответственности`: an owner-facing summary by responsible person
  that combines open/done work, overdue, stale, hygiene, missing-result, and
  high-priority pressure into one copyable standup note. `Отчёты` now includes
  the same responsibility slice as a copyable execution-report block for daily
  or weekly owner reporting, plus a `Движение задач` block that aggregates the
  task audit journal by actor and copies a movement report for owner review.
  `Свежесть аудита owner` adds a copyable proof layer over the existing audit
  log: latest audit fact, 24-hour and 7-day windows, task audit, AI/Jarvas
  audit, and access/integration/payment coverage, without exposing private
  audit payloads or claiming browser/click QA. `Proof board owner` then
  combines task movement, audit freshness, AI/Jarvas, integration QA, and QA
  closure into one copyable board of current proof contours and the next fact
  needed before review, again without claiming browser/click QA. `Review
  packet owner` then packages Proof board, Risk digest, Weekly review,
  Follow-up, and QA closure into one copyable weekly-review handoff for the
  owner, still without claiming browser/click QA. `Протокол review owner` then
  turns that packet, weekly review, and follow-up queue into a copyable
  post-review record of decisions, responsible people, due windows, expected
  facts, proof, and next follow-up. A
  separate `Итог недели задач` report combines responsibility pressure and
  audit-backed movement into one copyable weekly execution summary for the
  owner, without claiming browser/click QA has passed. `Тренд исполнения задач`
  adds compact today/7-day/30-day windows for created, updated, moved, resulted,
  and closed task work, with a copyable trend report for owner reviews. A
  `План действий owner` report turns responsibility, weekly execution, trend,
  and audit signals into a short copyable decision plan for the next owner
  task review. `Контроль решений owner` then isolates which decisions still
  need evidence of closure and copies a follow-up note for the next task review.
  A final `Недельная сводка owner` block compresses the current task
  plan/control, active alerts, finance pressure, and marketing decision into
  one copyable management artifact for the weekly owner review. `Риск-дайджест
  owner` then turns weekly summary, alerts/SLA, finance reserve, marketing
  attribution, and integration QA into a short risk queue with an owner action,
  evidence source, and checkpoint for each contour. `Следующий weekly review`
  turns that summary and decision-control evidence into a copyable agenda:
  opening risk, closure proof, critical contours, and the next owner
  checkpoint. `Follow-up owner` converts the review agenda into a
  copyable follow-up queue with responsible person, due window, expected fact,
  and required evidence after the review. `Интеграционный контроль owner`
  brings the same Claude-direction QA board into `Отчёты`, so Site, Bot, Mini
  App, and Presentations become a weekly owner QA contour with evidence, risk,
  next owner decision, and a copyable integration QA note without editing those
  external zones. That integration-QA contour now also appears as its own step
  inside `Следующий weekly review`, so unresolved external-direction QA creates
  a visible follow-up item instead of staying separate from the owner ritual.
  `Пульс недели owner` then compresses weekly summary, task trend, follow-up,
  integration QA, and durable QA baseline into one copyable executive pulse for
  the owner before the weekly review. It reuses existing report helpers and
  does not claim a new browser/click QA pass. `QA closure owner` sits between
  the QA plan and QA debt as a copyable closure handoff: first open click gap,
  durable baseline, session coverage, remaining debt, selector/contour, and
  required proof after a real click. It reuses existing QA helpers and does not
  claim a new browser/click QA pass. `QA baseline owner` now sits
  before the session-only QA blocks and records the durable owner copy controls
  already confirmed by earlier Chrome DOM runs, so the owner can reuse a stable
  QA baseline even after a reload. `QA долг owner`
  then lists the browser/click checks that still need a real
  runner across Главная, Задачи, Отчёты, and Интеграции, including selectors,
  expected visible evidence, current session evidence, and the next QA action.
  The task rows include `Контроль ответственности задач`, `QA задач`, and
  `QA отчёт задач`, so task QA debt is visible from owner reports even when the
  browser runner is unavailable. A separate `QA покрытие owner` block now
  compresses the same owner QA contour into one session ledger: what is already
  confirmed on dashboard/tasks/reports/integrations, where the first remaining
  browser gap sits, and what should stay the next QA baseline for weekly
  control. `QA план owner` turns the remaining open gaps into the next
  prioritized handoff: task clicks first, integration clicks second, then other
  contours, with selectors and required visible proof but no browser-pass claim
  until a real runner clicks them. Local Chrome DOM QA has verified the report
  copy controls for `Риск-дайджест owner`, `Следующий weekly review`,
  `Follow-up owner`, and `QA долг owner` with visible last-copy evidence; the
  new task selector rows still require their own stable browser/click pass.
- Login uses PBKDF2 password hashes and server-side sessions in HttpOnly cookies.
- Login attempts are rate-limited before a temporary block.
- Server-side RBAC scopes clients, tasks, payments, budgets, and audit data.
- The owner can create employee accounts, assign roles, reset passwords,
  activate or block access from the CRM `Доступы` screen.
- Blocking an employee or resetting a password revokes all of that user's
  active sessions.
- `Доступы` also includes `Ревизия доступов owner`: a copyable owner checklist
  for active accounts, owner-role pressure, blocked users, and latest account
  creation proof. The copied text intentionally excludes passwords, invitation
  links, reset links, secrets, and private credential details.
- `Доступы` also includes `Передача доступов owner`: a copyable onboarding and
  offboarding handoff that lists each employee's role, access status, owner
  action, and proof needed for the next review. Rows reuse the existing
  employee setup action, and copied text excludes invitations, reset links,
  passwords, tokens, secrets, and private credential details.
- Employee invitations and password recovery use short-lived one-time links
  generated by the owner from the CRM.
- The `Интеграции` screen shows incoming site/API events, connector status,
  event types, UTM sources, campaigns, referral codes, and recent payloads.
- The `Интеграции` screen also shows `QA направлений Claude`: Site, Bot, Mini
  App, and Presentations stay owned by the Claude workflow, while Codex tracks
  the CRM integration contract, verified evidence, next smoke step, and a
  copyable QA handoff without editing those external code zones by default.
  `Следующий integration smoke` then selects the first external contract that
  is not fully working, shows the owner action and current proof, and copies a
  safe smoke note for Claude/strategy follow-up without claiming browser QA has
  passed. `Integration boundary owner` adds a separate copyable boundary ledger:
  CRM role, external-zone no-edit rule, current evidence, and proof still
  needed for Site, Bot, Mini App, and Presentations. Its selector is also part
  of `QA долг owner`; browser/click QA is only claimed after a real runner pass.
- `Connector diagnostics owner` on `Интеграции` gives the owner a copyable
  no-secrets diagnostic across Yandex Metrica, YooKassa payments, Telegram bot
  sync, Site/API inbox, and Telegram outbox. It copies aggregate status, owner
  action, and proof needed for the next smoke, but not tokens, keys, provider
  payloads, private contacts, access links, or credentials. The local
  `scripts/smoke-copy-buttons.js` browser/click smoke includes this copy
  control, so the next Playwright-capable environment can verify the
  connector handoff without a one-off command.
- `Telegram delivery tasks` on `Интеграции` turns failed or stale-pending
  outbox rows into today's CRM tasks through existing task persistence. The
  action skips duplicate open work with stable `notification-delivery-*`
  `autoKey` values and sends the owner to `Задачи` for execution.
- `Regression guard owner` on `Интеграции` gives the owner a copyable
  no-secrets checklist for proof gaps that must not be closed by static checks
  alone: production asset parity, browser/click QA, connector diagnostics,
  integration boundaries, and the next smoke handoff.
- Curators only receive their assigned students; curator and methodologist
  responses do not include payment amounts.
- Login, client, import, task, and AI-action changes are written to the audit log.
- `POST /api/ai/recommendation` can turn a recommendation into a persisted
  task, alert, and audit record.
- `POST /api/payments/invoice` creates a pending invoice/payment from CRM,
  updates the client to payment-waiting, and records attribution/integration
  events.
- `POST /api/webhooks/yookassa` accepts payment notifications, updates payment
  status, marks paid clients, writes marketing attribution, and records the raw
  integration event.
- `GET /api/finance/report`, `GET /api/marketing/attribution`, and
  `GET /api/marketing/channels` expose server-side owner/sales dashboards for
  real integrations instead of relying only on frontend calculations.
- `GET /api/budgets` and `PATCH /api/budgets/{id}` let the owner maintain
  finance limits server-side with audit history.
- `GET /api/referrals/summary`, `GET /api/referrals/{client_id}`,
  `GET /api/referrals/me`, `POST /api/referrals/share-event`, and
  `POST /api/referrals/recalculate` provide the backend contract for the CRM
  Barakah dashboard and future Mini App personal contribution widget.
- Clients can be created and edited from the CRM.
- Existing people can be imported with `clients-import-template.csv`.
- `scripts/smoke-real-data.py` verifies the empty-real-database and import
  path in an isolated temporary database.
- `scripts/smoke-management-api.py` verifies the running owner management APIs:
  finance, marketing, budgets, referrals, and integrations.
- If the API is unavailable, the frontend falls back to demo mode.
- Includes role-based views, notification center, AI actions, 360 client cards, marketing attribution, finance budgets and audit log.
- `Отчёты` includes `План на сегодня owner`, a copyable current-action queue
  that combines risk digest, follow-up, AI tasks, and weekly summary into what
  the owner should decide now, who owns it, and which proof must close it. The
  same screen also includes AI slices by source screen, action type, and
  follow-up state for owner review.
- Active alerts can be resolved by an authorized user; the resolution remains
  in storage and audit while disappearing from the active queue.
- Includes finance sub-tabs for taxes, payroll, bot token costs, referral payouts, and charity.
- Finance reserves charity/sadaqa at 20% of paid revenue. Bot token costs are
  a forecast from the current participant count and the Sonnet 4.6 operating
  model: about $1-3 per 100 participants per month in normal usage, using the
  configured `CRM_USD_RUB_RATE`/frontend rate for RUB display.
- The `Финансы` screen includes `Контроль оплат owner`: owner/sales see open
  non-paid invoices sorted by paid-client/payment mismatch, YooKassa checkout
  without provider id, missing-link, overdue, and status-sync risk. They can
  copy a clean payment-control note, open the invoice flow, or run the
  existing YooKassa status check from the same money surface. The same queue
  can now create dated `finance tasks` through the existing `/api/tasks` path
  with stable `finance-payment-*` duplicate protection. Created fields stay
  no-secrets: safe client id/name, assignee, amount, status/risk type, owner
  action, proof, due date, source `finance_control`, and action type
  `finance_payment_control`; payment links, provider payloads, keys, tokens,
  owner cookies, and private client data are omitted.
- The same screen includes `Сверка оплат owner`: owner/finance can compare CRM
  payment rows with `invoice.created` and paid marketing events before a money
  report, copy the reconciliation queue, and avoid copying payment links,
  provider payloads, keys, or private client data.
- The same screen includes `Денежный фокус owner`: owner/finance can copy one
  daily money agenda that ranks reserve gap, paid-client/open-payment
  conflicts, red payment queue, missing links, reconciliation gaps, YooKassa
  status-sync focus, and budget overspend with proof requirements. The copied
  agenda omits payment links, provider payloads, keys, tokens, owner cookies,
  credentials, and private client data.
- `Команда` includes `Team review owner`: owner can copy a team review queue
  ranked by overdue tasks, open tasks without results, closed tasks without
  result/proof, payment-risk clients, learning-risk clients, and open alerts.
  The same queue can create `Learning recovery` CRM tasks for learning-risk
  clients through the existing `/api/tasks` path with
  `team-learning-recovery-*` duplicate protection. Created fields are limited
  to safe client id/name, curator/assignee, progress %, retention risk, owner
  action, proof, and due date; contacts, payment links, access links, provider
  payloads, credentials, owner cookies, and private client data are omitted.
- The same `Команда` screen includes `Role load owner`: owner can copy a
  role/workload handoff that connects CRM roles, active users, allowed screens,
  assigned clients, open/overdue tasks, proof gaps, payment risk, learning
  risk, and unmapped external work. The copied text includes only aggregate
  role workload, owner action, and proof, and omits contacts, access links,
  invite/reset links, cookies, tokens, provider payloads, and credential
  material.
- Includes Barakah/referral dashboard and per-client referral cards with invited people, charity, payouts, and good deeds.
- Client 360 cards include a payment panel and invoice form for owner/sales.
- The finance receivables block also exposes a quick invoice action for
  owner/sales.
- `Контроль оплат owner` sits above the regular finance reports and turns the
  same payment data into a daily owner action queue with proof requirements
  for each risk, without copying payment secrets, provider keys, or private
  payment payloads.
- Designed as a premium frontend prototype ready to connect to PostgreSQL/API.
- Backend draft: `backend-schema.sql`.
- API draft: `api-contract.md`.
- Website-to-CRM routing: `docs/WEBSITE_ROUTING.md`.
- Demo checklist: `docs/DEMO_CHECKLIST.md`.
- Working local API: `server.py`.
- Full test suite: `python3 -m unittest discover -v tests`.

## Import Real Clients

Open `Клиенты` and select `Импорт CSV`.

Supported columns:

```text
ФИО;Телефон;Telegram;Telegram ID;Пол;Источник;Программа;Уровень;Неделя;Оплата;Статус;Этап;Куратор;Реф;UTM
```

Use `clients-import-template.csv` as a starting point. Import creates a client,
source record, learning progress and payment record when the amount is greater
than zero.

Repeated imports update matching clients instead of duplicating them when
`Телефон`, `Telegram` username or `Telegram ID` matches an existing record.

## Website Integration

Run the CRM:

```bash
python3 ACTIVE/crm/server.py --port 8765
```

Run the site:

```bash
python3 ACTIVE/crm/scripts/dev-site-proxy.py --port 8788
```

Open the site with attribution:

```text
http://127.0.0.1:8788/?utm_source=telegram&utm_medium=post&utm_campaign=june_launch&ref=IQB-0011
```

CTA clicks now create website leads in CRM. A later form submission with name,
phone or Telegram updates the same lead by its browser ID.
- `POST /api/events` stores the raw incoming event in the integration inbox and
  also normalizes it into the marketing attribution stream when possible.
- `POST /api/site/leads` creates a `Новый лид`, stores UTM/ref attribution, and
  opens a sales task `Связаться с новым лидом`.
- Root `crm-bridge.js` enriches leads with page, title, offer, clicked button,
  inferred program, `websiteClientId`, UTM and ref. The current public bot is
  `@iqbaraka_bot`. Telegram/payment CTAs use beacon plus keepalive delivery
  before the browser leaves the page.
- `docs/WEBSITE_ROUTING.md` contains the production `/api` routing checklist
  and smoke command for the live root site. Locally,
  `scripts/dev-site-proxy.py` serves the root website and proxies `/api/*` to
  the CRM backend so the demo behaves like production routing.
- Reusable CRM prompt: `BUSINESS_CRM_MASTER_PROMPT.md`.
- Reusable local skill template: `business-crm-architect/SKILL.md`.

## AI Integration Path

- Frontend already has AI recommendation surfaces for owner, finance, marketing, and client cards.
- `POST /api/ai/recommendation` already exists locally and can create tasks,
  alerts, and audit records from the AI buttons.
- Production step: replace local recommendation rules inside that endpoint with
  a model-backed recommendation engine.
- API payload should include role, screen, client context, finance model, marketing channel metrics, tasks, and allowed actions.
- API response should return: priority, recommendation, next action, message draft, confidence, and audit log text.
- Telegram bot can reuse the same endpoint for daily owner summaries, curator nudges, and client message drafts.
- Mini App should use `GET /api/referrals/me` for the same personal Barakah widget shown in CRM.

## YooKassa Webhook

Create a CRM-side invoice:

```text
POST /api/payments/invoice
```

The client card has a `Выставить счёт` action for owner/sales. If production
YooKassa credentials are configured, CRM creates a real YooKassa checkout and
stores the provider confirmation URL. Without credentials CRM still creates a
pending invoice record, but marks it as `providerMode: placeholder` and returns
a temporary CRM return URL so the team does not confuse it with a real payment
link.

Recommended production checkout variables:

```bash
CRM_YOOKASSA_SHOP_ID='your-shop-id'
CRM_YOOKASSA_SECRET_KEY='your-secret-key'
CRM_PAYMENT_RETURN_URL='https://iq-barakah.ru/iq-barakah.html'
```

Local/test webhook endpoint:

```text
POST /api/webhooks/yookassa
```

Production webhook verification uses the payment identifier from the incoming
notification and re-checks the current payment through the YooKassa API using
`CRM_YOOKASSA_SHOP_ID` and `CRM_YOOKASSA_SECRET_KEY`. The CRM does not require a
custom `X-Webhook-Secret` header from YooKassa. Successful payment events update
the payment, client card, marketing attribution, integration inbox, and audit
log.

Manual reconciliation for owner/sales:

```text
POST /api/payments/sync-yookassa
```

The request may include `clientId` and/or `invoiceId`. CRM checks open real
checkout payments in YooKassa by `providerPaymentId`, updates the same payment
record, and marks the client paid if YooKassa returns a succeeded payment. The
client card shows `Проверить оплату` for open real checkout invoices.

## Alert Control Center

The `Уведомления` screen separates active risks from resolved history and
supports status, severity, and business-area filters. Closing an alert keeps
the result, employee, timestamp, and audit record.
It also includes `SLA handoff owner`, a copyable owner handoff for breached,
due-soon, and executive alerts. The copied text includes only alert type,
responsible owner, SLA state, escalation action, and proof requirement; it
omits contacts, access links, provider payloads, cookies, tokens, and private
client data.

The API also supports server-side history filters:

```text
GET /api/alerts?status=resolved&severity=danger&q=просрочка
GET /api/alerts?sla=breached
POST /api/alerts/{id}/resolve
```

Every response remains role-scoped: curators and methodologists cannot use
history filters to inspect alerts outside their permitted clients or ownership.
Alert responses include SLA fields so the owner can see breached, due-soon,
met, and active response timing without exporting the data.

Operational alerts are also generated from real API changes:

- creating an invoice opens an `Ожидает оплату` signal for sales;
- a successful YooKassa webhook resolves that invoice signal automatically;
- `POST /api/progress` opens a learning-risk signal when progress is below 35%
  or `retentionRisk=high`;
- restored learning activity resolves the same signal without deleting history.
- `POST /api/tasks` and `PATCH /api/tasks/{id}` open or resolve task-breach
  signals when a task is due today, overdue, done, or rescheduled;
- `POST /api/finance/check` opens or resolves the cash-reserve signal against
  the owner-defined reserve floor.

## Telegram Notification Outbox

CRM now prepares Telegram delivery without changing the existing bot. Critical
alerts are written to an internal outbox:

```text
GET /api/notifications/outbox?status=pending
POST /api/notifications/outbox/{id}/mark
```

The future bot bridge can poll `pending`, send the message, then mark it
`sent` with a Telegram message id or `failed` with an error. If an alert is
resolved before delivery, the pending notification is cancelled and kept for
audit.

For production bridge automation, configure a long random `CRM_BRIDGE_TOKEN` on
the CRM server and send it as `X-CRM-Bridge-Token`. Owner/sales sessions still
work for CRM UI checks, but the bridge token is the safer worker contract.

Bridge-worker contract smoke:

```bash
CRM_URL=http://127.0.0.1:8765 python3 ACTIVE/crm/scripts/smoke-telegram-bridge-worker.py --result sent
CRM_URL=http://127.0.0.1:8765 python3 ACTIVE/crm/scripts/smoke-telegram-bridge-worker.py --result failed
CRM_URL=http://127.0.0.1:8765 CRM_BRIDGE_TOKEN=... python3 ACTIVE/crm/scripts/smoke-telegram-bridge-worker.py --result sent
```

The smoke creates a safe pending AI sales notification, claims it from
`notification_outbox`, and marks it `sent` or `failed` through the existing
status endpoint. It does not call Telegram, read bot tokens, print cookies,
or expose private delivery payloads.

## Shared account projection

Telegram users supply canonical referral_code and referred_by; previous CRM codes remain referralAliases. Client 360 reads shared tracker deed/day totals, latest wheel scores and muhasaba count/latest date, without reading reflection answers. PostgreSQL source tables remain authoritative; CRM does not write to them. Without optional source tables the card displays unavailable data rather than a saved default score.
