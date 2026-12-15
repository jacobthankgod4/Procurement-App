import { createClient } from '../node_modules/@supabase/supabase-js/dist/index.mjs';
import fs from 'node:fs';
const env = fs.readFileSync('C:/Users/Admin/Downloads/Waide Procurement OS/procurenow/.env.local', 'utf8');
const get = (k) => { const m = env.match(new RegExp('^' + k + '=(.*)$', 'm')); return m ? m[1].trim() : null; };
const sb = createClient(get('NEXT_PUBLIC_SUPABASE_URL'), get('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });

async function count(t, filter) { let q = sb.from(t).select('*', { count:'exact', head:true }); if (filter) q = filter(q); const {count,error} = await q; if (error) { console.log(t, 'ERR', error.message); return null; } return count; }

console.log('opportunity_requirements:', await count('opportunity_requirements'));
console.log('opportunity_sources:', await count('opportunity_sources'));
console.log('verification_records:', await count('verification_records'));

// distinct country codes
const { data: cc } = await sb.from('opportunities').select('country_code');
const codes = {};
for (const r of cc||[]) codes[r.country_code] = (codes[r.country_code]||0)+1;
console.log('COUNTRY CODES:', JSON.stringify(codes));

// bidder_scope distinct
const { data: bs } = await sb.from('opportunities').select('bidder_scope');
const bsCount = {};
for (const r of bs||[]) bsCount[r.bidder_scope] = (bsCount[r.bidder_scope]||0)+1;
console.log('BIDDER SCOPE:', JSON.stringify(bsCount));

// state for NG
const { data: ng } = await sb.from('opportunities').select('state,country_code').eq('country_code','NG');
console.log('NG count:', ng?.length, 'with state:', ng?.filter(x=>x.state).length);

// impossible dates: published_at and deadline
const { data: dates } = await sb.from('opportunities').select('slug,published_at,deadline_local');
let badPub=0, badDead=0, samples=[];
for (const r of dates||[]) {
  if (r.published_at) { const y = new Date(r.published_at).getFullYear(); if (y < 1990 || y > 2028) { badPub++; if (samples.length<5) samples.push({slug:r.slug,published_at:r.published_at}); } }
  if (r.deadline_local) { const y = new Date(r.deadline_local).getFullYear(); if (y < 1990 || y > 2028) { badDead++; } }
}
console.log('bad published_at:', badPub, 'bad deadline:', badDead);
console.log('samples:', JSON.stringify(samples));

// tender_fee
const { data: tf } = await sb.from('opportunities').select('tender_fee');
const tfCount = {};
for (const r of tf||[]) { const k = r.tender_fee === null ? 'null' : (typeof r.tender_fee); tfCount[k]=(tfCount[k]||0)+1; }
console.log('tender_fee:', JSON.stringify(tfCount));
// distinct non-null tender_fee values
const tfVals = [...new Set((tf||[]).map(x=>x.tender_fee).filter(x=>x!==null))];
console.log('distinct tender_fee values (first 20):', tfVals.slice(0,20));

// estimated_value
const { data: ev } = await sb.from('opportunities').select('estimated_value');
const evCount = {};
for (const r of ev||[]) { const k = r.estimated_value === null ? 'null' : 'set'; evCount[k]=(evCount[k]||0)+1; }
console.log('estimated_value:', JSON.stringify(evCount));

// requirements placeholder check
const { data: reqs } = await sb.from('opportunity_requirements').select('text,mandatory').limit(5);
console.log('req sample:', JSON.stringify(reqs));
const { data: allreqs } = await sb.from('opportunity_requirements').select('text');
const placeholders = (allreqs||[]).filter(r => /has not been read/i.test(r.text||'')).length;
console.log('total reqs:', allreqs?.length, 'placeholders:', placeholders);

process.exit(0);
