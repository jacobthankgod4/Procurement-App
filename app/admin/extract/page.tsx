import Link from 'next/link'
import { Badge, Callout, Card, PageHeader } from '@/components/ui'
import { aiConfigured, aiProviderLabel } from '@/lib/ai/extract'
import type { ExtractedOpportunity } from '@/lib/ai/notice'
import { extractAction, saveExtractedAction } from '../actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'AI extraction' }

const TYPES = ['rfq', 'rfp', 'itb', 'eoi', 'prequalification', 'rfi', 'framework', 'grant', 'consulting', 'works', 'supply', 'services', 'other']
const BUYER_TYPES = ['government', 'donor', 'un_agency', 'private', 'unknown']

export default async function ExtractPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; jobError?: string; draft?: string }>
}) {
  const params = await searchParams
  const configured = aiConfigured()
  let draft: ExtractedOpportunity | null = null
  if (params.draft) {
    try {
      draft = JSON.parse(params.draft) as ExtractedOpportunity
    } catch {
      draft = null
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="AI-assisted request submission"
        description="Paste notice text. The model copies fields. A human checks every field before the record is saved."
      />
      {!configured && (
        <div className="mb-4">
          <Callout tone="warn" title="Extraction is not configured">
            Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN to use Cloudflare Workers AI. Until then, enter records
            by hand. The button stays disabled.
          </Callout>
        </div>
      )}
      {configured && (
        <div className="mb-4">
          <Callout tone="info" title="Provider">
            Extraction uses {aiProviderLabel()}. Results still need human review.
          </Callout>
        </div>
      )}
      {params.error && <div className="mb-4"><Callout tone="bad">{params.error}</Callout></div>}
      {params.jobError && (
        <div className="mb-4">
          <Callout tone="warn" title="Job not recorded">{params.jobError}</Callout>
        </div>
      )}

      <Card className="p-5">
        <form action={extractAction} className="space-y-3">
          <div>
            <label htmlFor="text" className="label">Notice text</label>
            <textarea id="text" name="text" rows={10} className="input" placeholder="Paste the full notice text here..." />
          </div>
          <button type="submit" className="btn-primary" disabled={!configured}>Extract draft</button>
        </form>
      </Card>

      {draft && (
        <Card className="mt-5 p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-[15px] font-semibold">Draft record (check before saving)</h2>
            <Badge tone={draft.confidence >= 0.7 ? 'ok' : 'warn'}>{Math.round(draft.confidence * 100)}% confidence</Badge>
          </div>
          <p className="mb-4 text-[12.5px] text-ink-500">
            The model copied these values from the text. Compare each one with the original notice. The record is saved
            as unreviewed, so it does not count as verified.
          </p>
          <form action={saveExtractedAction} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="title" className="label">Title</label>
                <input id="title" name="title" defaultValue={draft.title} required className="input" />
              </div>
              <div>
                <label htmlFor="reference" className="label">Reference</label>
                <input id="reference" name="reference" defaultValue={draft.reference} required className="input" />
              </div>
              <div>
                <label htmlFor="buyer" className="label">Buyer</label>
                <input id="buyer" name="buyer" defaultValue={draft.buyer} required className="input" />
              </div>
              <div>
                <label htmlFor="buyerType" className="label">Buyer type</label>
                <select id="buyerType" name="buyerType" defaultValue={BUYER_TYPES.includes(draft.buyerType) ? draft.buyerType : 'unknown'} className="input">
                  {BUYER_TYPES.map((value) => <option key={value} value={value}>{value.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="country" className="label">Country code</label>
                <input id="country" name="country" defaultValue={draft.country} maxLength={2} required className="input" placeholder="NG" />
              </div>
              <div>
                <label htmlFor="type" className="label">Opportunity type</label>
                <select id="type" name="type" defaultValue={TYPES.includes(draft.type) ? draft.type : 'other'} className="input">
                  {TYPES.map((value) => <option key={value} value={value}>{value}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="deadline" className="label">Deadline (local time)</label>
                <input id="deadline" name="deadline" defaultValue={draft.deadline ?? ''} className="input" placeholder="2026-03-14T17:00" />
                <p className="field-hint">Leave empty when the notice states no deadline.</p>
              </div>
              <div>
                <label htmlFor="sourceUrl" className="label">Source address</label>
                <input id="sourceUrl" name="sourceUrl" defaultValue={draft.sourceUrl} required className="input" placeholder="https://..." />
              </div>
              <div>
                <label htmlFor="sourceName" className="label">Source name</label>
                <input id="sourceName" name="sourceName" className="input" placeholder="World Bank Procurement Notices" />
              </div>
            </div>
            <div>
              <label htmlFor="summary" className="label">Summary</label>
              <textarea id="summary" name="summary" rows={3} defaultValue={draft.summary} className="input" />
            </div>
            <div>
              <label htmlFor="requirements" className="label">Requirements (one per line)</label>
              <textarea id="requirements" name="requirements" rows={5} defaultValue={draft.requirements.join('\n')} className="input" />
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="submit" className="btn-primary">Save unreviewed record</button>
              <Link href="/admin/opportunities" className="btn-secondary">Cancel</Link>
            </div>
          </form>
        </Card>
      )}
    </>
  )
}
