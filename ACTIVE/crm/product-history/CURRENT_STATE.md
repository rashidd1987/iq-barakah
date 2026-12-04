# Current State

Updated: 2026-08-12

## Product goal

IQ Barakah CRM is intended to become the owner's single operating system for
money, clients, sales, learning, marketing, team execution, referrals, Barakah
metrics, notifications, and AI-assisted actions.

## Working now

- The `Интеграции` screen now includes a `Пользователи приложения` panel. It
  derives the visible application audience from the existing Telegram
  `users/participants` sync already used by CRM, shows total users, activity
  within seven days, users with progress, users without progress, and the
  latest activity rows. Each row opens the existing Client 360 drawer, and the
  owner can refresh the panel through the existing bot sync. This does not
  claim a PWA open/session event when the source data does not contain one; a
  real PWA activity feed still requires an explicit event contract outside CRM.
  No bot, Mini App, PWA, or site code was changed.

- The `Клиенты` screen now starts with a `Где теряем клиентов` movement map
  derived from the active client filters. It groups existing records by
  program, level, and step; shows the current volume, risk share, unpaid
  count, and up to three clickable people per row. Clicking a person opens the
  existing Client 360 card. This is an honest current-base risk view, not a
  cohort conversion claim, because the CRM does not yet store full step-entry
  history. No new backend entity or endpoint was added, and bot, Mini App, PWA,
  and site code were not changed. Local JS, Python, frontend, RBAC, and
  product-history checks passed; live rollout remains to be verified.

- The client learning overview now adds a more presentation-ready first layer:
  average progress, distribution across five progress bands, and a clickable
  `Кому нужна поддержка сегодня` list ranked by existing payment, progress, and
  inactivity signals. The step map remains below as the detailed drill-down.
  It uses only the active filtered client records and adds no backend route or
  new entity. Local JS, frontend, and product-history checks passed; live
  rollout remains to be verified.

- The learning dashboard now excludes clearly marked test, smoke, demo, and
  mobile smoke records from owner metrics while keeping them in the full client
  table. It labels the excluded count, shows the 12 most important step groups,
  and sends the owner to the table for the complete list. This prevents
  technical leads from making a real learning step look like a 100% failure.
  The new local bundle is `owner-qa-20260809b`.

- The learning dashboard has been reshaped into a real owner overview:
  headline totals, a 30-step distribution chart, a separate `Кто ещё не
  начал` chart by level, progress distribution, and only then the support and
  risk drill-downs. The synchronized local bundle is now
  `owner-qa-20260809c`; full local CRM tests pass.

- The `ещё N` indicator in the step risk map is now actionable. It opens the
  complete list of learners on that program/level/step, and each learner opens
  the existing Client 360 drawer. The synchronized bundle is now
  `owner-qa-20260809d`.

- Security hardening now escapes all CRM-controlled values rendered by the
  client AI panel, including client metadata, task identifiers, and generated
  message text, before inserting them into HTML. In production, YooKassa
  webhook intake now re-checks the payment through the official YooKassa API
  using `CRM_YOOKASSA_SHOP_ID` and `CRM_YOOKASSA_SECRET_KEY`. `/api/ready` and
  `manage.py doctor` expose safe integration warnings for missing YooKassa,
  Telegram bridge, and configured Yandex.Metrica credentials without exposing
  secret values or making ordinary CRM readiness fail. The `.env.example`
  contract now includes the YooKassa shop/API credential placeholders. Local JS/Python
  syntax, frontend binding, and auth/RBAC security tests passed. This follow-up
  is live on `https://crm.iq-barakah.ru`: `/api/ready` is ready with PostgreSQL,
  root references `app.owner-qa-20260731a.js`, the bundle returns HTTP 200 with
  security headers, and anonymous `/api/state` remains 401. The live readiness
  response currently has `warnings: []`, confirming the Amvera variables are
  loaded. Authenticated owner proof, a real YooKassa sandbox payment, and real
  Telegram delivery remain open. The current frontend uses
  `app.owner-qa-20260731a.js` with the existing CSS bundle.

- Premium responsive CRM interface with owner navigation.
- Owner, clients, funnel, finance, marketing, Barakah, alerts, tasks, team,
  reports, opinion leaders, access, and integrations views.
- Approximately 100 demo students for realistic segmentation and dashboards.
- Three learning levels represented as Roman numerals: I, II, III.
- Segmentation by payment, gender, level, program, status, source, and curator.
  Current CRM program options are `IQ Barakah Старт`,
  `Путь IQ Barakah - 5 000 ₽/мес`, `Поток`, and `Лидер Уммы`.
- Client 360 view with program, payment purpose, learning progress, referrals,
  good deeds, Quran pages, tasks, and recommendations.
- `Клиенты` / `Единая база` now shows a `Вход` column with the lead entry date
  and time. The UI uses `createdAt` / `created_at` / lead `firstTouch` /
  legacy `created` in that order, and date-only legacy rows say
  `время не записано` instead of inventing a timestamp. New website leads save
  the exact `createdAt` timestamp into both `createdAt` and `created` so future
  rows can show the time they entered CRM. Production root now references
  `owner-qa-20260713b` / `client-entry-time-20260713b`, direct live JS/CSS
  markers were verified, and `/api/ready` returned ready.
- `Лидеры мнений` is now a separate owner/sales CRM tab for audience partners:
  it derives rows from existing `referralCode` / `referredBy` client data,
  shows the Telegram `start=ref_...` link that can be issued to a leader,
  invited/paid/revenue/payout metrics, partner status, and the next owner
  action. The tab includes a copyable no-secrets partner plan and keeps payout
  accounting in the existing `Баракат` referral workflow. This CRM slice does
  not modify the Telegram bot, Mini App, or site. Production root now
  references `owner-qa-20260714a` / `influence-leaders-20260714a`, direct
  live JS/CSS markers were verified, and `/api/ready` returned ready.
  The same tab now has `Создать задачи по лидерам`: the current leader rows
  become CRM tasks through the existing `/api/tasks` path with stable
  `influence-leader-activation-*` duplicate protection, `source:
  influence_leaders`, `aiActionType: influence_leader_activation`, and
  `aiSourceScreen: leaders`. Created task fields stay no-secrets: leader
  label, status, invited/paid/unpaid counts, revenue/payout summary, owner
  action, proof, assignee, priority, and due date only. Production root now
  references `owner-qa-20260714b` / `influence-leader-tasks-20260714b`,
  direct live JS/CSS markers were verified, and `/api/ready` returned ready.
- `Продажи` now includes `AI-продажник`: a CRM-side sales writer that prepares
  copyable message drafts on command for payment follow-up, diagnostic
  follow-up, reactivation, and opinion-leader activation. It derives rows from
  existing sales pipeline, client-risk, and `Лидеры мнений` helpers, can copy
  either a full sales packet or one message per row, and states that a human
  checks and sends manually. This slice does not send messages automatically
  and does not modify the Telegram bot, Mini App, or site. Copied drafts omit
  contacts, cookies, tokens, payment links, provider payloads, credentials,
  and private client data. The current local frontend bundle is
  `owner-qa-20260715a` / `ai-sales-writer-20260715a`; local static/unit checks
  passed. Production `/api/ready` returned ready, live root references the
  `20260715a` JS/CSS pair, direct live JS contains `AI-продажник`,
  `aiSalesRows`, `aiSalesMessage`, `data-copy-ai-sales-writer`,
  `data-copy-ai-sales-message`, and `AI-продажник подготовил`, direct live CSS
  contains shell/table markers, and anonymous `/api/admin/static/assets`
  remains auth-gated with HTTP 401. Browser/click proof and authenticated
  owner proof remain open.
- `AI-продажник` can now put an approved row message into the existing Telegram
  `notification_outbox` through `POST /api/sales/telegram/outbox`. The endpoint
  is limited to owner/sales CRM users, requires a client with `Telegram ID`,
  deduplicates repeated clicks by message hash, records `channel: telegram`,
  `status: pending`, `source: ai_sales_writer`, `targetClientId`, and
  `targetTelegramId`, and leaves actual delivery to the existing Telegram
  bridge/bot outbox flow. The CRM frontend shows a `В Telegram` button on
  AI-продажник rows with Telegram ID and a clear blocked state when Telegram ID
  is missing. This slice does not expose bot tokens, call Telegram from the
  browser, or modify bot, Mini App, or site code. The current local frontend
  bundle is `owner-qa-20260715b` /
  `ai-sales-telegram-outbox-20260715b`; local static/unit/RBAC checks passed,
  and production live parity is verified: `/api/ready` returned ready, live
  root references the `20260715b` JS/CSS pair, direct live JS contains
  `data-queue-ai-sales-telegram`, `queueAiSalesTelegram`,
  `/sales/telegram/outbox`, `Telegram не поставлен`, and `В Telegram`, direct
  live CSS contains shell/table markers, and anonymous
  `POST /api/sales/telegram/outbox` returns HTTP 401
  `authentication_required` with `no-store`. Local authenticated browser/click
  smoke now logs into a local CRM owner session, opens `Продажи`, clicks a real
  visible `В Telegram` button, verifies the created `pending`
  `notification_outbox` row for `source: ai_sales_writer`, verifies duplicate
  protection returns `created: false`, and performs a bridge-status smoke by
  marking that row `sent` through the existing outbox status API. This is local
  browser proof only; production authenticated owner proof and actual Telegram
  delivery by the bot/bridge remain open.
  A separate CRM-only bridge worker smoke now verifies the worker contract
  without touching bot code: it creates a safe pending AI sales notification,
  reads it from `GET /api/notifications/outbox?status=pending`, then marks it
  `sent` or `failed` through `POST /api/notifications/outbox/{id}/mark`. Both
  local `sent` and `failed` runs passed on an isolated CRM database. The smoke
  does not call Telegram, read bot tokens, print owner cookies, or expose
  private delivery payloads; real Telegram delivery by the production
  bot/bridge remains open.
- Security hardening now keeps `/api/auth/diagnose-login` as a local repair
  endpoint only; in `CRM_ENV=production` it returns `not_found` instead of
  exposing login/password diagnostics. POST/PATCH JSON bodies are capped by
  `CRM_MAX_JSON_BODY_BYTES` before parsing. Telegram outbox list/mark endpoints
  still work for owner/sales CRM UI checks, and now also accept a separate
  `CRM_BRIDGE_TOKEN` via `X-CRM-Bridge-Token` for bridge-worker status updates
  without sharing an owner or sales browser session. The bridge is a technical
  actor only and is not included in human CRM role matrices. This hardening is
  live on `https://crm.iq-barakah.ru`: `/api/ready` is ready, anonymous
  `/api/auth/diagnose-login` returns `404 not_found`, oversized anonymous JSON
  returns `413 json_body_too_large`, `/api/state` remains `401`, and a wrong
  bridge token remains `401`.
- CRM responses now include a Content Security Policy that keeps scripts on
  `self`, allows the current Google Fonts dependencies, and restricts
  frame/base/form targets to `self`. Public site/referral event intake is now
  rate-limited by `CRM_PUBLIC_EVENT_RATE_LIMIT` within
  `CRM_PUBLIC_EVENT_RATE_WINDOW_SECONDS` per client and endpoint. This
  hardening is live on `https://crm.iq-barakah.ru`: root, `/api/ready`, website
  CORS preflight, disabled diagnostics, anonymous state, and wrong
  bridge-token responses include the CSP header. Live rate-limit 429 was not
  forced to avoid writing noisy production events. This slice does not require
  signed website events yet, so the live site bridge keeps working while noisy
  repeated events can be throttled.
- Local Python API with SQLite persistence.
- Automatic PostgreSQL mode when `DATABASE_URL` is configured.
- Production Dockerfile, Docker Compose stack, and separate Amvera manifest.
- Amvera launch runbook for separate CRM app setup, PostgreSQL, environment
  variables, custom domain, preflight, website API routing, and first live lead
  test.
- Separate Amvera CRM application is deployed and running with PostgreSQL.
- Production CRM domain `https://crm.iq-barakah.ru/` is attached through Amvera
  HTTPS and returns the IQ Barakah CRM login page.
