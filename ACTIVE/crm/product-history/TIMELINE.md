# IQ Barakah CRM Timeline

This timeline combines confirmed repository evidence with a reconstruction from
the working conversation. Items marked "reconstructed" should be refined when
additional source material becomes available.

## 2026-08-09 - Client learning overview becomes an owner-ready dashboard

- Expanded the Clients dashboard with `Успеваемость и движение`: average
  progress, five current progress bands, and a ranked support list for
  students needing follow-up today.
- Support names reuse the existing `data-client` interaction and open Client
  360. The existing level/step risk map remains below for diagnosis by step.
- The dashboard follows the active CRM filters and uses only existing client
  fields. No backend route, data model, bot, Mini App, PWA, or site code
  changed.
- Bumped the synchronized frontend pair to `app.owner-qa-20260809a.js` and
  `styles.owner-qa-20260809a.css`. Local syntax and targeted tests passed;
  production rollout and authenticated browser proof remain open.

## 2026-08-09 - Learning dashboard removes technical-record distortion

- Added a CRM-only noise guard for obvious test, smoke, demo, and mobile smoke
  records in owner learning metrics. These records remain available in the
  full client table.
- The dashboard now reports the excluded count and limits the step map to the
  12 highest-priority groups, with the complete list still available below.
- Bumped the synchronized frontend pair to `app.owner-qa-20260809b.js` and
  `styles.owner-qa-20260809b.css`. Local frontend and product-history tests
  passed; production rollout remains to be verified.

## 2026-08-09 - Learning dashboard rebuilt around 30 program steps

- Replaced the table-like first view with an owner dashboard composition:
  headline totals, 30-step bar chart, `Кто ещё не начал` breakdown by level,
  progress distribution, support list, and detailed risk map.
- The chart uses the existing client step/progress fields and remains honest
  about being a current snapshot, not a historical cohort conversion.
- Bumped the synchronized frontend pair to `app.owner-qa-20260809c.js` and
  `styles.owner-qa-20260809c.css`. Full local CRM tests passed.

## 2026-08-09 - Step overflow becomes a clickable learner list

- Replaced the plain `ещё N` text in the step map with an actionable button.
- Clicking it opens all learners in that program/level/step; clicking a learner
  reuses the existing Client 360 drawer.
- Bumped the synchronized frontend pair to `app.owner-qa-20260809d.js` and
  `styles.owner-qa-20260809d.css`. Frontend and product-history tests passed.

## 2026-08-08 - Client movement map highlights risk by level and step

- Added a frontend-only `Где теряем клиентов` dashboard above the existing
  client follow-up panel and table.
- The dashboard respects the current program/status/source filters and groups
  existing client records by program, level, and learning step. It shows total
  volume, risk share, unpaid count, and clickable risk names that reuse the
  existing `data-client` / Client 360 flow.
- The copy explicitly labels the view as the current base rather than cohort
  conversion. No backend route, data model, bot, Mini App, PWA, or site code
  changed.
- New cache-busted assets are `app.owner-qa-20260808a.js` and
  `styles.owner-qa-20260808a.css`. Local syntax and targeted CRM tests passed;
  production rollout and authenticated browser click proof remain open.

## 2026-07-31 - CRM security follow-up hardened client rendering and integrations

- Escaped CRM-controlled values in the client AI panel before HTML rendering,
  including client metadata, generated message text, and action identifiers.
- Made the YooKassa webhook re-check the payment through the official YooKassa
  API using the provider payment ID from the notification.
- Added safe production warnings to `/api/ready` and `manage.py doctor` for
  missing YooKassa webhook, Telegram bridge, and configured Yandex.Metrica
  credentials. Warnings contain variable names only and do not expose values.
- Added the webhook secret placeholder to `.env.example`; no real secret was
  written to the repository.
- Passed `node --check`, `python3 -m py_compile`, 75 frontend/RBAC/security
  unit tests, and local CRM doctor. Production deployment and authenticated
  owner proof remain open for this follow-up.

## 2026-07-31 - CRM security follow-up deployed and live verified

- Pushed CRM-only Amvera mirror commit `cbca325` after mirror preflight and 77
  frontend/RBAC/product-history tests passed.
- Production `/api/ready` returned HTTP 200 `ready` with PostgreSQL and exposed
  only safe warnings for missing YooKassa webhook and Telegram bridge
  configuration; no values were exposed.
- Production root references `app.owner-qa-20260731a.js` with the existing CSS
  bundle. The new JS returned HTTP 200 and included the escaped client AI
  rendering markers.
- Production root and JS returned CSP, HSTS, no-sniff, frame, and referrer
  security headers. Anonymous `/api/state` remained HTTP 401.
- A no-secret POST to the YooKassa webhook returned HTTP 503 at the live edge,
  confirming the unconfigured integration is not accepted. Authenticated owner
  browser proof and real Telegram delivery remain open.

## 2026-08-08 - YooKassa API verification is live

- Deployed CRM-only commit `132891f` after 78 mirror tests passed.
- Production `/api/ready` returned HTTP 200 `ready` with PostgreSQL and an
  empty warnings list, confirming Amvera loaded the bridge and YooKassa
  configuration without exposing their values.
- A no-secrets dummy webhook returned HTTP 503 and did not get accepted as a
  payment; provider verification failures remain fail-closed.
- Production security headers remain present. A real YooKassa sandbox payment
  notification and real Telegram delivery are not claimed yet.

## 2026-07-30 - Public event intake and browser policy hardened

- Added a Content Security Policy header to CRM responses: scripts stay on
  `self`, current Google Fonts style/font hosts are allowed, images can load
  from `self`/`data:`, forms/base/frame ancestors stay on `self`.
- Added `CRM_PUBLIC_EVENT_RATE_LIMIT` and
  `CRM_PUBLIC_EVENT_RATE_WINDOW_SECONDS` for `/api/events` and
  `/api/referrals/share-event`.
- Public event rate limiting is per client and endpoint, returns HTTP 429
  `public_event_rate_limited`, and includes `Retry-After`.
- Kept site event signature as a later optional hardening step so the current
  live website lead bridge is not broken by this slice.
- Local hardening tests passed for CSP, rate-limit isolation, JSON body cap,
  production diagnostics, and the existing auth/RBAC owner flow.
- Ran official `graphify update .` after the slice; graph JSON/report refreshed
  to `38323` nodes, `121795` edges, and `67` communities while HTML
  visualization stayed blocked by the installed graphify size limit.
- Deployed Amvera mirror commit `68a9ed7`
  (`Harden public CRM event intake`) and verified production
  `https://crm.iq-barakah.ru/api/ready` is ready with PostgreSQL production.
- Live root, `/api/ready`, website CORS preflight, disabled login diagnostics,
  anonymous `/api/state`, and wrong bridge token responses now include the CSP
  header. Public rate-limit 429 was not forced live to avoid polluting
  production events; local unit coverage proves the limiter.

## 2026-07-30 - CRM security hardening closes production diagnostics and bridge boundary

- Disabled `/api/auth/diagnose-login` in `CRM_ENV=production`; the endpoint now
  returns `not_found` there and remains available only for local repair
  diagnostics.
- Added `CRM_MAX_JSON_BODY_BYTES` and a `413 json_body_too_large` response so
  POST/PATCH JSON bodies are capped before parsing.
- Added `CRM_BRIDGE_TOKEN` support through `X-CRM-Bridge-Token` for
  notification outbox list/mark operations, so a Telegram bridge worker can
  update delivery status without sharing an owner/sales browser session.
- Kept existing owner/sales outbox UI behavior intact and kept `bridge` out of
  human CRM role matrices.
- Fixed date-dependent task accountability test data so overdue counts do not
  change just because the calendar advances.
- Local checks passed for Python compile, JS syntax, frontend bindings,
  auth/RBAC, product-history/admin-gate/backup/mirror tests, and production
  no-auth `/api/ready`/CORS checks. Deployment is not claimed in this slice.

## 2026-07-30 - Graph indexed CRM security hardening

- Ran official `graphify update .` from `ACTIVE/crm` after the security
  hardening slice.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed on
  2026-07-30 and now report `38319` nodes, `121785` edges, and `67`
  communities, including `login_diagnostics_enabled()`.
- Official graphify still exited non-zero because the installed renderer hit
  `Graph has 38319 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-30 - CRM security hardening deployed and live verified

- Recreated the scoped Amvera mirror at `/private/tmp/iqb-crm-amvera-repo`,
  verified the expected remote `git@git.msk0.amvera.ru:rashidiq/iq-barakah-crm`,
  and copied only the hardening CRM files.
- Preflight passed on the mirror with dirty paths limited to `ACTIVE/crm`.
- Mirror-side Python compile, auth/RBAC tests, and product-history tests passed
  before deployment.
- Pushed Amvera commit `f62772f` (`Harden CRM auth diagnostics and bridge
  outbox`) to `origin/master`.
- Production `/api/ready` returned HTTP 200 ready with PostgreSQL production
  and no issues after rollout.
- Anonymous `POST /api/auth/diagnose-login` now returns HTTP 404 JSON
  `not_found`, confirming production diagnostics are closed.
- Oversized anonymous JSON to `/api/events` returns HTTP 413
  `json_body_too_large`.
- Anonymous `/api/state` remains HTTP 401 `authentication_required`, wrong
  bridge token on `/api/notifications/outbox` remains HTTP 401, allowed site
  CORS preflight for `https://iq-barakah.ru` returns HTTP 204, and a foreign
  origin was checked earlier as HTTP 403.

## 2026-07-15 - AI sales writer drafts messages on command

- Added `AI-продажник` to the existing `Продажи` screen so sales can copy
  ready-to-send messages for hot leads, payment follow-up, diagnostics,
  reactivation, and opinion-leader activation.
- The writer derives rows from existing sales pipeline, client-risk, and
  opinion-leader helpers instead of adding a new backend entity or touching
  the Telegram bot, Mini App, or site.
- Added copy controls for a full sales packet and for one message per row:
  `data-copy-ai-sales-writer` and `data-copy-ai-sales-message`.
- Copied text states the operating rule: CRM writes the draft on command,
  a human checks and sends manually. Contacts, cookies, tokens, payment links,
  provider payloads, credentials, and private client data are not copied.
- Bumped the physical frontend pair to `owner-qa-20260715a` with
  `ai-sales-writer-20260715a` query markers and synchronized the pair with
  canonical `app.js` / `styles.css`.
- Local checks passed for JS syntax, Python compile,
  frontend/product-history/RBAC unittests, and JS/CSS asset equality. Browser
  click proof, production live parity, and authenticated owner proof are not
  claimed yet.

## 2026-07-15 - Graph indexed AI sales writer

- Ran official `graphify update .` after the `AI-продажник` slice.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed on
  2026-07-15 and now report `34021` nodes, `108121` edges, and `60`
  communities, including `aiSalesRows()`.
- Official graphify still exited non-zero because the installed renderer hit
  `Graph has 34021 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-15 - AI sales writer bundle is live

- Deployed the `owner-qa-20260715a` / `ai-sales-writer-20260715a` bundle
  through the scoped Amvera CRM mirror in commit `b5e3af1`.
- Production `/api/ready` returned HTTP 200 ready with PostgreSQL production
  and no issues.
- Live root references the `20260715a` JS/CSS pair.
- Direct live JS contains `AI-продажник`, `aiSalesRows`, `aiSalesMessage`,
  `data-copy-ai-sales-writer`, `data-copy-ai-sales-message`, and
  `AI-продажник подготовил`.
- Direct live CSS contains shared shell/navigation/table markers, and
  anonymous `/api/admin/static/assets` remains auth-gated with HTTP 401.
- Browser/click proof and authenticated owner proof remain open.

## 2026-07-15 - AI sales writer queues Telegram outbox messages

- Added `POST /api/sales/telegram/outbox` so owner/sales users can place an
  approved `AI-продажник` message into the existing Telegram
  `notification_outbox`.
- The endpoint requires a client with `Telegram ID`, creates a deduplicated
  pending outbox notification, records `source: ai_sales_writer`, and leaves
  actual delivery to the existing Telegram bridge/bot outbox flow.
- Added a `В Telegram` button to each AI-продажник row. Rows without Telegram
  ID show the button disabled, and the click path reports that Telegram ID
  must be added first.
- The slice does not call Telegram from the browser, does not expose bot
  tokens, and does not modify bot, Mini App, or site code.
- Bumped the physical frontend pair to `owner-qa-20260715b` with
  `ai-sales-telegram-outbox-20260715b` query markers and synchronized the pair
  with canonical `app.js` / `styles.css`.
- Local checks passed for JS syntax, Python compile,
  frontend/product-history/RBAC unittests, and JS/CSS asset equality. Browser
  click proof, production live parity, and authenticated owner proof are not
  claimed yet.

## 2026-07-15 - Graph indexed AI sales Telegram outbox

- Ran official `graphify update .` after the AI sales Telegram outbox slice.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed on
  2026-07-15 and now report `34720` nodes, `110350` edges, and `61`
  communities, including `queue_ai_sales_telegram_message()`.
- Official graphify still exited non-zero because the installed renderer hit
  `Graph has 34720 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-15 - AI sales Telegram outbox bundle is live

- Deployed the `owner-qa-20260715b` /
  `ai-sales-telegram-outbox-20260715b` bundle through the scoped Amvera CRM
  mirror in commit `2705ce2`.
- Production briefly returned HTTP 503 during rollout, then recovered:
  `/api/ready` returned HTTP 200 ready with PostgreSQL production and no
  issues.
- Live root references the `20260715b` JS/CSS pair.
- Direct live JS contains `data-queue-ai-sales-telegram`,
  `queueAiSalesTelegram`, `/sales/telegram/outbox`,
  `Telegram не поставлен`, and `В Telegram`.
- Direct live CSS contains shared shell/navigation/table markers, and
  anonymous `POST /api/sales/telegram/outbox` returns HTTP 401
  `authentication_required` with `cache-control: no-store`.
- Browser/click proof, authenticated owner proof, and actual Telegram bridge
  delivery remain open.

## 2026-07-15 - AI sales Telegram click and bridge-status smoke passed

- Added `ACTIVE/crm/scripts/smoke-ai-sales-telegram.js` for authenticated
  local browser QA of the `AI-продажник` Telegram queue flow.
- The smoke logs into a local CRM owner session, opens `Продажи`, waits for
  `AI-продажник`, prepares a visible row with Telegram ID through the existing
  CRM clients API only when the visible demo rows have no Telegram target, and
  clicks the real `В Telegram` button in the browser.
- The passed run verified a `pending` `notification_outbox` row with
  `source: ai_sales_writer`, `aiSourceScreen: funnel`, `channel: telegram`,
  target client id, and present Telegram target metadata.
- The same run verified duplicate protection by reposting the same message and
  receiving `created: false`.
- The bridge-status smoke then marked the queued row `sent` through the
  existing outbox status API and verified `attempts: 1`.
- The smoke output stays no-secrets: no bot token, owner password, cookies,
  payment links, provider payloads, raw contact values, or private delivery
  payloads are printed.
- This is local authenticated browser/click and status-transition proof only.
  Actual Telegram delivery by the real bot/bridge remains unverified.

## 2026-07-15 - Graph indexed AI sales Telegram click smoke

- Ran official `graphify update .` from `ACTIVE/crm` after adding the
  authenticated AI sales Telegram click smoke.
- `graphify-out/graph.json` refreshed at 18:14 local time and contains
  `smoke-ai-sales-telegram.js`.
- `graphify-out/GRAPH_REPORT.md` refreshed at 18:14 local time and reports
  `34724` nodes, `110354` edges, and `62` communities.
- Official graphify still exited non-zero because the installed renderer hit
  `Graph has 34724 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-15 - Telegram bridge worker smoke covers sent and failed

- Added `ACTIVE/crm/scripts/smoke-telegram-bridge-worker.py` as a CRM-only
  bridge-worker contract smoke for `notification_outbox`.
- The smoke logs into a running CRM, creates a safe AI sales pending
  notification through existing CRM APIs, reads that row from
  `GET /api/notifications/outbox?status=pending`, and marks it through
  `POST /api/notifications/outbox/{id}/mark`.
- Verified the `sent` path locally: the worker claimed `pending`, marked
  `sent`, incremented `attempts` to `1`, kept `channel: telegram`, and printed
  only `providerMessageId: redacted`.
- Verified the `failed` path locally: the worker claimed `pending`, marked
  `failed`, incremented `attempts` to `1`, and recorded safe error
  `bridge_smoke_provider_failed`.
- The smoke does not call Telegram, does not read bot tokens, does not print
  owner cookies, and does not expose private delivery payloads.
- This verifies the CRM bridge contract only. Actual Telegram delivery by the
  real bot/bridge remains unverified.

## 2026-07-15 - Graph indexed Telegram bridge worker smoke

- Ran official `graphify update .` from `ACTIVE/crm` after adding the
  Telegram bridge-worker contract smoke.
- `graphify-out/graph.json` refreshed at 19:27 local time and contains
  `smoke-telegram-bridge-worker.py`.
- `graphify-out/GRAPH_REPORT.md` refreshed at 19:27 local time and reports
  `34739` nodes, `110398` edges, and `62` communities.
- Official graphify still exited non-zero because the installed renderer hit
  `Graph has 34739 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-14 - Opinion leaders create CRM tasks

- Added `Создать задачи по лидерам` to the existing `Лидеры мнений` tab so
  partner rows can become accountable CRM work, not just a report.
- Added `influenceLeaderTaskRows`, `influenceLeaderTaskSummary`, task status
  feedback, and stable `influence-leader-activation-*` duplicate protection.
- Created tasks use the existing `/api/tasks` path with `source:
  influence_leaders`, `aiActionType: influence_leader_activation`, and
  `aiSourceScreen: leaders`, then move the owner to the `Задачи` screen.
- Task payloads stay no-secrets: leader label, status, invited/paid/unpaid
  counts, revenue/payout summary, owner action, proof, assignee, priority, and
  due date only. Bot tokens, contacts, payment links, provider payloads,
  cookies, and private client data are not persisted by this workflow.
- Bumped the physical frontend pair to `owner-qa-20260714b` with
  `influence-leader-tasks-20260714b` query markers and synchronized the pair
  with canonical `app.js` / `styles.css`.
- Local checks passed for JS syntax, Python compile,
  frontend/product-history/RBAC unittests, and JS/CSS asset equality. Bot,
  Mini App, and site files were not modified.
- Initial deploy with refreshed graph artifacts caused a prolonged Amvera 503
  window, so production was restored with a non-destructive rollback and the
  same feature was redeployed as a lighter CRM-only commit without the large
  `graphify-out/graph.json` artifact.
- Production `/api/ready` returned ready, live root references
  `owner-qa-20260714b` / `influence-leader-tasks-20260714b`, direct JS
  contains `data-create-influence-leader-tasks`,
  `createInfluenceLeaderTasks`, `influenceLeaderTaskRows`,
  `influence_leaders`, `influence_leader_activation`, and
  `Задачи по лидерам созданы`, direct CSS contains shell/table markers, and
  anonymous `/api/admin/static/assets` remains auth-gated with HTTP 401.

## 2026-07-14 - Opinion leaders tab shows Telegram ref links

- Added a separate `Лидеры мнений` CRM route between `Маркетинг` and
  `Баракат`, visible to owner navigation and allowed for the sales role.
- The screen derives leaders from existing client referral data instead of
  adding a new backend entity: `referralCode`, `referredBy`, source, invited
  count, paid count, revenue, payout, and unpaid invited clients.
- Each leader row shows a Telegram ref link in the bot deep-link format
  `start=ref_...`, partner status, and the next owner action: issue link,
  push diagnostics to payment, verify payout, or request a new warm-up.
- Added `Скопировать план` for a no-secrets owner/sales handoff. The copied
  text omits contacts, tokens, cookies, payment links, provider payloads, and
  private client data.
- Bumped the physical frontend pair to `owner-qa-20260714a` with
  `influence-leaders-20260714a` query markers and synchronized the pair with
  canonical `app.js` / `styles.css`.
- Local checks passed for JS syntax, Python compile,
  frontend/product-history/RBAC unittests, and JS/CSS asset equality. Bot,
  Mini App, and site files were not modified.
- Deployed through the scoped Amvera CRM mirror. Production `/api/ready`
  returned ready, live root references `owner-qa-20260714a` /
  `influence-leaders-20260714a`, direct JS contains `Лидеры мнений`,
  `influenceLeaderRows`, `influenceLeaderBotLink`, `start=ref_`,
  `data-copy-influence-leaders`, and `План лидеров мнений скопирован`, direct
  CSS contains shell/table markers, and anonymous `/api/admin/static/assets`
  remains auth-gated with HTTP 401.

## 2026-07-13 - Client table shows lead entry date and time

- Added a visible `Вход` column to the `Клиенты` / `Единая база` table so the
  owner can see when a lead entered CRM without opening the client card.
- The row uses the safest available timestamp in order: client `createdAt`,
  client `created_at`, lead `createdAt`, lead `created_at`, lead `firstTouch`,
  then legacy client `created`.
- New website leads now persist `created` and `createdAt` with the same
  timestamp, using the incoming payload timestamp when provided or server
  `utc_now()` otherwise. Date-only legacy rows still render the date and show
  `время не записано` instead of inventing a time.
- Bumped the physical frontend pair to `owner-qa-20260713b` with
  `client-entry-time-20260713b` query markers and synchronized the pair with
  canonical `app.js` / `styles.css`.
- Local checks passed for JS syntax, Python compile, frontend/product-history
  unittests, the targeted `/api/site/leads` RBAC flow, and JS/CSS asset
  equality.
- Deployed through the scoped Amvera CRM mirror. Production `/api/ready`
  returned ready, live root references `owner-qa-20260713b` /
  `client-entry-time-20260713b`, direct JS contains `clientLeadEnteredAt`,
  `<th>Вход</th>`, `leadEntered.date`, `leadEntered.time`, and
  `время не записано`, direct CSS contains shell/table markers, and anonymous
  `/api/admin/static/assets` remains auth-gated with HTTP 401.

## 2026-07-07 - Jarvas follow-up creates CRM tasks

- Anti-repeat gate found recent finance/marketing live parity plus repeated
  access, team, sales, referral, finance, and marketing task-creation lanes,
  so this run used the existing `Джарвас` AI accountability surface instead of
  adding another report/admin wrapper or another neighboring queue.
- Added `Создать AI follow-up tasks` to the filtered AI task panel: visible
  AI tasks that are not closed with proof can become dated CRM tasks through
  the existing `/api/tasks` persistence path.
- Added stable `jarvas-follow-up-*` `autoKey` duplicate protection, so
  repeated clicks skip already-open Jarvas follow-up tasks.
- Excluded existing `jarvas_follow_up` tasks from the source rows, preventing
  follow-up-of-follow-up chains when the owner reruns the action.
- Created tasks use no-secrets fields only: task title, source screen, action
  type, follow-up state, assignee, owner action, proof requirement, due date,
  source `ai`, action type `jarvas_follow_up`, and source screen `jarvas`.
  Prompts, contacts, access links, payment links, provider payloads, cookies,
  tokens, credentials, and private client data are not copied into the task
  workflow.
- Bumped the physical frontend pair to `owner-qa-20260707a` with
  `jarvas-follow-up-tasks-20260707a` query markers and synchronized the pair
  with canonical `app.js` / `styles.css`.
- Local static/unit checks passed for JS syntax, py_compile,
  frontend/product-history unittests, Jarvas task binding coverage, and
  JS/CSS asset equality.
- Browser/click proof, production deploy/live parity, and authenticated owner
  proof are not claimed in this local implementation step.

## 2026-07-07 - Graph indexed Jarvas follow-up tasks

- Ran official `graphify update .` after the Jarvas follow-up task creation
  slice.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  10:09 local time and now report `30598` nodes, `97220` edges, and `55`
  communities, including `jarvasFollowUpTaskRows()`.
- Official graphify still exited non-zero because the installed renderer hit
  `Graph has 30598 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-07 - Jarvas follow-up bundle pushed with rollout unresolved

- Scoped Amvera mirror preflight passed despite older dirty CRM leftovers, and
  staged only intended CRM bundle/tests/docs/history/graph files for the new
  `owner-qa-20260707a` Jarvas follow-up task slice.
- Mirror-side JS syntax, py_compile, frontend/product-history tests, JS/CSS
  asset equality, and cached diff checks all passed before push.
- Created and pushed Amvera mirror commit `9fda6d5`
  (`Deploy Jarvas follow-up tasks`) to `origin/master`; the first push attempt
  hit DNS resolution failure for `git.msk0.amvera.ru`, and the immediate retry
  succeeded.
- Initial no-secrets production checks verified `/api/ready` HTTP 200 ready
  with PostgreSQL production and anonymous `/api/admin/static/assets` HTTP 401
  JSON `authentication_required` with `cache-control: no-store`.
- Frontend live parity is not claimed yet: live root still referenced
  `owner-qa-20260706l`, direct `owner-qa-20260707a` JS/CSS asset requests
  returned HTTP 404, and the later retry failed DNS resolution for
  `crm.iq-barakah.ru`.
- Browser/click proof for `data-create-jarvas-follow-up-tasks` and
  authenticated owner proof remain open.

## 2026-07-07 - Jarvas follow-up bundle is live

- A no-secrets production retry verified `/api/ready` HTTP 200 ready with
  PostgreSQL production and no issues.
- Live root now references
  `styles.owner-qa-20260707a.css?v=jarvas-follow-up-tasks-20260707a` and
  `app.owner-qa-20260707a.js?v=jarvas-follow-up-tasks-20260707a`.
- Direct live JS contains `jarvasFollowUpTaskRows`,
  `data-create-jarvas-follow-up-tasks`, `jarvas_follow_up`, and
  `AI follow-up tasks созданы`.
- Direct live CSS contains shared shell/auth/navigation/workload/cockpit
  markers.
- Anonymous `GET /api/admin/static/assets` returns HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.
- Browser/click proof for `data-create-jarvas-follow-up-tasks` and
  authenticated owner proof remain unclaimed.

## 2026-07-06 - Marketing action queue creates CRM tasks

- Anti-repeat gate found recent access, team, sales, referrals, integrations,
  and finance slices, so this run extended the existing `Маркетинг`
  workflow instead of adding another report/admin wrapper or another nearby
  owner queue.
- Added `Создать marketing tasks` to `Marketing action owner`: current
  marketing action rows now become dated CRM tasks through the existing
  `/api/tasks` persistence path.
- Added stable `marketing-action-*` `autoKey` duplicate protection, so
  repeated clicks skip already-open marketing action tasks.
- Created tasks use no-secrets fields only: channel, label, assignee, budget
  gate, owner action, proof, due date, source `marketing_action`, and action
  type `marketing_owner_action`; UTM links, tokens, provider payloads,
  cookies, private contacts, and secrets are not persisted into tasks.
- Bumped the physical frontend pair to `owner-qa-20260706l` with
  `marketing-action-tasks-20260706l` query markers and synchronized the pair
  with canonical `app.js` / `styles.css`.
- Local static/unit checks passed for JS syntax, py_compile,
  frontend/product-history unittests, marketing task binding coverage, and
  JS/CSS asset equality.
- Browser/click proof, production deploy/live parity, and authenticated owner
  proof are not claimed in this local implementation step.

## 2026-07-06 - Graph indexed marketing action tasks

- Ran official `graphify update .` after adding marketing action task
  creation.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  20:58 local time and now report `29926` nodes, `95069` edges, and `54`
  communities, including `marketingActionTaskRows()`.
- Official graphify still exited non-zero because the installed renderer hit
  `Graph has 29926 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-06 - Marketing action bundle pushed with rollout unresolved

- Scoped Amvera mirror preflight passed despite older dirty CRM leftovers, and
  staged only intended CRM bundle/tests/docs/history/graph files for the new
  `owner-qa-20260706l` marketing action-task slice.
- Mirror-side JS syntax, py_compile, frontend/product-history tests, JS/CSS
  asset equality, and cached diff checks all passed before push.
- Created and pushed Amvera mirror commit `d5af385`
  (`Deploy marketing action tasks`) to `origin/master`.
- Initial no-secrets production checks verified `/api/ready` HTTP 200 ready
  with PostgreSQL production and anonymous `/api/admin/static/assets` HTTP 401
  JSON `authentication_required` with `cache-control: no-store`.
- Frontend live parity is not claimed yet: live root still referenced
  `owner-qa-20260706k`, direct `owner-qa-20260706l` JS/CSS asset requests
  returned HTTP 404, and a later root retry failed DNS resolution for
  `crm.iq-barakah.ru`.
- Browser/click proof for `data-create-marketing-action-tasks` and
  authenticated owner proof remain open.

## 2026-07-06 - Graph checked marketing action deploy status

- Reran official `graphify update .` after recording the marketing deploy
  status.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  21:03 local time and still report `29926` nodes, `95069` edges, and `54`
  communities, now including `D-161` and the `iqb-crm-20260706-064`
  deployment trail.
- Official graphify still exited non-zero because the installed renderer hit
  `Graph has 29926 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-06 - Marketing action bundle is live

- A no-secrets production retry verified `/api/ready` HTTP 200 ready with
  PostgreSQL production and no issues.
- Live root now references
  `styles.owner-qa-20260706l.css?v=marketing-action-tasks-20260706l` and
  `app.owner-qa-20260706l.js?v=marketing-action-tasks-20260706l`.
- Direct live JS contains `marketingActionTaskRows`,
  `data-create-marketing-action-tasks`, `marketing_owner_action`, and
  `Marketing action owner`.
- Direct live CSS contains shared shell/auth/navigation/workload/cockpit
  markers.
- Anonymous `GET /api/admin/static/assets` returns HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.
- The same retry also verified direct `owner-qa-20260706k` finance JS/CSS
  markers, closing the earlier finance direct-asset 404 blocker.
- Browser/click proof for `data-create-marketing-action-tasks` /
  `data-create-finance-payment-tasks` and authenticated owner proof remain
  unclaimed.

## 2026-07-06 - Team review creates learning recovery tasks

- Anti-repeat gate found recent client next-touch, Telegram delivery,
  referral payout, sales next-step, and live-parity slices, so this run used
  the existing `Команда` / `Team review owner` workflow instead of adding
  another report wrapper, admin endpoint, or neighboring screen.
- Added `Создать learning recovery` to `Team review owner`: learning-risk
  clients can become dated CRM tasks through the existing `/api/tasks`
  persistence path.
- Added stable `team-learning-recovery-*` `autoKey` duplicate protection, so
  repeated clicks skip already-open recovery tasks.
- Created tasks use no-secrets fields only: client id/name, assignee, progress
  %, retention risk, owner action, proof requirement, due date, source
  `team_learning`, and action type `learning_recovery`.
- Bumped the physical frontend pair to `owner-qa-20260706i` with
  `team-learning-recovery-20260706i` query markers and synchronized the pair
  with canonical `app.js` / `styles.css`.
- Local static/unit checks passed for JS syntax, py_compile,
  frontend/product-history unittests, and JS/CSS asset equality.
- Browser/click proof, production deploy/live parity, and authenticated owner
  proof are not claimed in this local implementation step.

## 2026-07-06 - Team learning bundle pushed with rollout pending

- Scoped Amvera mirror preflight passed, and mirror-side frontend/product
  history tests, JS syntax checks, JS/CSS asset equality, and cached diff check
  passed for the `owner-qa-20260706i` bundle.
- Staged only intended CRM files for the Team learning recovery bundle, tests,
  docs, product-history, and graph JSON/report despite older unstaged CRM
  leftovers in the mirror.
- Created and pushed Amvera mirror commit `be929e6`
  (`Deploy team learning recovery tasks`) to `origin master`.
- Production `/api/ready` returned ready with PostgreSQL production and no
  issues, and anonymous `/api/admin/static/assets` returned HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.
- Frontend live parity is not claimed yet: the first live root check still
  referenced `owner-qa-20260706h`, direct `owner-qa-20260706i` JS/CSS asset
  requests returned HTTP 404, and a later marker retry failed DNS resolution
  for `crm.iq-barakah.ru`.
- Browser/click proof for `data-create-team-learning-tasks` and authenticated
  owner proof remain open.

## 2026-07-06 - Team learning bundle is live

- After follow-up commit `55692d1`, a direct no-secrets retry verified
  production `/api/ready` returned ready with PostgreSQL production and no
  issues.
- Live root now references
  `styles.owner-qa-20260706i.css?v=team-learning-recovery-20260706i` and
  `app.owner-qa-20260706i.js?v=team-learning-recovery-20260706i`.
- Live JS contains `teamLearningRecoveryTaskRows`,
  `data-create-team-learning-tasks`, `learning_recovery`, and
  `Learning recovery задачи созданы`.
- Live CSS contains shared shell/auth/navigation/workload/cockpit markers.
- Anonymous `GET /api/admin/static/assets` returns HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.
- Browser/click proof for `data-create-team-learning-tasks` and authenticated
  owner proof remain unclaimed.

## 2026-07-06 - Graph checked team learning live proof

- Reran official `graphify update .` after recording Team learning live
  parity.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed at 14:24 local
  time and `GRAPH_REPORT.md` reports 27937 nodes, 88708 edges, and 51
  communities.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 27937 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-06 - Graph checked team learning deploy status

- Reran official `graphify update .` after recording the Team learning deploy
  status.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed at 14:21 local
  time and `GRAPH_REPORT.md` reports 27937 nodes, 88708 edges, and 51
  communities.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 27937 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.
- Live frontend parity for `owner-qa-20260706i` remains pending rollout/DNS
  stability.

## 2026-07-06 - Graph indexed team learning recovery

- Ran official `graphify update .` from `ACTIVE/crm` after adding Team review
  learning recovery task creation.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed at 14:15 local
  time and `GRAPH_REPORT.md` reports 27937 nodes, 88708 edges, and 51
  communities.
- `graphify-out/graph.json` contains `teamLearningRecoveryTaskRows()`.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 27937 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-06 - Finance owner copy smoke coverage widened

- Anti-repeat gate found recent owner cockpit/live parity, deploy mirror,
  Jarvas follow-up, and report-wrapper slices, so this run stayed in the
  existing finance workflow instead of adding another report wrapper, endpoint,
  or owner screen.
- Extended the shared `scripts/smoke-copy-buttons.js` browser/click smoke so a
  Playwright-capable run clicks the existing finance owner copy controls:
  `Контроль оплат owner`, `Сверка оплат owner`, and `Денежный фокус owner`.
- Added a frontend binding regression test for the finance smoke selectors,
  headings, focus text, and last-copy status text.
- Updated README/current-state docs to record that this is smoke tooling and
  static coverage only; fresh finance browser/click proof is not claimed until
  the smoke runs in a browser-capable environment.
- No production deploy or frontend asset bump was needed because this changed
  QA tooling/docs/tests, not the shipped `app.js`/`styles.css` runtime bundle.

## 2026-07-06 - Referral payout queue creates CRM tasks

- Anti-repeat gate found recent owner-home live parity, client next-touch,
  Telegram delivery tasks, and Jarvas/finance copy-smoke slices, so this run
  returned to the existing Barakah/referrals workflow instead of adding another
  report wrapper or admin endpoint.
- Extended `Referral payout owner` with `Создать задачи payout`: payout-ready,
  payout-plus-follow-up, and invited-without-payment rows now become dated CRM
  tasks through the existing `/api/tasks` persistence path.
- Added stable `referral-payout-review-*` `autoKey` duplicate protection, so
  repeated clicks skip already-open payout/follow-up tasks.
- Created tasks use no-secrets fields only: client id/name, safe payout/sadaqa
  aggregates, gate, owner action, proof requirement, source
  `referral_payout`, and action type `referral_payout_review`.
- Bumped the physical frontend pair to `owner-qa-20260706g` with
  `referral-payout-tasks-20260706g` query markers and synchronized the pair
  with canonical `app.js` / `styles.css`.
- Local static/unit checks passed for JS syntax, frontend/product-history
  tests, referral payout binding coverage, asset equality, and py_compile.
- Browser/click proof, production live parity, and authenticated owner proof
  are not claimed in this local implementation step.

## 2026-07-06 - Graph indexed referral payout task workflow with HTML blocker

- Ran official `graphify update .` after adding Referral payout task creation.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed at 10:11 local
  time and report `26634` nodes, `84542` edges, and `50` communities.
- The refreshed graph contains `referralPayoutTaskRows()`.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 26634 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-06 - Sales next-step bundle pushed with live DNS blocked

- Scoped Amvera mirror checks passed for preflight, JS syntax, py_compile,
  frontend/product-history tests, JS/CSS asset equality, and cached diff check.
- Staged only intended CRM files for the current `owner-qa-20260706h` bundle,
  tests, docs, product-history, and graph JSON/report despite older unstaged
  CRM leftovers in the mirror.
- Created and pushed Amvera mirror commit `2dc944b`
  (`Deploy sales next-step tasks`) to `origin master`.
- Production live parity is not claimed: `/api/ready`, root refs, direct
  `20260706h` JS/CSS markers, and anonymous static-assets gate checks all
  failed DNS resolution for `crm.iq-barakah.ru` from this sandbox after the
  push and three retries.
- A later post-status retry returned HTTP 200 headers for `/api/ready`, but
  the immediate body/root/JS/CSS/gate marker retry again failed DNS
  resolution, so live readiness body and frontend parity remain unclaimed.
- Browser/click proof for `data-create-sales-next-step-tasks` and
  authenticated owner proof remain open.

## 2026-07-06 - Referral payout task bundle pushed with live rollout unresolved

- Pushed scoped Amvera CRM mirror commit `f0d6f3e` with the
  `owner-qa-20260706g` referral payout task bundle, tests, docs,
  product-history, and graph JSON/report.
- Mirror-side preflight passed and mirror-side JS syntax, py_compile,
  frontend/product-history tests, JS/CSS asset equality, and staged diff check
  passed before push.
- First production `/api/ready` after push returned HTTP 200 ready with
  PostgreSQL production and no issues, and anonymous
  `/api/admin/static/assets` returned HTTP 401 `authentication_required` with
  `cache-control: no-store`.
- Live root still referenced the previous `owner-qa-20260706f` bundle, and
  direct `owner-qa-20260706g` JS/CSS asset requests returned HTTP 404, so
  frontend live parity for the new bundle is not claimed.
- A later `/api/ready` retry returned Amvera 503 HTML, and three subsequent
  retries failed DNS resolution for `crm.iq-barakah.ru`; current live rollout
  status is therefore unresolved from this sandbox.
- Browser/click proof and authenticated owner proof were not run.

## 2026-07-06 - Referral payout task bundle is live

- A later no-secrets production retry verified `/api/ready` recovered to HTTP
  200 ready with PostgreSQL production and no issues.
- Live root references
  `styles.owner-qa-20260706g.css?v=referral-payout-tasks-20260706g` and
  `app.owner-qa-20260706g.js?v=referral-payout-tasks-20260706g`.
- Live JS contains `referralPayoutTaskRows`,
  `data-create-referral-payout-tasks`, `referral_payout_review`, and
  `Referral payout задачи созданы`.
- Live CSS contains shell/workload/cockpit markers.
- Browser/click proof and authenticated owner proof remain open.

## 2026-07-06 - Owner home navigation and cards made actionable

- Treated the owner home as a product-completion slice, not a full redesign:
  no backend, no new modules, and no architecture changes.
- Simplified visible owner navigation to primary working tabs:
  `Главная`, `Клиенты`, `Продажи`, `Финансы`, `Команда`, `Задачи`, and
  `Отчёты`.
- Removed symbol badges and noisy navigation counters from the visible nav;
  numbers remain inside cards and sections.
- Added direct first-screen cockpit links to existing routes:
  `Проверить оплаты`, `Открыть follow-up`, `Проверить каналы`,
  `Посмотреть нагрузку`, `Посмотреть риски`, `Разобрать задачи`, and
  `Создать задачи на сегодня`.
- Renamed owner-facing card areas from internal wording to management wording:
  `На сегодня`, `Деньги`, `Клиенты`, `Маркетинг`, `Команда`, `Риски`, and
  `Результаты`.
- Bumped the physical frontend pair to `owner-qa-20260706f` with
  `owner-home-actions-20260706f` query markers and synchronized the pair with
  canonical `app.js` / `styles.css`.
- Removed the remaining visible `proof-контроль` wording from the report task
  empty state and replaced it with owner-facing `контроль результата`.
- Local static/unit checks passed for JS syntax, frontend/product-history
  tests, calm navigation, owner-home QA/evidence exclusion, cockpit CTA labels,
  and asset equality.
- Local browser/click proof was attempted through node_repl Playwright, but
  Chromium launch was blocked by the macOS sandbox with
  `MachPortRendezvousServer Permission denied`; click proof is not claimed.
- Ran `graphify update .` from `ACTIVE/crm`; `graphify-out/graph.json` and
  `graphify-out/GRAPH_REPORT.md` refreshed with 25,992 nodes, 82,485 edges,
  and 48 communities, while `graphify-out/graph.html` remained old because the
  installed graphify HTML renderer still blocks oversized graphs.
- Deployed the final `owner-qa-20260706f` bundle through the scoped Amvera CRM
  mirror. Production `/api/ready` returned ready, live root references
  `styles.owner-qa-20260706f.css?v=owner-home-actions-20260706f` and
  `app.owner-qa-20260706f.js?v=owner-home-actions-20260706f`, direct JS/CSS
  marker checks passed, and anonymous `/api/admin/static/assets` returned HTTP
  401 `authentication_required`.

## 2026-07-06 - Owner home copy made less technical

- Responded to owner feedback that the CRM first screen still looked too
  systematic and internal.
- Kept the existing owner cockpit architecture but changed its presentation:
  visible/copy text now translates helper terms such as `proof`, `SLA`,
  `owner_today`, `smoke`, `closed/no result`, and `payment risk` into readable
  Russian management language.
- Removed `QA daily pulse owner` and `Evidence daily pulse owner` from the
  owner home render path while keeping their helper functions available for
  QA/tooling surfaces.
- Reworded copy confirmations from `Owner cockpit скопирован` and
  `Daily pulse owner скопирован` to `Обзор собственника скопирован` and
  `Фокус дня скопирован`.
- Bumped the physical frontend pair to `owner-qa-20260705h` with
  `owner-home-human-copy-20260705h` query markers and synchronized the pair
  with canonical `app.js` / `styles.css`.
- Added a frontend regression test that asserts the owner screen renders
  `ownerCockpitLaunchPanel()` and `ownerDailyPulsePanel()` but does not render
  the internal daily-pulse QA/evidence panels.
- Local static/unit checks passed for JS syntax, shared copy-smoke syntax,
  frontend/product-history tests, and asset equality. Browser/click and
  production live parity for the new `h` bundle are not claimed until deploy
  and live marker checks run.

## 2026-07-06 - Graph indexed owner home copy polish with HTML blocker

- Ran official `graphify update .` from `ACTIVE/crm` after the owner home copy
  polish.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed and report
  `22195` nodes, `70310` edges, and `43` communities.
- The refreshed graph contains `ownerDisplayText`.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 22195 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-06 - Owner home human copy is live on production

- Pushed Amvera CRM mirror commit `9f715c9` with the `owner-qa-20260705h`
  frontend bundle.
- Production `/api/ready` returned ready with PostgreSQL production and no
  issues.
- Live root HTML references
  `styles.owner-qa-20260705h.css?v=owner-home-human-copy-20260705h` and
  `app.owner-qa-20260705h.js?v=owner-home-human-copy-20260705h`.
- Live JS contains `ownerDisplayText`, `Панель собственника`, `Фокус дня`,
  `Обзор собственника скопирован`, `Фокус дня скопирован`, and
  `data-copy-owner-cockpit-launch`.
- Live CSS contains `app-shell`, `auth-screen`, `nav-item`, and
  `workload-row` markers.
- Anonymous `GET /api/admin/static/assets` returned HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.
- Browser/click proof and authenticated owner response-body proof are not
  claimed because no private owner browser session was used.

## 2026-07-06 - Graph rerun after owner home live proof hit HTML blocker

- Ran official `graphify update .` from `ACTIVE/crm` after recording the
  production owner-home proof.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` timestamps refreshed and
  `GRAPH_REPORT.md` reports `22195` nodes, `70310` edges, and `43`
  communities.
