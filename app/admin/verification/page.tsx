import Link from 'next/link'
import { Badge, Callout, Card, PageHeader } from '@/components/ui'
import { VerificationBadge } from '@/components/opportunity-bits'
import { listOpportunities, verificationFor } from '@/lib/data/store'
import { CHECKLIST, TRANSITIONS, canPublish } from '@/lib/domain/verification'
import { reviewAction } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Verification queue' }

export default async function VerificationQueuePage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const params = await searchParams
  const all = (await listOpportunities()).filter((o) => !['archived'].includes(o.verification))
  const records = await Promise.all(all.map((o) => verificationFor(o.id)))

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Verification queue"
        description="Check the record against its source, tick the list, name yourself, and move the status. A verified record still needs every item ticked."
      />

      {params.saved && <div className="mb-4"><Callout tone="ok">Verification updated.</Callout></div>}
      {params.error && <div className="mb-4"><Callout tone="bad" title="Not saved">{params.error}</Callout></div>}

      <div className="space-y-4">
        {all.map((o, i) => {
          const record = records[i]
          const check = canPublish(o, record)
          const moves = TRANSITIONS[o.verification] ?? []
          return (
            <Card key={o.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/opportunities/${o.slug}`} className="text-[17.5px] font-semibold hover:text-brand-700">
                    {o.title}
                  </Link>
                  <p className="mt-0.5 text-[15px] text-ink-400">
                    {o.reference} · {o.buyer} · source: {o.source.name}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <VerificationBadge status={o.verification} />
                  {o.isDemo && <Badge tone="warn">Demo</Badge>}
                </div>
              </div>

              {!check.ok && (
                <ul className="mt-2 space-y-0.5">
                  {check.blockers.map((b) => (
                    <li key={b} className="text-[16.5px] text-bad">· {b}</li>
                  ))}
                </ul>
              )}

              <details className="mt-3 rounded-lg border border-line bg-canvas p-3">
                <summary className="cursor-pointer text-[15.5px] font-medium">Record a check</summary>
                <form action={reviewAction} className="mt-3 space-y-3">
                  <input type="hidden" name="opportunityId" value={o.id} />
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="label" htmlFor={`reviewer-${o.id}`}>Reviewer name</label>
                      <input id={`reviewer-${o.id}`} name="reviewer" required className="input" placeholder="Your name" />
                    </div>
                    <div>
                      <label className="label" htmlFor={`next-${o.id}`}>Next status</label>
                      <select id={`next-${o.id}`} name="next" className="input" defaultValue={moves[0] ?? 'under_review'}>
                        {moves.map((move) => (
                          <option key={move} value={move}>{move.replace(/_/g, ' ')}</option>
                        ))}
                        {moves.length === 0 && <option value={o.verification}>No further move</option>}
                      </select>
                    </div>
                  </div>
                  <fieldset>
                    <legend className="label">Checklist</legend>
                    <ul className="space-y-1.5">
                      {CHECKLIST.map((item) => (
                        <li key={item}>
                          <label className="flex items-start gap-2 text-[15.5px] leading-snug text-ink-700">
                            <input type="checkbox" name={`check:${item}`} className="mt-0.5" defaultChecked={record?.checklist.find((c) => c.item === item)?.done ?? false} />
                            {item}
                          </label>
                        </li>
                      ))}
                    </ul>
                  </fieldset>
                  <div>
                    <label className="label" htmlFor={`notes-${o.id}`}>Notes</label>
                    <input id={`notes-${o.id}`} name="notes" className="input" defaultValue={record?.notes ?? ''} placeholder="What remains unconfirmed?" />
                  </div>
                  <button type="submit" className="btn-primary btn-sm">Save verification</button>
                </form>
              </details>
            </Card>
          )
        })}
      </div>
    </>
  )
}
