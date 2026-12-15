import Link from 'next/link'
import { notFound } from 'next/navigation'
import { OpportunityCard } from '@/components/opportunity-card'
import { PageHeader } from '@/components/ui'
import { listOpportunities } from '@/lib/data/store'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const all = await listOpportunities()
  const items = all.filter((o) => o.country === code.toUpperCase())
  const name = items[0]?.countryName ?? code.toUpperCase()
  return {
    title: `Procurement opportunities in ${name}`,
    description: `${items.length} published procurement ${items.length === 1 ? 'opportunity' : 'opportunities'} in ${name}.`,
    alternates: { canonical: `/locations/country/${code}` },
    robots: items.length ? { index: true, follow: true } : { index: false, follow: true },
  }
}

export default async function CountryLocationPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params
  const all = await listOpportunities()
  const items = all.filter((o) => o.country === code.toUpperCase())
  if (items.length === 0) notFound()
  const name = items[0].countryName

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Location"
        title={name}
        description={`${items.length} published procurement ${items.length === 1 ? 'opportunity' : 'opportunities'} in this country.`}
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
