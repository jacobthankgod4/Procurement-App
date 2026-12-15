import Link from 'next/link'
import { Badge, Card, PageHeader, Stat } from '@/components/ui'
import { remoteConfigured } from '@/lib/data/supabase-opportunities'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Source registry' }

export default async function AdminSourcesPage() {
  return (
    <>
      <PageHeader eyebrow="Admin" title="Source registry" description="Procurement sources, collection method and last collection status." />
      <Card className="p-5">
        <p className="text-[17px] leading-relaxed text-ink-700">
          Source rows live in the <span className="mono">source_connectors</span> table created by migration 0005. This page
          reads them once that migration is applied and rows are inserted. Until then, the registry is empty and honest about it.
        </p>
        <p className="mt-3 text-[15.5px] text-ink-400">
          Collection must use authorised APIs, official feeds, approved email alerts, permitted public-page checks or manual
          ingestion. Do not invent endpoints or bypass access restrictions.
        </p>
      </Card>
      <Card className="mt-4 p-5">
        <h2 className="text-[19px] font-semibold">How to add a source</h2>
        <ul className="mt-2 space-y-1.5 text-[16.5px] text-ink-500">
          <li>1. Insert a row into source_connectors with name, organisation, country_code, sector, url, collection_method.</li>
          <li>2. Set enabled = true and document the permission status in notes.</li>
          <li>3. Record last_checked_at, last_success_at and last_error after each collection run.</li>
          <li>4. Never store buyer login credentials in source rows.</li>
        </ul>
      </Card>
    </>
  )
}
