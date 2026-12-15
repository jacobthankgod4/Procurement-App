import test from 'node:test'
import assert from 'node:assert/strict'

import { planDeadline, resolveDeadline, buyerZone, statedZone } from '../lib/domain/deadline.ts'
import { priceOf, applyCoupon, entitlementsFor, feeDisclosure, plan, CATALOGUE, reportPrice, BUNDLE_REPORT_COUNT, BUNDLE_PRICE, BUNDLE_EFFECTIVE_PRICE_PER_REPORT, creditsGranted, creditsRemaining, canRedeemBundleCredit, upgradeDifference } from '../lib/domain/pricing.ts'
import { scoreMatch } from '../lib/domain/matching.ts'
import { canPublish, canTransition } from '../lib/domain/verification.ts'
import { canSettle, parsePaystackEvent, verifyPaystackSignature, verifyFlutterwaveSignature } from '../lib/payments/providers.ts'
import { safeInternalPath } from '../lib/utils.ts'

const opportunity = {
  id: 'T1',
  slug: 't1',
  reference: 'TEST-1',
  title: 'Supply of wheelchairs',
  buyer: 'Test Buyer',
  buyerType: 'government',
  category: 'medical_equipment',
  type: 'itb',
  country: 'NG',
  countryName: 'Nigeria',
  state: 'Lagos',
  summary: 'Wheelchairs for clinics.',
  publishedAt: '2026-12-01',
  status: 'open',
  verification: 'verified',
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
  requirements: [{ id: 'R1', text: 'Registration certificate', mandatory: true, kind: 'document', status: 'missing' }],
  source: { name: 'Test', dataset: 'test', url: 'https://example.test/1', retrievedAt: '2026-12-01T00:00:00Z' },
  documents: [],
  amendments: [],
  tags: ['wheelchairs'],
  isDemo: true,
}

const org = {
  id: 'o1',
  name: 'Test Supplier',
  country: 'NG',
  countryName: 'Nigeria',
  registeredNumber: null,
  categories: ['medical_equipment'],
  products: ['wheelchairs'],
  services: ['installation'],
  coverage: ['Nigeria'],
  yearsOperating: 5,
  certifications: [],
  profileComplete: 70,
  plan: 'free',
}

test('a stated zone is used, and a silent source falls back with a label', () => {
  const stated = planDeadline({ local: '2027-01-11T10:00', text: '10:00 am West Africa Time', country: 'NG' })
  assert.equal(stated.timeZone, 'Africa/Lagos')
  assert.equal(stated.source, 'notice text')

  const assumed = planDeadline({ local: '2027-01-11T10:00', text: '10:00 am', country: 'NG' })
  assert.equal(assumed.timeZone, 'Africa/Lagos')
  assert.equal(assumed.source, 'buyer country')
  assert.match(assumed.note, /assumption/)
})

test('a country with several zones gets no zone guess', () => {
  const plan_ = planDeadline({ local: '2027-01-11T10:00', text: '10:00 am', country: 'US' })
  assert.equal(plan_.timeZone, null)
  assert.equal(plan_.source, 'unstated')
  assert.equal(buyerZone('US'), null)
})

test('a deadline resolves to an exact instant in its own zone', () => {
  const resolved = resolveDeadline({ local: '2026-12-22T12:00', timeZone: 'Africa/Lagos', source: 'notice text' }, new Date('2026-12-01T00:00:00Z'))
  assert.equal(resolved.utc, '2026-12-22T11:00:00.000Z')
  assert.equal(resolved.expired, false)
})

test('an unfixed deadline refuses to resolve', () => {
  const resolved = resolveDeadline({ local: '2026-12-22T12:00', timeZone: null, source: 'unstated' })
  assert.equal(resolved.valid, false)
  assert.match(resolved.note, /time zone/)
})

test('the zone reader names the token it found', () => {
  assert.equal(statedZone('1000Hrs EAT').timeZone, 'Africa/Nairobi')
  assert.equal(statedZone('no zone at all'), null)
})

test('prices come from the catalogue, and a coupon never makes an item free', () => {
  assert.equal(priceOf('pro'), 14900)
  assert.equal(priceOf('nope'), NaN)
  const discounted = applyCoupon(25000, { code: 'X', percentOff: 100, appliesTo: [], active: true }, 'pro')
  assert.equal(discounted, 1)
  assert.equal(applyCoupon(25000, { code: 'X', percentOff: 20, appliesTo: ['pro'], active: true }, 'pro'), 20000)
  assert.equal(applyCoupon(25000, { code: 'X', percentOff: 20, appliesTo: ['free'], active: true }, 'pro'), 25000)
})

test('the fee disclosure keeps our fee and a tender fee apart', () => {
  assert.match(feeDisclosure(plan('pro')), /not a tender fee/)
})

test('only reports are sold through self-serve checkout today', () => {  const selfServe = CATALOGUE.filter((p) => p.price > 0 && p.selfServe).map((p) => p.id)
  assert.deepEqual(selfServe, ['intelligence_pack', 'report_bundle'])
  // Membership and bid support are agreed in writing first; checkout refuses them.
  for (const id of ['pro', 'bid_basic', 'bid_standard', 'bid_advanced']) {
    assert.equal(plan(id)?.selfServe, false)
  }
})

test('the five-report bundle is a one-off product at the settled price', () => {
  const bundle = plan('report_bundle')
  assert.equal(bundle?.name, 'Five-report bundle')
  assert.equal(bundle?.price, 12999)
  assert.equal(bundle?.interval, 'one_off')
  assert.equal(bundle?.limits.intelligenceReports, 5)
  assert.equal(BUNDLE_REPORT_COUNT, 5)
  assert.equal(BUNDLE_PRICE, 12999)
  assert.equal(BUNDLE_EFFECTIVE_PRICE_PER_REPORT, 2599.8)
})

