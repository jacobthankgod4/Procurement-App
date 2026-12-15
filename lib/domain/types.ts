/**
 * Domain types for ProcureNow.
 *
 * Every field that a source may not publish is nullable, and the UI prints
 * "Not stated" rather than a guess. Nothing here is optional-by-convenience:
 * the null is information.
 */

export type VerificationStatus =
  | 'unreviewed'
  | 'under_review'
  | 'source_confirmed'
  | 'verified'
  | 'needs_clarification'
  | 'corrected'
  | 'deadline_changed'
  | 'disputed'
  | 'withdrawn'
  | 'expired'
  | 'archived'

export type OpportunityStatus = 'open' | 'closing_soon' | 'closed' | 'awarded' | 'cancelled'

export type OpportunityType =
  | 'rfp'
  | 'rfq'
  | 'itb'
  | 'ifb'
  | 'eoi'
  | 'reoi'
  | 'prequalification'
  | 'rfi'
  | 'framework'
  | 'grant'
  | 'consulting'
  | 'supply'
  | 'works'
  | 'services'
  | 'other'

export interface Deadline {
  /** Wall clock as published, e.g. 2027-01-11T10:00 */
  local: string
  /** IANA zone when the source states one; null when it does not. */
  timeZone: string | null
  /** Where the zone came from, so a reader can judge it. */
  source: 'notice text' | 'buyer country' | 'unstated' | 'source offset'
  evidence?: string | null
  note?: string
}

export interface Requirement {
  id: string
  text: string
  mandatory: boolean
  kind: 'document' | 'technical' | 'commercial' | 'eligibility' | 'submission'
  status: 'missing' | 'in_progress' | 'satisfied' | 'not_applicable'
  sourcePage?: number | null
}

export interface OpportunitySource {
  name: string
  dataset: string
  url: string
  retrievedAt: string
  externalId?: string
}

export interface Opportunity {
  id: string
  slug: string
  reference: string
  title: string
  buyer: string
  buyerType: 'government' | 'donor' | 'un_agency' | 'private' | 'unknown'
  category: string
  subcategory?: string | null
  type: OpportunityType
  country: string
  countryName: string
  state?: string | null
  city?: string | null
  summary: string
  scope?: string | null
  publishedAt: string | null
  deadline: Deadline | null
  status: OpportunityStatus
  verification: VerificationStatus
  lastCheckedAt: string | null
  /** Who or what signed the record: a person, or the automated notice reader. */
  reviewedBy?: string | null
  reviewedAt?: string | null
  /** Evidence score 0–100, and the stage it produced at the time of review. */
  researchScore?: number | null
  researchStage?: string | null
  /** A short, verbatim excerpt from the notice, so the evidence is visible. */
  noticeExcerpt?: string | null
  /** Full readable text of the original notice, extracted at research time. */
  noticeText?: string | null
  currency: string | null
  estimatedValue: number | null
  valueBasis: 'published' | 'estimate' | null
  tenderFee: { required: boolean; amount?: number | null; currency?: string | null; note?: string } | null
  bidSecurity: { required: boolean; amount?: number | null; currency?: string | null; note?: string } | null
  siteVisit: string | null
  preBidMeeting: string | null
  submissionMethod: string | null
  submissionAddress: string | null
  contact: { name?: string | null; email?: string | null; phone?: string | null } | null
  requirements: Requirement[]
  source: OpportunitySource
  documents: { name: string; url: string | null; kind: string }[]
  amendments: { date: string; summary: string; incorporated: boolean }[]
  tags: string[]
  isDemo: boolean
  // Who may bid on this notice, derived from the notice text. 'any' means no
  // restriction was stated.
  bidderScope: 'individual' | 'company' | 'any'
}

export interface Organisation {
  id: string
  name: string
  country: string
  countryName: string
  registeredNumber: string | null
  categories: string[]
  products: string[]
  services: string[]
  coverage: string[]
  yearsOperating: number | null
  certifications: string[]
  profileComplete: number
  plan: 'free' | 'pro' | 'none'
  // Set when the supplier saves their own profile. Null means the record is
  // still the seeded demo data and must not be used for a match score.
  profileSavedAt: string | null
  // 'individual' = a single consultant; 'company' = an organisation.
  accountType: 'individual' | 'company'
  // Approval policy for this organisation.
  approvalPolicy: { requireApprovalForBid: boolean; approvers: string[] }
}

export interface Watchlist {
  id: string
  name: string
  opportunityIds: string[]
  isDefault: boolean
}

export interface SavedSearch {
  id: string
  name: string
  query: string
  category: string | null
  country: string | null
  frequency: 'instant' | 'daily' | 'weekly' | 'off'
}

export interface Order {
  id: string
  reference: string
  productId: string
  amount: number
  currency: string
  status: 'pending' | 'paid' | 'failed' | 'abandoned' | 'refunded'
  provider: 'paystack' | 'flutterwave'
  providerReference: string | null
  /** The notice a one-off report was bought for. Null for plans. */
  opportunitySlug?: string | null
  createdAt: string
  paidAt: string | null
}

export interface Confidence {
  score: number
  reasons: { label: string; ok: boolean; detail: string }[]
  classification: 'potentially_suitable' | 'requires_review' | 'missing_requirement' | 'unlikely' | 'insufficient_information'
}
