import { NextResponse } from 'next/server'
import { integrations } from '@/lib/config'

export const dynamic = 'force-dynamic'

export function GET() {
  const list = integrations()
  return NextResponse.json({
    status: 'ok',
    time: new Date().toISOString(),
    integrations: list.map((i) => ({ id: i.id, state: i.state })),
    configured: list.filter((i) => i.state !== 'not_configured').length,
    total: list.length,
  })
}