test('a post-login destination must stay on this site', () => {
  assert.equal(safeInternalPath('/checkout?plan=intelligence_pack&opportunity=wb-1'), '/checkout?plan=intelligence_pack&opportunity=wb-1')
  assert.equal(safeInternalPath('  /dashboard  '), '/dashboard')
  assert.equal(safeInternalPath('https://evil.test/steal'), null)
  assert.equal(safeInternalPath('//evil.test/steal'), null)
  assert.equal(safeInternalPath('/\\evil.test'), null)
  assert.equal(safeInternalPath('javascript:alert(1)'), null)
  assert.equal(safeInternalPath(''), null)
  assert.equal(safeInternalPath(undefined), null)
})

test('an unpaid plan grants no paid entitlement', () => {
  const free = entitlementsFor([])
  assert.equal(free.pro, false)
  assert.equal(free.intelligenceReports, 0)
  const pro = entitlementsFor(['pro'])
  assert.equal(pro.pro, true)
  assert.equal(pro.intelligenceReports, 1)
})

test('a paid bundle grants five report credits', () => {
  const bundle = entitlementsFor(['report_bundle'])
  assert.equal(bundle.intelligenceReports, 5)
  assert.equal(creditsGranted(1), 5)
  assert.equal(creditsGranted(2), 10)
  assert.equal(creditsRemaining(5, 2), 3)
  assert.equal(canRedeemBundleCredit(5, ['a'], 'b').ok, true)
  assert.equal(canRedeemBundleCredit(5, ['a'], 'a').ok, false)
  assert.equal(canRedeemBundleCredit(5, ['a', 'b', 'c', 'd', 'e'], 'f').ok, false)
  assert.equal(upgradeDifference(), 5000)
})

test('the match score explains itself and never claims eligibility', () => {
  const match = scoreMatch(org, opportunity)
  assert.ok(match.score > 0)
  assert.ok(match.reasons.length >= 5)
  assert.equal(match.classification, 'missing_requirement')
  const none = scoreMatch(null, opportunity)
  assert.equal(none.classification, 'insufficient_information')
})

test('publishing needs a verified record, a source, a zone and a reviewer', () => {
  const record = { ...opportunity, deadline: { local: '2027-01-01T10:00', timeZone: 'Africa/Lagos', source: 'notice text' } }
  const good = canPublish(record, {
    opportunityId: 'T1',
    status: 'verified',
    reviewer: 'A Reviewer',
    checkedAt: new Date().toISOString(),
    sourceUrl: record.source.url,
    notes: '',
    checklist: [{ item: 'x', done: true }],
  })
  assert.equal(good.ok, true)

  const noReviewer = canPublish(record, null)
  assert.equal(noReviewer.ok, false)
  assert.ok(noReviewer.blockers.some((b) => /reviewer/i.test(b)))

  const noZone = canPublish({ ...record, deadline: { local: '2027-01-01T10:00', timeZone: null, source: 'unstated' } }, {
    opportunityId: 'T1', status: 'verified', reviewer: 'A', checkedAt: '', sourceUrl: record.source.url, notes: '', checklist: [{ item: 'x', done: true }],
  })
  assert.equal(noZone.ok, false)
})

test('verification moves follow the allowed graph', () => {
  assert.equal(canTransition('unreviewed', 'under_review'), true)
  assert.equal(canTransition('unreviewed', 'verified'), false)
  assert.equal(canTransition('withdrawn', 'verified'), false)
})

test('a payment event settles only a matching order', () => {
  const order = { reference: 'PH-1', amount: 25000, currency: 'NGN', status: 'pending' }
  const event = { provider: 'paystack', reference: 'PH-1', providerReference: 'p1', amountMinor: 2500000, currency: 'NGN', status: 'success' }
  assert.equal(canSettle({ order, event, successfulStatuses: ['success'] }).ok, true)
  assert.equal(canSettle({ order, event: { ...event, amountMinor: 100 }, successfulStatuses: ['success'] }).ok, false)
  assert.equal(canSettle({ order, event: { ...event, currency: 'USD' }, successfulStatuses: ['success'] }).ok, false)
  assert.equal(canSettle({ order, event: { ...event, status: 'failed' }, successfulStatuses: ['success'] }).ok, false)
  assert.equal(canSettle({ order: { ...order, status: 'paid' }, event, successfulStatuses: ['success'] }).ok, true)
})

test('webhook signatures are checked over the raw body', async () => {
  process.env.PAYSTACK_SECRET_KEY = 'sk_test_demo'
  const { createHmac } = await import('node:crypto')
  const body = '{"event":"charge.success"}'
  const signature = createHmac('sha512', 'sk_test_demo').update(body).digest('hex')
  assert.equal(verifyPaystackSignature(body, signature), true)
  assert.equal(verifyPaystackSignature(body, 'deadbeef'), false)
  assert.equal(verifyPaystackSignature(body, null), false)

  process.env.FLUTTERWAVE_WEBHOOK_SECRET = 'fw-hash'
  assert.equal(verifyFlutterwaveSignature('fw-hash'), true)
  assert.equal(verifyFlutterwaveSignature('other'), false)
})

test('the Paystack event parser reads the fields the settlement needs', () => {
  const event = parsePaystackEvent({ event: 'charge.success', data: { reference: 'PH-9', id: 12345, amount: 10000, currency: 'NGN', status: 'success' } })
  assert.equal(event.reference, 'PH-9')
  assert.equal(event.amountMinor, 10000)
  assert.equal(parsePaystackEvent({}), null)
})

test('a report price follows the research tier, not the browser', () => {
  assert.equal(reportPrice('notice'), 4900)
  assert.equal(reportPrice('full'), 9900)
})
