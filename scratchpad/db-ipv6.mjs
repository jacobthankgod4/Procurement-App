import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { Client } = require('../node_modules/pg');
import fs from 'node:fs';
const env = fs.readFileSync('C:/Users/Admin/Downloads/Waide Procurement OS/procurenow/.env.local', 'utf8');
const get = (k) => { const m = env.match(new RegExp('^' + k + '=(.*)$', 'm')); return m ? m[1].trim() : null; };
const url = get('DATABASE_URL');
const m = url.match(/^postgresql:\/\/([^:]+):(.+)@([^:]+):(\d+)\/(.+)$/);
const [, user, password, host, port, database] = m;
// Use resolved IPv6
const client = new Client({ user, password, host: '2a05:d018:14ec:b500:82fa:6eea:96f:1a13', port: Number(port), database, ssl: { rejectUnauthorized: false }, family: 6 });
try {
  await client.connect();
  console.log('CONNECTED via IPv6');
  const r = await client.query("select version()");
  console.log(r.rows[0].version);
  await client.end();
} catch (e) {
  console.error('ERR:', e.message);
  try { await client.end(); } catch {}
}
process.exit(0);
