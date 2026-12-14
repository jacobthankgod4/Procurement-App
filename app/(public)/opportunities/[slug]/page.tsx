import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AlertTriangle, CalendarClock, ExternalLink, MapPin } from 'lucide-react'
import { Badge, Callout, Card, DemoNotice, KeyValue, LinkButton, PageHeader } from '@/components/ui'
import { DeadlineCell, ResearchBadge, StatusBadge, VerificationBadge } from '@/components/opportunity-bits'
import { getOpportunity, listOpportunities, loadForOrg } from '@/lib/data/store'
import { getSession } from '@/lib/auth/session'
import { formatDeadline, formatLocal, resolveDeadline } from '@/lib/domain/deadline'
import { scoreMatch, CLASSIFICATION_LABEL } from '@/lib/domain/matching'
import { assessResearch, extractedRequirements, mandatoryRequirementCount } from '@/lib/domain/research'
import { toggleSaveAction } from '@/app/dashboard/actions'
import { money, titleCase } from '@/lib/utils'

export const dynamic = 'force-dynamic'

/**
 * A fee the notice does not state is not the same as a fee that is not charged.
 * The label keeps that difference visible on the record.
 */
function feeLabel(
  value: { required?: boolean; amount?: number | null; currency?: string | null; note?: string } | null,
  currency: string | null,
) {
  if (!value) return 'Not stated'
  if (value.required) return money(value.amount ?? null, value.currency ?? currency ?? 'NGN')
  return /not\s+(?:state|stated|publish|published|specify|specified|mention|mentioned)/i.test(String(value.note ?? ''))
    ? 'Not stated in the notice'
    : 'Not required'
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const opportunity = await getOpportunity(slug)
  if (!opportunity) return { title: 'Opportunity not found' }
  return {
    title: opportunity.title,
    description: opportunity.summary.slice(0, 150),
  }
}

