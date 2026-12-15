import { createClient } from '../node_modules/@supabase/supabase-js/dist/index.mjs';
import fs from 'node:fs';
const env = fs.readFileSync('C:/Users/Admin/Downloads/Waide Procurement OS/procurenow/.env.local', 'utf8');
const get = (k) => { const m = env.match(new RegExp('^' + k + '=(.*)$', 'm')); return m ? m[1].trim() : null; };
const sb = createClient(get('NEXT_PUBLIC_SUPABASE_URL'), get('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
const { data } = await sb.from('opportunities').select('slug,title,buyer,city,state,country_code,summary').eq('country_code','NG');
for (const r of data||[]) console.log(JSON.stringify({slug:r.slug,buyer:r.buyer,city:r.city,state:r.state,title:r.title?.slice(0,60)}));
process.exit(0);
