/**
 * Report access.
 *
 * A report is unlocked by a paid order for that notice. A pending order, a
 * browser redirect or a saved opportunity grants nothing. The check reads the
 * order status the payment webhook wrote, not a query string.
 */

import { getSession } from '../auth/session'
import { getOpportunity, orders } from './store'
import type { Opportunity, Order } from '../domain/types'
import { assessResearch } from '../domain/research'

export interface ReportAccess {
  state: 'anonymous' | 'not_found' | 'not_researched' | 'closed' | 'locked' | 'open'
  opportunity: Opportunity | null
  order: Order | null
}

export async function getReportAccess(slug: string): Promise<ReportAccess> {
  const opportunity = await getOpportunity(slug)
  if (!opportunity) return { state: 'not_found', opportunity: null, order: null }

  const session = await getSession()
  if (!session) return { state: 'anonymous', opportunity, order: null }

  const list = await orders(session.organisationId)
  const paid = list.find(
    (order) => order.status === 'paid' && order.opportunitySlug === slug,
  ) ?? null

  if (paid) return { state: 'open', opportunity, order: paid }

  const research = assessResearch(opportunity)
  if (research.stage === 'complete' && !research.live) return { state: 'closed', opportunity, order: null }
  if (!research.canSellReport) return { state: 'not_researched', opportunity, order: null }
  return { state: 'locked', opportunity, order: null }
}
