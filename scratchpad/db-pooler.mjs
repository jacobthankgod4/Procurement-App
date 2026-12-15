import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { Client } = require('../node_modules/pg');
import fs from 'node:fs';
const env = fs.readFileSync('C:/Users/Admin/Downloads/Waide Procurement OS/procurenow/.env.local', 'utf8');
const get = (k) => { const m = env.match(new RegExp('^' + k + '=(.*)$', 'm')); return m ? m[1].trim() : null; };
const password = get('SUPABASE_DB_PASSWORD');
const regions = ['us-east-1','us-west-1','us-west-2','eu-west-1','eu-central-1','ap-southeast-1','ap-northeast-1','sa-east-1'];
for (const r of regions) {
  const host = `aws-0-${r}.pooler.supabase.com`;
  const client = new Client({ user: 'postgres.xlqizsifdiypgrlshdyi', password, host, port: 6543, database: 'postgres', ssl: { rejectUnauthorized: false } });
  try {
    await client.connect();
    console.log('CONNECTED via', host);
    const v = await client.query('select version()');
    console.log(v.rows[0].version);
    await client.end();
    process.exit(0);
  } catch (e) {
    console.log(host, '->', e.message);
    try { await client.end(); } catch {}
  }
}
console.log('No pooler connected');
process.exit(1);
