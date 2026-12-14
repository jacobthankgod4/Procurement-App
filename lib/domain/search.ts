import type { Opportunity } from './types'
import { resolveDeadline } from './deadline.ts'
import { assessResearch, type ResearchStage } from './research.ts'

export interface Filters {
  q?: string
  category?: string
  country?: string
  type?: string
  verification?: string
  status?: string
  buyer?: string
  state?: string
  research?: ResearchStage | ''
  bidderScope?: 'individual' | 'company' | 'any'
  closing?: 'any' | '7' | '14' | '30' | 'open'
  sort?: 'relevance' | 'closing' | 'published'
}

export function distinct<T>(values: T[]): T[] {
  return [...new Set(values)]
}

function haystack(o: Opportunity) {
  return [o.title, o.summary, o.reference, o.buyer, o.category, o.subcategory ?? '', o.tags.join(' ')]
    .join(' ')
    .toLowerCase()
}

export function filterOpportunities(all: Opportunity[], filters: Filters, now = new Date()): Opportunity[] {
  const q = (filters.q ?? '').trim().toLowerCase()
  const hits = all.filter((o) => {
    if (q && !haystack(o).includes(q)) return false
    if (filters.category && o.category !== filters.category) return false
    if (filters.country && o.country !== filters.country) return false
    if (filters.type && o.type !== filters.type) return false
    if (filters.verification && o.verification !== filters.verification) return false
    if (filters.status && o.status !== filters.status) return false
    if (filters.buyer && !o.buyer.toLowerCase().includes(filters.buyer.toLowerCase())) return false
    if (filters.state && (o.state ?? '').toLowerCase() !== filters.state.toLowerCase()) return false
    if (filters.research && assessResearch(o).stage !== filters.research) return false
    if (filters.bidderScope && o.bidderScope !== filters.bidderScope) return false
    if (filters.closing && filters.closing !== 'any' && filters.closing !== 'open') {
      const resolved = resolveDeadline(o.deadline, now)
      if (!resolved.valid || resolved.expired) return false
      const days = (resolved.hoursLeft ?? 0) / 24
      if (days > Number(filters.closing)) return false
    }
    if (filters.closing === 'open') {
      const resolved = resolveDeadline(o.deadline, now)
      if (!resolved.valid || resolved.expired) return false
    }
    return true
  })

  const sort = filters.sort ?? 'relevance'
  if (sort === 'closing') {
    hits.sort((a, b) => {
      const av = resolveDeadline(a.deadline, now).utc ?? '9999'
      const bv = resolveDeadline(b.deadline, now).utc ?? '9999'
      return av.localeCompare(bv)
    })
  } else if (sort === 'published') {
    hits.sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
  } else if (q) {
    /* Title matches rank above summary matches; no paid placement influences order. */
    hits.sort((a, b) => Number(b.title.toLowerCase().includes(q)) - Number(a.title.toLowerCase().includes(q)))
  }
  return hits
}

export function countsBy<T extends string>(items: Opportunity[], pick: (o: Opportunity) => T) {
  const out = {} as Record<T, number>
  for (const item of items) {
    const key = pick(item)
    out[key] = (out[key] ?? 0) + 1
  }
  return out
}
