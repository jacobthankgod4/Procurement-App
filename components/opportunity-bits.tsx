import { Badge, type Tone } from '@/components/ui'
import { formatDeadline, resolveDeadline } from '@/lib/domain/deadline'
import { verificationLabel } from '@/lib/domain/verification'
import { assessResearch } from '@/lib/domain/research'
import type { Opportunity, VerificationStatus } from '@/lib/domain/types'

const TONE: Record<string, Tone> = { neutral: 'neutral', info: 'info', ok: 'ok', warn: 'warn', bad: 'bad' }

export function VerificationBadge({ status }: { status: VerificationStatus }) {
  const entry = verificationLabel(status)
  return <Badge tone={TONE[entry.tone] ?? 'neutral'}>{entry.label}</Badge>
}

export function StatusBadge({ status }: { status: Opportunity['status'] }) {
  const map: Record<Opportunity['status'], [Tone, string]> = {
    open: ['ok', 'Open'],
    closing_soon: ['warn', 'Closing soon'],
    closed: ['neutral', 'Closed'],
    awarded: ['info', 'Awarded'],
    cancelled: ['bad', 'Cancelled'],
  }
  const [tone, label] = map[status]
  return <Badge tone={tone}>{label}</Badge>
}

export function DeadlineCell({ opportunity }: { opportunity: Opportunity }) {
  const resolved = resolveDeadline(opportunity.deadline)
  const style = !resolved.valid ? 'text-warn' : resolved.expired ? 'text-ink-400' : resolved.closingSoon ? 'text-warn' : 'text-ink'
  return (
    <div>
      <p className={`num text-[16.5px] font-medium ${style}`}>{formatDeadline(opportunity.deadline)}</p>
      <p className="mt-0.5 text-[16.5px] text-ink-400">
        {!resolved.valid
          ? resolved.note
          : resolved.expired
            ? 'Closed'
            : resolved.hoursLeft! < 48
              ? `${Math.round(resolved.hoursLeft!)} hours left`
              : `${Math.round(resolved.hoursLeft! / 24)} days left`}
        {opportunity.deadline?.source === 'buyer country' ? ' · zone assumed' : ''}
      </p>
    </div>
  )
}

const RESEARCH_TONE: Record<string, Tone> = { complete: 'ok', in_progress: 'info', listed: 'warn', incomplete: 'bad' }

/** Says how much of the record has been researched. Never a win probability. */
export function ResearchBadge({ opportunity }: { opportunity: Opportunity }) {
  const research = assessResearch(opportunity)
  return <Badge tone={RESEARCH_TONE[research.stage] ?? 'neutral'}>{research.label}</Badge>
}

export function RequirementMeter({ opportunity }: { opportunity: Opportunity }) {
  const mandatory = opportunity.requirements.filter((r) => r.mandatory)
  const done = mandatory.filter((r) => r.status === 'satisfied').length
  const pct = mandatory.length ? Math.round((done / mandatory.length) * 100) : 0
  return (
    <div className="w-[120px]">
      <div className="h-1.5 overflow-hidden rounded-full bg-canvas">
        <div className="h-full rounded-full bg-secondary" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-1 text-[16.5px] text-ink-400">
        {mandatory.length ? `${done}/${mandatory.length} documents held` : 'None listed yet'}
      </p>
    </div>
  )
}