'use server'

import { redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { getSession } from '@/lib/auth/session'
import { plan, reportPrice, upgradeDifference, BUNDLE_EFFECTIVE_PRICE_PER_REPORT } from '@/lib/domain/pricing'
import { reportOnSale, assessResearch } from '@/lib/domain/research'
import { addOrder, getOpportunity, orders } from '@/lib/data/store'
import { initialisePaystack, paystackConfigured } from '@/lib/payments/providers'
import type { Order } from '@/lib/domain/types'

export async function startCheckout(formData: FormData) {
  const planId = String(formData.get('plan') ?? '')
  const opportunitySlug = String(formData.get('opportunity') ?? '')
  const session = await getSession()
  if (!session) redirect('/login')

  // Upgrade path: pay the difference between a notice-tier report and a full dossier.
  const isUpgrade = planId === 'intelligence_upgrade'
  let upgradeBase = 0
  let upgradeAmount = 0
  if (isUpgrade) {
    if (!opportunitySlug) redirect('/pricing?error=' + encodeURIComponent('Choose the notice to upgrade.'))
    const opportunity = await getOpportunity(opportunitySlug)
    if (!opportunity) redirect('/pricing?error=' + encodeURIComponent('Unknown notice.'))
    // Determine base price from an existing paid order or a redeemed bundle credit.
    const existing = (await orders(session.organisationId)).find(
      (o) => o.status === 'paid' && o.opportunitySlug === opportunitySlug,
    )
    if (existing && existing.productId === 'report_bundle') {
      upgradeBase = BUNDLE_EFFECTIVE_PRICE_PER_REPORT
    } else if (existing) {
      upgradeBase = reportPrice('notice')
    } else {
      // bundle credit redemption creates an intelligence_pack order with amount 0
      const creditOrder = (await orders(session.organisationId)).find(
        (o) => o.status === 'paid' && o.productId === 'intelligence_pack' && o.amount === 0 && o.opportunitySlug === opportunitySlug,
      )
      upgradeBase = creditOrder ? BUNDLE_EFFECTIVE_PRICE_PER_REPORT : reportPrice('notice')
    }
    upgradeAmount = upgradeDifference(upgradeBase)
  }

  const item = (isUpgrade
    ? { id: 'intelligence_upgrade', name: 'Upgrade to full research dossier', description: 'Pay the difference to unlock the full dossier.', price: upgradeAmount, currency: 'NGN', interval: 'one_off' as const, features: [], limits: { savedOpportunities: null, intelligenceReports: 0, bidWorkspaces: 0 }, active: true, requiresScopeAgreement: false, selfServe: true }
    : plan(planId)) as any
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
  if (isUpgrade) {
    const opportunity = await getOpportunity(opportunitySlug)
    if (!reportOnSale(opportunity) || assessResearch(opportunity!).tier !== 'full') {
      redirect('/checkout?plan=intelligence_upgrade&opportunity=' + encodeURIComponent(opportunitySlug) + '&error=' + encodeURIComponent('That notice is not available as a full dossier.'))
    }
  }

  if (isUpgrade) {
    const alreadyUpgraded = (await orders(session.organisationId)).find(
      (o) => o.status === 'paid' && o.productId === 'intelligence_upgrade' && o.opportunitySlug === opportunitySlug,
    )
    if (alreadyUpgraded) redirect('/dashboard/reports/' + encodeURIComponent(opportunitySlug))
  }

  // Charge only for a notice that is genuinely on sale: researched, signed and
  // still open. A hand-made checkout link must not buy a report we cannot deliver.
  let reportAmount: number | null = null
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
    // The amount is derived on the server from the research tier of the chosen
    // notice. A value sent by the browser is never trusted.
    reportAmount = reportPrice(assessResearch(opportunity!).tier)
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
    amount: reportAmount ?? item.price,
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
