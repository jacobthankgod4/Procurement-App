import { ProsePage } from '@/components/prose-page'
import { FAQ } from '@/lib/content/policies'

export const metadata = {
  title: 'Frequently asked questions about ProcureNow',
  description: 'Answers about searching notices, research status, intelligence reports, pricing and bid support.',
  alternates: { canonical: '/faq' },
}

export default function FaqPage() {
  return (
    <ProsePage
      eyebrow="Questions"
      title="Frequently asked questions"
      intro="Short answers to the questions suppliers ask before they start."
      sections={FAQ}
    />
  )
}
