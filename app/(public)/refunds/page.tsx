import { ProsePage } from '@/components/prose-page'
import { REFUNDS } from '@/lib/content/policies'

export const metadata = { title: 'Refund policy' }

export default function RefundsPage() {
  return (
    <ProsePage
      eyebrow="Legal"
      title="Refund policy"
      intro="When a paid service can be refunded, and what is outside our control."
      sections={REFUNDS}
      updated="12 December 2026"
    />
  )
}
