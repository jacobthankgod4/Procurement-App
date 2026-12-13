import { ProsePage } from '@/components/prose-page'

export const metadata = { title: 'About' }

const SECTIONS = [
  {
    heading: 'Why this exists',
    body: [
      'Procurement notices are spread across ministry sites, donor portals, agency pages, newspapers and email lists. A small supplier cannot watch all of them, and when a notice is found it is often hard to tell what is actually required.',
      'ProcureNow puts those notices in one place, keeps the source visible, and turns the requirements into a checklist a business can work through.',
    ],
  },
  {
    heading: 'Who it is for',
    body: ['Suppliers, contractors, manufacturers, distributors, consultants and service providers of any size, in any market where a public notice is published.'],
    list: [
      'A small supplier without a tender department.',
      'An established distributor that wants more relevant notices and fewer misses.',
      'A contractor looking for works and installation projects.',
      'A consultant looking for expressions of interest and requests for proposals.',
      'A supplier outside the buyer country who wants to see what is open to them.',
    ],
  },
  {
    heading: 'How we are funded',
    body: [
      'Search and the original notice link are free. We charge for research reports, alerts, workspace tools and human bid support.',
      'We do not take a fee from buyers, and a buyer cannot pay us to rank a notice higher.',
    ],
  },
  {
    heading: 'What we will not claim',
    body: [
      'We are not a government agency. We do not control access to tenders. We cannot guarantee a shortlist or an award.',
      'We will not publish invented statistics about platform size, wins or customer numbers.',
    ],
  },
]

export default function AboutPage() {
  return (
    <ProsePage
      eyebrow="About"
      title="Independent procurement intelligence"
      intro="A plain account of what ProcureNow does, who it serves and how it earns."
      sections={SECTIONS}
    />
  )
}
