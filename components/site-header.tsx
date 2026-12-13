import Link from 'next/link'
import { getSession } from '@/lib/auth/session'

const LINKS: [string, string][] = [
  ['/opportunities', 'Discover'],
  ['/categories', 'Categories'],
  ['/how-it-works', 'How it works'],
  ['/pricing', 'Pricing'],
  ['/bid-support', 'Bid support'],
  ['/learn', 'Learning centre'],
]

export async function SiteHeader() {
  const session = await getSession()
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5" aria-label="ProcureNow home">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink text-[13px] font-bold text-white">PN</span>
          <span className="text-[15px] font-semibold tracking-tight">ProcureNow</span>
          <span className="hidden rounded-full border border-line px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-ink-400 sm:inline">
            Global
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="rounded-lg px-2.5 py-2 text-[13.5px] font-medium text-ink-500 transition-colors hover:bg-canvas hover:text-ink">
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {session ? (
            <Link href="/dashboard" className="btn-primary btn-sm">
              Dashboard
            </Link>
          ) : (
            <>
              <Link href="/login" className="btn-ghost btn-sm">
                Log in
              </Link>
              <Link href="/register" className="btn-primary btn-sm">
                Create free account
              </Link>
            </>
          )}
        </div>
      </div>

      <nav aria-label="Sections" className="border-t border-line lg:hidden">
        <div className="container-page flex gap-1 overflow-x-auto py-1.5">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap rounded px-2 py-1 text-[12.5px] text-ink-500 hover:bg-canvas">
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  )
}
