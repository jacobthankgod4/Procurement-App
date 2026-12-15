import Link from 'next/link'
import { Badge, Card, Empty, PageHeader } from '@/components/ui'
import { DeadlineCell } from '@/components/opportunity-bits'
import { getSession } from '@/lib/auth/session'
import { listOpportunities, loadForOrg } from '@/lib/data/store'
import { CLASSIFICATION_LABEL, scoreMatch } from '@/lib/domain/matching'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Recommended for you' }

export default async function RecommendedPage() {
  const session = await getSession()
  const store = await loadForOrg(session?.organisationId ?? 'org-demo')
  const profileIsReal = Boolean(store.organisation.profileSavedAt)
  const ranked = profileIsReal
    ? (await listOpportunities())
        .map((o) => ({ opportunity: o, match: scoreMatch(store.organisation, o) }))
        .sort((a, b) => b.match.score - a.match.score)
    : []

  return (
    <>
      <PageHeader
        title="Recommended for you"
        description="Ranked by how well each notice fits your profile. The reasons are shown, and a score is never called eligibility."
      />

      {ranked.length === 0 ? (
        <Empty title="No recommendations yet">
          {profileIsReal
            ? 'Recommendations appear when published opportunities exist.'
            : 'Complete and save your business profile to see recommendations ranked to your fit.'}
        </Empty>
      ) : (
        <div className="space-y-3">
          {ranked.map(({ opportunity, match }) => (
            <Card key={opportunity.id} className="p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/opportunities/${opportunity.slug}`} className="text-[18px] font-semibold hover:text-brand-700">
                    {opportunity.title}
                  </Link>
                  <p className="mt-0.5 text-[15px] text-ink-400">
                    {opportunity.buyer} · {opportunity.countryName}
                  </p>
                </div>
                <div className="text-right">
                  <Badge tone={match.score >= 70 ? 'ok' : match.score >= 45 ? 'warn' : 'neutral'}>{match.score}% profile match</Badge>
                  <p className="mt-1 text-[16.5px] text-ink-400">{CLASSIFICATION_LABEL[match.classification]}</p>
                </div>
              </div>
              <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                {match.reasons.map((reason) => (
                  <li key={reason.label} className="flex gap-1.5 text-[15px] leading-snug text-ink-500">
                    <span className={reason.ok ? 'text-ok' : 'text-warn'} aria-hidden>
                      {reason.ok ? '✓' : '!'}
                    </span>
                    <span>
                      <span className="font-medium text-ink">{reason.label}: </span>
                      {reason.detail}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="mt-3 border-t border-line pt-2.5">
                <DeadlineCell opportunity={opportunity} />
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}
