# Decision Log

## D-171: Integration webhooks fail closed when production verification is absent

Date: 2026-07-31

Decision: Keep ordinary CRM readiness available while exposing safe integration
warnings, but reject production YooKassa webhook intake until its dedicated
webhook secret is configured.

Reason: A missing webhook secret turns an anonymous payment callback into an
unverified state-changing input. Failing only that integration preserves the
owner cabinet and diagnostics while preventing unverified payment updates.

## D-172: Escape CRM data at the final HTML boundary

Date: 2026-07-31

Decision: Escape client-derived values in the existing AI client panel at the
last HTML interpolation boundary and cover the bindings with a static test.

Reason: CRM names, statuses, curator labels, identifiers, and generated text
are data, not trusted markup. A focused final-boundary fix closes the exposed
rendering risk without changing the client model or frontend architecture.

## D-173: Verify direct YooKassa webhooks through the provider API

Date: 2026-08-08

Decision: Verify the payment ID received from YooKassa by fetching the current
payment from the YooKassa API with `CRM_YOOKASSA_SHOP_ID` and
`CRM_YOOKASSA_SECRET_KEY`; do not require a custom `X-Webhook-Secret` header.

Reason: YooKassa documentation defines webhook setup and authenticity checks by
current provider status or sender IP, not by the CRM-specific header. Rechecking
the provider object prevents forged status/amount data while keeping direct
YooKassa delivery compatible.

## D-167: AI sales Telegram sending starts as a CRM outbox queue

Date: 2026-07-15

Decision: Let `AI-продажник` put approved sales drafts into the existing
`notification_outbox` with `channel: telegram` and `status: pending`, instead
of calling Telegram directly from the CRM frontend or changing the Telegram
bot in this slice.

Reason: The owner wants the CRM AI seller to write in Telegram, but the safe
production boundary is command-and-queue first: CRM prepares the message,
checks that the client has a Telegram ID, records one deduplicated pending
outbox row, and leaves actual delivery to the Telegram bridge/bot. This avoids
exposing bot tokens in the browser, avoids accidental duplicate sends, keeps
role control inside CRM, and reuses the existing delivery status workflow.

## D-166: AI sales writer drafts inside CRM before any auto-send

Date: 2026-07-15

Decision: Add `AI-продажник` to the existing `Продажи` screen as a CRM-side
draft writer that prepares copyable messages on command, rather than changing
the Telegram bot or sending messages automatically.

Reason: The owner needs a sales assistant that writes quickly, but real
outbound messaging must stay controlled by a human until permissions,
delivery channel, rate limits, and compliance are explicitly designed. Keeping
the first slice inside CRM reuses existing sales pipeline, client-risk, and
opinion-leader data, avoids a new backend entity, and keeps copied text free
of contacts, cookies, tokens, payment links, provider payloads, credentials,
and private client data.

## D-164: Opinion leaders need a separate CRM tab

Date: 2026-07-14

Decision: Add a `Лидеры мнений` CRM tab that derives partner rows from
existing client referral fields and shows each leader's Telegram
`start=ref_...` link, invited count, paid count, revenue, payout, status, and
next owner action.

Reason: The owner needs to manage audience partners separately from ordinary
students and from payout accounting. Keeping the slice in CRM frontend data
avoids touching the Telegram bot, Mini App, or referral backend contract while
still making the bot-issued ref link visible and actionable for sales.

## D-165: Opinion leader rows should become CRM tasks

Date: 2026-07-14

Decision: Extend the `Лидеры мнений` tab with `Создать задачи по лидерам`,
creating dated CRM tasks through the existing `/api/tasks` path with stable
`influence-leader-activation-*` duplicate protection.

Reason: A ref link is not enough for execution. The owner needs every partner
row to turn into accountable work: issue the link and agree the first warm-up,
push invited leads through diagnostics/payment, or verify payout and request a
new warm-up. Keeping this inside the existing task system avoids a new backend
entity and stores only safe task metadata without bot tokens, contacts,
payment links, provider payloads, cookies, or private client data.

## D-163: Client list must show when a lead entered CRM

Date: 2026-07-13

Decision: Show a `Вход` column in the existing `Клиенты` table and persist new
website lead timestamps as `createdAt` plus `created`, rather than adding a new
client screen or requiring the owner to open Client 360.

Reason: The owner needs to see lead freshness directly in the working list.
Using the existing client/lead timestamps keeps the change small, preserves
legacy rows, and avoids fabricating time for older date-only records.

## D-161: Marketing action queue should become executable tasks

Date: 2026-07-06

Decision: Extend the existing `Marketing action owner` workflow with
`Создать marketing tasks`, creating dated execution tasks through the current
`/api/tasks` path instead of adding another marketing report, endpoint, or
neighboring queue.

Reason: The owner already has a practical marketing handoff that says what to
scale, pause, repair, or hand to sales. The missing workflow was execution:
who now owns the row in CRM and how repeated owner clicks avoid duplicate open
work. Keeping this inside `Маркетинг` reuses the task command center, stores
only safe task metadata, and uses stable `marketing-action-*` duplicate
protection without persisting UTM links, tokens, provider payloads, cookies,
private contacts, or secrets.

## D-156: Referral payout rows should become tasks

Date: 2026-07-06

Decision: Extend the existing `Referral payout owner` Barakah panel with
`Создать задачи payout`, creating payout-review and invited-without-payment
follow-up tasks through the current `/api/tasks` path.

Reason: The CRM already had a referral payout queue and owner-only referrals
accountability API. The missing owner workflow was execution: who must verify
payout/sadaqa and who must follow up invited students without payment. Keeping
this inside `Баракат` avoids another report wrapper or endpoint, reuses the
task command center, and stores only safe aggregate fields with stable
`referral-payout-review-*` duplicate protection.

## D-155: Owner home navigation and cards must be actionable

Date: 2026-07-06

Decision: Keep the owner home navigation to the primary work tabs and put
numbers/actions inside the first-screen cockpit cards instead of showing
symbol badges, role badges, counters, or technical markers in navigation.

Reason: The owner should understand the first screen in ten seconds: what
needs attention, where the money is, which clients need movement, what the
team/tasks situation is, and what to do next. Navigation therefore stays calm:
`Главная`, `Клиенты`, `Продажи`, `Финансы`, `Команда`, `Задачи`, and
`Отчёты`. The actionable layer uses existing routes only, with direct links
such as `Проверить оплаты`, `Открыть follow-up`, `Посмотреть нагрузку`,
`Разобрать задачи`, and `Посмотреть риски`. No backend endpoints, new modules,
or product architecture changes are required.

## D-152: Owner home must read like a management cockpit

Date: 2026-07-06

Decision: Keep internal daily-pulse QA/evidence panels out of the owner home
screen and translate technical helper words into owner-facing Russian copy
before display or copy export.

Reason: The first CRM screen is the owner's daily operating cockpit, not an
engineering evidence log. QA and evidence helpers remain useful for tooling
and report surfaces, but Главная should answer what to decide, who to ask, and
what result to record today. The visible and copied home text therefore uses
phrases such as `Фокус дня`, `ожидаемый итог`, `Обзор собственника скопирован`,
and `Раздел CRM`, while avoiding raw helper language like `proof`, `SLA`,
`owner_today`, `smoke`, `Browser/click QA`, selectors, provider payloads,
cookies, tokens, credentials, payment links, access links, contacts, and
private client data.

## D-150: Jarvas copy proof belongs in the shared smoke

Date: 2026-07-06

Decision: Extend the existing `scripts/smoke-copy-buttons.js` browser/click
smoke to cover `AI follow-up owner` inside `Джарвас` instead of adding a new
QA script, report wrapper, or neighboring endpoint.

Reason: The Jarvas handoff is already part of the owner-visible AI control
center, and recent runs left browser/click proof as the open practical blocker.
Keeping this in the shared smoke reuses the same local login, route navigation,
click, visible confirmation, and no-secrets reporting path as other owner copy
controls. The copied/checkable surface stays limited to safe task title,
source, action type, status, assignee, owner action, and proof requirement,
with no contacts, access links, payment links, provider payloads, prompts,
cookies, tokens, credentials, or private client data.

## D-146: Owner cockpit dashboard must combine the main owner controls

Date: 2026-07-05

Decision: Upgrade the existing first-screen `Owner cockpit launch` into
`Owner cockpit dashboard` by adding a compact cockpit block for digest, money,
clients, marketing, team, alerts, and proof gaps above the launch queue.

Reason: The owner needs the first screen to answer "what is happening and what
do I do today" without opening seven modules. Reusing the existing digest,
finance, client follow-up, marketing action, role load, alert SLA, and
owner_today proof helpers keeps the cockpit tied to already-tested CRM
workflows and avoids another endpoint or report wrapper. The copied text stays
safe: area, value, owner action, proof requirement, and source helper only,
without contacts, access links, payment links, provider payloads, cookies,
tokens, credentials, or private client data.

## D-144: First owner screen must launch from existing queues

Date: 2026-07-05

Decision: Add `Owner cockpit launch` to the existing owner home screen by
composing the current money, client follow-up, owner_today, proof, team,
marketing, and alert queues, rather than adding a new report wrapper,
neighboring endpoint, or separate dashboard.

Reason: The owner needs the first screen to say what to do next before opening
individual modules. Reusing existing queue helpers keeps the cockpit grounded
in already-tested CRM workflows and avoids a new backend schema. The copied
launch handoff includes only area, title, signal, owner action, proof
requirement, and source helper, while omitting contacts, access links, payment
links, provider payloads, cookies, tokens, credentials, and private client
data.

## D-142: Task accountability must expose proof closure

Date: 2026-07-04

Decision: Extend the existing owner-only
`GET /api/admin/tasks/accountability` response with a `proofClosure` section
and explicit next check for closed tasks that still have no result.

Reason: Closed/no-result tasks are already counted, but the owner needs the API
to make this a direct proof-review action instead of a hidden total. Keeping it
inside the current task accountability endpoint avoids another wrapper or
neighboring endpoint and returns only safe task metadata without contacts,
access links, credential material, provider payloads, tokens, cookies, payment
links, or private client data.

## D-141: Owner digest should export the recommendation-to-proof loop

Date: 2026-07-04

Decision: Add `Owner digest export` to the existing Reports screen so the
owner can copy one summary of what CRM proposed, what became `owner_today`
tasks, what closed with proof, and what must be finished tomorrow.

Reason: The Reports workflow now creates owner tasks and the Tasks workflow can
close them with proof, but the owner still needs a portable daily digest for
strategy chat, team follow-up, and tomorrow's plan. Keeping it inside Reports
reuses the existing `План на сегодня owner`, `owner_today` task metadata,
proof/result fields, and task focus action instead of adding another endpoint
or wrapper. The copied digest includes only operational owner, action, status,
proof requirement/result, due date, and source text while omitting contacts,
access links, provider payloads, cookies, tokens, payment links, and private
client data.

## D-140: Critical auto tasks need a batch owner action

Date: 2026-07-04

Decision: Extend the existing `Автозадачи` block on the `Задачи` screen with a
copyable `critical handoff` and one-click `Создать критичное` batch action
instead of adding another Reports wrapper, endpoint, or neighboring task
dashboard.

Reason: The command-center already derives red suggestions for unpaid clients,
retention-risk students, and new leads, but the owner still had to click each
row individually to turn them into work. Keeping the batch action inside the
existing Tasks workflow closes a real execution gap with the current task
persistence, dedupe-by-`autoKey`, and today's task focus while copying only
task title, assignee, due date, client label, and reason without contacts,
access links, cookies, tokens, provider payloads, or private client data.

## D-139: SLA alerts need a copyable owner handoff

Date: 2026-07-04

Decision: Add `SLA handoff owner` inside the existing `Уведомления` screen
instead of creating another Reports wrapper, endpoint, or neighboring alert
dashboard.

Reason: The notification center already computes SLA and escalation owner
state, but the owner needs a short operational handoff for whom to ask first
when alerts are breached, due soon, or executive. Keeping it in the existing
alert workflow turns current CRM state into a no-secrets copyable action list
while omitting contacts, access links, provider payloads, cookies, tokens, and
private client data.

## D-138: Connector diagnostics click proof belongs in the shared smoke

Date: 2026-07-04

