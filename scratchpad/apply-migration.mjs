import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { Client } = require('../node_modules/pg');
import fs from 'node:fs';
const env = fs.readFileSync('C:/Users/Admin/Downloads/Waide Procurement OS/procurenow/.env.local', 'utf8');
const get = (k) => { const m = env.match(new RegExp('^' + k + '=(.*)$', 'm')); return m ? m[1].trim() : null; };
const password = get('SUPABASE_DB_PASSWORD');
const sql = fs.readFileSync('C:/Users/Admin/Downloads/Waide Procurement OS/procurenow/supabase/migrations/0005_financial.sql', 'utf8');
const client = new Client({ user: 'postgres.xlqizsifdiypgrlshdyi', password, host: 'aws-1-eu-west-1.pooler.supabase.com', port: 6543, database: 'postgres', ssl: { rejectUnauthorized: false } });
try {
  await client.connect();
  console.log('CONNECTED');
  await client.query(sql);
  console.log('MIGRATION APPLIED');
  // verify tables
  const r = await client.query("select table_name from information_schema.tables where table_schema='public' and table_name in ('report_credit_ledger','receipts','notification_outbox','refunds','newsletter_subscriptions','source_connectors','price_audit') order by table_name");
  console.log('NEW TABLES:', r.rows.map(x=>x.table_name).join(', '));
  // verify columns on opportunities
  const c = await client.query("select column_name from information_schema.columns where table_name='opportunities' and column_name in ('assigned_reviewer','human_reviewed_at','human_reviewer_id','extraction_model','extracted_at')");
  console.log('NEW OPP COLS:', c.rows.map(x=>x.column_name).join(', '));
  await client.end();
} catch (e) {
  console.error('ERR:', e.message);
  console.error(e.stack?.slice(0,500));
  try { await client.end(); } catch {}
  process.exit(1);
}
process.exit(0);
