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
  const s = await client.query(`select deadline_local from opportunities where deadline_local is not null limit 8`);
  for (const r of s.rows) console.log(JSON.stringify(r.deadline_local));
  // count bad by parsing first 4 chars as year
  const c = await client.query(`select count(*)::int as n from opportunities where deadline_local is not null and (substring(deadline_local from 1 for 4)::int < 1990 or substring(deadline_local from 1 for 4)::int > 2028)`);
  console.log('bad deadline count:', c.rows[0].n);
  await client.end();
} catch (e) { console.error(e.message); try{await client.end();}catch{} }
process.exit(0);