Decision: Extend `scripts/smoke-copy-buttons.js` to click
`Connector diagnostics owner` through `data-copy-integration-connectors`
instead of adding a separate one-off browser command.

Reason: The connector proof-gate workflow is now an owner operating control,
but this sandbox cannot run Playwright and production DNS is currently
unreliable. Putting the selector in the existing repeatable local smoke keeps
future browser/click proof on the same login, navigation, click, visible
confirmation, and no-secrets reporting path used by other owner copy controls,
without adding another report wrapper or new endpoint.

## D-136: Owner today proof needs a direct task focus

Date: 2026-07-04

Decision: Add a direct `Показать owner_today` focus action to the existing
`Proof закрытия owner` block and keep created Reports tasks inside the
`owner-today` task filter.

Reason: The Reports-to-tasks workflow should not make the owner hunt through
all open tasks after creating or closing today's recommendations. Reusing the
existing Tasks filters and `owner_today` metadata keeps the loop in the same
surface, avoids another wrapper or endpoint, and shows only operational task
state without contacts, access links, provider payloads, credentials, tokens,
cookies, payment links, or private client data.

## D-135: AI accountability should track owner today proof

Date: 2026-07-04

Decision: Extend the existing owner-only `GET /api/admin/ai/accountability`
response with an `ownerToday` section for tasks created from
`План на сегодня owner`.

Reason: Reports-created tasks are now the execution bridge from recommendation
to action, but the owner needs backend diagnostics to show whether those tasks
ended in proof/result. Extending the current AI accountability endpoint keeps
the signal in the owner-only admin surface that already tracks AI-created
work, avoids another endpoint/report wrapper, and returns only safe aggregate
and task metadata without contacts, access links, provider payloads,
credentials, tokens, cookies, prompts, payment links, or private client data.

## D-134: Owner today tasks must close with proof

Date: 2026-07-04

Decision: Add a `Proof закрытия owner` workflow on the existing `Задачи`
screen so tasks created from `План на сегодня owner` can be closed with a
result and `done` status from the same task surface.

Reason: The owner workflow should not stop at creating tasks from AI/reports.
The CRM needs the loop to end in a fact: what proof was recorded, who owned the
work, and whether the task is actually closed. Reusing existing task PATCH
persistence and task result/status fields avoids a new endpoint, keeps audit
behavior compatible with current task mechanics, and stores only safe
operational text from the report action/proof context without contacts,
credentials, access links, provider payloads, tokens, cookies, or private
client data.

## D-133: Reports actions should create today's tasks

Date: 2026-07-03

Decision: Add `Создать задачи на сегодня` to `План на сегодня owner` so the
Reports recommendation queue can become CRM tasks immediately.

Reason: The owner needs the CRM to move from insight to execution without
copying text into a separate workflow. Reusing existing `/tasks` persistence,
task board filters, AI follow-up metadata, and audit behavior avoids a new
endpoint while still creating manageable work. Stable `autoKey` values prevent
open duplicate tasks on repeated clicks, and the created task payload keeps
only safe operational fields: title, assignee, due date, source, proof, owner
action, and aggregate context without contacts, access links, provider
payloads, tokens, cookies, passwords, or private client data.

## D-132: Reports should start with today's owner action

Date: 2026-07-03

Decision: Add `План на сегодня owner` at the top of the existing Reports
screen as a copyable current-action queue.

Reason: Reports already contain many useful owner packets, AI slices, QA
blocks, and weekly review artifacts, but the owner needs one first visible
answer to "what do I do today?" Keeping the slice in Reports reuses the
existing risk digest, follow-up, AI-created tasks, and weekly summary instead
of adding another endpoint or wrapper. The copied text stays operational:
decision, responsible person, action, proof, and source, while omitting
contacts, access links, provider payloads, tokens, cookies, passwords, and
private client data.

## D-131: Copy-button QA should be repeatable and local-first

Date: 2026-07-03

Decision: Add a focused browser smoke script for owner copy controls instead of
keeping copy-button QA as a one-off manual Playwright command.

Reason: Marketing launch and role-load handoffs are operational owner controls,
so the CRM needs repeatable click proof that the buttons are wired and the
visible confirmation text appears after copy. Running the smoke against a
temporary local CRM avoids requiring production owner cookies, keeps production
credentials out of automation logs, and still exercises the real frontend,
auth flow, navigation, click handlers, and status rendering.

## D-130: Team accountability API should expose role-level load

Date: 2026-07-03

Decision: Extend the existing owner-only `GET /api/admin/team/accountability`
response with a safe `roleLoad` section aligned with `Role load owner`.

Reason: The Team screen already has the role/workload handoff in the frontend,
but authenticated owner proof and API-level diagnostics need the same
role-centric signal without adding a new endpoint. Extending the existing team
accountability surface avoids another admin route, reuses the same users,
clients, tasks, alerts, and role-route coverage model, and keeps contacts,
invite/reset links, cookies, access links, provider payloads, passwords,
tokens, and credential material out of the payload.

## D-129: Team roles need workload/access handoff

Date: 2026-07-03

Decision: Add `Role load owner` directly to the existing `Команда` screen as a
copyable role/workload handoff.

Reason: `Team review owner` already shows which people need attention by
tasks, payments, and learning. The owner also needs a role-level view before
changing access: which CRM role has work but no active user, which role is
overloaded, where external/unmapped work exists, and where owner access should
be minimized. Keeping this inside `Команда` reuses existing clients, tasks,
alerts, users, role routes, and Team review signals, avoids another Reports
wrapper, and keeps contacts, access links, invite/reset links, cookies,
tokens, provider payloads, and credential material out of copied text.

## D-128: Marketing needs a short launch plan

Date: 2026-07-03

Decision: Add `Marketing launch owner` directly to the existing `Маркетинг`
screen as a copyable 24-hour launch plan.

Reason: `Marketing action owner` already says what to scale, fix, pause, or
test. The owner also needs the next operational artifact: a launch handoff
with channel, offer, owner, budget gate, proof, and UTM link. Keeping it
inside the Marketing screen avoids another report wrapper or endpoint, reuses
existing marketing events, UTM builder, channel ranking, and Yandex Metrica
aggregates, and keeps tokens, provider payloads, private contacts, cookies,
keys, access links, and secrets out of copied text.

## D-127: Client 360 needs a safe handoff note

Date: 2026-07-03

Decision: Add `Передача клиента owner` directly inside the existing Client 360
drawer as a copyable handoff for the opened client.

Reason: The Clients screen already has a cross-client `Клиентский follow-up
owner` queue. The next practical owner workflow is the moment after opening one
client: the owner must hand a specific action to curator or sales with risk,
metric, source, and proof requirement. Keeping it inside Client 360 avoids a
duplicate follow-up wrapper or new endpoint and keeps contacts, payment URLs,
access links, provider payloads, tokens, cookies, and private client data out
of copied text.

## D-126: Finance needs a daily money-focus queue

Date: 2026-07-03

Decision: Add `Денежный фокус owner` directly to the existing `Финансы`
screen as a copyable daily decision queue above payment control and
reconciliation.

Reason: `Контроль оплат owner` and `Сверка оплат owner` expose the detailed
payment risks, but the owner also needs one prioritized money agenda for the
day: reserve gap, paid-client/open-payment conflicts, red payment queue,
missing links, reconciliation gaps, YooKassa status-sync focus, and budget
overspend. Keeping it in the Finance screen avoids another report wrapper or
neighboring endpoint, reuses existing safe signals, and keeps payment links,
provider payloads, keys, tokens, owner cookies, credentials, and private client
data out of copied text.

## D-119: Team review belongs on the existing Team screen

Date: 2026-07-03

Decision: Add `Team review owner` directly to the existing `Команда` screen as
a copyable owner review queue for overdue tasks, missing task results,
payment-risk clients, learning-risk clients, and open alerts.

Reason: The owner already has a backend `GET /api/admin/team/accountability`
contour and many Reports wrappers. The practical workflow gap is that the
person-by-person review should be visible where team accountability is already
managed. Keeping it in the existing Team screen avoids another neighboring
endpoint or report block while preserving the no-secrets contract for contacts,
payment links, access links, provider payloads, credentials, and private client
data.

## D-118: Finance needs payment-event reconciliation in the existing screen

Date: 2026-07-03

Decision: Add `Сверка оплат owner` directly to the existing `Финансы` screen
as a copyable reconciliation queue for CRM payment rows, `invoice.created`
events, and paid marketing events.

Reason: The owner already has payment control and backend finance diagnostics,
but before trusting a money report the CRM should expose mismatches between
payments and events in the actual finance workflow. Keeping this in the
existing screen avoids another report wrapper or neighboring admin endpoint,
does not call YooKassa, and keeps payment links, provider payloads, keys,
credentials, and private client data out of copied text.

## D-116: Admin gate smoke needs targeted route checks

Date: 2026-07-03

Decision: Extend `scripts/smoke-admin-gates.py` with repeatable `--path` and
`--list-paths` options so an hourly run can verify one or more owner-only admin
routes plus `/api/ready` without running the whole admin-gate batch.

Reason: Full production batches have repeatedly been blocked by intermittent
DNS resolution from the sandbox, while direct single-route curl checks often
still pass. A targeted smoke keeps the no-secrets contract, avoids duplicate
ad-hoc scripts, and lets future deploy checks focus on the route that changed.

## D-113: Authenticated admin smoke must be explicit and redacted

Date: 2026-07-03

Decision: Extend `scripts/smoke-admin-gates.py` with an explicit
`--authenticated-owner` mode that reads an owner session cookie from
`CRM_OWNER_SESSION_COOKIE` or `--cookie-file`, sends it only to admin
diagnostic endpoints, and prints only redacted status/transport metadata plus
safe JSON key summaries.

Reason: Anonymous 401 gate checks are useful but do not prove that the owner's
closed diagnostic bodies are usable. The authenticated proof path must avoid
storing credentials, avoid logging cookie values, avoid printing private
response bodies, and fail when sensitive markers appear.

## D-110: Access session control needs a revoke action

Date: 2026-07-03

Decision: Add owner-only `POST /api/admin/access/sessions/revoke` so the owner
can revoke active CRM sessions for blocked users or one selected user, with an
audit fact and a guard against accidental current-owner revocation.

Reason: `GET /api/admin/access/sessions` already identifies stale blocked-user
sessions and duplicate access pressure, but the owner also needs a closing
action inside the access workflow. Keeping the action backend-only avoids a new
report wrapper and returns only safe user metadata plus counts, while omitting
session hashes, cookie values, and credential values.

## D-108: Learning progress needs an owner-only diagnostic

Date: 2026-07-02

Decision: Add `GET /api/admin/learning/progress` as an owner-only endpoint that
reports active students with missing progress records, high retention risk, low
progress, stale activity, overdue learning tasks, missing next learning tasks,
and next owner checks.

Reason: The owner needs a backend/API way to inspect whether paid and active
students are actually moving through the learning program before claiming
delivery readiness. Keeping it backend-only avoids another report wrapper and
returns safe learning metadata while omitting contacts, access links, payment
links, provider payloads, prompts, tokens, passwords, and credential material.

## D-107: Sales pipeline needs an owner-only diagnostic

Date: 2026-07-02

Decision: Add `GET /api/admin/sales/pipeline` as an owner-only endpoint that
reports non-paid lead and pipeline clients by stage, overdue/missing next-step
tasks, overdue payment pressure, open payment amount, missing attribution, and
next owner checks.

Reason: The owner needs a backend/API way to inspect whether site/bot leads are
turning into accountable sales follow-up before claiming production readiness.
Keeping it backend-only avoids another Reports wrapper and returns safe client
ids plus pipeline metadata while omitting contacts, payment links, provider
payloads, access links, credentials, and raw provider responses.

## D-105: Data quality needs an owner-only diagnostic

Date: 2026-07-02

Decision: Add `GET /api/admin/data/quality` as an owner-only endpoint that
reports duplicate client-name risk, clients without owners, orphan
payments/tasks/progress/leads/notifications, and open payment amount gaps.

Reason: The owner needs a practical readiness check before imports, syncs,
deploy verification, and weekly review. Keeping it backend/API-only avoids
another report wrapper and returns only aggregate quality metadata plus safe
internal ids, while omitting contacts, payment links, provider payloads,
credentials, secrets, and raw client records.

## D-104: Notification outbox needs owner accountability

Date: 2026-07-02

