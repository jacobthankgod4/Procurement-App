import Link from 'next/link'
import { Badge, Card, PageHeader, Stat } from '@/components/ui'
import { listOpportunities } from '@/lib/data/store'
import { assessResearch } from '@/lib/domain/research'
import { formatDeadline } from '@/lib/domain/deadline'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Research queue' }

export default async function AdminResearchQueuePage() {
  const all = await listOpportunities()
  const rows = all.map((o) => ({ o, research: assessResearch(o) })).sort((a, b) => a.research.score - b.research.score)

  return (
    <>
      <PageHeader eyebrow="Admin" title="Research queue" description="Opportunities ordered by research completeness. Work from the bottom up." />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Published" value={all.length} />
        <Stat label="Research complete" value={rows.filter((r) => r.research.stage === 'complete').length} tone="ok" />
        <Stat label="Listed only" value={rows.filter((r) => r.research.stage === 'listed').length} tone="warn" />
        <Stat label="Incomplete" value={rows.filter((r) => r.research.stage === 'incomplete').length} tone="bad" />
      </div>
      <Card className="mt-4 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-base min-w-[900px]">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Title</th>
                <th>Country</th>
                <th>Deadline</th>
                <th>Stage</th>
                <th>Score</th>
                <th>First blocker</th>
                <th>Reviewer</th>
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 60).map(({ o, research }) => (
                <tr key={o.id}>
                  <td className="mono text-[12px]">{o.reference}</td>
                  <td>
                    <Link href={`/opportunities/${o.slug}`} className="link text-[12.5px]">
                      {o.title.slice(0, 60)}
                    </Link>
                  </td>
                  <td className="text-[12.5px]">{o.country}</td>
                  <td className="text-[12px]">{formatDeadline(o.deadline)}</td>
                  <td className="text-[12.5px]">{research.label}</td>
                  <td className="num text-[12.5px]">{research.score}%</td>
                  <td className="text-[12.5px] text-ink-500">{research.blockers[0] ?? 'None'}</td>
                  <td className="text-[12.5px]">{o.reviewedBy ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <p className="mt-3 text-[12.5px] text-ink-400">Showing the 60 lowest-scoring records. Assignment and notes are stored on the opportunity row (assigned_reviewer, review_notes, review_priority) and edited through the verification queue.</p>
    </>
  )
}
