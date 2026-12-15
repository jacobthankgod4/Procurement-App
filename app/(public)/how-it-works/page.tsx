import { FileSearch, FolderCheck, Search, ShieldCheck } from 'lucide-react'
import { Card, LinkButton, PageHeader } from '@/components/ui'
import { CHECKLIST } from '@/lib/domain/verification'

export const metadata = {
  title: 'How ProcureNow works for suppliers',
  description: 'Find published notices, read requirements, check your fit and prepare a compliant bid with optional human support.',
  alternates: { canonical: '/how-it-works' },
}

const STEPS = [
  {
    icon: Search,
    title: 'Find',
    body: 'Search published notices by keyword, category, buyer, place, type or closing date. Filters combine, and the result count is the real count.',
  },
  {
    icon: FileSearch,
    title: 'Understand',
    body: 'Each record shows the scope, the mandatory documents, the dates, the fees and the submission route. Every fact keeps its source.',
  },
  {
    icon: ShieldCheck,
    title: 'Check your fit',
    body: 'A match score explains itself: category, products, place, profile completeness and documents held. It never claims eligibility.',
  },
  {
    icon: FolderCheck,
    title: 'Prepare and submit',
    body: 'Build a checklist in a private workspace, collect the documents, and record what you sent and when. You submit; we do not.',
  },
]

export default function HowItWorksPage() {
  return (
    <div className="container-page py-10">
      <PageHeader
        eyebrow="How it works"
        title="From a public notice to a bid you can defend"
        description="Four steps, each one built to show what is known and what is still missing."
      />

      <div className="grid gap-4 md:grid-cols-2">
        {STEPS.map((step, index) => (
          <Card key={step.title} className="p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-700">
                <step.icon className="h-4 w-4" aria-hidden />
              </span>
              <h2 className="text-[19px] font-semibold">
                {index + 1}. {step.title}
              </h2>
            </div>
            <p className="mt-2.5 text-[17px] leading-relaxed text-ink-500">{step.body}</p>
          </Card>
        ))}
      </div>

      <section className="mt-10 grid gap-6 lg:grid-cols-2">
        <div>
          <h2 className="text-[21.5px] font-semibold">What a reviewer checks</h2>
          <p className="mt-1 text-[16.5px] text-ink-500">The same list every time, recorded against the record.</p>
          <ol className="mt-3 space-y-2">
            {CHECKLIST.map((item, index) => (
              <li key={item} className="flex gap-2.5 text-[16.5px] leading-relaxed text-ink-700">
                <span className="num text-ink-300">{String(index + 1).padStart(2, '0')}</span>
                {item}
              </li>
            ))}
          </ol>
        </div>
        <div className="space-y-4">
          <Card className="p-5">
            <h3 className="text-[17.5px] font-semibold">What we never do</h3>
            <ul className="mt-2 space-y-1.5 text-[16.5px] leading-relaxed text-ink-500">
              <li>Invent a deadline, a value, a contact or a requirement.</li>
              <li>Call an opportunity verified because it looks professional.</li>
              <li>Describe a match score as proof of eligibility.</li>
              <li>Prepare false references, experience or certificates.</li>
              <li>Promise a shortlist, an award or influence with a buyer.</li>
            </ul>
          </Card>
          <div className="flex gap-2">
            <LinkButton href="/opportunities" variant="primary">
              Explore opportunities
            </LinkButton>
            <LinkButton href="/pricing">See pricing</LinkButton>
          </div>
        </div>
      </section>
    </div>
  )
}
