import { Badge, Card, PageHeader } from '@/components/ui'
import { integrations } from '@/lib/config'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Configuration' }

export default function AdminConfigPage() {
  const list = integrations()
  return (
    <>
      <PageHeader
        eyebrow="Admin"
        title="Configuration"
        description="Which integrations can work, which need test mode, and which need credentials. Values are never shown here."
      />
      <div className="space-y-3">
        {list.map((item) => (
          <Card key={item.id} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-[17.5px] font-semibold">{item.name}</h2>
                  <Badge tone={item.state === 'configured' ? 'ok' : item.state === 'test_mode' ? 'warn' : 'neutral'}>
                    {item.state.replace(/_/g, ' ')}
                  </Badge>
                </div>
                <p className="mt-0.5 text-[15.5px] text-ink-500">{item.purpose}</p>
                <p className="mt-1 text-[15px] leading-relaxed text-ink-400">{item.note}</p>
              </div>
              <div className="text-right">
                <p className="text-[15.5px] font-semibold uppercase tracking-[0.05em] text-ink-400">Needs</p>
                <ul className="mt-1 space-y-0.5">
                  {item.requires.map((key) => (
                    <li key={key} className="mono text-[15.5px] text-ink-500">{key}</li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </>
  )
}
