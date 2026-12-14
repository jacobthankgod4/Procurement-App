/**
 * Apply one SQL migration to the hosted database.
 *
 * The direct database host is IPv6-only, so the IPv4 pooler is used. Credentials
 * come from the environment: SUPABASE_DB_PASSWORD, plus the project ref in
 * NEXT_PUBLIC_SUPABASE_URL. Nothing is hard-coded in this file.
 *
 * Usage: node scripts/apply-migration.mjs supabase/migrations/0004_research.sql
 */

import pg from 'pg'
import fs from 'node:fs'

function loadEnv() {
  if (!fs.existsSync('.env.local')) return
  for (const line of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '')
  }
}

loadEnv()

const file = process.argv[2]
if (!file) {
  console.error('usage: node scripts/apply-migration.mjs <sqlfile>')
  process.exit(1)
}

const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? ''
const ref = projectUrl.replace(/^https?:\/\//, '').split('.')[0]
const password = process.env.SUPABASE_DB_PASSWORD
const poolerRegion = process.env.SUPABASE_POOLER_REGION ?? 'eu-west-1'

if (!ref || !password) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_DB_PASSWORD first.')
  process.exit(1)
}

const sql = fs.readFileSync(file, 'utf8')
const client = new pg.Client({
  host: `aws-1-${poolerRegion}.pooler.supabase.com`,
  port: 5432,
  database: 'postgres',
  user: `postgres.${ref}`,
  password,
  ssl: { rejectUnauthorized: false },
})

await client.connect()
try {
  await client.query(sql)
  console.log('Applied:', file)
} catch (error) {
  console.error('FAILED:', error.message)
  process.exitCode = 1
} finally {
  await client.end()
}
