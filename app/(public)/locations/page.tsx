import Link from 'next/link'
import { PageHeader } from '@/components/ui'
import { listOpportunities } from '@/lib/data/store'

export const dynamic = 'force-dynamic'
export const metadata = {
  title: 'Browse procurement opportunities by location',
  description: 'Filter published procurement notices by country and Nigerian state.',
  alternates: { canonical: '/locations' },
}

export default async function LocationsPage() {
  const all = await listOpportunities()
  const byCountry = new Map<string, { name: string; count: number; states: Set<string> }>()
  for (const o of all) {
    const entry = byCountry.get(o.country) ?? { name: o.countryName, count: 0, states: new Set<string>() }
    entry.count += 1
    if (o.state) entry.states.add(o.state)
    byCountry.set(o.country, entry)
  }

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Browse"
        title="Where the opportunities are"
        description="Discovery is not limited to one country. Each record carries the buyer's own country and, where published, the state or city."
      />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[...byCountry.entries()]
          .sort((a, b) => b[1].count - a[1].count)
          .map(([code, entry]) => (
            <Link key={code} href={`/locations/country/${code}`} className="card p-4 transition-shadow hover:shadow-pop">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[17.5px] font-medium">{entry.name}</p>
                <span className="num rounded-full bg-canvas px-2 py-0.5 text-[16.5px] text-ink-500">{entry.count}</span>
              </div>
              <p className="mt-1 text-[15px] text-ink-400">
                {entry.states.size ? [...entry.states].slice(0, 3).join(' · ') : 'No state recorded'}
              </p>
            </Link>
          ))}
      </div>
      {byCountry.get('NG')?.states.size ? (
        <div className="mt-8">
          <h2 className="text-[19px] font-semibold">Nigerian states</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {[...byCountry.get('NG')!.states].sort().map((state) => (
              <Link
                key={state}
                href={`/locations/state/${state.toLowerCase().replace(/\s+/g, '-')}`}
                className="rounded-full border border-line bg-white px-3 py-1.5 text-[16.5px] hover:border-secondary-300"
              >
                {state}
              </Link>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
