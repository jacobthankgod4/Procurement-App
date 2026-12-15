import { createClient } from '../node_modules/@supabase/supabase-js/dist/index.mjs';
import fs from 'node:fs';
const env = fs.readFileSync('C:/Users/Admin/Downloads/Waide Procurement OS/procurenow/.env.local', 'utf8');
const get = (k) => { const m = env.match(new RegExp('^' + k + '=(.*)$', 'm')); return m ? m[1].trim() : null; };
const sb = createClient(get('NEXT_PUBLIC_SUPABASE_URL'), get('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
const { data } = await sb.from('opportunities').select('*').eq('country_code','NG');
const states = ['Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue','Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi','Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo','Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara','FCT','Abuja'];
for (const r of data||[]) {
  const blob = JSON.stringify(r).toLowerCase();
  const hits = states.filter(s => blob.includes(s.toLowerCase()));
  console.log(r.slug, '->', hits.length ? hits.join(',') : '(no state mention)');
}
process.exit(0);
