import Link from 'next/link'
import { Badge, Callout, Card, Empty, PageHeader, Stat } from '@/components/ui'
import { OpportunityCard } from '@/components/opportunity-card'
import { getSession } from '@/lib/auth/session'
import { listOpportunities, loadForOrg, savedIds } from '@/lib/data/store'
import { resolveDeadline } from '@/lib/domain/deadline'
import { scoreMatch } from '@/lib/domain/matching'
import { filterOpportunities } from '@/lib/domain/search'
import { plural } from '@/lib/utils'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Dashboard' }

export default async function DashboardPage() {
  const session = await getSession()
  const store = await loadForOrg(session?.organisationId ?? 'org-demo')
  const all = await listOpportunities()
  const saved = await savedIds(session?.organisationId)
  const open = filterOpportunities(all, { closing: 'open' })
  const closingSoon = open.filter((o) => {
    const r = resolveDeadline(o.deadline)
    return r.valid && !r.expired && (r.hoursLeft ?? 0) < 24 * 14
  })
  const profileIsReal = Boolean(store.organisation.profileSavedAt)
  const recommended = profileIsReal
    ? all
        .map((o) => ({ o, match: scoreMatch(store.organisation, o) }))
        .filter((x) => x.match.score > 0)
        .sort((a, b) => b.match.score - a.match.score)
        .slice(0, 3)
    : []

  return (
    <>
      <PageHeader
        eyebrow="Overview"
        title={`Hello${session?.name ? ', ' + session.name.split(' ')[0] : ''}`}
        description="Your shortlist, recommendations and deadlines in one place."
        actions={
          <Link href="/opportunities" className="btn-primary btn-sm">
            Discover opportunities
          </Link>
        }
      />

      {session?.preview && (
        <div className="mb-5">
          <Callout tone="warn" title="Preview workspace">
            Records marked Demo are fictional. Use a configured account and database to see real accounts and real
            opportunities.
          </Callout>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Saved" value={saved.length} hint={plural(saved.length, 'opportunity') + ' on a watchlist'} />
        <Stat label="Open records" value={open.length} hint="Deadline still in the future" tone="ok" />
        <Stat label="Closing within 14 days" value={closingSoon.length} hint="Check the zone on each notice" tone="warn" />
        <Stat label="Profile complete" value={`${store.organisation.profileComplete}%`} hint="A fuller profile sharpens the match" tone="brand" />
      </div>

      {!profileIsReal && (
        <Card className="mb-6 p-5">
          <h2 className="text-[19px] font-semibold">Get started (supplier onboarding)</h2>
          <p className="mt-1 text-[15.5px] text-ink-500">Complete these steps to unlock matching and recommendations.</p>
          <ul className="mt-3 space-y-2 text-[16.5px] text-ink-500">
            <li>· {store.organisation.name ? '✓' : '○'} Save your business profile</li>
            <li>· {store.organisation.categories.length ? '✓' : '○'} Add at least one category</li>
            <li>· {store.organisation.products.length ? '✓' : '○'} List your products or services</li>
            <li>· {store.organisation.coverage.length ? '✓' : '○'} Set where you deliver</li>
            <li>· Upload bid documents in the profile page</li>
          </ul>
          <div className="mt-3">
            <Link href="/dashboard/profile" className="btn-primary btn-sm">Complete profile</Link>
          </div>
        </Card>
      )}

      <div className="mt-6 grid gap-5 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[19px] font-semibold">Recommended for you</h2>
          <p className="mt-1 text-[15.5px] text-ink-500">Ranked by the match score, which explains itself.</p>
          <ul className="mt-3 space-y-3">
            {recommended.map(({ o, match }) => (
              <li key={o.id} className="flex items-start justify-between gap-3 border-b border-line pb-3 last:border-0 last:pb-0">
                <div>
                  <Link href={`/opportunities/${o.slug}`} className="text-[17px] font-medium hover:text-brand-700">
                    {o.title}
                  </Link>
                  <p className="mt-0.5 text-[16.5px] text-ink-400">
                    {o.buyer} · {o.countryName}
                  </p>
                </div>
                <Badge tone={match.score >= 70 ? 'ok' : match.score >= 45 ? 'warn' : 'neutral'}>{match.score}%</Badge>
              </li>
            ))}
            {recommended.length === 0 && <li className="text-[16.5px] text-ink-500">Add products to your profile to see recommendations.</li>}
          </ul>
        </Card>

        <Card className="p-5">
          <h2 className="text-[19px] font-semibold">Your activity</h2>
          <ul className="mt-3 space-y-2.5">
            {store.activity.slice(0, 6).map((event) => (
              <li key={event.id} className="flex gap-2 text-[15.5px] text-ink-500">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand" aria-hidden />
                <span>
                  {event.what}
                  <span className="block text-[15.5px] text-ink-400">{new Date(event.at).toLocaleString()}</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[19px] font-semibold">Closing soon</h2>
          <Link href="/dashboard/watchlist" className="text-[15.5px] link">
            View saved list
          </Link>
        </div>
        {closingSoon.length ? (
          <div className="grid gap-3 lg:grid-cols-2">
            {closingSoon.slice(0, 4).map((o) => (
              <OpportunityCard key={o.id} opportunity={o} />
            ))}
          </div>
        ) : (
          <Empty title="Nothing closes in the next two weeks">New notices appear here as they are published and checked.</Empty>
        )}
      </div>
    </>
  )
}
