import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { Client } = require('../node_modules/pg');
import fs from 'node:fs';
const env = fs.readFileSync('C:/Users/Admin/Downloads/Waide Procurement OS/procurenow/.env.local', 'utf8');
const get = (k) => { const m = env.match(new RegExp('^' + k + '=(.*)$', 'm')); return m ? m[1].trim() : null; };
const password = get('SUPABASE_DB_PASSWORD');
const regions = ['us-east-1','us-east-2','us-west-1','us-west-2','eu-west-1','eu-west-2','eu-central-1','ap-southeast-1','ap-southeast-2','ap-northeast-1','sa-east-1','ca-central-1'];
for (const prefix of ['aws-0','aws-1']) {
  for (const r of regions) {
    for (const port of [6543,5432]) {
      const host = `${prefix}-${r}.pooler.supabase.com`;
      const user = port===6543 ? 'postgres.xlqizsifdiypgrlshdyi' : 'postgres';
      const client = new Client({ user, password, host, port, database: 'postgres', ssl: { rejectUnauthorized: false } });
      try {
        await client.connect();
        console.log('CONNECTED via', host, port, user);
        const v = await client.query('select version()');
        console.log(v.rows[0].version);
        await client.end();
        process.exit(0);
      } catch (e) {
        // only print non-ENOTFOUND
        if (!/ENOTFOUND/.test(e.message)) console.log(host, port, '->', e.message);
        try { await client.end(); } catch {}
      }
    }
  }
}
console.log('done');
process.exit(1);
