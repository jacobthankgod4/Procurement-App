import { createClient } from '../node_modules/@supabase/supabase-js/dist/index.mjs';
import fs from 'node:fs';
const env = fs.readFileSync('C:/Users/Admin/Downloads/Waide Procurement OS/procurenow/.env.local', 'utf8');
const get = (k) => { const m = env.match(new RegExp('^' + k + '=(.*)$', 'm')); return m ? m[1].trim() : null; };
const sb = createClient(get('NEXT_PUBLIC_SUPABASE_URL'), get('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
const { data, error } = await sb.from('information_schema.tables').select('table_name').eq('table_schema','public');
console.log('err', error?.message);
console.log('tables', (data||[]).map(x=>x.table_name).join(', '));
process.exit(0);
