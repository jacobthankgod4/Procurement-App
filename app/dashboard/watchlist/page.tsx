import Link from 'next/link'
import { Card, Empty, PageHeader } from '@/components/ui'
import { OpportunityCard } from '@/components/opportunity-card'
import { getSession } from '@/lib/auth/session'
import { listOpportunities, loadForOrg } from '@/lib/data/store'
import { toggleSaveAction } from '../actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Saved opportunities' }

export default async function WatchlistPage() {
  const session = await getSession()
  const store = await loadForOrg(session?.organisationId ?? 'org-demo')
  const all = await listOpportunities()
  const byId = new Map(all.map((o) => [o.id, o]))
  const savedAll = store.watchlists.flatMap((w) => w.opportunityIds)
  const saved = savedAll.map((id) => byId.get(id)).filter((o): o is NonNullable<typeof o> => Boolean(o))

  return (
    <>
      <PageHeader
        title="Saved opportunities"
        description="Watchlists keep the notices you care about. Removing one changes nothing at the buyer; it only changes this list."
      />

      {saved.length === 0 ? (
        <Empty title="Nothing saved yet" action={<Link href="/opportunities" className="btn-primary">Discover opportunities</Link>}>
          Save an opportunity from its detail page. You can group saves into watchlists.
        </Empty>
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          {saved.map((opportunity) => (
            <div key={opportunity.id} className="space-y-2">
              <OpportunityCard opportunity={opportunity} />
              <form action={toggleSaveAction} className="flex justify-end">
                <input type="hidden" name="opportunityId" value={opportunity.id} />
                <button type="submit" className="btn-ghost btn-sm">
                  Remove from saved
                </button>
              </form>
            </div>
          ))}
        </div>
      )}

      <Card className="mt-6 p-5">
        <h2 className="text-[17.5px] font-semibold">Watchlists</h2>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {store.watchlists.map((w) => (
            <div key={w.id} className="flex items-center justify-between rounded-lg border border-line px-3 py-2">
              <p className="text-[16.5px]">{w.name}</p>
              <span className="num text-[15px] text-ink-400">{w.opportunityIds.length}</span>
            </div>
          ))}
        </div>
      </Card>
    </>
  )
}
