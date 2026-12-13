import { ProsePage } from '@/components/prose-page'
import { TRUST } from '@/lib/content/policies'

export const metadata = { title: 'Trust and verification policy' }

export default function TrustPage() {
  return (
    <ProsePage
      eyebrow="Trust"
      title="How we verify a notice"
      intro="A verification badge is only useful if you can see what was checked. This page sets out the process, its limits and what we refuse to do."
      sections={TRUST}
      updated="12 December 2026"
    />
  )
}
