import type { Section } from '@/components/prose-page'

export const TRUST: Section[] = [
  {
    heading: 'What we do',
    body: [
      'ProcureNow collects procurement notices that are already public, puts them in a readable structure, and helps a supplier understand the requirements and prepare a response.',
      'We do not issue tenders, evaluate bids or award contracts. That is the work of the buying organisation.',
    ],
  },
  {
    heading: 'How a record is verified',
    body: ['A reviewer works through the same list every time and records the result.'],
    list: [
      'The notice opens at the address recorded as its source.',
      'The buyer, reference number and title on the notice match the record.',
      'The closing date, closing time and time zone are read from the notice.',
      'The submission method and address are checked.',
      'Any amendment or addendum is recorded as a new version.',
      'The reviewer name and the time of the check are stored.',
    ],
  },
  {
    heading: 'Sources we read',
    body: ['We read public procurement portals that allow access without a login. These are the sources in the current list:'],
    list: [
      'World Bank procurement notices.',
      'EU TED (Tenders Electronic Daily).',
      'UNDP procurement notices.',
      'African Development Bank notices, read through a permitted public dataset.',
    ],
  },
  {
    heading: 'What "verified" does not mean',
    body: [
      'It does not mean the buyer has approved you, that you are eligible, or that the contract will be awarded fairly.',
      'It does not mean we audited the buyer. It means a person checked that the record matches the source on the date shown.',
    ],
  },
  {
    heading: 'When a fact is missing',
    body: [
      'A missing time zone, value, contact or requirement stays missing. The record says so, and the product never fills the gap with a guess.',
      'If the source states no time zone and the buyer country has more than one, the deadline is marked as not fixed.',
    ],
  },
  {
    heading: 'Payment warnings',
    body: [
      'A buyer may charge an official tender fee. That fee is paid to the buyer through the route the notice states, never to ProcureNow.',
      'If a notice asks for money to a personal account, treat it as a warning sign and report it to us.',
    ],
  },
]

export const PRIVACY: Section[] = [
  {
    heading: 'What we collect',
    body: ['We collect what the service needs: account details, business profile details, documents you upload, saved opportunities and payment records.'],
    list: [
      'Account: name, email, password hash held by the identity provider.',
      'Business profile: company name, country, categories, products and services.',
      'Documents: files you upload for a bid, stored privately.',
      'Usage: pages opened and searches run, to improve relevance.',
      'Payments: references and amounts. Card numbers never reach our servers.',
    ],
  },
  {
    heading: 'Why we hold it',
    body: ['To run your account, match opportunities to your profile, send the alerts you asked for, take payment for paid services, and meet legal duties.'],
  },
  {
    heading: 'Your documents',
    body: [
      'Supplier documents are private by default. They are not shown to other suppliers and not indexed by search engines.',
      'Access is limited to you, your organisation members and staff who need it to deliver a service you requested.',
    ],
  },
  {
    heading: 'Third parties',
    body: [
      'We use service providers for identity, database, storage, payments, email and monitoring. We name each provider and the data it receives before it is used.',
      'Where a document is sent to an AI provider, we ask first and name the provider. Without permission the document stays in our storage.',
    ],
  },
  {
    heading: 'Your rights',
    body: [
      'You can ask for a copy of your data, ask for corrections, and ask for account deletion.',
      'Write to the contact address on the contact page. We answer within the period the applicable data protection law allows.',
    ],
  },
]

export const TERMS: Section[] = [
  {
    heading: 'The service',
    body: [
      'ProcureNow provides procurement information, software tools and optional human support services.',
      'We are an independent business. We are not a government agency, tender board or procurement authority, and we do not act for any buyer.',
    ],
  },
  {
    heading: 'Your account',
    body: ['You must give accurate business details, keep your login secure, and use the service for lawful business purposes only.'],
  },
  {
    heading: 'Information accuracy',
    body: [
      'We work to keep records faithful to their source, but a notice can change after we check it. The official notice always governs.',
      'You must confirm dates, fees and requirements with the buyer before you submit anything.',
    ],
  },
  {
    heading: 'Paid services',
    body: [
      'Prices are shown before payment. Each paid item is our own service fee and is not a tender fee.',
      'Bid support is delivered within the scope agreed in writing. We do not promise a shortlist or an award.',
    ],
  },
  {
    heading: 'What we will not do',
    body: ['We will not prepare false references, invented experience, forged certificates or misleading claims, and we will not submit a bid on your behalf.'],
  },
  {
    heading: 'Liability',
    body: ['To the extent the law allows, our liability is limited to the fees you paid us for the service concerned. Nothing here limits liability that cannot be limited by law.'],
  },
]

export const REFUNDS: Section[] = [
  {
    heading: 'Before work starts',
    body: ['A paid intelligence pack or bid support request can be cancelled for a full refund before work begins.'],
  },
  {
    heading: 'After work starts',
    body: [
      'Once a report or review has been delivered, the fee is not refundable, because the work cannot be returned.',
      'If we delivered late, or the deliverable is materially different from the agreed scope, tell us within seven days and we will correct it or refund the affected part.',
    ],
  },
  {
    heading: 'Subscriptions',
    body: ['A monthly plan can be cancelled at any time. It stays active to the end of the paid month, and no further charge is made.'],
  },
  {
    heading: 'Failed and duplicate payments',
    body: ['A failed payment grants nothing. A duplicate charge is refunded in full once we confirm it with the payment provider.'],
  },
  {
    heading: 'Official tender fees',
    body: ['Fees charged by a buyer are outside our control and are never collected by us. We cannot refund them.'],
  },
]

export const DISCLAIMER: Section[] = [
  {
    heading: 'No official status',
    body: [
      'ProcureNow is not affiliated with, endorsed by, or acting for any government, ministry, agency, United Nations body or development bank named in a notice.',
      'Any logo or name of a buyer appears only to identify the source of a public notice.',
    ],
  },
  {
    heading: 'Not legal, financial or procurement advice',
    body: ['The information and tools help you organise a bid. They are not legal, tax, financial or procurement advice, and they do not replace the bidding document.'],
  },
  {
    heading: 'No guarantee',
    body: ['A match score, an eligibility view or a verification badge does not guarantee that you qualify, are shortlisted or win a contract.'],
  },
  {
    heading: 'Source documents',
    body: ['Where a document is republished, the original at the buyer or source remains authoritative. If the two differ, the original wins.'],
  },
]

export const FAQ: Section[] = [
  {
    heading: 'Is ProcureNow a government service?',
    body: ['No. It is an independent business. It does not issue tenders, decide eligibility or award contracts.'],
  },
  {
    heading: 'Do I pay to see an opportunity?',
    body: ['No. Published opportunity information and the link to the original notice are free. Paid items add research, alerts, workspace tools and human support.'],
  },
  {
    heading: 'What does verified mean?',
    body: ['A named reviewer checked that the record matches the source on the date shown: buyer, reference, title, closing date and time, and submission route. It does not mean you are eligible.'],
  },
  {
    heading: 'Why does a deadline show an assumed time zone?',
    body: ['Some notices publish a local time without naming the zone. Where the buyer country has one national time we use it, and the record says it is an assumption. Where the country has several zones, the deadline is marked as not fixed.'],
  },
  {
    heading: 'Can you prepare and submit my bid?',
    body: ['We can help you organise and check it. We do not submit on your behalf, and we never invent experience, references or certificates.'],
  },
  {
    heading: 'Which sources do you read?',
    body: ['Public procurement portals that allow reading without a login. The source list on the trust page and in the deployment notes names each one, and blocked sources keep the reason on record.'],
  },
]
