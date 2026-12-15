import Link from 'next/link'
import { CheckCircle2, Download, FileText } from 'lucide-react'
import { Badge, Callout, Card, LinkButton, PageHeader } from '@/components/ui'
import { CATALOGUE } from '@/lib/domain/pricing'
import { money } from '@/lib/utils'

export const metadata = {
  title: 'Sample Procurement Intelligence Report',
  description:
    'See the structure, depth and limits of the Procurement Intelligence Report before you buy one. The sample uses clearly labelled demo data. Notice-level reports from ₦4,900; full dossiers ₦9,900.'
}

const REPORT = CATALOGUE.find((p) => p.id === 'intelligence_pack')!

/**
 * This page shows the deliverable. Every value below is DEMO DATA and is
 * labelled as such: it must never be read as a real notice, buyer or price.
 */
const SAMPLE = {
  title: 'Supply of manual wheelchairs and walking aids',
  reference: 'DEMO-ITB-0001',
  buyer: 'Demo State Health Purchasing Agency (fictional)',
  country: 'Nigeria',
  state: 'Lagos',
  category: 'Medical equipment',
  type: 'Invitation to bid',
  published: '2 December 2026',
  closing: '28 December 2026, 10:00 WAT',
  checked: '12 December 2026',
  source: 'https://demo.procurenow.test/notice/DEMO-ITB-0001',
  summary:
    'The buyer wants 1,200 adult and paediatric manual wheelchairs, 400 walking frames, a two-year spare parts schedule and training for 20 technicians. The buyer will accept bids from registered companies that can show manufacturer authorisation for the offered brand.',
  requirements: [
    { text: 'Company registration certificate', kind: 'Document', status: 'Required — not yet held' },
    { text: 'Tax clearance for the last two years', kind: 'Document', status: 'Held' },
    { text: 'Manufacturer authorisation for the offered brand', kind: 'Document', status: 'Required — not yet held' },
    { text: 'Product registration for the exact offered model', kind: 'Eligibility', status: 'Confirm with the buyer' },
    { text: 'Two similar supply contracts in the last five years', kind: 'Experience', status: 'Held' },
    { text: 'Bid security of 2% of the bid price', kind: 'Financial', status: 'Prepare bank guarantee' },
  ],
  submission: [
    ['Channel', 'Two-envelope submission, in person'],
    ['Address', 'Demo Procurement Office, Block C, Ikeja, Lagos (fictional)'],
    ['Copies', 'One original and two copies, sealed and labelled'],
    ['Deadline', '28 December 2026, 10:00 WAT'],
    ['Clarifications', 'procurement@demo-agency.test, up to 7 days before closing'],
  ],
  eligibility: [
    { label: 'Potentially eligible', detail: 'The company is registered, pays tax and has two similar contracts.', tone: 'ok' as const },
    { label: 'Additional qualification needed', detail: 'Manufacturer authorisation for the offered brand is missing.', tone: 'warn' as const },
    { label: 'Confirm with the buyer', detail: 'The notice does not say whether a local service partner is required.', tone: 'info' as const },
  ],
  risks: [
    ['Delivery window', 'The notice gives 60 days from award. Check that stock can arrive in that time.'],
    ['Spare parts schedule', 'A two-year spares commitment carries a cost that is easy to leave out of the price.'],
    ['Model registration', 'The exact model must be registered. A similar model is not enough.'],
  ],
  questions: [
    'May a bidder offer two models, one adult and one paediatric, under one lot?',
    'Is a local service partner required for the training and warranty work?',
    'Will the buyer accept a bank guarantee from a non-Nigerian bank?',
  ],
  checklist: [
    ['Company registration certificate', 'Certified copy', 'Not started', 'High'],
    ['Tax clearance, two years', 'Certified copies', 'Held', 'Low'],
    ['Manufacturer authorisation', 'Letter on manufacturer letterhead', 'Not started', 'High'],
    ['Product registration', 'Registration certificate for the offered model', 'In progress', 'High'],
    ['Bid security', 'Bank guarantee, 2% of bid price', 'Not started', 'Medium'],
    ['Technical response', 'Delivery plan, spares plan, training plan', 'Not started', 'Medium'],
  ],
}

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-line pt-6">
      <h2 className="text-[22.5px] font-semibold leading-tight">{title}</h2>
      <div className="mt-3 text-[17px] leading-relaxed text-ink-700">{children}</div>
    </section>
  )
}

