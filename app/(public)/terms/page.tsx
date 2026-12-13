import { ProsePage } from '@/components/prose-page'
import { TERMS } from '@/lib/content/policies'

export const metadata = { title: 'Terms of service' }

export default function TermsPage() {
  return (
    <ProsePage
      eyebrow="Legal"
      title="Terms of service"
      intro="The basis on which ProcureNow provides information, software and human support."
      sections={TERMS}
      updated="12 December 2026"
    />
  )
}