- `/api/ready` readiness check and `manage.py doctor` configuration diagnostics.
- Owner-only static asset manifest at `GET /api/admin/static/assets`: reports
  which physical JS/CSS files are referenced by `index.html`, whether they
  exist in the CRM package, SHA-256 digests, and whether versioned frontend
  bundles match canonical `app.js` / `styles.css`, without exposing
  environment variables, tokens, passwords, provider payloads, or private
  client data. The endpoint was pushed to the Amvera CRM mirror in commit
  `461b664`; production `/api/ready` returned ready after the push, but live
  endpoint parity was initially blocked by rollout 404/DNS instability. A
  later retry after follow-up commit `dac1e0d` verified production
  `/api/ready` and confirmed `/api/admin/static/assets` is live and auth-gated
  with HTTP 401 for anonymous requests. Authenticated owner response-body proof
  remains open because no owner session or secrets were used in automation.
- The owner home screen now starts with `Панель собственника`: a compact
  owner cockpit that combines today's focus, money, clients, marketing, team,
  risks,
  and result gaps into one first-screen block, then keeps the copyable launch
  queue underneath for the next eight owner actions. It reuses the existing
  digest, finance, client follow-up, marketing action, role load, alert SLA,
  and owner_today proof helpers instead of adding a new backend endpoint. The
  visible and copied cockpit text now uses owner-facing Russian labels such as
  `Панель собственника`, `Скопировать обзор`, `Следующий шаг`, and
  `ожидаемый итог`, translates helper source names into readable CRM sections,
  and guards object values so rows do not render as `[object Object]`. The
  owner home no longer renders the internal `QA daily pulse owner` or
  `Evidence daily pulse owner` panels; those helper functions remain available
  for QA/tooling, but the first screen shows only owner-facing `Панель
  собственника` and `Фокус дня`. The owner navigation is simplified to the
  primary working tabs `Главная`, `Клиенты`, `Продажи`, `Финансы`, `Команда`,
  `Задачи`, and `Отчёты`; noisy counters and symbol badges were removed from
  the visible navigation and remain inside cards/sections instead. The cockpit
  cards now include direct links to existing sections: `Проверить оплаты`,
  `Открыть follow-up`, `Проверить каналы`, `Посмотреть нагрузку`,
  `Посмотреть риски`, `Разобрать задачи`, and
  `Создать задачи на сегодня`. The current local frontend bundle is
  `app.owner-qa-20260706g.js?v=referral-payout-tasks-20260706g` /
  `styles.owner-qa-20260706g.css?v=referral-payout-tasks-20260706g`,
  synchronized with canonical `app.js` / `styles.css`. Local static/unit
  checks passed for JS syntax, frontend/product-history tests, owner-home
  QA-panel exclusion, calm navigation binding, cockpit CTA labels, client
  next-touch task binding, and asset equality. It
  includes only safe area, value, owner action, expected result, and readable
  CRM section source; it omits contacts, access links, payment links, provider
  payloads, cookies, tokens, credentials, and private client data. The shared
  copy-button smoke now also targets all three
  existing finance owner copy controls: `Контроль оплат owner`, `Сверка оплат
  owner`, and `Денежный фокус owner`, with binding tests for their selectors
  and visible status text. This is local tooling/static coverage only; a fresh
  browser/click pass for finance is still not claimed until the smoke runs in a
  Playwright-capable environment.
  No-secrets production parity for the previous `owner-qa-20260705g` bundle
  was later verified by direct curl checks. The human-copy
  `owner-qa-20260705h` bundle was pushed to the Amvera CRM mirror in commit
  `9f715c9`; production `/api/ready` returned ready with PostgreSQL and no
  issues, live root referenced the `h` JS/CSS pair, live JS contained
  `ownerDisplayText`, `Панель собственника`, `Фокус дня`,
  `Обзор собственника скопирован`, `Фокус дня скопирован`, and
  `data-copy-owner-cockpit-launch`, live CSS contained shell/workload markers,
  and anonymous `/api/admin/static/assets` returned HTTP 401/no-store.
  Authenticated production owner proof remains open because no private owner
  session cookie was used.
- Owner-only access summary at `GET /api/admin/access/summary`: reports the
  safe employee directory, pending invitation/reset handoffs, recent access
  audit facts, next owner checks, role/permission matrix, and access-risk rows
  for pending invite/reset handoffs, extra owner roles, blocked users, and
  stale access-audit gaps without exposing invitation URLs, reset URLs,
  passwords, tokens, or private credential details. Production `/api/ready` is
  healthy after the mirror commit that contains this API, and anonymous
  `/api/admin/access/summary` returns HTTP 401 with JSON
  `authentication_required` and `no-store`; authenticated owner `riskRows`
  response-body proof remains open because no owner session or credentials were
  used.
- Owner-only access session control at `GET /api/admin/access/sessions`: reports
  active CRM sessions by role/user, expiring sessions, duplicate user sessions,
  blocked-user session risk, and next owner checks without exposing session
  token hashes, cookie values, invitation/reset URLs, passwords, tokens, or
  credential material.
- Owner-only access session revocation at
  `POST /api/admin/access/sessions/revoke`: lets the owner revoke active CRM
  sessions for blocked users or one selected user, records an audit fact, and
  refuses accidental current-owner revocation. It returns only safe user
  metadata and revocation counts, while omitting session hashes, cookie values,
  and credential values. Local helper and HTTP RBAC tests pass. The API-only
  slice was pushed to the Amvera CRM mirror in commit `be125d8`; production
  `/api/ready` returned ready with PostgreSQL and no issues after the push.
  Follow-up history/graph commit `ee6540b` was later pushed successfully after
  the previous Amvera DNS blocker. A no-secrets production retry verified
  `/api/ready` and anonymous `POST /api/admin/access/sessions/revoke` now
  returns HTTP 401 with JSON `authentication_required` and
  `cache-control: no-store`, so the route is live and auth-gated. Broader
  anonymous admin-gate smoke remains blocked from this sandbox because the
  batch immediately hit DNS resolution failures for both Python networking and
  curl fallback.
  Authenticated owner response-body proof remains open because no owner session
  or credentials were used.
- Access screen `Передача доступов owner` now prioritizes owner-review,
  onboarding, offboarding, and stale-access rows before ordinary active users.
  The copied handoff tells the owner when to verify blocked-user sessions
  through the owner-only revoke API and still omits invitation links, reset
  links, passwords, tokens, cookies, session hashes, and private client data.
  The same handoff now includes `Создать access tasks`: owner-review,
  onboarding, offboarding, and stale-access rows become dated owner CRM tasks
  through the existing `/api/tasks` path with stable `access-handoff-*`
  `autoKey` duplicate protection, `source: access_handoff`,
  `aiActionType: access_review`, and `aiSourceScreen: access`. Created task
  fields stay no-secrets: employee label, role, status, stage, last-login
  label, owner action, proof, due date, source, and action type only; no
  invitation links, reset links, passwords, tokens, cookies, session hashes,
  contacts, or private client data are copied or persisted by this workflow.
  The `owner-qa-20260706j` bundle was pushed to the Amvera CRM mirror in
  commit `eb2c97a`; mirror-side preflight, JS syntax, py_compile,
  frontend/product-history tests, JS/CSS asset equality, and scoped diff checks
  passed before push. Initial no-secrets production checks after push verified
  `/api/ready` HTTP 200 ready with PostgreSQL production and anonymous
  `/api/admin/static/assets` HTTP 401/no-store, but frontend live parity is not
  claimed yet because the root still referenced the previous `20260706i`
  bundle, direct `20260706j` JS returned 404, and the next retry hit DNS
  resolution failure. A later no-secrets retry verified production
  `/api/ready`, live root `20260706j` JS/CSS references, direct JS markers
  `accessHandoffTaskRows`, `data-create-access-handoff-tasks`,
  `access_handoff`, `access_review`, and `Access handoff задачи созданы`,
  direct CSS shell/workload/cockpit markers, and anonymous static-assets HTTP
  401 with `cache-control: no-store`. The follow-up history/graph commit
  `5e9cd24` was pushed after DNS recovered. The final history/graph status
  commit `4b9b767` (`Record access handoff live proof`) was later pushed
  after the mirror DNS blocker recovered, and a no-secrets production retry at
  17:13 Moscow time again verified `/api/ready` HTTP 200 ready, live
  `20260706j` root refs, direct JS/CSS markers, and anonymous static-assets
  HTTP 401/no-store. Browser/click proof and authenticated owner proof remain
  open.
- Owner-only notification accountability at
  `GET /api/admin/notifications/accountability`: reports Telegram outbox status
  counts, failed rows, stale pending rows, attempts, age, safe alert ids, and
  next owner checks without returning notification body text, provider
  payloads, bot credentials, contacts, access links, or credential material.
  The endpoint and updated admin-gate smoke were pushed to the Amvera CRM
  mirror in commit `79e7cb8`. A later direct curl verified production
  `/api/ready` returned ready with PostgreSQL and no issues, and anonymous
  `/api/admin/notifications/accountability` returned HTTP 401 with JSON
  `authentication_required` and `cache-control: no-store`. Broader smoke
  remains blocked here because immediate Python and curl batches again hit DNS
  resolution failures for `crm.iq-barakah.ru`.
  The visible `Интеграции` screen now adds `Telegram delivery tasks` inside
  the existing outbox block: failed notifications and pending notifications
  older than 24 hours can become today's CRM tasks through the existing
  `/api/tasks` persistence path, using stable `notification-delivery-*`
  `autoKey` values to skip duplicate open work. Created task fields stay
  no-secrets: title/status/alert id, owner action, proof, source, and due date
  only; notification body text, provider payloads, bot credentials, tokens,
  contacts, access links, cookies, owner session cookies, and private client
  data are omitted. The latest owner-home presentation bundle is now
  `owner-qa-20260706f`; production live HTTP parity is verified for
  `/api/ready`, root `20260706f` refs, direct JS/CSS markers, and anonymous
  static-assets auth gate. Browser/click proof and authenticated owner proof
  remain open.
- Owner-only finance collections summary at
  `GET /api/admin/finance/collections`: reports open receivables by overdue,
  YooKassa checkout status-sync, missing payment-link, and follow-up risk,
  plus aggregate amounts and next owner checks. It returns safe internal ids
  and omits payment links, provider payloads, credential material, and raw
  payment-provider response bodies.
- Owner/sales YooKassa status sync at `POST /api/payments/sync-yookassa`
  updates existing open checkout payments while returning a redacted response:
  safe internal payment ids, invoice/client ids, statuses, paid flags, amounts,
  and coarse error categories only. It does not return provider payment ids,
  payment links, raw provider errors, tokens, secrets, or provider payloads.
  The redacted response hardening was pushed to the Amvera CRM mirror in commit
  `b679e5d`; production `/api/ready` returned ready with PostgreSQL and no
  issues after the push, and anonymous `POST /api/payments/sync-yookassa`
  returned HTTP 401 with JSON `authentication_required` and `no-store`.
  Authenticated/live YooKassa sync was not run because it can call the payment
  provider and requires a private owner session plus explicit intent.
- Owner-only client follow-up summary at `GET /api/admin/clients/follow-up`:
  reports clients that need payment, learning-progress, task-result,
  overdue-task, or AI follow-up action. It returns safe client ids, CRM status,
  aggregate payment amounts, curator names, risk labels, proof requirements,
  and next owner checks, while omitting contacts, payment links, provider
  payloads, private access URLs, credential material, and raw provider response
  bodies.
