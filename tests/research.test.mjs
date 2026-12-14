import test from 'node:test'
import assert from 'node:assert/strict'

import { assessResearch, extractedRequirements, mandatoryRequirementCount, reportOnSale } from '../lib/domain/research.ts'
import { opportunityStats } from '../lib/data/stats.ts'
import { filterOpportunities } from '../lib/domain/search.ts'

const placeholder = {
  id: 'P1',
  slug: 'listing-only',
  reference: 'TEST-P1',
  title: 'Supply of wheelchairs',
  buyer: 'Test Buyer',
  buyerType: 'government',
  category: 'medical_equipment',
  type: 'itb',
  country: 'NG',
  countryName: 'Nigeria',
  state: 'Lagos',
  summary: 'Wheelchairs for clinics.',
  publishedAt: '0202-12-07',
  deadline: null,
  status: 'open',
  verification: 'unreviewed',
  lastCheckedAt: null,
  currency: 'NGN',
  estimatedValue: null,
  valueBasis: null,
  tenderFee: null,
  bidSecurity: null,
  siteVisit: null,
  preBidMeeting: null,
  submissionMethod: 'Sealed envelope',
  submissionAddress: null,
  contact: null,
  requirements: [
    {
      id: 'R1',
      text: 'The notice document has not been read yet, so its mandatory requirements are unknown.',
      mandatory: true,
      kind: 'eligibility',
      status: 'missing',
    },
  ],
  source: { name: 'Test', dataset: 'test', url: 'https://example.test/1', retrievedAt: '2026-12-01T00:00:00Z' },
  documents: [],
  amendments: [],
  tags: ['wheelchairs'],
  isDemo: false,
  bidderScope: 'any',
}

const complete = {
  ...placeholder,
  id: 'C1',
  slug: 'complete',
  reference: 'TEST-C1',
  verification: 'verified',
  reviewedBy: 'Test reviewer',
  reviewedAt: '2026-12-10T09:00:00Z',
  publishedAt: '2026-12-01',
  deadline: { local: '2027-01-11T10:00', timeZone: 'Africa/Lagos', source: 'notice text' },
  contact: { email: 'buyer@example.test' },
  tenderFee: { required: true, amount: 20000, currency: 'NGN' },
  requirements: [
    { id: 'R1', text: 'Company registration certificate', mandatory: true, kind: 'document', status: 'missing' },
    { id: 'R2', text: 'Delivery plan', mandatory: false, kind: 'technical', status: 'missing' },
    { id: 'R3', text: 'Tax clearance for the last three years', mandatory: true, kind: 'eligibility', status: 'missing' },
  ],
  documents: [{ name: 'Tender document', url: 'https://example.test/doc', kind: 'tender_document' }],
}

test('a "not read yet" placeholder is not counted as a buyer requirement', () => {
  assert.equal(extractedRequirements(placeholder).length, 0)
  assert.equal(mandatoryRequirementCount(placeholder), 0)
  const research = assessResearch(placeholder)
  assert.equal(research.stage, 'listed')
  assert.equal(research.canSellReport, false)
  assert.ok(research.blockers.includes('Mandatory requirements copied, or the notice points to the tender document'))
})

test('a fully evidenced record is research complete and may be sold', () => {
  const research = assessResearch(complete)
  assert.equal(research.stage, 'complete')
  assert.equal(research.score, 100)
  assert.equal(research.canSellReport, true)
})

test('an unclear verification marks the research incomplete', () => {
  const research = assessResearch({ ...complete, verification: 'needs_clarification' })
  assert.equal(research.stage, 'incomplete')
  assert.equal(research.canSellReport, false)
})

test('a text that only points at the tender document is notice-level research', () => {
  const gapOnly = {
    ...complete,
    requirements: [
      {
        id: 'GAP',
        text: 'The public notice does not carry the mandatory list. Read it in the tender document linked on this record.',
        mandatory: false,
        kind: 'submission',
        status: 'missing',
      },
    ],
  }
  const research = assessResearch(gapOnly)
  assert.equal(research.tier, 'notice')
  assert.equal(extractedRequirements(gapOnly).length, 0)
  assert.equal(research.stage, 'complete')
  assert.equal(research.canSellReport, true)
})

test('a complete report on a closed notice is not on sale', () => {
  const research = assessResearch({ ...complete, deadline: { local: '2026-01-11T10:00', timeZone: 'Africa/Lagos', source: 'notice text' } })
  assert.equal(research.stage, 'complete')
  assert.equal(research.live, false)
  assert.equal(research.canSellReport, false)
})

test('checkout and the record page share one sale rule', () => {
  assert.equal(reportOnSale(complete), true)
  assert.equal(reportOnSale(placeholder), false)
  assert.equal(reportOnSale({ ...complete, verification: 'needs_clarification' }), false)
  assert.equal(
    reportOnSale({ ...complete, deadline: { local: '2026-01-11T10:00', timeZone: 'Africa/Lagos', source: 'notice text' } }),
    false,
  )
  assert.equal(reportOnSale(null), false)
  assert.equal(reportOnSale(undefined), false)
})

test('stats use one rule for the published list', () => {
  const stats = opportunityStats([placeholder, complete], new Date('2026-12-14T00:00:00Z'))
  assert.equal(stats.total, 2)
  assert.equal(stats.open, 1)
  assert.equal(stats.missingDeadline, 1)
  assert.equal(stats.verified, 1)
  assert.equal(stats.unreviewed, 1)
  assert.equal(stats.researchComplete, 1)
  assert.equal(stats.requirementsNotExtracted, 1)
  assert.equal(stats.nigeria, 2)
})

test('the research filter selects by stage', () => {
  const onlyListed = filterOpportunities([placeholder, complete], { research: 'listed' })
  assert.deepEqual(onlyListed.map((o) => o.id), ['P1'])
  const onlyComplete = filterOpportunities([placeholder, complete], { research: 'complete' })
  assert.deepEqual(onlyComplete.map((o) => o.id), ['C1'])
})
