import { ProsePage } from '@/components/prose-page'

export const metadata = {
  title: 'What is NOCOPO? Nigeria Open Contracting Portal explained',
  description: 'What NOCOPO is, what it publishes, and how it differs from BPP contractor registration.',
  alternates: { canonical: '/learn/nocop' },
}

export default function NocopPage() {
  return (
    <ProsePage
      eyebrow="Supplier guide"
      title="What is NOCOPO?"
      intro="NOCOPO is the Nigeria Open Contracting Portal. It is not the contractor registration system."
      sections={[
        {
          heading: 'What NOCOPO is',
          body: [
            'NOCOPO stands for Nigeria Open Contracting Portal. It exists to open up public procurement in Nigeria through disclosure of procurement information to all stakeholders.',
            'It is run under the Bureau of Public Procurement (BPP). The portal address is https://nocopo.bpp.gov.ng/.',
          ],
        },
        {
          heading: 'What it publishes',
          body: [
            'Procuring entities use NOCOPO to prepare procurement plans and submit procurement records.',
            'Suppliers, contractors and consultants can view open tenders, adverts and ongoing contracts.',
            'Citizens and civil society organisations can access procurement information and track processes.',
          ],
        },
        {
          heading: 'What it is not',
          body: [
            'NOCOPO is not where you register as a federal contractor. Contractor registration is done on the BPP contractor, consultant and service provider database at https://federalcontractors.bpp.gov.ng/.',
            'Do not confuse procurement plans and records with contractor registration. They are separate systems.',
          ],
        },
        {
          heading: 'Official sources',
          body: [
            'BPP NOCOPO page: https://bpp.gov.ng/nigeria-open-contracting-portal/',
            'NOCOPO portal: https://nocopo.bpp.gov.ng/',
            'BPP contractor registration: https://federalcontractors.bpp.gov.ng/',
          ],
        },
      ]}
      updated="December 2026"
    />
  )
}
