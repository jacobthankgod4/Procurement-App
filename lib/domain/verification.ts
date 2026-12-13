/**
 * Opportunity verification.
 *
 * A badge is only worth having if a rule stands behind it. Publishing requires
 * a traceable primary source, a deadline whose zone is evidenced, a positive
 * verification decision, and no open dispute.
 */

import type { Opportunity, VerificationStatus } from './types'

export const VERIFICATION_STATUSES: { id: VerificationStatus; label: string; tone: 'neutral' | 'info' | 'ok' | 'warn' | 'bad' }[] = [
  { id: 'unreviewed', label: 'Unreviewed', tone: 'neutral' },
  { id: 'under_review', label: 'Under review', tone: 'info' },
  { id: 'source_confirmed', label: 'Source confirmed', tone: 'info' },
  { id: 'verified', label: 'Verified', tone: 'ok' },
  { id: 'needs_clarification', label: 'Needs clarification', tone: 'warn' },
  { id: 'corrected', label: 'Corrected', tone: 'warn' },
  { id: 'deadline_changed', label: 'Deadline changed', tone: 'warn' },
  { id: 'disputed', label: 'Disputed', tone: 'bad' },
  { id: 'withdrawn', label: 'Withdrawn', tone: 'bad' },
  { id: 'expired', label: 'Expired', tone: 'neutral' },
  { id: 'archived', label: 'Archived', tone: 'neutral' },
]

export function verificationLabel(status: VerificationStatus) {
  return VERIFICATION_STATUSES.find((s) => s.id === status) ?? { id: status, label: status, tone: 'neutral' as const }
}

/** What a reviewer must have checked before a status is allowed. */
export const CHECKLIST = [
  'The notice opens at the address recorded as its source.',
  'The issuing organisation on the notice matches the buyer recorded here.',
  'The reference number matches the notice exactly.',
  'The title matches the notice.',
  'The closing date and time match the notice.',
  'The time zone is stated on the notice, or the record says it was assumed.',
  'The submission method matches the notice.',
  'No amendment or addendum is unrecorded.',
  'No payment to a personal account is requested.',
]

export interface VerificationRecord {
  opportunityId: string
  status: VerificationStatus
  reviewer: string | null
  checkedAt: string | null
  sourceUrl: string | null
  notes: string
  checklist: { item: string; done: boolean }[]
}

export interface PublishCheck {
  ok: boolean
  blockers: string[]
}

export function canPublish(record: Pick<Opportunity, 'verification' | 'source' | 'deadline' | 'isDemo'>, verification: VerificationRecord | null): PublishCheck {
  const blockers: string[] = []
  if (!['verified', 'corrected', 'deadline_changed'].includes(record.verification)) {
    blockers.push(`Verification status is "${verificationLabel(record.verification).label}", not verified.`)
  }
  if (!record.source?.url || !/^https?:\/\//.test(record.source.url)) {
    blockers.push('No primary source URL is recorded.')
  }
  if (!record.deadline) {
    blockers.push('No deadline is recorded.')
  } else if (!record.deadline.timeZone) {
    blockers.push('The deadline has no evidenced time zone, so the closing instant is unknown.')
  }
  if (!verification?.reviewer) blockers.push('No named reviewer has signed the verification.')
  if (verification?.checklist.some((c) => !c.done)) blockers.push('The verification checklist is incomplete.')
  if (record.verification === 'disputed') blockers.push('The record is disputed.')
  return { ok: blockers.length === 0, blockers }
}

/** Legal moves between statuses, so a correction keeps its history. */
export const TRANSITIONS: Record<VerificationStatus, VerificationStatus[]> = {
  unreviewed: ['under_review', 'archived'],
  under_review: ['source_confirmed', 'needs_clarification', 'disputed', 'archived'],
  source_confirmed: ['verified', 'needs_clarification', 'disputed', 'withdrawn'],
  verified: ['corrected', 'deadline_changed', 'disputed', 'withdrawn', 'expired', 'archived'],
  needs_clarification: ['under_review', 'archived'],
  corrected: ['verified', 'source_confirmed', 'under_review'],
  deadline_changed: ['verified', 'source_confirmed', 'under_review'],
  disputed: ['under_review', 'withdrawn'],
  withdrawn: ['archived'],
  expired: ['archived', 'corrected'],
  archived: [],
}

export function canTransition(from: VerificationStatus, to: VerificationStatus) {
  return TRANSITIONS[from].includes(to)
}