- A direct search did not find `iqb-crm-20260706-020` inside the graph JSON, so
  content-level indexing of the deploy event is not claimed.
- Official graphify again exited non-zero on oversized HTML visualization:
  `Graph has 22195 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-06 - Graph indexed finance smoke coverage with HTML blocker

- Ran official `graphify update .` from `ACTIVE/crm` after widening finance
  owner copy-smoke coverage.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed at 03:33 local
  time and report `21571` nodes, `68311` edges, and `42` communities.
- The refreshed graph contains
  `test_copy_button_smoke_covers_finance_owner_flows`.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 21571 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-06 - Jarvas follow-up copy added to shared smoke

- Anti-repeat gate found recent owner cockpit, deploy mirror, live parity,
  Jarvas follow-up, and report-wrapper slices, so this run did not add another
  report wrapper, neighboring endpoint, or new owner screen.
- Extended the existing `scripts/smoke-copy-buttons.js` browser/click smoke to
  navigate to `#jarvas`, click `data-copy-jarvas-follow-up`, and verify
  visible `AI follow-up скопирован` plus `Последний AI follow-up:` status.
- Added a static regression test so the smoke keeps the Jarvas route, heading,
  selector, focus text, and last-copy status wired.
- Updated README/current-state docs to make `AI follow-up owner` part of the
  shared local copy-button proof path without exposing contacts, links,
  provider payloads, prompts, cookies, tokens, credentials, or private client
  data.
- Verified local HTTP readiness on the temporary CRM server:
  `GET http://127.0.0.1:8776/api/ready` returned ready in development/SQLite.
- Local browser/click proof is not claimed: repo Node cannot resolve
  `playwright`, and node_repl Playwright with system Chrome aborted under
  sandbox automation with SIGABRT/EPERM before opening the page.
- No production deploy or frontend asset bump was needed because this changed
  QA tooling/docs/tests, not the shipped `app.js`/`styles.css` runtime bundle.

## 2026-07-06 - Frontend binding guard follows Jarvas bundle

- Anti-repeat gate found the recent owner cockpit, deploy mirror, live parity,
  and graph maintenance slices, so this run did not add another report wrapper
  or admin endpoint.
- Found a local frontend readiness blocker: `index.html` and the top asset
  binding test already targeted `owner-qa-20260705e` /
  `jarvas-follow-up-20260705e`, but the auth/reset frontend binding test still
  asserted the older `owner-qa-20260705d` owner-cockpit asset strings.
- Updated the stale frontend binding assertions to the current
  `app.owner-qa-20260705e.js?v=jarvas-follow-up-20260705e` and
  `styles.owner-qa-20260705e.css?v=jarvas-follow-up-20260705e` markers.
- Verified canonical `app.js` and `styles.css` are byte-equal to the current
  physical `20260705e` JS/CSS assets.
- Local static/unit checks now pass for JS syntax, Python compile, frontend
  binding tests, product-history tests, and asset equality.
- No runtime behavior, production deploy, browser/click QA, or authenticated
  owner proof is claimed from this maintenance slice.
- `graphify update .` refreshed `graphify-out/graph.json` and
  `graphify-out/GRAPH_REPORT.md` at 01:47 local time with 20327 nodes, 64321
  edges, and 39 communities.
- `graphify-out/graph.json` contains the
  `test_auth_forms_hide_reset_flow_and_strip_password_query` node after the
  test repair.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed current:
  graphify exited non-zero with `Graph has 20327 nodes - too large for HTML
  viz`.
- Scoped Amvera mirror preflight initially returned `ok=true` with no dirty
  CRM or unrelated paths, but a broad `ACTIVE/crm` sync exposed unintended
  mirror differences in older asset files and helper scripts. No files were
  staged, committed, pushed, or deployed from that mixed mirror state.

## 2026-07-05 - Owner cockpit 20260705c live parity verified

- Anti-repeat gate found recent owner cockpit, cache-bust, deploy preflight,
  and mirror push work, so this run did not add another owner/report/admin
  wrapper.
- Re-ran the production parity blocker for the already pushed
  `owner-qa-20260705c` bundle without credentials.
- Direct `curl https://crm.iq-barakah.ru/api/ready` returned ready with
  PostgreSQL production and no issues.
- Direct live root HTML proof found
  `styles.owner-qa-20260705c.css?v=owner-cockpit-dashboard-20260705c` and
  `app.owner-qa-20260705c.js?v=owner-cockpit-dashboard-20260705c`.
- Direct live JS proof found `ownerCockpitDashboardRows`,
  `data-copy-owner-cockpit-launch`, and `Owner cockpit dashboard`.
- Direct live CSS proof fetched the current CSS and found the shared
  `app-shell` marker.
- Direct anonymous `GET /api/admin/static/assets` returned HTTP 401 with JSON
  `authentication_required` and `cache-control: no-store`, so the owner-only
  gate remains protected.
- The structured `smoke-admin-gates --frontend-assets-only` batch still failed
  DNS resolution through urllib and curl fallback in this sandbox; this entry
  claims only the successful direct curl checks, not a passing batch smoke.
- `graphify update .` from `ACTIVE/crm` refreshed `graphify-out/graph.json`
  and `graphify-out/GRAPH_REPORT.md` at 18:20 local time with 19083 nodes,
  60331 edges, and 38 communities.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed current:
  graphify exited non-zero with `Graph has 19083 nodes - too large for HTML
  viz`.
- Browser/click QA is not claimed in this run, and authenticated owner proof
  was not run because no private owner session cookie was provided.

## 2026-07-05 - Owner cockpit dashboard combines digest and proof gaps

- Anti-repeat gate found the existing Owner cockpit launch, Owner digest
  export, task proofClosure, and frontend parity smoke work, so this slice did
  not add another Reports wrapper or new backend endpoint.
- Upgraded the first owner screen from a launch-only queue to
  `Owner cockpit dashboard`: digest, money, clients, marketing, team, alerts,
  and proof gaps now appear in one compact cockpit block before the launch
  queue.
- The dashboard reuses existing helpers:
  `reportOwnerDigestRows`, `financeMoneyFocusRows`, `clientFollowUpRows`,
  `marketingActionOwnerRows`, `teamRoleLoadRows`, `alertSlaHandoffRows`, and
  `ownerTodayProofRows`.
- Kept the existing `data-copy-owner-cockpit-launch` copy action, but copied
  text now includes cockpit blocks plus the launch queue and only safe
  operational fields: area, value, owner action, proof, and source helper.
- Bumped physical frontend assets to `owner-qa-20260705b`; `index.html`
  references `app.owner-qa-20260705b.js` and
  `styles.owner-qa-20260705b.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Local browser/click smoke verified the owner route click:
  `Owner cockpit скопирован`, visible `Последний owner cockpit:`, and
  `consoleErrors: []`. The same smoke still skipped the Finance reconciliation
  route in this role/session because that route did not render the expected
  heading, so that skipped Finance check is not claimed here.
- Production live parity and authenticated production owner proof are not
  claimed in this local slice.
- After the history update, `graphify update .` refreshed `graph.json` and
  `GRAPH_REPORT.md` with `ownerCockpitDashboardRows`, but `graph.html` was not
  regenerated because the installed graphify renderer hit the oversized graph
  blocker: `Graph has 18453 nodes - too large for HTML viz`.
- Production `/api/ready` returned ready with PostgreSQL, but live root HTML
  still referenced the older `owner-qa-20260704h` bundle and direct requests
  for the new `owner-qa-20260705b` JS/CSS assets returned HTTP 404. Deploy was
  not run because `/private/tmp/iqb-crm-amvera-repo` is not a git checkout in
  this sandbox.
- After restoring the correct Amvera CRM mirror and pushing commit `f242613`,
  production `/api/ready`, live root HTML, live JS markers, and anonymous
  task-accountability auth gate passed. The first post-deploy request had
  already cached a 404 for the `styles.owner-qa-20260705b.css?...` URL at
  Cloudflare, so the bundle was bumped again to `owner-qa-20260705c` before the
  final CSS marker check.

## 2026-07-05 - Frontend parity smoke can run without admin batch

- Retried no-secrets production frontend parity for `owner-qa-20260705a`, but
  `crm.iq-barakah.ru` failed DNS resolution through both Python networking and
  curl fallback, so live `/api/ready`, root HTML, JS marker, and CSS proof are
  not claimed.
- `/private/tmp/iqb-crm-amvera-repo` is not currently a git checkout in this
  sandbox, so a scoped CRM deploy was not safe to run from here.
- Extended existing `scripts/smoke-admin-gates.py` with
  `--frontend-assets-only`, which checks only `/api/ready`, live root HTML, and
  public JS/CSS assets. It implies `--frontend-assets` and skips the full
  anonymous admin-gate batch.
- Added unit coverage proving `--frontend-assets-only` does not call admin
  endpoints and still validates root/assets/markers.
- Fixed physical asset parsing for current cache-busted `?v=` URLs, so the
  narrow smoke fetches `app.owner-qa-20260705a.js?v=...` and
  `styles.owner-qa-20260705a.css?v=...` instead of silently checking only root
  HTML.
- No frontend files changed, so no cache-proof asset bump was needed.

## 2026-07-05 - Owner cockpit launch on first screen

- Anti-repeat gate found recent Owner digest, task proofClosure, critical
  auto-task, referral payout, and production parity slices, so this run did
  not add another Reports wrapper or new admin endpoint.
- Browser/click QA is not claimed from this shell because Node cannot resolve
  Playwright and Python cannot import Playwright.
- Extended the existing owner home screen with `Owner cockpit launch`, a
  copyable queue that pulls from current money, client follow-up, owner_today,
  proof, team, marketing, and alert/SLA helpers.
- The copied handoff includes area, title, signal, owner action, proof
  requirement, and source helper only; it omits contacts, access links,
  payment links, provider payloads, cookies, tokens, credentials, and private
  client data.
- Bumped physical frontend assets to `owner-qa-20260705a`; `index.html`
  references `app.owner-qa-20260705a.js` and
  `styles.owner-qa-20260705a.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Extended `scripts/smoke-copy-buttons.js` so a Playwright-capable local run
  now clicks `data-copy-owner-cockpit-launch` and verifies the visible
  `Последний owner cockpit:` status.
- Production live parity is not claimed: direct curl to
  `https://crm.iq-barakah.ru/api/ready` failed DNS resolution from this
  sandbox before deploy/live marker checks could run.
- Authenticated owner proof is not claimed because no private owner session
  cookie was provided.

## 2026-07-05 - Graph indexed owner cockpit launch with HTML blocker

- Ran official `graphify update .` from `ACTIVE/crm` after the owner cockpit
  launch history update.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed and
  include `ownerCockpitLaunch*` nodes.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 17835 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-04 - Task accountability exposes proof closure

- Anti-repeat gate found recent owner digest, critical auto-task, referral
  payout, alert SLA, connector parity, and owner_today proof work, so this run
  did not add another Reports wrapper or frontend owner block.
- Browser/click QA remains unavailable because Node cannot resolve Playwright
  and Python cannot import Playwright.
- Extended the existing owner-only `GET /api/admin/tasks/accountability`
  response instead of adding a neighboring endpoint.
- Added a safe `proofClosure` section for closed/no-result tasks with owner
  action and proof requirement, and added a matching next check:
  `Вернуть на proof review`.
- Repaired the existing product-history duplicate event-id tail before
  appending this run's event; no history record was removed.
- No frontend files were changed, so no physical JS/CSS asset bump was needed.
- Local targeted check passed:
  `python3 -m unittest tests.test_auth_rbac.AdminTaskAccountabilityUnitTest -v`.
- Not claimed: production live route proof, authenticated owner response-body
  proof, browser/click QA, deploy, or graph HTML refresh.

## 2026-07-04 - Current 04h live parity is still stale

- Ran a no-secrets production parity check for the current local
  `owner-qa-20260704h` bundle after local tests passed.
- Production `/api/ready` returned ready with PostgreSQL production and no
  issues.
- Live root HTML still references `styles.owner-qa-20260704d.css` and
  `app.owner-qa-20260704d.js`, not the local
  `owner-qa-20260704h` bundle.
- Direct live fetches for `app.owner-qa-20260704h.js` and
  `styles.owner-qa-20260704h.css` returned HTTP 404.
- Not claimed: production live parity for `owner-qa-20260704h`,
  browser/click QA, authenticated owner proof, deploy, or graph HTML refresh.

## 2026-07-04 - Critical auto-task handoff and batch action

- Added `Owner digest export` to Reports after `План на сегодня owner`.
- The digest combines current Reports recommendations with real `owner_today`
  tasks, proof/result status, open/no-proof gaps, and a short `Добить завтра`
  section.
- Added `Скопировать owner digest` and a visible
  `Последний owner digest:` status line; the copied text intentionally uses
  only owner, action, status, proof, due date, and source.
- Local browser/click smoke verified the full chain: copy plan, create
  `owner_today` tasks, close one proof, return to Reports, copy digest, see
  `Owner digest скопирован`, see `Последний owner digest:`, and
  `consoleErrors: []`.
- The current synchronized frontend bundle remains `owner-qa-20260704h` with
  query `?v=auto-task-critical-20260704h`.
- Pushed Amvera CRM mirror commit `015ca88`; production `/api/ready` returned
  ready, live root references the `owner-qa-20260704h` JS/CSS files, live JS
  contains owner digest and critical-task markers, live CSS contains shell/task
  markers, and anonymous `GET /api/admin/tasks/accountability` returned
  HTTP 401 with `cache-control: no-store`.

- Anti-repeat gate found recent connector, alert SLA, AI ownerToday, and admin
  accountability slices, so this run stayed inside the existing `Задачи`
  command center instead of adding another Reports wrapper, admin endpoint, or
  neighboring owner surface.
- Added `critical handoff` to `Автозадачи`: a copyable no-secrets handoff for
  the current high-priority suggestions that copies only task title,
  responsible person, due date, client label, and reason.
- Added `Создать критичное`: a one-click batch action that creates the current
  critical suggestions through the existing task persistence, skips already
  open `autoKey` duplicates, and leaves the owner on the `Сегодня` task slice.
- Updated `scripts/smoke-copy-buttons.js` so a future Playwright-capable local
  run can click the new handoff and verify the new batch status in the same
  Tasks smoke flow.
- Bumped physical frontend assets to `owner-qa-20260704h`; `index.html`
  references `app.owner-qa-20260704h.js` and
  `styles.owner-qa-20260704h.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Local checks passed: JS syntax for canonical/current physical JS and the
  shared smoke script, Python syntax for frontend/product-history tests,
  frontend-binding and product-history unittests, and current JS/CSS asset
  equality.
- Not claimed: browser/click QA for `data-copy-auto-task-critical` or
  `data-create-auto-task-critical`, production live parity for
  `owner-qa-20260704h`, authenticated owner proof, deploy, or graph HTML
  refresh.

## 2026-07-04 - Product-history duplicate event IDs repaired

- Reproduced the product-history blocker: `python3 -m unittest
  ACTIVE.crm.tests.test_product_history -v` failed with `events.jsonl contains
  duplicate event ids`.
- Anti-repeat gate found the recent connector, client follow-up, access,
  finance, alert SLA, referral payout, and owner-digest maintenance slices, so
  this run did not add another owner wrapper, report block, screen, or admin
  endpoint.
- Renumbered the duplicate tail events deterministically: referral payout owner
  queue is now `iqb-crm-20260704-026`, and owner digest asset parity repair is
  now `iqb-crm-20260704-027`. The earlier owner digest asset gate test repair
  remains `iqb-crm-20260704-025`.
- Verified the event stream has unique ids again before appending the repair
  record.
- Not claimed: production live parity, browser/click QA, authenticated owner
  proof, deploy, or graph HTML refresh.

## 2026-07-04 - Production still serves alert SLA bundle

- Ran a no-secrets production readiness check after the product-history repair:
  `https://crm.iq-barakah.ru/api/ready` returned ready with PostgreSQL
  production and no issues.
- Checked current local root asset references and found the active local bundle
  is `owner-qa-20260704h` / `auto-task-critical-20260704h`.
- Verified the live root still serves
  `styles.owner-qa-20260704d.css?v=alert-sla-handoff-20260704d` and
  `app.owner-qa-20260704d.js?v=alert-sla-handoff-20260704d`.
- Direct live fetches for `app.owner-qa-20260704h.js` and
  `styles.owner-qa-20260704h.css` returned 404, so live parity for the current
  local bundle is not claimed.
- No deploy was run in this repair slice because the `owner-qa-20260704h`
  frontend change was already present in the checkout and was not authored by
  this run; staging it through the mirror without owning the diff would be
  unsafe.

## 2026-07-04 - Owner digest asset gate test repaired

- Anti-repeat gate found recent connector, alert SLA, AI ownerToday, and admin
  accountability slices, so this run did not add another Reports wrapper,
  admin endpoint, or neighboring owner surface.
- Reproduced the local product-history/frontend regression: the suite failed
  because `test_auth_forms_hide_reset_flow_and_strip_password_query` still
  expected stale `owner-qa-20260704e` asset references while `index.html`
  already uses `owner-qa-20260704g`.
- Updated the auth/reset frontend binding assertion to the current
  `app.owner-qa-20260704g.js?v=owner-digest-20260704g` and
  `styles.owner-qa-20260704g.css?v=owner-digest-20260704g` pair.
- Verified locally: frontend-binding and product-history unittests now pass,
  Python syntax checks pass, canonical/current physical JS syntax passes, and
  `owner-qa-20260704g` JS/CSS are byte-equal to canonical `app.js` /
  `styles.css`.
- Not claimed: production live parity, browser/click QA, authenticated owner
  proof, deploy, or graph HTML refresh.

## 2026-07-04 - Referral payout owner queue added

- Extended the existing Barakah/referrals screen instead of adding another
  report wrapper or admin endpoint.
- Added `Referral payout owner`: a copyable queue for payout-ready, payout plus
  unpaid follow-up, and invited-without-payment rows.
- The copied handoff includes aggregate referral metrics, payout/sadaqa
  amounts, owner action, and proof requirement while omitting share URLs,
  contacts, payment links, provider payloads, access links, cookies, tokens,
  and private client data.
- The active physical frontend assets are `owner-qa-20260704h` after concurrent
  asset-gate repair; `index.html` references `app.owner-qa-20260704h.js` and
  `styles.owner-qa-20260704h.css`, both synchronized with canonical `app.js` /
  `styles.css`.
- Local checks passed so far: JS syntax for canonical/current physical JS,
  py_compile for frontend/product-history tests, frontend-binding unittest,
  and current JS/CSS asset equality.
- Browser/click QA is blocked in this run: Playwright is missing in Node and
  Python, Chrome is not installed, and Computer Use approval for Safari was
  denied.
- Not claimed: production live parity for `owner-qa-20260704h`, deploy,
  browser/click QA, authenticated owner proof, or graph HTML refresh.

## 2026-07-04 - Alert SLA handoff owner

- Retried pending production parity for `owner-qa-20260704c` first; structured
  `smoke-admin-gates --frontend-assets` could not resolve
  `crm.iq-barakah.ru` through urllib or curl fallback, so no new live CSS,
  browser, or authenticated owner proof is claimed.
- Browser/click QA remains unavailable because Node cannot resolve Playwright
  and Python cannot import Playwright.
- Extended the existing `Уведомления` screen instead of adding another Reports
  wrapper, admin endpoint, or neighboring alert dashboard.
- Added `SLA handoff owner`: a copyable queue for breached, due-soon, and
  executive alerts. It lists the alert type, responsible owner, SLA state,
  escalation owner/action, and proof requirement while omitting contacts,
  access links, provider payloads, cookies, tokens, and private client data.
- Bumped physical frontend assets to `owner-qa-20260704d`; `index.html`
  references `app.owner-qa-20260704d.js` and
  `styles.owner-qa-20260704d.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Local checks passed: JS syntax for canonical/current physical JS, py_compile
  for frontend/product-history tests, frontend-binding and product-history
  unittests, and current JS/CSS asset equality.
- Not claimed: production live parity for `owner-qa-20260704d`, browser/click
  QA for `data-copy-alert-sla-handoff`, authenticated owner proof, or graph
  HTML refresh.

## 2026-07-04 - Alert SLA handoff pushed, live rollout pending

- Pushed Amvera CRM mirror commit `48f28e3` with the scoped alert SLA handoff
  frontend, tests, docs/history, and graph JSON/report files.
- Mirror-side checks before push passed: frontend-binding and product-history
  unittests, Python syntax for those tests, JS syntax for canonical/current
  physical app bundles plus `scripts/smoke-copy-buttons.js`, current JS/CSS
  asset equality, duplicate event-id scan, and scoped staged diff check.
- Immediate post-push no-secrets checks verified production `/api/ready`
  returned ready with PostgreSQL production and no issues, and anonymous
  `/api/admin/notifications/accountability` returned HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.
- Live frontend parity is not claimed yet: root HTML did not yet reference
  `owner-qa-20260704d`, direct `app.owner-qa-20260704d.js` returned 404, and
  the later retry for `/api/ready`, root, JS, and CSS hit DNS resolution
  failure for `crm.iq-barakah.ru`.
- Not claimed: live root/JS/CSS parity for `owner-qa-20260704d`,
  browser/click QA, authenticated owner proof, or graph HTML refresh.

## 2026-07-04 - Alert SLA handoff live markers verified

- Retried production after follow-up mirror commit `44caf6a`.
- Verified production `/api/ready` returned ready with PostgreSQL production
  and no issues.
- Verified live root HTML references
  `styles.owner-qa-20260704d.css?v=alert-sla-handoff-20260704d` and
  `app.owner-qa-20260704d.js?v=alert-sla-handoff-20260704d`.
- Verified live JS contains `alertSlaHandoffRows`,
  `data-copy-alert-sla-handoff`, and `SLA handoff owner`.
- Verified live CSS body contains shell/login/navigation markers:
  `app-shell`, `auth-screen`, and `nav-item`.
- Not claimed: browser/click QA for `data-copy-alert-sla-handoff`,
  authenticated owner proof, or graph HTML refresh.

## 2026-07-04 - Alert SLA live proof graph checked

- Retried the existing no-secrets structured frontend-assets smoke for
  `owner-qa-20260704d`; this retry did not prove fresh live parity because
  `crm.iq-barakah.ru` did not resolve through either urllib or curl fallback.
- Confirmed the graph JSON/report refresh after the alert SLA live-proof event:
  `graphify-out/GRAPH_REPORT.md` includes the current `owner-qa-20260704d`
  graph state and reports 15369 nodes, 48480 edges, and 31 communities.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed current
  because the installed graphify HTML visualization still cannot render the
  oversized graph.
- Not claimed: new live parity beyond the earlier 07:37 direct curl proof,
  browser/click QA, authenticated owner proof, or graph HTML refresh.

## 2026-07-04 - Connector gates bundle is live

- Pushed Amvera CRM mirror commit `c6203f0` with the current
  `owner-qa-20260704c` connector-gates bundle plus the repeatable connector
  copy-smoke coverage and matching docs/history/graph files.
- Mirror-side checks before push passed: frontend-binding and product-history
  unittests, Python syntax for those tests, JS syntax for canonical/current
  physical app bundles and `scripts/smoke-copy-buttons.js`, current JS/CSS
  asset equality, duplicate event-id scan, and scoped staged diff check.
- A structured `smoke-admin-gates --frontend-assets` attempt before deploy
  still failed DNS resolution through urllib and curl fallback; direct curl
  readiness immediately before deploy returned `ready`, so the deploy proceeded
  with post-push direct curl verification.
- Post-push direct no-secrets verification passed for production `/api/ready`,
  live root HTML references to `styles.owner-qa-20260704c.css` and
  `app.owner-qa-20260704c.js`, live JS markers for
  `Connector diagnostics owner`, `integrationConnectorGateLabel`,
  `data-copy-integration-connectors`, `status_sync_gate`, and `live_lead_gate`,
  and anonymous `/api/admin/integrations/diagnostics` HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.
- Not claimed: live CSS body proof because three direct CSS retries failed DNS
  resolution after JS proof passed, browser/click QA because Playwright remains
  unavailable here, authenticated owner proof because no private owner session
  cookie was used, or graph HTML refresh.

## 2026-07-04 - Graph checked connector live proof

- Ran official `graphify update .` after recording the `c6203f0` production
  live proof.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` have fresh 06:28 local
  timestamps and `GRAPH_REPORT.md` reports 14775 nodes, 46596 edges, and 29
  communities.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 14775 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-04 - Connector diagnostics added to copy smoke

- Retried pending production parity for `owner-qa-20260704c`; the structured
  no-secrets frontend-assets smoke still could not resolve
  `crm.iq-barakah.ru` through urllib or curl fallback, so live parity is not
  claimed.
- Checked local browser prerequisites: Node could not resolve `playwright` and
  Python could not import `playwright`, so browser/click proof is not claimed.
- Extended the existing repeatable `scripts/smoke-copy-buttons.js` browser
  smoke instead of adding another screen, report wrapper, endpoint, or ad-hoc
  one-off QA command.
- The smoke now navigates to `Интеграции`, waits for
  `Connector diagnostics owner`, clicks `data-copy-integration-connectors`,
  and verifies visible `Integration connectors скопирован` plus
  `Последние connector diagnostics:` status text.
- Added a frontend binding guard that proves the shared smoke keeps the
  connector diagnostics route, heading, selector, focus text, and last-copy
  status line.
- Local checks passed: `node --check` for `smoke-copy-buttons.js`,
  `py_compile` for frontend/product-history tests, and frontend-binding plus
  product-history unittests.
- Not claimed: live production parity, browser/click QA, authenticated owner
  proof, or graph HTML refresh.

## 2026-07-04 - Graph indexed connector smoke coverage

- Ran official `graphify update .` after adding connector diagnostics to the
  shared copy-button smoke.
- Graph JSON/report refreshed at 05:43 local time; `GRAPH_REPORT.md` reports
  14775 nodes, 46596 edges, and 29 communities.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 14775 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-04 - Owner today proof opens the task focus

- Extended the existing `Proof закрытия owner` workflow instead of adding a new
  report wrapper or admin endpoint.
- Added `Показать owner_today`, which switches the owner to `Задачи`, applies
  the `owner-today` task filter, clears unrelated due/assignee/handoff filters,
  and updates the top focus text with the current owner_today proof summary.
- After `Создать задачи на сегодня`, the CRM now keeps the Tasks screen scoped
  to the `owner-today` filter instead of dropping the owner into all tasks.
- The task KPI cards now include `Owner today`, so Reports-created work is
  visible as its own operational count.
- The current local frontend bundle is `owner-qa-20260704b` with query
  `?v=owner-today-focus-20260704b`; canonical `app.js` / `styles.css` match the
  physical JS/CSS files.
- Local checks passed: Python syntax for frontend/product-history tests,
  frontend binding and product-history tests, JS syntax for canonical/current
  physical app bundles, JS/CSS asset equality, duplicate event-id scan, and
  scoped diff check.
- Production pre-check is not claimed: direct curl to
  `https://crm.iq-barakah.ru/api/ready` failed DNS resolution from this
  sandbox before deploy/live parity could be safely run.
- Not claimed yet: production live parity for `owner-qa-20260704b`,
  browser/click proof for the new focus button, authenticated owner proof, or
  graph HTML refresh.

## 2026-07-04 - AI accountability tracks owner today proof

- Extended the existing owner-only `GET /api/admin/ai/accountability` response
  instead of adding a new admin endpoint or report wrapper.
- Added `ownerToday` counts and safe rows for tasks created from
  `План на сегодня owner`: total, open, closed, no-result, overdue-no-result,
  follow-up status, proof state, owner action, and generic proof requirement.
- The owner action points unfinished rows back to `Proof закрытия owner`, so
  backend diagnostics can verify whether Reports recommendations became closed
  task facts.
- The payload intentionally avoids task detail/result bodies that may contain
  private material and still omits contacts, access links, provider payloads,
  credentials, tokens, cookies, prompts, payment links, and private client
  data.
- Local checks passed: Python syntax for `server.py` and
  `tests/test_auth_rbac.py`, plus
  `AdminAiAccountabilityUnitTest`.
- Pushed Amvera CRM mirror commit `aaa71a1`; production `/api/ready` returned
  ready with PostgreSQL and no issues, and anonymous
  `GET /api/admin/ai/accountability` returned HTTP 401 with JSON
  `authentication_required` and `cache-control: no-store`.
- Not claimed yet: authenticated owner response-body proof.

## 2026-07-04 - Owner today tasks close with proof

- Added `Proof закрытия owner` to the existing `Задачи` screen.
- The block finds tasks created from `План на сегодня owner` by `source:
  owner_today`, `aiActionType: owner_today_action`, or `owner-today-*`
  `autoKey`, then shows open/closed/no-result counts.
- Added `Закрыть proof` for those tasks. The action writes a safe proof/result
  string from existing owner action/proof context, marks the task `done`, and
  reuses existing task PATCH persistence for result and status.
- Bumped physical frontend assets to `owner-qa-20260704a`; `index.html` now
  references `app.owner-qa-20260704a.js?v=owner-proof-20260704a` and
  `styles.owner-qa-20260704a.css?v=owner-proof-20260704a`.
- Local checks passed: JS syntax for canonical and physical app bundles, smoke
  script syntax, frontend binding tests, JS/CSS asset equality, and local
  browser/click smoke on a temporary CRM server.
