import { Badge, Callout, Card, Empty, PageHeader } from '@/components/ui'
import { getSession } from '@/lib/auth/session'
import { notifications } from '@/lib/data/store'
import { markReadAction } from '../actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Notifications' }

export default async function NotificationsPage() {
  const session = await getSession()
  const list = await notifications(session?.organisationId)
  const unread = list.filter((n) => !n.read).length

  return (
    <>
      <PageHeader
        title="Notifications"
        description="In-app notices about your account, watchlists and requests."
        actions={
          unread > 0 ? (
            <form action={markReadAction}>
              <button type="submit" className="btn-secondary btn-sm">Mark all read</button>
            </form>
          ) : null
        }
      />

      <Callout tone="info" title="Email, SMS and WhatsApp are separate">
        Those channels need their own credentials and your opt-in. Until they are configured, no message is sent and this
        page says so rather than showing a fake delivery.
      </Callout>

      <div className="mt-4 space-y-2">
        {list.length === 0 && <Empty title="No notifications yet" />}
        {list.map((notification) => (
          <Card key={notification.id} className="flex items-start justify-between gap-3 p-4">
            <div>
              <div className="flex items-center gap-2">
                <p className="text-[13.5px] font-medium">{notification.title}</p>
                {!notification.read && <Badge tone="brand">New</Badge>}
              </div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink-500">{notification.body}</p>
              <p className="mt-1 text-[12.5px] text-ink-400">{new Date(notification.createdAt).toLocaleString()}</p>
            </div>
          </Card>
        ))}
      </div>
    </>
  )
}
