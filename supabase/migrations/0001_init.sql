-- ProcureNow initial schema.
--
-- Run with the Supabase CLI (`supabase db push`) or `psql -f`. Every tenant
-- table carries organisation_id and is protected by row level security.
-- Staff access uses the service role on the server; customer access uses the
-- authenticated user's JWT.

create extension if not exists "pgcrypto";
create extension if not exists "pg_trgm";

-- ---------------------------------------------------------------- identity --

create table organisations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  country_code char(2) not null,
  registered_number text,
  plan text not null default 'free' check (plan in ('free', 'pro', 'none')),
  profile_complete int not null default 0 check (profile_complete between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  organisation_id uuid references organisations (id) on delete set null,
  full_name text,
  email text not null,
  role text not null default 'supplier_owner' check (role in (
    'supplier_owner','supplier_member','staff_editor','verification_reviewer',
    'finance_officer','bid_specialist','support','administrator'
  )),
  created_at timestamptz not null default now()
);

create table organisation_members (
  organisation_id uuid not null references organisations (id) on delete cascade,
  profile_id uuid not null references profiles (id) on delete cascade,
  role text not null default 'supplier_member',
  primary key (organisation_id, profile_id)
);

create table organisation_invitations (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations (id) on delete cascade,
  email text not null,
  role text not null default 'supplier_member',
  invited_by uuid references profiles (id),
  accepted_at timestamptz,
  expires_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now(),
  unique (organisation_id, email)
);

create table supplier_profiles (
  organisation_id uuid primary key references organisations (id) on delete cascade,
  categories text[] not null default '{}',
  products text[] not null default '{}',
  services text[] not null default '{}',
  coverage text[] not null default '{}',
  years_operating int,
  certifications text[] not null default '{}',
  description text,
  updated_at timestamptz not null default now()
);

