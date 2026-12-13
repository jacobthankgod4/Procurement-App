/**
 * Copy the local records into Supabase.
 *
 * Use this once, after `0001_init.sql` and `0002_ingest.sql` are applied, to
 * move already-collected notices into the database. Demo rows are skipped: the
 * public site must not show them once real records exist.
 */

import { load } from '../lib/data/store.ts'
import { remoteConfigured, upsertRemoteOpportunities } from '../lib/data/supabase-opportunities.ts'

if (!remoteConfigured()) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.')
  process.exit(1)
}

const store = await load()
const records = store.opportunities.filter((o) => !o.isDemo)
console.log(`Copying ${records.length} records to Supabase…`)

const result = await upsertRemoteOpportunities(records)
console.log(JSON.stringify(result, null, 2))
process.exit(result.ok ? 0 : 1)
