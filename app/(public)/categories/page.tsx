import Link from 'next/link'
import { Card, PageHeader } from '@/components/ui'
import { listOpportunities } from '@/lib/data/store'
import { titleCase } from '@/lib/utils'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Browse procurement opportunities by category',
  description: 'Filter published procurement notices by sector, including construction, ICT, medical, energy and more.',
  alternates: { canonical: '/categories' },
}

export default async function CategoriesPage() {
  const all = await listOpportunities()
  const counts = new Map<string, number>()
  for (const o of all) counts.set(o.category, (counts.get(o.category) ?? 0) + 1)
  const categories = [...counts.entries()].sort((a, b) => b[1] - a[1])

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Browse"
        title="Procurement categories"
        description="Browse open opportunities by sector. Counts update as new notices are published."
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {categories.map(([category, count]) => (
          <Link key={category} href={`/categories/${encodeURIComponent(category)}`} className="card p-4 transition-shadow hover:shadow-pop">
            <div className="flex items-center justify-between gap-3">
              <p className="text-[17.5px] font-medium">{titleCase(category)}</p>
              <span className="num rounded-full bg-canvas px-2 py-0.5 text-[16.5px] text-ink-500">{count}</span>
            </div>
            <p className="mt-1 text-[15px] text-ink-400">Open the filtered list for this category.</p>
          </Link>
        ))}
      </div>
      <Card className="mt-6 p-4 text-[15.5px] leading-relaxed text-ink-500">
        Ordering follows relevance, closing date or publication date.
      </Card>
    </div>
  )
}
