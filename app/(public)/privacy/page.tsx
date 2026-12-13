import { ProsePage } from '@/components/prose-page'
import { PRIVACY } from '@/lib/content/policies'

export const metadata = { title: 'Privacy policy' }

export default function PrivacyPage() {
  return (
    <ProsePage
      eyebrow="Legal"
      title="Privacy policy"
      intro="What we collect, why we hold it, who receives it, and how you ask for a copy or deletion."
      sections={PRIVACY}
      updated="12 December 2026"
    />
  )
}