export default function SampleReportPage() {
  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="Sample report"
        title="See exactly what the report contains"
        description="This is the full structure of the Procurement Intelligence Report. Every value is demo data, marked as demo, so you can judge the deliverable before you pay."
        actions={
          <>
            <LinkButton href="/opportunities" variant="primary">
              Explore opportunities
            </LinkButton>
            <Badge tone="warn">Demo data</Badge>
          </>
        }
      />

      <div className="mb-5">
        <Callout tone="warn" title="This sample is demo data">
          The buyer, reference, prices and links below are fictional and use the reserved <span className="mono">.test</span>{' '}
          domain. They do not describe a real procurement. A paid report uses a real notice and states its source on every
          claim.
        </Callout>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <article className="space-y-6">
          <Card className="p-6">
            <p className="text-[15px] font-semibold uppercase tracking-[0.1em] text-ink-400">Procurement Intelligence Report</p>
            <h1 className="mt-2 text-[30px] font-semibold leading-tight sm:text-[35px]">{SAMPLE.title}</h1>
            <dl className="mt-4 grid gap-3 text-[16.5px] sm:grid-cols-2">
              {[
                ['Reference', SAMPLE.reference],
                ['Buyer', SAMPLE.buyer],
                ['Category', SAMPLE.category],
                ['Type', SAMPLE.type],
                ['Country', SAMPLE.country],
                ['State', SAMPLE.state],
                ['Published', SAMPLE.published],
                ['Closing', SAMPLE.closing],
                ['Last checked', SAMPLE.checked],
              ].map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[15px] font-medium uppercase tracking-[0.05em] text-ink-400">{k}</dt>
                  <dd className="mt-0.5 text-[17px]">{v}</dd>
                </div>
              ))}
              <div className="sm:col-span-2">
                <dt className="text-[15px] font-medium uppercase tracking-[0.05em] text-ink-400">Original source</dt>
                <dd className="mt-0.5 break-all text-[17px]">
                  <a href={SAMPLE.source} className="link" rel="noreferrer noopener" target="_blank">
                    {SAMPLE.source}
                  </a>
                </dd>
              </div>
            </dl>
          </Card>

          <Section id="summary" title="A. Executive summary">
            <p>{SAMPLE.summary}</p>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              <p className="rounded-lg bg-canvas px-3 py-2">
                <span className="font-semibold">Main deadline:</span> {SAMPLE.closing}
              </p>
              <p className="rounded-lg bg-canvas px-3 py-2">
                <span className="font-semibold">Supplier profile:</span> a registered medical supplier with manufacturer
                support and a spares plan.
              </p>
            </div>
          </Section>

          <Section id="requirements" title="B. Requirements breakdown">
            <div className="overflow-x-auto">
              <table className="table-base min-w-[520px]">
                <thead>
                  <tr>
                    <th>Requirement</th>
                    <th>Kind</th>
                    <th>Status in this sample</th>
                  </tr>
                </thead>
                <tbody>
                  {SAMPLE.requirements.map((r) => (
                    <tr key={r.text}>
                      <td>{r.text}</td>
                      <td className="text-[15.5px] text-ink-500">{r.kind}</td>
                      <td className="text-[15.5px]">{r.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mt-3 text-[15.5px] text-ink-400">
              Every line states the page of the notice it comes from in the real report. Where the notice is silent, the
              line says so.
            </p>
          </Section>

          <Section id="submission" title="C. Submission instructions">
            <dl className="grid gap-3 sm:grid-cols-2">
              {SAMPLE.submission.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[15px] font-medium uppercase tracking-[0.05em] text-ink-400">{k}</dt>
                  <dd className="mt-0.5">{v}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section id="eligibility" title="D. Eligibility assessment">
            <ul className="space-y-3">
              {SAMPLE.eligibility.map((e) => (
                <li key={e.label} className="flex flex-wrap items-start gap-2">
                  <Badge tone={e.tone}>{e.label}</Badge>
                  <span className="flex-1 text-[17px]">{e.detail}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-[15.5px] text-ink-400">
              The report names what must be confirmed. It does not promise that a bid will qualify or win.
            </p>
          </Section>

          <Section id="risks" title="E. Bid risks and ambiguities">
            <dl className="space-y-3">
              {SAMPLE.risks.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[16.5px] font-semibold">{k}</dt>
                  <dd className="text-[17px] text-ink-500">{v}</dd>
                </div>
              ))}
            </dl>
          </Section>

          <Section id="checklist" title="F. Bid preparation checklist">
            <div className="overflow-x-auto">
              <table className="table-base min-w-[620px]">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Evidence</th>
                    <th>Status</th>
                    <th>Risk</th>
                  </tr>
                </thead>
                <tbody>
                  {SAMPLE.checklist.map((row) => (
                    <tr key={row[0]}>
                      {row.map((cell, i) => (
                        <td key={i}>{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Section>

          <Section id="questions" title="G. Clarification questions">
            <ol className="list-decimal space-y-2 pl-5">
              {SAMPLE.questions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ol>
            <p className="mt-2 text-[15.5px] text-ink-400">The report asks. It does not invent the buyer&apos;s answer.</p>
          </Section>

          <Section id="quality" title="H. Research quality statement">
            <ul className="space-y-2">
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ok" aria-hidden />
                The original notice was opened and read on {SAMPLE.checked}.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ok" aria-hidden />
                The deadline and its time zone were copied from the notice.
              </li>
              <li className="flex gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-ok" aria-hidden />
                A named reviewer signed the record before release.
              </li>
            </ul>
            <p className="mt-3 text-[15.5px] text-ink-500">
              The sample report is demo data. A paid report carries the reviewer name, the review date, the evidence for
              each material claim, and a list of what could not be confirmed. It is not legal advice and it is not a
              guarantee of an award.
            </p>
          </Section>
        </article>

        <aside className="space-y-4">
          <Card className="p-4">
            <h2 className="text-[17.5px] font-semibold">The paid report</h2>
            <p className="num mt-2 text-[30px] font-semibold leading-none">{money(REPORT.price, REPORT.currency)}</p>
            <p className="mt-1 text-[15.5px] text-ink-400">One report, one opportunity.</p>
            <ul className="mt-3 space-y-1.5 text-[16.5px] text-ink-700">
              {REPORT.features.map((f) => (
                <li key={f} className="flex gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ok" aria-hidden />
                  {f}
                </li>
              ))}
            </ul>
            <div className="mt-4 space-y-2">
              <LinkButton href="/opportunities" variant="primary" className="w-full">
                Find a notice to report on
              </LinkButton>
              <Link href="/pricing" className="btn-secondary w-full">
                Compare products
              </Link>
            </div>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-400">
              This is ProcureNow&apos;s own service fee. It is not a tender fee. The original public notice stays free.
            </p>
          </Card>

          <Card className="p-4">
            <h2 className="flex items-center gap-2 text-[17.5px] font-semibold">
              <FileText className="h-4 w-4" aria-hidden /> Download
            </h2>
            <p className="mt-1 text-[15.5px] leading-relaxed text-ink-500">
              The paid report is delivered as a web page and a PDF. A printable PDF of this demo sample is not generated
              yet, so no download button is shown.
            </p>
            <p className="mt-2 flex items-center gap-1.5 text-[15px] text-ink-400">
              <Download className="h-3.5 w-3.5" aria-hidden /> PDF export is on the build list.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  )
}