- Clients screen `Клиентский follow-up owner` now prioritizes payment, task,
  learning-progress, and missing next-touch risk in the existing client queue.
  Active or paid clients with no due-this-week contact and stale activity are
  marked as `missing_next_touch`; visible rows and copied owner text include
  risk type, next-touch count, last-activity age, owner action, and proof
  requirement while omitting contacts, payment links, provider payloads, access
  links, tokens, and private client data. The panel now also has
  `Создать next touch`, which creates missing next-touch tasks through the
  existing `/api/tasks` persistence path with stable `client-next-touch-*`
  `autoKey` values, skips already-open duplicates, and moves the owner to the
  Tasks screen for execution. The `owner-qa-20260706a` bundle is present in
  the Amvera mirror at commit `9412f00`. After an initial rollout/DNS delay, a
  later direct no-secrets retry verified production `/api/ready` ready with
  PostgreSQL, live root `20260706a` JS/CSS references, live JS markers for
  `clientNextTouchRows`, `data-create-client-next-touch`, `client_next_touch`,
  and `Next touch задачи созданы`, live CSS shell/workload markers, and
  anonymous `/api/admin/static/assets` HTTP 401 with `no-store`. Browser/click
  proof and authenticated owner proof remain open. The
  `owner-qa-20260703g` bundle was
  pushed to the Amvera CRM mirror in commit `125c4cf`; a direct production
  `/api/ready` retry returned ready with PostgreSQL and no issues. A later
  retry after follow-up history commit `0a14acd` verified live root HTML now
  references `owner-qa-20260703g`. After final mirror commit `4c09172`, direct
  live JS marker proof also passed for `missing_next_touch`,
  `clientFollowUpRiskType`, and `data-copy-client-follow-up`. Live CSS body
  proof is still not claimed because the CSS retry hit DNS resolution failure.
- Client 360 drawer now includes `Передача клиента owner`: a copyable handoff
  for the selected client that rolls up payment state, tasks, learning
  progress, source, responsible person, owner action, and proof requirement.
  The copied handoff omits contacts, payment URLs, access links, provider
  payloads, tokens, cookies, and private client data. The current frontend
  bundle is `app.owner-qa-20260703i.js` /
  `styles.owner-qa-20260703i.css`, synchronized with canonical `app.js` /
  `styles.css`. The scoped bundle was pushed to the Amvera CRM mirror in
  commit `764f36c`; production `/api/ready` returned ready, live root HTML
  references `owner-qa-20260703i`, live JS contains `clientHandoffRow` /
  `data-copy-client-handoff`, and live CSS body fetched successfully. The
  structured `smoke-admin-gates --frontend-assets` batch remained DNS-blocked
  from this sandbox. A later direct no-secrets retry reconfirmed `/api/ready`,
  root HTML, live JS markers, live CSS body, and anonymous
  `/api/admin/clients/follow-up` HTTP 401 / JSON / `no-store`. Browser/click
  QA and authenticated owner proof are not claimed yet.
- Owner-only learning progress accountability at
  `GET /api/admin/learning/progress`: reports active students with missing
  progress records, high retention risk, low progress, stale activity, overdue
  learning tasks, and missing next learning tasks. It returns safe
  student/progress metadata, owner actions, proof requirements, and next checks
  while omitting contacts, access links, payment links, provider payloads,
  prompts, tokens, passwords, and credential material. Static unit/RBAC checks
  pass locally. The API-only slice was pushed to the Amvera CRM mirror in
  commit `79d9939`; production `/api/ready` returned ready with PostgreSQL and
  no issues after the push. Anonymous live route proof is not claimed yet:
  direct `/api/admin/learning/progress` returned 404 immediately after the
  push, then retries hit DNS resolution failures from this sandbox.
  Follow-up mirror commit `b30e4fb`, which records that live route blocker,
  was later pushed successfully after the previous Amvera DNS push failure.
  A fresh no-secrets smoke and direct curl retry still could not resolve
  `crm.iq-barakah.ru` from this sandbox, so live anonymous HTTP 401 proof
  remains open.
  Authenticated owner response-body proof remains open because no owner session
  or credentials were used.
- Owner-only sales pipeline summary at `GET /api/admin/sales/pipeline`:
  reports non-paid lead and pipeline clients by stage, overdue/missing
  next-step tasks, overdue payment pressure, open payment amount, missing
  attribution, proof requirements, and next owner checks. It returns safe
  client ids and pipeline metadata while omitting contacts, payment links,
  provider payloads, access links, credential material, and raw provider
  response bodies. The API-only slice was pushed to the Amvera CRM mirror in
  commit `7facce1`. Production `/api/ready` returned ready with PostgreSQL and
  no issues after the push. A later direct anonymous curl verified
  `/api/admin/sales/pipeline` returns HTTP 401 with JSON
  `authentication_required` and `cache-control: no-store`, proving the new
  route is live and auth-gated. The broader admin-gate smoke remains blocked
  by intermittent DNS resolution failures from this sandbox. Authenticated
  owner response-body proof remains open because no owner session or
  credentials were used.
- The Sales screen now extends the existing `Продажи` workflow with
  `Sales next step owner`: owner/sales can create dated CRM tasks for overdue
  payment follow-up, overdue sales next steps, missing next tasks, missing
  attribution, and active pipeline follow-up. Tasks use the existing
  `/api/tasks` path, stable `sales-next-step-*` `autoKey` duplicate
  protection, `source: sales_pipeline`, `aiActionType: sales_next_step`, and
  `aiSourceScreen: funnel`. Created fields stay no-secrets: stage/task/payment
  counts, attribution risk, owner action, proof, due date, and assignee only;
  contacts, payment links, provider payloads, access links, cookies, tokens,
  owner session cookies, and private client data are omitted. The current
  local frontend bundle is
  `app.owner-qa-20260706h.js?v=sales-next-step-20260706h` /
  `styles.owner-qa-20260706h.css?v=sales-next-step-20260706h`, synchronized
  with canonical `app.js` / `styles.css`. Local static/unit checks passed;
  the scoped Amvera mirror commit `2dc944b` (`Deploy sales next-step tasks`)
  was pushed to `origin master` after mirror-side preflight, JS syntax,
  py_compile, frontend/product-history tests, JS/CSS asset equality, and
  cached diff checks passed. Follow-up mirror commit `19ea7f5` was pushed
  after DNS recovered. A later direct no-secrets production retry verified
  `/api/ready` ready with PostgreSQL production, live root `20260706h` JS/CSS
  references, live JS markers for `salesPipelineNextStepRows`,
  `data-create-sales-next-step-tasks`, `sales_next_step`, and
  `Sales next step owner`, live CSS shell/navigation/workload/cockpit markers,
  and anonymous `/api/admin/static/assets` HTTP 401 with `cache-control:
  no-store`. Browser/click proof and authenticated owner proof are not claimed
  for this bundle yet.
- Owner-only referral accountability summary at
  `GET /api/admin/referrals/accountability`: reports referrers, invited counts,
  paid/unpaid invited clients, referral revenue, payout, charity, Barakah
  contribution, proof requirements, and next owner checks. It omits share URLs,
  contacts, provider payloads, access links, raw provider responses, and
  credential material.
- The Barakah screen now has `Referral payout owner`: a copyable owner queue
  that ranks referral payout-ready, payout plus unpaid follow-up, and
  invited-without-payment rows before the owner closes a referral period. The
  copied handoff includes only aggregate referral metrics, payout/sadaqa
  amounts, owner action, and proof requirement; it omits share URLs, contacts,
  payment links, provider payloads, access links, cookies, tokens, and private
  client data. The same panel can now create payout-review and
  invited-without-payment follow-up tasks through the existing `/api/tasks`
  persistence path with stable `referral-payout-review-*` `autoKey` values, so
  repeated clicks skip already-open referral payout tasks. The current local
  frontend bundle is
  `app.owner-qa-20260704h.js` / `styles.owner-qa-20260704h.css`, synchronized
  with canonical `app.js` / `styles.css`; frontend binding tests now expect
  the same `auto-task-critical-20260704h` asset pair as `index.html`.
  Production `/api/ready` is healthy, but live root HTML still serves the older
  `owner-qa-20260704d` alert SLA bundle and direct `owner-qa-20260704h`
  asset fetches return 404, so live parity remains open. Browser/click proof
  and authenticated owner proof also remain open.
- Owner-only data quality summary at `GET /api/admin/data/quality`: reports
  duplicate client-name risk, clients without owners, orphan payments/tasks/
  progress/leads/notifications, and open payment amount gaps before import,
  sync, or production readiness claims. It returns aggregate counts, safe
  internal ids, issue severity, owner actions, and proof requirements while
  omitting contacts, payment links, provider payloads, credential material, and
  raw client records. The endpoint was pushed to the Amvera CRM mirror in
  commit `9ee5289`, but production `/api/ready` and anonymous admin-gate proof
  remain blocked from this sandbox because `crm.iq-barakah.ru` did not resolve
  during direct curl and `scripts/smoke-admin-gates.py` retries.
- Owner-only AI accountability summary at `GET /api/admin/ai/accountability`:
  reports AI-created tasks by source screen, action type, follow-up state,
  overdue/no-result risk, recent AI audit facts, and next owner checks. It
  returns only safe AI action metadata and omits prompts, contacts, payment
  links, provider payloads, access links, and credential material. The endpoint
  was pushed to the Amvera CRM mirror in commit `9b9deb3`; production
  `/api/ready` returned ready after the restart window, and anonymous
  `/api/admin/ai/accountability` returned HTTP 401 with JSON
  `authentication_required`, proving the route is live and auth-gated.
- Production admin-gate smoke now exists at
  `scripts/smoke-admin-gates.py`. It checks `/api/ready` plus anonymous HTTP
  401 / JSON / `no-store` gates for static assets, access summary,
  access sessions, integrations diagnostics, notification accountability,
  finance collections, task accountability, team accountability, client
  follow-up, learning progress, sales pipeline, referrals accountability, data
  quality, and AI accountability. By default it deliberately does not use
  credentials. It also has an explicit `--authenticated-owner` mode for a
  private owner session cookie from `CRM_OWNER_SESSION_COOKIE` or
  `--cookie-file`; that mode sends the cookie only to admin endpoints and
  prints redacted status, transport metadata, safe JSON key summaries, list
  counts, and sensitive-marker failures instead of response bodies or cookie
  values. When that authenticated mode falls back to curl, the cookie is passed
  through curl stdin config instead of process arguments. The smoke now falls back from Python
  networking to system `curl` on transient resolver/network errors and records
  the successful `transport`, every `attemptedTransports` value, and
  `fallback_error` when curl is attempted but also fails. It also supports
  repeatable `--path /api/admin/...` targeted checks plus `--list-paths` so
  future deploy verification can focus on one changed route while still
  checking `/api/ready` first. It now also supports no-secrets
  `--frontend-assets` parity checks: the helper reads the local physical JS/CSS
  filenames from `index.html`, verifies live root HTML references those same
  files, fetches each public asset body, and can require a marker with
  `--asset-marker asset-name:marker`. Use `--frontend-assets-only` when the
  owner needs a narrow deploy parity retry for `/api/ready`, live root HTML,
  and query-bearing public JS/CSS asset URLs without running the full anonymous
  admin-gate batch.
  A direct anonymous
  production retry on 2026-07-02 verified `/api/admin/learning/progress` is
  live and auth-gated with HTTP 401, JSON `authentication_required`, and
  `cache-control: no-store`. The broader live admin-gate batch still remains
  blocked from this sandbox because `crm.iq-barakah.ru` intermittently fails
  DNS resolution for both Python and curl during batch runs. The redacted
  authenticated owner-smoke tooling was pushed to the Amvera CRM mirror in
  commit `532c358`; production `/api/ready` returned ready with PostgreSQL and
  no issues after the push, and the root HTML still references
  `styles.owner-qa-20260702a.css` and `app.owner-qa-20260702a.js`. A
  post-push no-credentials smoke batch still failed DNS resolution inside both
  Python networking and curl fallback, so broad live batch proof remains open.
- CRM deploy mirror preflight now exists at
  `scripts/deploy-mirror-preflight.py`. It checks that the intended Amvera
  mirror path exists, is the git checkout root, contains required CRM deploy
  files, and has no dirty paths outside `ACTIVE/crm/` before any scoped
  staging/push. The current `/private/tmp/iqb-crm-amvera-repo` candidate is
  absent in this sandbox, and the discovered `iq-barakah-crm-amvera` folder is
  a nested folder that resolves to the parent dirty worktree, so deploy remains
  blocked until a clean scoped mirror is restored.