- Browser QA verified Reports copy, task creation, transition to Tasks,
  `Закрыть proof`, visible `Задача закрыта proof`, visible
  `Последнее закрытие proof`, and `consoleErrors: []`.
- Pushed Amvera CRM mirror commit `02d8910`; production `/api/ready` returned
  ready, live root HTML references the `20260704a` JS/CSS files with
  `?v=owner-proof-20260704a`, live JS contains the proof-closure markers, and
  live CSS contains shell/task markers.
- Authenticated production owner click proof was not run because no private
  owner session cookie was provided.

## 2026-07-03 - Reports starts with today's owner action

- Added `План на сегодня owner` to the top of the existing `Отчёты` screen.
- The block combines `Риск-дайджест owner`, `Follow-up owner`, AI-created task
  follow-up, and `Недельная сводка owner` into the current decision queue:
  what to decide, who owns it, which action to take, which proof must close it,
  and which source produced the signal.
- Added a copy action and visible last-copy status line
  `Последний план на сегодня owner:`.
- Copied text omits contacts, access links, provider payloads, tokens,
  cookies, passwords, and private client data.
- Bumped physical frontend assets to `owner-qa-20260703m`; `index.html` now
  references `app.owner-qa-20260703m.js?v=reports-today-action` and
  `styles.owner-qa-20260703m.css?v=reports-today-action`.
- Local checks passed: JS syntax for canonical and physical app bundles,
  frontend/product-history unittests, current JS/CSS asset equality, scoped
  diff check, and browser/click smoke for finance reconciliation, marketing
  launch, Reports today action, team review, role load, and client handoff.
- Not claimed yet: live production parity for the `m` bundle or authenticated
  production owner proof.

## 2026-07-03 - Reports plan creates today's tasks

- Added `Создать задачи на сегодня` to `План на сегодня owner`.
- The action converts the current Reports owner queue into up to four open
  CRM tasks with due date `Сегодня`, source `owner_today`, AI source screen
  `reports`, action type `owner_today_action`, proof text, owner action, and
  stable `autoKey` duplicate protection.
- After creation, the CRM moves the owner to `Задачи`, resets irrelevant task
  filters, and opens the `Сегодня` slice so the plan becomes executable work.
- Added a grouped button layout for the Reports action row after browser QA
  caught the new create button overlapping the copy button.
- Bumped physical frontend assets to `owner-qa-20260703n`; `index.html` now
  references `app.owner-qa-20260703n.js?v=f161434b` and
  `styles.owner-qa-20260703n.css?v=f161434b`.
- Local checks passed: JS syntax for canonical and physical app bundles,
  smoke script syntax, frontend binding tests, JS/CSS asset equality, and
  local browser/click smoke on a temporary CRM server.
- Browser QA verified Reports copy, `Создать задачи на сегодня`, creation of
  4 tasks, transition to the task queue, and `consoleErrors: []`.
- Not claimed yet: live production parity for the `n` bundle or authenticated
  production owner proof.

## 2026-07-04 - Graph indexed reports task creation with HTML blocker

- Ran official `graphify update .` from `ACTIVE/crm` after adding
  `Создать задачи на сегодня`.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-04 00:00 local time; the report shows 13025 nodes, 41043 edges, and
  27 communities.
- The product history contains D-133 and event `iqb-crm-20260703-145`.
- The official command still exited non-zero on the known oversized HTML
  visualization blocker: `Graph has 13025 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-04 - Reports task asset query cache-busted

- Production root switched to `owner-qa-20260703n`, but the original query
  `?v=reports-today-tasks` returned a Cloudflare cached 404 for direct JS/CSS
  asset checks during rollout.
- Verified the same physical `n` JS and CSS assets with fresh query
  `?v=f161434b`: JS contained `createReportOwnerTodayTasks`,
  `data-create-report-owner-today-tasks`, `owner_today`, and
  `Задачи на сегодня созданы`; CSS contained `owner-action-buttons` plus shell
  markers.
- Updated `index.html` and frontend binding tests to reference the proven
  `?v=f161434b` query.
- Ran `graphify update .` after the query fix; graph JSON/report refreshed at
  2026-07-04 00:07 local time and the known 13025-node HTML visualization
  blocker remains.
- Pushed follow-up Amvera CRM mirror commit `d909837`; production `/api/ready`
  returned ready, live root HTML references the `n` JS/CSS files with
  `?v=f161434b`, live JS contains the Reports task-creation markers, and live
  CSS contains `owner-action-buttons` plus shell markers.
- Authenticated production owner proof was not run because no private owner
  session cookie was provided.

## 2026-07-03 - Graph indexed reports today action with HTML blocker

- Ran official `graphify update .` from `ACTIVE/crm` after adding
  `План на сегодня owner`.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 23:34 local time; the report shows 12447 nodes, 39217 edges, and
  26 communities.
- The refreshed graph contains `app.owner-qa-20260703m.js`, D-132, and the
  `iqb-crm-20260703-141` Reports today action event.
- The official command still exited non-zero on the known oversized HTML
  visualization blocker: `Graph has 12447 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-03 - Reports today action is live on production

- Pushed Amvera CRM mirror commit `e9d2a20` with the `План на сегодня owner`
  frontend bundle, extended copy-button smoke, tests, product-history, and
  graph updates.
- Mirror-side checks passed before push: frontend/product-history unittests,
  JS syntax for canonical and physical app bundles, smoke script syntax,
  current JS/CSS asset equality, and staged diff check.
- Production returned 503 during the Amvera restart window, then `/api/ready`
  returned ready with PostgreSQL production and no issues.
- Live root HTML references `styles.owner-qa-20260703m.css?v=reports-today-action`
  and `app.owner-qa-20260703m.js?v=reports-today-action`.
- Live query JS contains `reportOwnerTodayActionRows`,
  `data-copy-report-owner-today-action`, `План на сегодня owner`, and
  `План на сегодня owner скопирован`.
- Live query CSS contains `app-shell`, `auth-screen`, and `nav-item`.
- Authenticated production owner proof was not run because no private owner
  session cookie was provided.

## 2026-07-03 - Graph indexed reports today production proof

- Ran official `graphify update .` from `ACTIVE/crm` after recording the
  production proof for `План на сегодня owner`.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 23:40 local time; the report shows 12447 nodes, 39217 edges, and
  26 communities.
- Product history contains the production proof event
  `iqb-crm-20260703-143` and Amvera mirror commit `e9d2a20`.
- The official command still hit the known oversized HTML visualization
  blocker: `Graph has 12447 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-03 - Browser click QA covers copy buttons

- Added `scripts/smoke-copy-buttons.js`, a focused Playwright smoke for local
  browser/click proof of owner copy controls.
- The smoke logs into a temporary local CRM using environment-provided
  credentials, navigates to `Маркетинг`, clicks
  `data-copy-marketing-launch-owner`, then navigates to `Команда` and clicks
  `data-copy-team-role-load`.
- The run verified visible `todayFocus` confirmations and the durable
  `Последний marketing launch owner:` / `Последний role load:` status lines.
- Verified result: `Marketing launch owner скопирован: 1 шаг(а) запуска ·
  первый: Запустить / Telegram` and `Role load owner скопирован: 4 ролей в
  фокусе · 0 без активного владельца · 0 overdue · 9 proof gap`.
- The smoke prints only safe status text and pass/fail metadata. It does not
  print cookies, session values, bootstrap credentials, provider payloads,
  contacts, tokens, or passwords.
- This is local browser/click proof only. Authenticated production owner proof
  remains open because no private owner session cookie was used.

## 2026-07-03 - Graph indexed copy-button QA with HTML blocker

- Ran official `graphify update .` from `ACTIVE/crm` after recording the
  browser/click QA smoke.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 23:05 local time; the report shows 11874 nodes, 37394 edges, and
  24 communities.
- The refreshed graph contains `smoke-copy-buttons.js`, D-131, and the
  `iqb-crm-20260703-137` copy-button QA event.
- The official command still exited non-zero on the known oversized HTML
  visualization blocker: `Graph has 11874 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-03 - Team roleLoad API and copy smoke deployed

- Pushed Amvera CRM mirror commit `c9699c2` with the team `roleLoad` API
  extension, repeatable copy-button smoke, product-history, and graph updates.
- Mirror-side checks passed before push: Python syntax, focused
  `AdminTeamAccountabilityUnitTest`, owner auth/RBAC integration scope test,
  frontend/product-history unittests, `node --check` for the new smoke, and
  staged diff check.
- Production briefly returned a 503 during the Amvera restart window, then
  `/api/ready` returned ready with PostgreSQL production and no issues.
- Anonymous `GET /api/admin/team/accountability` returned HTTP 401 with JSON
  `authentication_required` and `cache-control: no-store`, confirming the
  deployed route is live and owner-gated without exposing owner data.
- Live root HTML still references the query-bearing `owner-qa-20260703l`
  JS/CSS bundle; live JS contains `Marketing launch owner`,
  `data-copy-marketing-launch-owner`, `teamRoleLoadRows`,
  `data-copy-team-role-load`, and `Role load owner`; live CSS contains shell
  markers.
- Authenticated production owner response-body proof was not run because no
  private owner session cookie was provided.

## 2026-07-03 - Graph indexed roleLoad deployment proof

- Ran official `graphify update .` from `ACTIVE/crm` after recording the
  `c9699c2` production proof.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 23:12 local time; the report shows 11874 nodes, 37394 edges, and
  24 communities.
- The refreshed graph contains the `iqb-crm-20260703-139` production proof in
  product-history and still contains `smoke-copy-buttons.js`.
- The official command still exited non-zero on the known oversized HTML
  visualization blocker: `Graph has 11874 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-03 - Team accountability API mirrors role load owner

- Extended the existing owner-only `GET /api/admin/team/accountability`
  endpoint with a safe `roleLoad` section aligned with `Role load owner`.
- The API now reports roles in focus, roles without an active owner, route
  coverage, proof-gap pressure, payment/learning risk, open alerts, and
  owner-access minimization signals by role.
- The payload returns only role aggregates, owner action, and proof text; it
  omits contacts, invite/reset links, cookies, access links, provider
  payloads, passwords, tokens, and credential material.
- Local checks passed: `py_compile`, frontend/product-history unittests, the
  new `AdminTeamAccountabilityUnitTest`, and the owner-admin RBAC integration
  test `AuthRBACTest.test_authentication_and_role_scope`.
- Not claimed yet: deploy/live parity for the backend `roleLoad` extension,
  browser/click QA, or authenticated owner proof. This run hit direct DNS
  resolution failure for `crm.iq-barakah.ru` before a safe deploy-verification
  cycle could start.

## 2026-07-03 - Graph indexed team accountability roleLoad with HTML blocker

- Ran official `graphify update .` from `ACTIVE/crm` after recording the new
  `roleLoad` API slice.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 22:40 local time, while `graphify-out/graph.html` stayed on
  2026-07-02.
- The refreshed graph contains `roleLoad`, `team_accountability_summary`, and
  `iqb-crm-20260703-135`.
- The official command still exited non-zero on the known oversized HTML
  visualization blocker: `Graph has 11872 nodes - too large for HTML viz`.

## 2026-07-03 - Team screen has role load owner

- Added `Role load owner` to the existing `Команда` screen after
  `Team review owner`.
- The block connects CRM roles, active users, allowed screens, assigned
  clients, open/overdue tasks, proof gaps, payment risk, learning risk, alerts,
  and `external_or_unmapped` work into a copyable owner handoff.
- The owner can see which role is overloaded, which role has work without an
  active user, where external work needs a CRM role, and where owner access
  should be minimized before expanding permissions.
- Copied text includes only role aggregates, workload, owner action, and proof;
  it omits contacts, access links, invite/reset links, cookies, tokens,
  provider payloads, and credential material.
- Bumped physical frontend assets to `owner-qa-20260703l`; `index.html` now
  references `app.owner-qa-20260703l.js?v=team-role-load` and
  `styles.owner-qa-20260703l.css?v=team-role-load`, both synchronized with
  canonical `app.js` / `styles.css`.
- Local checks passed: `node --check` for canonical and physical JS,
  `py_compile` for product-history/frontend tests, frontend-binding and
  product-history unittests, current JS/CSS asset equality, and scoped diff
  check.
- Not claimed yet: graph update, live production parity for
  `owner-qa-20260703l`, browser/click QA, or authenticated owner proof.

## 2026-07-03 - Graph indexed team role load with HTML blocker

- Ran official `graphify update .` from `ACTIVE/crm` after adding
  `Role load owner`.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 18:37 local time; the report shows 11869 nodes, 37382 edges, and
  23 communities.
- The refreshed graph contains `app.owner-qa-20260703l.js`, D-129, and the
  `iqb-crm-20260703-131` role-load event.
- The official command exited with the known oversized HTML visualization
  blocker: `Graph has 11869 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains older and is not claimed current.

## 2026-07-03 - Team role load is live on production

- Pushed Amvera CRM mirror commit `b371bce` with the `Role load owner`
  frontend bundle and product-history/graph updates.
- Mirror-side checks passed before push: frontend/product-history unittests,
  Python syntax for touched tests, JS syntax for canonical and physical JS,
  current JS/CSS asset equality, and scoped staged diff check.
- Production initially returned 503 during the Amvera restart window, then
  `/api/ready` returned ready with PostgreSQL production and no issues.
- Live root HTML references `styles.owner-qa-20260703l.css?v=team-role-load`
  and `app.owner-qa-20260703l.js?v=team-role-load`.
- Live query JS contains `teamRoleLoadRows`, `data-copy-team-role-load`,
  `Role load owner`, and `external_or_unmapped`.
- Live query CSS contains `app-shell`, `auth-screen`, and `nav-item`.
- Browser/click QA and authenticated owner proof were not run.

## 2026-07-03 - Graph indexed team role load production proof

- Ran official `graphify update .` from `ACTIVE/crm` after recording the
  `Role load owner` production proof.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 22:33 local time; the report shows 11869 nodes, 37382 edges, and
  23 communities.
- The refreshed graph contains `teamRoleLoadRows` and the
  `iqb-crm-20260703-133` production proof.
- The official command exited with the known oversized HTML visualization
  blocker: `Graph has 11869 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains older and is not claimed current.

## 2026-07-03 - Marketing screen has launch plan owner

- Added `Marketing launch owner` to the existing `Маркетинг` screen after
  `Marketing action owner`.
- The block turns the current marketing action queue into a copyable 24-hour
  launch plan with channel, offer, owner, budget gate, proof, UTM, and evidence
  source.
- It reuses CRM marketing events, UTM builder links, channel ranking, and
  Yandex Metrica aggregates instead of adding another wrapper or endpoint.
- Copied text omits tokens, provider payloads, private contacts, cookies,
  keys, access links, and secrets.
- Bumped physical frontend assets to `owner-qa-20260703j`; `index.html` now
  references `app.owner-qa-20260703j.js` and
  `styles.owner-qa-20260703j.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Local checks passed: `node --check` for canonical and physical JS,
  `py_compile` for product-history/frontend tests, frontend-binding
  unittests, and current JS/CSS asset equality.
- Not claimed yet: graph update, live production parity for
  `owner-qa-20260703j`, browser/click QA, or authenticated owner proof.

## 2026-07-03 - Graph indexed marketing launch plan with HTML blocker

- Ran official `graphify update .` from `ACTIVE/crm` after adding
  `Marketing launch owner`.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 18:15 local time; the report shows 10746 nodes, 33827 edges, and
  21 communities.
- The refreshed graph contains `app.owner-qa-20260703j.js` and the
  `marketingLaunchOwnerRows` slice evidence.
- The official command exited with the known oversized HTML visualization
  blocker: `Graph has 10746 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains older and is not claimed current.

## 2026-07-03 - Marketing launch bundle cache-busted after cached 404

- Production `/api/ready` returned ready after mirror commit `e5889b1`, and
  root HTML later switched to `owner-qa-20260703j`.
- Direct `app.owner-qa-20260703j.js` and
  `styles.owner-qa-20260703j.css` requests returned HTTP 404, while cache-bust
  query requests proved the origin file contents contained
  `marketingLaunchOwnerRows`, `data-copy-marketing-launch-owner`, and CSS
  shell markers.
- The 404 response had Cloudflare `cf-cache-status: HIT` and
  `cache-control: max-age=31536000`, so `j` was not treated as safe live asset
  parity.
- Bumped the production target again to `owner-qa-20260703k` with the same
  checked Marketing launch owner code so fresh physical URLs avoid the cached
  404.
- After an early direct `k` asset probe also risked a cached bare-URL 404,
  updated `index.html` to load the `k` assets with `?v=9f86527` and updated
  `static_asset_manifest` to strip optional query strings while checking the
  physical files.

## 2026-07-03 - Marketing launch query bundle is live on production

- Pushed Amvera CRM mirror commit `dc24bef` with query-bearing `k` asset
  references and the static asset manifest query parser.
- Production `/api/ready` returned ready with PostgreSQL production and no
  issues after the restart window.
- Live root HTML references `styles.owner-qa-20260703k.css?v=9f86527` and
  `app.owner-qa-20260703k.js?v=9f86527`.
- Live query JS contains `marketingLaunchOwnerRows`,
  `data-copy-marketing-launch-owner`, and `Marketing launch owner`.
- Live query CSS contains `app-shell`, `auth-screen`, and `nav-item`.
- Anonymous `GET /api/admin/static/assets` returned HTTP 401 with JSON content
  type and `cache-control: no-store`.
- Browser/click QA and authenticated owner proof were not run.

## 2026-07-03 - Graph indexed marketing launch production proof

- Ran official `graphify update .` from `ACTIVE/crm` after recording the
  Marketing launch production proof.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 18:28 local time; the report shows 11300 nodes, 35584 edges, and
  22 communities.
- The refreshed graph contains `app.owner-qa-20260703k.js`,
  `static_asset_manifest`, and the `iqb-crm-20260703-129` production proof.
- The official command exited with the known oversized HTML visualization
  blocker: `Graph has 11300 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains older and is not claimed current.

## 2026-07-03 - Client 360 has owner handoff

- Added `Передача клиента owner` inside the existing Client 360 drawer instead
  of creating another client follow-up wrapper or admin endpoint.
- The handoff condenses the opened client's payment state, tasks, learning
  progress, source, responsible person, owner action, and proof requirement.
- Added a drawer copy action. The copied text includes risk type, metrics,
  responsible person, next owner action, proof, and source while omitting
  contacts, payment URLs, access links, provider payloads, tokens, cookies, and
  private client data.
- Bumped physical frontend assets to `owner-qa-20260703i`; `index.html` now
  references `app.owner-qa-20260703i.js` and
  `styles.owner-qa-20260703i.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Local checks passed: `node --check` for canonical and physical JS,
  `py_compile` for product-history/frontend tests, and frontend-binding
  unittests.
- Not claimed yet: graph update, live production parity for
  `owner-qa-20260703i`, browser/click QA, or authenticated owner proof.

## 2026-07-03 - Graph indexed client handoff with HTML blocker

- Ran official `graphify update .` from `ACTIVE/crm` after adding
  `Передача клиента owner`.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 17:55 local time; the report shows 10185 nodes, 32046 edges, and
  21 communities.
- The refreshed graph contains `app.owner-qa-20260703i.js` and
  `clientHandoffRow`.
- The official command exited with the known oversized HTML visualization
  blocker: `Graph has 10185 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains older and is not claimed current.

## 2026-07-03 - Client handoff is live on production

- Pushed the scoped CRM bundle to the Amvera CRM mirror in commit `764f36c`
  (`Add client 360 owner handoff`).
- Mirror-side checks passed before push: product-history/frontend unittests,
  Python syntax for touched tests, JS syntax for canonical and physical JS,
  current JS/CSS asset equality, and scoped staged diff check.
- Production `/api/ready` returned ready with PostgreSQL production and no
  issues after the push.
- Rollout was delayed: root HTML first still referenced `owner-qa-20260703h`,
  then later referenced `owner-qa-20260703i` while direct `i` JS/CSS fetches
  returned 404.
- A later retry verified live `app.owner-qa-20260703i.js` contains
  `clientHandoffRow`, `data-copy-client-handoff`, and
  `Передача клиента owner`.
- A later retry verified live `styles.owner-qa-20260703i.css` body fetched
  successfully.
- A structured no-secrets `smoke-admin-gates --frontend-assets` run remained
  DNS-blocked for `/api/ready`, root HTML, JS, and CSS through urllib and curl
  fallback, so the structured smoke is not claimed passed.
- Browser/click QA and authenticated owner proof were not run.

## 2026-07-03 - Client handoff parity reconfirmed with client gate

- Retried production proof for the current `owner-qa-20260703i` bundle.
- The structured `smoke-admin-gates --frontend-assets` run still failed DNS
  resolution for `/api/ready`, root HTML, live JS, and live CSS through both
  urllib and curl fallback.
- Direct no-secrets curl checks did pass: production `/api/ready` returned
  ready with PostgreSQL production and no issues; live root HTML references
  `styles.owner-qa-20260703i.css` and `app.owner-qa-20260703i.js`; live JS
  contains `clientHandoffRow`, `data-copy-client-handoff`, and
  `Передача клиента owner`; live CSS body contains `app-shell`,
  `auth-screen`, and `nav-item`.
- Direct anonymous `GET /api/admin/clients/follow-up` returned HTTP 401 with
  JSON `authentication_required` and `cache-control: no-store`, confirming the
  client follow-up owner API gate without credentials.
- Browser/click QA is still not claimed because Playwright is unavailable in
  Node and Python. Authenticated owner proof was not run because no private
  owner session cookie was provided.

## 2026-07-03 - Graph indexed client parity proof with HTML blocker

- Ran official `graphify update .` from `ACTIVE/crm` after recording the
  client handoff production parity proof.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 18:07 local time.
- The official command exited with the known oversized HTML visualization
  blocker: `Graph has 10185 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains older and is not claimed current.

## 2026-07-03 - Finance screen has daily money focus

- Added `Денежный фокус owner` to the existing `Финансы` screen above payment
  control and reconciliation.
- The block prioritizes reserve gap, paid-client/open-payment conflicts, red
  payment queue, missing payment links, reconciliation gaps, YooKassa
  status-sync focus, and budget overspend from existing CRM state.
- Added a copy action for the owner/finance daily agenda. The copied text
  includes area, amount, metric, owner action, source, and proof requirement
  while omitting payment links, provider payloads, keys, tokens, owner cookies,
  credentials, and private client data.
- Bumped physical frontend assets to `owner-qa-20260703h`; `index.html` now
  references `app.owner-qa-20260703h.js` and
  `styles.owner-qa-20260703h.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Local checks passed: `node --check` for canonical and physical JS,
  `py_compile` for product-history/frontend tests, product-history and
  frontend-binding unittests, and current JS/CSS asset equality.
- Not claimed: live production parity for `owner-qa-20260703h`,
  browser/click QA, authenticated owner proof, or graph HTML refresh.

## 2026-07-03 - Graph indexed finance money focus with HTML blocker

- Ran official `graphify update .` from `ACTIVE/crm` after adding
  `Денежный фокус owner`.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 17:26 local time; the report shows 9630 nodes, 30288 edges, and
  20 communities.
- The refreshed graph contains `app.owner-qa-20260703h.js` and the finance
  money-focus bundle evidence.
- The official command exited with the known oversized HTML visualization
  blocker: `Graph has 9630 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains older and is not claimed current.

## 2026-07-03 - Finance money focus is live on production

- Pushed the scoped CRM bundle to the Amvera CRM mirror in commit `c10da74`
  (`Add finance money focus owner queue`).
- Mirror-side checks passed before push: product-history/frontend unittests,
  Python syntax for touched tests, JS syntax for canonical and physical JS,
  current JS/CSS asset equality, duplicate event ids, and scoped staged diff
  check.
- The structured `smoke-admin-gates --frontend-assets` run initially failed
  DNS resolution for `/api/ready`, root HTML, live JS, and live CSS.
- Direct retries verified production `/api/ready` returned ready with
  PostgreSQL production and no issues.
- After rollout delay, live root HTML references
  `styles.owner-qa-20260703h.css` and `app.owner-qa-20260703h.js`.
- Live `app.owner-qa-20260703h.js` contains `financeMoneyFocusRows`,
  `data-copy-finance-money-focus`, and `Денежный фокус owner`.
- Live `styles.owner-qa-20260703h.css` body was fetched successfully.
- Browser/click QA and authenticated owner proof were not run.

## 2026-07-03 - Access handoff ranks stale and session risk

- Retried browser/click path first; Playwright was unavailable in Node and
  Python, so no browser/click QA is claimed.
- Anti-repeat gate: recent work already covered finance payment proof gaps,
  Team review proof gaps, frontend asset parity smoke, and task/team admin
  accountability. Extended the existing `Передача доступов owner` workflow
  instead of adding another report wrapper, screen, or admin endpoint.
- Access handoff now ranks owner-review, onboarding, offboarding, and stale
  access before ordinary active users; shows mini-metrics for each risk class;
  includes last-login proof; and tells the owner to verify blocked-user
  sessions through the existing owner-only revoke API when needed.
- Copied handoff text still omits invitation links, reset links, passwords,
  tokens, cookies, session hashes, and private client data.
- Bumped physical frontend assets to `owner-qa-20260703e`; `index.html` now
  references `app.owner-qa-20260703e.js` and
  `styles.owner-qa-20260703e.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Local checks passed: `node --check` for canonical and physical JS,
  `py_compile` for product-history/frontend tests, product-history and
  frontend-binding unittests, current JS/CSS asset equality, and duplicate
  event-id scan before append.
- Not claimed: live production parity for `owner-qa-20260703e`,
  browser/click QA, authenticated owner proof, or graph HTML refresh.

## 2026-07-03 - Access handoff bundle pushed, live rollout blocked

- Pushed Amvera CRM mirror commit `6b55996` with scoped access handoff
  frontend, tests, README, product-history, and graph JSON/report changes.
- Verified in the mirror before push: py_compile, product-history/frontend
  unittests, JS syntax, current asset equality, duplicate event ids, and
  scoped staged diff check.
- Post-push no-secrets `smoke-admin-gates --frontend-assets` for
  `owner-qa-20260703e` did not prove `/api/ready`, root HTML, JS markers, or
  CSS body because `crm.iq-barakah.ru` failed DNS resolution through both
  urllib and curl fallback for every checked path.
- A direct curl retry then verified production `/api/ready` returned ready with
  PostgreSQL production and no issues.
- Live root HTML still referenced `styles.owner-qa-20260703d.css` and
  `app.owner-qa-20260703d.js`; direct fetch for
  `app.owner-qa-20260703e.js` returned 404.
- A later rollout retry for `/api/ready`, root HTML, JS, and CSS again failed
  DNS resolution.
- Not claimed: production live parity for `owner-qa-20260703e`,
  browser/click QA, or authenticated owner proof.

## 2026-07-03 - Admin gate smoke can target one route

- Extended `scripts/smoke-admin-gates.py` with repeatable `--path` filters so
  future deploy checks can run `/api/ready` plus one or more selected
  owner-only admin endpoints instead of the full batch.
- Added `--list-paths` to print the supported owner-only admin paths without
  making network calls.
- Added unit coverage for full URL normalization, bare path normalization,
  invalid path fail-closed behavior, no-network path listing, and selected
  path execution.
- Local compile and smoke helper unit tests passed.
- A targeted production smoke for `/api/admin/team/accountability` still failed
  DNS resolution inside Python networking and curl fallback, so it is not
  claimed as live proof. Separate direct curl checks did pass:
  `/api/ready` returned ready with PostgreSQL production and anonymous
  `/api/admin/team/accountability` returned HTTP 401 JSON `no-store`.

## 2026-07-03 - Team screen has owner review queue

- Added `Team review owner` to the existing `Команда` screen instead of adding
  another Reports wrapper or owner-only endpoint.
- The block ranks team members by overdue tasks, missing task results,
  payment-risk clients, learning-risk clients, and open alerts from the
  already loaded CRM state.
- Added a copy action for the owner review queue. The copied text includes
  owner actions and proof requirements, but not contacts, payment links, access
  links, provider payloads, credentials, or private client data.
- Updated physical frontend assets to `owner-qa-20260703b`; `index.html` now
  references `app.owner-qa-20260703b.js` and
  `styles.owner-qa-20260703b.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Local syntax, frontend-binding, and asset equality checks passed.
  Browser/click QA and live production marker proof are not claimed in this
  entry.

## 2026-07-03 - Graph indexed team review owner

- Ran official `graphify update .` from `ACTIVE/crm` after adding the Team
  screen owner review queue.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 11:02 local time; the report shows 6404 nodes, 20105 edges, and
  14 communities.
- The refreshed graph contains `teamReviewRows()` and `teamReviewPanel()`
  nodes.
- The official command exited with the known oversized HTML visualization
  blocker: `Graph has 6404 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains older and is not claimed current.

## 2026-07-03 - Team review bundle pushed, live markers blocked

- Pushed the scoped Team review frontend/docs/history/graph bundle to the
  Amvera CRM mirror in commit `0d534e1`.
- Mirror-side checks passed before push: Python compile, product-history and
  frontend-binding tests, JS syntax, current JS/CSS asset equality, duplicate
  event-id scan, and scoped staged `git diff --check`.
- Production `/api/ready` returned ready with PostgreSQL production and no
  issues immediately after the push.
- Live frontend marker proof is not claimed yet: the first root HTML check did
  not show `owner-qa-20260703b`, direct JS fetch returned 404, and six later
  retries for `/api/ready`, root HTML, and the new JS bundle all failed DNS
  resolution from this sandbox.
- Browser/click QA is not claimed because Playwright is unavailable in Node and
  Python.

## 2026-07-03 - Team review HTML and JS markers are live

- Retried production checks after the follow-up history commit `4286e0c`.
- Production `/api/ready` returned ready with PostgreSQL production and no
  issues.
- Live root HTML now references `styles.owner-qa-20260703b.css` and
  `app.owner-qa-20260703b.js`.
- Live `app.owner-qa-20260703b.js` contains `teamReviewPanel`,
  `data-copy-team-review`, and `Team review owner`.
- Direct live CSS body proof is not claimed because the CSS fetch hit DNS
  resolution failure. Browser/click QA is not claimed because Playwright is
  unavailable in Node and Python.

## 2026-07-03 - Finance screen has owner payment reconciliation

- Added `Сверка оплат owner` to the existing `Финансы` screen instead of
  creating another report wrapper or owner-only endpoint.
- The block compares CRM payment rows with `invoice.created` and paid
  marketing events, then flags paid events without payment rows, paid payments
  without paid events, open payments without payment links, and open invoices
  without invoice events.
- Added a copy action for the reconciliation queue. The copied text includes
  owner/finance actions and proof requirements, but not payment links, provider
  payloads, keys, credentials, or private client data.
- Updated physical frontend assets to `owner-qa-20260703a`; `index.html` now
  references `app.owner-qa-20260703a.js` and
  `styles.owner-qa-20260703a.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Local syntax and frontend-binding checks passed. Browser/click QA and live
  production marker proof are not claimed in this entry.

## 2026-07-03 - Finance reconciliation pushed, live asset rollout blocked

- Pushed the scoped finance reconciliation frontend/docs/history/graph bundle
  to the Amvera CRM mirror in commit `7029666`.
- Mirror-side checks passed before push: Python compile, product-history and
  frontend-binding tests, JS syntax, current JS/CSS asset equality, duplicate
  event-id scan, and scoped staged `git diff --check`.
- Production `/api/ready` returned ready with PostgreSQL production and no
  issues immediately after the push.
- Live frontend marker proof is not claimed yet: the first root HTML check did
  not show `owner-qa-20260703a`, direct JS fetch returned 404, and later
  retries for `/api/ready`, root HTML, and the new JS bundle all failed DNS
  resolution from this sandbox.
- Browser/click QA is not claimed because Playwright is unavailable in Node and
  Python.

## 2026-07-03 - Finance reconciliation HTML and JS markers are live

- Retried production checks after DNS recovered.
- Production `/api/ready` returned ready with PostgreSQL production and no
  issues.
- Live root HTML now references `styles.owner-qa-20260703a.css` and
  `app.owner-qa-20260703a.js`.
- Live `app.owner-qa-20260703a.js` contains `financeReconciliationPanel`,
  `data-copy-finance-reconciliation`, and `Сверка оплат owner`.
- The parallel CSS fetch still hit DNS resolution failure, so direct live CSS
  body proof is not claimed in this entry.

## 2026-07-03 - Graph indexed targeted admin smoke

- Ran official `graphify update .` from `ACTIVE/crm` after adding targeted
  admin-smoke route selection.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 08:03 local time; the report shows 5330 nodes, 16710 edges, and
  12 communities.
- The refreshed graph contains `AdminGateSmokePathSelectionTest`,
  `normalize_smoke_path()`, and `selected_admin_endpoints()` nodes.
- The official command exited with the known oversized HTML visualization
  blocker: `Graph has 5330 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains older and is not claimed current.

## 2026-07-03 - Admin gate smoke supports redacted owner proof

- Extended `scripts/smoke-admin-gates.py` with an explicit
  `--authenticated-owner` mode for private owner-session response checks.
- The mode reads the owner session cookie from `CRM_OWNER_SESSION_COOKIE` or
  `--cookie-file`, sends it only to owner-only admin endpoints, and never
  prints the cookie value or raw response bodies.
- Authenticated JSON output reports status, content type, transport metadata,
  safe top-level JSON keys, selected aggregate key names, and list counts.
- Added sensitive-marker validation so a response containing markers such as
  `token_hash`, `password_hash`, `database_url`, or provider payload/link
  markers fails the smoke instead of being accepted.
- Local compile and unit tests for the smoke helper passed. A no-credentials
  production batch was attempted, but both Python networking and curl fallback
  failed DNS resolution for `crm.iq-barakah.ru` on every checked endpoint.
  Live authenticated owner proof was not run because no owner session cookie
  was provided.

## 2026-07-03 - Graph indexed redacted owner smoke

- Ran official `graphify update .` from `ACTIVE/crm` after adding the redacted
  authenticated owner smoke path.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 07:24 local time; the report shows 5319 nodes, 16676 edges, and
  12 communities.
- The refreshed graph contains `AdminGateSmokeAuthenticatedModeTest` and
  `cookie_header_from_value()` nodes.
- The official command exited with the known oversized HTML visualization
  blocker: `Graph has 5319 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains older and is not claimed current.

## 2026-07-03 - Redacted owner smoke pushed to Amvera

- Pushed the redacted owner admin-smoke tooling and history updates to the
  Amvera CRM mirror in commit `532c358`.
- Mirror-side checks passed before push: Python compile, smoke/product-history/
  frontend unit tests, JS syntax, current JS/CSS asset equality, and scoped
  `git diff --check`.
- Production `/api/ready` returned ready with PostgreSQL production and no
  issues after the push.
- Production root HTML still references `styles.owner-qa-20260702a.css` and
  `app.owner-qa-20260702a.js`; no frontend asset bundle was changed in this
  slice.
- A post-push no-credentials admin-gate batch still failed DNS resolution from
  inside `scripts/smoke-admin-gates.py` for both Python networking and curl
  fallback, so full live batch proof is not claimed.
- Live authenticated owner proof remains open because no owner session cookie
  was provided.

## 2026-07-03 - Graph indexed redacted owner smoke deploy proof

- Ran official `graphify update .` from `ACTIVE/crm` after recording the
  Amvera deployment proof for the redacted owner smoke tooling.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 07:28 local time; the report still shows 5319 nodes, 16676
  edges, and 12 communities.
- The official command exited with the known oversized HTML visualization
  blocker: `Graph has 5319 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains older and is not claimed current.

## 2026-07-03 - Owner can revoke access sessions

- Added owner-only `POST /api/admin/access/sessions/revoke` so the access
  workflow can close stale blocked-user sessions instead of only reporting
  them.
- The endpoint supports revoking sessions for blocked users or one selected
  user, records an audit fact, and refuses accidental current-owner revocation.
- The response returns safe user metadata and revocation counts only; session
  hashes, cookie values, and credential values are omitted.
- Local helper and HTTP RBAC tests passed. Production route proof and
  browser/click QA are not claimed because this run did not deploy and the
  sandbox cannot resolve `crm.iq-barakah.ru`.

## 2026-07-03 - Graph indexed access session revoke

- Ran official `graphify update .` from `ACTIVE/crm` after adding access
  session revocation.
- The command refreshed `graphify-out/graph.json` and
  `graphify-out/GRAPH_REPORT.md`, which report 5302 nodes, 16632 edges, and 12
  communities.
- `graphify-out/graph.json` contains `revoke_access_sessions()` and
  `AdminAccessSessionRevokeUnitTest` nodes.
