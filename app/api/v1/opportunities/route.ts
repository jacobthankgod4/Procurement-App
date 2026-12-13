import { NextResponse } from 'next/server'
import { z } from 'zod'
import { listOpportunities } from '@/lib/data/store'
import { filterOpportunities } from '@/lib/domain/search'
import { checkRateLimit, clientKey } from '@/lib/rate-limit'

const query = z.object({
  q: z.string().max(120).optional(),
  category: z.string().max(60).optional(),
  country: z.string().max(3).optional(),
  type: z.string().max(30).optional(),
  closing: z.enum(['any', '7', '14', '30', 'open']).optional(),
  sort: z.enum(['relevance', 'closing', 'published']).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(25),
  offset: z.coerce.number().int().min(0).default(0),
})

export async function GET(request: Request) {
  const rl = checkRateLimit(clientKey(request) + ':opp', 60, 60_000)
  if (!rl.allowed) {
    return NextResponse.json({ error: { code: 'RATE_LIMITED', message: 'Too many requests. Try again later.' } }, { status: 429, headers: { 'Retry-After': String(Math.ceil((rl.resetAt - Date.now()) / 1000)) } })
  }
  const url = new URL(request.url)
  const parsed = query.safeParse(Object.fromEntries(url.searchParams))
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: 'INVALID_QUERY', message: parsed.error.issues[0].message } },
      { status: 400 },
    )
  }
  const filters = parsed.data
  const results = filterOpportunities(await listOpportunities(), filters)
  const page = results.slice(filters.offset, filters.offset + filters.limit)
  return NextResponse.json({
    data: page,
    meta: { total: results.length, limit: filters.limit, offset: filters.offset, demo: page.some((o) => o.isDemo) },
  })
}
