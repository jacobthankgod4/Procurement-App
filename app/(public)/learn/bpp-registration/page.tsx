import { ProsePage } from '@/components/prose-page'

export const metadata = {
  title: 'How to register as a federal government contractor in Nigeria',
  description: 'Step-by-step guide to registering on the BPP contractor, consultant and service provider database, with official links.',
  alternates: { canonical: '/learn/bpp-registration' },
}

export default function BppRegistrationPage() {
  return (
    <ProsePage
      eyebrow="Supplier guide"
      title="How to register as a federal government contractor in Nigeria"
      intro="Registration on the Bureau of Public Procurement (BPP) database is separate from tender submission. These steps reflect the official BPP contractor registration system."
      sections={[
        {
          heading: 'What the BPP database is',
          body: [
            'The BPP maintains the National Database of Federal Contractors, Consultants and Service Providers (CCSP). Registration places your company in that database with a category and classification.',
            'The registration portal is https://federalcontractors.bpp.gov.ng/. It is not the same as NOCOPO, which is the open contracting portal for procurement plans and records.',
          ],
        },
        {
          heading: 'Before you start',
          body: [
            'Have these details ready. They match the official registration guidance.',
          ],
          list: [
            'Company name and CAC registration number.',
            'Company type and FIRS tax identification number (TIN).',
            'Company address and contact information.',
            'Email address that your company controls.',
          ],
        },
        {
          heading: 'Registration steps',
          body: ['Follow the process on the official portal. The steps below summarise the published procedure.'],
          list: [
            'Open https://federalcontractors.bpp.gov.ng/ and choose to register.',
            'Enter the initial company details. The system sends a temporary contractor ID and password to your email.',
            'Log in with the temporary credentials.',
            'Complete the remaining sections: introduction, contact, compliance, board of directors, business category, and other requested details.',
            'Submit and keep your BPP contractor identification number safe.',
          ],
        },
        {
          heading: 'Compliance certificates',
          body: [
            'BPP guidance states that companies with fewer than fifteen personnel are not required to pay pension contributions and so do not need a PenCom compliance certificate.',
            'Companies with fewer than five personnel or less than fifty million naira annual turnover are not required to pay Industrial Training Fund contributions and so do not need an ITF compliance certificate.',
          ],
        },
        {
          heading: 'Official sources',
          body: [
            'Bureau of Public Procurement: https://bpp.gov.ng/',
            'Contractor registration system: https://federalcontractors.bpp.gov.ng/',
            'Nigeria Open Contracting Portal (NOCOPO): https://nocopo.bpp.gov.ng/',
          ],
        },
      ]}
      updated="December 2026"
    />
  )
}
