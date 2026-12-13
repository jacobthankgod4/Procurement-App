import Link from 'next/link'
import { ArrowRight, CheckCircle2, FileSearch, Search, ShieldCheck, Sparkles, Users } from 'lucide-react'
import { Badge, Card, LinkButton, SectionHeading } from '@/components/ui'
import { OpportunityCard } from '@/components/opportunity-card'
import { listOpportunities } from '@/lib/data/store'
import { filterOpportunities } from '@/lib/domain/search'
import { resolveDeadline } from '@/lib/domain/deadline'
import { CATALOGUE, priceOf } from '@/lib/domain/pricing'
import { money } from '@/lib/utils'

export const dynamic = 'force-dynamic'

const STEPS = [
  { icon: Search, title: 'Find', body: 'Search by keyword, category, buyer or closing date. The original notice is always one click away.' },
  { icon: FileSearch, title: 'Understand', body: 'Read the requirements, documents and dates in one record, with the source of each fact shown.' },
  { icon: ShieldCheck, title: 'Check your fit', body: 'See why an opportunity matches your profile and which requirement you have not yet evidenced.' },
  { icon: Users, title: 'Get support', body: 'Prepare the bid in a workspace, or ask for human bid support with a written scope and price.' },
]

export default async function HomePage() {
  const all = await listOpportunities()
  const open = filterOpportunities(all, { closing: 'open', sort: 'closing' })
  const recent = [...all].sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '')).slice(0, 3)
  const recentIds = new Set(recent.map((o) => o.id))
  const closingSoon = open
    .filter((o) => {
      const resolved = resolveDeadline(o.deadline)
      return resolved.valid && !resolved.expired && (resolved.hoursLeft ?? 0) < 24 * 21
    })
    /* Already shown above; a second copy of the same three cards wastes the space. */
    .filter((o) => !recentIds.has(o.id))
    .slice(0, 3)
  const countries = [...new Set(all.map((o) => o.countryName))]
  const categories = [...new Set(all.map((o) => o.category))]

  return (
    <>
      <section className="border-b border-line bg-gradient-to-b from-white to-canvas">
        <div className="container-page py-14 sm:py-20">
          <div className="mx-auto max-w-3xl text-center">
            <Badge tone="brand" className="mx-auto">
              <Sparkles className="h-3 w-3" aria-hidden /> Discover. Qualify. Bid.
            </Badge>
            <h1 className="mt-4 text-[32px] font-semibold leading-[1.1] tracking-[-0.02em] sm:text-[46px]">
              Every procurement opportunity. One smarter place to find it.
            </h1>
            <p className="mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-ink-500">
              Discover verified procurement opportunities worldwide, understand the bid requirements, and access
              practical support to help your business compete for contracts.
            </p>
          </div>

          <form action="/opportunities" className="mx-auto mt-8 max-w-3xl">
            <div className="card flex flex-col gap-2 p-2 sm:flex-row">
              <label htmlFor="q" className="sr-only">
                Search opportunities
              </label>
              <div className="flex flex-1 items-center gap-2 px-2">
                <Search className="h-4 w-4 shrink-0 text-ink-400" aria-hidden />
                <input
                  id="q"
                  name="q"
                  placeholder="Wheelchairs, solar installation, cleaning, ICT supply…"
                  className="w-full border-0 bg-transparent py-2.5 text-[14px] placeholder:text-ink-300 focus:outline-none"
                />
              </div>
              <div className="flex gap-2">
                <select name="category" aria-label="Category" className="input h-10 w-full  sm:w-[170px]">
                  <option value="">All categories</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c.replace(/_/g, ' ')}
                    </option>
                  ))}
                </select>
                <button type="submit" className="btn-primary h-10 shrink-0">
                  Explore opportunities
                </button>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[12px] text-ink-400">
              <span>Try:</span>
              {['medical equipment', 'solar', 'ict equipment', 'facility management'].map((term) => (
                <Link key={term} href={`/opportunities?q=${encodeURIComponent(term)}`} className="rounded-full border border-line bg-white px-2.5 py-1 hover:text-ink">
                  {term}
                </Link>
              ))}
            </div>
          </form>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <LinkButton href="/register" variant="primary">
              Create free account
            </LinkButton>
            <LinkButton href="/how-it-works">See how it works</LinkButton>
          </div>

        </div>
      </section>

      <section className="container-page py-14">
        <SectionHeading
          eyebrow="Discover"
          title="Opportunities you can act on today"
          description="Browse current opportunities from public procurement sources."
          action={<LinkButton href="/opportunities">Browse all</LinkButton>}
        />
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ['Published records', String(all.length), 'Available to view'],
            ['Open opportunities', String(open.length), 'Accepting bids now'],
            ['Countries', String(countries.length), 'Markets covered'],
            ['Categories', String(categories.length), 'Sectors covered'],
          ].map(([label, value, hint]) => (
            <Card key={label} className="px-4 py-3.5">
              <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-ink-400">{label}</p>
              <p className="num mt-1.5 text-[24px] font-semibold leading-none">{value}</p>
              <p className="mt-1.5 text-[12px] text-ink-400">{hint}</p>
            </Card>
          ))}
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          {recent.map((o) => (
            <OpportunityCard key={o.id} opportunity={o} />
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-white py-14">
        <div className="container-page grid gap-8 lg:grid-cols-2">
          <div>
            <SectionHeading eyebrow="Closing soon" title="Deadlines under three weeks" description="Every deadline shows its time zone." />
            <div className="space-y-3">
              {closingSoon.length ? (
                closingSoon.map((o) => <OpportunityCard key={o.id} opportunity={o} />)
              ) : (
                <p className="text-[13px] text-ink-500">No opportunity closes in the next three weeks.</p>
              )}
            </div>
          </div>
          <div>
            <SectionHeading eyebrow="How the platform works" title="Four steps from notice to bid" />
            <ol className="space-y-4">
              {STEPS.map((step, index) => (
                <li key={step.title} className="flex gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                    <step.icon className="h-4 w-4" aria-hidden />
                  </span>
                  <div>
                    <p className="text-[13.5px] font-semibold">
                      {index + 1}. {step.title}
                    </p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-ink-500">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <SectionHeading eyebrow="Verification" title="Every verified record follows a rule" description="We check each record against its source before we mark it verified." action={<LinkButton href="/trust">Read the trust policy</LinkButton>} />
        <div className="grid gap-4 md:grid-cols-3">
          {[
            ['Source first', 'Every record links to the notice it came from. A search result alone is never enough.'],
            ['Unknowns stay unknown', 'A missing time zone, value or requirement is shown as missing, never filled in by guesswork.'],
            ['History kept', 'Corrections, deadline changes and withdrawals keep their earlier version and the reviewer name.'],
          ].map(([title, body]) => (
            <Card key={title} className="p-4">
              <CheckCircle2 className="h-4 w-4 text-ok" aria-hidden />
              <p className="mt-2 text-[14px] font-semibold">{title}</p>
              <p className="mt-1 text-[13px] leading-relaxed text-ink-500">{body}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-white py-14">
        <div className="container-page">
          <SectionHeading eyebrow="Pricing" title="Free to search. Pay only for extra work." description="Each paid item is our own service fee. It is never a tender fee paid to a buyer." action={<LinkButton href="/pricing">Full pricing</LinkButton>} />
          <div className="grid gap-4 md:grid-cols-3">
            {['free', 'pro', 'bid_standard'].map((id) => {
              const item = CATALOGUE.find((p) => p.id === id)!
              return (
                <Card key={id} className="flex flex-col p-5">
                  <p className="text-[13px] font-semibold text-ink-500">{item.name}</p>
                  <p className="num mt-1 text-[26px] font-semibold">{item.price === 0 ? 'Free' : money(item.price, item.currency)}</p>
                  <p className="text-[12px] text-ink-400">{item.interval === 'month' ? 'per month' : item.price === 0 ? 'no card needed' : 'one off'}</p>
                  <ul className="mt-3 flex-1 space-y-1.5">
                    {item.features.slice(0, 4).map((f) => (
                      <li key={f} className="flex gap-2 text-[12.5px] text-ink-500">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" aria-hidden />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <LinkButton href={id === 'free' ? '/register' : '/pricing'} variant={id === 'pro' ? 'primary' : 'secondary'} className="mt-4">
                    {id === 'free' ? 'Start free' : 'See what is included'}
                  </LinkButton>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <Card className="flex flex-wrap items-center justify-between gap-4 bg-ink p-6 text-white sm:p-8">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-brand-100">Ready when you are</p>
            <h2 className="mt-1 text-[22px] font-semibold sm:text-[26px]">Create a free account and keep a shortlist.</h2>
            <p className="mt-1 text-[13px] text-white/70">
              No card. The original notice stays free to read, with or without an account.
            </p>
          </div>
          <div className="flex gap-2">
            <LinkButton href="/register" variant="primary">
              Create free account <ArrowRight className="h-4 w-4" aria-hidden />
            </LinkButton>
            <Link href="/pricing" className="btn text-white/80 hover:bg-white/10 hover:text-white">
              See pricing
            </Link>
          </div>
        </Card>
      </section>
    </>
  )
}