- The official command still exited with the oversized HTML visualization
  blocker: `Graph has 5302 nodes - too large for HTML viz`.
- `graphify-out/graph.html` was not regenerated and is not claimed current.

## 2026-07-03 - Access session revoke pushed, live route proof blocked

- Pushed the owner-only access session revoke API to the Amvera CRM mirror in
  commit `be125d8`.
- Mirror-side checks passed before push: Python compile, targeted access
  revoke/RBAC/product-history/frontend tests, JS syntax, asset equality, and
  scoped `git diff --check`.
- Production `/api/ready` returned ready with PostgreSQL and no issues after
  the push.
- Anonymous `POST /api/admin/access/sessions/revoke` did not pass live route
  proof: the first direct curl returned 404 immediately after the push, and
  later retries failed DNS resolution for `crm.iq-barakah.ru`.
- Authenticated owner response-body proof and browser/click QA remain
  unclaimed because no owner session, credentials, or browser runner were used.
- Local follow-up history/graph commit `ee6540b` records this live route
  blocker in the Amvera mirror checkout, but pushing it is currently blocked
  because `git.msk0.amvera.ru` does not resolve from this sandbox.

## 2026-07-03 - Access revoke route is live and auth-gated

- Retried the previous Amvera push blocker: follow-up history/graph commit
  `ee6540b` was pushed successfully to `origin/master`.
- Verified production `/api/ready` returned ready with PostgreSQL production
  and no issues.
- Verified anonymous `POST /api/admin/access/sessions/revoke` now returns
  HTTP 401 with JSON `authentication_required` and `cache-control: no-store`,
  so the route is live and protected instead of returning the previous 404.
- Full anonymous admin-gate smoke is still not claimed: immediately after the
  successful direct checks, the batch failed every endpoint because both
  Python networking and curl fallback could not resolve `crm.iq-barakah.ru`.
- Authenticated owner response-body proof and browser/click QA remain
  unclaimed because no owner session, credentials, or browser runner were used.

## 2026-07-03 - Graph indexed access revoke live gate

- Ran official `graphify update .` from `ACTIVE/crm` after recording the live
  access revoke gate.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 01:52 local time; the report still shows 5302 nodes, 16632 edges,
  and 12 communities.
- The official command exited with the known oversized HTML visualization
  blocker: `Graph has 5302 nodes - too large for HTML viz`.
- `graphify-out/graph.html` was not regenerated and is not claimed current.

## 2026-07-03 - Admin gate smoke reports failed fallback attempts

- Improved `scripts/smoke-admin-gates.py` so JSON output includes
  `attemptedTransports` and `fallback_error` when Python networking fails and
  curl fallback is attempted but also fails.
- Added unit coverage for failed curl fallback reporting and successful curl
  fallback reporting with the original Python error in `fallback_from`.
- A no-secrets production smoke retry still did not pass: every checked
  endpoint failed DNS resolution for `crm.iq-barakah.ru`, but the JSON now
  explicitly shows both `urllib` and `curl` were attempted.
- No frontend files changed, so the current `owner-qa-20260702a` physical JS/CSS
  filenames were not bumped.

## 2026-07-03 - Graph indexed smoke fallback reporting

- Ran official `graphify update .` from `ACTIVE/crm` after improving admin-gate
  smoke transport evidence.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  2026-07-03 07:09 local time; the report shows 5308 nodes, 16649 edges, and
  12 communities.
- The refreshed graph includes `tests/test_smoke_admin_gates.py` and the new
  fallback transport unit-test nodes.
- `graphify-out/graph.html` was not regenerated because the installed graphify
  CLI still stops on the oversized HTML visualization blocker.

## 2026-07-02 - Admin gate smoke has curl fallback

- Improved `scripts/smoke-admin-gates.py` so the no-secrets production smoke
  keeps Python `urllib` as the primary transport and falls back to system
  `curl` when Python networking returns a resolver/network error.
- The JSON output now records `transport` and `fallback_from` per endpoint, so
  future runs can distinguish direct Python proof from curl fallback proof.
- Verified direct production `GET /api/admin/learning/progress` now returns
  HTTP 401 with JSON `authentication_required` and `cache-control: no-store`.
- Full anonymous admin-gate smoke is still not claimed from this sandbox:
  during the batch, both Python and curl failed DNS resolution for
  `crm.iq-barakah.ru` on every checked endpoint.
- Browser/click QA remains unavailable because Playwright is missing in both
  Node and Python.

## 2026-07-02 - Owner API exposes sales pipeline accountability

- Added `GET /api/admin/sales/pipeline` as an owner-only no-secrets diagnostic
  for non-paid leads and pipeline clients.
- The endpoint reports stage pressure, overdue/missing next-step tasks,
  overdue payment pressure, open payment amount, missing attribution, proof
  requirements, and next owner checks.
- Contacts, payment links, provider payloads, access links, credentials, and
  raw provider responses are omitted.
- `scripts/smoke-admin-gates.py` now includes the sales pipeline endpoint in
  the anonymous owner-only admin-gate checklist.
- Local static/unit checks passed; production `/api/ready`, anonymous
  admin-gate proof, and authenticated owner response-body proof remain
  unclaimed until the deploy/network/browser path is available.

## 2026-07-02 - Learning progress live-gate follow-up pushed

- Pushed Amvera CRM mirror commit `b30e4fb`, the follow-up product-history
  record for the learning progress live-route blocker, to `origin/master`.
- This closes the previous mirror push blocker from the last hourly run.
- A fresh no-secrets production retry did not pass from this sandbox:
  `/api/ready`, `/api/admin/learning/progress`, and the broader anonymous
  admin-gate smoke all failed DNS resolution for `crm.iq-barakah.ru`.
- Anonymous HTTP 401 proof for `/api/admin/learning/progress`, authenticated
  owner response-body proof, and browser/click QA remain unclaimed.

## 2026-07-02 - Owner API exposes learning progress accountability

- Added `GET /api/admin/learning/progress` as an owner-only no-secrets
  diagnostic for active student learning control.
- The endpoint reports missing progress records, high retention risk, low
  progress, stale activity, overdue learning tasks, missing next learning
  tasks, proof requirements, and next owner checks.
- Contacts, access links, payment links, provider payloads, prompts, tokens,
  passwords, and credential material are omitted.
- `scripts/smoke-admin-gates.py` now includes the learning progress endpoint
  in the anonymous owner-only admin-gate checklist.
- Local static/unit/RBAC checks passed; production deploy, anonymous live
  auth-gate proof, authenticated owner response-body proof, and browser/click
  QA remain unclaimed for this backend/API-only slice.

## 2026-07-02 - Graph indexed learning progress with HTML viz blocker

- Ran official `graphify update .` from `ACTIVE/crm` after adding learning
  progress accountability.
- The command refreshed `graphify-out/graph.json` and
  `graphify-out/GRAPH_REPORT.md`, which report 5297 nodes, 16615 edges, and 11
  communities.
- The refreshed graph JSON contains `learning_progress_accountability_summary`
  and `AdminLearningProgressUnitTest` nodes.
- The official command still exited with the oversized HTML visualization
  blocker: `Graph has 5297 nodes - too large for HTML viz`.
- `graphify-out/graph.html` was not regenerated and is not claimed current.

## 2026-07-02 - Learning progress API pushed, live route proof blocked

- Pushed the owner-only learning progress API to the Amvera CRM mirror in
  commit `79d9939`.
- Mirror-side checks passed before push: Python compile, targeted learning
  progress/RBAC/product-history/frontend tests, JS syntax, asset equality, and
  scoped `git diff --cached --check`.
- Production `/api/ready` returned ready with PostgreSQL and no issues after
  the push.
- Anonymous `GET /api/admin/learning/progress` did not pass live route proof:
  the first direct curl returned 404 immediately after the push, and later
  retries failed DNS resolution for `crm.iq-barakah.ru`.
- Authenticated owner response-body proof and browser/click QA remain
  unclaimed because no owner session, credentials, or browser runner were used.

## 2026-07-02 - Sales pipeline API pushed, live gate DNS blocked

- Pushed the owner-only sales pipeline API to the Amvera CRM mirror in commit
  `7facce1`.
- Mirror-side checks passed before push: Python compile, targeted sales
  pipeline/RBAC/product-history/frontend tests, JS syntax, asset equality, and
  scoped `git diff --check`.
- Production `/api/ready` returned ready with PostgreSQL and no issues after
  the push.
- Anonymous `GET /api/admin/sales/pipeline` and the broader admin-gate smoke
  did not pass from this sandbox because `crm.iq-barakah.ru` stopped resolving
  immediately after the readiness check.
- Authenticated owner response-body proof and browser/click QA remain
  unclaimed because no owner session, credentials, or browser runner were used.

## 2026-07-02 - Sales pipeline route is live and auth-gated

- Retried direct production checks after the mirror push.
- Production `/api/ready` returned ready with PostgreSQL and no issues.
- Anonymous `GET /api/admin/sales/pipeline` returned HTTP 401 with JSON
  `authentication_required` and `cache-control: no-store`, proving the new
  route is live and auth-gated.
- The broader anonymous admin-gate smoke still did not pass because
  `crm.iq-barakah.ru` DNS resolution failed for every path in the batch.
- Authenticated owner response-body proof remains open because no owner
  session or credentials were used.

## 2026-07-02 - Graph indexed sales pipeline with HTML viz blocker

- Ran official `graphify update .` from `ACTIVE/crm` after adding sales
  pipeline accountability.
- The command refreshed `graphify-out/graph.json` and
  `graphify-out/GRAPH_REPORT.md`, which report 5294 nodes, 16600 edges, and 11
  communities.
- `graphify-out/graph.json` contains `sales_pipeline_summary()` and
  `AdminSalesPipelineUnitTest` nodes.
- The official command still exited with the oversized HTML visualization
  blocker: `Graph has 5294 nodes - too large for HTML viz`.
- `graphify-out/graph.html` was not regenerated and is not claimed current.

## 2026-07-02 - Owner API exposes referral accountability

- Added `GET /api/admin/referrals/accountability` as an owner-only no-secrets
  diagnostic for referrer conversion, paid/unpaid invited clients, payout,
  charity, Barakah contribution, and next owner checks.
- The endpoint returns aggregate referral accountability metadata, safe internal
  ids, referral codes, risk labels, owner actions, and proof requirements.
- Share URLs, contacts, provider payloads, access links, raw provider responses,
  credentials, and tokens are omitted.
- `scripts/smoke-admin-gates.py` now includes the referrals accountability
  endpoint in the anonymous owner-only admin-gate checklist.
- Local static/unit checks passed; production `/api/ready` and anonymous
  admin-gate smoke remain unclaimed because `crm.iq-barakah.ru` did not resolve
  from this sandbox during the run.

## 2026-07-02 - Graph indexed referral accountability with HTML viz blocker

- Ran official `graphify update .` from `ACTIVE/crm` after adding referral
  accountability.
- The command refreshed `graphify-out/graph.json` and
  `graphify-out/GRAPH_REPORT.md`, which report 5291 nodes, 16583 edges, and 13
  communities.
- `graphify-out/graph.json` contains `referral_accountability_summary()` and
  `AdminReferralAccountabilityUnitTest` nodes.
- The official command still exited with the oversized HTML visualization
  blocker: `Graph has 5291 nodes - too large for HTML viz`.
- `graphify-out/graph.html` was not regenerated and is not claimed current.

## 2026-07-02 - Owner API exposes data quality checks

- Added `GET /api/admin/data/quality` as an owner-only no-secrets diagnostic
  for CRM data quality before imports, syncs, deploy verification, and weekly
  review.
- The endpoint reports duplicate client-name risk, clients without owners,
  orphan payments/tasks/progress/leads/notifications, and open payments without
  amount.
- The payload returns aggregate counts, safe internal ids, issue severity,
  owner actions, and proof requirements.
- Contacts, payment links, provider payloads, credential material, and raw
  client records are omitted.
- `scripts/smoke-admin-gates.py` now includes the data quality endpoint in the
  anonymous owner-only admin-gate checklist.
- Static unit checks passed locally; production and authenticated owner proof
  remain open because this run did not use credentials and live DNS was blocked
  from the sandbox.

## 2026-07-02 - Graph indexed data quality with HTML viz blocker

- Ran official `graphify update .` from `ACTIVE/crm` after adding data quality.
- The command refreshed `graphify-out/graph.json` and
  `graphify-out/GRAPH_REPORT.md`, which report 5291 nodes, 16583 edges, and 13
  communities.
- The official command still exited with the oversized HTML visualization
  blocker: `Graph has 5291 nodes - too large for HTML viz`.
- `graphify-out/graph.html` was not regenerated and is not claimed current.

## 2026-07-02 - Data quality API pushed, live DNS blocked

- Pushed Amvera CRM mirror commit `9ee5289` with
  `GET /api/admin/data/quality`, unit coverage, smoke coverage, README,
  product-history, and refreshed graph JSON/report.
- Mirror-side checks passed before push: Python compile, targeted owner API
  tests, product-history tests, frontend binding tests, JS syntax, asset
  equality, and `git diff --check`.
- Production no-secrets verification did not pass from this sandbox: direct
  `/api/ready`, direct anonymous `/api/admin/data/quality`, and the broader
  admin-gate smoke all failed DNS resolution for `crm.iq-barakah.ru`.
- Live readiness, anonymous HTTP 401 gate proof, authenticated owner response
  bodies, and browser/click QA are not claimed.

## 2026-07-02 - Notification accountability pushed to Amvera mirror

- Pushed Amvera CRM mirror commit `79e7cb8` with
  `GET /api/admin/notifications/accountability`, its unit coverage, updated
  admin-gate smoke, README, product-history, and graph JSON/report.
- Mirror-side checks passed before push: Python compile, targeted owner API
  tests, product-history tests, frontend binding tests, JS syntax, asset
  equality, and `git diff --check`.
- Production no-secrets smoke did not pass from this sandbox: `/api/ready` and
  all anonymous admin-gate endpoints failed DNS resolution for
  `crm.iq-barakah.ru` after three attempts.
- Live readiness, anonymous HTTP 401 gate proof, authenticated owner response
  proof, and browser/click QA are therefore not claimed for this deploy.

## 2026-07-02 - Notification accountability route is live and auth-gated

- A later direct curl verified production `/api/ready` returned ready with
  PostgreSQL production and no issues.
- Anonymous `GET /api/admin/notifications/accountability` returned HTTP 401
  with JSON `authentication_required` and `cache-control: no-store`, proving
  the new route is live and auth-gated.
- Full anonymous admin-gate smoke is still not claimed: immediate Python smoke
  and a curl batch both hit DNS resolution failures for `crm.iq-barakah.ru`
  across the broader endpoint list.
- Authenticated owner response-body proof remains open because no owner
  session or credentials were used.

## 2026-07-02 - Graph indexed notification deploy record with HTML viz blocker

- Ran official `graphify update .` from `ACTIVE/crm` after recording the
  notification accountability deploy status.
- The command refreshed `graphify-out/graph.json` and
  `graphify-out/GRAPH_REPORT.md` at 20:16:29 local time; the report still shows
  5285 nodes, 16554 edges, and 13 communities.
- The command exited with the same oversized HTML visualization blocker, so
  `graphify-out/graph.html` remains older and is not claimed current.

## 2026-07-02 - Owner API exposes notification accountability

- Added `GET /api/admin/notifications/accountability` as an owner-only
  no-secrets diagnostic for Telegram notification outbox operations.
- The endpoint reports status counts, failed rows, stale pending rows,
  attempts, age, safe alert ids, and next owner checks.
- The payload omits notification body text, provider payloads, bot credentials,
  contacts, access links, and credential material.
- `scripts/smoke-admin-gates.py` now includes this endpoint and the already
  existing access sessions endpoint in the anonymous admin-gate checklist.
- Static unit checks passed locally; authenticated production owner proof
  remains open because no owner session or credentials were used.
- Browser/click QA was not claimed because Playwright is unavailable in the
  current Node/Python environment.

## 2026-07-02 - Graph indexed notification accountability with HTML viz blocker

- Ran official `graphify update .` from `ACTIVE/crm` after adding notification
  accountability.
- The command refreshed `graphify-out/graph.json` and
  `graphify-out/GRAPH_REPORT.md`, which report 5285 nodes, 16554 edges, and 13
  communities.
- The official command still exited with the oversized HTML visualization
  blocker: `Graph has 5285 nodes - too large for HTML viz`.
- `graphify-out/graph.html` was not regenerated and is not claimed current.

## 2026-07-02 - Admin gates smoke is repeatable

- Added `scripts/smoke-admin-gates.py` as a no-secrets production smoke for
  `/api/ready` and all owner-only admin diagnostics.
- The smoke expects `/api/ready` to return ready and each anonymous admin
  endpoint to return HTTP 401 with JSON `authentication_required` plus
  `cache-control: no-store`.
- Covered endpoints: static assets, access summary, access sessions,
  integrations diagnostics, notification accountability, finance collections,
  task accountability, client follow-up, and AI accountability.
- A run against `https://crm.iq-barakah.ru` from this sandbox still could not
  resolve the host, so no new live admin-gate proof is claimed.
- Authenticated owner response-body proof remains open because the smoke
  intentionally does not use owner credentials or browser sessions.

## 2026-07-02 - Access summary shows owner risk rows

- Extended existing owner-only `GET /api/admin/access/summary` instead of
  adding another frontend wrapper or new report block.
- The endpoint now returns safe `riskRows` for pending invite/reset handoffs,
  extra active owner roles, blocked users, and stale access-audit gaps.
- Each row includes severity, role, active status, owner action, and proof
  requirement, while omitting invitation/reset URLs, token values, passwords,
  secrets, and private credential material.
- Local unit coverage verifies risk priority and no-secrets payload behavior.
- Production authenticated owner response proof remains open because no owner
  session or credentials were used.

## 2026-07-02 - Graph indexed access risk rows with HTML viz blocker

- Ran official `graphify update .` from `ACTIVE/crm` after the access risk-row
  update.
- The official command still failed on the oversized HTML visualization path:
  `Graph has 5285 nodes - too large for HTML viz`.
- Rebuilt `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` through
  the same graphify extract/build/cluster/report/export modules without
  calling the HTML exporter.
- The refreshed graph report contains 5285 nodes, 16554 edges, and 13
  communities.
- `graphify-out/graph.html` was not regenerated and is not claimed current.

## 2026-07-02 - Access risk rows are live behind auth gate

- Confirmed Amvera mirror `origin/master` is at commit `79e7cb8`, which
  contains the access-risk row code together with notification accountability
  and product-history updates.
- Verified production `https://crm.iq-barakah.ru/api/ready` returned ready with
  PostgreSQL and no issues.
- Verified anonymous `GET /api/admin/access/summary` returned HTTP 401 with
  JSON `authentication_required` and `cache-control: no-store`.
- Also verified anonymous `GET /api/admin/access/sessions` and
  `GET /api/admin/notifications/accountability` return the same HTTP 401 gate.
- Authenticated owner response-body proof for `riskRows` remains open because
  no owner session or credentials were used.

## 2026-07-02 - Graph indexed live access proof with HTML viz blocker

- Ran official `graphify update .` from `ACTIVE/crm` after recording the live
  access-gate proof.
- The official command still failed on the oversized HTML visualization path:
  `Graph has 5285 nodes - too large for HTML viz`.
- Rebuilt `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` through
  the no-viz graphify module path.
- The refreshed graph report contains 5285 nodes, 16554 edges, and 13
  communities.
- `graphify-out/graph.html` was not regenerated and is not claimed current.

## 2026-07-02 - Owner CRM a bundle live parity partially verified

- Retried production checks for the current `owner-qa-20260702a` bundle after
  the earlier DNS-blocked runs.
- Verified production `/api/ready` returned ready with PostgreSQL and no
  issues.
- Verified live HTML references to `app.owner-qa-20260702a.js` and
  `styles.owner-qa-20260702a.css`.
- Verified direct live JS markers for `Marketing action owner` and
  `data-copy-marketing-action-owner`.
- Verified direct live CSS content for `styles.owner-qa-20260702a.css`.
- Verified unauthenticated `GET /api/admin/clients/follow-up` returned HTTP
  401 once, proving the client follow-up route is deployed and auth-gated.
- Broader anonymous admin-gate checks for static assets, access summary,
  integrations diagnostics, finance collections, task accountability, and
  client follow-up did not complete in the retry batch because
  `crm.iq-barakah.ru` DNS resolution failed intermittently again.
- Authenticated owner response-body proof and browser/click QA remain open
  because no owner session, credentials, or available browser runner were used.

## 2026-07-02 - Access sessions endpoint verified locally

- Added owner-only `GET /api/admin/access/sessions` for active CRM session
  control by role/user, expiring sessions, duplicate active sessions, and
  blocked-user session risk.
- The endpoint returns safe user/session timing metadata and next owner checks;
  it does not return session token hashes, cookie values, invitation/reset
  links, passwords, tokens, or credential material.
- Hardened `parse_datetime` so SQLite timestamps without timezone are treated
  as UTC before comparing them with aware production cutoffs.
- Targeted authenticated HTTP/RBAC test passed once and verified owner access
  plus curator HTTP 403 for `/api/admin/access/sessions`.
- A later full sequential HTTP/RBAC run hit the sandbox localhost-bind
  `PermissionError`, so full server-suite proof is not claimed from that run.

## 2026-07-02 - Owner API exposes AI accountability

- Added `GET /api/admin/ai/accountability` as an owner-only no-secrets
  diagnostic for the `Джарвас` / AI contour.
- The endpoint reports AI-created tasks by source screen, action type,
  follow-up state, overdue/no-result risk, recent AI audit facts, and next
  owner checks.
- The payload omits prompts, contacts, payment links, provider payloads, access
  links, and credential material.
- Static unit checks passed locally; authenticated production owner proof
  remains open because no owner session or credentials were used.

## 2026-07-02 - AI accountability route is live and auth-gated

- Pushed the owner-only AI accountability API to the Amvera CRM mirror in
  commit `9b9deb3`.
- Production returned 503 during the normal restart window, then
  `/api/ready` recovered with PostgreSQL and no issues.
- Anonymous `GET /api/admin/ai/accountability` returned HTTP 401 with
  `authentication_required`, proving the route is deployed and protected.
- Authenticated owner response-body proof remains open because no owner
  browser session or credentials were used.

## 2026-07-02 - Graph indexed live parity record with HTML viz blocker

- Ran official `graphify update .` from `ACTIVE/crm` after recording the live
  parity verification.
- The official command still failed at the oversized HTML visualization step:
  `Graph has 5269 nodes - too large for HTML viz`.
- Rebuilt `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` through
  the same graphify AST/cluster/report modules without calling the HTML
  exporter.
- The refreshed graph report contains 5269 nodes, 16487 edges, and 12
  communities.
- `graphify-out/graph.html` was not regenerated and is not claimed current.

## 2026-07-02 - Owner CRM a bundle pushed to Amvera mirror

- Synced the current CRM code/docs/product-history/graph package into the clean
  Amvera CRM mirror without copying runtime SQLite/bootstrap data.
- Preserved old physical frontend asset files and added the fresh cache-proof
  `app.owner-qa-20260702a.js` / `styles.owner-qa-20260702a.css` pair.
- Pushed mirror commit `51b86c9` with the `Marketing action owner` frontend
  bundle plus owner-only access, integration diagnostics, and finance
  collections API endpoints.
- Mirror checks passed before push: JS syntax, asset equality, product-history
  tests, frontend binding tests, and the finance collections unit test.
- One post-push retry verified production `/api/ready` returned ready with
  PostgreSQL and no issues.
- Full live parity is still not claimed because the next retry could not
  resolve `crm.iq-barakah.ru` for live HTML, direct JS/CSS markers, or
  anonymous admin auth-gate checks.

## 2026-07-02 - Owner API exposes task accountability

- Added `GET /api/admin/tasks/accountability` as an owner-only no-secrets task
  diagnostic instead of another Reports or frontend wrapper.
- The endpoint prioritizes overdue tasks, unassigned work, AI follow-up without
  result, active tasks missing result, and done tasks that still need a result
  fact.
- The payload returns safe task accountability metadata, next owner checks, and
  proof requirements without returning secrets, access links, tokens,
  credential material, or private provider payloads.
- Static unit checks passed locally; full HTTP/RBAC and authenticated
  production owner proof remain open because this sandbox blocks localhost bind
  for the full HTTP test and no owner session or credentials were used.

## 2026-07-02 - Task accountability API pushed to Amvera mirror

- Pushed Amvera CRM mirror commit `d19a690` with the owner-only task
  accountability API, tests, README, product-history, and refreshed graph
  JSON/report.
- Mirror checks passed before push: Python compile, targeted
  `AdminTaskAccountabilityUnitTest`, product-history tests, frontend binding
  tests, JS syntax, current asset equality, and `git diff --check`.
- Production `/api/ready` returned ready with PostgreSQL and no issues after
  the push.
- Anonymous route/auth-gate verification for `/api/admin/tasks/accountability`
  is still not claimed because follow-up `curl` attempts could not resolve
  `crm.iq-barakah.ru`; authenticated owner response proof was not attempted
  because no owner session or credentials were used.

## 2026-07-02 - Task accountability route is live and auth-gated

- After follow-up commit `323a3e2`, production `/api/ready` returned ready with
  PostgreSQL and no issues.
- Anonymous `GET /api/admin/tasks/accountability` returned HTTP 401 with
  `authentication_required`, proving the route is deployed and protected.
- Authenticated owner response proof remains open because this automation did
  not use an owner browser session or credentials.

## 2026-07-02 - Graph indexed task accountability via no-viz path

- Official `graphify update .` still failed on the oversized HTML visualization
  path at 5266 nodes.
- As a local workaround, `graph.json` and `GRAPH_REPORT.md` were rebuilt through
  the same graphify extract/build/cluster/report/export modules after the task
  accountability API slice.
- The rebuilt graph contains 5266 nodes, 16470 edges, and 13 communities;
  `graph.html` was not regenerated.

## 2026-07-02 - Owner API exposes access summary

- Added `GET /api/admin/access/summary` as an owner-only no-secrets access
  diagnostic instead of another frontend wrapper.
- The endpoint returns the safe CRM user directory, pending invites, pending
  password resets, recent access-audit facts, and next owner checks.
- Invitation URLs, reset URLs, passwords, tokens, and private credential
  details are intentionally excluded from the payload.
- Static backend/RBAC checks passed locally; browser/click QA is not relevant
  for this API-only slice.
- Repaired an existing duplicate `events.jsonl` id so product-history tests are
  unique and append-auditable again.

## 2026-07-02 - Owner API exposes finance collections

- Added `GET /api/admin/finance/collections` as an owner-only no-secrets
  collections diagnostic instead of another Reports wrapper.
- The endpoint prioritizes open receivables by overdue, YooKassa checkout
  status-sync, missing payment-link, and normal follow-up risk.
- The payload returns aggregate amounts, safe internal ids, risk labels, proof
  status, and next owner checks without returning payment links, provider
  payloads, credential material, or raw payment-provider responses.
- Static unit checks passed locally; full authenticated HTTP/RBAC and
  production owner proof remain open because this run did not use a live owner
  session or credentials.

## 2026-07-02 - Graph indexed finance collections via no-viz path

- Official `graphify update .` still failed on the oversized HTML visualization
  path at 5263 nodes.
- `graphify update --no-viz .` and `graphify --no-viz update .` also failed
  because this installed CLI does not expose a working no-viz update command.
- As a local workaround, `graph.json` and `GRAPH_REPORT.md` were rebuilt through
  the same graphify extract/build/cluster/report/export modules; `graph.html`
  was not regenerated.

## 2026-07-02 - Graph indexed access summary diagnostic

- Rebuilt the CRM knowledge graph after adding the owner-only access summary
  API and documenting the access-management diagnostic.
- The graph refresh keeps the new access-management capability searchable for
  future CRM owner workflows and hourly continuation.
- The official `graphify update .` command still failed on the oversized HTML
  visualization path, so the graph JSON/report were rebuilt through the same
  `graphify` modules without regenerating `graph.html`.

## 2026-07-01 - Access handoff t bundle pushed to Amvera

- Pushed the `owner-qa-20260701t` CRM bundle with `Передача доступов owner` to
  the Amvera CRM mirror with deploy commit `81b91b6`.
- Mirror checks passed before push: `node --check` on canonical and t app
  assets, frontend/product-history unit tests, asset equality, and
  `git diff --check`.
- Production `/api/ready` returned ready with PostgreSQL and no issues on the
  first retry after push.
- A final production retry verified `/api/ready`, live HTML references to
  `app.owner-qa-20260701t.js` and `styles.owner-qa-20260701t.css`, and direct
  live JS markers for `Передача доступов owner`,
  `data-copy-access-handoff`, `accessHandoffRows`, and `accessHandoffText`.
- Direct live CSS content verification is still not claimed because the CSS
  fetch hit DNS resolution failure after the HTML/JS checks.
- Authenticated browser/click QA for `data-copy-access-handoff` is still open
  because Playwright is unavailable in Node, Python, and CLI.

## 2026-07-01 - Access screen has owner handoff control

- Production/live retry for the previous `owner-qa-20260701s` bundle was
  blocked because `crm.iq-barakah.ru` did not resolve in this sandbox.
- Browser/click QA was not claimed because Playwright is unavailable in Node,
  Python, and CLI.
- Added `Передача доступов owner` directly to `Доступы`, separate from the
  existing access review block.
- The block lists every employee with role, active/blocked status, onboarding
  or offboarding stage, next owner action, and proof required for the next
  review.
- Rows reuse the existing employee setup action via `data-edit-user`; copied
  text excludes invitation links, reset links, passwords, tokens, secrets, and
  private credential details.
- Moved the local cache-proof frontend bundle to physical assets
  `app.owner-qa-20260701t.js` and `styles.owner-qa-20260701t.css`.
- Static frontend checks passed locally; production deploy/live marker
  verification and authenticated click QA remain open.

## 2026-07-01 - Clients screen has owner follow-up control

- Browser/click QA was not claimed because Playwright is unavailable in this
  sandbox, and the live CSS parity retry failed on DNS resolution.
- Added `Клиентский follow-up owner` directly to `Клиенты` instead of adding
  another `Отчёты` wrapper.
- The block sorts the current filtered client base by payment risk, open client
  tasks, stale/missing-result task pressure, and learning-progress risk.
- Owner, sales, or curator can copy a clean follow-up queue or open the
  existing Client 360 drawer from each row.
- Moved the local cache-proof frontend bundle to physical assets
  `app.owner-qa-20260701s.js` and `styles.owner-qa-20260701s.css`.
- Static frontend checks and product-history checks passed; deploy/live marker
  verification for the `s` bundle remains open.

## 2026-07-01 - Client follow-up s bundle pushed to Amvera

- Pushed the `owner-qa-20260701s` CRM bundle with `Клиентский follow-up owner`
  to the Amvera CRM mirror with deploy commit `bbb1af4`.
- Mirror checks passed before push: `node --check` on canonical and versioned
  JS, frontend/product-history unit tests, asset equality, and
  `git diff --check`.
- Production `/api/ready` returned ready with PostgreSQL and no issues.
- A final retry verified live HTML references to
  `app.owner-qa-20260701s.js` and `styles.owner-qa-20260701s.css`.
- Direct live JS/CSS marker parity is not claimed:
  `app.owner-qa-20260701s.js` returned 404 once, and later direct JS/CSS
  retries hit DNS resolution failures.
- Authenticated browser/click QA for `data-copy-client-follow-up` is still
  open.

## 2026-07-01 - Access screen has owner review control

- Added `Ревизия доступов owner` to the `Доступы` screen.
- The block summarizes active accounts, owner-account count, blocked users,
  latest account creation proof, and the next owner action before issuing or
  revoking roles.
- The copy text deliberately excludes passwords, invitation links, reset links,
  secrets, and private credential details.
- Moved the local cache-proof frontend bundle to physical assets
  `app.owner-qa-20260701q.js` and `styles.owner-qa-20260701q.css`.
- Static frontend checks and product-history checks passed; browser/click QA
  was not claimed because Playwright was not available in Node, Python, or CLI.

## 2026-07-01 - Finance screen has owner payment control

- Added `Контроль оплат owner` to the `Финансы` screen.
- The block sorts open non-paid payments by overdue/YooKassa/link risk,
  summarizes open invoices, overdue pressure, YooKassa checkout rows, and
  missing payment links.
- Owner/sales can copy a clean payment-control note, open the invoice flow, or
  run the existing YooKassa status check for checkout rows from the finance
  screen.
- Moved the local cache-proof frontend bundle to physical assets
  `app.owner-qa-20260701r.js` and `styles.owner-qa-20260701r.css`.
- Static frontend checks and product-history checks passed; browser/click QA
  was not claimed because no stable authenticated browser runner was available.

## 2026-07-01 - Finance payment bundle pushed to Amvera

- Pushed the `owner-qa-20260701r` CRM bundle to the Amvera CRM mirror with
  deploy commit `6600c19`.
- Mirror checks passed before push: `node --check` on the r app asset,
  frontend/product-history unit tests, asset equality, and `git diff --check`.
- Production live parity is not claimed yet. First live HTML check still showed
  the previous `owner-qa-20260701q` bundle, direct `r` JS returned 404 during
  rollout, and later checks alternated between Amvera 503 and DNS resolution
  failures in this sandbox.
- A final retry verified that `/api/ready` recovered and live HTML references
  `app.owner-qa-20260701r.js` and `styles.owner-qa-20260701r.css`, but direct
  JS/CSS asset content verification still did not pass because `r` JS returned
  404 once and later asset fetches hit DNS resolution failures.
- A follow-up parity retry verified `/api/ready`, live HTML r asset references,
  and direct live JS markers for `Контроль оплат owner`,
  `data-copy-finance-payment-control`, `financePaymentControlRows`, and
  `financePaymentControlText`.
- Direct live CSS content verification still did not pass because
  `styles.owner-qa-20260701r.css` fetches failed with DNS resolution errors in
  this sandbox.
- Authenticated browser/click QA for `data-copy-finance-payment-control` is
  still open.

## 2026-07-01 - Access review bundle pushed to Amvera

- Pushed the `owner-qa-20260701q` CRM bundle to the Amvera CRM mirror with
  deploy commit `1f91771`.
- Mirror checks passed before push: `node --check` on the q app asset,
  frontend/product-history unit tests, asset equality, and `git diff --check`.
- Follow-up production parity verified that
  `https://crm.iq-barakah.ru/api/ready` returns production PostgreSQL ready
  with no issues, live HTML references `app.owner-qa-20260701q.js` and
  `styles.owner-qa-20260701q.css`, and live
  `app.owner-qa-20260701q.js` contains the access-review markers
  `Ревизия доступов owner`, `data-copy-access-review`, `accessReviewRows`, and
  `accessReviewText`.
- Direct live CSS fetch still did not complete because repeated shell `curl`
  attempts hit `Could not resolve host: crm.iq-barakah.ru` after the HTML/JS
  checks; authenticated browser/click QA is still not claimed.

## 2026-07-01 - Reports show owner audit freshness

- Added `Свежесть аудита owner` to the `Отчёты` screen after task movement.
- The block aggregates the existing audit log into copyable proof windows:
  latest audit fact, 24-hour activity, 7-day activity, task audit, AI/Jarvas
  audit, and access/integration/payment events.
- The UI intentionally shows aggregate proof and actions, not private audit
  payloads or client details.
- Synced the physical frontend asset `app.owner-qa-20260630o.js` with the
  canonical `app.js` after the reports change.
- Static frontend checks and product-history checks passed.

## 2026-07-01 - Automation deploy guard moves to a new physical asset

- Checked the hourly CRM automation and confirmed it is active on an hourly
  schedule with recent real CRM work recorded in its memory.
- Tightened the automation prompt with an anti-repeat gate: it must avoid
  adding another reports wrapper when recent runs already worked in reports,
  prefer practical owner workflows or production parity, and record blockers
  instead of repeating the same slice.
- Verified a live/local drift risk: local `app.js` had the latest owner review
  minutes markers, while live `app.owner-qa-20260630o.js` did not expose those
  markers under the same physical filename.
- Moved the current browser cache-proof bundle to fresh physical assets:
  `app.owner-qa-20260701p.js` and `styles.owner-qa-20260701p.css`.
- Frontend regression tests now require the new versioned files to exist, match
  canonical `app.js` / `styles.css`, and be referenced by `index.html`.

## 2026-07-01 - Owner QA p bundle is live

- Deployed the `owner-qa-20260701p` CRM bundle to Amvera with commit `9826638`.
- Production `https://crm.iq-barakah.ru/api/ready` returned `ready` with
  PostgreSQL and no issues.
- Live HTML references `styles.owner-qa-20260701p.css` and
  `app.owner-qa-20260701p.js`.
