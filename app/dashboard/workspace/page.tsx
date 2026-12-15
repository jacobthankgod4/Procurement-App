import Link from 'next/link'
import { Badge, Callout, Card, Empty, PageHeader } from '@/components/ui'
import { getSession } from '@/lib/auth/session'
import { listOpportunities, loadForOrg, savedIds } from '@/lib/data/store'
import { getRequirementTicks } from '@/lib/data/supabase-userdata'
import { titleCase } from '@/lib/utils'
import { requirementAction } from '../actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Bid workspace' }

export default async function WorkspacePage() {
  const session = await getSession()
  const orgId = session?.organisationId ?? 'org-demo'
  const store = await loadForOrg(orgId)
  const saved = new Set(await savedIds(orgId))
  const inProgress = (await listOpportunities()).filter((o) => saved.has(o.id))
  if (orgId !== 'org-demo') {
    for (const o of inProgress) {
      const ticks = await getRequirementTicks(orgId, o.slug)
      for (const r of o.requirements) {
        if (ticks[r.id]) r.status = ticks[r.id] as any
      }
    }
  }

  return (
    <>
      <PageHeader
        title="Bid workspace"
        description="One workspace per saved opportunity: the requirements, the documents you hold, and what is still missing."
      />

      <Callout tone="info" title="What a tick means">
        A tick records that you hold the evidence. It is not the buyer&apos;s decision, and this platform does not submit
        anything on your behalf.
      </Callout>

      <div className="mt-4 space-y-4">
        {inProgress.length === 0 && (
          <Empty title="No workspace yet" action={<Link href="/opportunities" className="btn-primary">Find an opportunity</Link>}>
            Save an opportunity, then return here to build its checklist.
          </Empty>
        )}
        {inProgress.map((opportunity) => {
          const mandatory = opportunity.requirements.filter((r) => r.mandatory)
          const held = mandatory.filter((r) => r.status === 'satisfied').length
          return (
            <Card key={opportunity.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/opportunities/${opportunity.slug}`} className="text-[18px] font-semibold hover:text-brand-700">
                    {opportunity.title}
                  </Link>
                  <p className="mt-0.5 text-[15px] text-ink-400">
                    {opportunity.reference} · {opportunity.buyer}
                  </p>
                </div>
                <Badge tone={held === mandatory.length ? 'ok' : 'warn'}>
                  {held}/{mandatory.length} mandatory held
                </Badge>
              </div>

              <ul className="mt-3 divide-y divide-line">
                {opportunity.requirements.map((r) => (
                  <li key={r.id} className="flex items-start justify-between gap-3 py-2.5">
                    <div>
                      <p className="text-[16.5px]">{r.text}</p>
                      <p className="mt-0.5 text-[16.5px] text-ink-400">
                        {titleCase(r.kind)} · {r.mandatory ? 'mandatory' : 'scored'}
                      </p>
                    </div>
                    <form action={requirementAction}>
                      <input type="hidden" name="opportunityId" value={opportunity.id} />
                      <input type="hidden" name="requirementId" value={r.id} />
                      <button type="submit" className={r.status === 'satisfied' ? 'btn-secondary btn-sm' : 'btn-primary btn-sm'}>
                        {r.status === 'satisfied' ? 'Held' : 'Mark held'}
                      </button>
                    </form>
                  </li>
                ))}
                {opportunity.requirements.length === 0 && (
                  <li className="py-3 text-[15.5px] text-ink-500">This record has no structured requirement yet.</li>
                )}
              </ul>

              <div className="mt-3 rounded-lg bg-canvas p-3">
                <p className="text-[16.5px] font-semibold uppercase tracking-[0.06em] text-ink-400">Private documents</p>
                <p className="mt-1 text-[15.5px] text-ink-500">
                  Document upload is not enabled yet. Nothing you type here leaves this machine.
                </p>
              </div>
            </Card>
          )
        })}
      </div>

      <p className="mt-4 text-[15px] text-ink-400">
        Reminder: the buyer&apos;s own notice and bidding document are the authority for every requirement.
      </p>
    </>
  )
}
