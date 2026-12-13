-- ---------------------------------------------------------------- ingest --
-- Needed before discovery can write to Supabase:
--   1. The category codes the classifier produces must exist, because
--      opportunities.category references procurement_categories.
--   2. The deadline note and evidence are kept, so the record can say why it
--      reads a deadline in a given zone.
--   3. The source dataset name is kept, so a reader can check the feed.

alter table opportunities add column if not exists deadline_note text;
alter table opportunities add column if not exists deadline_evidence text;

alter table opportunity_sources add column if not exists dataset text;

insert into procurement_categories (code, label, active) values
  ('MED',   'Medical equipment', true),
  ('MOB',   'Mobility aids', true),
  ('LAB',   'Laboratory equipment', true),
  ('ICT',   'ICT equipment', true),
  ('DIG',   'Digital and geospatial services', true),
  ('TEL',   'Telecommunications', true),
  ('CON',   'Construction and works', true),
  ('WAT',   'Water and sanitation', true),
  ('ENE',   'Energy and solar', true),
  ('TRA',   'Vehicles and transport', true),
  ('FUR',   'Furniture and fittings', true),
  ('OFF',   'Office supplies', true),
  ('PRN',   'Printing and publishing', true),
  ('AGR',   'Agriculture and food', true),
  ('FAC',   'Cleaning and facility management', true),
  ('SEC',   'Security and safety', true),
  ('TEX',   'Textiles and uniforms', true),
  ('EDU',   'Education and training', true),
  ('HR',    'Human resources and staffing', true),
  ('CONS',  'Consultancy', true),
  ('MEDIA', 'Media and events', true),
  ('ENV',   'Environment and climate', true),
  ('GRANT', 'Grants and community programmes', true),
  ('IND',   'Mining and industrial', true),
  ('FIN',   'Insurance and finance', true),
  ('TRV',   'Travel and accommodation', true),
  ('OTHER', 'Other', true)
on conflict (code) do update set label = excluded.label, active = excluded.active;

create index if not exists opportunity_sources_opportunity_idx on opportunity_sources (opportunity_id);
