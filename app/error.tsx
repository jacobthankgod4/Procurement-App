'use client'

import { useEffect } from 'react'
import Link from 'next/link'

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="min-h-screen">
      <header className="border-b border-line bg-white">
        <div className="container-page flex h-16 items-center">
          <Link href="/" className="text-[16px] font-semibold text-ink">ProcureNow</Link>
        </div>
      </header>
      <div className="container-page max-w-2xl py-12">
        <h1 className="text-[24px] font-semibold text-ink">Something went wrong</h1>
        <p className="mt-2 text-[13.5px] leading-relaxed text-ink-500">
          An unexpected error occurred. You can try again, or return to the home page.
        </p>
        <div className="mt-6 flex gap-2">
          <button type="button" onClick={reset} className="btn-primary">
            Try again
          </button>
          <Link href="/" className="btn-secondary">
            Home
          </Link>
        </div>
      </div>
    </div>
  )
}
