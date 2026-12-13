import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, FileSearch, Search, ShieldCheck, Sparkles, Users } from 'lucide-react'
import { Badge, Card, LinkButton, SectionHeading } from '@/components/ui'
import { OpportunityCard } from '@/components/opportunity-card'
import { listOpportunities } from '@/lib/data/store'
import { filterOpportunities } from '@/lib/domain/search'
import { resolveDeadline } from '@/lib/domain/deadline'
import { CATALOGUE } from '@/lib/domain/pricing'
import { money } from '@/lib/utils'

export const dynamic = 'force-dynamic'

const STEPS = [
  { icon: Search, title: 'Search opportunities', body: 'Search by keyword, category, buyer or closing date. The original notice is always one click away.' },
  { icon: FileSearch, title: 'Read the record', body: 'Read the requirements, documents and dates in one record, with the source of each fact shown.' },
  { icon: ShieldCheck, title: 'Check your fit', body: 'See which requirement you have not yet evidenced, and what is missing.' },
]

const SERVE = [
  { title: 'SME suppliers', body: 'Find opportunities that fit your size and capacity, and prepare a compliant bid.' },
  { title: 'Corporate suppliers', body: 'Track many opportunities across countries and categories in one place.' },
  { title: 'Consultants and contractors', body: 'Find the right opportunities and understand the bid requirements.' },
]

