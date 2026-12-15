import { Badge, Card, PageHeader, Stat } from '@/components/ui'
import { integrations } from '@/lib/config'
import { listOpportunities, orders, verificationFor } from '@/lib/data/store'
import { canPublish } from '@/lib/domain/verification'
import { money } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export default async function AdminOverviewPage() {
  const all = await listOpportunities()
  const paid = (await orders()).filter((o) => o.status === 'paid')
  const revenue = paid.reduce((sum, o) => sum + o.amount, 0)
  const awaiting = all.filter((o) => ['unreviewed', 'under_review', 'needs_clarification'].includes(o.verification))
  const verifications = await Promise.all(all.map((o) => verificationFor(o.id)))
  const blocked = all.filter((o, i) => !canPublish(o, verifications[i]).ok)
  const list = integrations()
  const ready = list.filter((i) => i.state !== 'not_configured')

  return (
    <>
      <PageHeader eyebrow="Admin" title="Operations overview" description="Every number is counted from the records published here. Nothing is padded." />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Stat label="Published records" value={all.length} hint="Stored opportunities" />
        <Stat label="Awaiting verification" value={awaiting.length} tone="warn" hint="Unreviewed, under review or unclear" />
        <Stat label="Cannot publish yet" value={blocked.length} tone="bad" hint="Blocked by the publish rule" />
        <Stat label="Revenue recorded" value={money(revenue, 'NGN')} tone={revenue ? 'ok' : 'neutral'} hint={`${paid.length} paid order(s)`} />
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[19px] font-semibold">Integration readiness</h2>
          <p className="mt-1 text-[15.5px] text-ink-500">{ready.length} of {list.length} integrations have credentials.</p>
          <ul className="mt-3 space-y-2">
            {list.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 border-b border-line pb-2 last:border-0">
                <div>
                  <p className="text-[16.5px] font-medium">{item.name}</p>
                  <p className="text-[16.5px] text-ink-400">{item.purpose}</p>
                </div>
                <Badge tone={item.state === 'configured' ? 'ok' : item.state === 'test_mode' ? 'warn' : 'neutral'}>
                  {item.state.replace(/_/g, ' ')}
                </Badge>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-5">
          <h2 className="text-[19px] font-semibold">Publish rule</h2>
          <p className="mt-1 text-[15.5px] text-ink-500">
            A record reaches the public list only when the rule below passes. The same rule is applied on every page load,
            not once at approval time.
          </p>
          <ul className="mt-3 space-y-2 text-[15.5px] text-ink-500">
            <li>· Verification status is verified, corrected or deadline changed.</li>
            <li>· A primary source URL resolves to an http(s) address.</li>
            <li>· The deadline has an evidenced time zone.</li>
            <li>· A named reviewer signed the check.</li>
            <li>· Every checklist item is done and the record is not disputed.</li>
          </ul>
        </Card>
      </div>
    </>
  )
}
