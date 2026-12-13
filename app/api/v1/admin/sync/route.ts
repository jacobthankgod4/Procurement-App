import { NextResponse } from 'next/server'
import { runDiscovery } from '@/lib/connectors/discovery'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const secret = process.env.JOB_SECRET
  if (!secret) {
    return NextResponse.json({ error: { code: 'NOT_CONFIGURED', message: 'JOB_SECRET is not set.' } }, { status: 503 })
  }
  const header = request.headers.get('authorization') || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : (request.headers.get('x-job-secret') || '')
  if (token !== secret) {
    return NextResponse.json({ error: { code: 'UNAUTHORIZED', message: 'Invalid job secret.' } }, { status: 401 })
  }
  const url = new URL(request.url)
  const limit = Number(url.searchParams.get('limit') || '12')
  const days = Number(url.searchParams.get('days') || '120')
  const source = url.searchParams.get('source') || 'all'
  const dryRun = url.searchParams.get('dryRun') === '1'
  const sources = source === 'all' ? undefined : source.split(',')
  try {
    const result = await runDiscovery({ limit, days, sources, dryRun })
    return NextResponse.json({ data: result })
  } catch (e: any) {
    return NextResponse.json({ error: { code: 'SYNC_FAILED', message: e && e.message } }, { status: 500 })
  }
}
