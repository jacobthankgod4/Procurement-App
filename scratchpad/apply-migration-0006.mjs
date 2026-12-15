import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { Client } = require('../node_modules/pg');
import fs from 'node:fs';
const env = fs.readFileSync('C:/Users/Admin/Downloads/Waide Procurement OS/procurenow/.env.local', 'utf8');
const get = (k) => { const m = env.match(new RegExp('^' + k + '=(.*)$', 'm')); return m ? m[1].trim() : null; };
const password = get('SUPABASE_DB_PASSWORD');
const sql = fs.readFileSync('C:/Users/Admin/Downloads/Waide Procurement OS/procurenow/supabase/migrations/0006_notice_text.sql', 'utf8');
const client = new Client({ user: 'postgres.xlqizsifdiypgrlshdyi', password, host: 'aws-1-eu-west-1.pooler.supabase.com', port: 6543, database: 'postgres', ssl: { rejectUnauthorized: false } });
try {
  await client.connect();
  console.log('CONNECTED');
  await client.query(sql);
  console.log('MIGRATION APPLIED');
  const c = await client.query("select column_name from information_schema.columns where table_name='opportunities' and column_name='notice_text'");
  console.log('COL:', c.rows.map(x=>x.column_name).join(', '));
  await client.query(sql);
  console.log('IDEMPOTENT RE-RUN OK');
  await client.end();
} catch (e) {
  console.error('ERR:', e.message);
  try { await client.end(); } catch {}
  process.exit(1);
}
process.exit(0);