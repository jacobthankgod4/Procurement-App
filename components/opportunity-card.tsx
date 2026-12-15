import Link from 'next/link'
import { Badge } from '@/components/ui'
import { DeadlineCell, ResearchBadge, StatusBadge, VerificationBadge } from '@/components/opportunity-bits'
import type { Opportunity } from '@/lib/domain/types'
import { titleCase } from '@/lib/utils'

export function OpportunityCard({
  opportunity,
  matchScore,
}: {
  opportunity: Opportunity
  matchScore?: number | null
}) {
  const showMatch = typeof matchScore === 'number'
  return (
    <article className="card p-4 transition-shadow hover:shadow-pop">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <StatusBadge status={opportunity.status} />
            {opportunity.verification !== 'unreviewed' && <VerificationBadge status={opportunity.verification} />}
            <ResearchBadge opportunity={opportunity} />
            {opportunity.isDemo && <Badge tone="warn">Demo</Badge>}
            {showMatch && (
              <Badge tone={matchScore! >= 70 ? 'ok' : matchScore! >= 45 ? 'warn' : 'neutral'}>
                {matchScore}% fit
              </Badge>
            )}
          </div>
          <h3 className="mt-2 max-w-2xl text-[19.5px] font-semibold leading-snug">
            <Link href={`/opportunities/${opportunity.slug}`} className="hover:text-secondary-700">
              {opportunity.title}
            </Link>
          </h3>
          <p className="mt-1 text-[15.5px] text-ink-500">
            {opportunity.buyer} · {opportunity.countryName}
            {opportunity.state ? `, ${opportunity.state}` : ''}
          </p>
        </div>
        <span className="rounded-md border border-line px-2 py-1 text-[15.5px] font-medium text-ink-400">
          {titleCase(opportunity.type)}
        </span>
      </div>

      <p className="mt-2.5 line-clamp-2 text-[16.5px] leading-relaxed text-ink-500">{opportunity.summary}</p>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-3 border-t border-line pt-3">
        <DeadlineCell opportunity={opportunity} />
        <div className="flex flex-col items-end gap-0.5 text-[16.5px] text-ink-400">
          <span className="mono">{opportunity.reference}</span>
          <span className="text-[15px]">
            {opportunity.source?.name || 'Source not recorded'}
            {opportunity.lastCheckedAt ? ` · checked ${new Date(opportunity.lastCheckedAt).toLocaleDateString('en-GB')}` : ' · not checked yet'}
          </span>
          <Link href={`/opportunities/${opportunity.slug}`} className="link">
            View details
          </Link>
        </div>
      </div>
    </article>
  )
}
