import Link from 'next/link'
import { Badge, Callout, Card, PageHeader, Stat } from '@/components/ui'
import { listOpportunities } from '@/lib/data/store'
import { COUNTING_RULES, opportunityStats } from '@/lib/data/stats'
import { assessResearch } from '@/lib/domain/research'
import { formatDeadline } from '@/lib/domain/deadline'
import { money } from '@/lib/utils'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Data quality' }

export default async function AdminDataQualityPage() {
  const all = await listOpportunities()
  const stats = opportunityStats(all)
  const byVerification = new Map<string, number>()
  for (const o of all) byVerification.set(o.verification, (byVerification.get(o.verification) ?? 0) + 1)

  const scored = all.map((o) => ({ o, research: assessResearch(o) })).sort((a, b) => a.research.score - b.research.score)
  const worst = scored.slice(0, 12)

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Data quality"
        description="How complete the published inventory is. Every figure uses the same counting rules as the public pages."
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Published records" value={stats.total} hint="The public list" />
        <Stat label="Research complete" value={stats.researchComplete} tone={stats.researchComplete ? 'ok' : 'warn'} hint="All nine evidence steps done" />
        <Stat label="Listing only" value={stats.researchListedOnly} tone="warn" hint="Requirements not extracted" />
        <Stat label="Verified" value={stats.verified} tone={stats.verified ? 'ok' : 'warn'} hint="Signed verification" />
        <Stat label="No deadline" value={stats.missingDeadline} tone={stats.missingDeadline ? 'bad' : 'ok'} hint="Cannot be scheduled" />
        <Stat label="Requirements missing" value={stats.requirementsNotExtracted} tone={stats.requirementsNotExtracted ? 'bad' : 'ok'} hint="Notice not read yet" />
        <Stat label="Zone assumed" value={stats.assumedZone} tone="warn" hint="Taken from buyer country, not the notice" />
        <Stat label="No source URL" value={stats.missingSourceUrl} tone={stats.missingSourceUrl ? 'bad' : 'ok'} hint="Cannot be traced" />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[19px] font-semibold">Counting rules</h2>
          <p className="mt-1 text-[15.5px] text-ink-500">One module counts for every screen: home, browse and admin.</p>
          <dl className="mt-3 space-y-2">
            {COUNTING_RULES.map((rule) => (
              <div key={rule.label} className="border-b border-line pb-2 last:border-0">
                <dt className="text-[16.5px] font-medium">{rule.label}</dt>
                <dd className="text-[15.5px] text-ink-500">{rule.rule}</dd>
              </div>
            ))}
          </dl>
        </Card>

        <Card className="p-5">
          <h2 className="text-[19px] font-semibold">Verification distribution</h2>
          <ul className="mt-3 space-y-2">
            {[...byVerification.entries()].sort((a, b) => b[1] - a[1]).map(([status, count]) => (
              <li key={status} className="flex items-center justify-between gap-3 border-b border-line pb-2 last:border-0">
                <span className="text-[16.5px] capitalize">{status.replace(/_/g, ' ')}</span>
                <Badge tone={status === 'verified' ? 'ok' : status === 'unreviewed' ? 'warn' : 'neutral'}>{count}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {stats.researchComplete < stats.total && (
        <div className="mt-4">
          <Callout tone="warn" title="The full-price report is not on sale for most records">
            {stats.total - stats.researchComplete} of {stats.total} published records do not pass the research check. The
            detail page does not offer the ₦4,900 report for those records. The sample report explains what a completed
            report contains.
          </Callout>
        </div>
      )}

      <Card className="mt-4 overflow-hidden">
        <div className="border-b border-line px-4 py-3">
          <h2 className="text-[19px] font-semibold">Lowest research scores</h2>
          <p className="text-[15.5px] text-ink-500">The next records a reviewer should work on.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="table-base min-w-[760px]">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Title</th>
                <th>Deadline</th>
                <th>Score</th>
                <th>First blocker</th>
                <th>Value</th>
              </tr>
            </thead>
            <tbody>
              {worst.map(({ o, research }) => (
                <tr key={o.id}>
                  <td className="mono text-[15px]">{o.reference}</td>
                  <td>
                    <Link href={`/opportunities/${o.slug}`} className="link text-[15.5px]">
                      {o.title.slice(0, 70)}
                    </Link>
                  </td>
                  <td className="text-[15px]">{formatDeadline(o.deadline)}</td>
                  <td className="num text-[15.5px]">{research.score}%</td>
                  <td className="text-[15.5px] text-ink-500">{research.blockers[0] ?? 'None'}</td>
                  <td className="text-[15.5px]">
                    {o.estimatedValue ? money(o.estimatedValue, o.currency ?? 'NGN') : 'Not stated'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
