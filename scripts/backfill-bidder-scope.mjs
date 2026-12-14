// Backfill opportunities.bidder_scope for records that predate the classifier.
//
// Usage: node scripts/backfill-bidder-scope.mjs [--dry-run]
// Reads NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY from the env.

import fs from 'node:fs'

function loadEnv() {
  if (fs.existsSync('.env.local')) {
    for (const line of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
      if (match && !process.env[match[1]]) {
        process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '')
      }
    }
  }
}

const INDIVIDUAL_TERMS = [
  'individual consultant',
  'individual contractor',
  'individual expert',
  'individual services',
  'natural person',
  'sole proprietor',
  'personal services contract',
  'consultant (individual)',
]

const COMPANY_TERMS = [
  'company registration',
  'registered company',
  'legal entity',
  'bidder must be a company',
  'supplier must be registered',
  'firm registration',
  'corporate bidder',
]

function classify(text) {
  const value = String(text || '').toLowerCase()
  if (INDIVIDUAL_TERMS.some((term) => value.includes(term))) return 'individual'
  if (/\bindividual\b/.test(value) && /consult/.test(value)) return 'individual'
  if (COMPANY_TERMS.some((term) => value.includes(term))) return 'company'
  return 'any'
}

async function main() {
  loadEnv()
  const dryRun = process.argv.includes('--dry-run')
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    console.error('NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required.')
    process.exit(1)
  }
  const headers = { apikey: key, authorization: 'Bearer ' + key, 'content-type': 'application/json' }

  const listRes = await fetch(`${url}/rest/v1/opportunities?select=id,title,summary,scope,type,tags&limit=1000`, { headers })
  if (!listRes.ok) {
    console.error('Read failed:', listRes.status, await listRes.text())
    process.exit(1)
  }
  const rows = await listRes.json()
  const changes = []
  for (const row of rows) {
    const text = [row.title, row.summary, row.scope, row.type, ...(row.tags ?? [])].join(' ')
    const scope = classify(text)
    if (scope !== 'any') changes.push({ id: row.id, scope, title: row.title })
  }

  console.log(`Read ${rows.length} records. ${changes.length} can be classified as individual or company.`)
  for (const change of changes) console.log(`  ${change.scope}: ${change.id} ${change.title}`)
  if (dryRun || changes.length === 0) {
    console.log(dryRun ? 'Dry run: no rows changed.' : 'Nothing to change.')
    return
  }

  let updated = 0
  for (const change of changes) {
    const res = await fetch(`${url}/rest/v1/opportunities?id=eq.${change.id}`, {
      method: 'PATCH',
      headers: { ...headers, prefer: 'return=minimal' },
      body: JSON.stringify({ bidder_scope: change.scope }),
    })
    if (res.ok) updated += 1
    else console.error('Update failed for', change.id, res.status, await res.text())
  }
  console.log(`Updated ${updated} of ${changes.length} records.`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
