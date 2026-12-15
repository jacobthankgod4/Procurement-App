-- Audit trail for category changes on published opportunities.
--
-- A category drives the breadcrumb, the listing pages, related records and the
-- supplier match. A wrong one is a visible mistake, so every change is written
-- here with what it was, what it became and why. Nothing is deleted.
create table if not exists opportunity_category_corrections (
  id bigserial primary key,
  opportunity_slug text not null,
  reference text,
  original_category text,
  updated_category text not null,
  reason text not null,
  changed_at timestamptz not null default now()
);

create index if not exists opportunity_category_corrections_slug_idx
  on opportunity_category_corrections (opportunity_slug);

-- Readable by the service role only; the public site does not need this table.
alter table opportunity_category_corrections enable row level security;