create table supplier_documents (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations (id) on delete cascade,
  name text not null,
  storage_path text not null,
  kind text not null default 'other',
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------- procurement --

create table procurement_categories (
  code text primary key,
  label text not null,
  active boolean not null default true
);

create table locations (
  code text primary key,
  name text not null,
  parent_code text references locations (code),
  kind text not null check (kind in ('country','state','city'))
);

create table source_connectors (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  dataset text not null,
  kind text not null check (kind in ('api','feed','portal','manual')),
  active boolean not null default true,
  blocked_reason text,
  last_run_at timestamptz,
  created_at timestamptz not null default now()
);

create table source_sync_runs (
  id uuid primary key default gen_random_uuid(),
  connector_id uuid not null references source_connectors (id) on delete cascade,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  items_read int not null default 0,
  items_created int not null default 0,
  items_duplicate int not null default 0,
  items_failed int not null default 0,
  error text,
  status text not null default 'running' check (status in ('running','ok','failed'))
);

create table opportunities (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  reference text not null,
  title text not null,
  buyer text not null,
  buyer_type text not null default 'unknown',
  category text not null references procurement_categories (code),
  subcategory text,
  type text not null,
  country_code char(2) not null,
  state text,
  city text,
  summary text not null,
  scope text,
  published_at date,
  deadline_local text,
  deadline_time_zone text,
  deadline_zone_source text check (deadline_zone_source in ('notice text','buyer country','unstated','source offset')),
  status text not null default 'open' check (status in ('open','closing_soon','closed','awarded','cancelled')),
  verification text not null default 'unreviewed' check (verification in (
    'unreviewed','under_review','source_confirmed','verified','needs_clarification','corrected',
    'deadline_changed','disputed','withdrawn','expired','archived'
  )),
  last_checked_at timestamptz,
  currency char(3),
  estimated_value numeric(18,2),
  value_basis text check (value_basis in ('published','estimate')),
  tender_fee jsonb,
  bid_security jsonb,
  site_visit text,
  pre_bid_meeting text,
  submission_method text,
  submission_address text,
  contact jsonb,
  documents jsonb not null default '[]'::jsonb,
  amendments jsonb not null default '[]'::jsonb,
  tags text[] not null default '{}',
  is_demo boolean not null default false,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index opportunities_country_idx on opportunities (country_code);
create index opportunities_category_idx on opportunities (category);
create index opportunities_deadline_idx on opportunities (deadline_local);
create index opportunities_title_trgm on opportunities using gin (title gin_trgm_ops);
create index opportunities_published_idx on opportunities (is_published, status);

create table opportunity_versions (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references opportunities (id) on delete cascade,
  version int not null,
  payload jsonb not null,
  changed_by uuid references profiles (id),
  reason text,
  created_at timestamptz not null default now(),
  unique (opportunity_id, version)
);

create table opportunity_sources (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references opportunities (id) on delete cascade,
  connector_id uuid references source_connectors (id),
  name text not null,
  url text not null,
  retrieved_at timestamptz not null,
  external_id text,
  content_hash text
);

create table opportunity_requirements (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references opportunities (id) on delete cascade,
  text text not null,
  mandatory boolean not null default true,
  kind text not null check (kind in ('document','technical','commercial','eligibility','submission')),
  source_page int,
  position int not null default 0
);

create table opportunity_documents (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references opportunities (id) on delete cascade,
  name text not null,
  url text,
  storage_path text,
  kind text not null default 'other',
  redistributable boolean not null default false,
  created_at timestamptz not null default now()
);

create table verification_records (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references opportunities (id) on delete cascade,
  status text not null,
  reviewer text,
  reviewer_id uuid references profiles (id),
  source_url text,
  notes text,
  checklist jsonb not null default '[]'::jsonb,
  checked_at timestamptz not null default now()
);

create table opportunity_status_history (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references opportunities (id) on delete cascade,
  from_status text,
  to_status text not null,
  actor text,
  reason text,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------ user content --

create table watchlists (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table saved_opportunities (
  organisation_id uuid not null references organisations (id) on delete cascade,
  opportunity_id uuid not null references opportunities (id) on delete cascade,
  watchlist_id uuid references watchlists (id) on delete set null,
  created_by uuid references profiles (id),
  created_at timestamptz not null default now(),
  primary key (organisation_id, opportunity_id)
);

create table saved_searches (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations (id) on delete cascade,
  name text not null,
  query text,
  category text,
  country_code char(2),
  frequency text not null default 'daily' check (frequency in ('instant','daily','weekly','off')),
  created_at timestamptz not null default now()
);

create table notifications (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations (id) on delete cascade,
  profile_id uuid references profiles (id) on delete cascade,
  title text not null,
  body text not null,
  href text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- --------------------------------------------------------------- commerce --

create table service_plans (
  id text primary key,
  name text not null,
  description text,
  price int not null check (price >= 0),
  currency char(3) not null default 'NGN',
  billing_interval text not null check (billing_interval in ('none','month','one_off')),
  features jsonb not null default '[]'::jsonb,
  limits jsonb not null default '{}'::jsonb,
  requires_scope_agreement boolean not null default false,
  active boolean not null default true,
  updated_at timestamptz not null default now()
);

create table orders (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations (id) on delete cascade,
  reference text not null unique,
  plan_id text not null references service_plans (id),
  amount int not null check (amount >= 0),
  currency char(3) not null,
  status text not null default 'pending' check (status in ('pending','paid','failed','abandoned','refunded')),
  provider text not null check (provider in ('paystack','flutterwave')),
  provider_reference text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders (id) on delete cascade,
  provider text not null,
  provider_reference text not null,
  amount int not null,
  currency char(3) not null,
  status text not null,
  raw jsonb,
  created_at timestamptz not null default now()
);

create unique index payments_provider_reference_idx on payments (provider, provider_reference);

create table subscriptions (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations (id) on delete cascade,
  plan_id text not null references service_plans (id),
  status text not null default 'active' check (status in ('active','past_due','cancelled','expired')),
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);

create table coupons (
  code text primary key,
  percent_off int not null check (percent_off between 0 and 100),
  applies_to text[] not null default '{}',
  active boolean not null default true,
  expires_at timestamptz
);

-- ----------------------------------------------------------- bid support --

create table bid_workspaces (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations (id) on delete cascade,
  opportunity_id uuid not null references opportunities (id) on delete cascade,
  stage text not null default 'open',
  created_at timestamptz not null default now(),
  unique (organisation_id, opportunity_id)
);

create table bid_checklist_items (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references bid_workspaces (id) on delete cascade,
  requirement_id uuid references opportunity_requirements (id) on delete set null,
  text text not null,
  status text not null default 'not_started' check (status in ('not_started','in_progress','completed','not_applicable','needs_attention')),
  owner text,
  due_date date,
  notes text
);

create table support_requests (
  id uuid primary key default gen_random_uuid(),
  organisation_id uuid not null references organisations (id) on delete cascade,
  opportunity_id uuid references opportunities (id) on delete set null,
  plan_id text references service_plans (id),
  scope text not null,
  status text not null default 'requested' check (status in ('requested','under_review','awaiting_information','quoted','awaiting_payment','paid','in_progress','awaiting_customer_review','revision_requested','completed','cancelled')),
  created_at timestamptz not null default now()
);

create table support_messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references support_requests (id) on delete cascade,
  author_id uuid references profiles (id),
  body text not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------- auditing --

create table audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles (id),
  actor_label text,
  action text not null,
  subject text,
  payload jsonb,
  created_at timestamptz not null default now()
);

create table ai_extraction_jobs (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references opportunity_documents (id) on delete cascade,
  status text not null default 'queued' check (status in ('queued','running','review','approved','failed')),
  model text,
  result jsonb,
  confidence numeric(4,3),
  reviewer_id uuid references profiles (id),
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------- RLS --

alter table organisations enable row level security;
alter table profiles enable row level security;
alter table organisation_members enable row level security;
alter table supplier_profiles enable row level security;
alter table supplier_documents enable row level security;
alter table watchlists enable row level security;
alter table saved_opportunities enable row level security;
alter table saved_searches enable row level security;
alter table notifications enable row level security;
alter table orders enable row level security;
alter table payments enable row level security;
alter table subscriptions enable row level security;
alter table bid_workspaces enable row level security;
alter table bid_checklist_items enable row level security;
alter table support_requests enable row level security;
alter table support_messages enable row level security;
alter table opportunities enable row level security;
alter table verification_records enable row level security;

create or replace function current_org() returns uuid
language sql stable as $$
  select organisation_id from profiles where id = auth.uid()
$$;

create policy "own organisation" on organisations
  for select using (id = current_org());

create policy "own profile" on profiles
  for select using (id = auth.uid());

create policy "members of my organisation" on organisation_members
  for select using (organisation_id = current_org());

create policy "own supplier profile" on supplier_profiles
  for all using (organisation_id = current_org()) with check (organisation_id = current_org());

create policy "own supplier documents" on supplier_documents
  for all using (organisation_id = current_org()) with check (organisation_id = current_org());

create policy "own watchlists" on watchlists
  for all using (organisation_id = current_org()) with check (organisation_id = current_org());

create policy "own saves" on saved_opportunities
  for all using (organisation_id = current_org()) with check (organisation_id = current_org());

create policy "own searches" on saved_searches
  for all using (organisation_id = current_org()) with check (organisation_id = current_org());

create policy "own notifications" on notifications
  for select using (organisation_id = current_org());

create policy "own orders" on orders
  for select using (organisation_id = current_org());

create policy "own payments" on payments
  for select using (order_id in (select id from orders where organisation_id = current_org()));

create policy "own subscriptions" on subscriptions
  for select using (organisation_id = current_org());

create policy "own workspaces" on bid_workspaces
  for all using (organisation_id = current_org()) with check (organisation_id = current_org());

create policy "own checklist" on bid_checklist_items
  for all using (workspace_id in (select id from bid_workspaces where organisation_id = current_org()))
  with check (workspace_id in (select id from bid_workspaces where organisation_id = current_org()));

create policy "own support requests" on support_requests
  for all using (organisation_id = current_org()) with check (organisation_id = current_org());

create policy "own support messages" on support_messages
  for all using (request_id in (select id from support_requests where organisation_id = current_org()))
  with check (request_id in (select id from support_requests where organisation_id = current_org()));

-- Published opportunities are readable by anyone; drafts stay staff-only.
create policy "published opportunities are public" on opportunities
  for select using (is_published and verification in ('verified','corrected','deadline_changed'));

create policy "public verification of published records" on verification_records
  for select using (opportunity_id in (select id from opportunities where is_published));

-- Staff write through the service role, which bypasses RLS by design and is
-- never exposed to the browser.