Decision: Add `GET /api/admin/notifications/accountability` as an owner-only
endpoint that reports Telegram outbox status counts, failed rows, stale pending
rows, attempts, age, safe alert ids, and next owner checks.

Reason: The integrations diagnostic already shows aggregate Telegram outbox
status, but the owner needs a concrete operational queue for failed and stale
notifications before claiming bridge readiness. Keeping it backend/API-only
avoids another frontend/report wrapper and keeps notification body text,
provider payloads, bot credentials, contacts, access links, and credential
material out of the response.

## D-103: Access summary must expose concrete risk rows

Date: 2026-07-02

Decision: Extend existing owner-only `GET /api/admin/access/summary` with safe
`riskRows` for pending invite/reset handoffs, extra active owner roles, blocked
users, and stale access-audit gaps.

Reason: The access API already exposes directory and role/permission facts, and
the session API covers active session pressure, but the owner also needs a
practical account-level queue for what to review next. Keeping it inside the
existing endpoint avoids another frontend/report wrapper and keeps
invitation/reset URLs, token values, passwords, secrets, and private credential
material out of the response.

## D-102: Access sessions need an owner-only control endpoint

Date: 2026-07-02

Decision: Add `GET /api/admin/access/sessions` as an owner-only endpoint that
reports active CRM sessions by role/user, expiring sessions, duplicate active
user sessions, blocked-user session risk, and next owner checks.

Reason: The access summary already covers accounts, invitations, resets, roles,
and permissions, but the owner also needs session-level control after password
resets, blocking, and production access reviews. The endpoint keeps session
token hashes, cookie values, invitation/reset URLs, passwords, tokens, and
credential material out of the response.

## D-101: Anonymous admin-gate proof needs a repeatable smoke

Date: 2026-07-02

Decision: Add `scripts/smoke-admin-gates.py` as a no-secrets production smoke
that checks `/api/ready` and verifies all owner-only admin diagnostics reject
anonymous access with HTTP 401, JSON `authentication_required`, and
`cache-control: no-store`.

Reason: Recent hourly slices added several owner-only diagnostics, but broader
production admin-gate verification kept failing intermittently on DNS. A
repeatable script turns the blocker into one auditable command for the next
stable network run without exposing owner credentials or pretending to prove
authenticated response bodies.

## D-100: AI accountability needs an owner-only API diagnostic

Date: 2026-07-02

Decision: Add `GET /api/admin/ai/accountability` as an owner-only endpoint that
reports AI-created tasks, source screens, action types, follow-up state,
overdue/no-result risk, recent AI audit facts, and next owner checks.

Reason: `Джарвас` already has a UI control center, but the production-readiness
chain needs a backend/API diagnostic that proves whether AI recommendations
become accountable tasks and audit facts. Keeping this backend-only avoids
another report wrapper and keeps prompts, contacts, payment links, provider
payloads, access links, and credential material out of the response.

## D-099: Task accountability needs an owner-only API diagnostic

Date: 2026-07-02

Decision: Add `GET /api/admin/tasks/accountability` as an owner-only endpoint
that reports overdue tasks, unassigned work, missing results, AI follow-up
without result, and closed tasks that still need a result fact.

Reason: The Tasks screen already has operational controls and reports already
have many QA wrappers. Hourly owner-tool work needs a backend/API diagnostic
that can be checked locally or later through authenticated production access,
without adding another frontend wrapper or exposing secrets, access links,
tokens, credential material, or private provider payloads.

## D-098: Collections pressure needs an owner-only API diagnostic

Date: 2026-07-02

Decision: Add `GET /api/admin/finance/collections` as an owner-only endpoint
that reports open receivables by overdue, YooKassa checkout status-sync,
missing payment-link, and follow-up risk with aggregate amounts and next owner
checks.

Reason: The Finance screen already has `Контроль оплат owner`, but hourly
production-readiness work also needs a safe backend/API surface that can be
checked locally or later through authenticated production access. The endpoint
keeps payment links, provider payloads, credential material, and raw provider
responses out of the JSON while giving the owner a practical collections queue.

## D-097: Access hygiene needs an owner-only API diagnostic

Date: 2026-07-02

Decision: Add `GET /api/admin/access/summary` as an owner-only endpoint that
reports the safe user directory, pending invite/reset handoffs, recent access
audits, and next owner checks without exposing invitation URLs, reset URLs,
passwords, tokens, or private credential details.

Reason: `Доступы` already has owner review and handoff workflows in the UI,
but hourly production-readiness work also needs a safe API surface that can be
checked locally or later through authenticated production access. This closes a
real access/roles workflow gap without adding another report wrapper or
changing frontend assets.

## D-096: Static asset parity is an owner-only admin diagnostic

Date: 2026-07-01

Decision: Add `GET /api/admin/static/assets` as an owner-only endpoint that
summarizes the JS/CSS assets referenced by `index.html`, file existence,
SHA-256 digests, and canonical equality for versioned `app.*.js` /
`styles.*.css` bundles.

Reason: The hourly CRM work now depends on physical cache-proof asset
filenames. The owner needs a no-secrets API diagnostic that can verify package
readiness and local/live asset expectations without reading source files,
exposing environment variables, or adding another frontend report wrapper.

## D-095: Access handoff belongs in the Access workflow

Date: 2026-07-01

Decision: Add `Передача доступов owner` directly to `Доступы` as a copyable
onboarding/offboarding handoff for employee status, role, first-login proof,
blocked-user cleanup, and the next owner action.

Reason: `Ревизия доступов owner` answers whether access state is healthy, but
the owner also needs the operational handoff for what to do with each employee
today. Keeping it in `Доступы` lets rows reuse existing employee setup actions
and keeps invitations, reset links, passwords, tokens, secrets, and private
credential details out of copied text and product history.

## D-094: Client follow-up belongs in the Clients workflow

Date: 2026-07-01

Decision: Add `Клиентский follow-up owner` directly to `Клиенты` as a copyable
filtered queue for payment risk, open client tasks, stale or missing-result
task pressure, and learning-progress risk.

Reason: Recent hourly slices already produced multiple reports and QA wrappers,
and the latest practical slices covered access and finance. The owner now needs
a daily client-base workflow that opens Client 360 and assigns the next proof
fact without duplicating the reports layer or exposing secrets, payment keys,
access links, or private credential details.

## D-093: Payment control belongs in Finance

Date: 2026-07-01

Decision: Add `Контроль оплат owner` directly to `Финансы` as a copyable
owner/sales queue for open invoices, overdue payment pressure, YooKassa
checkout reconciliation, and missing payment links.

Reason: Recent hourly work already created multiple reports and QA wrappers.
The owner needs a daily operational money workflow where unpaid invoices are
sorted by action and can lead immediately to invoice creation or YooKassa
status checks, while payment keys, secrets, and private payment details stay
out of copied text and product history.

## D-092: Access review is an owner workflow, not a report wrapper

Date: 2026-07-01

Decision: Add `Ревизия доступов owner` directly to `Доступы` as a copyable
role/access control surface that summarizes active accounts, owner-role
pressure, blocked users, latest account creation proof, and the next owner
action.

Reason: Recent hourly slices already produced multiple owner report wrappers.
The owner now needs a practical daily control for who can enter the CRM and
which roles should be checked before issuing or revoking access, while keeping
passwords, invitation links, reset links, secrets, and private credential
details out of copied text and product history.

## D-091: Hourly automation must bump physical frontend asset filenames

Date: 2026-07-01

Decision: When hourly CRM work changes frontend assets, the automation must
create a new physical asset pair such as `app.owner-qa-YYYYMMDDx.js` and
`styles.owner-qa-YYYYMMDDx.css`, update `index.html` and frontend tests, and
verify live markers after deployment.

Reason: The hourly automation was doing real CRM work, but repeated reuse of
the same physical `owner-qa-20260630o` filename let production serve a stale
object while local code already contained newer owner review markers. A fresh
physical filename per deployed frontend bundle makes live/local parity
auditable and prevents the automation from repeating report slices without
shipping them to the owner cockpit.

## D-089: Audit freshness is an owner proof layer

Date: 2026-07-01

Decision: Add `Свежесть аудита owner` to `Отчёты` as an aggregate proof layer
over the existing audit log, separate from task movement and browser/click QA.

Reason: The owner needs to know whether CRM actions are fresh enough to trust
weekly reports and QA handoffs. Showing aggregate audit windows gives that
management signal without exposing private audit payloads or falsely treating
static checks as browser evidence.

## D-088: Product-history event ids stay unique and append-auditable

Date: 2026-07-01

Decision: Preserve each existing product-history event as an auditable record,
but repair accidental duplicate ids immediately and record the repair as its
own maintenance event.

Reason: `events.jsonl` is the machine-readable source for the future AI
router. Duplicate ids break regression checks and make related-event links
ambiguous, so the safer owner-tool behavior is to keep the event content,
assign the duplicate record a free id, and leave a visible maintenance trail.

## D-087: Production cache busting uses physical asset filenames

Date: 2026-06-30

Decision: Point `index.html` to versioned static filenames for the current CRM
bundle (`app.owner-qa-20260630o.js` and
`styles.owner-qa-20260630o.css`) and keep tests proving those files match the
canonical `app.js` / `styles.css`.

Reason: The production domain served fresh HTML with the `owner-qa-20260630n`
query string, but Cloudflare/Amvera still returned a cached physical `/app.js`
that did not contain `Пульс недели owner`. Changing the actual filename gives
the browser and edge cache a new object instead of relying on query-string
cache busting.

## D-086: Durable QA proof should be separate from session evidence

Date: 2026-06-30

Decision: Add `QA baseline owner` before `QA покрытие owner` in `Отчёты`,
using already verified Chrome DOM evidence as a stable owner baseline while
keeping session-only copy statuses and open runner gaps in separate blocks.

Reason: `QA покрытие owner` is useful only inside the current session because
its evidence resets on reload. The owner still needs a persistent answer to
what is already proven enough to trust as the management baseline, without
falsely marking new selectors as browser-verified.

## D-085: Owner QA needs an ordered closure plan

Date: 2026-06-30

Decision: Add `QA план owner` between `QA покрытие owner` and `QA долг owner`
in `Отчёты`, deriving the next QA steps from the open QA-debt rows and ordering
them Tasks first, then Integrations, then the remaining contours.

Reason: A coverage ledger and a debt list tell the owner what is proven and
what remains open, but they do not say what to do first. The owner needs a
short copyable sequence for the next browser/click run without turning a plan
into a false browser-pass claim.

## D-084: QA coverage should be separate from QA debt

Date: 2026-06-30

Decision: Add a `QA покрытие owner` block next to `QA долг owner` in
`Отчёты`, using existing copy-status evidence to show which owner contours are
already confirmed in the current session and where the first remaining gap
still sits.

Reason: The owner needs two different controls: one list of unresolved
browser/click work, and one compact ledger of what is already proven enough to
reuse as the baseline for the next weekly review or QA handoff.

## D-083: Task browser QA debt belongs in owner reports

Date: 2026-06-30

Decision: Extend `QA долг owner` in `Отчёты` with task-specific copy controls
for `Контроль ответственности задач`, `QA задач`, and `QA отчёт задач`.

Reason: The Tasks screen is a core owner cockpit surface. When the browser
runner is unavailable, the owner still needs a single report that names the
exact task selectors, expected visible evidence, current session status, and
next QA action instead of hiding task QA behind separate task panels.

## D-082: Integration no-edit boundary is a first-class owner control

Date: 2026-06-30

Decision: Add `Integration boundary owner` to `Интеграции` and include its
copy selector in `QA долг owner`.

Reason: Site, Bot, Mini App, and Presentations are active external directions,
but the CRM owner cockpit must make the boundary explicit: Codex can verify CRM
contracts and evidence, while external-zone edits or claims require explicit
owner direction.

## D-081: Browser QA debt is visible in reports

Date: 2026-06-30

Decision: Add a copyable `QA долг owner` block to `Отчёты` that lists the
remaining browser/click checks for owner dashboard, reports, and integrations
copy controls.

Reason: Some checks still depend on a stable browser runner. The owner should
see exactly which selectors need real click evidence, what visible proof should
appear, and which checks are still open instead of treating static tests as
browser-pass evidence.

## D-080: Owner risk digest sits in reports

Date: 2026-06-30

