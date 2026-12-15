import { createClient } from '../node_modules/@supabase/supabase-js/dist/index.mjs';
import fs from 'node:fs';
const env = fs.readFileSync('C:/Users/Admin/Downloads/Waide Procurement OS/procurenow/.env.local', 'utf8');
const get = (k) => { const m = env.match(new RegExp('^' + k + '=(.*)$', 'm')); return m ? m[1].trim() : null; };
const sb = createClient(get('NEXT_PUBLIC_SUPABASE_URL'), get('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
const { data } = await sb.from('opportunities').select('slug,tender_fee').not('tender_fee','is',null);
for (const r of data||[]) if (r.tender_fee?.required===true && (r.tender_fee.amount===null||r.tender_fee.amount===undefined)) console.log(r.slug, JSON.stringify(r.tender_fee));
process.exit(0);
