import { runDiscovery } from '../lib/connectors/discovery.ts'

function arg(name: string, fallback: string): string {
  const hit = process.argv.find((a) => a.startsWith('--' + name + '='))
  return hit ? hit.slice(name.length + 3) : fallback
}

const limit = Number(arg('limit', '12'))
const days = Number(arg('days', '120'))
const source = arg('source', 'all')
const dryRun = process.argv.includes('--dry-run')
const sources = source === 'all' ? undefined : source.split(',')

runDiscovery({ limit, days, sources, dryRun })
  .then((r) => {
    console.log(JSON.stringify(r, null, 2))
  })
  .catch((e) => {
    console.error('Discovery failed:', e && e.message)
    process.exit(1)
  })
