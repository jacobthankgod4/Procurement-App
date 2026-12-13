import { NextResponse } from 'next/server'
import { runDiscovery } from '@/lib/connectors/discovery'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

/**
 * Scheduled discovery run.
 *
 * Call this from a scheduler (GitHub Actions, a cron host, or the platform's own
 * scheduler). It is protected by CRON_SECRET (or the older JOB_SECRET).
 */
async function handle(request: Request) {
  const secret = process.env.CRON_SECRET || process.env.JOB_SECRET
  if (!secret) {
    return NextResponse.json({ error: { code: 'NOT_CONFIGURED', message: 'CRON_SECRET is not set.' } }, { status: 503 })
  }
  const url = new URL(request.url)
  const header = request.headers.get('authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : (url.searchParams.get('secret') || '')
  if (token !== secret) {
    return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Invalid cron secret.' } }, { status: 401 })
  }

  const limit = Number(url.searchParams.get('limit') || '60')
  const days = Number(url.searchParams.get('days') || '120')
  const source = url.searchParams.get('source') || 'all'
  const dryRun = url.searchParams.get('dryRun') === '1'
  const sources = source === 'all' ? undefined : source.split(',')

  try {
    const result = await runDiscovery({ limit, days, sources, dryRun })
    return NextResponse.json({ data: { ranAt: new Date().toISOString(), ...result } })
  } catch (e: any) {
    return NextResponse.json({ error: { code: 'SYNC_FAILED', message: e && e.message } }, { status: 500 })
  }
}

export const GET = handle
export const POST = handle