- Portable backup/restore that excludes passwords and sessions.
- Owner-only production backup creation from the running CRM app and owner-only
  DB schema diagnostics for the `payments` / `bot_payments` split, without
  exposing `DATABASE_URL` in chat or browser output.
- Owner-only Telegram bot sync from shared PostgreSQL tables: CRM can mirror
  bot `users`, optional `participants`, and `bot_payments` into clients,
  leads, learning progress, marketing events, and CRM payment rows without
  changing the production bot. Bot sync counts paid rows separately from all
  technical `bot_payments` records, so pending invoices are not shown as real
  paid orders.
- Verified migration roundtrip for 104 clients, 104 leads, 104 payments,
  104 progress records, 29 tasks, 395 marketing events, 8 budgets, 21 alerts,
  and 3 audit records.
- Password login with PBKDF2 hashes and expiring server-side sessions.
- Local bootstrap user seeding is idempotent: repeated CRM starts skip existing
  user ids/logins instead of crashing on duplicate owner credentials.
- Frontend rendering has a safe content fallback: if a screen content block
  throws at runtime, CRM shows a small owner-visible render error instead of
  leaving the content area blank. The current local frontend asset key is
  `owner-qa-20260702a` so browsers load the latest local owner-QA bundle. Because
  production caching can keep the physical `/app.js` file even when an HTML
  query string changes, frontend bundles use versioned asset filenames:
  `app.owner-qa-20260702a.js` and `styles.owner-qa-20260702a.css` in the
  current workspace. The `a` bundle adds `Marketing action owner` on
  `Маркетинг` and was pushed to the Amvera CRM mirror in deploy commit
  `51b86c9`, together with the owner-only access summary, integration
  diagnostics, and finance collections API endpoints. A later production
  parity retry verified `/api/ready`, live HTML references to
  `app.owner-qa-20260702a.js` and `styles.owner-qa-20260702a.css`, direct live
  JS markers for `Marketing action owner` /
  `data-copy-marketing-action-owner`, and direct live CSS content. Anonymous
  `GET /api/admin/clients/follow-up` also returned HTTP 401 once after the
  client follow-up API deploy, proving that new route is live and auth-gated.
  Authenticated owner response proof is still open because no owner session or
  secrets were used. A broader anonymous admin-gate batch for static assets,
  access, integrations, finance, tasks, and clients remains only partially
  checked because repeated retries again hit intermittent DNS resolution
  failures for `crm.iq-barakah.ru`. Production
  `https://crm.iq-barakah.ru/` was previously
  verified serving the `owner-qa-20260701p` cache-proof bundle after Amvera
  deploy commit `9826638`; live `app.owner-qa-20260701p.js` contains the latest
  audit freshness, proof board, review packet, and owner review minutes markers.
  The new `q` access review bundle was pushed to the Amvera CRM mirror in
  deploy commit `1f91771`. A follow-up production parity check verified
  `/api/ready`, live HTML references to `app.owner-qa-20260701q.js` and
  `styles.owner-qa-20260701q.css`, and live JS markers for
  `Ревизия доступов owner` / `data-copy-access-review`. Direct live CSS fetch
  and authenticated browser/click QA remain open because DNS resolution was
  intermittent in this sandbox after the HTML/JS checks. The newer `r` finance
  payment-control bundle was pushed to the Amvera CRM mirror in deploy commit
  `6600c19`. A follow-up production parity check verified production
  `/api/ready`, live HTML references to `app.owner-qa-20260701r.js` and
  `styles.owner-qa-20260701r.css`, and live JS markers for
  `Контроль оплат owner` / `data-copy-finance-payment-control`. Direct live CSS
  fetch and authenticated browser/click QA remain open because DNS resolution
  failed for the CSS asset after the HTML/JS checks. The local `s` bundle adds
  `Клиентский follow-up owner` and was pushed to the Amvera CRM mirror in deploy
  commit `bbb1af4`. A later production retry verified `/api/ready` and live
  HTML references to `app.owner-qa-20260701s.js` plus
  `styles.owner-qa-20260701s.css`, but direct live JS/CSS marker verification
  did not pass: `app.owner-qa-20260701s.js` returned 404 once, and later direct
  asset retries hit DNS resolution failures. Production marker parity for the
  `s` bundle is therefore still open. The newer `t` access-handoff bundle was
  pushed to the Amvera CRM mirror in deploy commit `81b91b6`, followed by
  product-history commit `b8cd965`. A final production retry verified
  `/api/ready`, live HTML references to `app.owner-qa-20260701t.js` and
  `styles.owner-qa-20260701t.css`, and live JS markers for
  `Передача доступов owner` / `data-copy-access-handoff`. Direct live CSS fetch
  still did not pass because DNS resolution failed after the HTML/JS checks;
  authenticated browser/click QA also remains open. The newer `u` connector
  diagnostics bundle adds `Connector diagnostics owner` on `Интеграции` and
  was pushed to the Amvera CRM mirror in deploy commit `09c5669`. A later
  production retry verified `/api/ready`, live HTML references to
  `app.owner-qa-20260701u.js` and `styles.owner-qa-20260701u.css`, and direct
  live JS markers for `Connector diagnostics owner` /
  `data-copy-integration-connectors`. Direct live CSS content verification
  still did not pass because DNS resolution failed after the HTML/JS checks;
  authenticated browser/click QA also remains open. The newer `v` bundle adds
  `Regression guard owner` on `Интеграции`: a copyable no-secrets guard that
  names which production asset, browser/click QA, connector, boundary, and
  next-smoke gaps cannot be treated as closed without fresh proof. It was
  pushed to the Amvera CRM mirror in deploy commit `4e4b4fc`, which also
  pushed the previous product-history follow-up. A later production retry
  verified `/api/ready`, live HTML references to `app.owner-qa-20260701v.js`
  and `styles.owner-qa-20260701v.css`, and direct live JS markers for
  `Regression guard owner` / `data-copy-integration-regression-guard`.
  Direct live CSS content verification still did not pass because
  `styles.owner-qa-20260701v.css` hit DNS resolution failure after the HTML/JS
  checks; authenticated browser/click QA also remains open.
- HttpOnly session cookies and server-side role checks on protected endpoints.
- Role-scoped API responses: curators receive only assigned students; payment
  amounts, budgets, and audit records are withheld from non-financial roles.
- Audit records for sign-in, client changes, imports, tasks, and AI actions.
- Owner-only employee administration: create account, assign role, reset
  password, block/reactivate access, and revoke employee sessions.
- The `Доступы` screen now includes `Ревизия доступов owner`: a copyable access
  review that summarizes active accounts, owner-account count, blocked users,
  latest account creation proof, and the next owner action without copying
  passwords, invitation/reset URLs, secrets, or private user credentials.
- The same `Доступы` screen now includes `Передача доступов owner`: a copyable
  onboarding/offboarding handoff for employee access status, role, owner action,
  first-login proof, and blocked-user cleanup. It reuses the existing employee
  setup action from each row and keeps invitations, reset links, passwords,
  tokens, secrets, and private credential details out of copied text.
- Owner-only `GET /api/admin/access/summary` now includes a role/permission
  matrix with aggregate active/inactive user counts, finance/integrations/user
  management capability flags, and a permission-to-role index. This extends the
  existing access summary without adding another UI wrapper and without returning
  passwords, tokens, invitation links, reset links, or private client data.
- The same access summary now includes safe `riskRows` so the owner can see
  pending invite/reset handoffs, extra active owner roles, blocked users, and
  stale access-audit gaps with next action and proof requirement. The rows keep
  invite/reset URLs, token values, passwords, secrets, and private credentials
  out of the API response.
- Owner-generated one-time invitation links and password reset links for
  employee onboarding and recovery.
- Client creation, editing, and CSV import with deduplication.
- The `Клиенты` screen now includes `Клиентский follow-up owner`: a copyable
  filtered queue that combines client payment risk, open client tasks, stale or
  missing task results, and learning progress risk into one owner action list.
  Rows open the existing Client 360 drawer, and copied text names the next
  owner/curator/sales action plus the proof required for the next review
  without copying secrets, access links, payment keys, or private credential
  details.
- Website attribution bridge for UTM, referrals, views, clicks, lead intent,
  checkout, and payment events.
- Website bridge captures Yandex `_ym_uid` as `ym_client_id`; CRM stores it as
  `ymClientId` on clients, leads, and marketing events for later Metrica API
  joins.
- The `Маркетинг` screen now includes `Marketing action owner`: a copyable
  owner workflow that turns CRM marketing events, the UTM builder, Yandex
  Metrica aggregates, leads, paid revenue, and spend decisions into concrete
  rows for what to scale, what to repair in attribution/CTA, when to pause
  budget, and which UTM link to hand to CMO/sales. The copied text includes
  only channel, owner action, proof, budget gate, and UTM URL; it does not
  include tokens, provider payloads, private contacts, payment keys, or
  secrets. The same queue now includes `Создать marketing tasks`: current
  action rows become dated CRM tasks through the existing `/api/tasks` path
  with stable `marketing-action-*` `autoKey` duplicate protection. Created
  task fields stay no-secrets: channel, label, assignee, budget gate, owner
  action, proof, due date, source `marketing_action`, and action type
  `marketing_owner_action`; UTM links, tokens, provider payloads, cookies,
  private contacts, and secrets are not persisted into tasks.
- The same `Маркетинг` screen now includes `Marketing launch owner`: a
  copyable 24-hour launch plan that turns the existing `Marketing action
  owner`, UTM builder, channel ranking, and Yandex Metrica aggregates into
  concrete launch steps with channel, offer, owner, budget gate, proof, and
  UTM. The copied launch plan omits tokens, provider payloads, private
  contacts, cookies, keys, access links, and secrets. The current production
  rollout target is `app.owner-qa-20260703k.js` /
  `styles.owner-qa-20260703k.css` loaded from `index.html` with
  `?v=9f86527`, synchronized with canonical `app.js` / `styles.css`. The
  earlier bare `owner-qa-20260703j` and `owner-qa-20260703k` direct asset URLs
  are not treated as asset parity because early direct requests returned
  Cloudflare cached 404s. The query-bearing production bundle was pushed in
  Amvera mirror commit `dc24bef`; production `/api/ready` returned ready,
  root HTML references the query-bearing `k` JS/CSS files, live JS contains
  `marketingLaunchOwnerRows`, `data-copy-marketing-launch-owner`, and
  `Marketing launch owner`, live CSS contains shell markers, and anonymous
  `/api/admin/static/assets` returns HTTP 401 with JSON and `no-store`.
  Browser/click QA and authenticated owner proof are not claimed yet.
- Integration inbox for raw incoming site/API events, connector status, event
  type counts, UTM sources, campaigns, referral codes, and recent event rows.
- The `Интеграции` screen now includes `Connector diagnostics owner`: a
  copyable no-secrets diagnostic across Yandex Metrica, YooKassa payments,
  Telegram bot sync, Site/API inbox, and Telegram outbox. It now ranks
  connector proof gates before ordinary monitoring, so visible rows and copied
  text include the gate, aggregate signal, next owner action, and proof needed
  for the next smoke without copying tokens, keys, provider payloads, private
  contacts, access links, credentials, or private client data. The connector
  proof-gates frontend bundle is `app.owner-qa-20260704c.js` /
  `styles.owner-qa-20260704c.css`, synchronized with canonical `app.js` /
  `styles.css`. The bundle was pushed to the Amvera CRM mirror in commit
  `c6203f0`; post-push direct no-secrets verification passed for
  `/api/ready`, live root HTML references, live JS connector-gate markers, and
  anonymous `/api/admin/integrations/diagnostics` HTTP 401 JSON `no-store`.
  The current local frontend bundle is
  `app.owner-qa-20260706f.js?v=owner-home-actions-20260706f` /
  `styles.owner-qa-20260706f.css?v=owner-home-actions-20260706f`, and
  includes the Telegram delivery task action described above.
  Live CSS body proof is still open because three direct CSS retries hit DNS
  resolution failure after the JS proof passed. The repeatable local
  `scripts/smoke-copy-buttons.js`
  browser/click smoke now includes the `data-copy-integration-connectors`
  control so connector diagnostics can be verified with the same safe local
  runner when Playwright is available.