- Live `app.owner-qa-20260701p.js` contains `Свежесть аудита owner`,
  `Proof board owner`, `Review packet owner`, `Протокол review owner`, and
  `data-copy-report-owner-review-minutes`.

## 2026-07-01 - Cache-proof QA closure bundle is live

- Deployed the current CRM bundle to Amvera with commit `9779f56`.
- Production `https://crm.iq-barakah.ru/api/ready` returned `ready` with
  PostgreSQL and no issues.
- Live HTML now references physical assets `app.owner-qa-20260630o.js` and
  `styles.owner-qa-20260630o.css`, so it no longer depends on query-string
  cache busting for this bundle.
- Live `app.owner-qa-20260630o.js` contains `Пульс недели owner`,
  `QA closure owner`, `reportOwnerQaClosureRows`, and
  `data-copy-report-owner-qa-closure`.

## 2026-07-01 - Product-history IDs are unique again

- Fixed a duplicate `events.jsonl` id in the latest QA-closure graph entries:
  the earlier closure graph event now uses the free id `iqb-crm-20260630-159`,
  while the cache-proof bundle graph event keeps `iqb-crm-20260630-160`.
- Added a new maintenance event for this repair so the AI-router event stream
  remains machine-readable and auditable.
- Verified that product-history uniqueness and related-event checks pass again.

## 2026-06-30 - QA closure owner connects QA baseline to action

- Added `QA closure owner` to the `Отчёты` screen after `QA план owner`.
- The block connects `QA baseline owner`, `QA покрытие owner`,
  `QA план owner`, and `QA долг owner` into one copyable closure handoff:
  first click gap, durable baseline, session coverage, and remaining debt.
- The copy text explicitly says closure still requires a real browser/click
  pass and visible last-copy evidence.
- Refreshed the physical frontend assets to `owner-qa-20260630o`.
- Static frontend checks and product-history checks passed.

## 2026-06-30 - Production assets use physical versioned filenames

- Production HTML reached `owner-qa-20260630n`, but live `/app.js` was still
  served from cache and did not expose `Пульс недели owner`.
- Replaced query-string cache busting with physical asset filenames:
  `app.owner-qa-20260630o.js` and `styles.owner-qa-20260630o.css`.
- Added regression coverage that the versioned files exist, match canonical
  `app.js` / `styles.css`, and that `index.html` no longer depends on
  `app.js?v=` or `styles.css?v=`.
- Static frontend and product-history checks passed before redeploy.

## 2026-06-30 - Owner QA baseline deployed to production CRM

- Deployed the current CRM bundle to the Amvera CRM application from the
  separate deploy mirror at `/private/tmp/iqb-crm-amvera-repo`.
- The live domain briefly returned Amvera `503 Service Unavailable` during the
  restart window, then recovered.
- Production `https://crm.iq-barakah.ru/api/ready` returned `ready` with
  PostgreSQL and no issues.
- Live HTML now serves `app.js` and `styles.css` with asset key
  `owner-qa-20260630m`.
- Live `app.js?v=owner-qa-20260630m` contains `QA baseline owner`,
  `reportOwnerQaBaselineRows`, and `data-copy-report-owner-qa-baseline`.

## 2026-06-30 - Owner QA plan orders the remaining gaps

- Added `QA план owner` to the `Отчёты` screen between `QA покрытие owner` and
  `QA долг owner`.
- The block takes the current open rows from `QA долг owner`, prioritizes
  Tasks first, then Integrations, then dashboard/reports, and exposes the top
  five next click checks as a copyable owner handoff.
- Each plan row includes the screen, label, selector, owner action, and required
  visible proof, while explicitly saying this is a closure plan rather than
  browser-pass evidence.
- Refreshed the frontend asset key to `owner-qa-20260630l`.
- Static frontend checks, product-history checks, and `/api/ready` passed.

## 2026-06-30 - Owner QA baseline persists across sessions

- Added `QA baseline owner` to the `Отчёты` screen before the session-only QA
  helpers.
- The block records the durable owner copy controls already proven by earlier
  Chrome DOM passes on dashboard, tasks, weekly review reports, and integration
  smoke, so a fresh reload no longer looks like zero QA proof.
- The same baseline explicitly keeps `Integration boundary owner` as the first
  remaining click gap instead of overstating it as verified.
- Refreshed the frontend asset key to `owner-qa-20260630m`.
- Static frontend checks, product-history checks, and `/api/ready` passed.

## 2026-06-30 - Owner QA coverage is visible in reports

- Added `QA покрытие owner` to the `Отчёты` screen.
- The block compresses current session QA evidence across Главная, Задачи,
  Отчёты, and Интеграции into one owner ledger: confirmed copy controls,
  remaining gap, and next baseline action per contour.
- The feature reuses existing copy-status evidence and does not claim a new
  browser-pass where the task or integration selectors still need a real click.
- Refreshed the frontend asset key to `owner-qa-20260630k`.
- Static frontend checks and product-history JSONL checks passed.

## 2026-06-30 - Tasks QA debt is visible in reports

- Extended `QA долг owner` on the `Отчёты` screen with task-specific browser
  click checks for `Контроль ответственности задач`, `QA задач`, and
  `QA отчёт задач`.
- Each new row points to the exact task copy selector, expected visible
  evidence, current session copy status, and next owner QA action.
- Refreshed the frontend asset key to `owner-qa-20260630j`.
- Browser/click QA for `Задачи` was attempted in this run but blocked by the
  local environment: Chrome GUI automation could not resolve the Chrome
  application, Chromium headless failed on a macOS sandbox check, and CDP access
  to the system Chrome debugging port was denied with `EPERM`.
- Static frontend checks passed; no browser-pass claim is made for the task
  selectors in this slice.

## 2026-06-30 - Integration boundary is visible

- Added `Integration boundary owner` to the `Интеграции` screen.
- The block lists Site, Bot, Mini App, and Presentations with the CRM role,
  no-edit boundary, current evidence, and proof still needed.
- Added a copy control for the boundary ledger and wired it into the existing
  owner QA debt list as `data-copy-integration-boundary`.
- Refreshed the frontend asset key to `owner-qa-20260630i`.
- Static checks passed. Browser/click QA for the new selector was attempted,
  but Chrome AppleScript DOM execution failed before assertions with
  `Connection invalid` and syntax error `-2740`, so no browser-pass claim was
  made for this new boundary selector.

## 2026-06-30 - Owner QA debt for reports

- Added `QA долг owner` to the `Отчёты` screen.
- The block aggregates the open browser/click QA debt for owner dashboard,
  reports, and integrations copy controls into one copyable checklist.
- Each row shows the screen, selector, expected visible evidence, current
  session evidence, and owner QA action.
- Refreshed the frontend asset key to `owner-qa-20260630g`.
- Browser/click QA is still not claimed by this slice; the block records the
  remaining runner-dependent checks instead.

## 2026-06-30 - Owner risk digest for reports

- Added `Риск-дайджест owner` to the `Отчёты` screen.
- The digest combines weekly summary, alerts/SLA, finance reserve, marketing
  attribution, and integration QA into one copyable risk queue for the owner.
- Each row shows the risk contour, current evidence, owner action, and checkpoint
  without adding a new backend reporting schema.
- Refreshed the frontend asset key to `owner-qa-20260630f`.
- Browser/click QA is still not claimed by this slice; it requires a real runner.

## Foundation - reconstructed

- The project began as a request to continue the CRM panel inside `ACTIVE/crm/`
  without touching the legacy bot.
- The initial direction grew from a student list into an owner operating system.
- The product scope expanded to clients, sales funnel, finance, payment calendar,
  tasks, employees and KPIs, overdue control, knowledge, reports, Telegram
  notifications, and an owner AI assistant.

## Learning and client intelligence - reconstructed

- Added approximately 100 demo students to test realistic scale.
- Added payment, gender, level, program, source, status, and curator segmentation.
- Standardized learning levels to I, II, and III.
- Added payment-purpose visibility and a detailed student drill-down.
- Expanded learning metrics to assignments, Quran pages, good deeds, activity,
  diagnostics, referrals, and personal contribution.

## Owner dashboards and operations - reconstructed

- Added left-side navigation with dedicated dashboards.
- Added finance, marketing, sales funnel, tasks, team, reports, alerts, access,
  and integration areas.
- Added team roles and the principle that curators only see their students,
  sales sees leads and payments, methodology sees learning, and the owner sees
  everything.
- Added task assignment, overdue control, team KPIs, and operational alerts.

## Brand and premium redesign - reconstructed

- Adopted the visual direction of the IQ Barakah website.
- Iterated toward a premium, responsive dashboard for desktop and mobile.
- Added denser analytical charts, funnel drop-off views, source attribution,
  marketing efficiency, and executive summaries.

## Finance, marketing, referrals, and Barakah - reconstructed

- Expanded finance into budgeting, plan/fact, payment calendar, tax, payroll,
  bot token costs, referral payouts, charity, debts, and cash forecasting.
- Added marketing attribution for UTM, traffic sources, clicks, views, leads,
  payments, revenue, conversion, CAC, and channel recommendations.
- Added per-client referral codes, invited-client counts, referral earnings,
  charity, and good-deed metrics.
- Designed the same personal referral and contribution information for the
  future Telegram Mini App.

## Real-data foundation - reconstructed

- Added a local Python API and SQLite persistence.
- Added client create/edit flows and CSV import with deduplication.
- Added website event and lead identity tracking.
- Drafted the PostgreSQL schema, API contract, and staged integration roadmap
  for site, bot, Mini App, YooKassa, marketing platforms, and AI actions.

## 2026-06-15 - Durable product memory

- Created `product-history/` as the permanent record of the product.
- Defined an append-only JSONL event stream for an external AI router.
- Added instructions requiring history, decisions, state, evidence, verification,
  and graph updates after meaningful CRM changes.
- Registered the long-running goal: finish the working product and produce a
  written, visual, presentation, and machine-readable creation history.

## 2026-06-15 - Authentication and real role enforcement

- Replaced the free role selector with a protected login experience.
- Added PBKDF2 password hashing, random initial owner access, expiring server-side
  sessions, and HttpOnly cookies.
- Added server permission checks for state, clients, imports, tasks, bootstrap,
  and AI actions.
- Added row-level scoping so a curator receives only assigned students.
- Removed payment amounts, budgets, and audit records from curator and
  methodologist responses.
- Added audit records for sign-in and important mutations.
- Added an integration test proving anonymous denial, owner access, curator
  scoping, financial redaction, and forbidden import.
- Captured `assets/2026-06-15-secure-login.png` as visual evidence.

## 2026-06-15 - Production deployment package

- Added automatic PostgreSQL storage through `DATABASE_URL` while preserving
  SQLite for local development.
- Added strict production checks for PostgreSQL, owner credentials, and HTTPS.
- Added `/api/ready` and `manage.py doctor` for hosting health checks.
- Added Dockerfile, Docker Compose with PostgreSQL, and a separate Amvera
  manifest that does not interfere with the Telegram bot deployment.
- Added portable export, backup, and restore commands that intentionally exclude
  password hashes and active sessions.
- Restored the complete current dataset into a clean database and confirmed all
  collection counts.
- Added login-attempt throttling and reverse-proxy client IP support.
- Added deployment and operational runbooks.
- Expanded the automated suite to cover authentication, RBAC, financial
  redaction, rate limiting, and backup restoration.

## 2026-06-16 - Team account administration

- Added owner-only APIs to list, create, and update CRM users.
- Added role assignment for owner, curator, sales, and methodologist accounts.
- Added password reset, blocking, reactivation, and automatic session revocation.
- Prevented employees from opening the user administration endpoints.
- Prevented the current owner from accidentally disabling their own account.
- Rebuilt the `Доступы` screen around real database accounts.
- Added and browser-tested the employee account form.
- Captured `assets/2026-06-16-team-access.png`.
- Expanded integration tests to prove account creation, employee login,
  blocking, session revocation, and owner-only permissions.

## 2026-06-16 - Integration inbox

- Added `GET /api/integrations` for owner/sales visibility into raw incoming
  events.
- Made `POST /api/events` write both raw integration events and normalized
  marketing events.
- Made website lead creation also leave a raw integration-event trail.
- Built the `Интеграции` dashboard with connector status, source/type bars,
  latest UTM campaign, referral code, page, and event time.
- Browser-tested the screen with a synthetic `lead.submit` event from the site.
- Captured `assets/2026-06-16-integration-inbox.png`.

## 2026-06-16 - Employee invitations and password recovery

- Added a `crm_access_tokens` table for short-lived one-time employee links.
- Added public endpoints for accepting invitations and setting a new password
  through reset links.
- Added owner-only reset-link generation for existing employees.
- Expanded employee creation so the owner can create an invitation without
  choosing a manual password.
- Updated the login screen to handle `?invite=` and `?reset=` access flows.
- Updated the `Доступы` screen with invite-link display, copy action, and
  password reset link generation.
- Added automated coverage for invite activation, reset-link consumption,
  session revocation, and login with the new password.

## 2026-06-16 - Server-side AI actions

- Added `POST /api/ai/recommendation`.
- The endpoint returns recommendation, next action, message draft, task, alert,
  audit record, confidence, and created status.
- With `create=true`, AI actions are persisted server-side as task, alert, and
  audit records.
- Role scoping is applied before choosing a client, so curators cannot create
  AI actions against students outside their scope.
- Updated frontend AI buttons to use the server endpoint first and keep local
  fallback behavior when the API is unavailable.
- Expanded tests for owner-created finance actions and curator-scoped client
  follow-up actions.

## 2026-06-16 - YooKassa webhook intake

- Added `POST /api/webhooks/yookassa`.
- Added optional `CRM_YOOKASSA_WEBHOOK_SECRET` validation through
  `X-Webhook-Secret` or Bearer authorization.
- Normalized YooKassa payloads into payment id, invoice id, amount, status,
  client id, metadata, and paid state.
- Payment success now updates payment status, marks the client paid, writes a
  `paid` marketing attribution event, stores the raw integration event, and
  records audit.
- Updated the integration dashboard connector status text for YooKassa.
- Added automated coverage for a synthetic `payment.succeeded` webhook.

## 2026-06-16 - CRM invoice creation

- Added `POST /api/payments/invoice` for owner/sales.
- Creating an invoice now writes a pending payment, payment URL, due date,
  client payment-waiting status, attribution event, integration event, and
  audit record.
- Curators cannot create invoices.
- The synthetic YooKassa payment webhook test now closes the invoice created
  by CRM.
- Documented that local invoice URLs are placeholders until real YooKassa
  checkout credentials are connected.

## 2026-06-16 - Invoice action in client card

- Added an `Оплата` panel to the client 360 drawer.
- Owner/sales can open an invoice form from the client card.
- The form sends amount, due date, and purpose to `POST /api/payments/invoice`.
- After creation, CRM shows the payment link and copy action.
- Added a quick return from the invoice result back to the client card.

## 2026-06-16 - Invoice action in finance receivables

- Added quick invoice buttons to the `Долги и счета` finance block.
- Owner/sales can create an invoice directly from a receivable row.
- Clicking the rest of the row still opens the client card.
- Styled action rows so the added button stays compact in the dashboard.

## 2026-06-18 - Alert resolution workflow

- Added role-scoped `GET /api/alerts`.
- Added `POST /api/alerts/{id}/resolve`.
- Resolved alerts store resolution, employee, and timestamp instead of being
  deleted.
- Added a `Закрыть` action to the notification center.
- Active dashboards now exclude resolved alerts.
- Added tests proving a curator can resolve their own alert but cannot resolve
  another employee's alert.

## 2026-06-18 - Alert filters and resolution history

- Expanded `GET /api/alerts` with active, resolved, and all-status views plus
  severity, owner, and text filters.
- Kept every alert query behind the same role boundary as the main CRM state.
- Added status, severity, and business-area filters to the notification center.
- Added a resolved history view showing resolution, employee, and timestamp.
- Added completion metrics so the owner can see queue size and resolution rate.
- Updated the planned PostgreSQL alert schema with resolution fields.
- Verified desktop behavior and a 390 px mobile viewport without page overflow.

## 2026-06-18 - Automatic payment and learning alerts

- Invoice creation now opens a deterministic sales payment alert.
- A successful YooKassa webhook automatically resolves the matching invoice
  alert while retaining its history.
- Added authenticated `POST /api/progress` for lessons, tasks, Quran pages,
  good deeds, progress percentage, and retention risk.
- Low progress or high retention risk opens/reopens a curator learning alert.
- Restored activity resolves the same learning alert automatically.
- Added role-scoped `GET /api/progress/{client_id}`.
- Added integration events and audit records for learning progress changes.
- Tests cover curator ownership, forbidden cross-client progress, alert
  creation, recovery, payment alert creation, and YooKassa auto-resolution.

## 2026-06-18 - Alert SLA and response discipline

- Added server-side SLA enrichment to `GET /api/alerts`.
- Each alert response now includes SLA hours, elapsed hours, remaining hours,
  and `ok`, `due_soon`, `breached`, or `met` status.
- Added `sla=` filtering for overdue and completed-on-time alert views.
- Added notification-center metrics for overdue SLA, due-soon signals, and
  average resolution time.
- Added visible SLA chips to alert rows.
- Updated tests for breached SLA filtering and invalid SLA query handling.
- Browser-verified the fresh alerts UI with SLA chips and no page overflow.

## 2026-06-18 - Task breach and cash reserve alerts

- Task creation now opens a deterministic alert when the task is due today,
  overdue, or explicitly marked overdue.
- Task completion or rescheduling resolves the same task alert instead of
  creating another notification.
- Added owner-only `POST /api/finance/check` to compare paid cash against a
  reserve floor.
- Low cash opens `alert-cash-reserve`; restored cash resolves it.
- Added audit entries for reserve checks.
- Tests cover overdue task alert creation, task alert resolution, low reserve
  alert creation, and reserve restoration after YooKassa payment.

## 2026-06-18 - Telegram notification outbox

- Added `notification_outbox` to the CRM data collections and planned
  PostgreSQL schema.
- Critical danger alerts and four-hour SLA alerts now queue a pending Telegram
  notification automatically.
- Resolving an alert cancels its pending notification if it was not sent yet.
- Added owner/sales `GET /api/notifications/outbox`.
- Added `POST /api/notifications/outbox/{id}/mark` for future bot/worker
  delivery status updates.
- Added integration event records for queued Telegram notifications.
- Tests cover curator denial, pending queue creation, sent marking, invalid
  status rejection, and cancellation after risk recovery.

## 2026-06-18 - Outbox health in integrations dashboard

- Extended `GET /api/integrations` with Telegram outbox delivery health.
- Added status counts for pending, sent, failed, and cancelled notifications.
- Added a `Telegram Outbox` connector card to distinguish delivery readiness
  from raw bot events.
- Added an integrations UI block with outbox totals and recent notifications.
- Tests cover outbox totals, connector metric, sent status, pending status, and
  cancelled status in the integration snapshot.

## 2026-06-18 - Finance dashboard controls cash reserve

- Added a `Контроль резерва кассы` panel to the finance dashboard.
- The panel calculates a suggested reserve floor from two months of burn plus
  reserves.
- Owner/sales finance users can run `POST /api/finance/check` from the UI.
- A low reserve opens the cash-reserve alert and moves the operator to the
  notification center.
- A recovered reserve shows the finance panel as normal and keeps the cash
  discipline visible before spending decisions.

## 2026-06-18 - Alert SLA escalates to the right owner

- Added computed escalation fields to decorated alert API responses.
- Breached SLA and danger alerts escalate to `Собственник`.
- Due-soon alerts escalate to the current operational owner.
- Resolved alerts are marked as closed escalation.
- Notification center now shows both SLA status and escalation owner chips.
- Tests cover executive escalation and closed escalation in alert history.

## 2026-06-18 - Real-data mode disables demo bootstrap

- Added `CRM_DEMO_BOOTSTRAP` to control whether an empty database is seeded with
  generated demo clients.
- Production disables demo bootstrap by default through `CRM_ENV=production`.
- `/api/health` now exposes `demoBootstrap` so the frontend can decide whether
  to seed demo data or keep the database empty.
- Frontend no longer creates demo clients when `demoBootstrap=false`.
- Empty real databases avoid NaN in key CRM metrics while waiting for import.

## 2026-06-18 - Website leads create sales tasks

- Strengthened `POST /api/site/leads` as the first real acquisition entrypoint.
- Website submissions now create/update the CRM lead by `websiteClientId`.
- The endpoint stores UTM/ref/page attribution and a `lead.submit` event.
- Each site lead creates a deterministic `Связаться с новым лидом` task for
  `Продажи`.
- Audit records show that the lead came from the website integration.

## 2026-06-18 - Site bridge sends enriched CRM leads

- Updated `ACTIVE/site/crm-bridge.js` and the release-static copy.
- Website leads now include inferred program, offer, clicked button, page,
  title, `websiteClientId`, UTM parameters and ref code.
- Telegram, WhatsApp, payment, diagnostic and start CTAs prefer beacon delivery
  so the lead is recorded before external navigation.
- Form submissions still use fetch delivery so CRM can return the client id.

## 2026-06-18 - Root IQ Barakah website connected to CRM

- Connected the root `index.html` that matches `https://iq-barakah.ru/`.
- Added root `crm-bridge.js` for the live site logic instead of using the
  older local `ACTIVE/site` page as the source.
- The bridge records page views, CTA clicks, Telegram intent, UTM/ref,
  clicked offer, button text, page, title, and stable website client id.
- High-intent site clicks create/update a CRM lead and a sales task through
  `POST /api/site/leads`.
- Browser smoke confirmed the correct site title, bridge marker, IQ Barakah Start
  segmentation, CRM lead creation, sales task creation, attribution events,
  and cleanup of synthetic smoke records.

## 2026-06-18 - Entry program renamed to IQ Barakah Start

- Replaced the old entry-program name with `IQ Barakah Старт` on the root site.
- Updated CRM program filters and default site-lead program values.
- Updated the CRM bridge so `IQ Barakah Старт` is detected before the flagship
  `IQ Barakah` program.
- Browser smoke confirmed there is no visible old program name on the page and
  the start CTA creates a CRM lead with `program: IQ Barakah Старт`.

## 2026-06-18 - Root hero aligned with live screenshot

- Updated the root hero to the current live positioning:
  `Ты знаешь, что можешь лучше. Просто нет системы.`
- Replaced the top navigation with `Главная`, `Старт`, `Путь IQ Barakah`,
  `Поток`, `Лидер Уммы`, and `Основатель`.
- Changed the main CTA to `Проверить свой потенциал — бесплатно`.
- Updated the top step cards to `Потенциал`, `Старт`, `Путь IQ Barakah`,
  and `Поток`.
- CRM bridge now treats the potential CTA as a diagnostic lead intent.

## 2026-06-18 - Telegram bot handle corrected

- Updated website Telegram links from the old `iqbarakah_bot` handle to the
  current `iqbaraka_bot`.
- Updated root site links and regular site/release-static pages, excluding bot,
  bot_v2, and Mini App code.
- Browser smoke confirmed all root-site Telegram links point to
  `https://t.me/iqbaraka_bot`.

## 2026-06-18 - Website integration docs point to the root site

- Updated CRM docs to run the correct root website with `index.html` and
  root `crm-bridge.js`.
- Removed the outdated `ACTIVE/site/iq-barakah.html` example from the main CRM
  website integration path.
- Updated the import CSV example to use `IQ Barakah Старт` as the entry
  program.
- Documented the current public bot handle `@iqbaraka_bot`.

## 2026-06-18 - Root-site integration roadmap corrected

- Updated the CRM integration roadmap so stage 1 points to the root
  `index.html` plus root `crm-bridge.js`.
- Documented that the local bridge uses `http://127.0.0.1:8765/api` while the
  production site should use relative `/api` endpoints.
- Recorded the correct local demo addresses: site `http://127.0.0.1:8788/`,
  CRM `http://127.0.0.1:8765/`.
- Added the production routing checklist:
  `https://iq-barakah.ru/api/* -> CRM backend`.
- Added the current bot handle and `IQ Barakah Старт` naming constraints to
  the roadmap so future integration work does not drift back to old labels.

## 2026-06-19 - Website routing runbook and smoke check

- Added `docs/WEBSITE_ROUTING.md` with the confirmed root website source,
  local URLs, production target, Nginx routing example, and deployment
  checklist.
- Added `scripts/smoke-site-routing.sh` to check CRM health, website HTML,
  `crm-bridge.js`, and website-origin `/api/health`.
- Linked the routing runbook from the CRM README and deployment runbook.
- Kept production `/api` routing as the main live-site blocker before real
  leads can be verified from `https://iq-barakah.ru/`.

## 2026-06-19 - Local site proxy matches production API routing

- Added `scripts/dev-site-proxy.py` to serve the root website and proxy
  `/api/*` to the local CRM backend.
- Updated website integration docs to run the proxy on
  `http://127.0.0.1:8788/` instead of plain `http.server` when checking the
  production-like `/api` path.
- Kept the simple static-server fallback supported by `crm-bridge.js` for quick
  demos, but made the proxy the recommended integration test path.

## 2026-06-19 - Smoke check guards against wrong CRM process

- Strengthened `scripts/smoke-site-routing.sh` so the direct CRM health check
  and website-origin `/api/health` must identify `service=iq-barakah-crm`.
- Documented that the smoke check fails when port `8765` is occupied by a
  different app, such as an unrelated `uvicorn main:app`.
- Added the same service-identity requirement to the deployment release gate.

## 2026-06-19 - Local stack status command

- Added `scripts/local-stack-status.sh` to print CRM/site process candidates
  and run the routing smoke in one command.
- Documented the local demo stack in the operations runbook and README.
- Kept the command non-destructive: it reports wrong processes but does not kill
  or restart anything automatically.

## 2026-06-19 - Website lead smoke test

- Added `scripts/smoke-site-lead.py` to create or update one deterministic
  synthetic website lead through website-origin `/api/site/leads`.
- The smoke verifies CRM returns a client, `lead.submit` marketing event, and a
  sales task assigned to `Продажи`.
- The smoke can log in as owner and verify the same client, event, and task are
  persisted in `/api/state`.
- The smoke also checks `/api/integrations` so the team can confirm a live
  site event is visible in the raw integrations inbox.
- The script refuses to create a non-local lead unless `SMOKE_CREATE_LEAD=1` is
  explicitly set.
- Documented the lead smoke in website routing, operations, and API contract
  docs as the final pre-live-domain check after `/api` routing is healthy.

## 2026-06-19 - Live-domain smoke env template

- Added `live-domain-smoke.env.example` with non-secret placeholders for the
  first production lead smoke.
- Documented the safer flow: copy the template outside the repository, fill
  credentials in a private shell session, run routing and lead smoke, then
  delete the temporary file.
- Kept real owner password, bot token, payment secrets, and database URL out of
  the repository and product history.

## 2026-06-19 - Real-data rehearsal smoke

- Added `scripts/smoke-real-data.py` to test the real-data path in an isolated
  temporary database.
- The smoke starts CRM with `CRM_DEMO_BOOTSTRAP=0`, verifies the database is
  empty, imports deduplicated clients, creates an invoice, updates learning
  progress, writes a marketing event, and checks state plus integrations.
- Documented the command in README and the operations runbook so the team can
  verify the no-demo import path before putting real people into CRM.

## 2026-06-19 - Server-side finance and marketing reports

- Implemented `GET /api/finance/report` from stored clients, payments, budgets,
  receivables, invoice due dates, and plan/fact categories.
- Implemented `GET /api/marketing/attribution` and
  `GET /api/marketing/channels` from marketing events, client UTM fields, and
  paid payments.
- Added RBAC tests: owner sees finance and marketing, sales sees marketing but
  not finance, curator remains blocked from these management reports.

## 2026-06-19 - Owner budget limits API

- Implemented `GET /api/budgets` and `PATCH /api/budgets/{id}` for server-side
  budget discipline.
- Budget updates validate percentages, preserve category/owner data, store
  `updatedAt`/`updatedBy`, and write an audit record.
- Added RBAC tests: owner can update limits; sales cannot read or patch budget
  limits.

## 2026-06-19 - Server-side referral and Barakah API

- Implemented `GET /api/referrals/summary`, `GET /api/referrals/{client_id}`,
  `GET /api/referrals/me`, `POST /api/referrals/share-event`, and
  `POST /api/referrals/recalculate`.
- Referral cards now calculate invited people, paid invitees, revenue, 10%
  payout, 20% charity, Quran pages, good deeds, family reach, and share URL
  from persisted CRM records.
- Added RBAC tests for owner/sales summary access, scoped card access, anonymous
  share event intake, and referral ledger recalculation with audit.

## 2026-06-19 - Management API smoke check

- Added `scripts/smoke-management-api.py` to verify the live local CRM owner
  management APIs after the server is restarted.
- The smoke logs in as owner and checks finance report, marketing attribution,
  marketing channels, budgets, referral summary, personal referral card, and
  integrations.
- Restarted the local CRM server on `8765` so the newly added endpoints were
  loaded, then verified the full local site/CRM stack again.

## 2026-06-19 - Pre-demo checklist

- Added `docs/DEMO_CHECKLIST.md` as the short before-showing checklist for the
  local CRM/site stack, site lead smoke, management API smoke, real-data
  rehearsal, and production live-domain smoke.
- Linked the checklist from README and the operations runbook.
- Captured explicit stop conditions so broken routing, login, or smoke checks
  block a demo or live-domain test.

## 2026-06-19 - Production preflight gate

- Added `scripts/production-preflight.py` as a dependency-free launch gate for
  the CRM production rollout.
- The preflight checks required production environment variables, placeholder
  secrets, HTTPS public URL, allowed origins, root `index.html`, root
  `crm-bridge.js`, correct Telegram bot handle, `IQ Barakah Старт`, deployment
  assets, CRM health, CRM readiness, and website-origin `/api` routing.
- Added `DATABASE_URL` to `.env.example` so the production variable list matches
  the deployment docs and `manage.py doctor` requirements.
- Documented the preflight command in deployment and operations docs.
- Verified the script compiles, then re-ran the local stack status, unit tests,
  management API smoke, and real-data rehearsal smoke.

## 2026-06-19 - Amvera launch kit

- Updated `ACTIVE/crm/amvera.yml` so the CRM server binds to `0.0.0.0` on
  Amvera instead of the local-only default host.
- Added `docs/AMVERA_LAUNCH.md` with a separate CRM application checklist,
  PostgreSQL setup, production environment variables, custom domain steps,
  preflight command, website `/api` routing, first lead test, and stop
  conditions.
- Linked the Amvera launch runbook from deployment and operations docs.
- Restarted the local CRM and site proxy, then verified the local site/CRM
  stack, management API smoke, and real-data rehearsal still pass.

## 2026-06-20 - Live CRM domain on Amvera

- Deployed the CRM as a separate Amvera application and connected it to the
  Amvera PostgreSQL database through a secret `DATABASE_URL`.
- Corrected `DATABASE_URL` from a visible environment variable to a secret
  variable before keeping the app online.
- Added DNS records for `crm.iq-barakah.ru` on the Reg.ru hosting DNS zone:
  an A record to Amvera ingress and a TXT verification record for Amvera.
- Attached `crm.iq-barakah.ru` in Amvera as an external HTTPS domain.
- Verified `https://crm.iq-barakah.ru/` returns HTTP 200 and opens the
  `IQ Barakah CRM` login page.
- Verified live `/api/health` reports PostgreSQL production mode and
  `/api/ready` returns `ready` with no issues.

## 2026-06-20 - Production state API repair

- Fixed the live `/api/state` failure caused by an incompatible pre-existing
  PostgreSQL `payments` table without the CRM `payload` column.
- Added startup schema compatibility repair for CRM collection tables: if a
  required collection table exists with the wrong shape, it is preserved under a
  `*_legacy_*` name and the correct CRM table is created.
- Deployed the fix to the Amvera `iq-barakah-crm` repository.
- Verified the live CRM now loads `/api/state` with empty production clients,
  leads, payments, tasks, and alerts instead of falling back to browser demo
  data.
- Verified the visible CRM status changed from `Демо-режим` to `Боевой режим`.

## 2026-06-20 - Live marketing counters use real events

- Removed the built-in marketing control estimates from the production
  marketing dashboard.
- Marketing views, clicks, leads, diagnostics, buyers, spend, revenue, CTR, and
  ROMI are now derived from live `marketingEvents` and paid client data.
- Verified the empty production database shows 0 views, 0 clicks, 0% CTR, and
  0% ROMI instead of generated placeholder numbers.

## 2026-06-20 - Live root website sends events to CRM

- Uploaded the production `crm-bridge.js` to the live Reg.ru site root.
- Updated the live `index.html` on `https://iq-barakah.ru/` to load
  `/crm-bridge.js?v=20260620-live-crm` without changing the visible website
  design.
- Kept the bridge in the local sources aligned with the live direct endpoint:
  `https://crm.iq-barakah.ru/api`.
- Verified `https://iq-barakah.ru/` and `https://www.iq-barakah.ru/` contain
  the bridge script tag.
- Verified the public bridge asset contains `window.IQBarakahCRM` and points to
  `https://crm.iq-barakah.ru/api`.
- Browser-checked the live root site with UTM/ref parameters and confirmed the
  CRM bridge marker became `ready`.
- Verified from the live CRM domain that two production-origin site events are
  present in `marketingEvents` and the integration inbox:
  `live_bridge_view` and `live_bridge_post`, both from source `site` with ref
  `IQB-LIVE-BRIDGE`.

## 2026-06-20 - Live website encoding restored after hosting editor issue

- Investigated the visible mojibake on `https://iq-barakah.ru/index.html`.
- Root cause was not the CRM backend: a live Reg.ru `index.html` edit through
  the hosting editor inserted a duplicated/corrupted HTML copy with broken
  Cyrillic encoding.
- Restored the live root page to a single UTF-8 HTML document with correct
  Russian navigation and hero copy.
- Re-added only the CRM bridge script tag through the hosting shell, avoiding
  whole-file Unicode paste in the visual editor.
- Verified the live page contains exactly one `<!DOCTYPE html>`, contains
  `ГЛАВНАЯ`, contains `/crm-bridge.js?v=20260620-live-crm`, and does not
  contain visible `Ð` or `Ñ` mojibake.
- Browser-checked the live page after the fix: title is
  `IQ Barakah — Путь для мусульманина`, navigation text is readable, bridge
  script is present, and `data-iqb-crm-bridge` is `ready`.

## 2026-06-20 - CRM program list aligned with current offers

- Removed old `Сезон I`, `Сезон II`, and `Сезон III` program options from the
  CRM client filters and client form.
- Replaced `Джамаат` with `Поток` in the CRM program list.
- Added the current monthly offer label:
  `Путь IQ Barakah - 5 000 ₽/мес`.
- Updated the owner activity panel so old season terminology does not appear
  in the dashboard.
- Updated the CRM `app.js` script version in `index.html` so browsers load the
  corrected program list instead of a cached old bundle.

## 2026-06-20 - Website lead attribution sanitized

- Investigated a live site lead that carried test attribution values:
  `codex`, `smoke`, and `IQB-LIVE-BRIDGE`.
- Root cause: browser-side attribution memory kept earlier smoke-test UTM/ref
  values and reused them when a later lead was created.
- Updated the website bridge to clean known test attribution values before
  saving or sending context.
- Added backend protection so `/api/site/leads` always stores client source as
  `Сайт` and removes test campaign/ref values before creating the client,
  lead, marketing event, and sales task.
- Added a regression test proving `codex/smoke/IQB-LIVE-BRIDGE` cannot become
  the source, campaign, or referral code for new website leads.
- Deployed the backend protection and hosted clean bridge asset to the live CRM
  application on Amvera.

## 2026-06-21 - YooKassa checkout creation wired behind env credentials

- Added server-side YooKassa checkout creation for CRM invoices.
- When `CRM_YOOKASSA_SHOP_ID` and `CRM_YOOKASSA_SECRET_KEY` are configured,
  `POST /api/payments/invoice` creates a real YooKassa payment and stores the
  returned `confirmation.confirmation_url`.
- When credentials are absent, CRM still creates the pending invoice but marks
  it with `providerMode: placeholder`, making the temporary CRM return link
  explicit instead of pretending it is a payment link.
- Added YooKassa metadata for `clientId`, `invoiceId`, UTM campaign, and
  referral code so the existing webhook can reconcile payment back to the
  client, marketing attribution, alerts, and audit.
- Updated the invoice UI chip and helper text so owner/sales can see whether
  the created link is `ЮKassa checkout` or `CRM placeholder`.
- Added a regression test that mocks YooKassa and verifies amount, return URL,
  metadata, idempotence key, and confirmation URL handling without using real
  payment credentials.

## 2026-06-21 - Owner-only production backup and DB schema diagnostics

- Added `GET /api/admin/db/schema` for owner-only diagnostics of the
  production `payments` and `bot_payments` table split without exposing
  `DATABASE_URL` or row data.
