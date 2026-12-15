import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Badge, Callout, Card, PageHeader } from '@/components/ui'
import { getReportAccess } from '@/lib/data/reports'
import { assessResearch, extractedRequirements } from '@/lib/domain/research'
import { formatDeadline } from '@/lib/domain/deadline'
import type { Opportunity } from '@/lib/domain/types'

export const dynamic = 'force-dynamic'
export const metadata: { title: string } = { title: 'Procurement intelligence report' }

function risksFor(opportunity: Opportunity, research: ReturnType<typeof assessResearch>) {
  const risks: { label: string; detail: string }[] = []
  const requirements = extractedRequirements(opportunity)

  if (opportunity.deadline?.source === 'buyer country') {
    risks.push({
      label: 'Time zone assumed',
      detail: 'The notice did not state a time zone, so the closing instant uses the buyer country zone. Confirm it before you plan the submission.',
    })
  }
  if (requirements.length === 0) {
    risks.push({
      label: 'Mandatory list is in the tender document',
      detail: 'The public notice does not carry the buyer\'s mandatory list. Open the document before you commit effort.',
    })
  }
  const mandatoryDocs = requirements.filter((r) => r.mandatory && r.kind === 'document')
  if (mandatoryDocs.length) {
    risks.push({
      label: mandatoryDocs.length + ' mandatory document(s)',
      detail: mandatoryDocs.map((r) => r.text).slice(0, 4).join('; '),
    })
  }
  if (opportunity.bidSecurity?.required) {
    risks.push({
      label: 'Bid security required',
      detail: opportunity.bidSecurity.note ?? 'A bid security is required. Confirm the form and amount.',
    })
  }
  if (opportunity.tenderFee?.required) {
    risks.push({
      label: 'Tender fee required',
      detail: opportunity.tenderFee.note ?? 'A tender fee is required. Confirm the amount and the payment route.',
    })
  }
  if (!opportunity.submissionAddress) {
    risks.push({
      label: 'Submission address not stated',
      detail: 'The notice does not print a submission address. Confirm the portal or address with the buyer contact.',
    })
  }
  if (research.blockers.length) {
    risks.push({ label: 'Evidence gaps', detail: research.blockers.join('; ') })
  }
  return risks
}

function clarificationQuestions(opportunity: Opportunity) {
  const questions: string[] = []
  if (extractedRequirements(opportunity).length === 0) {
    questions.push('Please send the tender document and the mandatory requirements list for this notice.')
  }
  if (!opportunity.submissionAddress) questions.push('What is the exact submission address or portal link for this notice?')
  if (!opportunity.contact?.email) questions.push('Who is the procurement contact for clarifications?')
  if (!opportunity.tenderFee?.required) questions.push('Is there a tender or document fee, and how is it paid?')
  if (!opportunity.bidSecurity?.required) questions.push('Is a bid security required, and in what form?')
  questions.push('May a bidder submit a partial offer for one lot or one line item?')
  questions.push('Will the buyer accept an amendment or clarification answer published after the closing date?')
  return questions
}

