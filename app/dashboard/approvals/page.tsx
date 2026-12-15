import Link from 'next/link'
import { Badge, Callout, Card, Empty, PageHeader } from '@/components/ui'
import { getSession } from '@/lib/auth/session'
import { bidWorkspaces } from '@/lib/data/store'
import { setApprovalStatusAction } from '../actions'
import type { Role } from '@/lib/auth/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Approvals' }

const APPROVER_ROLES: Role[] = ['supplier_owner', 'administrator', 'bid_specialist']

export default async function ApprovalsPage({ searchParams }: { searchParams: Promise<{ sent?: string; error?: string }> }) {
  const params = await searchParams
  const session = await getSession()
  if (!session) return null
  const workspaces = await bidWorkspaces(session.organisationId)
  const canApprove = APPROVER_ROLES.includes(session.role)

  return (
    <>
      <PageHeader
        eyebrow="Approvals"
        title="Bid approval queue"
        description="Review bid workspaces before submission. Only owners and authorised reviewers can approve."
      />
      {params.sent && <div className="mb-4"><Callout tone="ok">Approval updated.</Callout></div>}
      {params.error && <div className="mb-4"><Callout tone="bad">{params.error}</Callout></div>}
      {!canApprove && (
        <div className="mb-4">
          <Callout tone="warn" title="Read only">
            Your role can view the queue but cannot approve or reject.
          </Callout>
        </div>
      )}
      {workspaces.length === 0 ? (
        <Empty title="No bid workspaces yet">
          Save an opportunity and open a bid workspace to start the approval flow.
        </Empty>
      ) : (
        <div className="space-y-3">
          {workspaces.map((w) => (
            <Card key={w.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/opportunities/${w.opportunitySlug}`} className="text-[17.5px] font-medium hover:text-brand-700">
                    {w.opportunityTitle}
                  </Link>
                  <p className="mt-0.5 text-[15.5px] text-ink-400">
                    Stage: {w.stage} · Created {new Date(w.createdAt).toLocaleDateString()}
                  </p>
                  {w.approvalNote && <p className="mt-1 text-[15.5px] text-ink-500">Note: {w.approvalNote}</p>}
                </div>
                <Badge tone={w.approvalStatus === 'approved' ? 'ok' : w.approvalStatus === 'rejected' ? 'bad' : w.approvalStatus === 'pending_approval' ? 'warn' : 'neutral'}>
                  {w.approvalStatus.replace('_', ' ')}
                </Badge>
              </div>
              {canApprove && (
                <form action={setApprovalStatusAction} className="mt-3 flex flex-wrap items-end gap-2">
                  <input type="hidden" name="workspaceId" value={w.id} />
                  <div className="flex-1 min-w-[180px]">
                    <label className="label" htmlFor={`note-${w.id}`}>Note (optional)</label>
                    <input id={`note-${w.id}`} name="note" className="input" placeholder="Reason or comment" />
                  </div>
                  <button type="submit" name="status" value="approved" className="btn-primary btn-sm">Approve</button>
                  <button type="submit" name="status" value="rejected" className="btn-secondary btn-sm">Reject</button>
                  <button type="submit" name="status" value="pending_approval" className="btn-ghost btn-sm">Request review</button>
                </form>
              )}
            </Card>
          ))}
        </div>
      )}
    </>
  )
}