- Added `POST /api/admin/backup` for owner-only server-side portable backup
  creation from the running CRM application, which already has access to the
  production database environment.
- Moved portable backup output to the CRM data backup directory so production
  backups live under the data area instead of the app source tree.
- The backup endpoint returns only filename, byte size, record counts, database
  label, and security flags; it does not return the backup payload over HTTP.
- Added tests proving owner access works and curator access is denied for both
  operational endpoints.

## 2026-06-22 - Telegram bot table sync into CRM

- Added a safe CRM-side mirror sync for shared Telegram bot tables without
  touching the production bot code.
- CRM now reads bot `users`, optional `participants`, and optional
  `bot_payments` when those tables exist in the same PostgreSQL database.
- Synced bot users become CRM clients with source `Telegram`, referral code
  `IQB-{telegram_id}`, program `IQ Barakah Старт`, level/week from
  participants when available, and paid amount from paid bot payments.
- Synced bot payments become CRM payment records with
  `providerMode: bot_payments`, preserving the CRM `payments` table contract.
- Added owner-only `POST /api/admin/sync/bot` and safe automatic sync on
  `/api/state`; missing bot tables are skipped without errors.
- Added regression coverage for creating a Telegram user, participant, and
  paid bot payment in SQLite, then verifying the CRM state receives the client
  and payment.

## 2026-06-22 - Telegram bot sync deployed to live CRM

- Deployed the Telegram bot table sync to the Amvera CRM application.
- Live `https://crm.iq-barakah.ru/api/health` reports production PostgreSQL
  with demo bootstrap disabled.
- Live `https://crm.iq-barakah.ru/api/ready` reports `ready` with no issues.
- Unauthenticated `POST /api/admin/sync/bot` returns `401`, confirming the
  manual sync endpoint is owner-session protected.

## 2026-06-22 - Yandex Metrica linkage layer

- Added `_ym_uid` capture to the CRM website bridge as `ym_client_id`.
- `/api/site/leads` now stores `ymClientId` on the CRM client, lead, and
  marketing event.
- Generic `/api/events` records also preserve `ymClientId` in marketing events.
- Added owner/sales `GET /api/marketing/yandex` to show whether Yandex Metrica
  credentials are configured and how many CRM clients/events already have a
  Yandex client id.
- Added a visible `Яндекс.Метрика` panel in the Marketing dashboard showing
  clients/events/campaigns linked by `_ym_uid`.
- Added regression coverage for site lead intake with `ym_client_id` and
  curator denial on the Yandex marketing endpoint.
- Deployed the CRM-side bridge and Yandex readiness endpoint to Amvera:
  `https://crm.iq-barakah.ru/crm-bridge.js` now contains `_ym_uid` capture and
  unauthenticated `/api/marketing/yandex` returns `401`.
- Open item: the live root website currently still loads
  `https://iq-barakah.ru/crm-bridge.js?v=20260620-live-crm`, so the Reg.ru
  root bridge file or script tag must be updated before real website visitors
  send `ym_client_id`.

## 2026-06-22 - Finance model corrected for charity and bot tokens

- Changed the finance model charity/sadaqa reserve from 10% to 20% of paid
  revenue.
- Replaced the old bot-token estimate based on CRM activity counts with the
  owner-provided Sonnet 4.6 operating model: about $1-3/month per 100
  participants in normal usage, with a $3/month per 100 participant planning
  baseline and a $5/month per 100 participant maximum scenario.
- Updated token finance tab rows to show minimum, normal, and maximum monthly
  scenarios instead of implying that the old number was an actual bill.
- Updated budget plan/fact handling so `Садака/фонд` is treated as at least
  a 20% limit even if an older saved budget row still says 10%.

## 2026-06-22 - Website bridge pinned to CRM-hosted Yandex-aware bridge

- Updated root and static website pages to load
  `https://crm.iq-barakah.ru/crm-bridge.js?v=20260622-yandex-link`.
- This removes dependence on an older `https://iq-barakah.ru/crm-bridge.js`
  copy that may lag behind the CRM bridge on Reg.ru hosting.
- The CRM-hosted bridge already captures `_ym_uid` as `ym_client_id`, so site
  visits can be tied back to Yandex Metrica once the updated HTML is uploaded
  to the public website.

## 2026-06-23 - Yandex Metrica API ingestion

- Added a dependency-free Yandex Metrica Reports API client behind
  `GET /api/marketing/yandex`.
- With `CRM_YANDEX_METRICA_COUNTER_ID` and `CRM_YANDEX_METRICA_TOKEN`, CRM now
  fetches visits, users, pageviews, bounce rate, page depth, duration, traffic
  sources, and UTM campaigns for the configured period.
- Marketing dashboard now shows connection status, official Metrica totals, top
  sources, and top campaigns while keeping CRM stable when credentials are
  missing or invalid.

## 2026-06-23 - Marketing budget decision panel

- Added a `Куда лить рекламу` panel to the CRM marketing screen.
- The panel combines CRM channel rows with Yandex Metrica traffic-source rows
  and turns them into budget decisions: scale, fix offer, fix CTA, push sales,
  mark UTM, test budget, or observe.
- The decision rules focus on the operational path from visit to click, lead,
  payment, and revenue so marketing spend is tied to money rather than views.

## 2026-06-23 - Marketing decisions aligned with Yandex totals

- Marketing headline metrics now use official Yandex Metrica visits/pageviews
  when CRM-side event counters are still empty.
- The marketing funnel no longer shows impossible conversion percentages such
  as paid clients above 100% when the top-of-funnel counter is missing.
- Budget decisions no longer recommend scaling a source that has payments but
  no tracked visit/click/lead path; those rows are flagged as `разметить путь`
  or `разметить UTM` first.
- AI CMO and the owner dashboard now avoid “scale this channel” advice until a
  source has an auditable chain from traffic to lead to payment.

## 2026-06-23 - YooKassa payment status reconciliation

- Added owner/sales `POST /api/payments/sync-yookassa` to check open real
  checkout invoices directly against the YooKassa payment API.
- Fixed YooKassa status application so provider notifications/status checks
  match existing CRM invoices by `providerPaymentId`, not only by invoice id.
- Client payment cards now show `Проверить оплату` for open real checkout
  invoices, giving sales a manual control when a webhook is delayed.
- The sync path reuses the webhook payment update logic: payment status,
  client stage, paid amount, marketing event, alert resolution, and audit.

## 2026-06-24 - Telegram bot sync button in integrations

- Added an owner-only `Telegram bot → CRM` control to the Integrations screen.
- The button calls the existing `POST /api/admin/sync/bot` endpoint and shows
  how many clients and payments were mirrored from the bot database.
- The UI makes the data path available without DevTools while keeping the bot
  itself read-only and untouched.

## 2026-06-24 - Bot payment counts corrected

- Corrected the bot sync response so `payments` and `paidPayments` count only
  `bot_payments.status=paid`.
- Added `paymentRecords` for the full number of technical rows mirrored from
  `bot_payments`, including pending or non-paid records.
- Updated the Integrations screen to show `Оплачено` separately from `Записей`,
  preventing pending invoices from looking like real paid orders.

## 2026-06-24 - Demo invoice defaults removed from client cards

- Removed the old `27 000 ₽` fallback from client payment cards.
- Removed randomized suggested invoice amounts from the invoice form.
- Legacy generic `IQ Barakah` program values now display as `Программа не
  выбрана` until the team selects a real product.

## 2026-06-24 - Client filter controls QA fix

- QA found that the client table filters and `Сбросить` button were visible but
  not wired to state or click/change handlers.
- Added stateful program, status, and source filtering for the client table.
- Added reset behavior that clears the global search and all client filters.
- Added a frontend binding regression test for these controls.

## 2026-06-24 - Legacy program and progress display cleanup

- Live QA found legacy Telegram/site records showing outdated program labels
  and `undefined%` progress in the client table.
- Normalized old `IQ Barakah`, `Telegram бот`, `Вакт`, `Джамаат`, and season
  labels into the current program list used by filters.
- Added a safe `clientProgress` formatter so missing progress renders as `0%`
  in tables, cards, and risk bars.
- Bumped the CRM `app.js` asset version in `index.html` so production browsers
  fetch the fixed bundle instead of keeping the old cached script.
- Extended frontend regression checks to cover legacy program normalization and
  empty progress rendering.

## 2026-06-24 - Clickable controls regression guard

- Added a static frontend QA guard for the main CRM controls that must stay
  clickable: client rows, invoice buttons, AI actions, alert close buttons,
  finance tabs, reserve check, bot sync, access management, forms, copy
  buttons, global search, export, quick task, and drawer close.
- The guard prevents future UI work from adding visible controls without
  matching event bindings.
- This does not create or change production clients, invoices, tasks, or
  payments; it only improves automated QA coverage.

## 2026-06-24 - UTM link generator for marketing content

- Added a CRM marketing panel that generates ready-to-copy UTM links for posts,
  stories, reels, ads, broadcasts, videos, and referral/content experiments.
- The generator standardizes `utm_source`, `utm_medium`, `utm_campaign`, and
  optional `utm_content` so each content drop can be tied back to visits,
  leads, invoices, and payments.
- Campaign names are normalized into safe latin slugs, including transliterated
  Russian program names.
- Added frontend regression coverage for the UTM builder, link construction,
  copy button, and campaign slug generation.

## 2026-06-25 - Telegram bot start-link generator

- Extended the marketing UTM generator with a destination switch: `На сайт` or
  `В Telegram-бот`.
- When the destination is the bot, CRM generates
  `https://t.me/iqbaraka_bot?start=...` with a compact UTM-style start code for
  the selected source, medium, campaign, and creative.
- The site page selector is disabled for bot links, and the helper text explains
  that the bot must persist the incoming `start` code so CRM can connect the
  lead and payment to the content source.
- Added regression coverage for the bot start-link builder.

## 2026-06-25 - Bot UTM source mirrored into CRM

- Extended CRM's Telegram bot sync to read `users.utm_source` and
  `users.last_utm_source` when those bot columns exist.
- The first bot source becomes the CRM client's `utmCampaign`, while both first
  and last bot start codes are stored on the client, lead, `bot.start`, and
  paid attribution event payloads.
- Client 360 now shows `Первый вход в бот` and `Последний вход в бот`.
- The sync stays backward-compatible: if the bot columns are absent, CRM falls
  back to the existing `telegram_bot` campaign and continues syncing users,
  progress, payments, and events.

## 2026-06-25 - Bot-start attribution visible in Marketing

- Added a Marketing screen block `Telegram-бот → оплаты`.
- The block groups clients by the first saved bot start code and shows clients,
  paid clients, revenue, last bot touch, and conversion.
- Empty state points operators back to the CRM UTM generator with destination
  `В Telegram-бот`, so content links are created consistently.
- Added frontend regression coverage so the bot-start attribution panel does
  not disappear during future dashboard work.

## 2026-06-25 - Marketing event aliases normalized

- Normalized marketing event counting across backend and frontend.
- Payment events now count whether integrations send `paid`, `payment.paid`,
  `payment.succeeded`, or `payment.completed`.
- Click, view, and lead aliases now share the same rules in attribution and
  channel dashboards.
- Added backend and frontend regression tests so real integration events do not
  disappear from marketing revenue.

## 2026-06-26 - Task command center and auto-task suggestions

- Reworked the Tasks screen into an operational command center.
- Added summary cards for open tasks, overdue tasks, tasks without clients, and
  today's focus.
- Added CRM-generated task suggestions for unpaid clients, learning-risk
  students, and new leads.
- Each suggestion can create a real task through the existing `/api/tasks`
  flow, preserving server-side audit and overdue alert behavior.
- Added task discipline by assignee so the owner can see open, done, and late
  work by team member.

## 2026-06-26 - Safer CRM login screen

- Fixed hidden access forms so the reset-password form no longer appears on the
  normal owner login screen.
- Added URL sanitizing for accidental `login` and `password` query parameters:
  the CRM removes them from the address bar and never keeps a password in the
  browser URL.
- The login field can still be carried forward when `login` was provided, but
  the password must be typed into the protected password input.
- Added frontend regression coverage for hidden auth forms and URL password
  stripping.

## 2026-06-26 - Owner password follows Amvera env

- Fixed the production owner login recovery path: changing
  `CRM_OWNER_PASSWORD` in Amvera now updates the existing owner password hash on
  CRM startup instead of only affecting empty databases.
- Added an owner-only login repair path: when the typed password matches
  `CRM_OWNER_PASSWORD`, CRM refreshes the stored owner hash before completing
  login, so stale DB hashes can be repaired without manual SQL.
- Added a safe login diagnostics endpoint that reports only booleans and
  metadata, without exposing passwords or password hashes, so production login
  issues can be diagnosed from the browser console.
- The sync is limited to the configured owner account and does not touch bot,
  mini app, site files, client records, payments, or other users.
- When the owner password changes, existing owner sessions are cleared so the
  new password becomes the single active access path.
- Added backend regression coverage for old-password rejection, new-password
  acceptance, and session cleanup.

## 2026-06-26 - Marketing event constants load before alerts

- Fixed a frontend startup crash where `generateAlerts()` could call marketing
  attribution helpers before `marketingViewEvents` and related event alias sets
  were initialized.
- Moved the marketing event alias sets near the top-level marketing constants,
  before demo/default state generation runs.
- Added verification with frontend syntax and binding tests.

## 2026-06-26 - Login page cache-busted after auth fixes

- Updated CRM `index.html` to load `app.js` and `styles.css` with the
  `auth-stable-20260626` version query instead of the old `qa-20260624-2`
  bundle reference.
- Added frontend regression coverage so the login page does not point Chrome
  back to the stale JavaScript bundle that missed the auth and marketing fixes.

## 2026-06-26 - Task KPI cards filter visible tasks

- Made the Tasks hero KPI cards clickable filters for all, open, high-risk, and
  today's tasks.
- Added an explicit task list above the kanban with `Показано X из Y задач`, so
  the owner can immediately see where the 14 tasks are.
- The kanban now respects the same selected filter and shows empty states per
  column instead of silently hiding context.
- Added frontend regression coverage for `data-task-filter`, filtered task
  rendering, and task filter state.

## 2026-06-26 - Task filters show result immediately

- Moved the task queue above the secondary task analytics panels so the owner
  sees the actual 14 task rows immediately after the hero block.
- Added a visible filter summary inside the Tasks hero: selected filter plus
  `показано X из Y задач`.
- Task KPI filter clicks now rerender and scroll to the task queue, making the
  click result obvious even when several KPI counts are the same.
- Extended frontend regression coverage for `taskQueue`, filter summary, and
  `scrollIntoView`.

## 2026-06-27 - Task cards can move work through statuses

- Added quick status controls on every task card: return to queue, move to work,
  and mark done.
- The controls use the existing `PATCH /api/tasks/{id}` backend path, so status
  changes persist and task-breach alerts can resolve server-side.
- Task status clicks no longer open the client drawer by accident.
- The Tasks screen now behaves like an execution board, not only a reporting
  dashboard.

## 2026-06-27 - Task status movement is auditable

- Added server-side audit details for task status changes, including previous
  and current status in the audit entry.
- Added a `Журнал задач` panel to the Tasks screen so the owner can see recent
  task creation and movement without opening raw audit data.
- Added frontend coverage for the journal rendering and backend RBAC coverage
  proving `todo -> done` movement is written to audit state.

## 2026-06-27 - Task results can be recorded

- Added a quick `Записать результат` action to every task card.
- The result is saved into the task, stamped with author and time by the
  backend, and shown directly on the task card.
- Result updates are written into the task audit journal, so the owner sees not
  only that work moved, but what was actually done.
- Added frontend and backend regression coverage for result saving and audit.

## 2026-06-27 - Tasks can be filtered by missing result

- Added a `Без результата` KPI filter to the Tasks hero cards.
- The filter shows tasks where the team has not written an execution result yet.
- This gives the owner a fast control view for tasks that may look active or
  finished but still lack an accountable explanation.
- Added frontend regression coverage for the new filter id, label, and logic.

## 2026-06-27 - Tasks can be filtered by assignee

- Added an `Ответственный` selector above the task queue.
- Task KPI cards now recalculate inside the selected assignee scope, so the
  owner can inspect one team member's open, risky, today, and no-result tasks.
- The task queue and kanban use the same assignee scope, keeping the top
  numbers and visible rows aligned.
- Added frontend regression coverage for assignee filter state, options, and
  binding.

## 2026-06-27 - Team workload highlights execution gaps

- Upgraded the task discipline panel into a compact team workload view.
- Each assignee row now shows open tasks, completed tasks, completion percent,
  overdue count, and tasks without a recorded result.
- Rows highlight overdue and missing-result risk, and the `Показать` action
  jumps the task queue to that assignee.
- Added frontend regression coverage for workload rows and focus actions.

## 2026-06-27 - Task day plan can be copied

- Added `Скопировать план` to the Tasks queue controls.
- The copied text respects the current assignee and task KPI filters.
- The plan includes task title, assignee, due date, priority, client, status,
  and recorded result or missing-result marker.
- Added frontend regression coverage for the copy action and plan text format.

## 2026-06-27 - Tasks can be filtered by due window

- Added quick due-window filters to the Tasks queue: `Все сроки`, `Сегодня`,
  `Просрочено`, and `На неделе`.
- Due filters combine with the assignee selector and task KPI cards, so the
  owner can inspect overdue work for one person or copy only today's plan.
- `Сбросить фильтр` now resets task type, due window, and assignee together.
- Added frontend regression coverage for due-filter state, labels, functions,
  and button bindings.

## 2026-06-27 - Task board explains the active slice

- Added an active-filter summary above the task list with task type, due
  window, assignee, and visible count.
- Empty task results now explain that filters may be hiding tasks and provide a
  `Показать все задачи` reset action.
- Reset actions are bound through `qsa`, so every reset button on the screen
  works, including the empty-state button.
- Added frontend regression coverage for the active filter bar and empty-state
  reset markers.

## 2026-06-27 - Global search now filters tasks

- Connected the top global search field to the Tasks screen.
- Task search now matches title, client, assignee, due date, priority, status,
  result note, and client id.
- The active-filter summary shows the search query when it is narrowing the
  task list.
- Resetting task filters now clears the search field too, so hidden tasks do
  not make the board feel stuck.

## 2026-06-27 - Task counters explain hidden work

- The Tasks header now compares the visible task list against the full task
  base, not only the filtered scope.
- The active-filter summary shows total tasks, hidden tasks, and the count
  after due-window/assignee filters.
- When search is active, the summary also shows how many tasks remain after
  search before the KPI filter is applied.
- Added frontend regression coverage for the new counter labels.

## 2026-06-28 - Copied task plans include slice context

- The `Скопировать план` text now includes visible task count, total task
  count, hidden count, due/assignee scope, and search state.
- Empty copied plans now tell the team to reset filters or search in CRM.
- This makes a task plan pasted into Telegram understandable without opening
  the CRM screen.
- Added frontend regression coverage for the copied slice context.

## 2026-06-28 - Task KPI counters follow search scope

- Aligned the Tasks KPI cards and command-center counters with the same
  searched, due-window, and assignee-scoped task base used by the visible task
  rows.
- Added `taskVisibleBaseTasks()` so `filteredTasks()`, task KPI cards, and the
  command center do not drift into different counts after the owner searches.
- Added frontend regression coverage for the shared visible-base helper.
- Attempted browser-click QA for task filters, search, reset, and copied plan;
  the local Playwright package was present but its Chromium executable was not
  installed, so the browser pass remains blocked by environment setup.

## 2026-06-28 - Local CRM startup seed is idempotent

- Fixed local CRM startup when `crm_users` already contains the owner login and
  no `CRM_OWNER_PASSWORD` environment value is configured.
- `seed_users()` now checks existing user ids and logins before inserting
  bootstrap users, preventing duplicate-login crashes on repeated local starts.
- Added regression coverage for two consecutive local `initialize_database()`
  calls without an owner env password.
- Verified the local server starts and `/api/ready` returns `ready` with no
  issues.

## 2026-06-28 - Stale tasks are visible as owner risk

- Added a `Без движения` Tasks KPI slice for open work with no recorded
  movement for 3+ days.
- Task cards and copied task plans now show the latest movement summary, so the
  owner can see which поручения are stale without opening the audit log.
- The task command center now counts stale work, and the assignee workload
  panel shows stale-task counts next to overdue and missing-result counts.
- Added frontend regression coverage for the stale-task filter, movement
  helpers, copied-plan output, and workload markers.

## 2026-06-29 - Джарвас AI control center

- Added a dedicated owner-visible `Джарвас` route to the CRM navigation.
- The screen shows the CRM data sources feeding AI decisions: clients, tasks,
  payments, marketing events, alerts, and audit.
- Added quick AI control actions for daily focus, task cleanup, marketing
  audit, and integration-event checks, all using the existing
  `/api/ai/recommendation` flow.
- Added AI task control and AI audit panels so the owner can see what Джарвас
  already created and which AI tasks still lack an execution result.
- Added frontend regression coverage for the route, panels, source markers, and
  quick actions.

## 2026-06-29 - Weekly task plan export groups work by assignee

- Added a second task export control: `Скопировать неделю`.
- The weekly export copies only open tasks from the current visible slice and
  keeps the same KPI, due-window, assignee, and search scope as the Tasks
  screen.
- Copied text now groups weekly work by assignee so the owner can forward one
  readable delegation plan into Telegram or team chat.
- Added frontend regression coverage for the weekly export control, helper
  functions, and empty-state copy text.

## 2026-06-29 - AI tasks keep source and follow-up metadata

- AI-created tasks now persist `aiSourceScreen`, `aiActionType`, and
  `followUpStatus` in the backend task payload.
- Task result and status updates now recalculate AI follow-up state, so AI task
  metadata does not drift after the team records a result or closes the task.
- `Джарвас` now lets the owner filter AI tasks by source screen and follow-up
  state, and each row shows the action type that created the task.
- `Отчёты` now shows three AI management slices: AI tasks by source screen,
  action type, and follow-up status.
- Added backend regression coverage for AI task metadata persistence and
  follow-up transitions, plus frontend regression coverage for the new filters
  and report panels.

## 2026-06-29 - Product history event stream has regression checks

- Added automated validation for `product-history/events.jsonl` so the future
  AI router receives parseable events with unique ids and required fields.
- Fixed duplicate 2026-06-29 event ids by keeping `Джарвас` as event `099`,
  moving weekly task export events to `100`/`102`, and moving AI metadata to
  `101`.
- Fixed an older broken related-event pointer in the real-data rehearsal event
  so every `related_event_ids` entry now points to an existing event.
- Added `test_product_history.py` to keep JSONL syntax, id uniqueness, router
  fields, and related-event links under regression coverage.

## 2026-06-29 - Task hygiene gaps are visible

- Added a `Гигиена` Tasks slice for open work missing an assignee, due date, or
  client link.
- Task cards now show which management fields need attention, while empty
  assignee/due labels render as readable business text.
- Copied day and weekly task plans now include a `Гигиена` line for each task,
  so missing ownership or context is visible in Telegram/team chat exports.
- The assignee workload panel counts hygiene gaps and sorts them ahead of
  missing-result ties after late/stale work.

## 2026-06-29 - Hygiene tasks suggest a recommended owner

- Task cards with no assignee now render a one-click `Назначить: ...` action
  based on the task title, client stage, curator, and risk context.
- The same owner suggestion is shown in copied day and weekly task plans, so
  the owner can forward or fix responsibility without reopening the CRM.
- Assignment uses the existing `PATCH /api/tasks/{id}` path, so the chosen
  owner persists without adding a new backend schema or workflow.
- Added frontend regression coverage for the suggested-owner helper, CTA
  binding, and copied-plan text.

## 2026-06-29 - Hygiene tasks suggest the next deadline

- Task cards with no due date now render a one-click `Срок: ...` action based
  on task priority, payment/lead urgency, learning risk, marketing context, and
  missing client linkage.
- The same due-date suggestion is shown in copied day and weekly task plans, so
  the owner can hand off a complete next step without reopening the CRM.
- Due-date assignment uses the existing `PATCH /api/tasks/{id}` path, so the
  chosen deadline persists without a new schema, endpoint, or modal editor.
- Added frontend regression coverage for the due-suggestion helper, CTA
  binding, and copied-plan text.

## 2026-06-29 - Hygiene tasks suggest a likely client

- Task cards with no client link now render a one-click `Клиент: ...` action
  when the task title has a clear enough match to an existing CRM client.
- The same client suggestion is shown in copied day and weekly task plans, so
  the owner can forward a cleaner task context into Telegram/team chat.
- Client binding uses the existing `PATCH /api/tasks/{id}` path, so the chosen
  client persists without a new schema, endpoint, or drawer flow.
- The heuristic stays conservative: it only suggests a client when the name
  match is strong enough or clearly reinforced by assignee/stage signals.
- Added frontend regression coverage for the client-suggestion helper, CTA
  binding, and copied-plan text.

## 2026-06-29 - Hygiene tasks without safe client matches stay actionable

- Tasks that still lack client context but do not have a safe CRM match now show
  `Ручная проверка клиента` in the task card.
- Copied day and weekly plans include the same manual client-verification line,
  so the owner can delegate the cleanup without relying on a weak guess.
- The Tasks command-center hygiene card now calls out how many visible open
  tasks require manual client binding when those cases exist.
- Added frontend regression coverage for the manual client guidance helper,
  copied-plan text, and command-center label.

## 2026-06-29 - Hygiene queue has an owner review export

- Added a `Разбор гигиены` block on the Tasks screen for open tasks still
  missing an assignee, due date, or client link.
- The block sorts unresolved hygiene work by overdue status, stale movement,
  high priority, manual client-binding need, and number of missing fields.
- Each row shows the missing fields plus the next recommended action: assign an
  owner, set a deadline, bind a safe client match, or manually verify the
  client.
- Added a dedicated `Скопировать разбор` export so the owner can send one
  prioritized hygiene cleanup note into Telegram/team chat.
- Added frontend regression coverage for the review helpers, export text,
  copy control, and hygiene-focus button behavior.

## 2026-06-29 - Hygiene gaps have an owner summary

- Added a `Сводка гигиены` block on the Tasks screen that groups open hygiene
  gaps by missing field and by assignee.
- The summary shows total affected tasks, overdue/stale pressure, manual
  client-verification count, and the main assignee focus for each row.
- Added a `Скопировать сводку` export so the owner can share a compact cleanup
  summary before diving into individual hygiene tasks.
- Added frontend regression coverage for the summary helpers, panel text,
  copy control, and copied summary status.

## 2026-06-29 - Hygiene cleanup has role-aware handoff notes

- Added a `Передача гигиены` block on the Tasks screen that groups open hygiene
  cleanup by recommended role or owner.
- Each handoff row shows task count, overdue/stale pressure, manual client
  checks, the main missing-field focus, and the reason that role should receive
  the cleanup.
- Added a `Скопировать передачу` export so the owner can send role-specific
  cleanup instructions to Telegram/team chat without opening every task.
- Added frontend regression coverage for the handoff helpers, panel text, copy
  control, and copied handoff status.

## 2026-06-29 - Handoff rows focus the matching hygiene slice

- The `Передача гигиены` rows now open a dedicated hygiene slice by recommended
  handoff recipient instead of relying on the current task assignee filter.
- The active filter bar shows the handoff recipient as a separate `Передача`
  chip, and reset/assignee changes clear that recipient focus.
- This keeps owner follow-up visible when the recommended cleanup owner is not
  the current assignee yet, including tasks with no assignee.
- Added frontend regression coverage for the handoff-focus helper, filter chip,
  click binding, and reset behavior.

## 2026-06-29 - Handoff copy has owner-visible confirmation

- The `Передача гигиены` block now shows the exact payload summary that will be
  copied: task count, recipient count, overdue/stale pressure, manual client
  checks, and hidden recipient count when the export is truncated.
- After `Скопировать передачу`, the Tasks screen keeps a visible last-copy
  confirmation with the same management counts instead of only a generic
  success message.
- The top owner focus message now includes the copied handoff counts, so the
  owner can verify the team-chat payload before sending it.
- Added frontend regression coverage for the handoff copy summary helpers,
  visible confirmation line, and enriched copied-status text.

## 2026-06-29 - Task QA checklist is copyable

- Added a `QA задач` block to the Tasks screen for owner/browser verification
  of the current task workflow.
- The checklist summarizes the live hygiene slice, role handoff rows,
  one-click owner/deadline/client fixes, manual client checks, and copied
  management texts.
- Added a `Скопировать QA` export so the owner or tester can run the same
  browser/click QA plan without reconstructing it from recent product history.
- Added frontend regression coverage for the QA checklist helpers, panel text,
  copy control, copy status, and event binding.

## 2026-06-29 - Task QA report summarizes owner readiness

- Added a `QA отчёт задач` block to the Tasks screen after the copyable QA
  checklist.
- The report summarizes the current open task slice, hygiene pressure,
  one-click fixes, manual client checks, stale/late work, handoff readiness,
  and remaining browser-QA click work.
- Added a `Скопировать отчёт QA` export and last-copy status line so the owner
  can share a short readiness summary without claiming browser QA has passed.
- Added frontend regression coverage for the QA report helpers, panel text,
  copy control, copy status, and event binding.

## 2026-06-29 - Task responsibility control is copyable

- Added a `Контроль ответственности` block to the Tasks screen before the
  hygiene blocks.
- The block groups the current task slice by responsible person and combines
  open/done work, overdue, stale, hygiene, missing-result, and high-priority
  pressure into one owner view.
- Each row recommends the concrete owner question for the assignee and can open
  that assignee's task slice.
- Added `Скопировать контроль` with a last-copy status line so the owner can
  send the responsibility summary into a standup or Telegram/team chat.
- Added frontend regression coverage for the responsibility helpers, panel
  strings, copy control, copy status, and event binding.

## 2026-06-29 - Reports include task responsibility control

- Added an `Ответственность задач` block to the `Отчёты` screen.
- The report block reuses the same responsibility-control rows as the Tasks
  screen, showing top assignee pressure, overdue/stale/hygiene counts, and the
  recommended owner question.
- Added `Скопировать в отчёт`, a dedicated `отчёт ответственности задач` text,
  and a last-copy confirmation so the owner can paste the current execution
  control into daily or weekly reporting.
- Added frontend regression coverage for the report helpers, copy control,
  status state, and report text markers.

## 2026-06-29 - Reports include task movement audit

- Added a `Движение задач` block to the `Отчёты` screen.
- The block groups the existing task audit journal by actor and shows movement
  count, result count, status-change count, closures, and latest detail.
- Added `Скопировать движение` so the owner can paste an audit-backed movement
  report into a daily or weekly execution review.
- Added frontend regression coverage for the task-audit helpers, report panel,
  copy control, copied status, and report text markers.

## 2026-06-29 - Reports include weekly task execution summary

- Added an `Итог недели задач` block to the `Отчёты` screen.
- The block combines current responsibility pressure, overdue/stale work,
  hygiene and missing-result gaps, and audit-backed task movement into one
  weekly owner summary.
- Added `Скопировать итог недели`, visible last-copy status, and a dedicated
  `недельный итог исполнения задач` text for weekly owner reporting.
- Added frontend regression coverage for the weekly execution helpers, panel
  strings, copy control, copy status, and event binding.

## 2026-06-29 - Reports include compact task trend windows

- Added a `Тренд исполнения задач` block to the `Отчёты` screen.
- The block shows today, 7-day, and 30-day windows for created, updated,
  audit-moved, resulted, and closed task work, plus current late/stale pressure.
- Added `Скопировать тренд`, visible last-copy status, and a dedicated
  `тренд исполнения задач` text for owner review without claiming browser/click
  QA has passed.
- Added frontend regression coverage for trend helpers, panel strings, copy
  control, copy status, and event binding.

## 2026-06-29 - Reports include owner task action plan

- Added a `План действий owner` block to the `Отчёты` screen after the task
  trend.
- The block combines responsibility pressure, weekly execution findings,
  short-window task trend, and task-audit movement into a short owner decision
  plan.
- Added `Скопировать план owner`, visible last-copy status, and a dedicated
  `план действий owner по задачам` text for the next owner task review.
- Added frontend regression coverage for action-plan helpers, panel strings,
  copy control, copy status, and event binding.

## 2026-06-29 - Reports track owner decision closure

- Added a `Контроль решений owner` block to the `Отчёты` screen after the
  owner action plan.
- The block reuses the current action-plan rows and isolates decisions that are
  still danger/warning, with a required proof signal such as task result, status,
  or audit movement.
- Added `Скопировать контроль решений`, visible last-copy status, and a
  dedicated `контроль решений owner по задачам` text for the next owner task
  review.
- Added frontend regression coverage for commitment helpers, panel strings,
  copy control, copy status, and event binding.

## 2026-06-29 - Reports include owner weekly summary

- Added a `Недельная сводка owner` block to the `Отчёты` screen after
  `Контроль решений owner`.
- The block compresses the existing task action-plan/control chain together
  with active alert pressure, finance reserve/runway/debtor signals, and the
  top marketing decision into one owner artifact.
- Added `Скопировать weekly summary`, visible last-copy status, and a dedicated
  `недельная сводка owner` text for the weekly management review without
  claiming browser/click QA has passed.
- Added frontend regression coverage for the summary helpers, panel strings,
  copy control, copy status, and event binding.

## 2026-06-30 - Integrations show Claude direction QA

- Added a `QA направлений Claude` block to the `Интеграции` screen.
- The block lists Site, Bot, Mini App, and Presentations with the owning
  workflow, linked Codex thread id, CRM contract, current evidence, and next
  integration QA step.
- Added `Скопировать QA направлений` so the owner can paste a safe coordination
  note into Claude or the strategy chat.
- Added frontend regression coverage for the integration-QA helpers, panel
  strings, copy control, copy status, and event binding.

## 2026-06-30 - Reports include next weekly review agenda

- Added a `Следующий weekly review` block to the `Отчёты` screen after the
  owner weekly summary.
- The block reuses the weekly owner summary and decision-control rows to create
  a short review agenda: opening risk, closure proof, critical contours, and
  the next owner checkpoint.
- Added `Скопировать weekly review`, visible last-copy status, and a dedicated
  `повестка weekly review owner` text for the next management review without
  claiming browser/click QA has passed.
- Added frontend regression coverage for the weekly-review helpers, panel
  strings, copy control, copy status, and event binding.

## 2026-06-30 - Reports include owner follow-up queue

- Added a `Follow-up owner` block to the `Отчёты` screen after `Следующий
  weekly review`.
- The block converts the review agenda into a copyable follow-up queue with
  responsible person, due window, expected fact, and required evidence.
- Added `Скопировать follow-up`, visible last-copy status, and a dedicated
  `follow-up owner после weekly review` text without claiming browser/click QA
  has passed.
- Added frontend regression coverage for the follow-up helpers, panel strings,
  copy control, copy status, and event binding.

## 2026-06-30 - Reports include owner integration QA control

- Added an `Интеграционный контроль owner` block to the `Отчёты` screen after
  the weekly owner summary.
- The block reuses `QA направлений Claude` rows from `Интеграции` and turns
  Site, Bot, Mini App, and Presentations into a weekly owner QA contour with
  CRM evidence, QA risk, thread reference, and next owner decision.
- Added `Скопировать integration QA`, visible last-copy status, and a dedicated
  `integration QA owner` text without editing external zones or claiming
  browser/click QA has passed.
- Added frontend regression coverage for the report integration-QA helpers,
  panel strings, copy control, copy status, and event binding.

## 2026-06-30 - Weekly review includes integration QA risk

- Updated `Следующий weekly review` so the agenda now includes a dedicated
  `Проверить integration QA` step.
- The new step reuses `Интеграционный контроль owner` rows and brings
  unresolved Site, Bot, Mini App, and Presentations QA into the same weekly
  review and `Follow-up owner` queue as tasks, alerts, finance, and marketing.
- Added frontend regression coverage for the visible weekly-review integration
  QA step, checkpoint, and proof source without claiming browser/click QA has
  passed.

## 2026-06-30 - Owner report copy flow has Chrome DOM QA evidence

- Ran a live Chrome DOM-click QA pass on `http://127.0.0.1:8765/#reports` for
  the owner report copy chain.
- Verified `Скопировать integration QA`, `Скопировать weekly review`, and
  `Скопировать follow-up` each update the visible `Последний ...` status after
  the click.
- Verified the visible report page still contains `Интеграционный контроль
  owner`, `Проверить integration QA`, and `Follow-up owner` after the copy
  rerenders.

## 2026-06-30 - Tasks screen content and copy QA have Chrome DOM evidence

- Fixed a live `Задачи` render break where the lower task panels stayed empty
  because `taskCommandCenter()` referenced an undefined `statCard` helper.
