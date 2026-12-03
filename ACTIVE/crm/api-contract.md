# IQ Barakah CRM API Contract

## Core Principle

CRM is the source of truth. Site, Telegram bot, Telegram Mini App, ЮKassa, analytics and AI write events to the same API.

- `GET /api/health` returns service status, database label, environment, and
  `demoBootstrap`. When `demoBootstrap=false`, the frontend must not seed demo
  clients into an empty database.

## MVP Endpoints

### Auth and Access

- `POST /api/auth/login` - password login for the working CRM.
- `POST /api/auth/logout` - revoke the active server-side session.
- `POST /api/auth/accept-invite` - employee sets a password from a one-time owner invitation.
- `POST /api/auth/reset-password` - employee sets a new password from a one-time owner reset link.
- `POST /api/auth/telegram` - login via Telegram identity.
- `GET /api/me` - current user, role, permissions.
- `GET /api/access/matrix` - role permission matrix.

The working local API uses an HttpOnly `iqb_crm_session` cookie. Protected
endpoints return `401 authentication_required` without a valid session and
`403 permission_denied` when the role is not allowed.

Role scoping:

- `owner` - all CRM data and actions;
- `sales` - clients, pipeline, payments, marketing, and sales tasks;
- `curator` - assigned students, their progress, alerts, and assigned tasks;
- `methodologist` - learning clients, progress, alerts, and methodology tasks.

Payment amounts, budgets, and audit records are removed from curator and
methodologist API responses.

### User Administration

- `GET /api/users` - owner-only list of CRM accounts.
- `POST /api/users` - create an employee with role and either an initial password or one-time invitation link.
- `PATCH /api/users/{id}` - update name/role, reset password, activate or block.
- `POST /api/users/{id}/reset-link` - owner-only one-time password reset link.

Password reset and blocking revoke all active sessions for that employee.
Employees cannot access these endpoints, and the current owner cannot disable
their own active account.
Invitation links expire after 72 hours. Password reset links expire after 24
hours. Using either link consumes it immediately.

### Clients

- `GET /api/clients?query=&program=&status=&source=` - scoped by role.
- `POST /api/clients` - create lead/client from site, bot or manual CRM.
- `POST /api/clients/import` - import real clients from normalized CSV rows, deduplicated by phone, username or Telegram ID.
- `POST /api/site/leads` - create/update a website lead from browser ID, UTM,
  referral and submitted contact fields. The endpoint creates the client,
  lead/source record, learning shell, `lead.submit` marketing event, integration
  inbox record, audit entry, and a deterministic sales task.
- `GET /api/clients/{id}` - 360 card: profile, source, payments, progress, tasks, messages.
- `PATCH /api/clients/{id}` - update curator, status, stage, source.

### Payments

- `POST /api/payments/invoice` - create ЮKassa invoice.
- `POST /api/payments/sync-yookassa` - manually reconcile open ЮKassa invoices.
- `POST /api/webhooks/yookassa` - payment status webhook.
- `GET /api/payments?status=&client_id=` - finance and receivables.

`POST /api/payments/invoice` is owner/sales only. It creates a pending payment,
sets the client stage to `Ожидает оплату`, stores the due date and payment URL,
writes an `invoice.created` marketing event, records the raw integration event,
and adds audit. When `CRM_YOOKASSA_SHOP_ID` and `CRM_YOOKASSA_SECRET_KEY` are
configured, the API creates a real YooKassa checkout and stores the returned
`confirmation.confirmation_url` with `providerMode: checkout`. Without those
credentials it returns a temporary CRM URL with `providerMode: placeholder`.

`POST /api/payments/sync-yookassa` is owner/sales only. It checks open
`providerMode: checkout` payments against the YooKassa payment API by
`providerPaymentId`, then applies the same status update path as the webhook.
Use it as a control button when a client says they paid but the webhook has not
arrived yet.

`POST /api/webhooks/yookassa` accepts YooKassa notification payloads. If
`CRM_YOOKASSA_WEBHOOK_SECRET` is configured, the request must include the secret
in `X-Webhook-Secret` or `Authorization: Bearer`. `payment.succeeded` updates
the payment record, marks the client as paid, writes a `paid` marketing event,
stores the raw integration event, and creates an audit record.

### Learning

- `POST /api/progress` - Mini App sends the current learning `step`, lessons, tasks, Quran pages, and good deeds. The legacy `week` field remains accepted for compatibility.

