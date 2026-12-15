import Link from 'next/link'
import { redirect } from 'next/navigation'
import { SiteHeader } from '@/components/site-header'
import { Callout, Card, PageHeader } from '@/components/ui'
import { getSession } from '@/lib/auth/session'
import { feeDisclosure, plan, reportPrice, upgradeDifference, BUNDLE_EFFECTIVE_PRICE_PER_REPORT } from '@/lib/domain/pricing'
import { assessResearch } from '@/lib/domain/research'
import { paystackConfigured } from '@/lib/payments/providers'
import { getOpportunity, orders } from '@/lib/data/store'
import { reportOnSale } from '@/lib/domain/research'
import { money } from '@/lib/utils'
import { startCheckout } from './actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Checkout' }

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ plan?: string; error?: string; opportunity?: string }> }) {
  const params = await searchParams
  const session = await getSession()
  if (!session) {
    // Keep the chosen notice through sign-in, or the buyer returns to a
    // checkout page that cannot tell which report was picked.
    const target = new URLSearchParams({ plan: params.plan ?? '' })
    if (params.opportunity) target.set('opportunity', params.opportunity)
    redirect(`/login?next=${encodeURIComponent(`/checkout?${target.toString()}`)}`)
  }
  const isUpgrade = params.plan === 'intelligence_upgrade'
  let upgradeAmount = upgradeDifference()
  if (isUpgrade && session && params.opportunity) {
    const existing = (await orders(session.organisationId)).find(
      (o) => o.status === 'paid' && o.opportunitySlug === params.opportunity,
    )
    const base = existing?.productId === 'report_bundle' ? BUNDLE_EFFECTIVE_PRICE_PER_REPORT : reportPrice('notice')
    upgradeAmount = upgradeDifference(base)
  }
  const item = (isUpgrade
    ? { id: 'intelligence_upgrade', name: 'Upgrade to full research dossier', description: 'Pay the difference to unlock the full dossier.', price: upgradeAmount, currency: 'NGN', interval: 'one_off' as const, features: ['Full dossier unlock'], limits: { savedOpportunities: null, intelligenceReports: 0, bidWorkspaces: 0 }, active: true, requiresScopeAgreement: false, selfServe: true }
    : plan(params.plan ?? '')) as any
  if (!item) {
    return (
      <div className="container-page max-w-2xl py-12">
        <PageHeader title="Choose a product" description="That product is not in the current catalogue." />
        <Link href="/pricing" className="btn-secondary">
          Back to pricing
        </Link>
      </div>
    )
  }
  // A report belongs to one opportunity. The slug is carried to the payment
  // metadata so the researcher knows which notice the order is for.
  const linked = params.opportunity ? await getOpportunity(params.opportunity) : null
  // Paying twice for the same report is refused: an existing paid order opens it.
  if (item.id === 'intelligence_pack' && linked) {
    const paid = (await orders(session.organisationId)).find(
      (o) => o.status === 'paid' && o.opportunitySlug === linked.slug,
    )
    if (paid) redirect(`/dashboard/reports/${encodeURIComponent(linked.slug)}`)
  }
  const reportBlocked = item.id === 'intelligence_pack' && !reportOnSale(linked)
  const reportAmount =
    item.id === 'intelligence_pack' && linked ? reportPrice(assessResearch(linked).tier) : item.price
  const byQuotation = !item.selfServe

  const configured = paystackConfigured()

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="container-page max-w-2xl py-10">
        <PageHeader eyebrow="Checkout" title={item.name} description="Check the scope and the price before you pay. Nothing is charged until you confirm." />

        {params.error && !reportBlocked && (
          <div className="mb-4">
            <Callout tone="bad" title="Payment not started">
              {params.error}
            </Callout>
          </div>
        )}

        {reportBlocked && (
          <div className="mb-4">
            <Callout tone="warn" title="This report is not on sale">
              {linked
                ? 'This notice has either not passed every evidence step or its closing date has passed, so no money is taken for it. You can read the record or see what a completed report contains in the sample.'
                : 'A report is sold for one specific notice. Choose it from the opportunities list first.'}{' '}
              {linked ? (
                <Link href={`/opportunities/${linked.slug}`} className="underline">Open the record</Link>
              ) : (
                <Link href="/opportunities" className="underline">Browse notices</Link>
              )}
            </Callout>
          </div>
        )}

        {byQuotation && (
          <div className="mb-4">
            <Callout tone="warn" title="Agreed in writing before payment">
              {item.name} is not sold from this checkout. A specialist agrees the scope and start date with you first;
              nothing has been charged.{' '}
              <Link href={`/dashboard/support?plan=${item.id}`} className="underline">Request it</Link>
            </Callout>
          </div>
        )}

        <Card className="p-5">
          <h2 className="text-[19px] font-semibold">What you are buying</h2>
          {linked && (
            <p className="mt-2 rounded-lg bg-canvas px-3 py-2 text-[16.5px] text-ink-700">
              Report for: <strong>{linked.title}</strong>
              <span className="block text-[15.5px] text-ink-400">
                {linked.reference} · {linked.buyer}
              </span>
            </p>
          )}
          <p className="mt-1 text-[16.5px] leading-relaxed text-ink-500">{item.description}</p>
          <ul className="mt-3 space-y-1.5">
            {item.features.map((f: string) => (
              <li key={f} className="text-[16.5px] text-ink-700">
                · {f}
              </li>
            ))}
          </ul>

          <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
            <div>
              <p className="text-[15px] text-ink-400">Total due</p>
              <p className="num text-[30px] font-semibold">{money(reportAmount, item.currency)}</p>
              <p className="text-[16.5px] text-ink-400">{item.interval === 'month' ? 'per month' : 'one off'}</p>
            </div>
            <form action={startCheckout}>
              <input type="hidden" name="plan" value={item.id} />
              {linked && <input type="hidden" name="opportunity" value={linked.slug} />}
              <button type="submit" className="btn-primary" disabled={!configured || reportBlocked || byQuotation}>
                {reportBlocked
                  ? 'Report not on sale'
                  : byQuotation
                    ? 'By written agreement only'
                    : configured
                      ? 'Continue to secure payment'
                      : 'Payment not configured'}
              </button>
            </form>
          </div>

          {!configured && !byQuotation && (
            <div className="mt-4">
              <Callout tone="warn" title="No payment provider is configured">
                Payment is not enabled right now, so the button is disabled rather than pretending to charge. Checkout
                becomes available once a provider is connected.
              </Callout>
            </div>
          )}
        </Card>

        <div className="mt-4 space-y-3">
          <Callout tone="info" title="What this fee is">
            {feeDisclosure(item)}
          </Callout>
          <Callout tone="neutral" title="Your order">
            An order is created only when a provider is configured. Access is granted only after the provider confirms
            the payment and the amount matches the order. A browser redirect alone proves nothing.
          </Callout>
        </div>

        <p className="mt-5 text-[15px] text-ink-400">
          By paying you accept the <Link href="/terms" className="link">terms</Link> and the{' '}
          <Link href="/refunds" className="link">refund policy</Link>.
        </p>
      </div>
    </div>
  )
}