- Added the missing `statCard` helper, changed the command-center metrics to
  the existing `mini-metrics` layout, and added a safe render fallback so a
  future screen-content exception does not leave owner content blank.
- Updated the CRM asset query key to `owner-qa-20260630c` so Chrome loads the
  current `app.js`/`styles.css` bundle instead of the older cached asset.
- Ran a live Chrome DOM-click QA pass on
  `http://127.0.0.1:8765/?qa=owner-qa-20260630d#tasks`.
- Verified the fresh task page loads `app.js?v=owner-qa-20260630c`, `#content`
  renders full task content, and `Контроль ответственности`, `QA задач`, and
  `QA отчёт задач` are visible with their copy controls.
- Verified DOM-click copy flows update visible owner evidence:
  `Последняя копия контроля`, `Последняя копия QA`, and `Последний QA-отчёт`.

## 2026-06-30 - Integrations choose the next owner smoke

- Added a `Следующий integration smoke` block to the `Интеграции` screen after
  `QA направлений Claude`.
- The block selects the first external contract that is not fully working,
  explains the QA reason, current proof, owner action, and next smoke step.
- Added `Скопировать integration smoke`, visible last-copy status, and a
  dedicated `следующий integration smoke` text for Claude/strategy follow-up
  without editing external zones or claiming browser/click QA has passed.
- Added frontend regression coverage for the smoke helpers, panel strings, copy
  control, copy status, and event binding.

## 2026-06-30 - Integrations smoke copy flow has Chrome DOM QA evidence

- Ran a live Chrome DOM-click QA pass on
  `http://127.0.0.1:8765/?qa=integration-smoke-20260630#integrations`.
- Verified the `Интеграции` screen renders `QA направлений Claude`,
  `Следующий integration smoke`, `data-copy-integration-qa`, and
  `data-copy-integration-smoke`.
- Verified DOM-click copy flows update visible owner evidence:
  `Последняя копия QA направлений` and `Последний integration smoke`.
- Verified the visible integration screen still preserves the external-zone
  no-edit boundary after the copy rerenders.

## 2026-06-30 - Owner dashboard has daily pulse

- Added a `daily pulse owner` block to the main `Главная` dashboard after the
  headline metrics.
- The block reuses the existing weekly summary, follow-up owner queue, task
  state, alert SLA state, and next integration smoke to show the first owner
  focus, today's follow-up, open task result gaps, and SLA/integration pressure.
- Added `Скопировать daily pulse`, visible last-copy status, and a dedicated
  `daily pulse owner` text export without adding a backend reporting schema or
  claiming browser/click QA has passed.
- Added frontend regression coverage for the daily-pulse helpers, panel
  strings, copy control, copy status, and event binding.

## 2026-06-30 - Daily pulse has a copyable QA checklist

- Added `QA daily pulse owner` to the main `Главная` dashboard directly after
  the `daily pulse owner` block.
- The block gives the next browser/click QA run the exact owner-facing
  expectations: open Главная, find the daily-pulse control, click
  `data-copy-owner-daily-pulse`, and confirm visible `Последний daily pulse`
  plus `todayFocus` evidence.
- Added `Скопировать QA daily pulse`, visible last-copy status, and a dedicated
  `QA daily pulse owner` text export without claiming browser/click QA has
  passed.
- Updated the CRM asset query key to `owner-qa-20260630d` and added frontend
  regression coverage for the QA helper functions, panel strings, copy control,
  copy status, and event binding.

## 2026-06-30 - Daily pulse has an evidence window

- Attempted Chrome DOM QA for `data-copy-owner-daily-pulse`, but AppleScript
  Chrome execution failed before DOM assertions with `Connection invalid` and
  syntax error `-2740`, so no browser-pass claim was made.
- Added `Evidence daily pulse owner` to the main `Главная` dashboard directly
  after `QA daily pulse owner`.
- The block copies a compact proof window for the daily pulse flow: current CRM
  signal summary, session copy-status evidence, source helpers, and the explicit
  browser/click gap that must be closed before claiming a pass.
- Updated the CRM asset query key to `owner-qa-20260630e` and added frontend
  regression coverage for the evidence helper functions, panel strings, copy
  control, copy status, and event binding.

## 2026-06-30 - Owner dashboard render and copy QA are fixed

- Chrome DOM QA found that `#owner` loaded the current CRM shell but the lower
  owner dashboard content fell back to `Экран не отрисовался` because
  `ownerDailyPulseRows()` called a missing `taskHygieneTasks()` helper.
- Added `taskHygieneTasks()` as the shared open hygiene task helper and
  covered its presence in the frontend binding regression test.
- Updated the CRM asset query key to `owner-qa-20260630h`.
- Ran a local Chrome DOM-click QA pass on
  `http://127.0.0.1:8765/?qa=owner-dashboard-fix-20260630#owner`.
- Verified the fresh owner dashboard loads `app.js?v=owner-qa-20260630h`, no
  longer shows the render fallback, renders `daily pulse owner`, and updates
  visible statuses for `daily pulse`, `QA daily pulse`, and `Evidence daily
  pulse` copy controls.

## 2026-06-30 - Owner report copy QA has Chrome DOM evidence

- Ran a local Chrome DOM-click QA pass on
  `http://127.0.0.1:8765/?qa=owner-reports-click-20260630#reports`.
- Verified the Reports page does not show the render fallback.
- Verified `Риск-дайджест owner`, `Следующий weekly review`, `Follow-up
  owner`, and `QA долг owner` copy controls update visible last-copy evidence.
- Re-ran a local Chrome DOM-click check on
  `http://127.0.0.1:8765/?qa=owner-integrations-click-20260630#integrations`.
- Verified `QA направлений Claude` and `Следующий integration smoke` copy
  controls update visible last-copy evidence; no new external-zone edit was
  made.

## 2026-06-30 - Reports include owner weekly pulse

- Added `Пульс недели owner` to `Отчёты` after `Follow-up owner` and before the
  QA baseline/session QA helper blocks.
- The block reuses existing report helpers: `Недельная сводка owner`, `Тренд
  исполнения задач`, `Follow-up owner`, `Интеграционный контроль owner`, and
  `QA baseline owner`.
- Added `Скопировать пульс недели`, visible last-copy status, and a dedicated
  `пульс недели owner` text export without adding a backend reporting schema or
  claiming browser/click QA has passed.
- Updated the CRM asset query key to `owner-qa-20260630n` and added frontend
  regression coverage for helper functions, panel strings, copy control, copy
  status, event binding, and asset key.
- Attempted Chrome DOM-click QA for `data-copy-report-owner-weekly-pulse`, but
  AppleScript failed before DOM assertions with `Connection invalid` and syntax
  error `-2740`, so no browser-pass claim was made.

## 2026-06-30 - Reports include owner QA closure handoff

- Added `QA closure owner` to `Отчёты` between `QA план owner` and
  `QA долг owner`.
- The block reuses `QA baseline owner`, `QA покрытие owner`, `QA план owner`,
  and `QA долг owner` to show the first open click gap, durable baseline,
  session coverage, remaining debt, selector/contour, owner step, and required
  proof.
- Added `Скопировать QA closure`, visible last-copy status, and a dedicated
  `QA closure owner` text export without claiming browser/click QA has passed.
- Updated the CRM asset key to `owner-qa-20260630o` and added frontend
  regression coverage for helper functions, panel strings, copy control, copy
  status, event binding, and versioned assets.

## 2026-07-01 - Reports include owner proof board

- `browse` runner setup check returned `NEEDS_SETUP`, so browser/click QA was
  not claimed in this slice.
- Added `Proof board owner` to `Отчёты` after `Свежесть аудита owner` and
  before `Итог недели задач`.
- The block reuses existing task movement, audit freshness, AI/Jarvas,
  integration-QA, and QA-closure helpers to show which owner contours have
  proof now and which next fact is needed before review.
- Added `Скопировать proof board`, visible last-copy status, and a dedicated
  `proof board owner` text export without adding backend schema or claiming
  browser/click QA has passed.
- Synchronized `app.owner-qa-20260630o.js` with canonical `app.js` and added
  frontend regression coverage for helper functions, panel strings, copy
  control, copy status, and event binding.

## 2026-07-01 - Reports include owner review packet

- `browse` runner setup check returned `NEEDS_SETUP`, and the gstack preamble
  could not write to `~/.gstack` in this sandbox, so browser/click QA was not
  claimed in this slice.
- Added `Review packet owner` to `Отчёты` after `Proof board owner` and before
  `Итог недели задач`.
- The block reuses existing report helpers: `Proof board owner`,
  `Риск-дайджест owner`, `Следующий weekly review`, `Follow-up owner`, and
  `QA closure owner`.
- Added `Скопировать review packet`, visible last-copy status, and a dedicated
  `review packet owner` text export without adding backend schema or claiming
  browser/click QA has passed.
- Synchronized `app.owner-qa-20260630o.js` with canonical `app.js` and added
  frontend regression coverage for helper functions, panel strings, copy
  control, copy status, and event binding.

## 2026-07-01 - Reports include owner review minutes

- Browser/click QA was not claimed because Playwright is not available in the
  current Node/Python/CLI environment.
- Added `Протокол review owner` to `Отчёты` after `Review packet owner`.
- The block turns `Review packet owner`, `Следующий weekly review`, and
  `Follow-up owner` into a copyable post-review protocol: decision,
  responsible person, due window, expected fact, proof, and next follow-up.
- Added `Скопировать протокол review`, visible last-copy status, and a
  dedicated `протокол review owner` text export without adding backend schema
  or claiming browser/click QA has passed.
- Synchronized `app.owner-qa-20260630o.js` with canonical `app.js` and added
  frontend regression coverage for helper functions, panel strings, copy
  control, copy status, and event binding.

## 2026-07-01 - Integrations include connector diagnostics

- Browser/click QA was not claimed because Playwright is unavailable in
  Node/Python/CLI in this sandbox.
- Direct live CSS parity retry for `styles.owner-qa-20260701t.css` did not run
  to completion because `crm.iq-barakah.ru` did not resolve in this sandbox.
- Added `Connector diagnostics owner` to `Интеграции` after `Следующий
  integration smoke` and before `Integration boundary owner`.
- The block summarizes Yandex Metrica, YooKassa payments, Telegram bot sync,
  Site/API inbox, and Telegram outbox as safe connector rows with aggregate
  signal, owner action, proof, and status.
- Added `Скопировать connector diagnostics`, visible last-copy status, and a
  dedicated `connector diagnostics owner` text export. The copied text
  explicitly excludes tokens, keys, provider payloads, private contacts, access
  links, and credentials.
- Updated the physical frontend assets to `owner-qa-20260701u`; `index.html`
  now references `app.owner-qa-20260701u.js` and
  `styles.owner-qa-20260701u.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Added frontend regression coverage for connector diagnostics helpers, panel
  strings, copy control, copy status, event binding, and versioned assets.

## 2026-07-01 - Connector diagnostics bundle pushed to Amvera

- Pushed CRM deploy commit `09c5669` from `/private/tmp/iqb-crm-amvera-repo`
  with `owner-qa-20260701u`.
- Verified in the Amvera mirror before push: canonical/versioned JS syntax,
  frontend/product-history unit tests, JS/CSS asset equality, and
  `git diff --check -- ACTIVE/crm`.
- Verified live only for `/api/ready`: production returned ready with
  PostgreSQL and no issues.
- Did not claim live marker parity: the first HTML check did not expose
  `app.owner-qa-20260701u.js` / `styles.owner-qa-20260701u.css`, direct
  `app.owner-qa-20260701u.js` returned 404, and subsequent retries failed DNS
  resolution for `crm.iq-barakah.ru`.
- Authenticated browser/click QA for `data-copy-integration-connectors` remains
  blocked because Playwright is unavailable in Node, Python, and CLI.

## 2026-07-01 - Connector diagnostics u bundle has live HTML and JS parity

- Retried production parity for `owner-qa-20260701u`.
- Verified production `/api/ready` returned ready with PostgreSQL and no
  issues.
- Verified live HTML references `app.owner-qa-20260701u.js` and
  `styles.owner-qa-20260701u.css`.
- Verified direct live `app.owner-qa-20260701u.js` contains
  `Connector diagnostics owner`, `data-copy-integration-connectors`,
  `integrationConnectorRows`, and `integrationConnectorText`.
- Direct live CSS content verification is still not claimed because
  `styles.owner-qa-20260701u.css` fetches hit DNS resolution failure after the
  HTML/JS checks.
- Authenticated browser/click QA for `data-copy-integration-connectors` is
  still open because Playwright is unavailable in Node, Python, and CLI.
- The Amvera mirror still has unpushed product-history follow-up commit
  `b838b13`; `git.msk0.amvera.ru` did not resolve during `git ls-remote`.

## 2026-07-01 - Integrations include owner regression guard

- Direct live CSS retry for `styles.owner-qa-20260701u.css` failed because
  `crm.iq-barakah.ru` did not resolve in this sandbox.
- Browser/click QA was not claimed: gstack browse setup returned `NEEDS_SETUP`,
  and Playwright is unavailable in Node, Python, and CLI.
- Added `Regression guard owner` to `Интеграции` after `Connector diagnostics
  owner` and before `Integration boundary owner`.
- The block turns current proof gaps into a copyable owner checklist for
  production asset parity, browser/click QA, connector diagnostics, integration
  boundaries, and next-smoke handoff.
- Added `Скопировать regression guard`, visible last-copy status, and a
  dedicated `regression guard owner` text export. The copied text does not
  expose tokens, keys, provider payloads, private contacts, access links, or
  credentials.
- Updated the physical frontend assets to `owner-qa-20260701v`; `index.html`
  now references `app.owner-qa-20260701v.js` and
  `styles.owner-qa-20260701v.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Added frontend regression coverage for the new helper functions, panel
  strings, copy selector, copy handler, state field, and versioned assets.
- `graphify update .` was attempted from `ACTIVE/crm`, but did not complete:
  graphify reported `Graph has 5260 nodes - too large for HTML viz`. A retry
  with `graphify update . --no-viz` also failed because this graphify CLI does
  not expose an `update --no-viz` option.
- Amvera deploy for `owner-qa-20260702a` was not run in this mixed workspace
  state: concurrent CRM product/API history changes appeared during the run, so
  deploying from this scope could include unrelated unfinished changes.

## 2026-07-01 - Regression guard v bundle pushed to Amvera

- Pushed CRM deploy commit `4e4b4fc` from `/private/tmp/iqb-crm-amvera-repo`;
  the push also delivered the previous product-history follow-up commit.
- Verified in the Amvera mirror before push: canonical/versioned JS syntax,
  frontend/product-history unit tests, JS/CSS asset equality, and
  `git diff --check -- ACTIVE/crm`.
- Verified production `/api/ready` returned ready with PostgreSQL and no
  issues after the push.
- Did not claim live `v` marker parity: first live HTML still referenced
  `app.owner-qa-20260701u.js` / `styles.owner-qa-20260701u.css`, direct
  `app.owner-qa-20260701v.js` returned 404, and later HTML/JS/CSS retries
  failed DNS resolution for `crm.iq-barakah.ru`.
- Authenticated browser/click QA for
  `data-copy-integration-regression-guard` remains open because gstack browse
  needs setup and Playwright is unavailable in Node, Python, and CLI.

## 2026-07-01 - Regression guard v bundle has live HTML and JS parity

- Retried production parity for `owner-qa-20260701v` after the deploy follow-up
  commit `d7c33b6`.
- Verified production `/api/ready` returned ready with PostgreSQL and no
  issues.
- Verified live HTML references `app.owner-qa-20260701v.js` and
  `styles.owner-qa-20260701v.css`.
- Verified direct live `app.owner-qa-20260701v.js` contains
  `Regression guard owner`, `data-copy-integration-regression-guard`,
  `integrationRegressionGuardRows`, and `integrationRegressionGuardText`.
- Direct live CSS content verification is still not claimed because
  `styles.owner-qa-20260701v.css` fetch hit DNS resolution failure after the
  HTML/JS checks.
- Authenticated browser/click QA for
  `data-copy-integration-regression-guard` is still open because gstack browse
  needs setup and Playwright is unavailable in Node, Python, and CLI.

## 2026-07-01 - Owner API exposes static asset manifest

- Added owner-only `GET /api/admin/static/assets` to report the physical JS/CSS
  files referenced by `index.html`, whether they exist, SHA-256 digests, and
  whether versioned frontend bundles match canonical `app.js` / `styles.css`.
- This is a backend/API production-readiness slice, not another Reports or
  Integrations wrapper, so the current `owner-qa-20260701v` frontend asset
  filenames were not changed.
- The endpoint requires owner access through the existing admin/audit
  permission path; curator access returns 403.
- The response does not include environment variables, tokens, passwords,
  provider payloads, private client data, invitation links, or reset links.

## 2026-07-02 - Access summary includes role permission matrix

- Extended the existing owner-only `GET /api/admin/access/summary` endpoint with
  `roleMatrix` and `permissionIndex` sections.
- The new matrix shows each CRM role, permissions, active/inactive/total user
  counts, and finance/integration/user-management capability flags.
- The permission index shows which roles own each permission, so the owner can
  inspect RBAC boundaries from the management API before changing employee
  access.
- This is a backend/API access workflow improvement, not another Reports wrapper
  and not a frontend bundle change; `app.js`, `styles.css`, and `index.html`
  were not changed.
- The response still does not return passwords, tokens, invitation links, reset
  links, provider payloads, credentials, or private client data.

## 2026-07-02 - Static asset manifest endpoint pushed to Amvera

- Pushed Amvera CRM mirror commit `461b664` with the owner-only
  `/api/admin/static/assets` endpoint and its product-history documentation.
- Verified in the Amvera mirror before push: Python compile, auth/RBAC and
  product-history unit tests, frontend JS syntax, versioned asset equality,
  and `git diff --check -- ACTIVE/crm`.
- Verified production `/api/ready` returned ready with PostgreSQL and no
  issues after the push.
- Did not claim live endpoint parity: unauthenticated
  `/api/admin/static/assets` returned 404 during the rollout window instead of
  the expected auth-gated response, and later retries failed DNS resolution for
  `crm.iq-barakah.ru`.
- Authenticated owner proof for `/api/admin/static/assets` was not run because
  no owner browser session or secrets were used in this automation.

## 2026-07-02 - Owner API exposes integration diagnostics summary

- Added owner-only `GET /api/admin/integrations/diagnostics` as a safe backend
  summary for Yandex linkage/config status, YooKassa checkout backlog, bot sync
  footprint, site lead inbox counts, Telegram outbox statuses, and next owner
  smoke actions.
- This is a backend/API production-readiness slice, not another Reports or
  Integrations wrapper, so the current `owner-qa-20260701v` frontend asset
  filenames were not changed.
- The endpoint requires owner access through the existing admin/audit
  permission path; curator access returns 403.
- The response does not include tokens, secrets, provider payloads, private
  contacts, access links, or credential details.
- Attempted `graphify update .` after the history update, but the current
  graphify CLI failed to rebuild because the CRM graph now exceeds the HTML
  visualization limit (`Graph has 5260 nodes - too large for HTML viz`).

## 2026-07-02 - Marketing has owner action handoff

- Browser/click QA was not claimed because Playwright is unavailable in Node,
  Python, and CLI in this sandbox.
- Retried direct live CSS fetch for `styles.owner-qa-20260701v.css`; it did not
  pass because `crm.iq-barakah.ru` did not resolve.
- Added `Marketing action owner` to `Маркетинг` after `Куда лить рекламу` and
  before the channel/funnel panels.
- The block turns CRM marketing events, UTM builder defaults, Yandex Metrica
  aggregate source rows, leads, paid revenue, and spend decisions into concrete
  owner rows: scale, sales follow-up, attribution/CTA repair, or test.
- Added `Скопировать marketing action`, visible last-copy status, and a
  dedicated `marketing action owner` text export. The copied text includes only
  channel, owner action, proof, and UTM URL; it does not copy tokens, provider
  payloads, private contacts, payment keys, access links, or secrets.
- Updated the physical frontend assets to `owner-qa-20260702a`; `index.html`
  now references `app.owner-qa-20260702a.js` and
  `styles.owner-qa-20260702a.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Added frontend regression coverage for the new helper functions, panel
  strings, copy selector, copy handler, state field, and versioned assets.

## 2026-07-02 - Static asset manifest route is live and auth-gated

- Pushed follow-up product-history/graph commit `dac1e0d` to the Amvera CRM
  mirror after recording the initial rollout blocker.
- Retried production after the follow-up push.
- Verified production `/api/ready` returned ready with PostgreSQL and no
  issues.
- Verified unauthenticated `GET /api/admin/static/assets` no longer returns
  404 and is protected with HTTP 401 plus JSON content type and `no-store`
  cache control.
- Did not claim authenticated owner response-body proof because no owner
  browser session or secrets were used.

## 2026-07-02 - Owner API exposes client follow-up summary

- Added owner-only `GET /api/admin/clients/follow-up` as a backend/API client
  workflow slice instead of another Reports or frontend wrapper.
- The endpoint prioritizes clients by overdue/open payments, low
  learning-progress or high retention risk, overdue tasks, missing task
  results, and AI follow-up gaps.
- The response returns safe client ids, CRM status/stage, program, curator,
  aggregate payment amounts, risk labels, proof requirements, and next owner
  checks.
- The response omits contacts, payment links, provider payloads, private access
  URLs, credential material, and raw provider response bodies.
- No frontend files changed, so the existing `owner-qa-20260702a` physical
  asset filenames were not bumped.

## 2026-07-03 - Owner API exposes team accountability summary

- Browser/click QA was not claimed because Playwright is unavailable in Node
  and Python.
- A direct production `/api/ready` check passed once, then the anonymous
  admin-gate batch failed every endpoint because `crm.iq-barakah.ru` did not
  resolve through either Python networking or curl fallback.
- Added owner-only `GET /api/admin/team/accountability` as a backend/API team
  workflow slice instead of another Reports wrapper.
- The endpoint reports safe workload rows for CRM users and mapped responsible
  people across assigned clients, open/overdue tasks, missing task results,
  payment-risk clients, learning-risk clients, open alerts, owner actions, and
  proof requirements.
- The response omits contacts, payment links, access links, provider payloads,
  and credential material.
- Added the endpoint to the no-secrets anonymous admin-gate smoke list.
- No frontend files changed, so the existing `owner-qa-20260702a` physical
  asset filenames were not bumped.

## 2026-07-03 - Graph indexed team accountability

- Ran `graphify update .` after adding the team accountability endpoint.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed and
  now include `team_accountability_summary`.
- `graphify-out/graph.html` did not regenerate because the installed graphify
  CLI stopped at `Graph has 5303 nodes - too large for HTML viz`.

## 2026-07-03 - Team accountability API pushed to Amvera

- Pushed CRM mirror commit `aa433d3` with owner-only
  `/api/admin/team/accountability`, smoke-list, tests, product-history, and
  graph evidence.
- Verified in the Amvera mirror before push: Python compile, product-history,
  frontend bindings, AuthRBACTest, JS syntax, versioned asset equality,
  duplicate-id scan, and scoped `git diff --check`.
- Did not claim production route proof: five post-push retries for
  `/api/ready` and anonymous `/api/admin/team/accountability` all failed with
  DNS resolution errors for `crm.iq-barakah.ru`.
- Authenticated owner response proof was not run because no owner browser
  session or credentials were used.

## 2026-07-03 - Team accountability route is live and auth-gated

- Retried no-secrets production proof for the team accountability route after
  the earlier DNS blocker.
- Production `/api/ready` returned ready with PostgreSQL and no issues.
- Anonymous `GET /api/admin/team/accountability` returned HTTP 401 with JSON
  `authentication_required` and `cache-control: no-store`, proving the route is
  live and protected instead of remaining in DNS-blocked state.
- Authenticated owner response-body proof was not run because no owner browser
  session or credentials were used.
- Browser/click QA is still not claimed because Playwright is unavailable in
  Node and Python in this automation environment.

## 2026-07-03 - Graph indexed team live gate

- Ran `graphify update .` after recording that the team accountability route
  is live and auth-gated.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed at
  03:55 local time and report 5303 nodes, 16641 edges, and 13 communities.
- `graphify-out/graph.html` did not regenerate because the installed graphify
  CLI stopped at `Graph has 5303 nodes - too large for HTML viz`.

## 2026-07-03 - YooKassa status sync returns redacted proof

- Hardened the existing `POST /api/payments/sync-yookassa` workflow instead of
  adding another owner endpoint or report wrapper.
- Successful sync rows now return the safe internal CRM payment id rather than
  the YooKassa provider payment id.
- Failed sync rows now return a coarse error category such as
  `provider_status_unavailable` instead of raw provider/network error text.
- Added unit coverage that proves the sync response omits provider payment ids,
  payment links, raw provider errors, token/secret markers, and provider
  payload details.
- No frontend files changed, so the current `owner-qa-20260702a` physical
  asset filenames were not bumped.

## 2026-07-03 - YooKassa redacted sync response pushed to Amvera

- Pushed Amvera CRM mirror commit `b679e5d` with the redacted
  `/api/payments/sync-yookassa` response hardening, tests, docs, history, and
  graph JSON/report.
- Verified in the Amvera mirror before push: Python compile, YooKassa/finance
  auth tests, product-history tests, frontend-binding tests, JS syntax,
  versioned asset equality, and scoped `git diff --check`.
- Verified production `/api/ready` returned ready with PostgreSQL production
  and no issues after the push.
- Verified anonymous `POST /api/payments/sync-yookassa` returns HTTP 401 with
  JSON `authentication_required` and `cache-control: no-store`, so the route is
  live and auth-gated.
- Did not run authenticated/live YooKassa sync because it can call the payment
  provider and requires a private owner session plus explicit owner intent.

## 2026-07-03 - Authenticated smoke curl fallback avoids argv cookies

- Retried targeted production smoke for `/api/admin/ai/accountability`; it did
  not pass because `crm.iq-barakah.ru` did not resolve through the helper or
  direct `/usr/bin/curl`.
- Hardened the existing `scripts/smoke-admin-gates.py` authenticated owner
  curl fallback so the session cookie is passed through curl stdin config
  instead of process arguments.
- Added unit coverage proving the owner session cookie is absent from curl
  argv while the helper still parses the fallback response.
- No frontend files changed, so the current `owner-qa-20260702a` physical
  asset filenames were not bumped.

## 2026-07-03 - Graph indexed authenticated smoke hardening

- Ran `graphify update .` after hardening the authenticated smoke curl
  fallback.
- `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` refreshed and
  include `curl_config_header`.
- `graphify-out/graph.html` did not regenerate because the installed graphify
  CLI stopped at `Graph has 5332 nodes - too large for HTML viz`.

## 2026-07-03 - Authenticated smoke hardening pushed to Amvera

- Pushed Amvera CRM mirror commit `b186cdb` with scoped smoke helper, tests,
  docs, product-history, and graph JSON/report changes.
- Verified in the Amvera mirror before push: Python compile, smoke helper,
  product-history, frontend-binding tests, JS syntax, asset equality, and
  staged diff check.
- Did not claim live production readiness or anonymous AI accountability gate
  proof after the push because `crm.iq-barakah.ru` did not resolve through the
  targeted smoke helper or direct `/usr/bin/curl`.
- Authenticated owner proof was not run because no private owner session cookie
  was provided.

## 2026-07-03 - Smoke helper checks frontend asset parity

- Extended the existing `scripts/smoke-admin-gates.py` instead of adding
  another endpoint, screen, or report wrapper.
- Added optional no-secrets `--frontend-assets` mode that reads local
  `index.html`, verifies live root HTML references the same physical JS/CSS
  filenames, fetches each public asset body, and supports
  `--asset-marker asset-name:marker` for current JS workflow markers.
- Added unit coverage for live root/asset URL selection and marker failures.
- No frontend files changed, so the current `owner-qa-20260703b` physical asset
  filenames were not bumped.
- A production run of the new mode for `app.owner-qa-20260703b.js:teamReviewPanel`
  did not pass because `crm.iq-barakah.ru` failed DNS resolution for
  `/api/ready`, `/`, live JS, and live CSS through both Python networking and
  curl fallback.

## 2026-07-03 - Graph indexed frontend asset smoke helper

- Ran `graphify update .` after adding the frontend asset parity smoke mode.
- Official graphify still failed on oversized HTML visualization:
  `Graph has 6409 nodes - too large for HTML viz`.
- Rebuilt `graphify-out/graph.json` and `graphify-out/GRAPH_REPORT.md` through
  the no-viz graphify module path.
- The refreshed graph reports 6409 nodes, 20118 edges, and 14 communities.
- `graphify-out/graph.html` was not regenerated and is not claimed current.

## 2026-07-03 - Frontend asset smoke helper pushed to Amvera

- Pushed Amvera CRM mirror commit `6ddbdaf` with the frontend asset parity
  smoke helper, tests, docs, product-history, and graph JSON/report.
- Verified in the Amvera mirror before push: Python compile, smoke helper
  tests, product-history tests, frontend-binding tests, JS syntax, current
  asset equality, and scoped staged diff check.
- Did not claim production `/api/ready`, root HTML, JS marker, or CSS body
  proof after the push because `crm.iq-barakah.ru` did not resolve through
  either Python networking or curl fallback for every checked path.

## 2026-07-03 - Team review catches closed tasks without proof

- Retried the existing no-secrets frontend-asset production smoke first; it
  still did not pass because `crm.iq-barakah.ru` failed DNS resolution through
  both Python networking and curl fallback for `/api/ready`, `/`, live JS, and
  live CSS.
- Browser/click QA was not claimed because Playwright is unavailable in Node
  and Python.
- Extended the existing `Team review owner` surface instead of adding another
  screen, report wrapper, or admin endpoint.
- Team review now counts closed tasks without result/proof as a separate
  `closed/no result` proof gap, includes it in risk scoring, metrics, row text,
  and copied owner review text, and gives the owner a concrete action:
  return the task to proof review or reopen it with a new due date.
- Bumped physical frontend assets to `owner-qa-20260703c`; `index.html` now
  references `app.owner-qa-20260703c.js` and
  `styles.owner-qa-20260703c.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Local checks passed: py_compile for product-history/frontend test files,
  product-history and frontend-binding unittests, `node --check` for canonical
  and physical JS, current JS/CSS asset equality, duplicate event-id scan
  before append, and scoped `git diff --check`.
- Not claimed: live production parity for `owner-qa-20260703c`, browser/click
  QA, authenticated owner proof, or graph HTML refresh.

## 2026-07-03 - Graph indexed team proof gap with HTML blocker

- Ran official `graphify update .` after extending Team review owner.
- Official graphify still failed on oversized HTML visualization:
  `Graph has 6941 nodes - too large for HTML viz`.
- Rebuilt `graphify-out/graph.json` and `GRAPH_REPORT.md` through the no-viz
  graphify module path.
- The refreshed graph reports 6941 nodes, 21802 edges, and 16 communities, and
  includes `app.owner-qa-20260703c.js` plus the Team review proof-gap changes.
- `graphify-out/graph.html` was not regenerated and is not claimed current.

## 2026-07-03 - Team proof-gap bundle pushed, live parity blocked

- Pushed Amvera CRM mirror commit `7268b0c` with scoped Team review proof-gap
  frontend, tests, README, product-history, and graph JSON/report changes.
- Verified in the mirror before push: py_compile, product-history/frontend
  unittests, JS syntax, current asset equality, duplicate event ids, and staged
  diff check.
- Post-push live proof is partial: direct `/api/ready` returned ready with
  PostgreSQL production and no issues once.
- Live root HTML still referenced `styles.owner-qa-20260703b.css` and
  `app.owner-qa-20260703b.js`; direct fetch for
  `app.owner-qa-20260703c.js` returned 404.
- Six later retries for `/api/ready`, root HTML, JS, and CSS failed DNS
  resolution for `crm.iq-barakah.ru`.
- Not claimed: production live parity for `owner-qa-20260703c`, direct CSS
  body proof, browser/click QA, or authenticated owner proof.

## 2026-07-03 - Team proof-gap HTML and JS markers are live

- Pushed follow-up Amvera CRM mirror commit `849f76d` with deploy-status
  product-history and graph report updates.
- Retried production after the follow-up push.
- Verified production `/api/ready` returned ready with PostgreSQL production
  and no issues.
- Verified live root HTML references `styles.owner-qa-20260703c.css` and
  `app.owner-qa-20260703c.js`.
- Verified live `app.owner-qa-20260703c.js` contains `teamReviewPanel`,
  `doneWithoutResultTasks`, and `closed/no result`.
- Direct live CSS body fetch for `styles.owner-qa-20260703c.css` is still not
  claimed because that curl hit DNS resolution failure after the JS proof
  passed.
- Browser/click QA and authenticated owner proof were not run.

## 2026-07-03 - Finance payment control gates proof gaps

- Retried the existing no-secrets frontend-asset production smoke for
  `owner-qa-20260703c` first; it did not pass because `crm.iq-barakah.ru`
  failed DNS resolution through both Python networking and curl fallback for
  `/api/ready`, `/`, live JS, and live CSS.
- Browser/click QA was not claimed because Playwright is unavailable in Node
  and Python.
- Extended the existing `Контроль оплат owner` surface instead of adding a new
  report wrapper, screen, or admin endpoint.
- The payment-control queue now prioritizes paid-client/open-payment conflicts,
  YooKassa checkout rows without provider ids, missing payment links, overdue
  rows, and ordinary checkout status-sync follow-up.
- Copied payment-control text now includes the specific risk type and proof
  requirement for each row while continuing to omit payment links, provider
  payloads, payment keys, credentials, and private client data.
- Bumped physical frontend assets to `owner-qa-20260703d`; `index.html` now
  references `app.owner-qa-20260703d.js` and
  `styles.owner-qa-20260703d.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Local checks passed so far: `node --check` for canonical and physical JS,
  `py_compile` for product-history/frontend test files, and current JS/CSS
  asset equality.
- Not claimed: live production parity for `owner-qa-20260703d`, browser/click
  QA, authenticated owner proof, or graph HTML refresh.

## 2026-07-03 - Graph indexed finance payment proof gaps

- Ran official `graphify update .` after extending `Контроль оплат owner`.
- Official graphify still failed on oversized HTML visualization:
  `Graph has 7473 nodes - too large for HTML viz`.
- Rebuilt `graphify-out/graph.json` and `GRAPH_REPORT.md` through the no-viz
  graphify module path.
- The refreshed graph reports 7473 nodes, 23486 edges, and 17 communities, and
  includes `app.owner-qa-20260703d.js` plus the finance payment proof-gap
  changes.
- `graphify-out/graph.html` was not regenerated and is not claimed current.

## 2026-07-03 - Finance payment proof-gap bundle pushed, live DNS blocked

- Pushed Amvera CRM mirror commit `58f08b9` with scoped finance payment-control
  frontend, tests, README, product-history, and graph JSON/report changes.
- Verified in the mirror before push: py_compile, product-history/frontend
  unittests, JS syntax, current asset equality, duplicate event ids, and
  staged diff check.
- Post-push no-secrets `smoke-admin-gates --frontend-assets` for
  `owner-qa-20260703d` did not prove `/api/ready`, root HTML, JS markers, or
  CSS body because `crm.iq-barakah.ru` failed DNS resolution through both
  Python networking and curl fallback for every checked path.
- A direct curl retry also failed with `Could not resolve host:
  crm.iq-barakah.ru`.
- Not claimed: production live parity for `owner-qa-20260703d`, browser/click
  QA, or authenticated owner proof.

## 2026-07-03 - Marketing action owner pauses unproven spend

- Retried the existing no-secrets frontend-asset production smoke for
  `owner-qa-20260703e` first; it did not pass because `crm.iq-barakah.ru`
  failed DNS resolution through both Python networking and curl fallback for
  `/api/ready`, `/`, live JS, and live CSS.
- Browser/click QA was not claimed because Playwright is unavailable in Node
  and Python.
- Extended the existing `Marketing action owner` surface instead of adding a
  new report wrapper, screen, or admin endpoint.
- Marketing action owner now adds `Пауза бюджета` for channels with spend but
  no payment proof, before ordinary test rows. The visible row and copied text
  include a budget gate: do not restart spend until a separate UTM link, lead
  goal, and `payment.paid` proof exist.
- Bumped physical frontend assets to `owner-qa-20260703f`; `index.html` now
  references `app.owner-qa-20260703f.js` and
  `styles.owner-qa-20260703f.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Local checks passed: `node --check` for canonical and physical JS,
  `py_compile` for product-history/frontend test files, product-history and
  frontend-binding unittests, and current JS/CSS asset equality.
- Not claimed: live production parity for `owner-qa-20260703f`,
  browser/click QA, authenticated owner proof, or graph HTML refresh.

## 2026-07-03 - Graph indexed marketing budget pause with HTML blocker