### Owner Operations

- `GET /api/admin/db/schema` - owner-only diagnostic endpoint. Returns the
  column list for `payments` and `bot_payments` without exposing credentials or
  row data.
- `POST /api/admin/backup` - owner-only portable CRM backup creation. Writes a
  JSON backup on the server under the CRM data backup directory and returns
  only filename, size, counts, database label, and security flags. The endpoint
  does not return the backup payload over HTTP.
- `POST /api/admin/sync/bot` - owner-only Telegram bot mirror sync. Reads the
  shared production bot tables `users`, optional `participants`, and optional
  `bot_payments`, then upserts CRM clients, leads, learning progress,
  `bot.start` / `paid` marketing events, and CRM payment rows with
  `providerMode: bot_payments`. If `users.utm_source` and
  `users.last_utm_source` exist, CRM mirrors them into client, lead, and
  attribution event payloads. The response returns `paidPayments` and legacy
  `payments` as paid-only counts, plus `paymentRecords` for all mirrored
  `bot_payments` rows.
- `GET /api/progress/{client_id}` - learning progress for CRM and bot.

`POST /api/progress` updates the learning record and client summary. High
retention risk or progress below 35% opens/reopens a curator alert; restored
activity resolves the same alert with employee and timestamp. Both endpoints
apply the authenticated user's client scope.

### Marketing

- `POST /api/events` - site, bot and mini app send `view`, `click`, `lead`, `checkout`, `paid`, `lesson.progress`.
- `GET /api/integrations` - owner/sales inbox for raw incoming events,
  connector health, event types, UTM sources, campaigns, referral codes,
  recent payload metadata, and Telegram outbox health with pending/sent/failed/
  cancelled delivery counts.
- `GET /api/marketing/attribution` - campaign to clicks, leads, payments, revenue.
- `GET /api/marketing/channels` - channel stats, spend, ROMI.
- `GET /api/marketing/yandex` - owner/sales Yandex Metrica readiness and CRM
  linkage report. Returns whether `CRM_YANDEX_METRICA_COUNTER_ID` and
  `CRM_YANDEX_METRICA_TOKEN` are configured, plus counts of clients/events that
  already carry `ymClientId` from the website bridge. When credentials are
  present, it also fetches official Yandex Metrica totals, traffic sources, and
  UTM campaigns for the configured `CRM_YANDEX_METRICA_DAYS` window.

The working local API returns campaign and channel aggregates from stored
marketing events, imported clients, invoices, and paid payments. Owner and
sales roles can read these marketing aggregates; curator and methodologist
roles cannot.
The website bridge sends `_ym_uid` as `ym_client_id`; `/api/site/leads` stores
it on the CRM client, lead, and marketing event so Yandex visits can later be
joined to CRM clients and payments.

### Tasks and Notifications

- `GET /api/tasks` - scoped task board.
- `POST /api/tasks` - create task manually or from AI; overdue/today tasks
  open a deterministic task alert.
- `PATCH /api/tasks/{id}` - update status; completing or rescheduling a task
  resolves its deterministic task alert.
- `GET /api/alerts?status=active|resolved|all&severity=&owner=&q=&sla=` -
  role-scoped alert queue and resolution history with server-side filters.
  `sla` accepts `ok`, `due_soon`, `breached`, or `met`; responses include
  `slaHours`, `ageHours`, `slaRemainingHours`, `slaStatus`,
  `escalationLevel`, `escalationOwner`, and `escalationAction`.
- `POST /api/alerts/{id}/resolve` - close a visible alert while preserving
  resolution, employee, timestamp, and audit history.
- `GET /api/notifications/outbox?status=pending|sent|failed|cancelled|all` -
  owner/sales queue for Telegram or webhook delivery.
- `POST /api/notifications/outbox/{id}/mark` - mark queued notification as
  `sent`, `failed`, or `cancelled`, with provider message id or error text.

Both endpoints apply role/client scoping. Resolving an alert records
`resolvedAt`, `resolvedBy`, and `resolution`; resolved alerts remain stored but
are excluded from the active queue.
Critical danger alerts and four-hour SLA alerts automatically create pending
Telegram notification records. If the alert resolves before delivery, the
pending notification is cancelled instead of deleted.

### Finance