Decision: Add a copyable `Риск-дайджест owner` to `Отчёты` that combines weekly
summary, alerts/SLA, finance reserve, marketing attribution, and integration QA
into one short owner risk queue.

Reason: The weekly review chain already shows full reports, but the owner also
needs a compact pre-review list of what to check first, what evidence proves it,
and when the next fact is due. Keeping it in CRM reports preserves the owner
cockpit boundary and avoids duplicating external Site/Bot/Mini App work.

## D-001: CRM as the operating center

Date: reconstructed from product work before 2026-06-15

Decision: The CRM is the central source of truth. Website, Telegram bot, Mini
App, YooKassa, analytics, and AI send or read events through one API.

Reason: Separate data stores would make attribution, finance, learning progress,
and team accountability inconsistent.

## D-002: Owner-first product

Date: reconstructed from product work before 2026-06-15

Decision: The primary dashboard is designed for the owner and answers four
questions first: where the money is, what is happening with clients, which tasks
are overdue, and what action should happen next.

Reason: The central business goal is control of money, clients, tasks, and
results without unnecessary complexity.

## D-003: Premium IQ Barakah visual language

Date: reconstructed from product work before 2026-06-15

Decision: Reuse the IQ Barakah brand direction: restrained cream, green and gold,
editorial typography, dense operational layouts, and responsive mobile views.

Reason: The CRM should feel like part of one ecosystem while remaining practical
for daily team work.

## D-004: Three learning levels

Date: reconstructed from product work before 2026-06-15

Decision: Use exactly three levels, displayed as I, II, and III.

Reason: This is easier to understand, segment, report, and integrate with the
learning journey.

## D-005: Local-first prototype, production-ready contract

Date: reconstructed from product work before 2026-06-15

Decision: Use a dependency-light Python server and SQLite for the working local
prototype, while maintaining a PostgreSQL schema and API contract for production.

Reason: This made the product interactive quickly without blocking the later
move to a scalable shared backend.

## D-006: AI must create accountable actions

Date: reconstructed from product work before 2026-06-15

Decision: AI recommendations should not stop at advice. They should be able to
draft a message, create a task, assign an owner, notify Telegram, and record the
result in an audit log, subject to permissions and approvals.

Reason: Advice creates value only when it becomes visible, owned execution.

## D-007: Product history is part of the product

Date: 2026-06-15

Decision: Maintain an append-only product memory in both human-readable Markdown
and machine-readable JSONL, with visual evidence for major UI milestones.

Reason: The founder wants a complete creation story and a reliable context stream
for an external AI router after the product is completed.

## D-008: Roles must be enforced by the server

Date: 2026-06-15

Decision: Replace the visual role switcher with authenticated users, expiring
server-side sessions, permission checks, row-level client scoping, financial
field redaction, and audit logging.

Reason: Hiding a menu is not security. A curator or methodologist must never
receive owner financial data in the browser response.

## D-009: One application contract, two storage modes

Date: 2026-06-15

Decision: Keep SQLite for zero-friction local development and activate
PostgreSQL automatically through `DATABASE_URL` in production, using the same
application API and portable backup format.

Reason: Local work remains fast while production gets durable shared storage.
The export/import format also provides a controlled migration path and
provider-independent disaster recovery.

## D-010: Production must fail closed

Date: 2026-06-15

Decision: Refuse production startup when PostgreSQL, a strong owner password, or
an HTTPS public URL is missing. Protect login with attempt limits and expose a
separate readiness endpoint for the hosting platform.

Reason: A visible but insecure CRM is worse than a failed deployment. Missing
security configuration must stop release before real client data is exposed.

## D-011: Access is managed inside the CRM

Date: 2026-06-16

Decision: Give only the owner the ability to create employee accounts, assign
roles, reset passwords, block/reactivate access, and revoke sessions from the
`Доступы` screen.

Reason: Team access must be an accountable operating workflow, not a manual
database operation. Immediate session revocation makes staff offboarding and
credential incidents controllable by the owner.

## D-012: Raw integration events stay visible

Date: 2026-06-16

Decision: Store every incoming `/api/events` and website lead signal in a raw
integration inbox before normalizing it into marketing attribution.

Reason: When real traffic, payments, bot events, and Mini App progress arrive,
the team needs to see whether an event reached CRM before diagnosing conversion,
source, or revenue attribution.

## D-013: Employee access uses one-time links

Date: 2026-06-16

Decision: Owner-generated employee invitations and password recovery should use
short-lived one-time links, with old employee sessions revoked when a reset link
is generated or a password is changed.

Reason: The owner needs to onboard and recover staff access without sharing
permanent passwords manually. One-time links keep the workflow simple now and
remain compatible with future Telegram or email delivery.

## D-014: AI actions are server-side objects

Date: 2026-06-16

Decision: AI recommendations should create tasks, alerts, and audit records
through the CRM API instead of only mutating browser state.

Reason: The team needs AI work to be accountable, scoped by role, visible to the
right employee, and durable across sessions before a real model provider is
connected.

## D-015: Payment webhooks update operational records

Date: 2026-06-16

Decision: YooKassa payment webhooks should update the payment ledger, client
status, marketing attribution, integration inbox, and audit log in one server
transaction.

Reason: A paid invoice is not only a finance event. It changes the client's
journey, channel ROI, cash visibility, and team follow-up priorities.

## D-016: Invoice creation starts inside CRM

Date: 2026-06-16

Decision: Owner and sales roles can create pending invoices from CRM before
real YooKassa checkout creation is connected.

Reason: The operating workflow needs an accountable invoice object now:
client, amount, due date, purpose, link, attribution, integration event, and
audit. The provider-specific checkout URL can be swapped in later.

## D-017: Alerts are resolved, not deleted

Date: 2026-06-18

Decision: Closing an alert records who resolved it, when, and with what result,
then removes it from the active queue without deleting the stored record.

Reason: Operational control requires proof that a risk was handled. Deleting an
alert loses accountability and makes later analysis impossible.

## D-018: Alert history uses the same role boundary as the active queue

Date: 2026-06-18

Decision: Active, resolved, filtered, and searched alert views all operate on
the same server-side role-scoped collection before any query filter is applied.

Reason: History is sensitive operational data. A filter must never become a way
for a curator or another restricted role to inspect clients or incidents outside
their normal scope.

## D-019: Source events own the alert lifecycle

Date: 2026-06-18

Decision: Payment and learning events create, reopen, and resolve deterministic
alerts instead of adding unrelated notification rows each time.

Reason: One operational risk needs one traceable lifecycle. Deterministic alert
identifiers prevent duplicates and preserve the full path from problem to
resolution.

## D-020: SLA is computed from alert timestamps

Date: 2026-06-18

Decision: The CRM computes SLA status from alert severity, creation time, and
resolution time instead of storing a manually maintained status.

Reason: Response discipline should reflect real elapsed time. Automatic SLA
calculation makes overdue risks visible without asking the team to update yet
another field.

## D-021: Task and cash alerts are deterministic operational controls

Date: 2026-06-18

Decision: Overdue tasks and low cash reserve use stable alert identifiers that
open and resolve as the source record changes.

Reason: Team discipline and cash safety should be monitored by the system, not
remembered manually. Stable alert identities make repeated checks idempotent and
keep the history readable.

## D-022: Telegram delivery starts with an outbox, not direct bot coupling

Date: 2026-06-18

Decision: CRM writes critical notifications into a durable outbox and exposes a
small delivery API instead of importing or editing bot code.

Reason: The CRM must remain the source of truth while the bot stays a separate
delivery channel. An outbox makes retries, failures, audit, and future workers
safe.

## D-023: Delivery health belongs in integrations

Date: 2026-06-18

Decision: The integrations screen shows outgoing Telegram outbox health next to
incoming events and connector status.

Reason: The owner and operators need one operational place to answer whether
signals enter the CRM and whether critical signals are leaving toward the team.
Keeping both directions visible reduces hidden failure states before the real
bot bridge is connected.

## D-024: Cash reserve is an action, not only a report

Date: 2026-06-18

Decision: The finance dashboard includes a reserve-check control that creates
or resolves the operational cash alert from the same screen where the owner
reviews P&L, budgets, and runway.

Reason: Financial discipline works when the decision point and the control are
together. A report that only describes cash is weaker than a control that turns
low reserve into a task-visible operational risk.

## D-025: SLA breach must name the escalation owner

Date: 2026-06-18

Decision: Alert responses include escalation level, owner, and action guidance,
and the notification center renders this beside the SLA status.

Reason: A red alert without an owner still depends on memory. The CRM should
make the next responsible person obvious before the team asks who is handling
the problem.

## D-026: Real mode must never auto-seed demo clients

Date: 2026-06-18

Decision: Demo bootstrap is controlled by `CRM_DEMO_BOOTSTRAP` and is disabled
by default in production. The frontend follows `/api/health.demoBootstrap`
instead of deciding locally to seed demo clients.

Reason: Once real clients are involved, an empty database is a valid and safer
state. Demo records must not mix with real people, payments, sources, or team
assignments.

## D-027: Website lead intake must create work, not only data

Date: 2026-06-18

Decision: A website lead creates a CRM client/source record, marketing event,
integration inbox item, audit entry, and a deterministic sales task.

Reason: A lead that only appears in analytics can be missed. The CRM should
turn every submitted contact into an accountable next action for sales.

## D-028: CTA clicks must survive external navigation

Date: 2026-06-18

Decision: The public site bridge sends enriched lead intents with beacon
delivery when a user clicks Telegram, WhatsApp, payment, diagnostic, or start
CTAs.

Reason: The highest-intent moment often happens right before the browser leaves
the page. CRM should capture that intent even if the user opens Telegram
immediately.

## D-029: Root site is the production website source

Date: 2026-06-18

Decision: Treat the repository root `index.html` and root `crm-bridge.js` as
the current website source for `https://iq-barakah.ru/`. `ACTIVE/site` can keep
legacy/static copies, but it is not the primary CRM integration source.

Reason: The user confirmed the live root site screenshot and logic are the
source of truth. Building CRM integration against the older `ACTIVE/site` page
caused the wrong local page to open and risked wiring analytics to the wrong
customer journey.

## D-030: Task status changes belong in the task queue

Date: 2026-06-27

Decision: The Tasks screen lets operators move a task between queue, in work,
and done directly from each task card using the existing server-side task API.

Reason: A management CRM must close the loop where the operator is already
looking. If the task list only reports work but cannot move work forward, the
team still needs another tool or chat message to execute.

## D-031: Task execution needs a visible audit trail

Date: 2026-06-27

Decision: Every task status movement should write a readable audit detail and
the Tasks screen should show recent task audit rows in a compact journal.

Reason: The owner must be able to see not only how many tasks exist, but who
moved work forward and what changed. This makes the CRM useful for team control
without opening developer logs or raw database rows.

## D-032: A completed task must carry a short result

Date: 2026-06-27

Decision: Task cards should let the team record a short result note, stored in
the task payload with author and timestamp, and surfaced in the task journal.

Reason: A status alone says "done", but management needs the operational
answer: what was done, what happened with the client, and what the next person
can rely on.

## D-033: Missing task results should be a first-class filter

Date: 2026-06-27

Decision: The Tasks screen should expose tasks without a result as a top-level
KPI filter, not as a hidden search condition.

Reason: The owner needs to catch silent execution gaps quickly. A task without
a result note is an accountability risk even when its status has changed.

## D-034: Task metrics must be scoped by responsible person

Date: 2026-06-27

Decision: The Tasks screen should let the owner select an assignee and make the
task KPI cards, list, and kanban reflect that selected scope.

Reason: On a planning call, the owner needs to ask "what is on this person's
plate?" without mentally filtering a full team list. Scoping the same KPI cards
by assignee turns the task board into a team-management tool.

## D-035: Team workload must show execution gaps, not only counts

Date: 2026-06-27

Decision: The task discipline panel should show per-assignee workload, overdue
items, missing results, and a direct focus action.

Reason: A raw task count can hide the real management problem. The owner needs
to see where work is late or undocumented and immediately drill into that
person's task queue.

## D-036: The task board should export the current planning view

Date: 2026-06-27

Decision: The Tasks screen should copy a plain-text day plan based on the
currently selected assignee and task filter.

Reason: Team coordination often happens in Telegram or a live planning call.
The CRM should turn the current operational view into a shareable plan without
manual rewriting.

