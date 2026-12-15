import Link from 'next/link'
import Image from 'next/image'
import { Bell } from 'lucide-react'
import { getSession } from '@/lib/auth/session'
import { notifications } from '@/lib/data/store'

const LINKS: [string, string][] = [
  ['/opportunities', 'Discover'],
  ['/categories', 'Categories'],
  ['/how-it-works', 'How it works'],
  ['/pricing', 'Pricing'],
  ['/sample-intelligence-report', 'Sample report'],
  ['/bid-support', 'Bid support'],
  ['/learn', 'Learning centre'],
]

export async function SiteHeader() {
  const session = await getSession()
  const unread = session
    ? (await notifications(session.organisationId)).filter((n) => !n.read).length
    : 0
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="container-page flex h-20 items-center justify-between gap-4">
        <Link href="/" className="flex items-center" aria-label="ProcureNow home">
          <Image src="/procurenow-logo.png" alt="ProcureNow" width={2158} height={436} className="h-9 w-[179px] max-w-none" priority />
        </Link>

        <form action="/opportunities" method="get" className="hidden items-center xl:flex">
          <input
            name="q"
            placeholder="Search opportunities…"
            className="w-44 rounded-lg border border-line bg-canvas px-3 py-1.5 text-[16.5px] text-ink placeholder:text-ink-400 focus:w-64 focus:outline-none focus:ring-1 focus:ring-secondary"
            aria-label="Search opportunities"
          />
        </form>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {LINKS.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="whitespace-nowrap rounded-lg px-2.5 py-2 text-[16.5px] font-medium text-ink-500 transition-colors hover:bg-canvas hover:text-ink"
            >
              {label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {session ? (
            <>
              <Link href="/dashboard/notifications" className="relative rounded-lg p-2 text-ink-500 hover:bg-canvas hover:text-ink" aria-label="Notifications">
                <Bell className="h-4 w-4" aria-hidden />
                {unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-bad px-1 text-[12.5px] font-semibold text-white">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Link>
              <Link href="/dashboard" className="btn-primary btn-sm">
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link href="/login" className="hidden text-[17px] font-medium text-ink-500 hover:text-ink sm:inline">
                Log in
              </Link>
              <Link href="/register" className="btn-primary btn-sm whitespace-nowrap">
                Get started
              </Link>
            </>
          )}
        </div>
      </div>

      <nav aria-label="Sections" className="border-t border-line lg:hidden">
        <div className="container-page flex gap-1 overflow-x-auto py-1.5">
          {LINKS.map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap rounded px-2 py-1 text-[15.5px] text-ink-500 hover:bg-canvas">
              {label}
            </Link>
          ))}
        </div>
      </nav>
    </header>
  )
}