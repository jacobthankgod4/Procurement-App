import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CalendarClock, ExternalLink, FileText, Lock, MapPin } from 'lucide-react'
import { Badge, Callout, Card, DemoNotice, KeyValue, LinkButton, PageHeader } from '@/components/ui'
import { DeadlineCell, StatusBadge } from '@/components/opportunity-bits'
import { availableBundleCredits, getOpportunity, listOpportunities, loadForOrg } from '@/lib/data/store'
import { getSession } from '@/lib/auth/session'
import { deadlineInZone, formatLocal, publishedDeadline, resolveDeadline } from '@/lib/domain/deadline'
import { scoreMatch, CLASSIFICATION_LABEL } from '@/lib/domain/matching'
import { assessResearch, extractedRequirements, isGapStatement } from '@/lib/domain/research'
import { toggleSaveAction } from '@/app/dashboard/actions'
import { money, titleCase } from '@/lib/utils'
import { redeemCreditAction } from '@/app/dashboard/actions'
import { reportPrice } from '@/lib/domain/pricing'
import { DESCRIPTION_SOURCE_LABEL, describeOpportunity } from '@/lib/domain/opportunity-text'
import { submissionRoute, submissionSummary } from '@/lib/domain/submission'
import type { Opportunity, Requirement } from '@/lib/domain/types'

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

/** Requirements grouped the way a bidder checks them. */
const REQUIREMENT_GROUPS: { kind: Requirement['kind']; title: string }[] = [
  { kind: 'eligibility', title: 'Eligibility' },
  { kind: 'document', title: 'Mandatory documents' },
  { kind: 'technical', title: 'Technical requirements' },
  { kind: 'commercial', title: 'Commercial conditions' },
  { kind: 'submission', title: 'Submission instructions' },
]

function RelatedList({ current, all }: { current: Opportunity; all: Opportunity[] }) {
  const stop = new Set([
    'supply', 'supplies', 'services', 'service', 'supply,', 'procurement', 'notice', 'tender', 'contract',
    'project', 'request', 'provide', 'provision', 'goods', 'works', 'the', 'and', 'for', 'with', 'from',
  ])
  const words = (value: string) =>
    new Set(
      value
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length > 4 && !stop.has(w)),
    )
  const mine = words(current.title)

  const ranked = all
    .filter((o) => o.id !== current.id)
    .map((o) => {
      const theirs = words(o.title)
      let shared = 0
      for (const word of theirs) if (mine.has(word)) shared += 1
      const sameCategory = o.category === current.category && current.category !== 'Other'
      return { o, score: shared * 2 + (sameCategory ? 3 : 0) }
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)

  return (
    <ul className="mt-2 space-y-2.5">
      {ranked.map(({ o }) => (
        <li key={o.id} className="min-w-0">
          <Link href={`/opportunities/${o.slug}`} className="block text-[15.5px] font-medium leading-snug text-ink-700 hover:text-brand-700">
            {o.title}
          </Link>
          <p className="mt-0.5 text-[15px] text-ink-400">
            {o.countryName} · {titleCase(o.category)}
          </p>
        </li>
      ))}
      {ranked.length === 0 && <li className="text-[15.5px] text-ink-400">No related record yet.</li>}
    </ul>
  )
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const opportunity = await getOpportunity(slug)
  if (!opportunity) return { title: 'Opportunity not found' }
  const description = describeOpportunity(opportunity)
  const sentence = description
    ? description.text.replace(/\s+/g, ' ').slice(0, 155).trimEnd()
    : `${opportunity.title}. Read the closing date, the submission route and the original notice.`
  // A search result shows about 60 characters. Long project names are cut at a
  // word, never in the middle of one.
  // The root layout appends "· ProcureNow", so this string is the title only.
  const title = opportunity.title.length > 60 ? `${opportunity.title.slice(0, 60).replace(/\s+\S*$/, '')}…` : opportunity.title
  return {
    title,
    description: sentence,
    alternates: { canonical: `/opportunities/${opportunity.slug}` },
    openGraph: { title, description: sentence, type: 'article' },
  }
}

