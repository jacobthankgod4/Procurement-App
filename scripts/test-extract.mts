/**
 * Live check of the extraction path.
 *
 * It reads one real record from the database, builds notice text from its own
 * fields, and runs the same extractNotice() the admin page uses. It saves
 * nothing.
 */
import { aiProviderLabel, extractNotice } from '../lib/ai/extract.ts'

const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '').replace(/\/$/, '')
const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || ''

console.log('provider:', aiProviderLabel())

async function main() {
  if (!url || !key) throw new Error('Supabase env is missing.')
  const res = await fetch(`${url}/rest/v1/opportunities?select=*&limit=1`, {
    headers: { apikey: key, authorization: 'Bearer ' + key },
  })
  const rows: any[] = await res.json()
  if (!Array.isArray(rows) || rows.length === 0) throw new Error('No opportunity to use as a sample.')
  const row = rows[0]
  const text = [
    'TENDER NOTICE',
    'Title: ' + (row.title ?? ''),
    'Buyer: ' + (row.buyer ?? ''),
    'Reference: ' + (row.reference ?? ''),
    'Country: ' + (row.country ?? ''),
    'Deadline: ' + (row.deadline ?? ''),
    'Source: ' + (row.source_url ?? ''),
    'Summary: ' + (row.summary ?? ''),
  ].join('\n')
  console.log('--- notice used (from record', row.reference || row.id, ') ---')
  console.log(text)
  const result = await extractNotice(text)
  console.log('--- result ---')
  console.log(JSON.stringify(result, null, 2))
  if (!result.ok) process.exitCode = 1
}

main().catch((error) => {
  console.error('FAILED:', error?.message ?? error)
  process.exitCode = 1
})
