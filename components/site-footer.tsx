import Link from 'next/link'

const COLUMNS: { title: string; links: [string, string][] }[] = [
  {
    title: 'Product',
    links: [
      ['/opportunities', 'Discover opportunities'],
      ['/categories', 'Browse by category'],
      ['/locations', 'Browse by location'],
      ['/how-it-works', 'How it works'],
      ['/pricing', 'Pricing'],
      ['/bid-support', 'Bid support'],
    ],
  },
  {
    title: 'Company',
    links: [
      ['/about', 'About'],
      ['/contact', 'Contact'],
      ['/learn', 'Learning centre'],
      ['/faq', 'Questions'],
      ['/trust', 'Trust and verification'],
    ],
  },
  {
    title: 'Legal',
    links: [
      ['/privacy', 'Privacy'],
      ['/terms', 'Terms of service'],
      ['/refunds', 'Refund policy'],
      ['/disclaimer', 'Disclaimer'],
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-white">
      <div className="container-page py-12">
        <div className="grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-[13px] font-bold text-white">PN</span>
              <span className="text-[15px] font-semibold">ProcureNow</span>
            </div>
            <p className="mt-3 max-w-xs text-[12.5px] leading-relaxed text-ink-500">
              Procurement intelligence, tender discovery and bid support for suppliers, contractors and consultants.
            </p>
            <p className="mt-4 max-w-sm text-[11.5px] leading-relaxed text-ink-400">
              ProcureNow is an independent service. It is not a government agency, procurement authority or tender
              board, and it does not control access to public tenders or influence any award.
            </p>
          </div>
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-ink-400">{column.title}</p>
              <ul className="mt-3 space-y-2">
                {column.links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="text-[13px] text-ink-500 hover:text-ink">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-[11.5px] text-ink-400">
          <p>© {new Date().getFullYear()} ProcureNow. Prices are shown before payment and are not a promise of an award.</p>
          <p>Original public notices always stay reachable at their source.</p>
        </div>
      </div>
    </footer>
  )
}