const TRUST = [
  { title: 'Source first', body: 'Every record links to the notice it came from. A search result alone is never enough.' },
  { title: 'Unknowns stay unknown', body: 'A missing time zone, value or requirement is shown as missing, never filled in by guesswork.' },
  { title: 'History kept', body: 'Corrections, deadline changes and withdrawals keep their earlier version and the reviewer name.' },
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
    .filter((o) => !recentIds.has(o.id))
    .slice(0, 3)
  const countries = [...new Set(all.map((o) => o.countryName))]
  const categories = [...new Set(all.map((o) => o.category))]

  return (
    <>
      <section className="bg-white">
        <div className="container-page py-14 sm:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-2">
            <div>
              <Badge tone="brand">
                <Sparkles className="h-3 w-3" aria-hidden /> Discover. Qualify. Bid.
              </Badge>
              <h1 className="mt-4 text-[34px] font-semibold leading-[1.1] tracking-[-0.02em] text-ink sm:text-[52px]">
                Find procurement opportunities you can bid on
              </h1>
              <p className="mt-4 max-w-xl text-[16px] leading-relaxed text-ink-500">
                Search public procurement notices from many countries, read the requirements and deadlines, and keep a
                shortlist of the ones that fit your business.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <LinkButton href="/register" variant="primary">
                  Get Started Now
                </LinkButton>
                <LinkButton href="/opportunities">Explore Features</LinkButton>
              </div>

              <form action="/opportunities" className="mt-10 max-w-xl">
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
                    <select name="category" aria-label="Category" className="input h-10 w-full sm:w-[170px]">
                      <option value="">All categories</option>
                      {categories.map((c) => (
                        <option key={c} value={c}>
                          {c.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                    <button type="submit" className="btn-primary h-10 shrink-0">
                      Search
                    </button>
                  </div>
                </div>
              </form>
            </div>
            <div className="relative mx-auto w-full max-w-md">
              <div className="overflow-hidden rounded-2xl shadow-card">
                <Image
                  src="/images/hero.jpg"
                  alt="A business professional writing on paper at a desk in Nairobi, Kenya"
                  width={1200}
                  height={801}
                  className="h-auto w-full object-cover"
                  priority
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-canvas py-14">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-[28px] font-semibold leading-tight text-ink sm:text-[34px]">How ProcureNow Works For You</h2>
            <p className="mt-2 text-[14px] text-ink-500">From notice to bid, in three steps.</p>
          </div>
          <div className="mt-6 overflow-hidden rounded-2xl shadow-card">
            <Image
              src="/images/logistics.jpg"
              alt="Two business professionals shaking hands after signing an agreement in Nairobi, Kenya"
              width={1200}
              height={801}
              className="h-auto w-full object-cover"
            />
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <Card key={step.title} className="p-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg bg-secondary text-white">
                  <step.icon className="h-5 w-5" aria-hidden />
                </div>
                <p className="mt-2 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-400">
                  Step {index + 1}
                </p>
                <h3 className="mt-1 text-[16px] font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-500">{step.body}</p>
              </Card>
            ))}
          </div>
          <div className="mt-8 flex justify-center">
            <LinkButton href="/register" variant="primary">
              Get Started Now
            </LinkButton>
          </div>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="container-page">
          <div className="grid items-center gap-8 lg:grid-cols-2">
            <div className="overflow-hidden rounded-2xl shadow-card">
              <Image
                src="/images/sme.jpg"
                alt="Workers inside a warehouse under construction in Zimbabwe"
                width={1200}
                height={668}
                className="h-auto w-full object-cover"
              />
            </div>
            <div>
              <h2 className="text-[28px] font-semibold leading-tight text-ink sm:text-[34px]">Who We Serve</h2>
              <p className="mt-2 text-[14px] leading-relaxed text-ink-500">
                Suppliers, contractors and consultants who want a clear path from notice to bid.
              </p>
            </div>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {SERVE.map((s) => (
              <Card key={s.title} className="p-6 text-center">
                <h3 className="text-[16px] font-semibold text-ink">{s.title}</h3>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-500">{s.body}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-canvas py-14">
        <div className="container-page grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="text-[28px] font-semibold leading-tight text-ink sm:text-[34px]">Why Choose ProcureNow?</h2>
            <p className="mt-4 text-[14px] leading-relaxed text-ink-500">
              Every record links to its source. Missing facts stay missing. Deadlines keep their time zone. You see what
              you have evidenced and what you have not.
            </p>
            <div className="mt-6 flex gap-3">
              <LinkButton href="/register" variant="primary">
                Create a free account
              </LinkButton>
              <LinkButton href="/opportunities">Explore Features</LinkButton>
            </div>
          </div>
          <div className="space-y-4">
            <div className="overflow-hidden rounded-2xl shadow-card">
              <Image
                src="/images/payments.jpg"
                alt="African Union headquarters building in Addis Ababa, Ethiopia"
                width={1200}
                height={800}
                className="h-auto w-full object-cover"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {TRUST.map((t) => (
                <Card key={t.title} className="p-4">
                  <CheckCircle2 className="h-4 w-4 text-ok" aria-hidden />
                  <p className="mt-2 text-[14px] font-semibold text-ink">{t.title}</p>
                  <p className="mt-1 text-[13px] leading-relaxed text-ink-500">{t.body}</p>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="container-page">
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
                <p className="num mt-1.5 text-[24px] font-semibold leading-none text-ink">{value}</p>
                <p className="mt-1.5 text-[12px] text-ink-400">{hint}</p>
              </Card>
            ))}
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-3">
            {recent.map((o) => (
              <OpportunityCard key={o.id} opportunity={o} />
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-canvas py-14">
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
              {[
                { title: 'Find', body: 'Search by keyword, category, buyer or closing date.' },
                { title: 'Understand', body: 'Read the requirements, documents and dates in one record.' },
                { title: 'Check your fit', body: 'See which requirement you have not yet evidenced.' },
                { title: 'Get support', body: 'Prepare the bid in a workspace, or ask for human bid support.' },
              ].map((step, index) => (
                <li key={step.title} className="flex gap-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-secondary-50 text-secondary">
                    <span className="text-[13px] font-semibold">{index + 1}</span>
                  </span>
                  <div>
                    <p className="text-[13.5px] font-semibold text-ink">{step.title}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-ink-500">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="container-page">
          <SectionHeading eyebrow="Pricing" title="Free to search. Pay only for extra work." description="Each paid item is our own service fee. It is never a tender fee paid to a buyer." action={<LinkButton href="/pricing">Full pricing</LinkButton>} />
          <div className="grid gap-4 md:grid-cols-3">
            {['free', 'pro', 'bid_standard'].map((id) => {
              const item = CATALOGUE.find((p) => p.id === id)!
              return (
                <Card key={id} className="flex flex-col p-5">
                  <p className="text-[13px] font-semibold text-ink-500">{item.name}</p>
                  <p className="num mt-1 text-[26px] font-semibold text-ink">{item.price === 0 ? 'Free' : money(item.price, item.currency)}</p>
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
        <Card className="flex flex-wrap items-center justify-between gap-4 bg-secondary p-6 text-white sm:p-8">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-[0.1em] text-secondary-100">Ready when you are</p>
            <h2 className="mt-1 text-[22px] font-semibold sm:text-[26px]">Create a free account and keep a shortlist.</h2>
            <p className="mt-1 text-[13px] text-white/70">
              No card. The original notice stays free to read, with or without an account.
            </p>
          </div>
          <div className="flex gap-2">
            <LinkButton href="/register" variant="primary" className="!bg-white !text-secondary hover:!bg-secondary-50">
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