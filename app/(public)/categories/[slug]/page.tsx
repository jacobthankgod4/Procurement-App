import Link from 'next/link'
import { notFound } from 'next/navigation'
import { OpportunityCard } from '@/components/opportunity-card'
import { PageHeader } from '@/components/ui'
import { listOpportunities } from '@/lib/data/store'
import { titleCase } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const all = await listOpportunities()
  const items = all.filter((o) => o.category === slug)
  const name = titleCase(slug.replace(/_/g, ' '))
  return {
    title: `Procurement opportunities in ${name}`,
    description: `${items.length} published procurement ${items.length === 1 ? 'opportunity' : 'opportunities'} in ${name}.`,
    alternates: { canonical: `/categories/${slug}` },
    robots: items.length ? { index: true, follow: true } : { index: false, follow: true },
  }
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const all = await listOpportunities()
  const items = all.filter((o) => o.category === slug)
  if (items.length === 0) notFound()
  const name = titleCase(slug.replace(/_/g, ' '))

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Category"
        title={name}
        description={`${items.length} published procurement ${items.length === 1 ? 'opportunity' : 'opportunities'} in this category.`}
      />
      <div className="mb-4 text-[16.5px] text-ink-500">
        <Link href="/categories" className="link">All categories</Link>
      </div>
      <div className="space-y-3">
        {items.map((o) => (
          <OpportunityCard key={o.id} opportunity={o} />
        ))}
      </div>
    </div>
  )
}
