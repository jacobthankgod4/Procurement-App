import Link from 'next/link'
import { notFound } from 'next/navigation'
import { OpportunityCard } from '@/components/opportunity-card'
import { PageHeader } from '@/components/ui'
import { listOpportunities } from '@/lib/data/store'
import { titleCase } from '@/lib/utils'

export const dynamic = 'force-dynamic'

function normalise(value: string) {
  return value.toLowerCase().replace(/\\s+/g, '-')
}

export async function generateMetadata({ params }: { params: Promise<{ state: string }> }) {
  const { state } = await params
  const all = await listOpportunities()
  const items = all.filter((o) => o.country === 'NG' && o.state && normalise(o.state) === state)
  const name = titleCase(state.replace(/-/g, ' '))
  return {
    title: `Procurement opportunities in ${name}`,
    description: `${items.length} published procurement ${items.length === 1 ? 'opportunity' : 'opportunities'} in ${name}, Nigeria.`,
    alternates: { canonical: `/locations/state/${state}` },
    robots: items.length ? { index: true, follow: true } : { index: false, follow: true },
  }
}

export default async function StateLocationPage({ params }: { params: Promise<{ state: string }> }) {
  const { state } = await params
  const all = await listOpportunities()
  const items = all.filter((o) => o.country === 'NG' && o.state && normalise(o.state) === state)
  if (items.length === 0) notFound()
  const name = titleCase(state.replace(/-/g, ' '))

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Location"
        title={name}
        description={`${items.length} published procurement ${items.length === 1 ? 'opportunity' : 'opportunities'} in this Nigerian state.`}
      />
      <div className="mb-4 text-[16.5px] text-ink-500">
        <Link href="/locations" className="link">All locations</Link>
      </div>
      <div className="space-y-3">
        {items.map((o) => (
          <OpportunityCard key={o.id} opportunity={o} />
        ))}
      </div>
    </div>
  )
}
