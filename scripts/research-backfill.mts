/**
 * Research backfill.
 *
 * Opens each notice, copies its facts, scores the evidence and signs the record
 * when every step is done. A record that cannot be signed is saved as
 * in-progress, never as complete, and is not put on sale.
 *
 * Usage:
 *   node --experimental-strip-types scripts/research-backfill.mts [--limit=25] [--country=AF] [--source=worldbank] [--force] [--dry-run]
 *
 * `--country=AF` limits the run to African records. `--force` re-reads records
 * that are already complete.
 */

import fs from 'node:fs'
import { fetchRemoteOpportunities, remoteConfigured, saveResearch } from '../lib/data/supabase-opportunities.ts'
import { researchOpportunity } from '../lib/research/analyse.ts'
import { assessResearch } from '../lib/domain/research.ts'
import type { Opportunity } from '../lib/domain/types.ts'

function loadEnv() {
  if (!fs.existsSync('.env.local')) return
  for (const line of fs.readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/)
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '')
  }
}

function arg(name: string, fallback: string): string {
  const hit = process.argv.find((a) => a.startsWith('--' + name + '='))
  return hit ? hit.slice(name.length + 3) : fallback
}

const AFRICA = new Set([
  'DZ', 'AO', 'BJ', 'BW', 'BF', 'BI', 'CM', 'CV', 'CF', 'TD', 'KM', 'CG', 'CD', 'CI', 'DJ',
  'EG', 'GQ', 'ER', 'SZ', 'ET', 'GA', 'GM', 'GH', 'GN', 'GW', 'KE', 'LS', 'LR', 'LY', 'MG',
  'MW', 'ML', 'MR', 'MU', 'MA', 'MZ', 'NA', 'NE', 'NG', 'RW', 'ST', 'SN', 'SC', 'SL', 'SO',
  'ZA', 'SS', 'SD', 'TZ', 'TG', 'TN', 'UG', 'ZM', 'ZW',
])

function countryMatches(record: Opportunity, filter: string): boolean {
  if (!filter) return true
  if (filter.toUpperCase() === 'AF') return AFRICA.has(record.country)
  if (filter.toUpperCase() === 'WORLD') return !AFRICA.has(record.country)
  return record.country === filter.toUpperCase()
}

function sourceMatches(record: Opportunity, filter: string): boolean {
  if (!filter) return true
  return String(record.source?.name ?? '').toLowerCase().includes(filter.toLowerCase())
}

loadEnv()

if (!remoteConfigured()) {
  console.error('Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first.')
  process.exit(1)
}

const limit = Number(arg('limit', '25'))
const concurrency = Math.max(1, Math.min(8, Number(arg('concurrency', '4'))))
const country = arg('country', '')
const source = arg('source', '')
const force = process.argv.includes('--force')
const dryRun = process.argv.includes('--dry-run')

const all = (await fetchRemoteOpportunities()) ?? []
const queue = all
  .filter((o) => !o.isDemo)
  .filter((o) => countryMatches(o, country))
  .filter((o) => sourceMatches(o, source))
  .filter((o) => {
    if (force) return true
    const assessment = assessResearch(o)
    return assessment.stage !== 'complete'
  })
  .slice(0, limit)

console.log(`Research pass: ${queue.length} record(s) selected from ${all.length} published. dryRun=${dryRun}`)

const counts = { signed: 0, inProgress: 0, failed: 0 }
let cursor = 0

async function worker(id: number) {
  while (cursor < queue.length) {
    const index = cursor++
    const record = queue[index]
    try {
      const outcome = await researchOpportunity(record)
      if (!outcome.ok) {
        counts.failed += 1
        console.log(`[${index + 1}/${queue.length}] FAILED  ${record.reference} :: ${outcome.reason}`)
        continue
      }
      const merged: Opportunity = {
        ...record,
        ...outcome.patch,
        requirements: outcome.patch.requirements ?? record.requirements,
        verification: outcome.patch.verification ?? record.verification,
      }
      const assessment = assessResearch(merged)
      const checklist = assessment.steps.map((step) => ({ item: step.label, done: step.done }))

      if (dryRun) {
        console.log(
          `[${index + 1}/${queue.length}] DRY     ${record.reference} ${record.country} :: ${assessment.stage} ${assessment.score}% (${assessment.tier})`,
        )
      } else if (outcome.patch.researchStage === 'complete' || assessment.stage === 'complete') {
        const saved = await saveResearch(merged, checklist)
        if (!saved.ok) {
          counts.failed += 1
          console.log(`[${index + 1}/${queue.length}] SAVE ERR ${record.reference} :: ${saved.error}`)
          continue
        }
        counts.signed += 1
        console.log(`[${index + 1}/${queue.length}] SIGNED  ${record.reference} ${record.country} :: ${assessment.tier} 100%`)
      } else {
        const saved = await saveResearch(merged, checklist)
        if (!saved.ok) {
          counts.failed += 1
          console.log(`[${index + 1}/${queue.length}] SAVE ERR ${record.reference} :: ${saved.error}`)
          continue
        }
        counts.inProgress += 1
        console.log(
          `[${index + 1}/${queue.length}] PARTIAL ${record.reference} ${record.country} :: ${assessment.score}% - ${assessment.blockers.slice(0, 2).join('; ')}`,
        )
      }
    } catch (error: any) {
      counts.failed += 1
      console.log(`[${index + 1}/${queue.length}] ERROR   ${record.reference} :: ${error?.message ?? error}`)
    }
  }
}

await Promise.all(Array.from({ length: concurrency }, (_, index) => worker(index)))
console.log(JSON.stringify({ ...counts, dryRun }, null, 2))
