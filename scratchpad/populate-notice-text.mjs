import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
import fs from 'node:fs';
const env = fs.readFileSync('C:/Users/Admin/Downloads/Waide Procurement OS/procurenow/.env.local', 'utf8');
const get = (k) => { const m = env.match(new RegExp('^' + k + '=(.*)$', 'm')); return m ? m[1].trim() : null; };
for (const [k, v] of Object.entries(get ? {} : {})) process.env[k] = v;
// load env into process.env
for (const line of env.split(/\r?\n/)) {
  const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
}

// dynamic import of compiled TS not available; instead fetch via supabase + inline read.
// We'll reuse the read logic by importing the project's module via ts strip? Use node --experimental-strip-types.
import { createClient } from '@supabase/supabase-js';
const { readNotice } = await import('../lib/research/read-notice.ts');
const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

const slug = process.argv[2] || 'undp-undp-som-00751';
const { data: row, error } = await sb.from('opportunities').select('*, opportunity_sources(name,url,dataset,retrieved_at,external_id)').eq('slug', slug).maybeSingle();
if (error || !row) { console.error('row err', error); process.exit(1); }
const src = Array.isArray(row.opportunity_sources) ? row.opportunity_sources[0] : row.opportunity_sources;
const record = {
  id: row.slug, slug: row.slug, reference: row.reference, title: row.title, buyer: row.buyer,
  buyerType: row.buyer_type, category: row.category, type: row.type, country: row.country_code,
  countryName: row.country_code, summary: row.summary, scope: row.scope, publishedAt: row.published_at,
  deadline: row.deadline_local ? { local: row.deadline_local, timeZone: row.deadline_time_zone, source: row.deadline_zone_source } : null,
  status: row.status, verification: row.verification, lastCheckedAt: row.last_checked_at,
  currency: row.currency, estimatedValue: row.estimated_value, valueBasis: row.value_basis,
  tenderFee: row.tender_fee, bidSecurity: row.bid_security, siteVisit: row.site_visit,
  preBidMeeting: row.pre_bid_meeting, submissionMethod: row.submission_method,
  submissionAddress: row.submission_address, contact: row.contact, requirements: [],
  source: { name: src?.name ?? '', dataset: src?.dataset ?? '', url: src?.url ?? '', retrievedAt: src?.retrieved_at ?? '' },
  documents: row.documents ?? [], amendments: row.amendments ?? [], tags: row.tags ?? [], isDemo: row.is_demo,
  bidderScope: row.bidder_scope ?? 'any', noticeExcerpt: row.notice_excerpt ?? null,
};

const read = await readNotice(record);
console.log('sourceKind', read.sourceKind, 'ok', read.ok, 'bodyRead', read.bodyRead, 'textLen', read.text?.length, 'excerptLen', read.excerpt?.length);
if (!read.ok || !read.text) { console.error('read failed', read.reason); process.exit(1); }

const { error: upErr } = await sb.from('opportunities').update({ notice_text: read.text, notice_excerpt: read.excerpt || row.notice_excerpt, updated_at: new Date().toISOString() }).eq('slug', slug);
if (upErr) { console.error('update err', upErr); process.exit(1); }
console.log('STORED notice_text length', read.text.length);
process.exit(0);