export default async function OpportunityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const opportunity = await getOpportunity(slug)
  if (!opportunity) notFound()

  const resolved = resolveDeadline(opportunity.deadline)
  // A match score uses the signed-in supplier's profile. An unsigned visitor
  // has no profile, so we do not score against the seeded demo data.
  const research = assessResearch(opportunity)
  const requirements = extractedRequirements(opportunity)
  const session = await getSession()
  const org = session ? (await loadForOrg(session.organisationId)).organisation : null
  // Never score against seeded demo data: only a profile the supplier saved
  // themselves counts.
  const profileIsReal = Boolean(org?.profileSavedAt)
  const match = scoreMatch(profileIsReal ? org : null, opportunity)
  const related = (await listOpportunities())
    .filter((o) => o.id !== opportunity.id && (o.category === opportunity.category || o.country === opportunity.country))
    .slice(0, 3)

  return (
    <div className="container-page py-8">
      <nav aria-label="Breadcrumb" className="mb-4 text-[12.5px] text-ink-400">
        <Link href="/opportunities" className="hover:text-ink">
          Opportunities
        </Link>
        <span aria-hidden> / </span>
        <span className="text-ink-500">{titleCase(opportunity.category)}</span>
      </nav>

      <PageHeader
        eyebrow={opportunity.reference}
        title={opportunity.title}
        description={`${opportunity.buyer} · ${opportunity.countryName}${opportunity.state ? ', ' + opportunity.state : ''}`}
        actions={
          <>
            <form action={toggleSaveAction}>
              <input type="hidden" name="opportunityId" value={opportunity.id} />
              <button type="submit" className="btn-secondary btn-sm">
                Save opportunity
              </button>
            </form>
            <LinkButton href="/bid-support" variant="primary">
              Request bid support
            </LinkButton>
          </>
        }
      />

      {opportunity.isDemo && (
        <div className="mb-5">
          <DemoNotice />
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={opportunity.status} />
              <VerificationBadge status={opportunity.verification} />
              <ResearchBadge opportunity={opportunity} />
              <Badge tone="neutral">{titleCase(opportunity.type)}</Badge>
              {opportunity.deadline?.source === 'buyer country' && <Badge tone="warn">Zone assumed</Badge>}
              {opportunity.isDemo && <Badge tone="warn">Demo data</Badge>}
            </div>
            <p className="mt-3 text-[14px] leading-relaxed text-ink-700">{opportunity.summary}</p>
            {research.stage !== 'complete' && (
              <div className="mt-4">
                <Callout tone={research.stage === 'incomplete' ? 'bad' : 'warn'} title={`${research.label} — ${research.score}% of the evidence steps are done`}>
                  This record is a listing, not yet a fully researched report. {research.blockers.slice(0, 3).join('. ')}. Read the original notice before you spend money on a bid. You can see what a completed report contains in the{' '}
                  <Link href="/sample-intelligence-report" className="font-semibold underline">
                    sample report
                  </Link>
                  .
                </Callout>
              </div>
            )}
            {opportunity.scope && (
              <div className="mt-4 rounded-lg bg-canvas p-3">
                <p className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-ink-400">Scope</p>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-700">{opportunity.scope}</p>
              </div>
            )}
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-ink-400">Closing</p>
                <div className="mt-1">
                  <DeadlineCell opportunity={opportunity} />
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-400">{opportunity.deadline?.note}</p>
              </div>
              <div>
                <p className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-ink-400">Published</p>
                <p className="num mt-1 text-[13px]">{formatLocal(opportunity.publishedAt)}</p>
                <p className="mt-2 text-[12.5px] font-semibold uppercase tracking-[0.06em] text-ink-400">Last checked</p>
                <p className="mt-1 text-[13px]">
                  {opportunity.lastCheckedAt ? new Date(opportunity.lastCheckedAt).toLocaleString() : 'Not checked yet'}
                </p>
              </div>
            </div>
          </Card>

          <Card className="p-5">
            <details open>
              <summary className="cursor-pointer text-[15px] font-semibold">Requirements</summary>
            <p className="mt-1 text-[12.5px] text-ink-500">
              These are the buyer&apos;s stated requirements. A tick means your profile records the evidence; it is not the
              buyer&apos;s decision.
            </p>
            <ul className="mt-3 divide-y divide-line">
              {requirements.map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-3 py-2.5">
                  <div>
                    <p className="text-[13.5px]">{r.text}</p>
                    <p className="mt-0.5 text-[13px] text-ink-400">
                      {titleCase(r.kind)}
                      {r.mandatory ? ' · mandatory' : ' · scored'}
                      {r.sourcePage ? ` · page ${r.sourcePage}` : ''}
                    </p>
                  </div>
                  <Badge tone={r.status === 'satisfied' ? 'ok' : r.status === 'in_progress' ? 'info' : r.status === 'not_applicable' ? 'neutral' : 'warn'}>
                    {titleCase(r.status)}
                  </Badge>
                </li>
              ))}
              {requirements.length === 0 && (
                <li className="py-3 text-[13px] text-ink-500">
                  The mandatory requirements have not been copied out of the notice yet. Treat every requirement in the
                  original notice as binding. This platform has not checked them for you.
                </li>
              )}
            </ul>
            </details>
          </Card>

          <Card className="p-5">
            <details>
              <summary className="cursor-pointer text-[15px] font-semibold">Submission and fees</summary>
            <div className="mt-3">
              <KeyValue
                items={[
                  ['Submission method', opportunity.submissionMethod ?? 'Not stated'],
                  ['Submission address', opportunity.submissionAddress ?? 'Not stated'],
                  ['Tender fee', feeLabel(opportunity.tenderFee, opportunity.currency)],
                  ['Bid security', feeLabel(opportunity.bidSecurity, opportunity.currency)],
                  ['Site visit', opportunity.siteVisit ? formatLocal(opportunity.siteVisit) : 'None stated'],
                  ['Pre-bid meeting', opportunity.preBidMeeting ? formatLocal(opportunity.preBidMeeting) : 'None stated'],
                  ['Official contact', opportunity.contact?.email ?? opportunity.contact?.name ?? 'Not published'],
                  ['Estimated value', opportunity.estimatedValue ? `${money(opportunity.estimatedValue, opportunity.currency ?? 'NGN')} (${opportunity.valueBasis ?? 'basis not stated'})` : 'Not published'],
                ]}
              />
            </div>
            {opportunity.tenderFee?.note && (
              <p className="mt-3 text-[12px] leading-relaxed text-ink-400">{opportunity.tenderFee.note}</p>
            )}
            </details>
          </Card>

          <Card className="p-5">
            <details>
              <summary className="cursor-pointer text-[15px] font-semibold">Source and verification</summary>
            <p className="mt-1 text-[12.5px] text-ink-500">
              The official notice is always free to open. Nothing on this platform replaces it.
            </p>
            <div className="mt-3 space-y-2 text-[13px]">
              <p>
                <span className="text-ink-400">Primary source: </span>
                <a href={opportunity.source.url} target="_blank" rel="noreferrer noopener" className="link inline-flex items-center gap-1">
                  {opportunity.source.name} <ExternalLink className="h-3 w-3" aria-hidden />
                </a>
              </p>
              <p>
                <span className="text-ink-400">Retrieved: </span>
                <span className="num">{new Date(opportunity.source.retrievedAt).toLocaleString()}</span>
              </p>
              <p>
                <span className="text-ink-400">Dataset: </span>
                <span className="mono text-[12px]">{opportunity.source.dataset}</span>
              </p>
              <p>
                <span className="text-ink-400">Verification: </span>
                <VerificationBadge status={opportunity.verification} />
              </p>
            </div>
            {opportunity.amendments.length > 0 && (
              <Callout tone="warn" title="Recorded amendment">
                {opportunity.amendments.map((a) => (
                  <p key={a.date}>
                    {a.date}: {a.summary} {a.incorporated ? '(incorporated)' : '(not yet incorporated into the record)'}
                  </p>
                ))}
              </Callout>
            )}
            {resolved.valid === false && (
              <div className="mt-3">
                <Callout tone="warn" title="Deadline not fixed">
                  {resolved.note} Check the notice before you plan any work.
                </Callout>
              </div>
            )}
            </details>
          </Card>
        </div>

        <aside className="space-y-4">
          <Card className="border-secondary-100 p-4">
            <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-secondary">Paid service</p>
            <h2 className="mt-1 text-[15px] font-semibold">Procurement Intelligence Report</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-ink-500">
              Our notice reader opens the original notice and copies its facts into one structured report on this
              opportunity, signed with the reviewer name and the date it was read.
            </p>
            <p className="num mt-3 text-[22px] font-semibold leading-none">{money(10000, 'NGN')}</p>
            <p className="mt-1 text-[13px] text-ink-400">One report, one opportunity. Our own service fee.</p>
            <ul className="mt-3 space-y-1.5 text-[13px] leading-snug text-ink-700">
              <li>&bull; Requirements and mandatory documents, copied from the notice</li>
              <li>&bull; Eligibility questions and gaps named</li>
              <li>&bull; Submission route, deadlines and time zone</li>
              <li>&bull; Bid risks, ambiguities and clarification questions</li>
            </ul>
            {research.canSellReport ? (
              <LinkButton
                href={`/checkout?plan=intelligence_pack&opportunity=${encodeURIComponent(opportunity.slug)}`}
                variant="primary"
                className="mt-4 w-full"
              >
                Order the report
              </LinkButton>
            ) : (
              <LinkButton href="/sample-intelligence-report" variant="secondary" className="mt-4 w-full">
                See a sample report
              </LinkButton>
            )}
            <p className="mt-2 text-[12.5px] leading-relaxed text-ink-400">
              {research.canSellReport
                ? research.tier === 'full'
                  ? 'Full notice research: the notice body was read and its mandatory list copied out. No award is promised.'
                  : 'Notice research: the public notice was read, and the report tells you where the mandatory list sits and how to obtain it. No award is promised.'
                : research.stage === 'complete' && !research.live
                  ? 'This notice has closed, so the report is no longer on sale. The record stays public for reference.'
                  : 'This record is not research-complete yet: the notice has not passed every evidence step. Read the original notice before spending money on a bid, or see what a completed report contains in the sample.'}
            </p>
          </Card>

          <Card className="p-4">
            <h2 className="text-[13.5px] font-semibold">Your fit</h2>
            <p className="num mt-1 text-[26px] font-semibold">{match.score}%</p>
            <p className="text-[12px] text-ink-400">{CLASSIFICATION_LABEL[match.classification]}</p>
            <ul className="mt-3 space-y-2">
              {match.reasons.map((r) => (
                <li key={r.label} className="flex gap-2 text-[12px] leading-snug">
                  <span className={r.ok ? 'text-ok' : 'text-warn'} aria-hidden>
                    {r.ok ? '✓' : '!'}
                  </span>
                  <span>
                    <span className="font-medium text-ink">{r.label}: </span>
                    <span className="text-ink-500">{r.detail}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[12.5px] leading-relaxed text-ink-400">
              This score compares your profile with the notice. It is not an eligibility decision.
            </p>
            {session ? (
              <LinkButton href="/dashboard/profile" variant="secondary" className="mt-3 w-full">
                Improve my profile
              </LinkButton>
            ) : (
              <LinkButton href="/register" variant="primary" className="mt-3 w-full">
                Create a profile to see your fit
              </LinkButton>
            )}
          </Card>

          <Card className="p-4">
            <h2 className="text-[13.5px] font-semibold">Key facts</h2>
            <div className="mt-2 space-y-2 text-[12.5px]">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 text-ink-400" aria-hidden />
                {opportunity.countryName}
                {opportunity.city ? `, ${opportunity.city}` : ''}
              </p>
              <p className="flex items-start gap-2">
                <CalendarClock className="mt-0.5 h-3.5 w-3.5 text-ink-400" aria-hidden />
                {formatDeadline(opportunity.deadline)}
              </p>
              <p className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 text-ink-400" aria-hidden />
                {mandatoryRequirementCount(opportunity)} mandatory item(s) recorded, {opportunity.requirements.filter((r) => r.mandatory && r.status !== 'satisfied' && requirements.some((x) => x.id === r.id)).length} not yet evidenced
              </p>
            </div>
          </Card>

          <Card className="p-4">
            <h2 className="text-[13.5px] font-semibold">Related</h2>
            <ul className="mt-2 space-y-2">
              {related.map((r) => (
                <li key={r.id}>
                  <Link href={`/opportunities/${r.slug}`} className="text-[12.5px] text-ink-500 hover:text-brand-700">
                    {r.title}
                  </Link>
                  <p className="text-[12.5px] text-ink-400">
                    {r.countryName} · {titleCase(r.category)}
                  </p>
                </li>
              ))}
              {related.length === 0 && <li className="text-[12.5px] text-ink-400">No related record yet.</li>}
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  )
}
