import test from 'node:test'
import assert from 'node:assert/strict'

import { describeOpportunity, noticeParagraph, repeatsTitle } from '../lib/domain/opportunity-text.ts'
import { classifyNotice } from '../lib/domain/categories.ts'
import { submissionRoute, submissionSummary } from '../lib/domain/submission.ts'
import { deadlineInZone, publishedDeadline } from '../lib/domain/deadline.ts'
import { extractedRequirements } from '../lib/domain/research.ts'

// A page as a source publishes it: navigation first, the buyer's words later.
const UNDP_PAGE = [
  'Skip to main content',
  'Procurement Notice',
  'Home Opportunities Contract awards Search',
  'Cookie settings. This site uses cookies to improve your experience.',
  'Furniture for UNDP and UN Clinic offices Hargeisa',
  'UNDP-SOM-00751-2',
  'United Nations Development Programme',
  'The UNDP Somalia office seeks furniture for its own offices and for the UN Clinic in Hargeisa. Suppliers must register a profile in the UNDP Quantum supplier portal and submit their offer in the system.',
  'Download',
  'All rights reserved. Copyright 2026.',
].join('\n')

test('the description is the buyer paragraph, not the page around it', () => {
  const result = describeOpportunity({
    title: 'Furniture for UNDP and UN Clinic offices Hargeisa',
    summary: 'Furniture for UNDP and UN Clinic offices Hargeisa',
    noticeText: UNDP_PAGE,
  })
  assert.ok(result)
  assert.equal(result.source, 'original notice')
  assert.match(result.text, /seeks furniture/)
  assert.doesNotMatch(result.text, /cookie|rights reserved|skip to main content/i)
  assert.doesNotMatch(result.text, /^Furniture for UNDP/)
})

test('a summary that repeats the title is not a description', () => {
  assert.equal(repeatsTitle('Supply of ambulances', 'Supply of ambulances'), true)
  assert.equal(repeatsTitle('Supply of ambulances.', 'Supply of ambulances'), true)
  assert.equal(
    repeatsTitle('Supply of ambulances for three regional hospitals in Kigali', 'Supply of ambulances'),
    false,
  )
  const result = describeOpportunity({ title: 'Supply of ambulances', summary: 'Supply of ambulances' })
  assert.equal(result, null)
})

test('a record with no usable text returns nothing rather than a guess', () => {
  assert.equal(describeOpportunity({ title: 'Supply of ambulances', summary: '' }), null)
  assert.equal(describeOpportunity({ title: 'Supply of ambulances', noticeText: 'Home | Search | Contact us' }), null)
})

test('the notice paragraph avoids qualification bullets and payment rules', () => {
  const notice = [
    'Bidding will be conducted through National Open Competitive Procurement using a Request for Bids, in accordance with the World Bank Procurement Regulations for IPF Borrowers.',
    'The Liberia Urban Resilience Project now invites sealed Bids from eligible bidders for the construction of climate resilient flood mitigation structures in New Kru Town, Monrovia.',
    'The bidder shall have experience in works of at least 3-storey buildings with at least 1,530 sq.m. of floor area;',
  ].join('\n')
  const text = noticeParagraph(notice, 'Flood works')
  assert.ok(text)
  assert.match(text, /invites sealed Bids/)
})

test('a furniture notice is not classed as medical because of a clinic', () => {
  const result = classifyNotice({ title: 'Furniture for UNDP and UN Clinic offices Hargeisa' })
  assert.equal(result?.code, 'FUR')

  const medical = classifyNotice({ title: 'Supply of medical equipment for hospitals' })
  assert.equal(medical?.code, 'MED')

  const works = classifyNotice({
    title: 'Rehabilitation of the clinic roof',
    text: 'The works include roofing sheets and carpentry.',
  })
  assert.equal(works?.code, 'CON')

  assert.equal(classifyNotice({ title: 'Supply of office chairs and tables' })?.code, 'FUR')
})

test('a named portal is a submission route even with no postal address', () => {
  const route = submissionRoute({
    submissionMethod: null,
    submissionAddress: null,
    noticeText:
      'This specific tender is managed via the new supplier portal system of UNDP Quantum. Interested suppliers must submit their offer directly in the system as instructed in the solicitation document.',
  })
  assert.equal(route.portal, 'UNDP Quantum supplier portal')
  assert.equal(route.method, 'Online supplier portal')
  assert.equal(route.known, true)
  assert.match(submissionSummary(route) ?? '', /Quantum/)
})

test('an email route and an absent address stay distinct', () => {
  const route = submissionRoute({
    submissionMethod: null,
    submissionAddress: null,
    noticeText: 'Bids must be submitted by email to procurement@example.org before the closing date.',
  })
  assert.equal(route.email, 'procurement@example.org')
  assert.equal(route.address, null)
  assert.equal(route.known, true)

  const empty = submissionRoute({ submissionMethod: null, submissionAddress: null, noticeText: '' })
  assert.equal(empty.known, false)
  assert.equal(empty.method, null)
})

test('the placeholder requirement is never shown as a buyer requirement', () => {
  const record = {
    requirements: [
      {
        id: 'R1',
        text: 'The notice document has not been read yet, so its mandatory requirements are unknown.',
        mandatory: true,
        kind: 'document',
        status: 'missing',
      },
      { id: 'R2', text: 'A valid tax clearance certificate', mandatory: true, kind: 'document', status: 'missing' },
    ],
  }
  const shown = extractedRequirements(record)
  assert.equal(shown.length, 1)
  assert.equal(shown[0].id, 'R2')
})

test('the closing time keeps its own zone and adds a Lagos reading', () => {
  const deadline = { local: '2026-12-16T04:04', timeZone: 'America/New_York', source: 'notice text' }
  assert.match(publishedDeadline(deadline), /New York|America/)
  assert.equal(deadlineInZone(deadline, 'Africa/Lagos', 'WAT'), '16 Dec 2026, 10:04 WAT')
  assert.equal(deadlineInZone({ local: '2026-12-16T04:04', timeZone: null, source: 'unstated' }, 'Africa/Lagos'), null)
})