- Ran official `graphify update .` after extending `Marketing action owner`.
- Official graphify still failed on oversized HTML visualization:
  `Graph has 8543 nodes - too large for HTML viz`.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed at 16:07 local
  time and include `app.owner-qa-20260703f.js` and
  `marketingActionOwnerRows()`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-03 - Marketing budget-pause bundle pushed, live DNS blocked

- Pushed Amvera CRM mirror commit `5ccb191` with scoped Marketing action owner
  frontend, tests, README, product-history, and graph JSON/report changes.
- Verified in the mirror before push: product-history/frontend unittests, JS
  syntax, current asset equality, duplicate event ids, and staged diff check.
- Post-push no-secrets `smoke-admin-gates --frontend-assets` for
  `owner-qa-20260703f` did not prove `/api/ready`, root HTML, JS markers, or
  CSS body because `crm.iq-barakah.ru` failed DNS resolution through both
  Python networking and curl fallback for every checked path.
- A direct curl retry also failed with `Could not resolve host:
  crm.iq-barakah.ru`.
- Not claimed: production live parity for `owner-qa-20260703f`,
  browser/click QA, or authenticated owner proof.

## 2026-07-03 - Client follow-up gates missing next touch

- Extended the existing `Клиентский follow-up owner` surface instead of adding
  a new screen, report wrapper, or admin endpoint.
- Client follow-up rows now include a risk type, next-touch count, last
  activity age, owner action, and proof requirement.
- Active or paid clients with stale activity and no due-this-week task are
  marked as `missing_next_touch`, so the owner can assign a dated next contact
  before the client silently drops out.
- Bumped physical frontend assets to `owner-qa-20260703g`; `index.html`
  references `app.owner-qa-20260703g.js` and
  `styles.owner-qa-20260703g.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Local checks passed so far: `node --check` for canonical and physical JS,
  `py_compile` for product-history/frontend test files, frontend-binding
  unittests, and current JS/CSS asset equality.
- Not claimed: live production parity for `owner-qa-20260703g`,
  browser/click QA, authenticated owner proof, or graph HTML refresh.

## 2026-07-03 - Graph indexed client next-touch gate with HTML blocker

- Ran official `graphify update .` after extending `Клиентский follow-up
  owner`.
- Official graphify still failed on oversized HTML visualization:
  `Graph has 9081 nodes - too large for HTML viz`.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed at 17:07 local
  time and include `app.owner-qa-20260703g.js`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-03 - Client next-touch bundle pushed, live rollout blocked

- Pushed Amvera CRM mirror commit `125c4cf` with scoped client follow-up
  frontend, tests, README, product-history, and graph JSON/report changes.
- Verified in the mirror before push: product-history/frontend unittests, JS
  syntax, current asset equality, duplicate event ids, and scoped staged diff
  check.
- Post-push structured `smoke-admin-gates --frontend-assets` for
  `owner-qa-20260703g` failed DNS resolution through both urllib and curl for
  `/api/ready`, `/`, live JS, and live CSS.
- A direct `curl` retry verified production `/api/ready` returned ready with
  PostgreSQL production and no issues.
- Direct live root HTML still referenced `styles.owner-qa-20260703f.css` and
  `app.owner-qa-20260703f.js`; direct `app.owner-qa-20260703g.js` returned
  404; direct CSS retry for `styles.owner-qa-20260703g.css` hit DNS
  resolution failure.
- Not claimed: production asset parity for `owner-qa-20260703g`,
  browser/click QA, or authenticated owner proof.

## 2026-07-03 - Client next-touch root HTML caught up, JS still 404

- Pushed follow-up Amvera CRM mirror commit `0a14acd` with deploy-status
  product-history and graph report updates.
- Retried production after the follow-up push.
- Verified production `/api/ready` returned ready with PostgreSQL production
  and no issues.
- Verified live root HTML now references `styles.owner-qa-20260703g.css` and
  `app.owner-qa-20260703g.js`.
- Direct live `app.owner-qa-20260703g.js` still returned 404, so JS marker
  proof is not claimed.
- Direct live CSS body proof for `styles.owner-qa-20260703g.css` is still not
  claimed because that retry hit DNS resolution failure.
- Browser/click QA and authenticated owner proof were not run.

## 2026-07-03 - Client next-touch JS markers are live

- Retried production after final mirror commit `4c09172` was pushed.
- Verified live root HTML references `styles.owner-qa-20260703g.css` and
  `app.owner-qa-20260703g.js`.
- Verified live `app.owner-qa-20260703g.js` contains `missing_next_touch`,
  `clientFollowUpRiskType`, and `data-copy-client-follow-up`.
- Direct live CSS body proof for `styles.owner-qa-20260703g.css` is still not
  claimed because that retry hit DNS resolution failure.
- Browser/click QA and authenticated owner proof were not run.

## 2026-07-04 - Connector diagnostics shows owner proof gates

- Production/live parity for `owner-qa-20260704b` could not be retried from
  this sandbox because `crm.iq-barakah.ru` did not resolve through the
  structured smoke helper or direct curl.
- Browser/click QA remains unavailable because Playwright is missing in Node
  and Python.
- Extended the existing `Connector diagnostics owner` surface on
  `Интеграции` instead of adding another report wrapper or admin endpoint.
- Each connector row now carries an owner proof gate such as Yandex config,
  YooKassa status sync, bot owner-sync, live lead, or Telegram delivery bridge
  proof before ordinary monitoring.
- Visible rows and copied connector diagnostics include the gate, signal,
  owner action, and proof requirement while continuing to omit tokens, keys,
  provider payloads, access links, private contacts, credentials, and private
  client data.
- Bumped physical frontend assets to `owner-qa-20260704c`; `index.html`
  references `app.owner-qa-20260704c.js` and
  `styles.owner-qa-20260704c.css`, both synchronized with canonical
  `app.js` / `styles.css`.
- Local checks passed: JS syntax for canonical/current physical JS,
  py_compile for product-history/frontend tests, frontend-binding and
  product-history unittests, and current JS/CSS asset equality.
- Not claimed: production live parity for `owner-qa-20260704c`, browser/click
  QA, authenticated owner proof, or graph HTML refresh.

## 2026-07-04 - Graph indexed connector gates with HTML blocker

- Ran official `graphify update .` after the connector-gates slice.
- Graph JSON/report refreshed at 04:23 local time and include
  `integrationConnectorGateLabel`.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 14774 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-04 - Owner digest asset parity repaired locally

- Anti-repeat gate found recent owner_today, AI accountability, connector
  gates, and alert SLA handoff slices, so this run did not add another Reports
  wrapper or admin endpoint.
- Repaired the current frontend asset parity for the existing owner digest /
  referral payout bundle: `index.html` and frontend binding tests expect
  `owner-qa-20260704g`, and the missing physical
  `app.owner-qa-20260704g.js` / `styles.owner-qa-20260704g.css` files now
  exist.
- Verified the `20260704g` physical JS/CSS files are byte-equal to canonical
  `app.js` / `styles.css`.
- Local checks passed: py_compile for product-history/frontend tests,
  frontend-binding and product-history unittests, JS syntax for canonical and
  physical `20260704g` app files, asset equality, duplicate event-id scan, and
  scoped CRM diff check.
- Not claimed yet: deploy, production live parity for `owner-qa-20260704g`,
  browser/click proof, authenticated owner proof, or graph HTML refresh.

## 2026-07-04 - Graph indexed owner digest asset repair

- Ran official `graphify update .` from `ACTIVE/crm` after the asset repair.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed and include the
  `owner-qa-20260704g` physical app file plus owner digest/referral payout
  nodes.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 17215 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-05 - Deploy mirror preflight blocks unsafe CRM push

- Added `scripts/deploy-mirror-preflight.py` and unit coverage so deploy
  attempts can verify a candidate Amvera mirror before staging CRM files.
- The preflight requires the mirror path to exist, be the git checkout root,
  contain required CRM deploy files, and have no dirty paths outside
  `ACTIVE/crm/`.
- Verified `/private/tmp/iqb-crm-amvera-repo` is absent in this sandbox.
- Verified the discovered `iq-barakah-crm-amvera` folder is a nested path that
  resolves to the parent dirty worktree, so it is not safe for a scoped CRM
  deploy.
- No deploy, browser/click proof, or authenticated owner proof is claimed from
  this safety-gate slice.

## 2026-07-05 - Deploy preflight preserves porcelain paths

- Fixed `scripts/deploy-mirror-preflight.py` so `git status --porcelain`
  output keeps the leading status-space on first modified rows.
- Added regression coverage for a tracked modified CRM path, preventing
  `ACTIVE/...` from being misreported as `CTIVE/...`.
- Re-ran the preflight against `/private/tmp/iqb-crm-amvera-repo`; it now
  reports only dirty `ACTIVE/crm/` paths and passes the scoped mirror gate.
- Production live verification is still not claimed from this sandbox because
  `crm.iq-barakah.ru` does not resolve here through urllib or curl, and local
  loopback HTTP is blocked by the sandbox.
- Copied the fixed preflight, regression test, `20260705c` cache-bust assets,
  history, and graph JSON/report into `/private/tmp/iqb-crm-amvera-repo`,
  staged only intended `ACTIVE/crm/` files, committed Amvera mirror commit
  `b5b4c69`, and pushed `f242613..b5b4c69` to `origin master`.
- Post-push no-secrets parity smoke for `/api/ready`, live root, live JS, and
  live CSS still could not resolve `crm.iq-barakah.ru` from this sandbox, so
  production live parity for `owner-qa-20260705c` is not claimed yet.

## 2026-07-05 - Graph indexed deploy mirror preflight

- Ran official `graphify update .` from `ACTIVE/crm` after adding the deploy
  mirror preflight.
- `graphify-out/graph.json` refreshed at 14:19 local time and contains
  `deploy-mirror-preflight.py` and `DeployMirrorPreflightTest` nodes.
- `graphify-out/GRAPH_REPORT.md` refreshed at 14:19 local time and reports
  `18467` nodes, `58352` edges, and `36` communities.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 18467 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-05 - Graph indexed deploy preflight parser fix

- Ran official `graphify update .` after the porcelain parser fix.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed at 17:20 local
  time with `19083` nodes and include
  `test_modified_tracked_path_preserves_leading_porcelain_status_space`.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 19083 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-05 - Owner cockpit copy polished

- Reworked the first-screen owner cockpit text from technical dashboard wording
  into owner-facing Russian copy: `Панель собственника`, `Скопировать обзор`,
  `Следующий шаг`, and `подтверждение`.
- Added a cockpit label guard so object-like values are converted into readable
  names/labels instead of rendering as `[object Object]`.
- Replaced copied helper source ids with readable CRM section names such as
  `финансовый контроль`, `клиентский follow-up`, `центр реакции`, and
  `задачи и факты`.
- Bumped the frontend asset pair to `owner-qa-20260705e` /
  `jarvas-follow-up-20260705e`.
- Local checks passed: JS syntax for canonical and physical app files, smoke
  script syntax, frontend binding and product-history unit tests, JS/CSS asset
  equality, scoped CRM diff check, and local browser/click smoke for the
  updated `data-copy-owner-cockpit-launch` button.
- Not claimed yet: production live parity for `owner-qa-20260705e` or
  authenticated owner proof.

## 2026-07-06 - Джарвас AI follow-up owner handoff

- Extended the existing `Джарвас` AI task panel with a copyable
  `AI follow-up owner` handoff instead of adding another Reports wrapper or
  neighboring admin endpoint.
- The handoff respects the current AI source and follow-up filters, summarizes
  no-result/follow-up/done AI tasks, and copies owner action plus proof
  requirement for the visible AI task slice.
- Copied text is deliberately no-secrets: no contacts, access links, payment
  links, provider payloads, prompts, cookies, tokens, credentials, or private
  client data.
- Bumped the frontend asset pair to `owner-qa-20260705e` /
  `jarvas-follow-up-20260705e` and kept the physical JS/CSS files byte-equal
  to canonical `app.js` / `styles.css`.
- Browser/click QA was attempted through available Playwright routes but
  remains blocked: repo Node/Python Playwright are missing, node_repl
  Playwright has no bundled Chromium, and system Chrome aborts under sandbox
  automation. Local static/unit proof is recorded separately from browser,
  production live, or authenticated-owner proof.

## 2026-07-06 - Jarvas follow-up pushed with frontend rollout pending

- Scoped Amvera mirror preflight passed with no dirty paths outside
  `ACTIVE/crm`.
- Staged only intended CRM paths for the Jarvas follow-up bundle, product
  history, graph JSON/report, and the pending owner-cockpit copy smoke
  assertion that matched local source.
- Mirror-side py_compile, frontend/product-history tests, JS syntax, JS/CSS
  asset equality, cached diff check, and preflight passed.
- Pushed Amvera mirror commit `ec436ea` (`Deploy Jarvas AI follow-up owner`) to
  `origin master`.
- Production `/api/ready` returned ready with PostgreSQL and anonymous
  `/api/admin/ai/accountability` returned HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.
- Frontend live parity is not claimed: root HTML did not reference
  `owner-qa-20260705e`, direct JS/CSS fetches returned 404, and a later retry
  hit DNS resolution failure for `crm.iq-barakah.ru`.

## 2026-07-05 - Graph indexed owner cockpit copy polish

- Ran official `graphify update .` after the owner cockpit copy polish.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed at local
  2026-07-06 01:48 and report `20327` nodes, `64321` edges, and `39`
  communities.
- `graphify-out/graph.json` contains the new `ownerCockpitSourceLabel` node.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 20327 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-05 - Owner/Jarvas bundle cache-busted to 20260705f

- Production root began referencing `owner-qa-20260705e` /
  `jarvas-follow-up-20260705e`, but direct JS and CSS asset requests returned
  HTTP 404 with Cloudflare `cf-cache-status: HIT` and long max-age.
- Bumped the current frontend asset pair to `owner-qa-20260705f` /
  `jarvas-follow-up-20260705f` without changing the CRM runtime behavior.
- Created `app.owner-qa-20260705f.js` and `styles.owner-qa-20260705f.css`
  from canonical `app.js` and `styles.css`.
- Production parity for `20260705f` is pending until the scoped Amvera mirror
  push and live marker checks pass.

## 2026-07-05 - Owner/Jarvas bundle cache-busted to 20260705g

- Production later returned ready and served the `20260705f` root, but direct
  JS/CSS requests for the `f` asset paths were already cached by Cloudflare as
  HTTP 404 HIT.
- Bumped the active frontend asset pair to `owner-qa-20260705g` /
  `jarvas-follow-up-20260705g` and created fresh physical JS/CSS files.
- Do not probe the new `g` asset URLs until after the root references `g` and
  rollout has had time to publish static files.

## 2026-07-05 - Owner/Jarvas 20260705g live parity verified

- Production `/api/ready` returned HTTP 200 ready with PostgreSQL production
  and no issues.
- Live root references `styles.owner-qa-20260705g.css?v=jarvas-follow-up-20260705g`
  and `app.owner-qa-20260705g.js?v=jarvas-follow-up-20260705g`.
- Live JS contains the polished owner cockpit copy markers and Jarvas follow-up
  markers.
- Live CSS contains shared shell/auth/navigation markers.
- Anonymous `GET /api/admin/static/assets` returns HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.

## 2026-07-06 - Owner/Jarvas 20260705f pushed with rollout pending

- Mirror-side checks passed for the `20260705f` cache-bust: frontend/product
  history tests, py_compile, JS syntax, JS/CSS asset equality, cached diff
  check, and deploy mirror preflight.
- Pushed Amvera mirror commit `65f5a05` (`Deploy owner Jarvas cache bust`) to
  `origin master`.
- Production `/api/ready` returned ready with PostgreSQL and anonymous
  `/api/admin/ai/accountability` returned HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.
- Frontend live parity for `20260705f` is not claimed: root HTML did not
  reference the new bundle, direct JS/CSS fetches returned 404, and the
  follow-up retry hit DNS resolution failure.

## 2026-07-06 - Client follow-up creates next-touch tasks

- Extended the existing `Клиентский follow-up owner` panel instead of adding a
  neighboring report or endpoint.
- Added `Создать next touch` for rows that already have `missing_next_touch`;
  the action creates dated tasks through existing task persistence with stable
  `client-next-touch-*` `autoKey` values and skips already-open duplicates.
- After creation the CRM moves the owner to `Задачи`, keeping the client
  follow-up queue actionable instead of copy-only.
- Bumped the local frontend bundle to
  `app.owner-qa-20260706a.js?v=client-next-touch-20260706a` /
  `styles.owner-qa-20260706a.css?v=client-next-touch-20260706a`.
- Local checks passed: JS syntax for canonical/current physical app files,
  py_compile for product-history/frontend tests, frontend-binding and
  product-history unittests, JS/CSS asset equality, and scoped CRM diff check.
- Not claimed yet: browser/click proof for `data-create-client-next-touch`,
  production live parity for `owner-qa-20260706a`, deploy, or authenticated
  owner proof.

## 2026-07-06 - Graph indexed client next-touch tasks

- Ran official `graphify update .` after the client next-touch task slice.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed at 08:52 local
  time and the report now shows `22825` nodes, `72330` edges, and `43`
  communities.
- Direct graph search found `clientNextTouchRows()` nodes in `graph.json`.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 22825 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-06 - Graph indexed client next-touch tasks with HTML blocker

- Ran official `graphify update .` from `ACTIVE/crm` after adding client
  next-touch task creation.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed at 08:52 local
  time and `GRAPH_REPORT.md` reports `22825` nodes, `72330` edges, and `43`
  communities.
- `graphify-out/graph.json` contains the new `clientNextTouchRows()` node.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 22825 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-06 - Client next-touch pushed with frontend rollout pending

- Scoped Amvera mirror preflight passed, and mirror-side frontend/product
  history tests, JS syntax checks, JS/CSS asset equality, and cached diff check
  passed for the `owner-qa-20260706a` bundle.
- Staged only intended CRM files for the client next-touch bundle, tests,
  docs, product-history, and graph JSON/report despite older unstaged CRM
  leftovers in the mirror.
- Created and pushed Amvera mirror commit `9412f00`
  (`Deploy client next-touch tasks`) to `origin master`.
- Production `/api/ready` returned ready with PostgreSQL production and no
  issues, and anonymous `/api/admin/static/assets` returned HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.
- Frontend live parity is not claimed yet: the first live root check still
  referenced `owner-qa-20260705h`, and the follow-up root/JS/CSS marker retry
  failed DNS resolution for `crm.iq-barakah.ru`.

## 2026-07-06 - Client next-touch production parity blocked

- The Amvera mirror contains `9412f00` (`Deploy client next-touch tasks`) with
  the `owner-qa-20260706a` bundle and client next-touch markers.
- Mirror branch was not ahead of origin during inspection, and scoped mirror
  checks passed for preflight, JS syntax, py_compile, frontend/product-history
  tests, JS/CSS asset equality, and cached diff check.
- Direct production checks did not prove live parity: `/api/ready`, root,
  `app.owner-qa-20260706a.js`, `styles.owner-qa-20260706a.css`, and anonymous
  `/api/admin/static/assets` returned HTTP 503.
- A short retry after the 503 window hit DNS resolution failure for
  `crm.iq-barakah.ru`, so production readiness, live root refs, JS/CSS marker
  proof, browser/click QA, and authenticated owner proof remain unclaimed.

## 2026-07-06 - Client next-touch live parity verified

- A later direct no-secrets retry verified production `/api/ready` returned
  ready with PostgreSQL production and no issues.
- Live root now references
  `styles.owner-qa-20260706a.css?v=client-next-touch-20260706a` and
  `app.owner-qa-20260706a.js?v=client-next-touch-20260706a`.
- Live JS contains `clientNextTouchRows`, `data-create-client-next-touch`,
  `client_next_touch`, and `Next touch задачи созданы`.
- Live CSS contains shared shell/auth/navigation/workload markers.
- Anonymous `GET /api/admin/static/assets` returns HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.
- Browser/click QA for `data-create-client-next-touch` and authenticated owner
  proof remain unclaimed.

## 2026-07-06 - Graph indexed client next-touch live proof with HTML blocker

- Reran official `graphify update .` after recording the client next-touch
  live parity proof.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed at 09:01 local
  time and `GRAPH_REPORT.md` reports `22825` nodes, `72330` edges, and `43`
  communities.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 22825 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-06 - Integrations creates Telegram delivery tasks

- Extended the existing `Интеграции` Telegram outbox block instead of adding a
  new report wrapper or backend endpoint.
- Added `Telegram delivery tasks`: failed outbox rows and pending rows older
  than 24 hours can become today's CRM tasks through existing `/api/tasks`
  persistence.
- Duplicate open work is skipped with stable `notification-delivery-*`
  `autoKey` values.
- Bumped the local frontend bundle to
  `app.owner-qa-20260706f.js?v=owner-home-actions-20260706f` /
  `styles.owner-qa-20260706f.css?v=owner-home-actions-20260706f`.
- Local checks passed: JS syntax for canonical/current physical app files,
  py_compile for frontend/product-history tests, frontend-binding and
  product-history unittests, JS/CSS asset equality, and scoped CRM diff check.
- Not claimed yet: deploy, production live parity for `owner-qa-20260706f`,
  browser/click proof for `data-create-notification-delivery-tasks`, or
  authenticated owner proof.

## 2026-07-06 - Graph indexed Telegram delivery tasks with HTML blocker

- Ran official `graphify update .` from `ACTIVE/crm` after adding Telegram
  delivery task creation.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed at 09:13 local
  time and `GRAPH_REPORT.md` reports `23461` nodes, `74372` edges, and `44`
  communities.
- `graphify-out/graph.json` contains `notificationDeliveryTaskRows()`.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 24096 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-06 - Telegram delivery tasks pushed with frontend rollout pending

- Scoped Amvera mirror checks passed for preflight, JS syntax, py_compile,
  frontend/product-history tests, JS/CSS asset equality, and cached diff check.
- Staged only intended CRM files for the current `owner-qa-20260706c` bundle,
  tests, docs, product-history, and graph JSON/report despite older unstaged
  CRM leftovers in the mirror.
- Created and pushed Amvera mirror commit `a4263f1` (`Deploy Telegram delivery
  tasks`) to `origin master`.
- Production `/api/ready` returned ready with PostgreSQL production and no
  issues, and anonymous `GET /api/admin/static/assets` returned HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.
- Frontend live parity is not claimed yet: the first live root check still
  referenced `owner-qa-20260706a`, and the follow-up root/asset marker retry
  failed DNS resolution for `crm.iq-barakah.ru`.
- Browser/click proof for `data-create-notification-delivery-tasks` and
  authenticated owner proof remain open.

## 2026-07-06 - Graph rerun after Telegram delivery deploy status

- Reran official `graphify update .` after recording the Telegram delivery
  task deploy status.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed at 09:20 local
  time and `GRAPH_REPORT.md` reports `24096` nodes, `76404` edges, and `46`
  communities.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 24096 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-06 - Telegram delivery task bundle is live

- A later direct no-secrets retry verified production `/api/ready` returned
  ready with PostgreSQL production and no issues.
- Live root now references
  `styles.owner-qa-20260706c.css?v=owner-home-actions-20260706c` and
  `app.owner-qa-20260706c.js?v=owner-home-actions-20260706c`.
- Live JS contains `notificationDeliveryTaskRows`,
  `data-create-notification-delivery-tasks`, `telegram_delivery`, and
  `Telegram delivery tasks`.
- Live CSS contains shared shell/auth/navigation/workload/cockpit markers.
- Anonymous `GET /api/admin/static/assets` returns HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.
- Browser/click proof for `data-create-notification-delivery-tasks` and
  authenticated owner proof remain unclaimed.

## 2026-07-06 - Sales next-step tasks added to Продажи

- Extended the existing `Продажи` screen with `Sales next step owner` instead
  of adding a new report wrapper or backend endpoint.
- The queue creates dated CRM tasks for overdue payment follow-up, overdue
  sales next steps, missing next tasks, missing attribution, and active
  pipeline follow-up through existing `/api/tasks` persistence.
- Duplicate open work is skipped with stable `sales-next-step-*` `autoKey`
  values.
- Bumped the local frontend bundle to
  `app.owner-qa-20260706h.js?v=sales-next-step-20260706h` /
  `styles.owner-qa-20260706h.css?v=sales-next-step-20260706h`.
- Local checks passed: JS syntax for canonical/current physical app files,
  py_compile for frontend/product-history tests, frontend-binding and
  product-history unittests, and JS/CSS asset equality.
- Not claimed yet: deploy, production live parity for `owner-qa-20260706h`,
  browser/click proof for `data-create-sales-next-step-tasks`, or
  authenticated owner proof.

## 2026-07-06 - Graph indexed sales next-step workflow with HTML blocker

- Ran official `graphify update .` from `ACTIVE/crm` after adding Sales next
  step task creation.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed at 12:15 local
  time and `GRAPH_REPORT.md` reports `27284` nodes, `86619` edges, and `50`
  communities.
- `graphify-out/graph.json` contains `salesPipelineNextStepRows()`.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 27284 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-06 - Sales next-step bundle is live

- Pushed follow-up Amvera mirror commit `19ea7f5`
  (`Clarify sales next-step live proof`) after the previous DNS blocker
  recovered.
- Direct no-secrets production checks verified `/api/ready` returned ready
  with PostgreSQL production and no issues.
- Live root now references
  `styles.owner-qa-20260706h.css?v=sales-next-step-20260706h` and
  `app.owner-qa-20260706h.js?v=sales-next-step-20260706h`.
- Live JS contains `salesPipelineNextStepRows`,
  `data-create-sales-next-step-tasks`, `sales_next_step`, and
  `Sales next step owner`.
- Live CSS contains shared shell/auth/navigation/workload/cockpit markers.
- Anonymous `GET /api/admin/static/assets` returns HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.
- Browser/click proof for `data-create-sales-next-step-tasks` and
  authenticated owner proof remain unclaimed.

## 2026-07-06 - Graph checked sales next-step live proof

- Ran official `graphify update .` from `ACTIVE/crm` after recording the
  sales next-step live parity proof.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed at 13:13 local
  time and `GRAPH_REPORT.md` reports `27284` nodes, `86619` edges, and `50`
  communities.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 27284 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-06 - Access handoff creates owner tasks

- Extended the existing `Доступы` / `Передача доступов owner` workflow instead
  of adding another report wrapper or backend endpoint.
- Added `Создать access tasks`: owner-review, onboarding, offboarding, and
  stale-access rows become dated owner CRM tasks through the existing
  `/api/tasks` persistence path.
- Duplicate open work is skipped with stable `access-handoff-*` `autoKey`
  values.
- Bumped the local frontend bundle to
  `app.owner-qa-20260706j.js?v=access-handoff-tasks-20260706j` /
  `styles.owner-qa-20260706j.css?v=access-handoff-tasks-20260706j`.
- Local checks passed for JS syntax, frontend binding coverage after the
  asset-marker repair, and JS/CSS asset equality.
- Not claimed yet: production deploy/live parity for `owner-qa-20260706j`,
  browser/click proof for `data-create-access-handoff-tasks`, or authenticated
  owner proof.

## 2026-07-06 - Graph indexed access handoff tasks

- Ran official `graphify update .` from `ACTIVE/crm` after adding access
  handoff task creation.
- `graphify-out/graph.json` and `GRAPH_REPORT.md` refreshed at 16:15 local
  time and `GRAPH_REPORT.md` reports `28595` nodes, `90814` edges, and `52`
  communities.
- `GRAPH_REPORT.md` and `graph.json` contain `accessHandoffTaskRows()`.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 28595 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-06 - Access handoff bundle pushed with rollout pending

- Scoped Amvera mirror checks passed for preflight, JS syntax, py_compile,
  frontend/product-history tests, JS/CSS asset equality, and cached diff check.
- Staged only intended CRM files for the `owner-qa-20260706j` bundle, tests,
  docs, product-history, and graph JSON/report despite older dirty CRM
  leftovers in the mirror.
- Created and pushed Amvera mirror commit `eb2c97a`
  (`Deploy access handoff tasks`) to `origin master`.
- Production `/api/ready` returned ready with PostgreSQL production and no
  issues, and anonymous `GET /api/admin/static/assets` returned HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.
- Frontend live parity is not claimed yet: the first live root check still
  referenced `owner-qa-20260706i`, direct `owner-qa-20260706j` JS returned
  HTTP 404, and a later root/JS/CSS marker retry failed DNS resolution for
  `crm.iq-barakah.ru`.
- Browser/click proof for `data-create-access-handoff-tasks` and
  authenticated owner proof remain open.

## 2026-07-06 - Access handoff bundle is live

- A later direct no-secrets retry verified production `/api/ready` returned
  ready with PostgreSQL production and no issues.
- Live root now references
  `styles.owner-qa-20260706j.css?v=access-handoff-tasks-20260706j` and
  `app.owner-qa-20260706j.js?v=access-handoff-tasks-20260706j`.
- Live JS contains `accessHandoffTaskRows`,
  `data-create-access-handoff-tasks`, `access_handoff`, `access_review`, and
  `Access handoff задачи созданы`.
- Live CSS contains shared shell/auth/navigation/workload/cockpit markers.
- Anonymous `GET /api/admin/static/assets` returns HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.
- Follow-up Amvera mirror commit `5e9cd24`
  (`Record access handoff deploy status`) was pushed after DNS recovered.
- Browser/click proof for `data-create-access-handoff-tasks` and
  authenticated owner proof remain unclaimed.

## 2026-07-06 - Access handoff live proof status pushed

- Pushed the previously DNS-blocked Amvera mirror status commit `4b9b767`
  (`Record access handoff live proof`) to `origin/master`.
- Re-ran no-secrets production checks after the push: `/api/ready` returned
  HTTP 200 ready with PostgreSQL production and no issues.
- Live root still references
  `styles.owner-qa-20260706j.css?v=access-handoff-tasks-20260706j` and
  `app.owner-qa-20260706j.js?v=access-handoff-tasks-20260706j`.
- Direct live JS still contains `accessHandoffTaskRows`,
  `data-create-access-handoff-tasks`, `access_handoff`, `access_review`, and
  `Access handoff задачи созданы`.
- Direct live CSS still contains shared shell/auth/navigation/workload/cockpit
  markers.
- Anonymous `GET /api/admin/static/assets` still returns HTTP 401 JSON
  `authentication_required` with `cache-control: no-store`.
- Browser/click proof for `data-create-access-handoff-tasks` and
  authenticated owner proof remain unclaimed.

## 2026-07-06 - Graph checked access handoff status closure

- Ran official `graphify update .` from `ACTIVE/crm` after recording the
  access handoff live-proof status push.
- `graphify-out/graph.json` refreshed at 17:14 local time.
- `graphify-out/GRAPH_REPORT.md` refreshed at 17:14 local time and reports
  `28595` nodes, `90814` edges, and `52` communities.
- `GRAPH_REPORT.md` and `graph.json` still contain `accessHandoffTaskRows()`.
- Official graphify still exited non-zero on oversized HTML visualization:
  `Graph has 28595 nodes - too large for HTML viz`.
- `graphify-out/graph.html` remains from 2026-07-02 and is not claimed
  current.

## 2026-07-06 - Finance payment-control queue creates CRM tasks

- Anti-repeat gate found recent access, team, sales, referrals, and
  notifications slices, so this run extended the existing `Финансы`
  workflow instead of adding another report/admin wrapper or another nearby
  owner queue.
- Added `Создать finance tasks` to `Контроль оплат owner`: actionable
  payment-risk rows now become dated CRM tasks through the existing
  `/api/tasks` persistence path.
- Added stable `finance-payment-*` `autoKey` duplicate protection, so repeated
  clicks skip already-open finance control tasks.
- Created tasks use no-secrets fields only: safe client id/name, assignee,
  amount, status/risk type, owner action, proof, due date, source
  `finance_control`, and action type `finance_payment_control`.
- Bumped the physical frontend pair to `owner-qa-20260706k` with
  `finance-payment-tasks-20260706k` query markers and synchronized the pair
  with canonical `app.js` / `styles.css`.
- Local static/unit checks passed for JS syntax, py_compile,
  frontend/product-history unittests, finance task binding coverage, and
  JS/CSS asset equality.
- Browser/click proof, production deploy/live parity, and authenticated owner
  proof are not claimed in this local implementation step.

## 2026-07-06 - Finance payment-task bundle pushed with rollout unresolved

- Scoped Amvera mirror preflight passed despite older dirty CRM leftovers, and
  staged only intended CRM bundle/tests/docs/history/graph files for the new
  `owner-qa-20260706k` finance payment-task slice.
- Mirror-side JS syntax, py_compile, frontend/product-history tests, JS/CSS
  asset equality, and cached diff checks all passed before push.
- Created and pushed Amvera mirror commit `fc8d3cc`
  (`Deploy finance payment tasks`) to `origin/master`.
- Initial no-secrets production checks verified `/api/ready` HTTP 200 ready
  with PostgreSQL production and anonymous `/api/admin/static/assets` HTTP 401
  JSON `authentication_required` with `cache-control: no-store`.
- Frontend live parity is not claimed yet: live root still referenced the
  previous `owner-qa-20260706j` bundle, and direct
  `owner-qa-20260706k` JS/CSS asset requests returned HTTP 404.
- One follow-up retry later failed DNS resolution for
  `crm.iq-barakah.ru`, so current live rollout status remains unresolved from
  this sandbox.
- Browser/click proof for `data-create-finance-payment-tasks` and
  authenticated owner proof remain open.

## 2026-07-06 - Finance payment root switched but direct assets still 404

- After follow-up mirror status commit `d23bd15`, a fresh no-secrets retry
  again verified `/api/ready` HTTP 200 ready with PostgreSQL production and
  anonymous `/api/admin/static/assets` HTTP 401/no-store.
- Live root now references
  `styles.owner-qa-20260706k.css?v=finance-payment-tasks-20260706k` and
  `app.owner-qa-20260706k.js?v=finance-payment-tasks-20260706k`.
- Direct fetches of the same `20260706k` JS/CSS asset URLs still return
  HTTP 404, so live frontend parity remains unresolved and is not claimed.
- Browser/click proof and authenticated owner proof remain open.
## 2026-08-12 - PWA-linked users become visible in CRM

- Added a `Пользователи приложения` panel to the existing Integrations screen.
- Reused the existing CRM client/progress state populated by Telegram
  `users/participants` sync; no new backend entity or external-zone edit was
  introduced.
- Added owner-only refresh through the existing bot sync and Client 360
  drill-down for each visible user.
- Disclosed the boundary: without an app-open/session event, CRM shows the
  latest available activity, not an unverified PWA-open claim.
- Local JS, Python, frontend, RBAC, and product-history checks passed; live
  rollout remains to be verified.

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

## 2026-12-03 — Global numbering and complete tracker inspection
Added read-only expandable daily tracker states including explicit unchecks. Removed30-day projection truncation so all history can be audited. Global step display matches miniapp/PWA. Local data contracts preserved; checks recorded in next event after completion.

## 2026-12-03 — Read-only tracker history and task names
PWA/miniapp expose retained projected history including explicit false and original bucket/key identity. CRM resolves scoped task names from the curriculum. Legacy numeric keys have no saved lesson/skill: display a numbered archival assignment with explicit missing-context notice; never infer a historical title from current enrollment. Original records remain unchanged. Current verification and publication status are recorded in events.

## 2026-12-04 — Evidence for learning completion and historical names
Client account panel reads individual week acknowledgements and task completions through existing scoped CRM projection. Task titles are confirmed only with saved lesson/skill/index or identical candidates across every skill; otherwise candidate texts and missing evidence are explicit. Numeric legacy marks are separated as ambiguous because backdated editing prevents date-based attribution. No tracker values, acknowledgements or participant progress are written by evidence collection. Deleted completions are not represented as a full action log.

## 2026-12-04 — Fail-closed CRM login startup
Published login form could fall back to native GET when its application script did not run. The same application executes locally; production resource/startup cause remains under investigation. Login now uses POST fallback, starts disabled and is enabled only after handlers bind. A small independent bootstrap shows load/startup failures. Fresh physical app asset avoids reusing a potentially stale cached response. No credentials or personal learning records are modified.

## 2026-12-04 — Единый счётчик отметок заданий
API tasks_completed и CRM tasksDone считают только true в tasks исходных tracker_records по всем датам. Общая функция iqb_shared.tracker.count_task_marks исключает false, не изменяет записи и не прибавляет неоднозначные task_completions. Отдельные прежние завершения сохранены как legacy_tasks_completed/legacyTasksDone и в истории. Единица измерения — сохранённая галочка задания за дату, не число уникальных упражнений или пройденных уроков. PWA и miniapp показывают «отметок заданий». Миграции, изменения галочек, подтверждений уроков и прогресса не выполняются.
