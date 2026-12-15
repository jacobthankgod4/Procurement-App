import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { Client } = require('../node_modules/pg');
import fs from 'node:fs';
const env = fs.readFileSync('C:/Users/Admin/Downloads/Waide Procurement OS/procurenow/.env.local', 'utf8');
const get = (k) => { const m = env.match(new RegExp('^' + k + '=(.*)$', 'm')); return m ? m[1].trim() : null; };
const password = get('SUPABASE_DB_PASSWORD');
const client = new Client({ user: 'postgres.xlqizsifdiypgrlshdyi', password, host: 'aws-1-eu-west-1.pooler.supabase.com', port: 6543, database: 'postgres', ssl: { rejectUnauthorized: false } });
try {
  await client.connect();
  const r = await client.query(`select column_name, data_type from information_schema.columns where table_name='opportunities' and column_name in ('published_at','deadline_local','country_code','deadline_time_zone')`);
  console.log(JSON.stringify(r.rows));
  // sample published_at
  const s = await client.query(`select published_at from opportunities where published_at is not null limit 3`);
  console.log('sample:', s.rows.map(x=>typeof x.published_at + ':' + x.published_at));
  await client.end();
} catch (e) { console.error(e.message); try{await client.end();}catch{} }
process.exit(0);
