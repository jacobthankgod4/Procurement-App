/**
 * Re-run the category rules over stored live records.
 *
 * Use this after a rule change. It only touches records that are not demo
 * rows, and it keeps every other field as it is.
 */
import fs from 'node:fs'
import path from 'node:path'
import { classifyCategory } from '../lib/domain/categories.ts'

const file = path.join(process.cwd(), 'data', 'local', 'store.json')
if (!fs.existsSync(file)) {
  console.error('No store at ' + file)
  process.exit(1)
}

const store = JSON.parse(fs.readFileSync(file, 'utf8'))
let changed = 0
const counts: Record<string, number> = {}

for (const opportunity of store.opportunities) {
  if (opportunity.isDemo) continue
  const hit = classifyCategory(String(opportunity.title || '') + ' ' + String(opportunity.summary || ''))
  const name = hit ? hit.name : 'Other'
  if (opportunity.category !== name) {
    opportunity.category = name
    changed += 1
  }
  counts[name] = (counts[name] ?? 0) + 1
}

fs.writeFileSync(file, JSON.stringify(store, null, 2), 'utf8')
console.log('Re-categorized ' + changed + ' records.')
console.log(counts)