export default async function ReportPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const access = await getReportAccess(slug)

  if (access.state === 'not_found') notFound()
  if (access.state === 'anonymous') {
    redirect('/login?next=' + encodeURIComponent('/dashboard/reports/' + slug))
  }

  const opportunity = access.opportunity!
  const research = assessResearch(opportunity)

  if (access.state !== 'open') {
    return (
      <>
        <PageHeader
          title="Report not unlocked"
          description="A report is unlocked by a confirmed payment for this notice."
        />
        <Callout tone="warn" title={access.state === 'not_researched' ? 'This notice is not research-complete' : access.state === 'closed' ? 'This notice has closed' : 'No paid order for this report'}>
          {access.state === 'not_researched'
            ? 'The record has not passed every evidence step, so the report is not on sale for this notice.'
            : access.state === 'closed'
              ? 'The report was completed, but the closing date has passed, so it is no longer sold. The public record stays online for reference.'
              : 'Your account has no confirmed payment for this report. Order it from the notice page and it opens here as soon as the payment is confirmed.'}
        </Callout>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/opportunities/${opportunity.slug}`} className="btn-primary">
            Back to the notice
          </Link>
          <Link href="/dashboard/billing" className="btn-secondary">
            Billing
          </Link>
        </div>
      </>
    )
  }

  const requirements = extractedRequirements(opportunity)
  const risks = risksFor(opportunity, research)
  const questions = clarificationQuestions(opportunity)
  const tiers = research.tier === 'full' ? 'Full notice research' : 'Notice research'

  return (
    <>
      <PageHeader
        eyebrow="Procurement intelligence report"
        title={opportunity.title}
        description={`${opportunity.reference} · ${opportunity.buyer}`}
      />

      <div className="flex flex-wrap items-center gap-2">
        <Badge tone="ok">Paid</Badge>
        <Badge tone={research.tier === 'full' ? 'ok' : 'info'}>{tiers}</Badge>
        <Badge tone="neutral">{research.score}% evidence</Badge>
        <Badge tone="info">{opportunity.countryName}</Badge>
      </div>

      <Card className="mt-5 p-5">
        <h2 className="text-[19px] font-semibold">A. Executive summary</h2>
        <p className="mt-2 text-[17px] leading-relaxed text-ink-700">{opportunity.summary}</p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-[15px] text-ink-400">Closing</dt>
            <dd className="num text-[16.5px] font-medium">{formatDeadline(opportunity.deadline)}</dd>
          </div>
          <div>
            <dt className="text-[15px] text-ink-400">Time zone</dt>
            <dd className="text-[16.5px] font-medium">{opportunity.deadline?.timeZone ?? 'Not stated'}</dd>
          </div>
          <div>
            <dt className="text-[15px] text-ink-400">Published</dt>
            <dd className="num text-[16.5px]">{opportunity.publishedAt ?? 'Not stated'}</dd>
          </div>
          <div>
            <dt className="text-[15px] text-ink-400">Reference</dt>
            <dd className="num text-[16.5px]">{opportunity.reference}</dd>
          </div>
        </dl>
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="text-[19px] font-semibold">B. Requirements breakdown</h2>
        {requirements.length === 0 ? (
          <p className="mt-2 text-[16.5px] text-ink-500">
            The notice text does not carry the mandatory list. Open the tender document on this record before bidding.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[16.5px]">
              <thead className="text-[15px] text-ink-400">
                <tr>
                  <th className="py-2 pr-3 font-medium">Requirement</th>
                  <th className="py-2 pr-3 font-medium">Kind</th>
                  <th className="py-2 font-medium">Mandatory</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {requirements.map((requirement) => (
                  <tr key={requirement.id}>
                    <td className="py-2 pr-3 text-ink-700">{requirement.text}</td>
                    <td className="py-2 pr-3 text-ink-500">{requirement.kind}</td>
                    <td className="py-2 text-ink-500">{requirement.mandatory ? 'Yes' : 'No'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="text-[19px] font-semibold">C. Submission instructions</h2>
        <dl className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <dt className="text-[15px] text-ink-400">Method</dt>
            <dd className="text-[16.5px] text-ink-700">{opportunity.submissionMethod ?? 'Not stated'}</dd>
          </div>
          <div>
            <dt className="text-[15px] text-ink-400">Address</dt>
            <dd className="text-[16.5px] text-ink-700">{opportunity.submissionAddress ?? 'Not stated'}</dd>
          </div>
          <div>
            <dt className="text-[15px] text-ink-400">Contact</dt>
            <dd className="text-[16.5px] text-ink-700">
              {opportunity.contact?.name ?? ''}
              {opportunity.contact?.email ? (
                <>
                  {' '}
                  <a className="link" href={`mailto:${opportunity.contact.email}`}>
                    {opportunity.contact.email}
                  </a>
                </>
              ) : null}
              {!opportunity.contact?.name && !opportunity.contact?.email ? 'Not stated' : ''}
            </dd>
          </div>
          <div>
            <dt className="text-[15px] text-ink-400">Tender fee</dt>
            <dd className="text-[16.5px] text-ink-700">{opportunity.tenderFee?.note ?? 'Not stated'}</dd>
          </div>
          <div>
            <dt className="text-[15px] text-ink-400">Bid security</dt>
            <dd className="text-[16.5px] text-ink-700">{opportunity.bidSecurity?.note ?? 'Not stated'}</dd>
          </div>
        </dl>
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="text-[19px] font-semibold">D. Bid risks and ambiguities</h2>
        <ul className="mt-3 space-y-3">
          {risks.map((risk) => (
            <li key={risk.label}>
              <p className="text-[16.5px] font-medium text-ink-700">{risk.label}</p>
              <p className="text-[16.5px] leading-relaxed text-ink-500">{risk.detail}</p>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="text-[19px] font-semibold">E. Clarification questions to send the buyer</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-[16.5px] text-ink-700">
          {questions.map((question) => (
            <li key={question}>{question}</li>
          ))}
        </ol>
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="text-[19px] font-semibold">F. Research quality statement</h2>
        <p className="mt-2 text-[16.5px] leading-relaxed text-ink-700">
          Signed by <strong>{opportunity.reviewedBy ?? 'no reviewer'}</strong> on{' '}
          {opportunity.reviewedAt ? new Date(opportunity.reviewedAt).toLocaleString('en-GB') : 'an unrecorded date'}. The
          source was opened and the fields below were copied from it.
        </p>
        {opportunity.noticeExcerpt && (
          <blockquote className="mt-3 border-l-2 border-line pl-3 text-[15.5px] italic leading-relaxed text-ink-500">
            {opportunity.noticeExcerpt}
          </blockquote>
        )}
        <p className="mt-3 text-[16.5px]">
          Source:{' '}
          <a href={opportunity.source.url} target="_blank" rel="noreferrer" className="link">
            {opportunity.source.name}
          </a>
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {opportunity.documents.map((document) => (
            <a
              key={document.name}
              href={document.url ?? '#'}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary btn-sm"
            >
              {document.name}
            </a>
          ))}
        </div>
        <p className="mt-4 text-[15px] leading-relaxed text-ink-400">
          This report copies what the notice states. It is not legal advice and it is not a promise of an award. Where a
          value is missing, it stays missing.
        </p>
      </Card>
    </>
  )
}
