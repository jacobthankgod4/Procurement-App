import { Callout, Card, PageHeader } from '@/components/ui'
import { CATALOGUE } from '@/lib/domain/pricing'
import { money } from '@/lib/utils'
import { listOpportunities } from '@/lib/data/store'
import { supportRequestAction } from '../actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Bid support' }

export default async function SupportRequestPage({ searchParams }: { searchParams: Promise<{ sent?: string }> }) {
  const params = await searchParams
  const packages = CATALOGUE.filter((p) => p.requiresScopeAgreement)
  const opportunities = await listOpportunities()

  return (
    <>
      <PageHeader
        title="Request bid support"
        description="Tell us the opportunity and what you need. A specialist replies with a quotation before any payment."
      />

      {params.sent && (
        <div className="mb-4">
          <Callout tone="ok" title="Request recorded">
            Your request is saved. A specialist will reply by email with a quotation before any payment.
          </Callout>
        </div>
      )}

      <Card className="p-5">
        <form action={supportRequestAction} className="space-y-4">
          <div>
            <label htmlFor="plan" className="label">Package</label>
            <select id="plan" name="plan" className="input" required>
              {packages.map((p) => (
                <option key={p.id} value={`${p.name} (from ${money(p.price, p.currency)})`}>
                  {p.name} — from {money(p.price, p.currency)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="opportunity" className="label">Opportunity</label>
            <select id="opportunity" name="opportunity" className="input" required>
              {opportunities.map((o) => (
                <option key={o.id} value={`${o.reference} — ${o.title}`}>
                  {o.reference} — {o.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="scope" className="label">What do you need?</label>
            <textarea id="scope" name="scope" rows={5} className="input" placeholder="Name the documents you hold, the deadline, and the part you want help with." />
          </div>

          <Callout tone="neutral" title="Scope is agreed before payment">
            A quotation states what is included and what is not. You accept or decline it. We never promise a shortlist or
            an award, and we do not submit bids on your behalf.
          </Callout>

          <button type="submit" className="btn-primary">Send request</button>
        </form>
      </Card>
    </>
  )
}
