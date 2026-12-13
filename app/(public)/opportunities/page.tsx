import Link from 'next/link'
import { SlidersHorizontal } from 'lucide-react'
import { OpportunityCard } from '@/components/opportunity-card'
import { Badge, Card, Empty, SectionHeading } from '@/components/ui'
import { listOpportunities } from '@/lib/data/store'
import { filterOpportunities, type Filters } from '@/lib/domain/search'
import { titleCase } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Discover procurement opportunities',
  description: 'Search and filter published procurement opportunities by category, buyer, country, type and closing date.',
}

type Params = { [key: string]: string | string[] | undefined }

export default async function OpportunitiesPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams
  const pick = (key: string) => (typeof params[key] === 'string' ? (params[key] as string) : '')
  const filters: Filters = {
    q: pick('q'),
    category: pick('category'),
    country: pick('country'),
    type: pick('type'),
    verification: pick('verification'),
    closing: (pick('closing') as Filters['closing']) || 'any',
    sort: (pick('sort') as Filters['sort']) || 'relevance',
  }

  const all = await listOpportunities()
  const results = filterOpportunities(all, filters)
  const categories = [...new Set(all.map((o) => o.category))].sort()
  /* Dedupe by code: a new tuple per record defeats Set, which duplicated options. */
  const countries = [...new Map(all.map((o) => [o.country, o.countryName] as const)).entries()].sort((a, b) => a[1].localeCompare(b[1]))
  const types = [...new Set(all.map((o) => o.type))].sort()

  return (
    <div className="container-page py-10">
      <SectionHeading
        eyebrow="Discover"
        title="Published procurement opportunities"
        description="Search by keyword, category, buyer, place, type or closing date. Every record shows its source and its verification state."
      />
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <Card as="section" className="h-fit p-4">
          <form className="space-y-4">
            <div>
              <label htmlFor="q" className="label">
                Keyword
              </label>
              <input id="q" name="q" defaultValue={filters.q} placeholder="wheelchair, solar…" className="input" />
            </div>
            <div>
              <label htmlFor="category" className="label">
                Category
              </label>
              <select id="category" name="category" defaultValue={filters.category} className="input">
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {titleCase(c)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="country" className="label">
                Country
              </label>
              <select id="country" name="country" defaultValue={filters.country} className="input">
                <option value="">All countries</option>
                {countries.map(([code, name]) => (
                  <option key={code} value={code}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="type" className="label">
                Opportunity type
              </label>
              <select id="type" name="type" defaultValue={filters.type} className="input">
                <option value="">Any type</option>
                {types.map((t) => (
                  <option key={t} value={t}>
                    {titleCase(t)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="closing" className="label">
                Closing within
              </label>
              <select id="closing" name="closing" defaultValue={filters.closing} className="input">
                <option value="any">Any date</option>
                <option value="open">Still open</option>
                <option value="7">7 days</option>
                <option value="14">14 days</option>
                <option value="30">30 days</option>
              </select>
            </div>
            <div>
              <label htmlFor="verification" className="label">
                Verification
              </label>
              <select id="verification" name="verification" defaultValue={filters.verification} className="input">
                <option value="">Any state</option>
                <option value="verified">Verified</option>
                <option value="source_confirmed">Source confirmed</option>
                <option value="under_review">Under review</option>
                <option value="unreviewed">Unreviewed</option>
              </select>
            </div>
            <div>
              <label htmlFor="sort" className="label">
                Sort
              </label>
              <select id="sort" name="sort" defaultValue={filters.sort} className="input">
                <option value="relevance">Relevance</option>
                <option value="closing">Closing soonest</option>
                <option value="published">Newest published</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="btn-primary flex-1">
                Apply filters
              </button>
              <Link href="/opportunities" className="btn-secondary">
                Clear
              </Link>
            </div>
          </form>
        </Card>

        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] text-ink-500">
              <span className="num font-semibold text-ink">{results.length}</span> of {all.length} records
              {filters.q ? (
                <>
                  {' '}
                  for <span className="font-medium text-ink">“{filters.q}”</span>
                </>
              ) : null}
            </p>
            <div className="flex items-center gap-2">
              <Badge tone="neutral">
                <SlidersHorizontal className="h-3 w-3" aria-hidden /> Live results
              </Badge>
            </div>
          </div>

          {results.length ? (
            <div className="space-y-3">
              {results.map((o) => (
                <OpportunityCard key={o.id} opportunity={o} />
              ))}
            </div>
          ) : (
            <Empty
              title="No opportunity matches these filters"
              action={
                <Link href="/opportunities" className="btn-secondary">
                  Clear filters
                </Link>
              }
            >
                            Try a broader keyword or remove the closing-date limit.
            </Empty>
          )}
        </div>
      </div>
    </div>
  )
}