export default async function OpportunityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const opportunity = await getOpportunity(slug)
  if (!opportunity) notFound()

  const resolved = resolveDeadline(opportunity.deadline)
  const description = describeOpportunity(opportunity)
  const route = submissionRoute(opportunity)
  const routeLine = submissionSummary(route)
  const research = assessResearch(opportunity)
  const requirements = extractedRequirements(opportunity)
  // A note that says where the mandatory list lives is useful, but it is not
  // a buyer requirement and must not be counted or listed as one.
  const gapNote = opportunity.requirements.find((r) => isGapStatement(r.text))?.text ?? null
  const session = await getSession()
  // Source documents need an account. After sign-in the visitor returns to
  // the source section of this same opportunity.
  const here = `/opportunities/${opportunity.slug}`
  const loginHref = `/login?next=${encodeURIComponent(here + '#source')}`
  const registerHref = `/register?next=${encodeURIComponent(here + '#source')}`
  const credits = session ? await availableBundleCredits(session.organisationId) : 0
  const org = session ? (await loadForOrg(session.organisationId)).organisation : null
  // Never score against seeded demo data: only a profile the supplier saved
  // themselves counts.
  const profileIsReal = Boolean(org?.profileSavedAt)
  const match = scoreMatch(profileIsReal ? org : null, opportunity)
  const all = await listOpportunities()
  const lagos = deadlineInZone(opportunity.deadline, 'Africa/Lagos', 'WAT')
  const category = titleCase(opportunity.category)

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: opportunity.title,
    description: description?.text ?? opportunity.title,
    url: `${process.env.NEXT_PUBLIC_APP_URL || ''}/opportunities/${opportunity.slug}`,
    datePublished: opportunity.publishedAt,
    about: opportunity.category,
    publisher: { '@type': 'Organization', name: opportunity.buyer },
  }

  return (
    <div className="container-page py-6 sm:py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'BreadcrumbList',
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: '/' },
              { '@type': 'ListItem', position: 2, name: 'Opportunities', item: '/opportunities' },
              { '@type': 'ListItem', position: 3, name: category, item: `/opportunities?category=${encodeURIComponent(opportunity.category)}` },
              { '@type': 'ListItem', position: 4, name: opportunity.title, item: `/opportunities/${opportunity.slug}` },
            ],
          }),
        }}
      />

      <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[15.5px] text-ink-400">
        <Link href="/" className="hover:text-ink">
          Home
        </Link>
        <span aria-hidden>/</span>
        <Link href="/opportunities" className="hover:text-ink">
          Opportunities
        </Link>
        <span aria-hidden>/</span>
        <Link href={`/opportunities?category=${encodeURIComponent(opportunity.category)}`} className="hover:text-ink">
          {category}
        </Link>
      </nav>

      <PageHeader
        eyebrow={opportunity.reference}
        title={opportunity.title}
        description={`${opportunity.buyer} · ${opportunity.countryName}${opportunity.state ? ', ' + opportunity.state : ''}`}
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <StatusBadge status={opportunity.status} />
        {opportunity.type !== 'other' && <Badge tone="neutral">{titleCase(opportunity.type)}</Badge>}
        {opportunity.deadline?.source === 'buyer country' && <Badge tone="warn">Zone assumed</Badge>}
        {opportunity.isDemo && <Badge tone="warn">Demo data</Badge>}
      </div>

      {opportunity.isDemo && (
        <div className="mb-5">
          <DemoNotice />
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 space-y-5">
          {/* 1. What the buyer wants. Always the first section under the title. */}
          <section aria-labelledby="description" className="card p-5 sm:p-6">
            <h2 id="description" className="text-[16.5px] font-semibold uppercase tracking-[0.08em] text-secondary">
              Opportunity Description
            </h2>
            {description ? (
              <>
                <p className="mt-2.5 break-words text-[19px] leading-7 text-ink-700">{description.text}</p>
                <p className="mt-3 text-[15px] text-ink-400">{DESCRIPTION_SOURCE_LABEL[description.source]}.</p>
              </>
            ) : (
              <div className="mt-2.5 space-y-2">
                <p className="text-[19px] leading-7 text-ink-700">
                  The buyer published no separate description for this notice, and the platform has not read a
                  description from the source page yet. The title above is all the buyer has stated about the work.
                </p>
                {opportunity.source?.url && (
                  <p className="text-[16.5px] text-ink-500">
                    {session ? (
                      <>
                        Open the{' '}
                        <a href={opportunity.source.url} target="_blank" rel="noreferrer noopener" className="link inline-flex items-center gap-1">
                          original notice <ExternalLink className="h-3 w-3" aria-hidden />
                        </a>{' '}
                        for the full details.
                      </>
                    ) : (
                      <>
                        <Link href={loginHref} className="link">
                          Log in
                        </Link>{' '}
                        to view the original notice and source documents.
                      </>
                    )}
                  </p>
                )}
              </div>
            )}
          </section>

          {/* 2. How much is known, and the dates that matter. */}
          <section aria-labelledby="status" className="card p-5">
            <h2 id="status" className="text-[19px] font-semibold">
              Research status and dates
            </h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <p className="text-[15px] font-semibold uppercase tracking-[0.06em] text-ink-400">Research status</p>
                <p className="mt-1 text-[17px] font-medium">{research.label}</p>
                <p className="mt-0.5 text-[15.5px] leading-snug text-ink-500">
                  {research.stage === 'complete'
                    ? 'The record is fully evidenced. Check each item against the original notice.'
                    : research.stage === 'listed'
                      ? 'Only the listing is recorded. The requirements are not copied out yet.'
                      : 'Some evidence steps are still open.'}
                </p>
              </div>
              <div>
                <p className="text-[15px] font-semibold uppercase tracking-[0.06em] text-ink-400">Source status</p>
                <p className="mt-1 text-[17px]">
                  {opportunity.verification === 'source_confirmed'
                    ? 'Public source read by the automated notice reader'
                    : opportunity.verification === 'verified'
                      ? 'Checked against the source by a named reviewer'
                      : 'Not confirmed against the source'}
                </p>
                <p className="mt-0.5 text-[15.5px] leading-snug text-ink-500">
                  {opportunity.reviewedAt
                    ? `Last review entry: ${new Date(opportunity.reviewedAt).toLocaleDateString()}`
                    : 'No review entry recorded yet.'}
                </p>
              </div>
              <div>
                <p className="text-[15px] font-semibold uppercase tracking-[0.06em] text-ink-400">Closing</p>
                <div className="mt-1">
                  <DeadlineCell opportunity={opportunity} />
                </div>
                {lagos && <p className="mt-1 text-[15.5px] text-ink-500">Lagos time: {lagos}</p>}
                {opportunity.deadline?.note && (
                  <p className="mt-1 text-[15.5px] leading-relaxed text-ink-400">{opportunity.deadline.note}</p>
                )}
              </div>
              <div>
                <p className="text-[15px] font-semibold uppercase tracking-[0.06em] text-ink-400">Published</p>
                <p className="num mt-1 text-[17px]">{formatLocal(opportunity.publishedAt)}</p>
                <p className="mt-2 text-[15px] font-semibold uppercase tracking-[0.06em] text-ink-400">Last checked</p>
                <p className="mt-1 text-[17px]">
                  {opportunity.lastCheckedAt ? new Date(opportunity.lastCheckedAt).toLocaleString() : 'Not checked yet'}
                </p>
              </div>
            </div>
            {resolved.valid === false && (
              <div className="mt-4">
                <Callout tone="warn" title="Closing instant not fixed">
                  {resolved.note} Confirm the closing time on the notice before you plan any work.
                </Callout>
              </div>
            )}
            {research.stage !== 'complete' && (
              <p className="mt-4 text-[15.5px] leading-relaxed text-ink-500">
                Read the original notice before you spend money on a bid. The{' '}
                <Link href="/sample-intelligence-report" className="font-semibold underline">
                  sample report
                </Link>{' '}
                shows what a finished research record contains.
              </p>
            )}
          </section>

          {/* 3. What the supplier can do next. */}
          <section aria-label="Actions" className="flex flex-wrap items-center gap-2">
            <form action={toggleSaveAction}>
              <input type="hidden" name="opportunityId" value={opportunity.id} />
              <button type="submit" className="btn-secondary btn-sm">
                Save opportunity
              </button>
            </form>
            <LinkButton href="/bid-support" variant="primary" className="btn-sm">
              Request bid support
            </LinkButton>
            {opportunity.source?.url &&
              (session ? (
                <a href={opportunity.source.url} target="_blank" rel="noreferrer noopener" className="btn-secondary btn-sm">
                  Open original notice
                </a>
              ) : (
                <LinkButton href={loginHref} variant="secondary" className="btn-sm">
                  Sign in to view the original notice
                </LinkButton>
              ))}
            <LinkButton href="/sample-intelligence-report" variant="ghost" className="btn-sm">
              See a sample report
            </LinkButton>
          </section>

          {/* 4. Requirements. */}
          <section aria-labelledby="requirements" className="card p-5">
            <h2 id="requirements" className="text-[19px] font-semibold">
              Requirements and buyer conditions
            </h2>
            <p className="mt-1 text-[15.5px] leading-relaxed text-ink-500">
              These are copied from the original notice. Check each one against the notice before you bid.
            </p>
            {gapNote && (
              <p className="mt-3 rounded-lg bg-canvas px-3 py-2.5 text-[15.5px] leading-relaxed text-ink-600">{gapNote}</p>
            )}
            {requirements.length === 0 ? (
              <p className="mt-3 text-[16.5px] leading-relaxed text-ink-500">
                Detailed requirements have not yet been extracted from the original tender document. This does not mean
                the buyer has none: treat every condition in the notice as binding.
              </p>
            ) : (
              <div className="mt-4 space-y-4">
                {REQUIREMENT_GROUPS.map((group) => {
                  const items = requirements.filter((r) => r.kind === group.kind)
                  if (!items.length) return null
                  return (
                    <div key={group.kind}>
                      <p className="text-[15px] font-semibold uppercase tracking-[0.06em] text-ink-400">{group.title}</p>
                      <ul className="mt-1.5 divide-y divide-line">
                        {items.map((r) => (
                          <li key={r.id} className="flex items-start justify-between gap-3 py-2.5">
                            <div className="min-w-0">
                              <p className="break-words text-[17px] leading-snug">{r.text}</p>
                              <p className="mt-0.5 text-[15.5px] text-ink-400">
                                {r.mandatory ? 'Mandatory' : 'Scored'}
                                {r.sourcePage ? ` · page ${r.sourcePage}` : ''}
                                {' · from the notice'}
                              </p>
                            </div>
                            <Badge tone={r.status === 'satisfied' ? 'ok' : r.status === 'in_progress' ? 'info' : r.status === 'not_applicable' ? 'neutral' : 'warn'}>
                              {titleCase(r.status)}
                            </Badge>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* 5. How to submit. */}
          <section aria-labelledby="submission" className="card p-5">
            <h2 id="submission" className="text-[19px] font-semibold">
              Submission details
            </h2>
            {routeLine && <p className="mt-1 text-[16.5px] leading-relaxed text-ink-700">{routeLine}</p>}
            <div className="mt-4">
              <KeyValue
                items={[
                  ['Procurement method', opportunity.type === 'other' ? 'Not stated in the notice' : titleCase(opportunity.type)],
                  ['Submission method', route.method ?? 'Not stated in the notice'],
                  ['Portal', route.portal ?? 'No portal named'],
                  ['Submission email', route.email ?? 'Not stated'],
                  ['Submission address', route.address ?? 'No postal address stated'],
                  ['Closing', publishedDeadline(opportunity.deadline)],
                  ['Tender fee', feeLabel(opportunity.tenderFee, opportunity.currency)],
                  ['Bid security', feeLabel(opportunity.bidSecurity, opportunity.currency)],
                  ['Site visit', opportunity.siteVisit ? formatLocal(opportunity.siteVisit) : 'None stated'],
                  ['Pre-bid meeting', opportunity.preBidMeeting ? formatLocal(opportunity.preBidMeeting) : 'None stated'],
                  ['Official contact', opportunity.contact?.name ?? opportunity.contact?.email ?? 'Not published'],
                  ['Estimated value', opportunity.estimatedValue ? `${money(opportunity.estimatedValue, opportunity.currency ?? 'NGN')} (${opportunity.valueBasis ?? 'basis not stated'})` : 'Not published'],
                ]}
              />
            </div>
            {route.instructions && (
              <div className="mt-4 border-l-2 border-line pl-3">
                <p className="text-[15px] font-semibold uppercase tracking-[0.06em] text-ink-400">From the notice</p>
                <p className="mt-1 text-[15.5px] leading-relaxed text-ink-500">{route.instructions}</p>
              </div>
            )}
            {opportunity.tenderFee?.note && (
              <p className="mt-3 text-[15px] leading-relaxed text-ink-400">{opportunity.tenderFee.note}</p>
            )}
          </section>

          {/* 6. The evidence itself. */}
          <section aria-labelledby="source" className="card p-5">
            <h2 id="source" className="text-[19px] font-semibold">
              Original notice and source documents
            </h2>
            <p className="mt-1 text-[15.5px] leading-relaxed text-ink-500">
              Sign in to open the source documents from this record. The buyer&apos;s own publication is the final
              authority.
            </p>
            <div className="mt-3">
              <KeyValue
                columns={1}
                items={[
                  ['Issuing organisation', opportunity.buyer],
                  [
                    'Primary source',
                    opportunity.source?.url ? (
                      session ? (
                        <a href={opportunity.source.url} target="_blank" rel="noreferrer noopener" className="link inline-flex items-center gap-1 break-all">
                          {opportunity.source.name} <ExternalLink className="h-3 w-3 shrink-0" aria-hidden />
                        </a>
                      ) : (
                        <Link href={loginHref} className="link inline-flex items-center gap-1 break-all">
                          {opportunity.source.name} <Lock className="h-3 w-3 shrink-0" aria-hidden />
                        </Link>
                      )
                    ) : (
                      'Not recorded'
                    ),
                  ],
                  ['Reference', opportunity.reference],
                  ['Retrieved', opportunity.source?.retrievedAt ? new Date(opportunity.source.retrievedAt).toLocaleString() : 'Not recorded'],
                  ['Last checked', opportunity.lastCheckedAt ? new Date(opportunity.lastCheckedAt).toLocaleString() : 'Not checked yet'],
                ]}
              />
            </div>

            {opportunity.documents.length > 0 && (
              <div className="mt-4">
                <p className="text-[15px] font-semibold uppercase tracking-[0.06em] text-ink-400">Documents</p>
                <ul className="mt-1.5 space-y-1.5">
                  {opportunity.documents.map((document) => (
                    <li key={document.name} className="flex items-start gap-2 text-[16.5px]">
                      <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400" aria-hidden />
                      {session && document.url ? (
                        <a href={document.url} target="_blank" rel="noreferrer noopener" className="link break-words">
                          {document.name}
                        </a>
                      ) : session ? (
                        <span className="text-ink-500">{document.name}</span>
                      ) : (
                        <Link href={loginHref} className="link inline-flex items-center gap-1 break-words">
                          {document.name} <Lock className="h-3 w-3 shrink-0" aria-hidden />
                        </Link>
                      )}
                      <span className="text-[15px] text-ink-400">
                        {!session
                          ? '· sign in to view'
                          : document.kind === 'tender_document'
                            ? '· buyer portal (login may be required)'
                            : "· opens the buyer's page"}
                      </span>
                    </li>
                  ))}
                </ul>
                {!session && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <LinkButton href={loginHref} variant="primary" className="btn-sm">
                      Log in to view documents
                    </LinkButton>
                    <LinkButton href={registerHref} variant="secondary" className="btn-sm">
                      Create a free account
                    </LinkButton>
                  </div>
                )}
              </div>
            )}

            {opportunity.amendments.length > 0 && (
              <div className="mt-4">
                <Callout tone="warn" title="Recorded amendment">
                  {opportunity.amendments.map((a) => (
                    <p key={a.date}>
                      {a.date}: {a.summary} {a.incorporated ? '(incorporated)' : '(not yet incorporated into the record)'}
                    </p>
                  ))}
                </Callout>
              </div>
            )}

            {(opportunity.noticeText || opportunity.noticeExcerpt) &&
              (session ? (
                <details className="mt-4 rounded-lg border border-line">
                  <summary className="cursor-pointer px-3 py-2.5 text-[16.5px] font-semibold">
                    Read the captured notice text
                  </summary>
                  <div className="max-h-[420px] overflow-y-auto whitespace-pre-wrap break-words border-t border-line px-3 py-3 text-[15.5px] leading-relaxed text-ink-600">
                    {opportunity.noticeText || opportunity.noticeExcerpt}
                  </div>
                </details>
              ) : (
                <div className="mt-4 rounded-lg border border-line bg-canvas px-3 py-3">
                  <p className="flex items-center gap-1.5 text-[16.5px] font-semibold">
                    <Lock className="h-3.5 w-3.5 text-ink-400" aria-hidden /> Captured notice text
                  </p>
                  <p className="mt-1 text-[15.5px] leading-relaxed text-ink-500">
                    Sign in to read the notice text captured from the buyer&apos;s page.
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <LinkButton href={loginHref} variant="primary" className="btn-sm">
                      Log in to read it
                    </LinkButton>
                    <LinkButton href={registerHref} variant="secondary" className="btn-sm">
                      Create a free account
                    </LinkButton>
                  </div>
                </div>
              ))}
            {session && opportunity.noticeExcerpt && !opportunity.noticeText && (
              <blockquote className="mt-3 border-l-2 border-line pl-3 text-[15.5px] italic leading-relaxed text-ink-500">
                {opportunity.noticeExcerpt}
              </blockquote>
            )}
          </section>
        </div>

        <aside className="min-w-0 space-y-4">
          <Card className="border-secondary-100 p-4">
            <p className="text-[15px] font-semibold uppercase tracking-[0.08em] text-secondary">Paid service</p>
            <h2 className="mt-1 text-[19px] font-semibold">Procurement Intelligence Report</h2>
            <p className="mt-1 text-[16.5px] leading-relaxed text-ink-500">
              Our research service reads the original notice and sets out its requirements, eligibility conditions,
              submission route, deadlines, risks and clarification questions in one report on this opportunity.
            </p>
            <p className="num mt-3 text-[27.5px] font-semibold leading-none">{money(reportPrice(research.tier), 'NGN')}</p>
            <p className="mt-1 text-[16.5px] text-ink-400">One report, one opportunity. Our own service fee, not a buyer fee.</p>
            <ul className="mt-3 space-y-1.5 text-[16.5px] leading-snug text-ink-700">
              <li>&bull; Requirements and mandatory documents, copied from the notice</li>
              <li>&bull; Eligibility questions and gaps named</li>
              <li>&bull; Submission route, deadlines and time zone</li>
              <li>&bull; Bid risks, ambiguities and clarification questions</li>
            </ul>
            {research.canSellReport ? (
              <>
                <LinkButton
                  href={`/checkout?plan=intelligence_pack&opportunity=${encodeURIComponent(opportunity.slug)}`}
                  variant="primary"
                  className="mt-4 w-full"
                >
                  Order the report
                </LinkButton>
                {credits > 0 && (
                  <form action={redeemCreditAction} className="mt-2">
                    <input type="hidden" name="opportunity" value={opportunity.slug} />
                    <button type="submit" className="btn-secondary w-full">
                      Use one report credit ({credits} left)
                    </button>
                  </form>
                )}
                {session && research.tier === 'full' && (
                  <LinkButton
                    href={`/checkout?plan=intelligence_upgrade&opportunity=${encodeURIComponent(opportunity.slug)}`}
                    variant="secondary"
                    className="mt-2 w-full"
                  >
                    Upgrade to full dossier
                  </LinkButton>
                )}
              </>
            ) : (
              <LinkButton href="/sample-intelligence-report" variant="secondary" className="mt-4 w-full">
                See a sample report
              </LinkButton>
            )}
            <p className="mt-2 text-[15.5px] leading-relaxed text-ink-400">
              {research.canSellReport
                ? research.tier === 'full'
                  ? 'Full notice research: the notice body was read and its mandatory list copied out. No award is promised.'
                  : 'Notice research: the public notice was read, and the report shows where the mandatory list sits and how to obtain it. No award is promised.'
                : research.stage === 'complete' && !research.live
                  ? 'This notice has closed, so the report is no longer on sale. The record stays public for reference.'
                  : 'This record is not fully researched yet, so the report is not on sale. Read the original notice before bidding.'}
            </p>
          </Card>

          <Card className="p-4">
            <h2 className="text-[17px] font-semibold">Your fit</h2>
            {profileIsReal ? (
              <>
                <p className="num mt-1 text-[32.5px] font-semibold">{match.score}%</p>
                <p className="text-[15px] text-ink-400">{CLASSIFICATION_LABEL[match.classification]}</p>
                <ul className="mt-3 space-y-2">
                  {match.reasons.map((r) => (
                    <li key={r.label} className="flex gap-2 text-[15px] leading-snug">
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
                <p className="mt-3 text-[15.5px] leading-relaxed text-ink-400">
                  This score compares your profile with the notice. It is not an eligibility decision.
                </p>
                <LinkButton href="/dashboard/profile" variant="secondary" className="mt-3 w-full">
                  Improve my profile
                </LinkButton>
              </>
            ) : (
              <>
                <p className="mt-1 text-[16.5px] leading-relaxed text-ink-500">
                  Create your supplier profile to assess your fit. Until then no match is calculated.
                </p>
                <LinkButton href={session ? '/dashboard/profile' : '/register'} variant="primary" className="mt-3 w-full">
                  {session ? 'Complete my profile' : 'Create a profile to assess your fit'}
                </LinkButton>
              </>
            )}
          </Card>

          <Card className="p-4">
            <h2 className="text-[17px] font-semibold">Key facts</h2>
            <div className="mt-2 space-y-2 text-[15.5px]">
              <p className="flex items-start gap-2">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400" aria-hidden />
                <span>
                  {opportunity.countryName}
                  {opportunity.state ? `, ${opportunity.state}` : ''}
                  {opportunity.city ? `, ${opportunity.city}` : ''}
                </span>
              </p>
              <p className="flex items-start gap-2">
                <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-400" aria-hidden />
                <span>{publishedDeadline(opportunity.deadline)}</span>
              </p>
              <p>
                <span className="text-ink-400">Category: </span>
                {category}
                {opportunity.subcategory ? ` · ${opportunity.subcategory}` : ''}
              </p>
              <p>
                <span className="text-ink-400">Reference: </span>
                {opportunity.reference}
              </p>
              <p>
                <span className="text-ink-400">Who may bid: </span>
                {opportunity.bidderScope === 'any'
                  ? 'No restriction stated'
                  : opportunity.bidderScope === 'individual'
                    ? 'Individuals only'
                    : 'Companies only'}
              </p>
            </div>
          </Card>

          <Card className="p-4">
            <h2 className="text-[17px] font-semibold">Related opportunities</h2>
            <RelatedList current={opportunity} all={all} />
          </Card>
        </aside>
      </div>
    </div>
  )
}
