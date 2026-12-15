import { createClient } from '../node_modules/@supabase/supabase-js/dist/index.mjs';
import fs from 'node:fs';

const env = fs.readFileSync('C:/Users/Admin/Downloads/Waide Procurement OS/procurenow/.env.local', 'utf8');
const get = (k) => {
  const m = env.match(new RegExp('^' + k + '=(.*)$', 'm'));
  return m ? m[1].trim() : null;
};
const url = get('NEXT_PUBLIC_SUPABASE_URL');
const key = get('SUPABASE_SERVICE_ROLE_KEY');
const sb = createClient(url, key, { auth: { persistSession: false } });

const tables = ['organisations','profiles','opportunities','requirements','verification_records','orders','report_credit_ledger','receipts','notification_outbox','refunds','newsletter_subscriptions','source_connectors','service_plans','price_audit','opportunity_versions'];
for (const t of tables) {
  const { count, error } = await sb.from(t).select('*', { count: 'exact', head: true });
  if (error) console.log(t, '-> ERROR:', error.message);
  else console.log(t, '-> rows:', count);
}
// sample opportunity columns
const { data: opp } = await sb.from('opportunities').select('*').limit(1);
console.log('OPP COLS:', opp && opp[0] ? Object.keys(opp[0]).join(', ') : 'none');
// check migration 0005 columns on opportunities
const { data: opp2 } = await sb.from('opportunities').select('assigned_reviewer,review_priority,review_notes,human_reviewed_at,human_reviewer_id,extraction_model,extracted_at').limit(1);
console.log('MIGRATION COLS CHECK:', opp2 ? 'OK' : 'FAIL');
process.exit(0);
