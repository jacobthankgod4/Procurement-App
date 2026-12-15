import Link from 'next/link'
import { SlidersHorizontal } from 'lucide-react'
import { OpportunityCard } from '@/components/opportunity-card'
import { Badge, Card, Empty, SectionHeading } from '@/components/ui'
import { listOpportunities, loadForOrg } from '@/lib/data/store'
import { opportunityStats } from '@/lib/data/stats'
import { filterOpportunities, type Filters } from '@/lib/domain/search'
import { getSession } from '@/lib/auth/session'
import { scoreMatch } from '@/lib/domain/matching'
import { titleCase } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams
  const hasFilter = Object.values(params).some((value) =>
    Array.isArray(value) ? value.length > 0 : Boolean(value),
  )
  return {
    title: 'Discover procurement opportunities',
    description: 'Search and filter published procurement opportunities by category, buyer, country, type and closing date.',
    alternates: { canonical: '/opportunities' },
    robots: hasFilter ? { index: false, follow: true } : { index: true, follow: true },
  }
}

type Params = { [key: string]: string | string[] | undefined }

export default async function OpportunitiesPage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams
  const pick = (key: string) => (typeof params[key] === 'string' ? (params[key] as string) : '')
  const scopeParam = pick('scope')
  const filters: Filters = {
    q: pick('q'),
    category: pick('category'),
    country: pick('country'),
    type: pick('type'),
    verification: pick('verification'),
    state: pick('state'),
    research: (pick('research') as Filters['research']) || '',
    bidderScope: scopeParam === 'individual' || scopeParam === 'company' || scopeParam === 'any' ? (scopeParam as Filters['bidderScope']) : undefined,
    closing: (pick('closing') as Filters['closing']) || 'any',
    sort: (pick('sort') as Filters['sort']) || 'relevance',
  }

  const session = await getSession()
  const all = await listOpportunities()
  const stats = opportunityStats(all)
  const org = session ? (await loadForOrg(session.organisationId)).organisation : null
  const profileIsReal = Boolean(org?.profileSavedAt)
  const accountType = org?.accountType ?? (session ? 'company' : null)
  // When the user has not chosen a scope filter, show only opportunities that
  // match their account type. Individuals see individual and any-scope notices;
  // companies see company and any-scope notices.
  let scopedAll = all
  if (!scopeParam && accountType) {
    const allowed = accountType === 'individual' ? ['individual', 'any'] : ['company', 'any']
    scopedAll = all.filter((o) => allowed.includes(o.bidderScope))
  }
  const results = filterOpportunities(scopedAll, filters)
  const matchFor = (o: (typeof all)[number]) => (profileIsReal ? scoreMatch(org!, o).score : null)
  const categories = [...new Set(all.map((o) => o.category))].sort()
  /* Dedupe by code: a new tuple per record defeats Set, which duplicated options. */
  const countries = [...new Map(all.map((o) => [o.country, o.countryName] as const)).entries()].sort((a, b) => a[1].localeCompare(b[1]))
  const types = [...new Set(all.map((o) => o.type))].sort()
  const states = [...new Set(all.filter((o) => o.country === 'NG' && o.state).map((o) => o.state as string))].sort()

  return (
    <div className="container-page py-10">
      <SectionHeading
        eyebrow="Discover"
        title="Published procurement opportunities"
        description="Search by keyword, category, buyer, place, type or closing date. Every record shows its source and its verification state."
      />
      {!session && (
        <div className="mb-6 rounded-xl border border-secondary-100 bg-secondary-50 px-4 py-3 text-[16.5px] text-secondary-700">
          <strong>Tip:</strong> Create a free profile to see a fit score on every opportunity and get recommendations ranked for your business.
          {' '}
          <Link href="/register" className="font-semibold underline">Get started</Link>
        </div>
      )}
      {session && accountType && (
        <div className="mb-6 rounded-xl border border-line bg-white px-4 py-3 text-[16.5px] text-ink-500">
          Showing opportunities open to <strong className="text-ink">{accountType === 'individual' ? 'individual consultants' : 'companies'}</strong>.
          {' '}Change your account type in your profile, or use the bidder scope filter to see all notices.
        </div>
      )}
      <div className="mb-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="px-4 py-3">
          <p className="text-[15px] uppercase tracking-[0.05em] text-ink-400">Published</p>
          <p className="num text-[25px] font-semibold">{stats.total}</p>
        </Card>
        <Card className="px-4 py-3">
          <p className="text-[15px] uppercase tracking-[0.05em] text-ink-400">Open now</p>
          <p className="num text-[25px] font-semibold">{stats.open}</p>
        </Card>
        <Card className="px-4 py-3">
          <p className="text-[15px] uppercase tracking-[0.05em] text-ink-400">Nigeria</p>
          <p className="num text-[25px] font-semibold">{stats.nigeria}</p>
        </Card>
        <Card className="px-4 py-3">
          <p className="text-[15px] uppercase tracking-[0.05em] text-ink-400">Research complete</p>
          <p className="num text-[25px] font-semibold">{stats.researchComplete}</p>
        </Card>
      </div>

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
            {states.length > 0 && (
              <div>
                <label htmlFor="state" className="label">
                  Nigerian state
                </label>
                <select id="state" name="state" defaultValue={filters.state} className="input">
                  <option value="">All states</option>
                  {states.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            )}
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
              <label htmlFor="scope" className="label">
                Bidder scope
              </label>
              <select id="scope" name="scope" defaultValue={scopeParam} className="input">
                <option value="">My account type</option>
                <option value="individual">Individual consultants</option>
                <option value="company">Companies</option>
                <option value="any">Unrestricted</option>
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
              <label htmlFor="research" className="label">
                Research status
              </label>
              <select id="research" name="research" defaultValue={filters.research} className="input">
                <option value="">Any status</option>
                <option value="complete">Research complete</option>
                <option value="in_progress">Research in progress</option>
                <option value="listed">Listing only</option>
                <option value="incomplete">Research incomplete</option>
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
            <p className="text-[16.5px] text-ink-500">
              <span className="num font-semibold text-ink">{results.length}</span> of {stats.total} published records
              {filters.q ? (
                <>
                  {' '}
                  for <span className="font-medium text-ink">“{filters.q}”</span>
                </>
              ) : null}
              {profileIsReal && ' · fit badge shown where your profile matches'}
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
                <OpportunityCard key={o.id} opportunity={o} matchScore={matchFor(o)} />
              ))}
            </div>
          ) : (
            <Empty
              title="No opportunity matches these filters"
              action={
                <Link href="/opportunities" className="btn-secondary">
                  Clear all filters
                </Link>
              }
            >
              Try a broader keyword, remove the closing-date limit, or change the category. Search looks in title, summary, buyer, reference, category and tags.
            </Empty>
          )}
        </div>
      </div>
    </div>
  )
}