- The `Интеграции` screen also includes `Regression guard owner`: a copyable
  owner checklist for proof gaps that must not be closed by static checks alone:
  production asset parity, browser/click QA, connector diagnostics, integration
  boundaries, and the next smoke handoff. It keeps the no-secrets rule and
  explicitly separates live/browser proof from local/static proof.
- YooKassa webhook intake for payment notifications, payment/client
  reconciliation, attribution events, integration inbox, and audit records.
- Finance surfaces for budgets, taxes, payroll, bot token costs, referral
  payouts, charity, plan/fact, and cash forecast.
- The `Команда` screen now includes `Team review owner`: a copyable owner
  review queue that ranks team members by overdue tasks, open tasks without
  results, closed tasks without result/proof, payment-risk clients,
  learning-risk clients, and open alerts from the loaded CRM state. It gives
  the owner a first-person team review script with action and proof
  requirements while omitting contacts, payment links, access links, provider
  payloads, credentials, and private client data. The same queue now includes
  `Создать learning recovery`: learning-risk clients become dated CRM tasks
  through the existing `/api/tasks` path with stable
  `team-learning-recovery-*` `autoKey` duplicate protection,
  `source: team_learning`, `aiActionType: learning_recovery`, and
  `aiSourceScreen: team`. Created task fields stay no-secrets: client id/name,
  assignee, progress %, retention risk, owner action, proof, due date, and
  status only; contacts, payment links, access links, provider payloads,
  credentials, owner cookies, and private client data are omitted. The current
  local frontend bundle after the access handoff task slice is
  `app.owner-qa-20260706j.js?v=access-handoff-tasks-20260706j` /
  `styles.owner-qa-20260706j.css?v=access-handoff-tasks-20260706j`,
  synchronized with canonical `app.js` / `styles.css`. The scoped Amvera
  mirror commit `be929e6` (`Deploy team learning recovery tasks`) was pushed
  after mirror-side preflight, JS syntax, py_compile, frontend/product-history
  tests, JS/CSS asset equality, and cached diff checks passed. Production
  `/api/ready` returned ready with PostgreSQL production, and anonymous
  `/api/admin/static/assets` returned HTTP 401 with `cache-control: no-store`.
  Initial live frontend parity was pending because root still referenced the
  previous sales bundle and direct `20260706i` assets returned 404; a later
  no-secrets retry after follow-up commit `55692d1` verified production
  `/api/ready`, live root `20260706i` JS/CSS references, direct JS markers
  `teamLearningRecoveryTaskRows`, `data-create-team-learning-tasks`,
  `learning_recovery`, and `Learning recovery задачи созданы`, direct CSS
  shell/workload/cockpit markers, and anonymous static-assets HTTP 401 with
  `cache-control: no-store`. Browser/click proof and authenticated owner proof
  remain open. The `owner-qa-20260703c`
  bundle was pushed to the Amvera CRM mirror in commit `7268b0c`, followed by
  status/history commit `849f76d`. A final no-secrets retry verified production
  `/api/ready`, live root HTML references to `owner-qa-20260703c`, and live JS
  markers `teamReviewPanel`, `doneWithoutResultTasks`, and `closed/no result`.
  Direct CSS body proof remains open because the CSS fetch hit DNS resolution
  failure after JS proof passed. Browser/click QA remains open because
  Playwright is unavailable here.
- The same `Команда` screen now includes `Role load owner`: a copyable
  role/workload handoff that connects CRM roles, active users, allowed screens,
  assigned clients, open/overdue tasks, proof gaps, payment risk, learning
  risk, alerts, and `external_or_unmapped` work. It tells the owner where a
  role has work without an active user, where owner access should be minimized,
  and where task proof must be closed before expanding access. The copied text
  includes only role aggregates, owner action, and proof; it omits contacts,
  access links, invite/reset links, cookies, tokens, provider payloads, and
  credential material. The current local frontend bundle is
  `app.owner-qa-20260703l.js?v=team-role-load` /
  `styles.owner-qa-20260703l.css?v=team-role-load`, synchronized with
  canonical `app.js` / `styles.css`. The scoped bundle was pushed to the
  Amvera CRM mirror in commit `b371bce`; production `/api/ready` returned
  ready, live root HTML references the query-bearing `l` JS/CSS files, live JS
  contains `teamRoleLoadRows`, `data-copy-team-role-load`,
  `Role load owner`, and `external_or_unmapped`, and live CSS contains shell
  markers. A local browser/click smoke now logs into a temporary local CRM and
  clicks both `data-copy-marketing-launch-owner` and
  `data-copy-team-role-load`; it verified the visible `todayFocus` copy
  confirmations plus `Последний marketing launch owner:` and
  `Последний role load:` status lines with no unexpected console errors.
  Authenticated production owner proof is still not claimed because no private
  owner session cookie was used.
- The owner-only `GET /api/admin/team/accountability` endpoint now mirrors that
  role-level operational view through a safe `roleLoad` section. It reports
  roles in focus, roles without an active owner, route coverage by role,
  proof-gap pressure, payment/learning risk, open alerts, and where owner
  access should be minimized before wider permissions are granted. The payload
  returns only aggregates, owner action, and proof text; it omits contacts,
  invite/reset links, cookies, access links, provider payloads, passwords,
  tokens, and credential material. Local unit and owner-admin integration tests
  pass. The backend extension and local copy-button smoke were pushed to the
  Amvera CRM mirror in commit `c9699c2`; production `/api/ready` returned
  ready after the restart window, and anonymous
  `GET /api/admin/team/accountability` returned HTTP 401 with JSON
  `authentication_required` and `cache-control: no-store`. Authenticated
  production owner response-body proof remains open because no private owner
  session cookie was used.
- The Reports screen now starts with `План на сегодня owner`: a copyable owner
  action queue that combines `Риск-дайджест owner`, `Follow-up owner`,
  AI-created task follow-up, and `Недельная сводка owner` into the current
  decision, responsible person, owner action, proof requirement, and source.
  It now also has `Создать задачи на сегодня`, which converts the current
  owner action rows into open CRM tasks with `due: Сегодня`, source
  `owner_today`, AI source screen `reports`, action type
  `owner_today_action`, proof text, owner action, and stable `autoKey`
  duplicate protection. After creation the owner is sent to the `Задачи`
  screen with the `Сегодня` slice active. The copied text and created task
  payload intentionally omit contacts, access links, provider payloads,
  tokens, cookies, passwords, and private client data. The current local
  frontend bundle is `app.owner-qa-20260703n.js?v=f161434b` /
  `styles.owner-qa-20260703n.css?v=f161434b`, synchronized with
  canonical `app.js` / `styles.css`. Local browser/click smoke on a temporary
  CRM server verified the Reports copy button, the create-tasks action,
  creation of 4 tasks, transition to the task queue, and an empty
  `consoleErrors` list. The scoped `n` bundle was pushed to the Amvera CRM
  mirror in commit `f161434`, then follow-up commit `d909837` changed the
  root asset query to `?v=f161434b` after Cloudflare cached the first
  rollout-window asset 404. Production `/api/ready` returned ready, live root
  HTML references the `n` JS/CSS files with `?v=f161434b`, live JS contains
  `createReportOwnerTodayTasks`, `data-create-report-owner-today-tasks`,
  `owner_today`, and `Задачи на сегодня созданы`, and live CSS contains
  `owner-action-buttons` plus shell markers. Authenticated production owner
  proof is not claimed because no private owner session cookie was used.
- The `Задачи` screen now includes `Proof закрытия owner`: a closure queue for
  tasks created from `План на сегодня owner`. It detects `owner_today` tasks,
  shows total/open/closed/no-result counts, and lets the owner press
  `Закрыть proof` to write a safe proof/result string and mark the task
  `done` using the existing task PATCH persistence. The current local
  frontend bundle is `app.owner-qa-20260704a.js?v=owner-proof-20260704a` /
  `styles.owner-qa-20260704a.css?v=owner-proof-20260704a`, synchronized with
  canonical `app.js` / `styles.css`. Local browser/click smoke on a temporary
  CRM server verified Reports copy, `Создать задачи на сегодня`, transition
  to the task queue, `Закрыть proof`, visible `Задача закрыта proof`, visible
  `Последнее закрытие proof`, and an empty `consoleErrors` list. The scoped
  `20260704a` bundle was pushed to the Amvera CRM mirror in commit `02d8910`.
  Production `/api/ready` returned ready, live root HTML references the
  `20260704a` JS/CSS files with `?v=owner-proof-20260704a`, live JS contains
  `closeOwnerTodayTaskWithProof`, `data-owner-today-proof-close`,
  `Proof закрытия owner`, `Задача закрыта proof`, and `owner_today`, and live
  CSS contains shell/task markers. Authenticated production owner click proof
  is not claimed because no private owner session cookie was used.
- Locally, the follow-up `owner-qa-20260704b` frontend bundle makes the
  Reports-to-Tasks loop easier to operate: `Создать задачи на сегодня` now
  leaves the Tasks screen in the `owner-today` filter, the task KPI cards show
  an `Owner today` count, and `Proof закрытия owner` includes
  `Показать owner_today` to reopen that exact task slice after proof work. The
  current local `index.html` references
  `app.owner-qa-20260704b.js?v=owner-today-focus-20260704b` and
  `styles.owner-qa-20260704b.css?v=owner-today-focus-20260704b`; both physical
  assets match canonical `app.js` / `styles.css`. Local static/unit checks pass,
  but production live parity is not claimed yet because this sandbox failed DNS
  resolution for `crm.iq-barakah.ru` before deploy verification could run.
- The Reports screen now also includes `Owner digest export`: a copyable daily
  digest that combines the current `План на сегодня owner` recommendations,
  real `owner_today` tasks, proof/result closure state, no-proof gaps, and a
  `Добить завтра` list. It answers what CRM proposed, what became work, what
  closed with proof, and what remains for tomorrow without copying contacts,
  access links, provider payloads, tokens, cookies, payment links, or private
  client data. Local browser/click smoke on a temporary CRM verified the full
  chain: Reports plan copy, `Создать задачи на сегодня`, scoped task queue,
  `Закрыть proof`, return to Reports, `Скопировать owner digest`, visible
  `Owner digest скопирован`, visible `Последний owner digest`, and
  `consoleErrors: []`. The current synchronized frontend bundle is
  `app.owner-qa-20260704h.js?v=auto-task-critical-20260704h` /
  `styles.owner-qa-20260704h.css?v=auto-task-critical-20260704h`. The bundle
  and related task-accountability proofClosure backend were pushed to the
  Amvera CRM mirror in commit `015ca88`; production `/api/ready` returned
  ready, live root references the `owner-qa-20260704h` JS/CSS files, live JS
  contains the owner digest markers, live CSS contains shell/task markers, and
  anonymous `GET /api/admin/tasks/accountability` returns HTTP 401 with
  `cache-control: no-store`.
- The `Автозадачи` block on the `Задачи` screen now also has a `critical
  handoff` copy action and a one-click `Создать критичное` batch. The handoff
  copies only the current high-priority suggestions with task title,
  responsible person, due date, client label, and reason, while omitting
  contacts, access links, cookies, tokens, provider payloads, and private
  client data. The batch action uses the existing task persistence, skips open
  duplicate `autoKey` rows, and refocuses the owner onto the `Сегодня` task
  slice after creation. The current local frontend bundle is
  `app.owner-qa-20260704h.js?v=auto-task-critical-20260704h` /
  `styles.owner-qa-20260704h.css?v=auto-task-critical-20260704h`, synchronized
  with canonical `app.js` / `styles.css`. Local static/unit checks passed.
  Browser/click QA, production live parity, and authenticated owner proof are
  not claimed yet.