## D-037: Task planning needs a separate due-window filter

Date: 2026-06-27

Decision: The Tasks screen should keep task type, responsible person, and due
window as separate filters that combine with each other.

Reason: The owner needs fast planning views such as "overdue tasks for one
curator" or "today's plan for sales" without losing the existing risk and
missing-result filters.

## D-038: Filtered task views must explain themselves

Date: 2026-06-27

Decision: The task board should show the active task type, due window,
responsible person, and visible count directly above the task list.

Reason: When a management screen has several filters, the owner should not have
to infer why the list changed. The CRM must make the current slice visible and
provide a direct reset path when filters hide all tasks.

## D-039: Global search must affect task operations

Date: 2026-06-27

Decision: The top CRM search field should filter task rows and kanban columns,
not only client lists.

Reason: In daily operations the owner searches by client, responsible person,
deadline, or result note. If the search field stays visually present on the
Tasks screen but does not affect tasks, the interface feels broken and slows
down team control.

## D-040: Task counters must reconcile visible and total work

Date: 2026-06-27

Decision: The task board should show visible task count against the full task
base, plus how many tasks are hidden by filters and search.

Reason: Menu counts can legitimately be higher than the visible task list after
filters are applied. Showing total and hidden work prevents the owner from
thinking tasks disappeared or buttons failed.

## D-041: Copied task plans must be self-explanatory

Date: 2026-06-28

Decision: The copied task plan should include the active task slice, total task
base, hidden count, due/assignee scope, and search state.

Reason: Team plans are often pasted into Telegram without the CRM screen. The
recipient needs to know whether the plan is all tasks, today's tasks, overdue
tasks, or a searched subset.

## D-042: Task management numbers must match the visible slice

Date: 2026-06-28

Decision: Task KPI cards, command-center counters, visible rows, and copied
plans should share the same searched, due-window, and assignee-scoped task base.

Reason: A management screen loses trust when the owner searches or scopes work
but the headline numbers still describe a different task population.

## D-043: Local bootstrap seeding must be idempotent

Date: 2026-06-28

Decision: CRM startup should skip existing bootstrap users by `user_id` and
login before inserting local owner/employee seed accounts.

Reason: A local working CRM database may already contain the owner. Restarting
the app must not fail on duplicate login rows, because that blocks QA,
development, and owner demos.

## D-044: Джарвас must be an accountable AI control center

Date: 2026-06-29

Decision: Джарвас should have an owner-visible CRM screen that shows AI data
sources, quick action levers, AI-created tasks, and AI audit rows.

Reason: AI recommendations are only useful when the owner can see what data fed
the recommendation, what task was created, who owns it, and whether the team
recorded a result.

## D-045: Weekly task exports should be grouped by execution horizon

Date: 2026-06-29

Decision: The copied weekly task plan should group open work into overdue,
today, tomorrow, week, later, and no-deadline buckets instead of sending one
flat list.

Reason: The owner forwards plans into Telegram and needs an execution agenda,
not only a dump of cards. Grouping by horizon makes weekly coordination faster
without opening the CRM screen.

## D-046: Tasks without movement must be visible as a separate owner risk

Date: 2026-06-28

Decision: The Tasks screen should expose a dedicated `Без движения` slice for
open work that has not been updated for 3 or more days, and show the same
movement status in task cards, copied plans, and assignee workload rows.

Reason: Overdue and missing-result filters do not catch work that looks alive
but has silently stalled. The owner needs a direct way to spot tasks that the
team stopped moving before they become deadline failures.

## D-047: Weekly task exports should group by assignee

Date: 2026-06-29

Decision: The weekly task export should preserve the current CRM task slice but
group copied work by assignee instead of deadline buckets.

Reason: The owner forwards weekly plans into Telegram and team chat. Grouping
by assignee makes delegation readable outside the CRM while keeping the same
filter and search context from the screen.

## D-048: AI-created tasks must keep management metadata in the task payload

Date: 2026-06-29

Decision: Every AI-created CRM task should persist its source screen, action
type, and current follow-up status in the task payload itself, and the same
follow-up status should update when the task gets a result or is marked done.

Reason: Owner reporting and follow-up control break when AI tasks only show a
title and assignee. The owner needs to answer which screen triggered the task,
what kind of AI action it was, and whether the team recorded a result or
actually closed the loop.

## D-049: AI-router history must fail on duplicate or broken event links

Date: 2026-06-29

Decision: The CRM test suite should validate `product-history/events.jsonl` for
JSONL parseability, unique event ids, required router fields, and
`related_event_ids` that point to existing events.

Reason: Product history is treated as a future AI-router input. Duplicate ids
or broken event links make the router context ambiguous and should fail before
another CRM slice is considered complete.

## D-050: Open tasks without owner, due date, or client are management gaps

Date: 2026-06-29

Decision: The Tasks screen should expose a dedicated `Гигиена` slice for open
tasks missing an assignee, due date, or client link, and carry the same gap
summary into task cards, copied plans, and workload rows.

Reason: A task without a responsible person, deadline, or client context cannot
be managed reliably even when it is not overdue. The owner needs to separate
these setup gaps from execution gaps such as missing results or stale movement.

## D-051: Missing task owners should be assignable from the hygiene card

Date: 2026-06-29

Decision: When a task is missing an assignee, the hygiene card should suggest a
recommended owner from task/client context and let the owner assign that person
in one click from the Tasks screen.

Reason: A hygiene warning is weaker than an immediate correction path. The
owner should be able to close the ownership gap while reviewing the queue,
without opening a separate edit flow or explaining the task again in chat.

## D-052: Missing task deadlines should be set from the hygiene card

Date: 2026-06-29

Decision: When a task is missing a due date, the hygiene card should suggest
the next deadline from task priority and client context, then let the owner set
that deadline in one click from the Tasks screen.

Reason: A task without a deadline stays invisible until it becomes stale or
overdue. The owner should be able to close the time-control gap while reviewing
the queue, without opening a separate edit flow or guessing the next date in
Telegram.

## D-053: Missing client links should only auto-suggest on clear evidence

Date: 2026-06-29

Decision: When a task is missing a client link, the hygiene card should offer a
one-click client binding only when the task title has a strong enough match to
an existing CRM client, optionally reinforced by assignee/stage signals.

Reason: The owner needs a fast way to close missing client context, but a weak
guess is worse than no guess because it can attach a task to the wrong student
or lead. The CRM should stay conservative and only auto-suggest when confidence
is high enough.

## D-054: Unsafe client guesses should become manual owner work

Date: 2026-06-29

Decision: When a hygiene task is missing a client link but the CRM cannot find a
safe client match, the Tasks screen and copied plans should explicitly mark it
for manual client verification instead of fabricating a one-click suggestion.

Reason: The owner still needs a next action for every hygiene gap, but wrong
client binding corrupts task context. Manual verification is the right fallback
when the evidence is too weak for automation.

## D-055: Hygiene cleanup needs a prioritized owner review queue

Date: 2026-06-29

Decision: The Tasks screen should group unresolved hygiene tasks into a
dedicated owner review block and copied export, sorted by operational risk and
showing the next cleanup action for each task.

Reason: One-click fixes are useful on individual cards, but the owner also
needs a single delegation artifact for planning meetings and Telegram/team chat
when several tasks still lack owner, due date, or client context.

## D-056: Hygiene gaps need an aggregate owner summary

Date: 2026-06-29

Decision: The Tasks screen should show a compact hygiene summary by missing
field and assignee, with a copied export, in addition to the detailed hygiene
review queue.

Reason: The owner needs to see whether the operational problem is mostly
missing owners, missing deadlines, missing client links, or concentrated around
a specific assignee before delegating cleanup task by task.

## D-057: Hygiene cleanup needs role-aware handoff notes

Date: 2026-06-29

Decision: The Tasks screen should group unresolved hygiene cleanup by the
recommended role or owner and provide a copied handoff note for Telegram/team
chat.

Reason: The owner needs more than a list of broken tasks. For daily management,
the CRM should show who should receive the cleanup, why that role is the right
recipient, and which concrete task actions must be handled next.

## D-058: Handoff focus follows the recommended recipient

Date: 2026-06-29

Decision: Clicking a hygiene handoff row should filter the task board by the
recommended handoff recipient, not only by the task's current assignee.

Reason: Many hygiene tasks exist precisely because responsibility is missing or
wrong. If the focus button only used the current assignee, the owner could open
an empty or misleading slice after CRM had already recommended the correct
cleanup recipient.

## D-059: Copied handoff needs an on-screen control summary

Date: 2026-06-29

Decision: The hygiene handoff export should show the owner what will be copied
before copying and keep a visible last-copy confirmation with recipient, task,
overdue, stale, and manual client-check counts.

Reason: The owner may send the copied handoff into Telegram/team chat without
browser QA available in the current environment. A visible copy summary makes
the export easier to verify from the CRM screen and reduces the chance of
forwarding a stale or unexpectedly narrow task slice.

## D-060: Task browser QA should be an owner-visible checklist

Date: 2026-06-29

Decision: The Tasks screen should expose a copyable `QA задач` checklist that
derives browser/click verification steps from the current hygiene, handoff,
one-click fix, manual client-check, and copied-text state.

Reason: Browser/click QA is sometimes unavailable in the automation
environment. The CRM should still preserve an executable owner/tester checklist
on the same screen, so manual verification starts from live task state instead
of stale notes in chat.

## D-061: Task QA readiness should not claim unrun browser tests

Date: 2026-06-29

Decision: The Tasks screen should expose a separate copyable `QA отчёт задач`
that summarizes current task readiness and remaining click-work without marking
browser QA as passed.

Reason: The owner needs a short management summary after the checklist, but the
automation environment may not have a browser runner. Separating a readiness
report from actual pass/fail browser evidence keeps the CRM useful while
preserving the rule that unverified checks must not be claimed as complete.

## D-062: Responsibility control should answer who the owner asks first

Date: 2026-06-29

Decision: The Tasks screen should expose a copyable `Контроль ответственности`
block that groups the current task slice by responsible person and recommends
the owner question for each assignee.

Reason: Hygiene, QA, and weekly plans show the task work, but the owner also
needs a meeting-ready accountability view: who has overdue work, who has stale
tasks, who still lacks task hygiene, and what exact question should be asked
first without opening every card.

## D-063: Responsibility control belongs in reports too

Date: 2026-06-29

Decision: The `Отчёты` screen should reuse the same task responsibility-control
slice and provide a dedicated copyable execution-report text.

Reason: The owner needs accountability not only while operating the task board,
but also when preparing daily or weekly reports. Reusing the same frontend rows
keeps the report aligned with the Tasks screen instead of creating a second,
drifting responsibility calculation.

## D-064: Execution reports should include audit-backed task movement

Date: 2026-06-29

Decision: The `Отчёты` screen should show a copyable `Движение задач` block
derived from the existing task audit journal, grouped by actor.

Reason: Responsibility counts answer who currently owns pressure, but owner
reporting also needs evidence of who actually moved tasks, wrote results, or
changed statuses. Using audit rows keeps the report fact-based without adding a
new backend schema or claiming browser QA that was not run.

## D-065: Weekly execution summaries should combine pressure and movement

Date: 2026-06-29

Decision: The `Отчёты` screen should provide a copyable `Итог недели задач`
that combines current responsibility pressure with audit-backed task movement.

Reason: Responsibility and movement are useful separately, but the owner also
needs one weekly artifact for review: what pressure remains, what actually
moved, and what question starts the next execution meeting. Reusing existing
frontend rows and audit data keeps the summary aligned with Tasks and Reports
without adding a second reporting backend or claiming unrun browser QA.

## D-066: Execution reports need short trend windows

Date: 2026-06-29

Decision: The `Отчёты` screen should show a copyable `Тренд исполнения задач`
with today, 7-day, and 30-day windows for task creation, updates, audit
movement, results, and closures.

Reason: A weekly summary gives the owner one artifact, but the owner also needs
to see whether execution is warming up or going quiet across short windows.
Using existing task timestamps and task audit rows keeps the trend explainable
without adding a backend schema or pretending that browser/click QA has passed.

## D-067: Owner reports should end in decisions

Date: 2026-06-29

Decision: The `Отчёты` screen should provide a copyable `План действий owner`
that combines task responsibility, weekly execution, trend windows, and audit
movement into concrete owner decisions.

