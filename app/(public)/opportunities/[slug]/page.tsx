import Link from 'next/link'
import { notFound } from 'next/navigation'
import { AlertTriangle, CalendarClock, ExternalLink, MapPin } from 'lucide-react'
import { Badge, Callout, Card, DemoNotice, KeyValue, LinkButton, PageHeader } from '@/components/ui'
import { DeadlineCell, StatusBadge, VerificationBadge } from '@/components/opportunity-bits'
import { getOpportunity, listOpportunities, loadForOrg } from '@/lib/data/store'
import { getSession } from '@/lib/auth/session'
import { formatDeadline, formatLocal, resolveDeadline } from '@/lib/domain/deadline'
import { scoreMatch, CLASSIFICATION_LABEL } from '@/lib/domain/matching'
import { toggleSaveAction } from '@/app/dashboard/actions'
import { money, titleCase } from '@/lib/utils'

export const dynamic = 'force-dynamic'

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
              <Badge tone="neutral">{titleCase(opportunity.type)}</Badge>
              {opportunity.deadline?.source === 'buyer country' && <Badge tone="warn">Zone assumed</Badge>}
              {opportunity.isDemo && <Badge tone="warn">Demo data</Badge>}
            </div>
            <p className="mt-3 text-[14px] leading-relaxed text-ink-700">{opportunity.summary}</p>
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
              {opportunity.requirements.map((r) => (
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
              {opportunity.requirements.length === 0 && (
                <li className="py-3 text-[13px] text-ink-500">No requirement is recorded yet. Read the notice before bidding.</li>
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
                  ['Tender fee', opportunity.tenderFee ? (opportunity.tenderFee.required ? money(opportunity.tenderFee.amount ?? null, opportunity.tenderFee.currency ?? opportunity.currency ?? 'NGN') : 'Not required') : 'Not stated'],
                  ['Bid security', opportunity.bidSecurity ? (opportunity.bidSecurity.required ? money(opportunity.bidSecurity.amount ?? null, opportunity.bidSecurity.currency ?? opportunity.currency ?? 'NGN') : 'Not required') : 'Not stated'],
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
                {opportunity.requirements.filter((r) => r.mandatory && r.status !== 'satisfied').length} mandatory item(s) not yet evidenced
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