- Owner-only AI accountability now also reports an `ownerToday` section inside
  `GET /api/admin/ai/accountability`. It rolls up Reports-created
  `owner_today` tasks into total/open/closed/no-result/overdue-no-result
  counts and safe rows with owner proof actions, so backend diagnostics can see
  whether the Reports -> Tasks loop actually ended in proof/result. The
  payload omits contacts, access links, provider payloads, credentials,
  tokens, cookies, prompts, payment links, and raw private task details.
  The backend extension was pushed to the Amvera CRM mirror in commit
  `aaa71a1`; production `/api/ready` returned ready with PostgreSQL and no
  issues, and anonymous `GET /api/admin/ai/accountability` returned HTTP 401
  with JSON `authentication_required` and `cache-control: no-store`.
  Authenticated owner response-body proof remains open because no private
  owner session cookie was used.
- The `Финансы` screen now includes `Контроль оплат owner`: a copyable
  payment-control queue that sorts open non-paid payments by
  paid-client/payment mismatch, YooKassa checkout without provider id,
  missing-link, overdue, and status-sync risk, then lets owner/sales open the
  invoice flow or run the existing YooKassa status check from the finance
  surface without exposing payment keys, secrets, or private payment details.
  The same queue now also includes `Создать finance tasks`: actionable
  payment-risk rows become dated CRM tasks through the existing `/api/tasks`
  path with stable `finance-payment-*` `autoKey` duplicate protection.
  Created task fields stay no-secrets: safe client id/name, assignee, amount,
  status/risk type, owner action, proof, due date, source
  `finance_control`, and action type `finance_payment_control`; payment links,
  provider payloads, keys, tokens, owner cookies, and private client data are
  omitted. The current local frontend bundle is
  `app.owner-qa-20260706l.js?v=marketing-action-tasks-20260706l` /
  `styles.owner-qa-20260706l.css?v=marketing-action-tasks-20260706l`,
  synchronized with canonical `app.js` / `styles.css`. Local static/unit
  checks passed for JS syntax, frontend/product-history tests, marketing task
  bindings, and JS/CSS asset equality. The scoped bundle was pushed to the
  Amvera CRM mirror in commit `d5af385` (`Deploy marketing action tasks`),
  followed by status commit `a944de2` (`Record marketing action deploy
  status`). A no-secrets production retry at 21:41 Moscow time verified
  `/api/ready` HTTP 200 ready with PostgreSQL production, live root references
  for `owner-qa-20260706l`, direct `20260706l` JS markers
  `marketingActionTaskRows`, `data-create-marketing-action-tasks`,
  `marketing_owner_action`, and `Marketing action owner`, direct CSS
  shell/auth/navigation/workload/cockpit markers, and anonymous
  `/api/admin/static/assets` HTTP 401 with `cache-control: no-store`. The same
  retry also verified the previously unresolved direct `20260706k` finance
  JS/CSS asset markers, so the earlier finance asset-404 blocker is closed.
  Browser/click QA and authenticated owner proof remain open.
- The `Финансы` screen also includes `Сверка оплат owner`: a copyable
  reconciliation queue that compares CRM payment rows, `invoice.created`
  marketing events, and paid marketing events before the owner trusts a money
  report. It flags paid events without payment rows, paid payments without
  paid events, open payments without payment links, and open invoices without
  invoice events while omitting payment links, provider payloads, keys,
  credentials, and private client data. The current frontend bundle is
  `app.owner-qa-20260703a.js` / `styles.owner-qa-20260703a.css`, synchronized
  with canonical `app.js` / `styles.css` locally. The scoped bundle was pushed
  to the Amvera CRM mirror in commit `7029666`; production `/api/ready`
  returned ready immediately after the push. A later retry verified live root
  HTML references `owner-qa-20260703a` and live JS contains
  `financeReconciliationPanel` / `data-copy-finance-reconciliation`; direct CSS
  body proof and browser/click QA remain open because the CSS fetch hit DNS and
  Playwright is unavailable in this sandbox.
- The `Финансы` screen now also includes `Денежный фокус owner`: a copyable
  daily decision queue above payment control and reconciliation. It rolls up
  the reserve gap, paid-client/open-payment conflicts, red payment queue,
  missing payment links, reconciliation gaps, YooKassa status-sync focus, and
  budget overspend into prioritized owner/finance actions with proof
  requirements. The copied text omits payment links, provider payloads, keys,
  tokens, owner cookies, credentials, and private client data. The current
  frontend bundle is `app.owner-qa-20260703h.js` /
  `styles.owner-qa-20260703h.css`, synchronized with canonical `app.js` /
  `styles.css`. The scoped bundle was pushed to the Amvera CRM mirror in
  commit `c10da74`; production `/api/ready` returned ready, live root HTML
  references `owner-qa-20260703h`, live JS contains `financeMoneyFocusRows` /
  `data-copy-finance-money-focus`, and live CSS body fetched successfully.
  Browser/click QA and authenticated owner proof are not claimed yet.
