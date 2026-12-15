import { Callout, Card, PageHeader } from '@/components/ui'

export const metadata = { title: 'Contact' }

export default function ContactPage() {
  return (
    <div className="container-page max-w-3xl py-10">
      <PageHeader
        eyebrow="Contact"
        title="Talk to a person"
        description="Questions about a notice, a paid service or your account. We answer in the order received."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[17.5px] font-semibold">General enquiries</h2>
          <p className="mt-1 text-[16.5px] leading-relaxed text-ink-500">
            Write to <span className="mono text-[15.5px]">procurenow.ng@gmail.com</span>. We answer in the order
            received.
          </p>
        </Card>
        <Card className="p-5">
          <h2 className="text-[17.5px] font-semibold">Report a suspicious notice</h2>
          <p className="mt-1 text-[16.5px] leading-relaxed text-ink-500">
            Send the link and what looked wrong. Payment requests to a personal account are treated as urgent.
          </p>
        </Card>
      </div>
      <div className="mt-5">
        <Callout tone="info" title="How to reach us">
          Email is the fastest route. For a notice that looks suspicious, put "Urgent" in the subject and include the
          link. We answer in the order received.
        </Callout>
      </div>
    </div>
  )
}
