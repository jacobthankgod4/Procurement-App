/**
 * Commercial catalogue.
 *
 * Prices are data, not constants scattered through the UI: the checkout reads
 * the same record the admin screen edits. Every paid item carries a disclosure
 * that separates this platform's own service fee from any fee a procuring
 * entity charges.
 */

export type PlanId = 'free' | 'intelligence_pack' | 'pro' | 'bid_basic' | 'bid_standard' | 'bid_advanced'

export type BillingInterval = 'one_off' | 'month' | 'none'

export interface Plan {
  id: PlanId
  name: string
  description: string
  price: number
  currency: string
  interval: BillingInterval
  features: string[]
  limits: { savedOpportunities: number | null; intelligenceReports: number | null; bidWorkspaces: number | null }
  active: boolean
  requiresScopeAgreement: boolean
  /**
   * True when this site can deliver the product immediately after a verified
   * payment. Membership and bid support are agreed in writing first, so they
   * are never self-serve: no checkout link may take money for them.
   */
  selfServe: boolean
}

export const CATALOGUE: Plan[] = [
  {
    id: 'free',
    name: 'Free account',
    description: 'Browse published opportunities and keep a short list.',
    price: 0,
    currency: 'NGN',
    interval: 'none',
    features: [
      'Browse and search published opportunities',
      'Original source link on every record',
      'Up to 5 saved opportunities',
      'Basic dashboard',
    ],
    limits: { savedOpportunities: 5, intelligenceReports: 0, bidWorkspaces: 1 },
    active: true,
    requiresScopeAgreement: false,
    selfServe: true,
  },
  {
    id: 'intelligence_pack',
    name: 'Single opportunity report',
    description: 'A researched report on one opportunity, copied from the original notice and signed by its reviewer.',
    price: 10000,
    currency: 'NGN',
    interval: 'one_off',
    features: [
      'Structured opportunity report',
      'Requirement and document checklist',
      'Eligibility questions to confirm',
      'Risks and ambiguities named',
      'Reviewer name and date shown on the report',
    ],
    limits: { savedOpportunities: null, intelligenceReports: 1, bidWorkspaces: null },
    active: true,
    requiresScopeAgreement: false,
    selfServe: true,
  },
  {
    id: 'pro',
    name: 'Pro membership',
    description: 'Alerts, filters, watchlists and a workspace for each bid, billed monthly.',
    price: 25000,
    currency: 'NGN',
    interval: 'month',
    features: [
      'Saved searches and daily or weekly alerts',
      'Advanced filters',
      'Unlimited watchlists',
      'Deadline reminders',
      '5 intelligence packs each month',
      'Bid workspace and document folders',
    ],
    limits: { savedOpportunities: null, intelligenceReports: 5, bidWorkspaces: null },
    active: true,
    requiresScopeAgreement: false,
    selfServe: false,
  },
  {
    id: 'bid_basic',
    name: 'Bid support - basic',
    description: 'Compliance check and document checklist for one opportunity.',
    price: 50000,
    currency: 'NGN',
    interval: 'one_off',
    features: ['Eligibility review', 'Compliance checklist', 'Submission readiness check'],
    limits: { savedOpportunities: null, intelligenceReports: 0, bidWorkspaces: 1 },
    active: true,
    requiresScopeAgreement: true,
    selfServe: false,
  },
  {
    id: 'bid_standard',
    name: 'Bid support - standard',
    description: 'Bid support with a reviewed technical response outline.',
    price: 100000,
    currency: 'NGN',
    interval: 'one_off',
    features: ['Everything in basic', 'Technical response outline', 'Two review rounds'],
    limits: { savedOpportunities: null, intelligenceReports: 0, bidWorkspaces: 1 },
    active: true,
    requiresScopeAgreement: true,
    selfServe: false,
  },
  {
    id: 'bid_advanced',
    name: 'Bid support - advanced',
    description: 'Full preparation support, from documents to final submission check.',
    price: 150000,
    currency: 'NGN',
    interval: 'one_off',
    features: ['Everything in standard', 'Full document preparation', 'Final compliance review'],
    limits: { savedOpportunities: null, intelligenceReports: 0, bidWorkspaces: 1 },
    active: true,
    requiresScopeAgreement: true,
    selfServe: false,
  },
]

export function plan(id: string): Plan | null {
  return CATALOGUE.find((p) => p.id === id && p.active) ?? null
}

export function priceOf(id: string): number {
  return plan(id)?.price ?? NaN
}

export interface Coupon {
  code: string
  percentOff: number
  appliesTo: PlanId[]
  active: boolean
}

/** A discount never makes an order free, and never changes the plan's features. */
export function applyCoupon(base: number, coupon: Coupon | null, planId: PlanId): number {
  if (!coupon || !coupon.active) return base
  if (coupon.appliesTo.length && !coupon.appliesTo.includes(planId)) return base
  const percent = Math.min(100, Math.max(0, coupon.percentOff))
  return Math.max(1, Math.round(base * (1 - percent / 100)))
}

export function feeDisclosure(item: Plan): string {
  if (item.price === 0) return 'No charge.'
  return (
    `${item.currency} ${item.price.toLocaleString('en-NG')} is ProcureNow's own service fee for this ` +
    'product. It is not a tender fee, application fee or payment to any procuring organisation. ' +
    'The original public notice stays free to read at its source.'
  )
}

export function isSubscription(item: Plan) {
  return item.interval === 'month'
}

/** Entitlements follow the paid plan; an unpaid order grants nothing. */
export function entitlementsFor(paidPlanIds: string[]) {
  const paid = CATALOGUE.filter((p) => paidPlanIds.includes(p.id))
  const pro = paid.some((p) => p.id === 'pro')
  return {
    pro,
    savedOpportunities: pro ? null : 5,
    intelligenceReports: paid.reduce((sum, p) => sum + (p.limits.intelligenceReports ?? 0), 0),
    bidWorkspaces: paid.some((p) => p.limits.bidWorkspaces === null) ? null : 1,
    paidPlans: paid.map((p) => p.id),
  }
}