Reason: Separate execution reports are useful for diagnosis, but the owner also
needs a short artifact for the next review: who to ask first, what to close
today, whether execution is moving, and what weekly tempo requires attention.
Reusing existing frontend rows keeps the plan aligned with live task state
without adding a new reporting backend or claiming unrun browser QA.

## D-068: Owner decisions need closure evidence

Date: 2026-06-29

Decision: The `Отчёты` screen should follow the owner action plan with a
copyable `Контроль решений owner` block that tracks which decisions still need
proof of closure.

Reason: A decision plan is useful only if the next review can see whether the
team produced evidence: a task result, status change, or audit movement. Keeping
the control derived from the same action-plan and audit rows avoids a second
reporting backend and keeps unrun browser/click QA clearly separate from
verified task evidence.

## D-069: Weekly owner review needs one cross-CRM artifact

Date: 2026-06-29

Decision: The `Отчёты` screen should end with a copyable `Недельная сводка
owner` block that compresses the current task plan/control, active alerts,
finance pressure, and marketing decision into one weekly artifact.

Reason: Separate task reports are useful, but the owner still needs one
high-level management summary for the weekly review. Reusing existing task,
alert, finance, and marketing signals keeps that summary aligned with the live
CRM state without adding a new backend reporting schema or claiming unrun
browser/click QA.

## D-070: CRM integrations should track Claude-owned surfaces without editing them

Date: 2026-06-30

Decision: The `Интеграции` screen should expose a copyable `QA направлений
Claude` board for Site, Bot, Mini App, and Presentations, showing owner,
Codex QA thread, CRM contract, evidence, and next smoke step.

Reason: The user builds the external surfaces in Claude, while Codex owns CRM
and integration QA. Making that boundary visible in CRM prevents accidental
cross-zone edits and gives the owner one safe coordination artifact for Claude
or strategy chat.

## D-071: Weekly summaries need a review ritual

Date: 2026-06-30

Decision: The `Отчёты` screen should follow `Недельная сводка owner` with a
copyable `Следующий weekly review` agenda.

Reason: A weekly summary is useful as a snapshot, but the owner also needs a
repeatable meeting ritual: what risk opens the review, which decisions need
closure proof, which contours are critical, and what checkpoint carries into
the next week. Reusing the weekly summary and decision-control rows keeps the
agenda aligned with current CRM state without adding a new backend reporting
schema or claiming unrun browser/click QA.

## D-072: Weekly reviews must create accountable follow-up

Date: 2026-06-30

Decision: The `Отчёты` screen should follow `Следующий weekly review` with a
copyable `Follow-up owner` queue.

Reason: A review agenda still leaves work implicit unless the next fact,
responsible person, due window, and required evidence are visible in one place.
Deriving follow-up from the review agenda and responsibility rows keeps the
queue aligned with current CRM state without adding a new backend reporting
schema or claiming unrun browser/click QA.

## D-073: Integration QA belongs in owner reports too

Date: 2026-06-30

Decision: The `Отчёты` screen should include a copyable `Интеграционный
контроль owner` block derived from `QA направлений Claude`.

Reason: Site, Bot, Mini App, and Presentations are external build directions,
but their CRM contracts affect the owner's weekly operating review. Reusing the
integration QA rows keeps the boundary explicit, gives the owner one reportable
QA contour with evidence and next decisions, and avoids editing external zones
or claiming unrun browser/click QA.

## D-074: Weekly review must include integration QA risk

Date: 2026-06-30

Decision: The `Следующий weekly review` agenda should include a dedicated
integration-QA step derived from `Интеграционный контроль owner`.

Reason: Site, Bot, Mini App, and Presentations QA can block real owner
readiness even when task, finance, alert, and marketing reports are reviewed.
Feeding the same integration QA rows into the weekly review and follow-up queue
keeps the owner ritual complete without editing external zones or adding a new
backend reporting schema.

## D-075: Owner screens should fail visibly, not blank

Date: 2026-06-30

Decision: The CRM frontend render path should catch screen-content exceptions,
show a small owner-visible render fallback, and keep the static asset query key
fresh when owner-QA fixes land.

Reason: During Chrome DOM QA, the Tasks hero rendered but the lower owner panels
were blank because `taskCommandCenter()` referenced a missing helper and Chrome
was also holding an older asset query key. A blank owner cockpit hides the
failure and blocks click QA. Showing a safe render fallback plus bumping the
asset key makes the issue visible and ensures Chrome loads the current CRM
bundle.

## D-076: Integration QA needs one next smoke action

Date: 2026-06-30

Decision: The `Интеграции` screen should follow `QA направлений Claude` with a
copyable `Следующий integration smoke` block.

Reason: A board of Site, Bot, Mini App, and Presentations contracts is useful
for overview, but the owner also needs the next verifiable smoke step: which
external contract is not yet working, why it is first, what proof exists, and
what action to ask from Claude or strategy. Keeping this inside CRM preserves
the no-edit boundary for external zones and avoids claiming browser/click QA
without a real runner.

## D-077: Main owner dashboard needs a daily pulse

Date: 2026-06-30

Decision: The `Главная` owner dashboard should include a copyable `daily pulse
owner` block derived from existing weekly summary, follow-up, task, alert, and
integration-smoke state.

Reason: Weekly reports and integration boards are useful, but the owner also
needs a first-screen current-day operating note: what to ask first, what fact
is due today, which open tasks lack results, and whether SLA or integration
smoke pressure blocks new work. Reusing existing frontend state keeps the
cockpit lightweight and avoids a new backend reporting schema.

## D-078: Daily pulse QA should live beside the pulse

Date: 2026-06-30

Decision: The `Главная` owner dashboard should include a copyable
`QA daily pulse owner` checklist next to `daily pulse owner`.

Reason: Browser/click QA for the daily pulse was still open, and the next
runner needs exact selectors, expected post-click evidence, and the rule that
QA is not passed until a real click confirms it. Keeping the checklist in the
same dashboard makes verification operational without adding backend schema or
editing external zones.

## D-079: Daily pulse evidence should be visible before QA pass

Date: 2026-06-30

Decision: The `Главная` owner dashboard should include `Evidence daily pulse
owner` beside the daily pulse and its QA checklist.

Reason: When the browser runner is blocked before DOM assertions, the owner
still needs a compact, copyable proof window that separates visible CRM signals,
session copy statuses, helper sources, and the still-open browser/click gap.
This prevents static checks from being confused with a real QA pass while
keeping the next verification step actionable.

## D-080: Dashboard pulse must reuse a shared hygiene helper

Date: 2026-06-30

Decision: The `Главная` owner dashboard should use a shared
`taskHygieneTasks()` helper for open hygiene task counts instead of referencing
an implicit function from the Tasks screen.

Reason: Chrome DOM QA showed that the owner dashboard could render the shell
but fall back to `Экран не отрисовался` when `ownerDailyPulseRows()` called a
missing hygiene helper. A named shared helper keeps the daily pulse aligned
with the Tasks hygiene contour and prevents static checks from hiding a runtime
dashboard failure.

## D-081: Owner reports need one weekly pulse

Date: 2026-06-30

Decision: The `Отчёты` screen should include a copyable `Пульс недели owner`
block after `Follow-up owner` and before the QA helper blocks.

Reason: The owner already has separate weekly summary, task trend, follow-up,
integration QA, and durable QA baseline blocks, but a weekly review needs one
compact executive pulse before drilling into QA debt. Reusing existing report
helpers keeps the slice current without adding backend schema and avoids
claiming browser/click QA that was not run.

## D-082: QA closure should connect plan, baseline, coverage, and debt

Date: 2026-06-30

Decision: The `Отчёты` screen should include a copyable `QA closure owner`
handoff between `QA план owner` and `QA долг owner`.

Reason: The owner now has a durable QA baseline, current-session coverage, a
prioritized QA plan, and the raw debt list. A closure handoff turns those four
diagnostic surfaces into one operational next step: which click gap to close
first, what proof already exists, what selector or contour to use, and what
visible evidence is required after the real click. This keeps QA action-oriented
without pretending static checks are browser/click evidence.

## D-084: Owner reports need one proof board

Date: 2026-07-01

Decision: The `Отчёты` screen should include a copyable `Proof board owner`
block after `Свежесть аудита owner`.

Reason: Audit freshness proves that CRM has recent events, but the owner still
needs one board that names every management proof contour: tasks, audit,
AI/Jarvas, integrations, and QA closure. Reusing existing report helpers keeps
the board aligned with current CRM state without adding backend schema, exposing
private payloads, or claiming browser/click QA that was not run.

## D-085: Weekly review needs one owner packet

Date: 2026-07-01

Decision: The `Отчёты` screen should include a copyable `Review packet owner`
block after `Proof board owner`.

Reason: Proof board shows current evidence, but the owner still needs one
review handoff that orders proof, risk, agenda, follow-up, and QA closure before
the weekly review. Reusing existing report helpers keeps the packet aligned
with the current cockpit without adding backend schema or claiming browser/click
QA that was not run.

## D-090: Weekly review needs a post-review protocol

Date: 2026-07-01

Decision: The `Отчёты` screen should include a copyable `Протокол review
owner` block after `Review packet owner`.

Reason: The owner packet prepares the weekly review, but the operating loop
still needs a durable post-review record: what was decided, who owns the next
fact, when it is due, and what proof will close the loop. Deriving the protocol
from the existing review packet, weekly review, and follow-up helpers keeps it
aligned with current CRM state without adding backend schema or claiming
browser/click QA that was not run.

## D-091: Connector diagnostics must be no-secrets owner actions

Date: 2026-07-01

Decision: The `Интеграции` screen should include `Connector diagnostics owner`
as a copyable diagnostic across Yandex Metrica, YooKassa payments, Telegram bot
sync, Site/API inbox, and Telegram outbox.

Reason: The owner needs to know which integration connector to smoke-test next,
but connector evidence can easily drift into unsafe output such as tokens,
provider payloads, private contacts, access links, or credentials. Keeping the
block to aggregate status, owner action, and proof needed makes it operational
without exposing secrets or editing external zones.

## D-092: Integration regressions need a proof gate

Date: 2026-07-01

Decision: The `Интеграции` screen should include `Regression guard owner` as a
copyable guardrail for proof gaps that must not be closed by static checks
alone.

Reason: Recent owner-tool runs repeatedly hit the same gap pattern: production
HTML/JS can be verified while direct CSS or browser/click QA remains blocked by
DNS or runner setup. A dedicated owner guard keeps live parity, browser proof,
connector smoke, integration boundaries, and next handoff separate, so the CRM
does not overclaim readiness when only local or partial evidence exists.

## D-093: Marketing needs one owner action handoff

Date: 2026-07-02

Decision: The `Маркетинг` screen should include `Marketing action owner` as a
copyable workflow that names what to scale, what to repair in attribution/CTA,
who owns the next step, what proof supports it, and which UTM link to hand to
the team.

Reason: The CRM already shows UTM generation, channel tables, attribution, bot
start attribution, and Yandex Metrica aggregates, but the owner still needs one
operational handoff for CMO/sales. Keeping the handoff inside `Маркетинг`
improves the real workflow without adding another Reports wrapper and keeps
tokens, provider payloads, private contacts, payment keys, and secrets out of
copied text.

## D-095: Access summary should expose RBAC boundaries

Date: 2026-07-02

Decision: The owner-only `GET /api/admin/access/summary` endpoint should include
a role/permission matrix and permission-to-role index instead of adding a new
neighboring RBAC endpoint or another UI wrapper.

Reason: The owner already has an access summary endpoint with employee directory,
pending invite/reset state, and access audit. Extending that endpoint keeps role
review in one management API surface, avoids duplicating the recent access
workflow, and lets the owner inspect finance, integrations, and user-management
boundaries without exposing passwords, tokens, invite links, reset links, or
private client data.

## D-094: Owner smoke needs one backend integration summary

Date: 2026-07-02

Decision: CRM should expose owner-only `GET /api/admin/integrations/diagnostics`
as a safe backend summary for Yandex, YooKassa, bot sync, site inbox, and
Telegram outbox readiness.

Reason: The owner already has UI copy blocks for connector diagnostics and
regression guard, but the production smoke loop still lacked one authenticated
API contour that can be checked without scraping UI text or exposing secrets.
Keeping the endpoint aggregate-only gives the owner one backend source of truth
for the next smoke while preserving the boundary against tokens, provider
payloads, private contacts, access links, and credential details.

