import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { Client } = require('../node_modules/pg');
import fs from 'node:fs';

const env = fs.readFileSync('C:/Users/Admin/Downloads/Waide Procurement OS/procurenow/.env.local', 'utf8');
const get = (k) => {
  const m = env.match(new RegExp('^' + k + '=(.*)$', 'm'));
  return m ? m[1].trim() : null;
};
const url = get('DATABASE_URL');
console.log('URL:', url);

const m = url.match(/^postgresql:\/\/([^:]+):(.+)@([^:]+):(\d+)\/(.+)$/);
const [, user, password, host, port, database] = m;
const client = new Client({ user, password, host, port: Number(port), database, ssl: { rejectUnauthorized: false } });
try {
  await client.connect();
  console.log('CONNECTED');
  const r = await client.query("select table_name from information_schema.tables where table_schema='public' order by table_name");
  console.log('TABLES:', r.rows.map(x=>x.table_name).join(', '));
  await client.end();
} catch (e) {
  console.error('ERR:', e.message);
  try { await client.end(); } catch {}
  process.exit(1);
}
