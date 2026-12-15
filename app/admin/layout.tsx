import Link from 'next/link'
import Image from 'next/image'
import { redirect } from 'next/navigation'
import { Badge, Callout } from '@/components/ui'
import { canReview, getSession, isStaff } from '@/lib/auth/session'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Admin' }

const NAV: [string, string][] = [
  ['/admin', 'Overview'],
  ['/admin/opportunities', 'Opportunities'],
  ['/admin/data-quality', 'Data quality'],
  ['/admin/verification', 'Verification queue'],
  ['/admin/research-queue', 'Research queue'],
  ['/admin/sources', 'Source registry'],
  ['/admin/pricing', 'Pricing'],
  ['/admin/extract', 'AI extraction'],
  ['/admin/config', 'Configuration'],
]

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!isStaff(session.role) && !session.preview) redirect('/dashboard')

  return (
    <div className="min-h-screen bg-canvas">
      <header className="border-b border-line bg-white">
        <div className="container-page flex h-14 items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center">
              <Image src="/procurenow-logo.png" alt="ProcureNow" width={2158} height={436} className="h-7 w-auto" />
            </Link>
            <Badge tone="info">Admin</Badge>
            {session.preview && <Badge tone="warn">Preview staff view</Badge>}
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden text-[12.5px] text-ink-400 sm:inline">{session.email}</span>
            <Link href="/dashboard" className="btn-secondary btn-sm">Supplier view</Link>
          </div>
        </div>
        <nav aria-label="Admin sections" className="container-page flex gap-1 overflow-x-auto py-1.5">
          {NAV.map(([href, label]) => (
            <Link key={href} href={href} className="whitespace-nowrap rounded px-2 py-1 text-[12.5px] text-ink-500 hover:bg-canvas hover:text-ink">
              {label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="container-page py-6">
        {session.preview && (
          <div className="mb-4">
            <Callout tone="warn" title="Preview staff view">
              No staff account is configured, so permissions are not fully enforced here. Use a real staff account for
              the full permission model, and apply the row level security policies in the migrations.
            </Callout>
          </div>
        )}
        {children}
      </main>
    </div>
  )
}
