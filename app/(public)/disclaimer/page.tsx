import { ProsePage } from '@/components/prose-page'
import { DISCLAIMER } from '@/lib/content/policies'

export const metadata = { title: 'Disclaimer' }

export default function DisclaimerPage() {
  return (
    <ProsePage
      eyebrow="Legal"
      title="Disclaimer"
      intro="What this platform is, what it is not, and what it never promises."
      sections={DISCLAIMER}
      updated="12 December 2026"
    />
  )
}
