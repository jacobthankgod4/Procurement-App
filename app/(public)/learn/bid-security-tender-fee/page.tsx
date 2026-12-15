import { ProsePage } from '@/components/prose-page'

export const metadata = {
  title: 'Bid security and tender fee: what they mean in Nigeria',
  description: 'Plain-language explanation of bid security and tender fees in procurement, with cautions.',
  alternates: { canonical: '/learn/bid-security-tender-fee' },
}

export default function BidSecurityTenderFeePage() {
  return (
    <ProsePage
      eyebrow="Supplier guide"
      title="Bid security and tender fee: what they mean"
      intro="These two terms appear often in procurement notices. They are different things and carry different risks."
      sections={[
        {
          heading: 'Tender fee',
          body: [
            'A tender fee is a charge to obtain the bidding document or to participate. It is usually stated in the notice or bidding document.',
            'Pay only through the official channels named in the notice. Do not pay fees into personal accounts.',
          ],
        },
        {
          heading: 'Bid security',
          body: [
            'Bid security (sometimes called a bid bond) is a guarantee that you will sign the contract if you win. It protects the buyer if a winning bidder withdraws.',
            'It ties up cash or a bank guarantee for a period. Read the clause early so you can arrange it in time.',
          ],
        },
        {
          heading: 'Performance security',
          body: [
            'Performance security is usually required after award, not at bidding. It guarantees that you will perform the contract.',
            'Check the amount, the form (cash, bank guarantee, insurance bond) and the release conditions.',
          ],
        },
        {
          heading: 'Practical checks',
          body: ['Before paying anything, confirm these points against the notice and bidding document.'],
          list: [
            'The exact amount and currency.',
            'The named payee and account.',
            'The deadline and submission route.',
            'Whether the security is refundable and when.',
          ],
        },
      ]}
      updated="December 2026"
    />
  )
}
