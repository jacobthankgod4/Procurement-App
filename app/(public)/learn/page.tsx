import { ProsePage } from '@/components/prose-page'

export const metadata = { title: 'Procurement learning centre' }

const SECTIONS = [
  {
    heading: 'Read the notice before anything else',
    body: [
      'Every notice states its own rules: what to submit, where, and by when. A summary helps you plan, but the notice decides.',
      'Download the bidding document and read the instructions to bidders first. Deadlines for questions and clarifications are often earlier than the submission date.',
    ],
  },
  {
    heading: 'The documents most buyers ask for',
    body: ['Requirements differ, but these appear often. Keep current copies in one folder so a short deadline does not catch you out.'],
    list: [
      'Company registration certificate.',
      'Tax registration and recent tax clearance.',
      'Audited or management accounts for the last two or three years.',
      'Evidence of similar contracts, with contactable references.',
      'Manufacturer or distributor authorisation, where goods are resold.',
      'Product registration or certification for regulated goods.',
      'Bank details on the buyer\'s form, signed by an authorised signatory.',
    ],
  },
  {
    heading: 'Eligibility is not a feeling',
    body: [
      'Go through the mandatory requirements one by one and mark each as held, missing or unclear. If one is unclear, ask the buyer in writing before the question deadline.',
      'A supplier can be a perfect commercial fit and still fail on a single missing certificate.',
    ],
  },
  {
    heading: 'Price and cash are different questions',
    body: [
      'A profitable bid can still be impossible to fund. Work out what you must pay before the buyer pays you, and how long the buyer takes to pay.',
      'Bid security and performance security can tie up cash for months. Read those clauses early.',
    ],
  },
  {
    heading: 'Warning signs',
    body: ['Most notices are ordinary. A few are not. These are worth a second look.'],
    list: [
      'A request to pay a fee into a personal account.',
      'A deadline so short that no supplier could prepare properly.',
      'A contact address that does not match the buyer\'s official domain.',
      'A document that asks you to leave blanks or sign an undated form.',
      'Pressure to submit before you have read the bidding document.',
    ],
  },
]

export default function LearnPage() {
  return (
    <ProsePage
      eyebrow="Learning centre"
      title="Practical notes for suppliers"
      intro="Short guides on reading a notice, preparing documents and judging whether a bid is worth your time."
      sections={SECTIONS}
    />
  )
}