- AI recommendation surfaces and action drafts in the interface.
- Owner-visible `Джарвас` AI control center: shows CRM data sources used by AI,
  quick AI action levers, AI-created tasks, and AI audit rows. The AI task
  panel now includes a copyable `AI follow-up owner` handoff that respects the
  current source/follow-up filters and exports only safe task title, source,
  action type, status, assignee, owner action, and proof requirement. It omits
  contacts, access links, payment links, provider payloads, prompts, cookies,
  tokens, credentials, and private client data. The same panel now includes
  `Создать AI follow-up tasks`: filtered AI tasks that are not closed with
  proof can create dated CRM tasks through the existing `/api/tasks` path with
  stable `jarvas-follow-up-*` duplicate protection, `source: ai`,
  `aiActionType: jarvas_follow_up`, and `aiSourceScreen: jarvas`. Created task
  fields stay no-secrets: task title, source screen, action type, follow-up
  state, assignee, owner action, proof requirement, and due date only. Already
  created `jarvas_follow_up` tasks are excluded from the source rows, so the
  workflow cannot create follow-up-of-follow-up chains on repeated use. The
  current local frontend bundle is
  `app.owner-qa-20260707a.js?v=jarvas-follow-up-tasks-20260707a` /
  `styles.owner-qa-20260707a.css?v=jarvas-follow-up-tasks-20260707a`,
  synchronized with canonical `app.js` / `styles.css`. The Amvera mirror has
  runtime commit `9fda6d5` (`Deploy Jarvas follow-up tasks`) for this bundle.
  After an initial stale-root/404 rollout window, no-secrets production parity
  verified `/api/ready` HTTP 200 ready, live root `20260707a` JS/CSS refs,
  direct JS markers `jarvasFollowUpTaskRows`,
  `data-create-jarvas-follow-up-tasks`, `jarvas_follow_up`, and
  `AI follow-up tasks созданы`, direct CSS markers, and anonymous
  `/api/admin/static/assets` HTTP 401/no-store. Browser/click proof for
  `data-create-jarvas-follow-up-tasks` and authenticated owner proof remain
  open. The scoped Amvera CRM
  mirror commits `ec436ea` and `65f5a05` pushed the earlier Jarvas handoff plus
  the follow-up `20260705f`
  cache-bust to `origin master`. After the latest push, production
  `/api/ready` returned ready with PostgreSQL and anonymous
  `GET /api/admin/ai/accountability` returned HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`. A later no-secrets
  live parity retry verified `/api/ready`, live root `20260705g` refs, live JS
  owner cockpit/Jarvas markers, live CSS shell markers, and anonymous
  `/api/admin/static/assets` HTTP 401/no-store. The shared local copy-button
  smoke now includes the existing `data-copy-jarvas-follow-up` control and
  visible `AI follow-up скопирован` / `Последний AI follow-up:` checks. Local
  browser/click proof for that smoke is still not claimed because repo Node
  cannot resolve Playwright and node_repl/system Chrome aborted under sandbox
  automation. Authenticated owner proof remains open because no private owner
  session cookie was used.
- The main owner dashboard now includes a copyable `daily pulse owner` block.
  It compresses weekly summary risk, post-review follow-up, open task result
  gaps, alert/SLA pressure, and the next integration smoke into one current-day
  owner note with visible last-copy evidence. It reuses existing CRM state and
  does not add a backend reporting schema. A separate `QA daily pulse owner`
  block on the same dashboard copies the browser/click QA checklist for this
  pulse, including the DOM selector, expected post-click evidence, and the
  rule that the pass is only confirmed after a real click. `Evidence daily
  pulse owner` now sits beside those blocks and copies the current proof window:
  which pulse signals are visible, which copy statuses exist in the session,
  and which browser/click evidence is still missing. A local Chrome DOM-click
  QA pass has verified that the refreshed Главная page no longer falls back to
  `Экран не отрисовался`, loads `app.js?v=owner-qa-20260630h`, and that
  `daily pulse owner`, `QA daily pulse owner`, and `Evidence daily pulse
  owner` copy controls update visible last-copy evidence.
- Local AI action endpoint that turns allowed recommendations into persisted
  tasks, alerts, and audit records with role scoping.
- AI-created tasks now persist `aiSourceScreen`, `aiActionType`, and
  `followUpStatus`, so the owner can filter AI work by source screen in
  `Джарвас` and review AI workload by screen, action type, and follow-up state
  in `Отчёты`.
- Product-history JSONL now has regression coverage for parseability, unique
  event ids, required AI-router fields, and valid related-event links. The
  latest event stream has been repaired after duplicate owner-digest/referral
  maintenance ids and passes the uniqueness gate again.
- Production readiness is currently reachable from this sandbox, but live root
  HTML still serves the older `owner-qa-20260704d` alert SLA bundle. The
  current local `owner-qa-20260704h` bundle is byte-equal to canonical
  `app.js` / `styles.css`, while direct live `20260704h` JS/CSS fetches return
  404 until a safe scoped CRM mirror deploy is performed.
- Role-scoped alert queue with server-side resolution, resolution metadata, and
  audit logging.
- Alert control center with active/resolved history, server-side status,
  severity, owner, and search filters, plus mobile-friendly dashboard filters.
- The `Уведомления` screen now includes `SLA handoff owner`: a copyable
  no-secrets handoff for breached, due-soon, and executive alerts. It gives the
  owner a short list of whom to ask first, the SLA/escalation state, next owner
  action, and proof requirement while omitting contacts, access links, provider
  payloads, cookies, tokens, and private client data. The current local
  frontend bundle is `app.owner-qa-20260704d.js` /
  `styles.owner-qa-20260704d.css`, synchronized with canonical `app.js` /
  `styles.css`. The bundle was pushed to the Amvera CRM mirror in commit
  `48f28e3`; production `/api/ready` and anonymous
  `/api/admin/notifications/accountability` 401/no-store passed immediately
  after push. Live root/JS/CSS parity is not claimed yet because root HTML did
  not initially reference `owner-qa-20260704d`, direct JS returned 404, and
  the later parity retry hit DNS resolution failure for `crm.iq-barakah.ru`.
  A final retry after follow-up commit `44caf6a` verified `/api/ready`, live
  root HTML references, live JS markers for `alertSlaHandoffRows` /
  `data-copy-alert-sla-handoff` / `SLA handoff owner`, and live CSS body
  markers. Browser/click QA and authenticated owner proof are not claimed yet.
- Automatic operational alerts from invoice creation, YooKassa payment
  completion, low learning progress, and restored student activity.
- Alert SLA enrichment and filtering for response control: overdue, due soon,
  met, elapsed hours, remaining hours, and average closure time in the UI.
- Deterministic task-breach and cash-reserve alerts that open and resolve from
  task updates and owner finance checks.
- Task cards can now move work between `todo`, `doing`, and `done` directly
  from the Tasks screen. The UI uses the existing `PATCH /api/tasks/{id}` API,
  so changes persist and overdue task alerts can resolve when work is marked
  done.
- Task status changes now leave explicit audit details with the previous and
  current status, and the Tasks screen shows a `Журнал задач` panel for recent
  task movement.
- Task cards support a quick result note. The backend stores `result`,
  `resultAt`, and `resultBy`, and result changes appear in the task audit
  journal.
- Owner-only task accountability at `GET /api/admin/tasks/accountability`:
  reports overdue tasks, unassigned work, active tasks missing result, AI
  follow-up without result, and done tasks that still need a result fact. It
  now includes a safe `proofClosure` section and next check for closed/no-result
  tasks so the owner can return them to proof review before weekly review. It
  returns safe task metadata and next owner checks without exposing secrets,
  access links, tokens, credential material, or private provider payloads. The
  endpoint was pushed to the Amvera CRM mirror in commit `d19a690`; production
  `/api/ready` returned ready after the push, and a later anonymous live check
  confirmed `/api/admin/tasks/accountability` is deployed behind HTTP 401
  `authentication_required`. Authenticated owner response proof remains open
  because no owner session or credentials were used.
- Owner-only team accountability at `GET /api/admin/team/accountability`:
  reports safe workload rows for CRM users and mapped responsible people across
  assigned clients, open/overdue tasks, missing task results, payment-risk
  clients, learning-risk clients, open alerts, owner actions, and proof
  requirements. It omits contacts, payment links, access links, provider
  payloads, and credential material. Local owner/curator RBAC tests pass. The
  endpoint was pushed to the Amvera CRM mirror in commit `aa433d3`; immediately
  after the push, repeated `/api/ready` and anonymous
  `/api/admin/team/accountability` checks could not resolve
  `crm.iq-barakah.ru` from this sandbox. A later no-secrets retry verified
  production `/api/ready` is ready with PostgreSQL and anonymous
  `/api/admin/team/accountability` returns HTTP 401 with JSON
  `authentication_required` and `cache-control: no-store`, so the route is live
  and auth-gated. Authenticated owner response-body proof remains open because
  no owner session or credentials were used.
- The Tasks hero includes a `Без результата` filter so the owner can isolate
  work that has no written execution result yet.
- The Tasks screen includes an `Ответственный` selector. KPI cards, visible task
  rows, and kanban columns recalculate inside the selected assignee scope.
- The task discipline panel now works as a team workload view: open, done,
  completion percent, overdue, missing-result counts, and one-click focus by
  assignee.
- The Tasks screen now also isolates `Без движения` work: open tasks with no
  recorded movement for 3+ days. The same stale slice appears in KPI cards,
  task cards, copied plans, and the assignee workload summary.
- The Tasks screen also exposes a `Гигиена` slice for open tasks without a
  clear assignee, due date, or client link. Cards, copied day/weekly plans, and
  workload rows show which management fields still need attention. When the
  assignee is missing, the card and copied plans also suggest a recommended
  owner and allow one-click assignment from the Tasks screen. When the due date
  is missing, the same owner-facing slice suggests the next deadline and lets
  the owner set it in one click through the existing task API. When the client
  link is missing, the same slice now suggests a likely CRM client for clear
  title/name matches and lets the owner bind that context in one click through
  the existing task API; when no safe client match exists, the card, copied
  plans, and command-center hygiene counter explicitly mark the task for manual
  client verification instead of hiding the unresolved gap. The same Tasks
  screen now includes a `Разбор гигиены` owner review block that sorts open
  hygiene tasks by overdue/stale/priority/manual-binding risk and copies a
  ready delegation note with the next action for each task. A `Сводка гигиены`
  block also groups hygiene gaps by missing field and assignee, highlights
  late/stale/manual-client pressure, and copies a compact owner planning
  summary. A `Передача гигиены` block groups the same cleanup by recommended
  role or owner, shows the main gap per recipient, and copies a handoff note for
  team chat. Handoff rows now open the matching hygiene task slice by
  recommended recipient, so owner follow-up does not disappear when a task is
  still unassigned or currently assigned to another person. The handoff block
  now shows the copy payload summary before copying and keeps a visible "last
  copy" confirmation with recipients, task count, overdue/stale pressure, and
  manual client-check count. A new `QA задач` block turns the current hygiene,
  handoff, one-click fix, manual-client, and copied-text state into a copyable
  browser/click QA checklist so the owner can verify the task workflow when a
  browser runner is available. A `QA отчёт задач` block also turns the same
  slice into a short copyable owner summary of open task pressure, one-click
  fixes, manual client checks, handoff readiness, and browser-QA work that
  still needs a real click pass.
- The Tasks screen now includes a `Контроль ответственности` block before the
  hygiene blocks. It groups the current task slice by responsible person,
  combines open/done work, overdue, stale, hygiene, missing-result, and
  high-priority pressure, recommends the owner question for each person, opens
  the assignee slice, and copies a planning note for standup or Telegram/team
  chat. A local Chrome DOM-click QA pass has verified that the refreshed Tasks
  page loads the current asset bundle, renders the lower owner panels, and that
  the `Контроль ответственности`, `QA задач`, and `QA отчёт задач` copy
  controls update visible last-copy evidence.
- The `Отчёты` screen now reuses the same responsibility-control slice as an
  owner reporting block: it shows the top assignee pressure, keeps a visible
  last-copy confirmation, and copies an `отчёт ответственности задач` text for
  daily or weekly execution reporting.
- The `Отчёты` screen also includes `Движение задач`: a task-audit-based report
  showing who actually changed tasks, wrote results, or moved statuses, with a
  copyable owner summary. It uses the existing audit journal and does not claim
  browser/click QA has passed.
- The `Отчёты` screen now also includes `Свежесть аудита owner`: a copyable
  proof layer over the existing audit log that shows the latest audit fact,
  24-hour and 7-day activity windows, task audit freshness, AI/Jarvas audit
  freshness, and access/integration/payment event coverage. It deliberately
  exposes aggregate proof and owner actions instead of private audit payloads,
  and does not claim browser/click QA has passed.
- The `Отчёты` screen now also includes `Proof board owner`: a copyable
  owner proof board that combines task movement, audit freshness, AI/Jarvas,
  integration QA, and QA closure into one list of current proof contours and
  the next fact needed before review. It reuses existing frontend report
  helpers, keeps the physical `app.owner-qa-20260701p.js` asset synchronized
  with canonical `app.js`, and does not claim browser/click QA has passed.
- The `Отчёты` screen now also includes `Review packet owner`: a copyable
  weekly-review packet that combines Proof board, Risk digest, Weekly review,
  Follow-up, and QA closure into one owner handoff before the review. It reuses
  existing frontend report helpers, keeps the physical
  `app.owner-qa-20260701p.js` asset synchronized with canonical `app.js`, and
  does not claim browser/click QA has passed.
- The `Отчёты` screen now also includes `Протокол review owner`: a copyable
  post-review protocol that turns Review packet, Weekly review, and Follow-up
  owner into decisions, responsible people, due windows, expected facts, proof,
  and next follow-up. It reuses existing frontend report helpers, keeps the
  physical `app.owner-qa-20260701p.js` asset synchronized with canonical
  `app.js`, and does not claim browser/click QA has passed.
- The `Отчёты` screen now also includes `Итог недели задач`: a copyable weekly
  owner summary that combines current responsibility pressure, overdue/stale
  work, hygiene/result gaps, and audit-backed movement into one execution
  review without claiming browser/click QA has passed.
- The `Отчёты` screen now also includes `Тренд исполнения задач`: compact
  today/7-day/30-day windows for created, updated, audit-moved, resulted, and
  closed task work, plus a copyable owner trend report that still avoids
  claiming browser/click QA has passed.
- The `Отчёты` screen now also includes `План действий owner`: a copyable
  decision plan that combines responsibility pressure, weekly execution,
  short-window task trend, and audit movement into the next owner actions
  without adding a new backend reporting schema or claiming browser/click QA has
  passed. A separate `Контроль решений owner` block then isolates the action
  plan decisions that still need proof of closure, shows the required evidence
  from task results/statuses/audit, and copies a follow-up note for the next
  owner task review without claiming browser/click QA has passed. A final
  `Недельная сводка owner` block then compresses the same task reporting chain
  together with active alerts, finance pressure, and marketing decision signals
  into one copyable weekly management artifact. A `Риск-дайджест owner` block
  now turns weekly summary, alerts/SLA, finance reserve, marketing attribution,
  and integration QA into a short risk queue with an owner action, evidence
  source, and checkpoint for each contour. A `Следующий weekly review` block
  turns that summary and the decision-control rows into a short agenda for the
  next owner review, including the opening risk, closure evidence, critical
  contours, and the next checkpoint without claiming browser/click QA has
  passed. A `Follow-up owner` block then converts that review agenda into
  a copyable follow-up queue: responsible person, due window, expected fact,
  and required evidence after the review. An `Интеграционный контроль owner`
  block now also brings the Claude-direction QA board into `Отчёты`, so Site,
  Bot, Mini App, and Presentations are visible as a weekly owner QA contour
  with CRM evidence, QA risk, next owner decision, and a copyable integration
  QA note without editing those external zones. The same integration-QA contour
  now feeds the `Следующий weekly review` agenda as a separate owner check, so
  unresolved Site/Bot/Mini App/Presentations QA becomes part of the weekly
  follow-up queue instead of sitting only in a standalone report. A local
  Chrome DOM-click QA pass has verified the copy controls for `Интеграционный
  контроль owner`, `Следующий weekly review`, and `Follow-up owner` on
  `http://127.0.0.1:8765/#reports`.
- The `Отчёты` screen now also includes `QA долг owner`: a copyable checklist
  of owner-dashboard, tasks, reports, and integrations click checks that still
  require a real browser runner. It lists the screen, selector, expected
  visible evidence, current session evidence, and next QA action without
  claiming the runner pass itself. The task rows cover `Контроль
  ответственности задач`, `QA задач`, and `QA отчёт задач`, so task browser QA
  debt is visible from the owner reports screen. A local Chrome DOM-click QA
  pass has verified the Reports controls for `Риск-дайджест owner`, `Следующий
  weekly review`, `Follow-up owner`, and `QA долг owner` with visible last-copy
  evidence; the newly added task selector rows still require a separate stable
  browser/click pass. A `Пульс недели owner` block now compresses weekly
  summary, task trend, follow-up, integration QA, and durable QA baseline into
  one copyable executive pulse before the owner review. It reuses existing
  report helpers, keeps visible last-copy evidence, and does not claim a new
  browser/click pass. A `QA closure owner` block now sits between `QA план
  owner` and `QA долг owner` as a copyable closure handoff: first open click gap,
  durable baseline, session coverage, remaining debt, selector/contour, owner
  step, and required proof after a real click. It reuses existing QA helpers and
  does not claim a new browser/click pass. A `QA baseline owner` block now sits before the
  session-only QA helpers and records the durable owner controls already proven
  by earlier Chrome DOM runs: dashboard daily pulse, task responsibility/QA
  controls, weekly review chain, and integration smoke. This keeps a stable QA
  baseline visible even after a reload or a fresh session, while explicitly
  leaving `Integration boundary owner` outside the durable baseline until a
  real click pass closes that selector. A neighboring `QA покрытие owner` block turns the same
  contour into a session coverage ledger: how many copy controls are already
  confirmed on Главная/Задачи/Отчёты/Интеграции, where the first remaining gap
  sits, and which contours can already be reused as the QA baseline for weekly
  owner control. `QA план owner` sits between coverage and debt: it prioritizes
  the open QA gaps into the next owner handoff order, starts with task clicks,
  then integration clicks, includes selectors and required visible proof, and
  explicitly remains a plan rather than browser-pass evidence.
- The Tasks queue can copy a ready text day plan or grouped weekly plan for
  chat or Telegram. Both exports respect the current assignee, due-window,
  KPI, and search filters, and include status, client, priority, due date, and
  result notes.
- Telegram notification outbox for critical alerts, with pending/sent/failed/
  cancelled statuses and a delivery-status API for a future bot bridge.
- Integrations dashboard now shows Telegram outbox health, delivery status
  counts, and recent queued notifications alongside incoming events.
- The Integrations screen now includes `QA направлений Claude`: a read-only
  integration QA board for Site, Bot, Mini App, and Presentations. It makes the
  owner boundary explicit: Claude builds the external surfaces, while Codex
  checks CRM contracts, smoke paths, and verified CRM effects without editing
  those external code zones unless explicitly approved.
