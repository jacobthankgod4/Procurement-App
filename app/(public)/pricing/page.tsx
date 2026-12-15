import Link from 'next/link'
import { CheckCircle2 } from 'lucide-react'
import { Badge, Callout, Card, PageHeader } from '@/components/ui'
import { CATALOGUE, feeDisclosure } from '@/lib/domain/pricing'
import { money } from '@/lib/utils'

export const metadata = {
  title: 'Pricing for procurement intelligence reports and bid support',
  description: 'Free to search. Paid procurement intelligence reports, a five-report bundle, monthly membership and professional bid support, each with a written scope.',
  alternates: { canonical: '/pricing' },
}

export default function PricingPage() {
  const base = process.env.NEXT_PUBLIC_APP_URL || 'https://procurementapp-nine.vercel.app'
  const productJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: CATALOGUE.map((plan, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Product',
        name: plan.name,
        description: plan.description,
        offers: {
          '@type': 'Offer',
          price: plan.price,
          priceCurrency: 'NGN',
          availability: 'https://schema.org/InStock',
          url: base + '/pricing',
        },
      },
    })),
  }
  return (
    <div className="container-page py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }} />
      <PageHeader
        eyebrow="Pricing"
        title="Free to search. Pay only for extra work."
        description="Every price here is our own service fee. It is never a tender fee, and the original notice stays free to read."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        {CATALOGUE.map((item) => (
          <Card key={item.id} className="flex flex-col p-5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-[19px] font-semibold">{item.name}</h2>
                <p className="mt-1 text-[15.5px] leading-relaxed text-ink-500">{item.description}</p>
              </div>
              {item.id === 'pro' && <Badge tone="brand">Popular</Badge>}
            </div>
            <p className="num mt-4 text-[32.5px] font-semibold leading-none">
              {item.price === 0 ? 'Free' : money(item.price, item.currency)}
            </p>
            <p className="mt-1 text-[15px] text-ink-400">
              {item.interval === 'month'
                ? 'per month, cancel anytime'
                : item.price === 0
                  ? 'no card needed'
                  : 'one off. No subscription. Nothing renews.'}
            </p>
            <ul className="mt-4 flex-1 space-y-2">
              {item.features.map((feature) => (
                <li key={feature} className="flex gap-2 text-[16.5px] leading-snug text-ink-700">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" aria-hidden />
                  {feature}
                </li>
              ))}
            </ul>
            <div className="mt-4 border-t border-line pt-3">
              <p className="text-[16.5px] leading-relaxed text-ink-400">{feeDisclosure(item)}</p>
            </div>
            <Link
              href={
                item.price === 0
                  ? '/register'
                  : item.id === 'intelligence_pack'
                    ? '/opportunities?research=complete&closing=open'
                    : item.selfServe
                      ? `/checkout?plan=${item.id}`
                      : `/dashboard/support?plan=${item.id}`
              }
              className={item.id === 'pro' ? 'btn-primary mt-3' : 'btn-secondary mt-3'}
            >
              {item.price === 0
                ? 'Create free account'
                : item.id === 'intelligence_pack'
                  ? 'Pick a notice'
                  : item.selfServe
                    ? 'Buy'
                    : item.id === 'pro'
                      ? 'Request membership'
                      : 'Request a quote'}
            </Link>
            {!item.selfServe && (
              <p className="mt-2 text-[15.5px] leading-relaxed text-ink-400">
                {item.id === 'pro'
                  ? 'Membership is onboarded by agreement: the start date and price are put in writing before payment.'
                  : 'Scope is agreed in writing before payment. No award is promised.'}
              </p>
            )}
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Callout tone="neutral" title="Currency">
          Prices are shown in Nigerian Naira (NGN). Buyers in other markets get a quotation in their own currency before
          payment. We do not convert prices with an invented exchange rate.
        </Callout>
        <Callout tone="warn" title="What you are not paying for">
          You are not paying for a tender document, an application form, an official registration or access to a buyer.
          Those come from the buyer, at the route the notice states.
        </Callout>
        <Callout tone="info" title="The price you see">
          The price shown at checkout is the price recorded on your order. Features and limits are listed before you pay.
        </Callout>
      </div>
    </div>
  )
}
