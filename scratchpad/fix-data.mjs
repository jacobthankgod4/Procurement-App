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
  await client.query('BEGIN');

  const r1 = await client.query(`update opportunities set published_at = null where published_at is not null and (extract(year from published_at) < 1990 or extract(year from published_at) > 2028)`);
  console.log('null published_at:', r1.rowCount);

  const r2 = await client.query(`update opportunities set deadline_local = null where deadline_local is not null and deadline_local ~ '^[0-9]{4}' and (substring(deadline_local from 1 for 4)::int < 1990 or substring(deadline_local from 1 for 4)::int > 2028)`);
  console.log('null deadline_local:', r2.rowCount);

  const r3 = await client.query(`update opportunities set country_code = 'FR' where country_code = 'FX'`);
  console.log('FX->FR:', r3.rowCount);

  const r4 = await client.query(`delete from opportunity_requirements where text ~* 'has not been read yet|requirements are unknown'`);
  console.log('deleted placeholder reqs:', r4.rowCount);

  await client.query('COMMIT');
  console.log('COMMITTED');

  const v = await client.query(`select count(*)::int as n from opportunities where country_code='FX'`);
  console.log('remaining FX:', v.rows[0].n);
  const v2 = await client.query(`select count(*)::int as n from opportunity_requirements where text ~* 'has not been read yet|requirements are unknown'`);
  console.log('remaining placeholders:', v2.rows[0].n);
  await client.end();
} catch (e) {
  console.error('ERR:', e.message);
  try { await client.query('ROLLBACK'); } catch {}
  try { await client.end(); } catch {}
  process.exit(1);
}
process.exit(0);