- The same Integrations screen now includes `Следующий integration smoke`,
  which chooses the first non-working external contract from `QA направлений
  Claude`, explains why it is the next owner check, shows the current proof and
  owner action, and copies a safe smoke note without claiming browser/click QA
  has passed. A local Chrome DOM-click QA pass has verified that
  `QA направлений Claude` and `Следующий integration smoke` render on the
  `Интеграции` screen, their copy controls update visible last-copy evidence,
  and the external-zone no-edit boundary remains visible after the copy
  rerender. The same screen now also includes `Integration boundary owner`: a
  copyable no-edit boundary ledger for Site, Bot, Mini App, and Presentations.
  It shows the CRM role, external-zone boundary, current evidence, and proof
  needed for each direction, and its selector is included in `QA долг owner`.
  Browser/click QA for this new boundary selector has not passed yet because
  local Chrome AppleScript DOM execution failed before assertions with
  `Connection invalid` and syntax error `-2740`.
- Finance dashboard exposes a cash-reserve control that runs the reserve check,
  opens or resolves the cash alert, and guides the owner to the notification
  center when spending must stop.
- Finance dashboard also exposes `Контроль оплат owner`, so open invoices,
  paid-client/payment conflicts, checkout provider-id gaps, and YooKassa
  reconciliation are visible as daily actions instead of only hidden inside
  Client 360 cards.
- Finance dashboard now exposes `Сверка оплат owner` beside the control queue,
  so owner/finance can catch payment/event mismatches before weekly money
  reporting without calling YooKassa or exposing secrets.
- Alert responses and the notification center now expose escalation level,
  escalation owner, action guidance for breached or near-breached SLA, and a
  copyable `SLA handoff owner` queue for the owner.
- Real-data mode is available through `CRM_DEMO_BOOTSTRAP=0`; when enabled, an
  empty database stays empty until real clients are created or imported.
- Website lead intake creates a real CRM lead, attribution event, audit record,
  and sales task without requiring CRM login.
- Website lead intake sanitizes smoke-test attribution: `codex`, `smoke`, and
  `IQB-LIVE-BRIDGE` cannot become the real client source, campaign, or
  referral code for new website leads.
- Root IQ Barakah website bridge (`index.html` + `crm-bridge.js`) enriches
  CTA/form leads with program, offer, button, page, `websiteClientId`, UTM and
  ref, and uses beacon/fetch keepalive delivery for external Telegram/payment
  clicks.
- Correct local website/CRM addresses are documented and verified for the root
  site flow: website `http://127.0.0.1:8788/`, CRM
  `http://127.0.0.1:8765/`.
- The CRM integration roadmap now treats root `index.html` plus root
  `crm-bridge.js` as the production website source, not the older `ACTIVE/site`
  page.
- Website-to-CRM production routing has a dedicated runbook and smoke script
  for checking the public site, bridge asset, CRM health, and `/api` proxy.
- Live `https://iq-barakah.ru/` and `https://www.iq-barakah.ru/` now load
  `/crm-bridge.js`, and the live bridge sends directly to
  `https://crm.iq-barakah.ru/api` from the public website origin.
- Live site view events from the production domain are visible in the CRM state
  and integration inbox with UTM campaign and referral attribution.
- Production preflight script checks launch-blocking environment variables,
  placeholder secrets, root site bridge files, bot/program labels, deployment
  assets, CRM health, CRM readiness, and website `/api` routing.
- A local site proxy can serve the root website on `http://127.0.0.1:8788/`
  and forward `/api/*` to the CRM on `http://127.0.0.1:8765/`, matching the
  intended production routing shape.
- Role-scoped learning progress read/write API for lessons, assignments, Quran
  pages, good deeds, activity, and retention risk.
- CRM-side invoice creation for owner/sales: pending payment, client payment
  status, attribution event, integration event, and audit record.
- YooKassa checkout creation is implemented behind production env credentials:
  with `CRM_YOOKASSA_SHOP_ID` and `CRM_YOOKASSA_SECRET_KEY`, invoice creation
  stores a real provider confirmation URL; without them it is explicitly marked
  as `providerMode: placeholder`.
- Client 360 cards expose invoice creation and payment-link copy actions in the
  interface for owner/sales.
- Finance receivables rows expose a quick invoice action for owner/sales.
- Local and temporary public preview launches.

## Partly working

- Website-to-CRM view/click event flow works from the live root site through
  direct bridge calls to `https://crm.iq-barakah.ru/api`. Incoming events can be
  inspected from the CRM `Интеграции` screen.
- AI recommendations and action execution work locally through a deterministic
  API endpoint. Production model calls, prompt/version registry, approvals, and
  cost controls remain to be connected.
- Authentication and strict role scoping work in the local server. Production
  also has login throttling and owner-generated recovery links prepared, but
  still needs centralized identity, delivery channels, external log aggregation,
  and secret rotation.
- Owner-only production diagnostics now include safe backend summaries for
  static frontend assets, access posture, and integration readiness through
  `/api/admin/static/assets`, `/api/admin/access/summary`, and
  `/api/admin/integrations/diagnostics` without exposing tokens, secrets,
  provider payloads, access links, or credential details.
- Public previews use temporary tunnels and stop when the local machine or
  process stops.

## Still demo or planned

- Live-domain lead smoke from the production root site after `/api` routing is
  connected.
- Employee administration, invitation links, and owner-generated password
  recovery links work. Telegram identity linking remains planned.
- YooKassa webhook intake and CRM checkout creation work in code. Production
  still needs real YooKassa credentials configured on Amvera and a sandbox/live
  payment reconciliation check.
- Telegram bot direct table mirror for users, participant level/week, and
  `bot_payments` is implemented in CRM. Full event-level bot telemetry still
  depends on the bot sending richer events to CRM.
- The Tasks screen now supports combined operational filters by task type,
  due window, and assignee; copied day plans respect the selected scope. The
  task board also shows an active-filter summary and an empty-state reset path
  so the owner can see why a filtered list changed. The global search field now
  filters tasks and is included in the visible task slice summary. Task counters
  now show total, visible, and hidden work so menu counts and filtered lists are
  easier to reconcile. Task KPI cards and command-center counters now use the
  same searched, due-window, and assignee-scoped base as the visible rows.
  Copied task plans include the same slice context for Telegram/team chat use,
  weekly exports group open work by assignee for clearer delegation, and the
  owner can separately inspect stale tasks that have not moved for 3+ days.
- Telegram Mini App personal progress and referral integration.
- Official Yandex Metrica API ingestion still needs
  `CRM_YANDEX_METRICA_COUNTER_ID` and `CRM_YANDEX_METRICA_TOKEN`; CRM already
  stores `_ym_uid` and exposes `/api/marketing/yandex` readiness/linkage.
- GA4, advertising platforms, and richer Telegram event ingestion.
- External backup storage, monitoring, and production alerting.
- Production AI provider, prompt/version registry, action approvals, and cost
  controls.

## Immediate priorities

1. Run a live-domain lead smoke from the real root site, verify lead + task +
   attribution in CRM, and remove the synthetic test lead if created.
2. Run production preflight against the live CRM and root website with direct
   bridge routing.
3. Use the owner-only admin diagnostics endpoints during the next authenticated
   production smoke so frontend assets, access posture, and integrations are
   checked from the same owner session.
4. Add tenant boundaries, secret rotation, password reset notification delivery,
   and complete audit retention.
5. Configure YooKassa credentials on Amvera and run production reconciliation
   checks from invoice creation to webhook-paid client status.
6. Connect Telegram bot and Mini App to the same API and identities.
7. Replace demo datasets view by view with real data.
8. Connect external backup storage, monitoring, and error reporting; operational
   runbooks are now drafted.

## Guardrails

- Do not modify legacy bot or Mini App code unless explicitly requested.
- Never expose CRM publicly without authentication when real personal or
  financial data is present.
- Keep the product history free of secrets and private client data.
- Do not paste whole Cyrillic HTML files through the Reg.ru visual editor; use
  shell/git/checksum-backed deployment so production UTF-8 text is not
  corrupted.

## 2026-12-01 — Tracker synchronization

- CRM mirrors the latest 30 dated tracker snapshots by Telegram user ID into clients and learning_progress: trackerRecords, trackerMarks, trackerLastDate. Explicit false values are preserved, and counts can decrease after unchecking.
- Tracker marks remain separate from lesson acknowledgements and bot task_completions. No CRM-to-student writeback was introduced.
- Verified: 102 CRM tests; API 32 tests against disposable PostgreSQL, signed Telegram/PWA identity, 40 concurrent marks; browser save/reload/uncheck and real API/PostgreSQL -> CRM snapshot check. Production acceptance remains separate.

## 2026-12-03 — Confirmed progress and cross-client tracker parity

- Current program selects the active participant before newer inactive history. Global progress counts stored acknowledgements out of 30; season progress remains separate.
- API and CRM share tracker projection: weekly state resets Monday; one-time state persists until explicitly unchecked. False values remain false.
- Isolated PostgreSQL verification: 34 API tests and 102 CRM tests passed. Browser PWA ↔ miniapp mark/uncheck, lesson acknowledgement (3 to 4 of 30), wheel and muhasaba passed; CRM read the same 13%, program, next step, false mark and five task marks.
- Synthetic test data only. These changes are not deployed to production; physical-device and owner-account production acceptance remains open.

## 2026-12-03 — Shared referral and account summaries

- Telegram referral_code/referred_by now populate CRM links. Existing CRM codes remain aliases, so older site referrals stay connected; self-referrals are excluded. No bot attribution is rewritten.
- Deeds are recomputed from explicit daily.deed=true across all tracker history and decrease after an uncheck. trackerDays counts the full history independently of the 30 visible snapshots.
- Client 360 now shows shared deed/tracker counts, muhasaba count/latest date and latest saved wheel scores. Missing source, no saved record and zero are distinct. Private reflection answers are never queried or projected.
- Verified locally: 106 CRM tests passed (optional PostgreSQL test skipped in that run), plus the separate isolated PostgreSQL projection test passed. Client-panel Node regressions and desktop/390px browser preview passed without horizontal overflow. Production acceptance is pending this change's deployment.

## 2026-12-03 — Unified global step and explicit tracker states
Client displays and learning charts use global steps1–30; local season steps stay unchanged in storage/editing. Account panel exposes every retained tracker snapshot, distinguishing explicit true/false from absent fields. No personal reflection answers are included. Production acceptance pending.

## 2026-12-03 — Read-only tracker history and task names
PWA/miniapp expose retained projected history including explicit false and original bucket/key identity. CRM resolves scoped task names from the curriculum. Legacy numeric keys have no saved lesson/skill: display a numbered archival assignment with explicit missing-context notice; never infer a historical title from current enrollment. Original records remain unchanged. Current verification and publication status are recorded in events.

## 2026-12-04 — Evidence for learning completion and historical names
Client account panel reads individual week acknowledgements and task completions through existing scoped CRM projection. Task titles are confirmed only with saved lesson/skill/index or identical candidates across every skill; otherwise candidate texts and missing evidence are explicit. Numeric legacy marks are separated as ambiguous because backdated editing prevents date-based attribution. No tracker values, acknowledgements or participant progress are written by evidence collection. Deleted completions are not represented as a full action log.

## 2026-12-04 — Fail-closed CRM login startup
Published login form could fall back to native GET when its application script did not run. The same application executes locally; production resource/startup cause remains under investigation. Login now uses POST fallback, starts disabled and is enabled only after handlers bind. A small independent bootstrap shows load/startup failures. Fresh physical app asset avoids reusing a potentially stale cached response. No credentials or personal learning records are modified.

## 2026-12-04 — Единый счётчик отметок заданий
API tasks_completed и CRM tasksDone считают только true в tasks исходных tracker_records по всем датам. Общая функция iqb_shared.tracker.count_task_marks исключает false, не изменяет записи и не прибавляет неоднозначные task_completions. Отдельные прежние завершения сохранены как legacy_tasks_completed/legacyTasksDone и в истории. Единица измерения — сохранённая галочка задания за дату, не число уникальных упражнений или пройденных уроков. PWA и miniapp показывают «отметок заданий». Миграции, изменения галочек, подтверждений уроков и прогресса не выполняются.
