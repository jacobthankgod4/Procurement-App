'use server'

import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { getSession } from '@/lib/auth/session'
import { plan, priceOf } from '@/lib/domain/pricing'
import { reportOnSale } from '@/lib/domain/research'
import { addOrder, getOpportunity, orders } from '@/lib/data/store'
import { initialisePaystack, paystackConfigured } from '@/lib/payments/providers'
import type { Order } from '@/lib/domain/types'

export async function startCheckout(formData: FormData) {
  const planId = String(formData.get('plan') ?? '')
  const opportunitySlug = String(formData.get('opportunity') ?? '')
  const session = await getSession()
  if (!session) redirect('/login')

  const item = plan(planId)
  if (!item) redirect('/pricing?error=' + encodeURIComponent('Unknown product.'))
  if (item.price === 0) redirect('/register')
  // Membership and bid support are agreed in writing before money moves. A
  // crafted checkout link must not charge for a package this site cannot start
  // delivering on its own.
  if (!item.selfServe) {
    redirect(
      '/dashboard/support?plan=' + encodeURIComponent(item.id),
    )
  }
  if (item.id === 'intelligence_pack' && !opportunitySlug) {
    redirect('/pricing?error=' + encodeURIComponent('Choose the notice the report is for.'))
  }

  // Charge only for a notice that is genuinely on sale: researched, signed and
  // still open. A hand-made checkout link must not buy a report we cannot deliver.
  if (item.id === 'intelligence_pack') {
    const opportunity = await getOpportunity(opportunitySlug)
    if (!reportOnSale(opportunity)) {
      redirect(
        '/checkout?plan=' + item.id + '&opportunity=' + encodeURIComponent(opportunitySlug) + '&error=' +
          encodeURIComponent('That notice is not on sale, so no payment was started.'),
      )
    }
    const alreadyPaid = (await orders(session.organisationId)).find(
      (o) => o.status === 'paid' && o.opportunitySlug === opportunitySlug,
    )
    if (alreadyPaid) redirect('/dashboard/reports/' + encodeURIComponent(opportunitySlug))
  }

  if (!paystackConfigured()) {
    /* No provider, no order: nothing is taken and nothing is granted. */
    redirect(
      '/checkout?plan=' + planId + '&error=' +
        encodeURIComponent('Payments are not configured. No order was created and no charge was made.'),
    )
  }

  const reference = `PH-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
  // The callback must come back to the host the buyer is on. A missing
  // NEXT_PUBLIC_APP_URL used to send production buyers to 127.0.0.1.
  const requestHeaders = await headers()
  const forwardedHost = requestHeaders.get('x-forwarded-host') ?? requestHeaders.get('host')
  const forwardedProto = requestHeaders.get('x-forwarded-proto') ?? 'https'
  const origin = process.env.NEXT_PUBLIC_APP_URL || (forwardedHost ? `${forwardedProto}://${forwardedHost}` : 'http://127.0.0.1:4790')
  const order: Order = {
    id: crypto.randomUUID(),
    reference,
    productId: item.id,
    amount: priceOf(item.id),
    currency: item.currency,
    status: 'pending',
    provider: 'paystack',
    providerReference: null,
    opportunitySlug: opportunitySlug || null,
    createdAt: new Date().toISOString(),
    paidAt: null,
  }
  await addOrder(order, session.organisationId)

  const result = await initialisePaystack({
    email: session.email,
    amountMinor: order.amount * 100,
    currency: order.currency,
    reference,
    callbackUrl: `${origin}/checkout/callback?reference=${reference}`,
    metadata: { plan: item.id, organisation: session.organisationId, opportunity: opportunitySlug || '' },
  })

  if (!result.ok || !result.authorisationUrl) {
    redirect('/checkout?plan=' + planId + '&error=' + encodeURIComponent(result.reason ?? 'The payment provider refused the request.'))
  }
  redirect(result.authorisationUrl)
}
