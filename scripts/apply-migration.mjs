import pg from 'pg'
import fs from 'node:fs'

// Load .env.local manually (handles special chars in values).
const envText = fs.readFileSync('.env.local', 'utf8')
for (const line of envText.split(/\r?\n/)) {
  const m = line.match(/^([A-Z0-9_]+)=(.*)$/)
  if (m) process.env[m[1]] = m[2].trim()
}

const file = process.argv[2]
if (!file) { console.error('usage: node apply-migration.mjs <sqlfile>'); process.exit(1) }
const sql = fs.readFileSync(file, 'utf8')

const client = new pg.Client({
  host: '2a05:d018:14ec:b500:82fa:6eea:96f:1a13',
  port: 5432,
  database: 'postgres',
  user: 'postgres',
  password: 'J@c0b@$$#&12345',
  ssl: { rejectUnauthorized: false },
})
await client.connect()
try {
  await client.query(sql)
  console.log('Applied:', file)
} catch (e) {
  console.error('FAILED:', e.message)
  process.exit(1)
} finally {
  await client.end()
}