## D-096: Client follow-up needs an owner API contour

Date: 2026-07-02

Decision: CRM should expose owner-only `GET /api/admin/clients/follow-up` as a
safe backend summary for client payment, learning-progress, task-result,
overdue-task, and AI follow-up gaps.

Reason: The Clients screen already has a copyable client follow-up workflow,
but production smoke and owner operations need an authenticated API contour that
does not depend on scraping UI text. Keeping the endpoint aggregate and
CRM-status focused lets the owner inspect who needs follow-up next without
returning contacts, payment links, provider payloads, private access URLs,
credential material, or raw provider responses.

## D-106: Referrals need owner accountability API

Date: 2026-07-02

Decision: CRM should expose owner-only
`GET /api/admin/referrals/accountability` as a safe backend summary for
referrer conversion, paid/unpaid invited clients, payout, charity, Barakah
contribution, and next owner checks.

Reason: The CRM already has referral cards and a referral ledger, but owner
operations need a production-smokeable API contour that does not depend on UI
scraping and does not expose share URLs, contacts, provider payloads, access
links, or credential material. Keeping this backend-only avoids another Reports
wrapper while making the referral workflow auditable before payout or team
follow-up decisions.

## D-109: Admin-gate smoke needs transport fallback evidence

Date: 2026-07-02

Decision: `scripts/smoke-admin-gates.py` should keep Python `urllib` as its
primary transport and fall back to system `curl` when Python networking hits a
resolver/network error, while recording the transport used in JSON output.

Reason: Recent production checks have alternated between direct curl success
and Python DNS failures from the same sandbox. A fallback makes the no-secrets
smoke more useful when one resolver path flakes, but transport metadata keeps
the proof honest and prevents claiming a full smoke when both urllib and curl
fail to resolve the CRM domain.

## D-111: Team accountability needs an owner API contour

Date: 2026-07-03

Decision: CRM should expose owner-only `GET /api/admin/team/accountability` as
a safe backend summary for team workload, responsibility gaps, payment-risk
handoffs, learning-risk handoffs, open alerts, and proof requirements.

Reason: The owner already has task and client diagnostics, but team review
needs a person-by-person API contour that can be smoke-tested without scraping
the UI or adding another Reports wrapper. Keeping the response aggregate and
responsibility-focused lets the owner assign next actions without returning
contacts, payment links, access links, provider payloads, or credential
material.

## D-112: Admin-gate smoke must report failed fallback attempts

Date: 2026-07-03

Decision: `scripts/smoke-admin-gates.py` JSON output should report the
successful `transport`, all `attemptedTransports`, and `fallback_error` when
curl was attempted but also failed.

Reason: Recent full production smoke runs failed every endpoint because both
Python networking and curl could not resolve `crm.iq-barakah.ru`, but the JSON
still showed `transport: urllib`. Recording attempted transports and the curl
fallback error keeps production-readiness evidence honest without exposing
credentials or claiming live proof that did not pass.

## D-115: YooKassa sync responses must be owner-safe

Date: 2026-07-03

Decision: `POST /api/payments/sync-yookassa` should return internal CRM
payment ids and coarse error categories instead of provider payment ids or raw
provider/network error text.

Reason: The owner needs actionable proof that a checkout status-sync ran, but
provider identifiers and raw YooKassa errors can contain sensitive operational
details. Keeping the response to internal ids, status, amount, paid flag, and
redacted error categories preserves the finance workflow while matching the
no-secrets contract used by the owner-only finance diagnostics.

## D-117: Authenticated smoke must keep cookies out of argv

Date: 2026-07-03

Decision: In `scripts/smoke-admin-gates.py --authenticated-owner`, the curl
fallback should pass the owner session cookie through curl stdin config instead
of command-line arguments.

Reason: The smoke helper already avoids printing cookies and response bodies,
but process arguments can be observable while curl is running. Passing the
Cookie header through stdin keeps the authenticated proof path useful without
putting private owner session material in argv/process-list exposure.

## D-120: Frontend asset parity belongs in the smoke helper

Date: 2026-07-03

Decision: `scripts/smoke-admin-gates.py` should support optional no-secrets
`--frontend-assets` checks that compare live root HTML and public physical
JS/CSS assets against the local `index.html` bundle filenames, with optional
per-asset markers for current workflow functions.

Reason: Recent CRM deploys repeatedly left live HTML/JS/CSS parity as a
separate manual curl checklist, and DNS instability made partial proof easy to
misreport. Keeping the parity check in the existing smoke helper gives the
owner one structured command for `/api/ready`, root HTML, JS marker, and CSS
body proof without adding another owner endpoint or exposing credentials.

## D-121: Team review must catch closed no-result tasks

Date: 2026-07-03

Decision: The existing `Team review owner` surface should count closed tasks
without result/proof as a separate `closed/no result` risk instead of only
looking at open tasks with missing results.

Reason: A team member can close a task without writing the result, which makes
the owner dashboard look cleaner while proof is still missing. Keeping this in
the existing team-review workflow avoids another report wrapper and turns the
gap into a direct owner action: require a result or reopen the task with a new
due date, without exposing contacts, payment links, access links, provider
payloads, credentials, or private client data.

## D-122: Payment control should gate finance proof gaps

Date: 2026-07-03

Decision: The existing `Контроль оплат owner` workflow should rank
paid-client/payment mismatches and YooKassa checkout rows without provider ids
before ordinary overdue and status-sync follow-up.

Reason: The owner already had a daily payment-control surface, so adding a new
finance report or neighboring endpoint would duplicate the workflow. Extending
the existing queue makes the next owner action explicit before trusting money
reports or running YooKassa sync, while still omitting payment links, provider
payloads, keys, credentials, and private client data from copied text.

## D-123: Access handoff should rank stale and session risk

Date: 2026-07-03

Decision: The existing `Передача доступов owner` workflow should rank
owner-review, onboarding, offboarding, and stale-access rows before ordinary
active users, and its copied proof should point blocked-user review to the
owner-only session revoke API.

Reason: The CRM already had access review and handoff surfaces plus backend
session revocation, so adding another access report or endpoint would duplicate
the workflow. Extending the current handoff gives the owner one operational
queue for role confirmation, first login, blocked-user session cleanup, and
stale access review while still omitting invitation links, reset links,
passwords, tokens, cookies, session hashes, and private client data.

## D-124: Marketing actions must pause unproven spend

Date: 2026-07-03

Decision: The existing `Marketing action owner` workflow should include a
budget pause gate for channels with spend but no payment proof, before ordinary
test rows.

Reason: The owner already has a copyable marketing handoff inside `Маркетинг`,
so adding another report wrapper would duplicate the workflow. Extending the
current handoff makes the next CMO action explicit: stop unproven spend until
there is a separate UTM link, lead goal, and payment proof, while copied text
continues to omit tokens, provider payloads, private contacts, payment keys,
access links, and secrets.

## D-125: Client follow-up must require next touch

Date: 2026-07-03

Decision: The existing `Клиентский follow-up owner` workflow should rank
active or paid clients with stale activity and no due-this-week task as
`missing_next_touch`, alongside payment, task, and learning-progress risks.

Reason: The owner already has a client follow-up queue on `Клиенты`, so adding
another client report or neighboring endpoint would duplicate the workflow.
Extending the current queue makes the next operational action concrete: assign
a dated next contact and responsible owner before a client silently drops out,
while copied text continues to omit contacts, payment links, provider payloads,
access links, tokens, and private client data.

## D-137: Connector diagnostics must show proof gates

Date: 2026-07-04

Decision: The existing `Connector diagnostics owner` workflow should show an
owner proof gate for each connector before ordinary monitoring.

Reason: The owner needs to know what is blocked by missing proof before
trusting Yandex, YooKassa, bot sync, site/API, or Telegram delivery signals.
Keeping this inside the existing Integrations workflow avoids another wrapper
or endpoint, while copied text still omits tokens, keys, provider payloads,
access links, private contacts, credentials, and private client data.

## D-143: Referral payouts need an owner queue

Date: 2026-07-04

Decision: The existing Barakah/referrals screen should include a copyable
`Referral payout owner` queue that ranks payout-ready, payout plus unpaid
follow-up, and invited-without-payment rows before closing a referral period.

Reason: The CRM already has referral cards, referral totals, and an owner-only
referrals accountability API, so another report wrapper or neighboring endpoint
would duplicate the workflow. Extending the current Barakah screen turns
referral payouts and sadaqa into a concrete owner handoff while copied text
still omits share URLs, contacts, payment links, provider payloads, access
links, cookies, tokens, and private client data.

## D-145: Frontend parity smoke should be narrow when needed

Date: 2026-07-05

Decision: `scripts/smoke-admin-gates.py` should support
`--frontend-assets-only` for deploy retries that need only `/api/ready`, live
root HTML, and public JS/CSS asset proof.

Reason: Recent deploy verification often needs to prove whether the current
cache-proof frontend bundle is live, while full anonymous admin-gate batches
can add DNS noise and unrelated failures. A narrow no-secrets mode keeps
frontend parity evidence focused without adding another endpoint, wrapper, or
credentialed path.

## D-147: Deploy mirror must be a clean checkout root

Date: 2026-07-05

Decision: CRM deploy attempts must first pass
`scripts/deploy-mirror-preflight.py`, proving the mirror path exists, is the
git checkout root, contains required CRM deploy files, and has no dirty paths
outside `ACTIVE/crm/`.

Reason: The current workspace can contain nested CRM-looking folders that
resolve to a parent git checkout with bot, site, Mini App, or unrelated dirty
paths. Treating those as deploy mirrors would make a scoped CRM push unsafe.
The preflight turns that into an explicit blocker before any staging, commit,
or push.

## D-148: Owner cockpit copy must be presentation-ready

Date: 2026-07-05

Decision: The first-screen owner cockpit should use owner-facing Russian labels
and readable CRM section names instead of internal dashboard, QA, helper, or
raw source wording.

Reason: The owner will copy this block into working chats and make decisions
from it. Technical labels such as helper function names, raw proof phrasing, or
object rendering make the CRM feel unfinished and reduce trust. Keeping the
data sources unchanged while polishing the visible and copied text preserves
the safe CRM-only workflow and still omits secrets, contacts, access links,
provider payloads, payment links, cookies, tokens, credentials, and private
client data.

## D-149: AI follow-up owner belongs inside Джарвас

Date: 2026-07-06

Decision: The owner handoff for AI-created tasks should live inside the
existing `Джарвас` AI task panel and respect its current source and follow-up
filters.

Reason: `Джарвас` is already the owner-visible AI control center. Adding a
separate report wrapper or neighboring endpoint would duplicate the workflow
and make the owner reconcile two AI accountability surfaces. Keeping the
handoff in the filtered AI task panel makes the next owner action concrete
while copied text stays safe: task title, source, action type, status,
assignee, owner action, and proof requirement only, with no contacts, access
links, payment links, provider payloads, prompts, cookies, tokens,
credentials, or private client data.

## D-151: Finance copy proof belongs in the shared smoke

Date: 2026-07-06

Decision: The existing `scripts/smoke-copy-buttons.js` browser/click smoke
should cover all current finance owner copy controls: `Контроль оплат owner`,
`Сверка оплат owner`, and `Денежный фокус owner`.

Reason: The finance workflows already exist on the `Финансы` screen and have
frontend binding coverage. Adding a separate finance QA script, report
wrapper, or endpoint would duplicate surfaces. Extending the shared copy-button
smoke keeps one repeatable path for owner workflow click proof while copied
finance text remains no-secrets: no payment links, provider payloads, keys,
tokens, owner cookies, credentials, or private client data.

## D-153: Client next touch tasks belong in follow-up

Date: 2026-07-06

Decision: The existing `Клиентский follow-up owner` workflow should create
missing next-touch tasks directly from the clients queue, using stable
`client-next-touch-*` `autoKey` values and the existing `/api/tasks`
persistence path instead of adding a new endpoint, screen, or report wrapper.

Reason: The client follow-up queue already identifies active or paid clients
without a dated next contact. Turning those rows into tasks closes the owner
workflow loop: curator/sales gets an executable dated task, repeated clicks do
not duplicate open work, and copied/created fields stay no-secrets with no
contacts, payment links, provider payloads, access links, tokens, cookies,
credentials, or private client data.

