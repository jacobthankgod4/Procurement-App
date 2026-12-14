'use server'

import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'
import { plan, priceOf } from '@/lib/domain/pricing'
import { addOrder } from '@/lib/data/store'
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
  if (item.id === 'intelligence_pack' && !opportunitySlug) {
    redirect('/pricing?error=' + encodeURIComponent('Choose the notice the report is for.'))
  }

  if (!paystackConfigured()) {
    /* No provider, no order: nothing is taken and nothing is granted. */
    redirect(
      '/checkout?plan=' + planId + '&error=' +
        encodeURIComponent('Payments are not configured. No order was created and no charge was made.'),
    )
  }

  const reference = `PH-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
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
    callbackUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? 'http://127.0.0.1:4790'}/checkout/callback?reference=${reference}`,
    metadata: { plan: item.id, organisation: session.organisationId, opportunity: opportunitySlug || '' },
  })

  if (!result.ok || !result.authorisationUrl) {
    redirect('/checkout?plan=' + planId + '&error=' + encodeURIComponent(result.reason ?? 'The payment provider refused the request.'))
  }
  redirect(result.authorisationUrl)
}
