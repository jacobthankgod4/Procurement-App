import Link from 'next/link'
import { notFound } from 'next/navigation'
import { SiteHeader } from '@/components/site-header'
import { Badge, Callout, Card, PageHeader } from '@/components/ui'
import { getSession } from '@/lib/auth/session'
import { findOrder } from '@/lib/data/store'
import { money } from '@/lib/utils'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Payment result' }

export default async function CheckoutCallbackPage({ searchParams }: { searchParams: Promise<{ reference?: string; trxref?: string }> }) {
  const params = await searchParams
  const session = await getSession()
  if (!session) {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <div className="container-page max-w-2xl py-12">
          <PageHeader title="Sign in to continue" description="Your payment reference is held. Sign in to confirm the result." />
          <Link href="/login" className="btn-primary">Sign in</Link>
        </div>
      </div>
    )
  }

  const reference = params.reference ?? params.trxref ?? ''
  if (!reference) notFound()

  // The webhook is the source of truth. This page only reads the order state;
  // it never grants access from the redirect alone.
  const order = await findOrder(reference)

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="container-page max-w-2xl py-10">
        <PageHeader eyebrow="Checkout" title="Payment result" description="Access is granted only after the provider confirms the payment." />

        {!order && (
          <Callout tone="warn" title="Order not found">
            No order matches that reference. If you paid, keep your payment receipt and contact support.
          </Callout>
        )}

        {order && order.status === 'paid' && (
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Badge tone="ok">Paid</Badge>
              <span className="text-[13px] text-ink-700">Order {order.reference}</span>
            </div>
            <p className="mt-3 text-[13.5px] leading-relaxed text-ink-700">
              Your payment is confirmed. The plan is now active on your account.
            </p>
            <div className="mt-4">
              <Link
                href={order.opportunitySlug ? `/dashboard/reports/${order.opportunitySlug}` : '/dashboard'}
                className="btn-primary"
              >
                {order.opportunitySlug ? 'Open your report' : 'Go to dashboard'}
              </Link>
            </div>
          </Card>
        )}

        {order && order.status === 'pending' && (
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Badge tone="warn">Pending</Badge>
              <span className="text-[13px] text-ink-700">Order {order.reference}</span>
            </div>
            <p className="mt-3 text-[13.5px] leading-relaxed text-ink-700">
              The provider has not confirmed the payment yet. Refresh this page in a moment, or check your email for
              the receipt.
            </p>
            <div className="mt-4 flex gap-2">
              <Link href={`/checkout/callback?reference=${reference}`} className="btn-secondary">Refresh</Link>
              <Link href="/dashboard" className="btn-secondary">Dashboard</Link>
            </div>
          </Card>
        )}

        {order && (order.status === 'failed' || order.status === 'abandoned') && (
          <Callout tone="bad" title="Payment not completed">
            Order {order.reference} is {order.status}. No charge was settled. You can try again from the pricing page.
          </Callout>
        )}

        {order && (
          <div className="mt-4">
            <Card className="p-4">
              <p className="text-[12px] text-ink-400">Order details</p>
              <p className="mt-1 text-[13px] text-ink-700">Reference: {order.reference}</p>
              <p className="text-[13px] text-ink-700">Amount: {money(order.amount, order.currency)}</p>
              <p className="text-[13px] text-ink-700">Status: {order.status}</p>
            </Card>
          </div>
        )}

        <p className="mt-6 text-[12px] text-ink-400">
          The webhook is the source of truth. A redirect alone does not grant access.
        </p>
      </div>
    </div>
  )
}
