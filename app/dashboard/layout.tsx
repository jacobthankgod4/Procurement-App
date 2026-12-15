import Link from 'next/link'
import Image from 'next/image'
import { redirect } from 'next/navigation'
import { Bell, BookmarkCheck, Briefcase, CheckSquare, CreditCard, FolderOpen, LifeBuoy, LayoutDashboard, Settings, UserRound } from 'lucide-react'
import { Badge } from '@/components/ui'
import { getSession } from '@/lib/auth/session'
import { signOutAction } from '../(public)/auth-actions'

export const dynamic = 'force-dynamic'

const NAV: { href: string; label: string; icon: typeof LayoutDashboard }[] = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/dashboard/recommended', label: 'Recommended', icon: Briefcase },
  { href: '/dashboard/watchlist', label: 'Saved opportunities', icon: BookmarkCheck },
  { href: '/dashboard/workspace', label: 'Bid workspace', icon: FolderOpen },
  { href: '/dashboard/approvals', label: 'Approvals', icon: CheckSquare },
  { href: '/dashboard/support', label: 'Bid support', icon: LifeBuoy },
  { href: '/dashboard/notifications', label: 'Notifications', icon: Bell },
  { href: '/dashboard/billing', label: 'Billing', icon: CreditCard },
  { href: '/dashboard/profile', label: 'Business profile', icon: UserRound },
  { href: '/dashboard/settings', label: 'Settings', icon: Settings },
]

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  if (!session) redirect('/login')

  return (
    <div className="min-h-screen bg-canvas">
      <header className="sticky top-0 z-40 border-b border-line bg-white">
        <div className="container-page flex h-14 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/" className="flex shrink-0 items-center">
              <Image src="/procurenow-logo.png" alt="ProcureNow" width={2158} height={436} className="h-7 w-auto" />
            </Link>
            {session.preview ? (
              <Badge tone="warn" className="hidden sm:inline-flex">Preview session</Badge>
            ) : (
              <Badge tone="ok" className="hidden sm:inline-flex">Signed in</Badge>
            )}
            {session.role !== 'supplier_owner' && (
              <Badge tone="info" className="hidden sm:inline-flex">{session.role.replace(/_/g, ' ')}</Badge>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden text-[15.5px] text-ink-400 lg:inline">{session.email}</span>
            <Link href="/opportunities" className="btn-secondary btn-sm">
              Discover
            </Link>
            <form action={signOutAction}>
              <button type="submit" className="btn-ghost btn-sm">
                Sign out
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="container-page grid grid-cols-1 gap-6 py-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav aria-label="Dashboard" className="min-w-0 lg:sticky lg:top-20 lg:h-fit">
          <ul className="flex w-full gap-1 overflow-x-auto pb-2 lg:w-auto lg:flex-col lg:overflow-visible lg:pb-0">
            {NAV.map((item) => (
              <li key={item.href} className="shrink-0">
                <Link
                  href={item.href}
                  className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-[16.5px] font-medium text-ink-500 transition-colors hover:bg-white hover:text-ink"
                >
                  <item.icon className="h-4 w-4" aria-hidden />
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <main className="min-w-0">{children}</main>
      </div>
    </div>
  )
}
