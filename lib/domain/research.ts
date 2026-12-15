/**
 * Research completeness.
 *
 * A published record is not the same thing as a researched report. The live
 * inventory contains records whose only "requirement" is a placeholder that
 * says the notice has not been read. Counting that placeholder as a buyer
 * requirement would mislead a bidder, so this module treats it as unknown.
 *
 * The score measures how much of the record is evidenced. It is never a
 * probability of winning, and 100% does not mean a bid will succeed.
 *
 * Two report tiers are sold, and the tier is the truth of what was read:
 *  - `full`   the notice body was read and its requirements copied out.
 *  - `notice` the public notice was read, but mandatory requirements live in a
 *             tender document behind a supplier login. The report names that
 *             gap and tells the bidder exactly how to obtain the document.
 */

import type { Opportunity } from './types'
import { resolveDeadline } from './deadline.ts'

const PLACEHOLDER = /has not been read yet|requirements are unknown/i

/**
 * A sentence that says where the mandatory list lives, rather than what is in
 * it. It is useful to the reader, but it is not a buyer requirement, and it
 * must not upgrade a notice-level record to a full one.
 */
const GAP = [
  /not\s+(?:been\s+)?(?:included|provided|attached|available|published)\s+(?:in|with|to)\s+(?:this|the)\s+(?:text|notice|page|excerpt)/i,
  /(?:requirements?|list)\s+(?:are|is)\s+(?:only\s+)?(?:inside|in|within|available|specified|contained|provided|set\s+out)/i,
  /(?:specified|set\s+out|detailed)\s+in\s+(?:the\s+)?(?:tender|bidding|solicitation|annex|section)\b[^.]*not\s+(?:included|provided|attached)/i,
  /refer\s+to\s+(?:the\s+)?(?:tender|bidding|solicitation)\s+documents?\s+for\s+(?:the\s+)?(?:mandatory|detailed)\s+(?:requirements?|list)/i,
  /does\s+not\s+carry\s+(?:the\s+)?mandatory\s+list/i,
]

export function isPlaceholderRequirement(text: string) {
  return PLACEHOLDER.test(String(text ?? ''))
}

export function isGapStatement(text: string) {
  const body = String(text ?? '')
  return GAP.some((pattern) => pattern.test(body))
}

/** Requirements copied out of the notice, without placeholders or gap notes. */
export function extractedRequirements(opportunity: Opportunity) {
  return opportunity.requirements.filter(
    (r) => r.id !== 'GAP' && !isPlaceholderRequirement(r.text) && !isGapStatement(r.text),
  )
}

export function mandatoryRequirementCount(opportunity: Opportunity) {
  return extractedRequirements(opportunity).filter((r) => r.mandatory).length
}

export type ResearchStage = 'listed' | 'in_progress' | 'complete' | 'incomplete'
export type ResearchTier = 'full' | 'notice'

export interface ResearchAssessment {
  stage: ResearchStage
  label: string
  /** Share of the evidence steps that are done, 0-100. */
  score: number
  steps: { label: string; done: boolean }[]
  /** What the record can honestly promise. */
  tier: ResearchTier
  /** A complete, reviewed report may be sold at the full price. */
  canSellReport: boolean
  /** The closing date is still ahead, so the report is worth buying today. */
  live: boolean
  blockers: string[]
}

const REVIEWED: string[] = ['verified', 'corrected', 'deadline_changed', 'source_confirmed']

export function assessResearch(opportunity: Opportunity): ResearchAssessment {
  const extracted = extractedRequirements(opportunity)
  const documents = opportunity.documents ?? []
  // An automated notice reader is not a human reviewer. A record is only
  // "signed" when an identifiable person is named as the reviewer.
  const automated = /automated|notice reader|bot/i.test(String(opportunity.reviewedBy ?? ''))
  const signed = REVIEWED.includes(opportunity.verification) && Boolean(opportunity.reviewedBy) && !automated
  const zoneEvidenced = Boolean(opportunity.deadline?.timeZone) && opportunity.deadline?.source !== 'buyer country'

  const steps = [
    { label: 'Original source address recorded', done: /^https?:\/\//.test(opportunity.source?.url ?? '') },
    { label: 'Verification signed by a named reviewer', done: signed },
    { label: 'Closing date and time published', done: Boolean(opportunity.deadline) },
    { label: 'Deadline time zone taken from the notice', done: zoneEvidenced },
    // The notice itself is acceptable evidence when it points at the tender
    // document for the mandatory list. The report then labels that tier.
    { label: 'Mandatory requirements copied, or the notice points to the tender document', done: extracted.length > 0 || documents.length > 0 },
    { label: 'Required documents listed', done: documents.length > 0 },
    { label: 'Submission instructions recorded', done: Boolean(opportunity.submissionMethod) },
    { label: 'Official contact published in the record', done: Boolean(opportunity.contact?.email || opportunity.contact?.name) },
    { label: 'Tender fee or bid security recorded, or stated as absent', done: Boolean(opportunity.tenderFee || opportunity.bidSecurity) },
  ]

  const done = steps.filter((s) => s.done).length
  const score = Math.round((done / steps.length) * 100)
  const unclear = ['needs_clarification', 'disputed', 'withdrawn'].includes(opportunity.verification)
  // "Full" means the notice body carried a substantive mandatory list. A single
  // line, or a pointer to a gated tender document, is notice-level research and
  // is labelled as such, at the same honest price the buyer sees before paying.
  const tier: ResearchTier = extracted.length >= 3 ? 'full' : 'notice'

  let stage: ResearchStage
  if (unclear) stage = 'incomplete'
  else if (score === 100) stage = 'complete'
  else if (extracted.length === 0 && documents.length === 0) stage = 'listed'
  else stage = 'in_progress'

  const label =
    stage === 'complete'
      ? tier === 'full'
        ? 'Research complete'
        : 'Notice researched'
      : stage === 'in_progress'
        ? 'Research in progress'
        : stage === 'incomplete'
          ? 'Research incomplete'
          : 'Listing only'

  const blockers = steps.filter((s) => !s.done).map((s) => s.label)
  const closing = resolveDeadline(opportunity.deadline)
  const live = closing.valid && closing.expired !== true

  return {
    stage,
    label,
    score,
    steps,
    tier,
    // A report on a closed notice is not worth money, even when it is complete.
    canSellReport: stage === 'complete' && live,
    live,
    blockers,
  }
}

/** True when a record may be shown with a "verified" badge. */
export function isVerifiedRecord(opportunity: Opportunity) {
  return ['verified', 'corrected', 'deadline_changed'].includes(opportunity.verification)
}

/**
 * True when a buyer may be charged for a report on this notice.
 *
 * Checkout uses the same rule as the "Order the report" button, so a crafted
 * checkout link cannot charge for a closed, unresearched or withdrawn record.
 */
export function reportOnSale(opportunity: Opportunity | null | undefined) {
  return Boolean(opportunity && assessResearch(opportunity).canSellReport)
}
