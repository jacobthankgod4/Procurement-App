import Link from 'next/link'
import { Badge, Callout, Card, PageHeader } from '@/components/ui'
import { openaiConfigured } from '@/lib/ai/openai'
import { extractAction } from '../actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'AI extraction' }

export default async function ExtractPage({ searchParams }: { searchParams: Promise<{ error?: string; result?: string }> }) {
  const params = await searchParams
  const configured = openaiConfigured()
  let result: any = null
  if (params.result) {
    try { result = JSON.parse(decodeURIComponent(params.result)) } catch { result = null }
  }

  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="AI-assisted request submission"
        description="Paste notice text. The model proposes fields. A human reviews before anything is saved."
      />
      {!configured && (
        <div className="mb-4">
          <Callout tone="warn" title="OpenAI not configured">
            Set OPENAI_API_KEY to enable extraction. Until then, enter records manually on the opportunities page.
          </Callout>
        </div>
      )}
      {params.error && <div className="mb-4"><Callout tone="bad">{params.error}</Callout></div>}
      <Card className="p-5">
        <form action={extractAction} className="space-y-3">
          <div>
            <label htmlFor="text" className="label">Notice text</label>
            <textarea id="text" name="text" rows={10} className="input" placeholder="Paste the full notice text here..." />
          </div>
          <button type="submit" className="btn-primary" disabled={!configured}>Extract draft</button>
        </form>
      </Card>

      {result && (
        <Card className="mt-5 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">Draft result (review before saving)</h2>
            <Badge tone={result.confidence >= 0.7 ? 'ok' : 'warn'}>{Math.round(result.confidence * 100)}% confidence</Badge>
          </div>
          <p className="text-[12.5px] text-ink-500 mb-3">Nothing is saved automatically. Copy the fields into the record form after checking them against the original notice.</p>
          <dl className="space-y-2 text-[13px]">
            <div><dt className="font-medium text-ink">Title</dt><dd className="text-ink-500">{result.title || 'Not stated'}</dd></div>
            <div><dt className="font-medium text-ink">Buyer</dt><dd className="text-ink-500">{result.buyer || 'Not stated'}</dd></div>
            <div><dt className="font-medium text-ink">Country</dt><dd className="text-ink-500">{result.country || 'Not stated'}</dd></div>
            <div><dt className="font-medium text-ink">Category</dt><dd className="text-ink-500">{result.category || 'Not stated'}</dd></div>
            <div><dt className="font-medium text-ink">Type</dt><dd className="text-ink-500">{result.type || 'Not stated'}</dd></div>
            <div><dt className="font-medium text-ink">Deadline</dt><dd className="text-ink-500">{result.deadline || 'Not stated'}</dd></div>
            <div><dt className="font-medium text-ink">Summary</dt><dd className="text-ink-500">{result.summary || 'Not stated'}</dd></div>
            <div><dt className="font-medium text-ink">Requirements</dt><dd className="text-ink-500">{(result.requirements || []).join('; ') || 'Not stated'}</dd></div>
          </dl>
          <div className="mt-4">
            <Link href="/admin/opportunities" className="btn-secondary btn-sm">Go to opportunities admin</Link>
          </div>
        </Card>
      )}
    </>
  )
}