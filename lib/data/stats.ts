/**
 * One counting module for every screen.
 *
 * Each page used to count its own list. This module defines the counting rules
 * once, so the home page, the browse page and the admin screens cannot show
 * different numbers for the same data.
 *
 * Rules:
 * - "published" is every record the public list returns.
 * - "open" is a published record whose deadline resolves to the future.
 * - "closing soon" is open with less than 72 hours left.
 * - "verified" means the verification status is verified, corrected or deadline changed.
 * - "research complete" needs every evidence step in lib/domain/research.ts.
 * - A country total counts published records, not records in the database.
 */

import type { Opportunity } from '../domain/types'
import { resolveDeadline } from '../domain/deadline.ts'
import { assessResearch, extractedRequirements, isVerifiedRecord } from '../domain/research.ts'

export interface OpportunityStats {
  total: number
  open: number
  closingSoon: number
  closedWithoutDeadline: number
  expired: number
  verified: number
  unreviewed: number
  needsReview: number
  researchComplete: number
  researchListedOnly: number
  nigeria: number
  nigeriaWithState: number
  countries: number
  categories: number
  missingDeadline: number
  assumedZone: number
  requirementsNotExtracted: number
  missingSourceUrl: number
  lastChecked: string | null
}

export function opportunityStats(all: Opportunity[], now = new Date()): OpportunityStats {
  let open = 0
  let closingSoon = 0
  let expired = 0
  let closedWithoutDeadline = 0
  let verified = 0
  let unreviewed = 0
  let needsReview = 0
  let researchComplete = 0
  let researchListedOnly = 0
  let nigeria = 0
  let nigeriaWithState = 0
  let missingDeadline = 0
  let assumedZone = 0
  let requirementsNotExtracted = 0
  let missingSourceUrl = 0
  let lastChecked: string | null = null

  for (const o of all) {
    const resolved = resolveDeadline(o.deadline, now)
    if (!o.deadline) {
      missingDeadline += 1
      closedWithoutDeadline += 1
    } else if (resolved.valid && resolved.expired) {
      expired += 1
    } else if (resolved.valid && !resolved.expired) {
      open += 1
      if ((resolved.hoursLeft ?? 0) < 72) closingSoon += 1
    } else {
      closedWithoutDeadline += 1
    }
    if (o.deadline?.source === 'buyer country') assumedZone += 1
    if (isVerifiedRecord(o)) verified += 1
    if (o.verification === 'unreviewed') unreviewed += 1
    if (['under_review', 'needs_clarification'].includes(o.verification)) needsReview += 1

    const research = assessResearch(o)
    if (research.stage === 'complete') researchComplete += 1
    if (research.stage === 'listed') researchListedOnly += 1
    if (extractedRequirements(o).length === 0) requirementsNotExtracted += 1
    if (!/^https?:\/\//.test(o.source?.url ?? '')) missingSourceUrl += 1

    if (o.country === 'NG') {
      nigeria += 1
      if (o.state) nigeriaWithState += 1
    }
    if (o.lastCheckedAt && (!lastChecked || o.lastCheckedAt > lastChecked)) lastChecked = o.lastCheckedAt
  }

  return {
    total: all.length,
    open,
    closingSoon,
    closedWithoutDeadline,
    expired,
    verified,
    unreviewed,
    needsReview,
    researchComplete,
    researchListedOnly,
    nigeria,
    nigeriaWithState,
    countries: new Set(all.map((o) => o.country)).size,
    categories: new Set(all.map((o) => o.category)).size,
    missingDeadline,
    assumedZone,
    requirementsNotExtracted,
    missingSourceUrl,
    lastChecked,
  }
}

/** The counting rules, printed on screen so a reader can check the numbers. */
export const COUNTING_RULES: { label: string; rule: string }[] = [
  { label: 'Published records', rule: 'Every record the public list returns.' },
  { label: 'Open', rule: 'The deadline resolves to a time in the future in its own time zone.' },
  { label: 'Closing soon', rule: 'Open with less than 72 hours left.' },
  { label: 'Verified', rule: 'Verification is verified, corrected or deadline changed.' },
  { label: 'Research complete', rule: 'All nine evidence steps in the research check are done.' },
  { label: 'Nigeria', rule: 'Published records whose buyer country is Nigeria.' },
]
