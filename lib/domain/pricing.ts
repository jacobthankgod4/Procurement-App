import type { ResearchTier } from './research.ts'

/**
 * Commercial catalogue.
 *
 * Prices are data, not constants scattered through the UI: the checkout reads
 * the same record the admin screen edits. Every paid item carries a disclosure
 * that separates this platform's own service fee from any fee a procuring
 * entity charges.
 */

export type PlanId = 'free' | 'intelligence_pack' | 'report_bundle' | 'pro' | 'bid_basic' | 'bid_standard' | 'bid_advanced'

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
    description: 'A researched report on one opportunity, copied from the original notice and signed by its reviewer. Price depends on the research tier: notice-level or full dossier.',
    price: 4900,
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
    id: 'report_bundle',
    name: 'Five-report bundle',
    description: 'Five single opportunity reports bought together at a lower per-report price. One-time payment: no subscription, nothing renews.',
    price: 12999,
    currency: 'NGN',
    interval: 'one_off',
    features: [
      'Five research credits, each for one eligible notice-tier intelligence report',
      'Effective price of NGN 2,599.80 per report',
      'Each report copied from the original notice and signed by its reviewer',
      'Full research dossier available for the upgrade difference',
      'Reviewer name and date on each report',
    ],
    limits: { savedOpportunities: null, intelligenceReports: 5, bidWorkspaces: null },
    active: true,
    requiresScopeAgreement: false,
    selfServe: true,
  },
  {
    id: 'pro',
    name: 'Pro membership',
    description: 'Alerts, filters, watchlists and a workspace for each bid, billed monthly.',
    price: 14900,
    currency: 'NGN',
    interval: 'month',
    features: [
      'Saved searches and daily or weekly alerts',
      'Advanced filters',
      'Unlimited watchlists',
      'Deadline reminders',
      'One full research dossier each month',
      'Supplier matching',
      'Bid workspace and document folders',
    ],
    limits: { savedOpportunities: null, intelligenceReports: 1, bidWorkspaces: null },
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

/**
 * Price of a single opportunity report, derived from its research tier.
 * Notice-level research is cheaper than a full dossier. The tier is a fact
 * about what was read, not a choice the buyer makes.
 */
export function reportPrice(tier: ResearchTier): number {
  return tier === 'full' ? 9900 : 4900
}

/** Number of reports granted by one five-report bundle. */
export const BUNDLE_REPORT_COUNT = 5

/** Total price of one five-report bundle, in Naira. */
export const BUNDLE_PRICE = 12999

/** Effective price per report inside a five-report bundle. */
export const BUNDLE_EFFECTIVE_PRICE_PER_REPORT = 2599.8

/** Price of upgrading a notice-tier report to a full dossier. */
export function upgradeDifference(baseAmount?: number): number {
  const full = reportPrice('full')
  const base = baseAmount ?? reportPrice('notice')
  // Integer kobo to avoid floating-point drift, then back to naira.
  return (Math.round(full * 100) - Math.round(base * 100)) / 100
}

/** Upgrade amount when the original report was bought with a bundle credit. */
export function bundleCreditUpgradeDifference(): number {
  return upgradeDifference(BUNDLE_EFFECTIVE_PRICE_PER_REPORT)
}

/**
 * Five report credits granted only after a verified successful payment for the
 * bundle. A credit redeems one eligible notice-tier intelligence report.
 * Duplicate redemption of the same notice, and redemption beyond the credit
 * balance, are refused.
 */
export interface ReportCreditRedemption {
  bundleReference: string
  opportunitySlug: string
  redeemedAt: string
}

export function creditsGranted(paidBundleCount: number): number {
  return Math.max(0, Math.floor(paidBundleCount)) * BUNDLE_REPORT_COUNT
}

export function creditsRemaining(granted: number, redeemed: number): number {
  return Math.max(0, granted - Math.max(0, redeemed))
}

export function canRedeemBundleCredit(
  granted: number,
  redeemedSlugs: string[],
  slug: string,
): { ok: boolean; reason?: string } {
  if (!slug) return { ok: false, reason: 'Choose the notice the credit is for.' }
  if (redeemedSlugs.includes(slug)) {
    return { ok: false, reason: 'That notice already has a report unlocked by a credit.' }
  }
  if (redeemedSlugs.length >= granted) {
    return { ok: false, reason: 'All report credits for this bundle have been used.' }
  }
  return { ok: true }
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
