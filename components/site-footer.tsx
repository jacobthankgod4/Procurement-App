import Link from 'next/link'
import Image from 'next/image'

const COLUMNS: { title: string; links: [string, string][] }[] = [
  {
    title: 'Product',
    links: [
      ['/opportunities', 'Discover opportunities'],
      ['/categories', 'Browse by category'],
      ['/locations', 'Browse by location'],
      ['/how-it-works', 'How it works'],
      ['/pricing', 'Pricing'],
      ['/sample-intelligence-report', 'Sample intelligence report'],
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

const SOCIALS = [
  { href: 'https://x.com/procurenow', label: 'X' },
  { href: 'https://www.instagram.com/procurenow', label: 'Instagram' },
  { href: 'https://www.facebook.com/procurenow', label: 'Facebook' },
  { href: 'https://www.tiktok.com/@procurenow', label: 'TikTok' },
]

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line bg-white">
      <div className="container-page py-12">
        <div className="rounded-2xl bg-secondary px-6 py-8 text-white sm:px-10">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[15px] font-semibold uppercase tracking-[0.1em] text-secondary-100">Newsletter</p>
              <h3 className="mt-1 text-[25px] font-semibold leading-tight sm:text-[30px]">
                Be the first to know our latest updates, tips, and exclusive offers.
              </h3>
            </div>
            <form className="flex w-full max-w-md gap-2" action="/api/newsletter" method="post" id="newsletter-form">
              <input
                type="email"
                name="email"
                required
                placeholder="Enter your email"
                className="flex-1 rounded-lg border-0 bg-white px-4 py-2.5 text-[16.5px] text-ink placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-white/40"
              />
              <input type="hidden" name="consent" value="true" />
              <button type="submit" className="rounded-lg bg-white px-5 py-2.5 text-[16.5px] font-medium text-secondary hover:bg-secondary-50">
                Subscribe
              </button>
            </form>
          </div>
        </div>

        <div className="mt-10 grid gap-10 md:grid-cols-[1.4fr_repeat(3,1fr)]">
          <div>
            <div className="flex items-center">
              <Image src="/procurenow-logo.png" alt="ProcureNow" width={2158} height={436} className="h-9 w-auto" />
            </div>
            <p className="mt-3 max-w-xs text-[15.5px] leading-relaxed text-ink-500">
              Procurement intelligence, tender discovery and bid support for suppliers, contractors and consultants.
            </p>
            <p className="mt-4 max-w-sm text-[16.5px] leading-relaxed text-ink-400">
              ProcureNow is an independent service. It is not a government agency, procurement authority or tender
              board, and it does not control access to public tenders or influence any award.
            </p>
            <div className="mt-4 flex gap-3">
              {SOCIALS.map((s) => (
                <Link
                  key={s.label}
                  href={s.href}
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-line text-[15px] font-semibold text-ink-500 transition-colors hover:bg-canvas hover:text-ink"
                  aria-label={s.label}
                >
                  {s.label.charAt(0)}
                </Link>
              ))}
            </div>
          </div>
          {COLUMNS.map((column) => (
            <div key={column.title}>
              <p className="text-[16.5px] font-semibold uppercase tracking-[0.08em] text-ink-400">{column.title}</p>
              <ul className="mt-3 space-y-2">
                {column.links.map(([href, label]) => (
                  <li key={href}>
                    <Link href={href} className="text-[16.5px] text-ink-500 hover:text-ink">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-6 text-[16.5px] text-ink-400">
          <p>© {new Date().getFullYear()} ProcureNow. Prices are shown before payment and are not a promise of an award.</p>
          <p>Original public notices always stay reachable at their source.</p>
        </div>
      </div>
    </footer>
  )
}