import { ProsePage } from '@/components/prose-page'

export const metadata = {
  title: 'How to find Nigerian government procurement opportunities',
  description: 'Where to find federal and state procurement notices, and how to verify them at source.',
  alternates: { canonical: '/learn/find-opportunities' },
}

export default function FindOpportunitiesPage() {
  return (
    <ProsePage
      eyebrow="Supplier guide"
      title="How to find Nigerian government procurement opportunities"
      intro="Procurement notices in Nigeria are published by many buyers across federal, state and donor channels. Always verify at the original source."
      sections={[
        {
          heading: 'Start with official portals',
          body: ['Check these official channels first.'],
          list: [
            'NOCOPO (Nigeria Open Contracting Portal): https://nocopo.bpp.gov.ng/',
            'BPP website for guidance and portals: https://bpp.gov.ng/',
            'Individual ministry, department and agency websites and notice boards.',
          ],
        },
        {
          heading: 'Check donor and international channels',
          body: [
            'Development-funded projects in Nigeria may publish on the funder\'s own portal as well as on local channels.',
            'Examples include the World Bank, the African Development Bank and UN agencies. Check each funder\'s procurement page for Nigeria.',
          ],
        },
        {
          heading: 'Verify before you spend money',
          body: [
            'Read the original notice and the bidding document. Confirm the deadline, time zone, submission route and fees.',
            'Be cautious of requests for payment into personal accounts or unusually short deadlines.',
          ],
        },
        {
          heading: 'How ProcureNow helps',
          body: [
            'ProcureNow collects and structures procurement notices so you can search by sector, buyer and location, and save searches for alerts.',
            'Where a record is researched, it shows extracted requirements, eligibility notes and a research status. Unresearched records are labelled as listings only.',
          ],
        },
      ]}
      updated="December 2026"
    />
  )
}
