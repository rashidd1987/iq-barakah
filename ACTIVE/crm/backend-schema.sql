-- IQ Barakah CRM production schema draft.
-- Goal: one source of truth for site, Telegram bot, Mini App, payments, marketing and CRM.

create table users (
  id bigserial primary key,
  login text not null unique,
  name text not null,
  telegram_id bigint unique,
  role text not null check (role in ('owner', 'curator', 'sales', 'methodologist', 'admin')),
  password_hash text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table user_sessions (
  token_hash text primary key,
  user_id bigint not null references users(id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index user_sessions_user_id_idx on user_sessions(user_id);
create index user_sessions_expires_at_idx on user_sessions(expires_at);

create table clients (
  id bigserial primary key,
  telegram_id bigint unique,
  name text not null,
  phone text,
  username text,
  gender text,
  source text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  referral_code text unique,
  referred_by text,
  stage text not null,
  status text not null,
  curator_id bigint references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table programs (
  id bigserial primary key,
  name text not null,
  level text not null check (level in ('I', 'II', 'III')),
  price numeric(12,2) not null default 0
);

create table client_programs (
  id bigserial primary key,
  client_id bigint not null references clients(id) on delete cascade,
  program_id bigint not null references programs(id),
  week int not null default 1,
  progress int not null default 0,
  started_at timestamptz not null default now()
);

create table payments (
  id bigserial primary key,
  client_id bigint not null references clients(id) on delete cascade,
  amount numeric(12,2) not null,
  currency text not null default 'RUB',
  status text not null check (status in ('pending', 'paid', 'overdue', 'refunded', 'cancelled')),
  provider text not null default 'yookassa',
  provider_payment_id text unique,
  invoice_id text unique,
  due_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

create table learning_progress (
  id bigserial primary key,
  client_id bigint not null references clients(id) on delete cascade,
  program_id bigint references programs(id),
  week int not null,
  lessons_done int not null default 0,
  tasks_done int not null default 0,
  quran_pages int not null default 0,
  good_deeds int not null default 0,
  last_activity_at timestamptz,
  retention_risk text not null default 'low'
);

create table tasks (
  id bigserial primary key,
  client_id bigint references clients(id) on delete set null,
  title text not null,
  description text,
  assignee_id bigint references users(id),
  priority text not null default 'normal',
  status text not null default 'todo',
  due_at timestamptz,
  created_by bigint references users(id),
  created_at timestamptz not null default now()
);

create table marketing_events (
  id bigserial primary key,
  client_id bigint references clients(id) on delete set null,
  event_type text not null,
  source text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  ref text,
  value numeric(12,2) not null default 0,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table budgets (
  id bigserial primary key,
  category text not null,
  owner_id bigint references users(id),
  plan_amount numeric(12,2) not null,
  hard_limit_amount numeric(12,2) not null,
  period_start date not null,
  period_end date not null
);

create table referral_accounts (
  id bigserial primary key,
  client_id bigint not null references clients(id) on delete cascade,
  referral_code text not null unique,
  payout_rate numeric(5,4) not null default 0.1000,
  charity_rate numeric(5,4) not null default 0.2000,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table referral_ledger (
  id bigserial primary key,
  referrer_client_id bigint not null references clients(id) on delete cascade,
  referred_client_id bigint not null references clients(id) on delete cascade,
  payment_id bigint references payments(id) on delete set null,
  revenue_amount numeric(12,2) not null default 0,
  payout_amount numeric(12,2) not null default 0,
  charity_amount numeric(12,2) not null default 0,
  good_deeds_count int not null default 0,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table finance_categories (
  id bigserial primary key,
  code text not null unique,
  name text not null,
  kind text not null check (kind in ('income', 'expense', 'reserve')),
  owner_id bigint references users(id)
);

create table alerts (
  id bigserial primary key,
  client_id bigint references clients(id) on delete set null,
  type text not null,
  severity text not null check (severity in ('done', 'warning', 'danger')),
  owner_id bigint references users(id),
  text text not null,
  action text not null,
  status text not null default 'open',
  sla_hours int not null default 24,
  resolution text,
  resolved_by bigint references users(id),
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);

create table ai_recommendations (
  id bigserial primary key,
  actor_id bigint references users(id),
  client_id bigint references clients(id) on delete set null,
  screen text not null,
  context jsonb not null,
  recommendation text not null,
  next_action text not null,
  message_draft text,
  confidence numeric(4,3),
  created_task_id bigint references tasks(id),
  created_at timestamptz not null default now()
);

create table notification_outbox (
  id bigserial primary key,
  alert_id bigint references alerts(id) on delete set null,
  channel text not null check (channel in ('telegram', 'email', 'webhook')),
  status text not null check (status in ('pending', 'sent', 'failed', 'cancelled')),
  target_role text,
  target_name text,
  title text not null,
  message text not null,
  severity text not null,
  attempts int not null default 0,
  provider_message_id text,
  error text,
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table audit_log (
  id bigserial primary key,
  actor_id bigint references users(id),
  action text not null,
  entity_type text not null,
  entity_id text,
  before jsonb,
  after jsonb,
  created_at timestamptz not null default now()
);
