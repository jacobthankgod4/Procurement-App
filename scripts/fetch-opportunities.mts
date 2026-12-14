import fs from 'node:fs'
import { runDiscovery } from '../lib/connectors/discovery.ts'

/**
 * Read key=value pairs from .env.local. The connector writes to the hosted
 * database, so the run needs the same environment a server request would see.
 */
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

loadEnv()

const limit = Number(arg('limit', '12'))
const days = Number(arg('days', '120'))
const source = arg('source', 'all')
const africaShare = Number(arg('africaShare', '0.65'))
const dryRun = process.argv.includes('--dry-run')
const sources = source === 'all' ? undefined : source.split(',')

runDiscovery({ limit, days, sources, dryRun, africaShare })
  .then((r) => {
    console.log(JSON.stringify(r, null, 2))
  })
  .catch((e) => {
    console.error('Discovery failed:', e && e.message)
    process.exit(1)
  })
