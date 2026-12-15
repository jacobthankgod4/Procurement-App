-- Financial subsystem, notifications, newsletter and source registry.
-- All statements are idempotent so the migration can be rerun safely.

-- 1. Report credit ledger (immutable history of bundle credits).
create table if not exists report_credit_ledger (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations (id) on delete cascade,
  order_id uuid references orders (id) on delete set null,
  credit_type text not null check (credit_type in ('bundle_grant', 'redemption', 'reversal', 'refund', 'expiry')),
  quantity int not null,
  opportunity_slug text,
  amount_paid int,
  currency char(3) not null default 'NGN',
  note text,
  created_at timestamptz not null default now()
);
create index if not exists report_credit_ledger_org_idx on report_credit_ledger (organisation_id);
create index if not exists report_credit_ledger_order_idx on report_credit_ledger (order_id);

-- 2. Receipts / invoices.
create table if not exists receipts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders (id) on delete cascade,
  organisation_id uuid not null references organisations (id) on delete cascade,
  product_name text not null,
  amount int not null,
  currency char(3) not null,
  issued_at timestamptz not null default now(),
  pdf_url text,
  emailed_at timestamptz
);
create unique index if not exists receipts_order_idx on receipts (order_id);

-- 3. Notification outbox (reliable delivery).
create table if not exists notification_outbox (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid references organisations (id) on delete cascade,
  channel text not null check (channel in ('email', 'sms', 'whatsapp', 'in_app')),
  recipient text not null,
  template text not null,
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending', 'sent', 'failed', 'cancelled')),
  provider_reference text,
  failure_reason text,
  retry_count int not null default 0,
  created_at timestamptz not null default now(),
  sent_at timestamptz
);
create index if not exists notification_outbox_status_idx on notification_outbox (status);

-- 4. Refunds.
create table if not exists refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders (id) on delete cascade,
  organisation_id uuid not null references organisations (id) on delete cascade,
  amount int not null,
  currency char(3) not null,
  reason text not null,
  status text not null default 'requested' check (status in ('requested', 'approved', 'rejected', 'processing', 'completed', 'failed')),
  requested_by uuid references profiles (id),
  reviewed_by uuid references profiles (id),
  provider_reference text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists refunds_order_idx on refunds (order_id);

-- 5. Newsletter subscriptions.
create table if not exists newsletter_subscriptions (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  status text not null default 'pending' check (status in ('pending', 'confirmed', 'unsubscribed')),
  consent_at timestamptz not null default now(),
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  source text
);

-- 6. Source registry.
create table if not exists source_connectors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  organisation text,
  country_code char(2),
  sector text,
  url text,
  collection_method text,
  enabled boolean not null default true,
  last_checked_at timestamptz,
  last_success_at timestamptz,
  last_error text,
  notes text,
  created_at timestamptz not null default now()
);

-- 7. Research queue notes / assignments (stored on opportunities via columns).
alter table opportunities add column if not exists assigned_reviewer uuid references profiles (id);
alter table opportunities add column if not exists review_priority text;
alter table opportunities add column if not exists review_notes text;
alter table opportunities add column if not exists human_reviewed_at timestamptz;
alter table opportunities add column if not exists human_reviewer_id uuid references profiles (id);
alter table opportunities add column if not exists extraction_model text;
alter table opportunities add column if not exists extracted_at timestamptz;

-- 8. Pricing config (DB-backed, audited). Reuse service_plans (already exists).
-- No new table; admin edits service_plans rows. Ensure a price-history audit table.
create table if not exists price_audit (
  id uuid primary key default gen_random_uuid(),
  plan_id text not null references service_plans (id),
  old_price int,
  new_price int,
  changed_by uuid references profiles (id),
  changed_at timestamptz not null default now(),
  reason text
);

-- 9. Version / amendment history already has opportunity_versions; add reviewer column.
alter table opportunity_versions add column if not exists approved_by uuid references profiles (id);
alter table opportunity_versions add column if not exists change_summary text;
