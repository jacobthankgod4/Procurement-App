import Link from 'next/link'
import { notFound } from 'next/navigation'
import { SiteHeader } from '@/components/site-header'
import { Badge, Callout, Card, PageHeader } from '@/components/ui'
import { getSession } from '@/lib/auth/session'
import { canSettle, verifyPaystackTransaction } from '@/lib/payments/providers'
import { findOrder, markOrderPaid, orders } from '@/lib/data/store'
import { money } from '@/lib/utils'
import { TrackPurchase } from '@/components/track-purchase'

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

  // The order must belong to the signed-in account. A redirect alone proves
  // nothing, but the server can ask Paystack directly what happened. Nothing is
  // unlocked unless the reference, amount and currency all match the order.
  let order = (await orders(session.organisationId)).find((o) => o.reference === reference) ?? null
  // What Paystack itself says about the reference, so the page never shows a
  // generic "pending" when the provider has already answered.
  let providerStatus: string | null = null

  if (order && order.status === 'pending') {
    const verified = await verifyPaystackTransaction(order.reference)
    if (verified.ok) {
      providerStatus = verified.status.toLowerCase() || null
      const decision = canSettle({
        order,
        event: {
          provider: 'paystack',
          reference: verified.reference,
          providerReference: verified.providerReference,
          amountMinor: verified.amountMinor,
          currency: verified.currency,
          status: verified.status,
        },
        successfulStatuses: ['success'],
      })
      if (decision.ok) {
        const settled = await markOrderPaid(order.reference, verified.providerReference)
        order = settled.order ?? (await findOrder(order.reference)) ?? order
        if (settled.ok) providerStatus = 'success'
      }
    }
  }

  const providerRefused =
    providerStatus !== null && ['failed', 'abandoned', 'reversed'].includes(providerStatus)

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
          <>
            <TrackPurchase transactionId={order.reference} value={order.amount} currency={order.currency} />
            <Card className="p-5">
            <div className="flex items-center gap-2">
              <Badge tone="ok">Paid</Badge>
              <span className="text-[16.5px] text-ink-700">Order {order.reference}</span>
            </div>
            <p className="mt-3 text-[17px] leading-relaxed text-ink-700">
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
          </>
        )}

        {order && order.status === 'pending' && providerRefused && (
          <Callout tone="bad" title={`Payment ${providerStatus}`}>
            Paystack reports this reference as {providerStatus}. No money was settled, the order was not marked paid
            and no report was unlocked. You can start a new payment from the{' '}
            <Link href="/pricing" className="underline">pricing page</Link>.
          </Callout>
        )}

        {order && order.status === 'pending' && !providerRefused && (
          <Card className="p-5">
            <div className="flex items-center gap-2">
              <Badge tone="warn">Pending</Badge>
              <span className="text-[16.5px] text-ink-700">Order {order.reference}</span>
            </div>
            <p className="mt-3 text-[17px] leading-relaxed text-ink-700">
              {providerStatus
                ? `Paystack reports this payment as ${providerStatus}. Access unlocks only when it reports success.`
                : 'Paystack has not confirmed this payment yet. If you have just paid, refresh this page; the server asks Paystack again and unlocks the report as soon as the money is confirmed.'}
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
              <p className="text-[15px] text-ink-400">Order details</p>
              <p className="mt-1 text-[16.5px] text-ink-700">Reference: {order.reference}</p>
              <p className="text-[16.5px] text-ink-700">Amount: {money(order.amount, order.currency)}</p>
              <p className="text-[16.5px] text-ink-700">Status: {order.status}</p>
            </Card>
          </div>
        )}

        <p className="mt-6 text-[15px] text-ink-400">
          Access is granted only after Paystack confirms the payment to our server. A browser redirect on its own
          proves nothing.
        </p>
      </div>
    </div>
  )
}