- `GET /api/finance/report` - P&L, cash forecast, budget plan/fact, receivables, runway.
- `GET /api/finance/categories` - taxes, payroll, bot tokens, referral payouts, charity, fixed costs.
- `GET /api/budgets` - budget categories and hard limits.
- `PATCH /api/budgets/{id}` - owner/CFO updates limits.
- `POST /api/finance/check` - owner-only reserve check that opens or resolves
  the cash-reserve alert based on `reserveFloor`.

The working local `GET /api/finance/report` returns paid revenue, receivables,
overdue amount, P&L, cash forecast, budget plan/fact, and invoice receivables.
It is owner-only through `finance.read`; sales, curator, and methodologist do
not receive the finance report.
Charity/sadaqa reserve is calculated as 20% of paid revenue. Bot token cost is
not a revenue percentage; it is forecast from active/current participant count
using the Sonnet 4.6 monthly model, with env overrides
`CRM_USD_RUB_RATE` and `CRM_SONNET_NORMAL_USD_PER_100_PARTICIPANTS`.
The working local budget API is owner-only: `GET /api/budgets` returns stored
budget categories and `PATCH /api/budgets/{id}` updates `limitPct`,
`hardLimitPct`, `category`, or `owner` while writing an audit record.

### Referrals and Barakah

- `GET /api/referrals/summary` - CRM totals: invited people, paid people, revenue, payouts, charity, good deeds.
- `GET /api/referrals/{client_id}` - client referral card and invited clients.
- `GET /api/referrals/me` - Mini App personal contribution: my code, invited people, charity, good deeds, payout.
- `POST /api/referrals/share-event` - Mini App or site logs a share/click of referral link.
- `POST /api/referrals/recalculate` - rebuild referral ledger from payments and clients.

The working local API calculates referral cards from `clients.referredBy`,
`clients.referralCode`, paid payments, Quran pages, and good-deed counters.
Owner/sales can read the overall summary. A scoped client card and `/me` are
available through `clients.read` for CRM and the future Mini App. Share events
are accepted without a CRM session so site and Mini App buttons can log
referral distribution.

### AI

- `POST /api/ai/recommendation`

When `create` is `true`, the endpoint creates the task, alert, and audit record
server-side after applying role scoping.

Request:

```json
{
  "screen": "finance",
  "role": "owner",
  "client_id": 770000007,
  "action": "collect_debt",
  "create": true,
  "context": {
    "finance": {},
    "marketing": {},
    "tasks": [],
    "alerts": []
  }
}
```

Response:

```json
{
  "priority": "high",
  "recommendation": "Collect overdue payment before increasing ad spend.",
  "next_action": "Create a sales task today.",
  "message_draft": "Ассаляму алейкум...",
  "create_task": {
    "title": "Дожать оплату",
    "assignee_role": "sales",
    "due": "today"
  },
  "task": {},
  "alert": {},
  "audit": {},
  "created": true,
  "confidence": 0.87
}
```

## Integration Order

1. PostgreSQL schema.
2. CRM API.
3. ЮKassa webhook.
4. Telegram bot event bridge.
5. Mini App progress bridge.
6. Site UTM and lead forms.
7. Referral/Barakah widget in CRM and Mini App.
8. AI recommendation endpoint.

## Website Lead Flow

Root website `crm-bridge.js` sends:

- page views and clicks to `POST /api/events`;
- Telegram/payment/diagnostic CTA intent to `POST /api/site/leads`;
- form submissions to `POST /api/site/leads`.
- `program`, `offer`, clicked `button`, `page`, `pageTitle`,
  `websiteClientId`, UTM parameters and `ref` with each website lead.

Current public Telegram bot handle for site CTAs is `@iqbaraka_bot`.

The first CTA creates an anonymous website lead. Later contact data updates the
same CRM record by `websiteClientId`. This preserves first-touch UTM and referral
attribution before Telegram and payment integrations are connected.

Local and production readiness can be checked with:

```bash
ACTIVE/crm/scripts/smoke-site-routing.sh
python3 ACTIVE/crm/scripts/smoke-site-lead.py
```

The lead smoke verifies the immediate `POST /api/site/leads` response,
persisted CRM state, and integrations inbox: client, marketing event, raw
integration event, and sales task.

Every `POST /api/events` call is also stored in the integration inbox before it
is normalized into marketing events. This gives the team a debugging screen for
the question: "did the site, bot, Mini App, payment provider, or AI service
actually send anything to CRM?"
