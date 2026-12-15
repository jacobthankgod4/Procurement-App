import { createClient } from '../node_modules/@supabase/supabase-js/dist/index.mjs';
import fs from 'node:fs';
const env = fs.readFileSync('C:/Users/Admin/Downloads/Waide Procurement OS/procurenow/.env.local', 'utf8');
const get = (k) => { const m = env.match(new RegExp('^' + k + '=(.*)$', 'm')); return m ? m[1].trim() : null; };
const sb = createClient(get('NEXT_PUBLIC_SUPABASE_URL'), get('SUPABASE_SERVICE_ROLE_KEY'), { auth: { persistSession: false } });
const { data } = await sb.from('opportunities').select('tender_fee');
const buckets = {};
let requiredTrue=0, amountSet=0, notStated=0, other=0;
const samplesOther=[];
for (const r of data||[]) {
  const tf = r.tender_fee;
  if (tf === null) { buckets['null']=(buckets['null']||0)+1; continue; }
  if (tf.required === true) requiredTrue++;
  if (tf.amount !== null && tf.amount !== undefined) amountSet++;
  const note = String(tf.note||'').toLowerCase();
  if (/not stated|not in the text|it is not/i.test(note)) notStated++;
  else { other++; if (samplesOther.length<5) samplesOther.push(tf); }
  const key = `req=${tf.required} amt=${tf.amount!==null&&tf.amount!==undefined}`;
  buckets[key]=(buckets[key]||0)+1;
}
console.log('buckets:', JSON.stringify(buckets));
console.log('requiredTrue:', requiredTrue, 'amountSet:', amountSet, 'notStated:', notStated, 'other:', other);
console.log('samplesOther:', JSON.stringify(samplesOther));
process.exit(0);
