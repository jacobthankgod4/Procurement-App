-- Full readable text of the original notice, extracted at research time.
-- Stored separately from the short notice_excerpt so the public page can show
-- the notice body without a new fetch on every request.
alter table opportunities
  add column if not exists notice_text text;

-- No backfill here: notices are re-read by the research pipeline, which writes
-- notice_text alongside the other researched fields. Existing rows keep NULL
-- and the page falls back to the short excerpt.