## D-154: Telegram delivery gaps become tasks in integrations

Date: 2026-07-06

Decision: The existing `Интеграции` Telegram outbox block should create CRM
tasks for failed or stale-pending delivery rows with stable
`notification-delivery-*` `autoKey` values and the existing `/api/tasks`
persistence path.

Reason: The CRM already exposes Telegram outbox health in integrations and an
owner-only notification accountability API. Adding another report wrapper or
backend endpoint would duplicate those surfaces. Creating dated tasks from the
outbox closes the owner workflow loop while created fields stay no-secrets:
title/status/alert id, owner action, proof, source, and due date only, with no
notification body text, provider payloads, bot credentials, tokens, contacts,
access links, cookies, owner session cookies, or private client data.

## D-157: Sales pipeline gaps become tasks in Продажи

Date: 2026-07-06

Decision: The existing `Продажи` screen should create CRM tasks for sales
pipeline gaps using stable `sales-next-step-*` `autoKey` values and the
existing `/api/tasks` persistence path.

Reason: The CRM already has an owner-only sales pipeline diagnostic and a
visible sales funnel. Adding another report wrapper or neighboring backend
endpoint would duplicate those surfaces. Creating dated sales next-step tasks
from the funnel closes the owner workflow loop while created fields stay
no-secrets: stage/task/payment counts, attribution risk, owner action, proof,
assignee, and due date only, with no contacts, payment links, provider
payloads, access links, cookies, owner session cookies, tokens, credentials, or
private client data.

## D-158: Learning recovery tasks belong in Team review

Date: 2026-07-06

Decision: The existing `Команда` / `Team review owner` workflow should create
CRM tasks for learning-risk clients using stable `team-learning-recovery-*`
`autoKey` values and the existing `/api/tasks` persistence path.

Reason: The CRM already has an owner-only learning-progress diagnostic and a
visible team accountability queue. Adding another report wrapper, admin
endpoint, or neighboring learning screen would duplicate those surfaces.
Creating dated recovery tasks from Team review closes the owner workflow loop
while created fields stay no-secrets: client id/name, assignee, progress %,
retention risk, owner action, proof, due date, source, and action type only,
with no contacts, payment links, access links, provider payloads, cookies,
owner session cookies, tokens, credentials, or private client data.

## D-159: Access handoff gaps become owner tasks

Date: 2026-07-06

Decision: The existing `Доступы` / `Передача доступов owner` workflow should
create CRM tasks for owner-review, onboarding, offboarding, and stale-access
rows using stable `access-handoff-*` `autoKey` values and the existing
`/api/tasks` persistence path.

Reason: The CRM already has access review, handoff, and owner-only access
diagnostics. Adding another report wrapper, admin endpoint, or neighboring
access screen would duplicate those surfaces. Creating dated access tasks from
the handoff closes the owner workflow loop while created fields stay
no-secrets: employee label, role, status, stage, last-login label, owner
action, proof, due date, source, and action type only, with no invitation
links, reset links, passwords, tokens, cookies, session hashes, contacts, or
private client data.

## D-160: Payment-control risks become finance tasks

Date: 2026-07-06

Decision: The existing `Финансы` / `Контроль оплат owner` workflow should
create dated CRM tasks for actionable payment-risk rows through the current
`/api/tasks` path, using stable `finance-payment-*` `autoKey` values and no
new endpoint.

Reason: The CRM already has finance collections diagnostics, a visible payment
control queue, invoice opening, and YooKassa status checks. The missing owner
workflow was execution: turning red or status-sync payment rows into tracked
dated work without another report wrapper or admin surface. Creating finance
tasks from the same queue closes that loop while created fields stay
no-secrets: safe client id/name, assignee, amount, status/risk type, owner
action, proof, due date, source `finance_control`, and action type
`finance_payment_control`, with no payment links, provider payloads, keys,
tokens, owner cookies, or private client data.

## D-162: Jarvas follow-up gaps become CRM tasks

Date: 2026-07-07

Decision: The existing `Джарвас` / `AI follow-up` panel should create dated
CRM tasks for unresolved AI-created work through the current `/api/tasks`
path, using stable `jarvas-follow-up-*` `autoKey` values and no new endpoint.

Reason: `Джарвас` is already the owner-visible AI accountability surface and
already exposes source/follow-up filters plus copyable owner handoff text.
Creating tasks from that panel closes the execution loop without another
report wrapper or admin API. Created fields stay no-secrets: task title,
source screen, action type, follow-up state, assignee, owner action, proof
requirement, due date, source `ai`, action type `jarvas_follow_up`, and source
screen `jarvas`, with no prompts, contacts, access links, payment links,
provider payloads, cookies, tokens, credentials, or private client data.
Already-created `jarvas_follow_up` tasks are excluded from source rows to
avoid follow-up-of-follow-up chains.

## D-168: Telegram bridge worker smoke stays on the CRM outbox boundary

Date: 2026-07-15

Decision: The bridge-worker smoke for AI sales Telegram delivery should verify
the existing CRM outbox contract only: create a safe pending notification,
claim it from `notification_outbox`, and mark it `sent` or `failed` through the
existing status endpoint. It must not modify bot code, call Telegram from CRM,
read bot tokens, or print private delivery payloads.

Reason: The CRM already owns the durable queue and status audit boundary, while
the bot/bridge owns actual Telegram delivery. Testing the CRM boundary gives
the owner proof that pending messages can be picked up and honestly closed
without collapsing secrets or bot runtime concerns into the CRM. Real Telegram
delivery must be verified separately in the bot/bridge environment with
server-side credentials and redacted output.

## D-169: Production diagnostics and Telegram bridge access stay separated

Date: 2026-07-30

Decision: Login diagnostics must be disabled in `CRM_ENV=production`, JSON API
bodies must be capped before parsing, and Telegram outbox bridge automation
must use a separate `CRM_BRIDGE_TOKEN` header instead of sharing owner/sales
browser sessions. The bridge is a technical actor for outbox status updates,
not a human CRM role.

Reason: The owner needs CRM automation to write to Telegram safely, but
production cannot expose login/password diagnostic signals or make workers
depend on human credentials. Keeping the existing owner/sales UI path intact
preserves the CRM workflow, while the bridge token gives the delivery worker a
narrower contract: list pending notification rows and mark delivery status
without bot tokens, owner cookies, reset links, payment links, provider
payloads, or private delivery payloads in code or logs.

## D-170: Public CRM event intake is throttled before signed events are required

Date: 2026-07-30

Decision: The public `/api/events` and `/api/referrals/share-event` endpoints
should get per-client, per-endpoint rate limiting now, while signed website
events remain a later opt-in hardening step. CRM responses should also emit a
Content Security Policy that matches the current app dependencies without
allowing external scripts.

Reason: The live website bridge already sends production leads/events into CRM
without an event signature. Requiring signatures immediately would risk
breaking the owner’s acquisition flow. Rate limiting and CSP reduce production
risk without changing the browser contract, and signed events can be added
after the website bridge and CRM deploy in one coordinated release.

## D-174: The client step dashboard is a current-base risk map, not conversion

Date: 2026-08-08

Decision: The first client movement dashboard should group the existing filtered
base by program, level, and step, then rank rows by visible risk signals such as
unpaid status, low progress, attention status, and prolonged inactivity. The UI
must call this a current-base risk map and must not claim exact step-by-step
conversion or loss without cohort history.

Reason: The CRM already has the client level, step, progress, payment, status,
and activity fields needed for an actionable owner view. It does not yet retain
a complete timestamped history of every client entering and leaving each step,
so a conversion chart would overstate what the data proves. Reusing the
existing filtered records and Client 360 click path delivers immediate owner
action without a new backend model or a risky architecture change.

## D-175: Put learning summary before step diagnosis

Date: 2026-08-09

Decision: The owner-facing Clients screen should present a compact learning
summary first: average progress, distribution bands, and a ranked list of
students needing support today. The existing level/step map remains the second
layer for locating where risk is concentrated.

Reason: Learning dashboards are most useful when they answer both questions in
sequence: how the group is doing, then who needs action. The current CRM has
progress, payment, status, and activity fields but no complete historical
assessment series, so a current snapshot with drill-down is more truthful and
more actionable than inventing a time-series chart.

## D-176: Keep technical records out of owner learning metrics

Date: 2026-08-09

Decision: The owner learning dashboard should exclude clearly identifiable test,
smoke, demo, and mobile smoke records from its metrics and step map, while the
full Clients table continues to show them. The dashboard must disclose the
excluded count rather than silently changing the dataset.

Reason: Technical records are useful for integration checks but are not
students. Including them made a real step appear to have 100% risk and pushed
the owner’s attention toward noise. A narrow, explicit pattern guard improves
decision quality without deleting data or changing backend storage.

## D-177: The learning dashboard is organized around the 30-step journey

Date: 2026-08-09

Decision: The first learning overview must show total learners first, then the
distribution across all 30 program steps, a separate view of learners who have
not started, and supporting progress/risk charts. The database table remains a
drill-down, not the dashboard itself.

Reason: The owner needs to see the shape of the learning journey at a glance:
how many learners exist, how far they have reached, and where activation is
stalled. A 30-step chart and explicit not-started view answer that question
more directly than a long list of risk rows.

## D-178: Step overflow must drill down to learners

Date: 2026-08-09

Decision: The `ещё N` indicator in the step risk map is a button, not static
text. It opens the complete learner list for that program, level, and step,
with each name linking to the existing Client 360 drawer.

Reason: A chart is useful only when the owner can move from an aggregate signal
to the people behind it. Reusing the existing drawer keeps the interaction
small, understandable, and within the current CRM architecture.

## D-179: Show application users from existing CRM sync data

Date: 2026-08-12

Decision: The first CRM view of PWA-linked users is a derived panel over the
existing Telegram `users/participants` sync, client records, progress, and
latest available activity. It reuses the current owner sync and Client 360
drawer instead of adding a new backend table or changing the PWA.

Reason: This delivers visibility quickly without creating a second identity
system. CRM must label the boundary clearly: a stored `lastActivity` is not
proof that a user opened the PWA unless the source provides an explicit app
session/open event. That event contract belongs in a later integration slice.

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

## 2026-12-03 — Display global step without migrating local course keys
Keep internal course week and task identifiers unchanged; render global1–30 for client-facing steps and CRM charts. Explicit false is a saved uncheck; absence is not evidence of an uncheck. Expose complete retained history for owner inspection.

## 2026-12-03 — Read-only tracker history and task names
PWA/miniapp expose retained projected history including explicit false and original bucket/key identity. CRM resolves scoped task names from the curriculum. Legacy numeric keys have no saved lesson/skill: display a numbered archival assignment with explicit missing-context notice; never infer a historical title from current enrollment. Original records remain unchanged. Current verification and publication status are recorded in events.

## 2026-12-04 — Evidence for learning completion and historical names
Client account panel reads individual week acknowledgements and task completions through existing scoped CRM projection. Task titles are confirmed only with saved lesson/skill/index or identical candidates across every skill; otherwise candidate texts and missing evidence are explicit. Numeric legacy marks are separated as ambiguous because backdated editing prevents date-based attribution. No tracker values, acknowledgements or participant progress are written by evidence collection. Deleted completions are not represented as a full action log.

## 2026-12-04 — Fail-closed CRM login startup
Published login form could fall back to native GET when its application script did not run. The same application executes locally; production resource/startup cause remains under investigation. Login now uses POST fallback, starts disabled and is enabled only after handlers bind. A small independent bootstrap shows load/startup failures. Fresh physical app asset avoids reusing a potentially stale cached response. No credentials or personal learning records are modified.

## 2026-12-04 — Единый счётчик отметок заданий
API tasks_completed и CRM tasksDone считают только true в tasks исходных tracker_records по всем датам. Общая функция iqb_shared.tracker.count_task_marks исключает false, не изменяет записи и не прибавляет неоднозначные task_completions. Отдельные прежние завершения сохранены как legacy_tasks_completed/legacyTasksDone и в истории. Единица измерения — сохранённая галочка задания за дату, не число уникальных упражнений или пройденных уроков. PWA и miniapp показывают «отметок заданий». Миграции, изменения галочек, подтверждений уроков и прогресса не выполняются.
