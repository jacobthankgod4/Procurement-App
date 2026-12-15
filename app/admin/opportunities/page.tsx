import Link from 'next/link'
import { Badge, Callout, Card, PageHeader } from '@/components/ui'
import { VerificationBadge } from '@/components/opportunity-bits'
import { listOpportunities, verificationFor } from '@/lib/data/store'
import { canPublish } from '@/lib/domain/verification'
import { formatDeadline } from '@/lib/domain/deadline'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Opportunities' }

export default async function AdminOpportunitiesPage({ searchParams }: { searchParams: Promise<{ saved?: string; by?: string }> }) {
  const params = await searchParams
  const all = await listOpportunities()
  const checks = await Promise.all(all.map(async (o) => canPublish(o, await verificationFor(o.id))))
  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Opportunities"
        description="Every stored record with its verification state and the specific reason it cannot be published, where one exists."
      />
      {params.saved && (
        <div className="mb-4">
          <Callout tone="ok" title="Record saved as unreviewed">
            The new record is in the list below. It is not verified. Check the notice, then move it through the
            verification queue.
          </Callout>
        </div>
      )}
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-base min-w-[860px]">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Title</th>
                <th>Buyer</th>
                <th>Deadline</th>
                <th>Verification</th>
                <th>Publish</th>
              </tr>
            </thead>
            <tbody>
              {all.map((o, i) => {
                const check = checks[i]
                return (
                  <tr key={o.id}>
                    <td className="mono text-[15px]">{o.reference}</td>
                    <td>
                      <Link href={`/opportunities/${o.slug}`} className="link text-[15.5px]">
                        {o.title}
                      </Link>
                      {o.isDemo && <Badge tone="warn" className="ml-2">Demo</Badge>}
                    </td>
                    <td className="text-[15.5px]">{o.buyer}</td>
                    <td className="text-[15px]">{formatDeadline(o.deadline)}</td>
                    <td><VerificationBadge status={o.verification} /></td>
                    <td>
                      {check.ok ? (
                        <Badge tone="ok">Ready</Badge>
                      ) : (
                        <span className="text-[16.5px] text-bad">{check.blockers[0]}</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  )
}
