import Link from 'next/link'
import { Badge, Callout, Card, Empty, PageHeader, Stat } from '@/components/ui'
import { getSession } from '@/lib/auth/session'
import { orders, loadForOrg } from '@/lib/data/store'
import { CATALOGUE } from '@/lib/domain/pricing'
import { money } from '@/lib/utils'
import { paystackConfigured } from '@/lib/payments/providers'
import { titleCase } from '@/lib/utils'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Billing' }

export default async function BillingPage() {
  const session = await getSession()
  const list = await orders(session?.organisationId)
  const store = await loadForOrg(session?.organisationId ?? 'org-demo')
  const paid = list.filter((o) => o.status === 'paid')
  const configured = paystackConfigured()

  return (
    <>
      <PageHeader title="Billing and subscription" description="Orders, receipts and the plan in force. Access follows verified payment, never a redirect." />

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Current plan" value={titleCase(store.organisation.plan)} />
        <Stat label="Paid orders" value={paid.length} tone="ok" />
        <Stat label="Payment provider" value={configured ? 'Configured' : 'Not configured'} tone={configured ? 'ok' : 'warn'} hint={configured ? 'Checkout can start' : 'Checkout is refused'} />
      </div>

      {!configured && (
        <div className="mt-4">
          <Callout tone="warn" title="Payments are not enabled">
            No payment provider is connected, so no order can be created and no access is sold. Checkout becomes
            available once a provider is enabled.
          </Callout>
        </div>
      )}

      <Card className="mt-5 p-5">
        <h2 className="text-[15px] font-semibold">Available products</h2>
        <div className="mt-3 divide-y divide-line">
          {CATALOGUE.filter((p) => p.price > 0).map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <p className="text-[13.5px] font-medium">{item.name}</p>
                <p className="text-[12px] text-ink-400">{item.interval === 'month' ? 'per month' : 'one off'} · {money(item.price, item.currency)}</p>
              </div>
              <Link
                href={item.selfServe ? `/checkout?plan=${item.id}` : `/dashboard/support?plan=${item.id}`}
                className="btn-secondary btn-sm"
              >
                {item.selfServe ? (configured ? 'Buy' : 'View') : 'Request'}
              </Link>
            </div>
          ))}
        </div>
      </Card>

      <Card className="mt-5 p-5">
        <h2 className="text-[15px] font-semibold">Orders</h2>
        {list.length === 0 ? (
          <div className="mt-3">
            <Empty title="No orders yet">
              When payments are configured, every order shows its reference, amount and status here.
            </Empty>
          </div>
        ) : (
          <table className="table-base mt-3">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Product</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Created</th>
              </tr>
            </thead>
            <tbody>
              {list.map((order) => (
                <tr key={order.id}>
                  <td className="mono text-[12px]">{order.reference}</td>
                  <td>{titleCase(order.productId)}</td>
                  <td className="num">{money(order.amount, order.currency)}</td>
                  <td>
                    <Badge tone={order.status === 'paid' ? 'ok' : order.status === 'failed' ? 'bad' : 'warn'}>{titleCase(order.status)}</Badge>
                  </td>
                  <td className="num text-[12px]">{new Date(order.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <p className="mt-4 text-[12px] text-ink-400">
        A refund request follows the <Link href="/refunds" className="link">refund policy</Link>.
      </p>
    </>
  )
}
