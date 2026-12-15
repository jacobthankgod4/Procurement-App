import { CheckCircle2, XCircle } from 'lucide-react'
import { Callout, Card, LinkButton, PageHeader } from '@/components/ui'
import { CATALOGUE, feeDisclosure } from '@/lib/domain/pricing'
import { money } from '@/lib/utils'

export const metadata = {
  title: 'Bid preparation and tender documentation support in Nigeria',
  description: 'Human bid support for Nigerian procurement: compliance review, document preparation and quotation before payment.',
  alternates: { canonical: '/bid-support' },
}

export default function BidSupportPage() {
  const packages = CATALOGUE.filter((p) => p.requiresScopeAgreement)

  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Bid support"
        title="Human help, with a written scope"
        description="Choose a package, tell us which opportunity and what you need, and we send a quotation before any payment."
      />

      <div className="grid gap-4 md:grid-cols-3">
        {packages.map((pack) => (
          <Card key={pack.id} className="flex flex-col p-5">
            <h2 className="text-[19px] font-semibold">{pack.name}</h2>
            <p className="mt-1 text-[15.5px] leading-relaxed text-ink-500">{pack.description}</p>
            <p className="num mt-3 text-[27.5px] font-semibold">
              from {money(pack.price, pack.currency)}
            </p>
            <ul className="mt-3 flex-1 space-y-1.5">
              {pack.features.map((f) => (
                <li key={f} className="flex gap-2 text-[15.5px] text-ink-700">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" aria-hidden />
                  {f}
                </li>
              ))}
            </ul>
            <LinkButton href={`/dashboard/support`} variant="primary" className="mt-4">
              Request this package
            </LinkButton>
            <p className="mt-2 text-[15.5px] leading-relaxed text-ink-400">{feeDisclosure(pack)}</p>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[17.5px] font-semibold">What we will do</h2>
          <ul className="mt-2 space-y-1.5 text-[16.5px] text-ink-500">
            {['Read the notice and name the requirements', 'Check your documents against each one', 'Draft outlines you review and approve', 'Tell you plainly what is missing'].map((item) => (
              <li key={item} className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <h2 className="text-[17.5px] font-semibold">What we will not do</h2>
          <ul className="mt-2 space-y-1.5 text-[16.5px] text-ink-500">
            {['Write false experience, references or certificates', 'Sign or submit a bid for you', 'Promise a shortlist or award', 'Pay a buyer on your behalf'].map((item) => (
              <li key={item} className="flex gap-2">
                <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-bad" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <div className="mt-5">
        <Callout tone="info" title="Scope is agreed before payment">
          After you send a request, a specialist reviews it and sends a quotation with what is included and what is not.
          You accept or decline. No payment is taken before that.
        </Callout>
      </div>
    </div>
  )
}
