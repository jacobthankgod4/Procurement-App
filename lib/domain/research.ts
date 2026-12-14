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
 */

import type { Opportunity } from './types'

const PLACEHOLDER = /has not been read yet|requirements are unknown/i

export function isPlaceholderRequirement(text: string) {
  return PLACEHOLDER.test(String(text ?? ''))
}

/** Requirements copied out of the notice, without the "not read" placeholder. */
export function extractedRequirements(opportunity: Opportunity) {
  return opportunity.requirements.filter((r) => !isPlaceholderRequirement(r.text))
}

export function mandatoryRequirementCount(opportunity: Opportunity) {
  return extractedRequirements(opportunity).filter((r) => r.mandatory).length
}

export type ResearchStage = 'listed' | 'in_progress' | 'complete' | 'incomplete'

export interface ResearchAssessment {
  stage: ResearchStage
  label: string
  /** Share of the evidence steps that are done, 0–100. */
  score: number
  steps: { label: string; done: boolean }[]
  /** A complete, reviewed report may be sold at the full price. */
  canSellReport: boolean
  blockers: string[]
}

const STAGE_LABEL: Record<ResearchStage, string> = {
  listed: 'Listing only',
  in_progress: 'Research in progress',
  complete: 'Research complete',
  incomplete: 'Research incomplete',
}

export function assessResearch(opportunity: Opportunity): ResearchAssessment {
  const extracted = extractedRequirements(opportunity)
  const reviewed = ['verified', 'corrected', 'deadline_changed'].includes(opportunity.verification)
  const zoneEvidenced = Boolean(opportunity.deadline?.timeZone) && opportunity.deadline?.source !== 'buyer country'

  const steps = [
    { label: 'Original source address recorded', done: /^https?:\/\//.test(opportunity.source?.url ?? '') },
    { label: 'Verification signed by a named reviewer', done: reviewed },
    { label: 'Closing date and time published', done: Boolean(opportunity.deadline) },
    { label: 'Deadline time zone taken from the notice', done: zoneEvidenced },
    { label: 'Mandatory requirements copied from the notice', done: extracted.length > 0 },
    { label: 'Required documents listed', done: extracted.some((r) => r.kind === 'document') },
    { label: 'Submission instructions recorded', done: Boolean(opportunity.submissionMethod) },
    { label: 'Official contact published in the record', done: Boolean(opportunity.contact?.email || opportunity.contact?.name) },
    { label: 'Tender fee or bid security recorded, or stated as absent', done: Boolean(opportunity.tenderFee || opportunity.bidSecurity) },
  ]

  const done = steps.filter((s) => s.done).length
  const score = Math.round((done / steps.length) * 100)
  const unclear = ['needs_clarification', 'disputed', 'withdrawn'].includes(opportunity.verification)

  let stage: ResearchStage
  if (unclear) stage = 'incomplete'
  else if (score === 100) stage = 'complete'
  else if (extracted.length === 0) stage = 'listed'
  else stage = 'in_progress'

  const blockers = steps.filter((s) => !s.done).map((s) => s.label)

  return {
    stage,
    label: STAGE_LABEL[stage],
    score,
    steps,
    canSellReport: stage === 'complete',
    blockers,
  }
}

/** True when a record may be shown with a "verified" badge. */
export function isVerifiedRecord(opportunity: Opportunity) {
  return ['verified', 'corrected', 'deadline_changed'].includes(opportunity.verification)
}
