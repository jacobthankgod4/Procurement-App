import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight, CheckCircle2, FileSearch, FileText, Search, ShieldCheck, SlidersHorizontal } from 'lucide-react'
import { Badge, Card, LinkButton, SectionHeading, Stat } from '@/components/ui'
import { OpportunityCard } from '@/components/opportunity-card'
import { listOpportunities } from '@/lib/data/store'
import { opportunityStats } from '@/lib/data/stats'
import { filterOpportunities } from '@/lib/domain/search'
import { resolveDeadline } from '@/lib/domain/deadline'
import { CATALOGUE } from '@/lib/domain/pricing'
import { money, titleCase } from '@/lib/utils'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Tenders in Nigeria and procurement opportunities worldwide',
  description: 'Find procurement opportunities, read verified requirements, check your fit and prepare a compliant bid. Free to search.',
  alternates: { canonical: '/' },
}

const STEPS = [
  {
    icon: Search,
    title: 'Find notices that fit',
    body: 'Search by product, buyer, country or closing date. Filter by Nigerian state and by bidder scope.',
  },
  {
    icon: FileSearch,
    title: 'Read what is required',
    body: 'See the buyer, the scope, the requirements we have copied, and the exact place the record came from.',
  },
  {
    icon: ShieldCheck,
    title: 'Decide with the gaps shown',
    body: 'Every record says how much of it is researched. Missing facts stay missing, so you know what to check.',
  },
]

const VERIFY = [
  {
    title: 'Source first',
    body: 'Every record links to the notice it came from. The original public notice is always free to open.',
  },
  {
    title: 'Unknowns stay unknown',
    body: 'A missing time zone, value, fee or requirement is shown as missing. We do not fill it with a guess.',
  },
  {
    title: 'Research status is shown',
    body: 'A listing is not a report. Each record states whether it is a listing, in research, complete or incomplete.',
  },
  {
    title: 'History kept',
    body: 'Corrections, deadline changes and withdrawals keep the earlier version and the reviewer name.',
  },
]

const FAQ = [
  {
    q: 'Is ProcureNow a government agency?',
    a: 'No. ProcureNow is an independent service. It is not a procurement authority, tender board or buying organisation, and it cannot influence an award.',
  },
  {
    q: 'Do I pay a tender fee here?',
    a: 'No. Every price on this site is our own fee for research and bid support. If a buyer charges a tender fee, the notice states where to pay it.',
  },
  {
    q: 'What does the ₦4,900 report contain?',
    a: 'One report on one opportunity: the requirements, mandatory documents, submission route, deadlines, eligibility questions, risks, clarification questions and a preparation checklist. You can read the full structure in the sample report.',
  },
  {
    q: 'What does the fit score mean?',
    a: 'It compares your saved profile with the notice. It is not an eligibility decision. The buyer decides eligibility against the requirements.',
  },
  {
    q: 'Can I see the original notice?',
    a: 'Yes. Every record shows its source and links to it. You never need to pay to read a public notice.',
  },
]

