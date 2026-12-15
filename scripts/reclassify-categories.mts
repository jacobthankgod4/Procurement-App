/**
 * Re-read the category of every published notice.
 *
 * The first classifier took the first keyword it saw in the title, so
 * "Furniture for UNDP and UN Clinic offices" became medical equipment because
 * of the word "clinic". The classifier now weighs the title, the earliest match
 * and the notice body, and this script applies that reading to the live rows.
 *
 * Rules:
 *  - a change needs a title match, so a body word alone never moves a record;
 *  - a record whose category already matches is left alone;
 *  - every change writes a row to `opportunity_category_corrections`.
 *
 * Run as a dry run first:
 *   npm run reclassify
 * Then apply:
 *   npm run reclassify -- --apply
 */

import { categoryName, classifyNotice } from '../lib/domain/categories.ts'

const base = process.env.NEXT_PUBLIC_SUPABASE_URL
const key = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!base || !key) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first (use --env-file=.env.local).')
  process.exit(1)
}

const apply = process.argv.includes('--apply')
const headers = { apikey: key, Authorization: 'Bearer ' + key }
const TITLE_SCORE = 8 // 6 for a title match + 2 for a match at the start

interface Row {
  slug: string
  reference: string
  title: string
  summary: string | null
  category: string | null
  notice_text: string | null
}

const rows: Row[] = []
for (let from = 0; ; from += 500) {
  const res = await fetch(
    `${base}/rest/v1/opportunities?select=slug,reference,title,summary,category,notice_text&is_published=eq.true`,
    { headers: { ...headers, Range: `${from}-${from + 499}`, 'Range-Unit': 'items' } },
  )
  if (!res.ok) {
    console.error('Read failed:', res.status, await res.text())
    process.exit(1)
  }
  const page = (await res.json()) as Row[]
  rows.push(...page)
  if (page.length < 500) break
}

console.log(`Read ${rows.length} published records.${apply ? '' : ' Dry run: pass --apply to write.'}`)

let changed = 0
let skipped = 0
for (const row of rows) {
  const reading = classifyNotice({ title: row.title, text: `${row.summary ?? ''}\n${row.notice_text ?? ''}` })
  if (!reading || reading.code === row.category || reading.score < TITLE_SCORE) {
    skipped += 1
    continue
  }
  const reason =
    `Title and notice text name ${reading.name.toLowerCase()} first ` +
    `(match score ${reading.score}); the previous category was read from a later keyword.`
  console.log(`${row.slug}: ${row.category ?? 'none'} -> ${reading.code} (${categoryName(reading.code)})`)

  if (!apply) {
    changed += 1
    continue
  }

  const patch = await fetch(`${base}/rest/v1/opportunities?slug=eq.${encodeURIComponent(row.slug)}`, {
    method: 'PATCH',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({ category: reading.code }),
  })
  if (!patch.ok) {
    console.error(`  update failed for ${row.slug}:`, patch.status, await patch.text())
    skipped += 1
    continue
  }

  const audit = await fetch(`${base}/rest/v1/opportunity_category_corrections`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      opportunity_slug: row.slug,
      reference: row.reference,
      original_category: row.category,
      updated_category: reading.code,
      reason,
    }),
  })
  if (!audit.ok) {
    console.error(`  audit row failed for ${row.slug}:`, audit.status, await audit.text())
    skipped += 1
    continue
  }
  changed += 1
}

console.log(`${apply ? 'Updated' : 'Would update'} ${changed} record(s), left ${skipped} unchanged.`)
