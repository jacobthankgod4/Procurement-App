-- Research evidence, the reviewer trail, and report delivery.
--
-- The public list already stores what the source published. These columns store
-- what our own research pass found when it opened the source: the person or
-- process that signed the record, the score it reached, and a short excerpt so
-- a reader can see the evidence without leaving the platform.

alter table opportunities add column if not exists reviewed_by text;
alter table opportunities add column if not exists reviewed_at timestamptz;
alter table opportunities add column if not exists research_score integer;
alter table opportunities add column if not exists research_stage text;
alter table opportunities add column if not exists notice_excerpt text;

create index if not exists opportunities_research_stage_idx on opportunities (research_stage);
create index if not exists opportunities_reviewed_at_idx on opportunities (reviewed_at);

-- A paid report belongs to exactly one notice, so the order must carry the slug.
alter table orders add column if not exists opportunity_slug text;
create index if not exists orders_opportunity_slug_idx on orders (opportunity_slug);