export default async function HomePage() {
  const all = await listOpportunities()
  const stats = opportunityStats(all)
  const open = filterOpportunities(all, { closing: 'open', sort: 'closing' })
  const recent = [...all].sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? '')).slice(0, 3)
  const recentIds = new Set(recent.map((o) => o.id))
  const closingSoon = open
    .filter((o) => {
      const resolved = resolveDeadline(o.deadline)
      return resolved.valid && !resolved.expired && (resolved.hoursLeft ?? 0) < 24 * 21
    })
    .filter((o) => !recentIds.has(o.id))
    .slice(0, 2)
  const nigeria = all.filter((o) => o.country === 'NG').slice(0, 3)

  const categoryCounts = new Map<string, number>()
  for (const o of all) categoryCounts.set(o.category, (categoryCounts.get(o.category) ?? 0) + 1)
  const categories = [...categoryCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8)

  const report = CATALOGUE.find((p) => p.id === 'intelligence_pack')!

  return (
    <>
      <section className="border-b border-line bg-white">
        <div className="container-page py-12 sm:py-18">
          <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <Badge tone="brand">Procurement intelligence for suppliers</Badge>
              <h1 className="mt-4 text-[40px] font-semibold leading-[1.08] tracking-[-0.02em] text-ink sm:text-[65px]">
                Find procurement opportunities worth pursuing.
              </h1>
              <p className="mt-4 max-w-xl text-[20px] leading-relaxed text-ink-500">
                ProcureNow helps businesses discover relevant notices, understand what the buyer requires, and decide
                whether a bid is worth the work. Free to search. Pay only when you want researched help.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <LinkButton href="/opportunities" variant="primary">
                  Explore opportunities <ArrowRight className="h-4 w-4" aria-hidden />
                </LinkButton>
                <LinkButton href="/sample-intelligence-report">See a sample report</LinkButton>
              </div>

              <form action="/opportunities" className="mt-8 max-w-xl">
                <div className="card flex flex-col gap-2 p-2 sm:flex-row">
                  <label htmlFor="q" className="sr-only">
                    Search procurement opportunities
                  </label>
                  <div className="flex flex-1 items-center gap-2 px-2">
                    <Search className="h-4 w-4 shrink-0 text-ink-400" aria-hidden />
                    <input
                      id="q"
                      name="q"
                      placeholder="Wheelchairs, solar, ICT supply, cleaning…"
                      className="w-full border-0 bg-transparent py-2.5 text-[17.5px] placeholder:text-ink-300 focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <select name="country" aria-label="Country" className="input h-10 w-full sm:w-[150px]">
                      <option value="">All countries</option>
                      <option value="NG">Nigeria</option>
                      <option value="GH">Ghana</option>
                      <option value="KE">Kenya</option>
                      <option value="ZA">South Africa</option>
                    </select>
                    <button type="submit" className="btn-primary h-10 shrink-0">
                      Search
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-[15.5px] text-ink-400">
                  The original notice is always one click from every record. No account needed to search.
                </p>
              </form>
            </div>
            <div className="relative mx-auto w-full max-w-md">
              <div className="overflow-hidden rounded-2xl shadow-card">
                <Image
                  src="/images/hero.jpg"
                  alt="A business professional writing on paper at a desk"
                  width={1200}
                  height={801}
                  className="h-auto w-full object-cover"
                  priority
                />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <Card className="px-3 py-2.5">
                  <p className="text-[15px] font-medium uppercase tracking-[0.05em] text-ink-400">Published</p>
                  <p className="num text-[25px] font-semibold leading-none">{stats.total}</p>
                </Card>
                <Card className="px-3 py-2.5">
                  <p className="text-[15px] font-medium uppercase tracking-[0.05em] text-ink-400">Open now</p>
                  <p className="num text-[25px] font-semibold leading-none">{stats.open}</p>
                </Card>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-canvas py-10">
        <div className="container-page">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Published records" value={stats.total} hint="Every record the public list returns" />
            <Stat label="Open now" value={stats.open} hint="Deadline resolves to a future time" tone="ok" />
            <Stat label="Nigeria" value={stats.nigeria} hint="Buyer country is Nigeria" tone="brand" />
            <Stat
              label="Research complete"
              value={stats.researchComplete}
              hint="Passed every evidence step"
              tone={stats.researchComplete ? 'ok' : 'warn'}
            />
          </div>
          <p className="mt-3 text-[15.5px] leading-relaxed text-ink-400">
            Counted from the same list on every page. {stats.countries} countries and {stats.categories} categories are
            represented. {stats.verified} record(s) have a signed verification. Most records are listings only: the
            research status on each card tells you which.
          </p>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="container-page">
          <SectionHeading
            eyebrow="Newest"
            title="Recently published opportunities"
            description="Each record shows its buyer, place, deadline and how far the research has gone."
            action={<LinkButton href="/opportunities?sort=published">Browse all</LinkButton>}
          />
          <div className="grid gap-4 lg:grid-cols-3">
            {recent.map((o) => (
              <OpportunityCard key={o.id} opportunity={o} />
            ))}
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-canvas py-14">
        <div className="container-page">
          <SectionHeading
            eyebrow="Nigeria focus"
            title="Opportunities open to Nigerian suppliers"
            description="Nigeria comes first. We publish a Nigerian record only when the notice states the buyer, the deadline and the source. Coverage grows as sources are added."
            action={<LinkButton href="/opportunities?country=NG">See Nigerian opportunities</LinkButton>}
          />
          {nigeria.length ? (
            <div className="grid gap-4 lg:grid-cols-3">
              {nigeria.map((o) => (
                <OpportunityCard key={o.id} opportunity={o} />
              ))}
            </div>
          ) : (
            <Card className="p-6 text-[17px] text-ink-500">
              No Nigerian record is published right now. We do not invent one to fill this section.
            </Card>
          )}
          <p className="mt-3 text-[15.5px] text-ink-400">
            {stats.nigeria} Nigerian record(s) published. {stats.nigeriaWithState} of them state a Nigerian state.
          </p>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="container-page grid gap-8 lg:grid-cols-[1fr_1fr]">
          <div>
            <SectionHeading
              eyebrow="Closing soon"
              title="Deadlines in the next three weeks"
              description="Every deadline is shown with its own time zone."
            />
            <div className="space-y-3">
              {closingSoon.length ? (
                closingSoon.map((o) => <OpportunityCard key={o.id} opportunity={o} />)
              ) : (
                <Card className="p-5 text-[17px] text-ink-500">
                  {stats.open === 0
                    ? 'No published record has a deadline that resolves to the future right now.'
                    : 'No published record closes in the next three weeks.'}
                </Card>
              )}
            </div>
          </div>
          <div>
            <SectionHeading
              eyebrow="Browse by industry"
              title="Start from what you supply"
              description="Counts are taken from the published list."
            />
            <div className="grid grid-cols-2 gap-2">
              {categories.map(([category, count]) => (
                <Link
                  key={category}
                  href={`/opportunities?category=${encodeURIComponent(category)}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-line bg-white px-3 py-2.5 text-[16.5px] hover:border-secondary-100 hover:bg-secondary-50"
                >
                  <span className="truncate">{titleCase(category)}</span>
                  <span className="num shrink-0 rounded-full bg-canvas px-2 py-0.5 text-[15px] text-ink-500">{count}</span>
                </Link>
              ))}
            </div>
            <div className="mt-3">
              <Link href="/categories" className="link text-[16.5px]">
                All categories
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-canvas py-14">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[15px] font-semibold uppercase tracking-[0.12em] text-secondary">How it works</p>
            <h2 className="mt-2 text-[32.5px] font-semibold leading-tight sm:text-[40px]">From notice to decision</h2>
            <p className="mt-2 text-[17.5px] text-ink-500">Three steps, and you always see the source.</p>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <Card key={step.title} className="p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-white">
                  <step.icon className="h-4.5 w-4.5" aria-hidden />
                </div>
                <p className="mt-3 text-[15px] font-semibold uppercase tracking-[0.08em] text-ink-400">Step {index + 1}</p>
                <h3 className="mt-1 text-[20px] font-semibold text-ink">{step.title}</h3>
                <p className="mt-2 text-[16.5px] leading-relaxed text-ink-500">{step.body}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="container-page">
          <SectionHeading
            eyebrow="Verification"
            title="What our labels mean"
            description="A badge must describe a real database status. These do."
            action={<LinkButton href="/trust">How verification works</LinkButton>}
          />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {VERIFY.map((t) => (
              <Card key={t.title} className="p-5">
                <CheckCircle2 className="h-4 w-4 text-ok" aria-hidden />
                <p className="mt-2 text-[17.5px] font-semibold text-ink">{t.title}</p>
                <p className="mt-1 text-[16.5px] leading-relaxed text-ink-500">{t.body}</p>
              </Card>
            ))}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Card className="px-4 py-3">
              <p className="text-[15px] uppercase tracking-[0.05em] text-ink-400">Missing deadline</p>
              <p className="num text-[25px] font-semibold">{stats.missingDeadline}</p>
            </Card>
            <Card className="px-4 py-3">
              <p className="text-[15px] uppercase tracking-[0.05em] text-ink-400">Requirements not extracted</p>
              <p className="num text-[25px] font-semibold">{stats.requirementsNotExtracted}</p>
            </Card>
            <Card className="px-4 py-3">
              <p className="text-[15px] uppercase tracking-[0.05em] text-ink-400">Zone assumed from buyer country</p>
              <p className="num text-[25px] font-semibold">{stats.assumedZone}</p>
            </Card>
          </div>
          <p className="mt-3 text-[15.5px] text-ink-400">
            We publish these gaps because they matter to a bidder. A record with a gap is not hidden, and it is not
            labelled complete.
          </p>
        </div>
      </section>

      <section className="border-y border-line bg-canvas py-14">
        <div className="container-page grid items-center gap-8 lg:grid-cols-[0.9fr_1.1fr]">
          <div className="overflow-hidden rounded-2xl shadow-card">
            <Image
              src="/images/logistics.jpg"
              alt="Two business professionals reviewing documents at a table"
              width={1200}
              height={801}
              className="h-auto w-full object-cover"
            />
          </div>
          <div>
            <Badge tone="brand">The paid product</Badge>
            <h2 className="mt-3 text-[32.5px] font-semibold leading-tight sm:text-[40px]">
              A researched report on one opportunity.
            </h2>
            <p className="mt-3 text-[17.5px] leading-relaxed text-ink-500">
              Our notice reader opens the original notice and copies its facts into a structured report: the
              requirements, the mandatory documents, the submission route, the deadline and time zone, the eligibility
              questions, the risks and the clarification questions to send the buyer. Every report names its reviewer
              and the date the source was read.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <p className="num text-[32.5px] font-semibold leading-none">{money(report.price, report.currency)}</p>
              <span className="text-[16.5px] text-ink-400">one off, our own service fee</span>
            </div>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {report.features.map((f) => (
                <li key={f} className="flex gap-2 text-[16.5px] text-ink-700">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" aria-hidden />
                  {f}
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap gap-3">
              <LinkButton href="/sample-intelligence-report" variant="primary">
                <FileText className="h-4 w-4" aria-hidden /> See the full sample
              </LinkButton>
              <LinkButton href="/pricing">Compare products</LinkButton>
            </div>
            <p className="mt-3 text-[15.5px] leading-relaxed text-ink-400">
              We sell a report only when the record passes the research check. An incomplete record is labelled
              incomplete, not sold as a finished report.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="container-page grid gap-8 lg:grid-cols-2">
          <div>
            <SectionHeading
              eyebrow="Matching"
              title="See which notices fit your business"
              description="Save your products, services, coverage and certifications. Each notice then shows a fit score with the reasons written out."
            />
            <ul className="space-y-2.5">
              {[
                'The score compares your profile with the notice. It is not an eligibility decision.',
                'Reasons name the category, the products, the place and the documents still missing.',
                'Save a shortlist, set alerts, and open a workspace for each bid you pursue.',
              ].map((line) => (
                <li key={line} className="flex gap-2 text-[17px] leading-relaxed text-ink-700">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ok" aria-hidden />
                  {line}
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap gap-3">
              <LinkButton href="/register" variant="primary">
                Create a free account
              </LinkButton>
              <LinkButton href="/dashboard/profile">Build a supplier profile</LinkButton>
            </div>
          </div>
          <div>
            <SectionHeading
              eyebrow="Bid support"
              title="Help with the bid itself"
              description="When the report is not enough, a person can check compliance, review the response and prepare documents. Scope and price are agreed in writing before any payment."
            />
            <div className="space-y-2">
              {CATALOGUE.filter((p) => p.id.startsWith('bid_')).map((p) => (
                <Card key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div>
                    <p className="text-[17px] font-semibold">{p.name.replace('Bid support - ', 'Bid support · ')}</p>
                    <p className="text-[15.5px] text-ink-500">{p.description}</p>
                  </div>
                  <p className="num shrink-0 text-[17.5px] font-semibold">{money(p.price, p.currency)}</p>
                </Card>
              ))}
            </div>
            <div className="mt-4">
              <LinkButton href="/bid-support">Request a quotation</LinkButton>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-canvas py-14">
        <div className="container-page">
          <SectionHeading
            eyebrow="Pricing"
            title="Free to search. Pay only for extra work."
            description="Every paid item is our own service fee. It is never a tender fee paid to a buyer."
            action={<LinkButton href="/pricing">Full pricing</LinkButton>}
          />
          <div className="grid gap-4 md:grid-cols-3">
            {['free', 'intelligence_pack', 'pro'].map((id) => {
              const item = CATALOGUE.find((p) => p.id === id)!
              return (
                <Card key={id} className="flex flex-col p-5">
                  <p className="text-[16.5px] font-semibold text-ink-500">{item.name}</p>
                  <p className="num mt-1 text-[32.5px] font-semibold text-ink">
                    {item.price === 0 ? 'Free' : money(item.price, item.currency)}
                  </p>
                  <p className="text-[15px] text-ink-400">
                    {item.interval === 'month' ? 'per month' : item.price === 0 ? 'no card needed' : 'one off'}
                  </p>
                  <ul className="mt-3 flex-1 space-y-1.5">
                    {item.features.slice(0, 4).map((f) => (
                      <li key={f} className="flex gap-2 text-[15.5px] text-ink-500">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" aria-hidden />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <LinkButton
                    href={id === 'free' ? '/register' : id === 'intelligence_pack' ? '/sample-intelligence-report' : '/pricing'}
                    variant={id === 'pro' ? 'primary' : 'secondary'}
                    className="mt-4"
                  >
                    {id === 'free' ? 'Start free' : id === 'intelligence_pack' ? 'See the sample' : 'See what is included'}
                  </LinkButton>
                </Card>
              )
            })}
          </div>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="container-page grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <SectionHeading eyebrow="Questions" title="Before you sign up" />
            <p className="text-[17px] leading-relaxed text-ink-500">
              More answers are in the{' '}
              <Link href="/faq" className="link">
                FAQ
              </Link>{' '}
              and the{' '}
              <Link href="/trust" className="link">
                trust page
              </Link>
              .
            </p>
          </div>
          <div className="divide-y divide-line">
            {FAQ.map((item) => (
              <details key={item.q} className="group py-3">
                <summary className="cursor-pointer list-none text-[17.5px] font-semibold text-ink marker:hidden">
                  <span className="flex items-start justify-between gap-3">
                    {item.q}
                    <SlidersHorizontal className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-300 group-open:rotate-90" aria-hidden />
                  </span>
                </summary>
                <p className="mt-2 text-[16.5px] leading-relaxed text-ink-500">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="container-page py-14">
        <Card className="flex flex-wrap items-center justify-between gap-4 bg-secondary p-6 text-white sm:p-8">
          <div>
            <p className="text-[15px] font-semibold uppercase tracking-[0.1em] text-secondary-100">Ready when you are</p>
            <h2 className="mt-1 text-[27.5px] font-semibold sm:text-[32.5px]">Create a free account and keep a shortlist.</h2>
            <p className="mt-1 text-[16.5px] text-white/70">
              No card. The original notice stays free to read, with or without an account.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <LinkButton href="/register" variant="primary" className="!bg-white !text-secondary hover:!bg-secondary-50">
              Create free account <ArrowRight className="h-4 w-4" aria-hidden />
            </LinkButton>
            <Link href="/opportunities" className="btn text-white/80 hover:bg-white/10 hover:text-white">
              Browse opportunities
            </Link>
          </div>
        </Card>
      </section>
    </>
  )
}
