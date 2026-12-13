import Link from 'next/link'
import { SiteHeader } from '@/components/site-header'

export default function NotFound() {
  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="container-page max-w-2xl py-12">
        <h1 className="text-[24px] font-semibold text-ink">Page not found</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
          That page does not exist. Check the address, or return to the home page.
        </p>
        <div className="mt-6">
          <Link href="/" className="btn-primary">
            Home
          </Link>
        </div>
      </div>
    </div>
  )
}
