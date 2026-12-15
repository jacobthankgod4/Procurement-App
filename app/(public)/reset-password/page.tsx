'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@supabase/supabase-js'
import { Callout, Card } from '@/components/ui'

function browserClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } },
  )
}

export default function ResetPasswordPage() {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [hasSession, setHasSession] = useState(false)

  useEffect(() => {
    const supabase = browserClient()
    // Supabase parses the hash fragment and establishes a session automatically.
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setHasSession(true)
        setReady(true)
      }
    })
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        setHasSession(true)
      }
      setReady(true)
    })
    return () => {
      sub.subscription.unsubscribe()
    }
  }, [])

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      const supabase = browserClient()
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) {
        setError(updateError.message)
        return
      }
      setNotice('Your password has been updated. You can now log in.')
      setTimeout(() => router.push('/login?notice=' + encodeURIComponent('Password updated. Please log in.')), 1200)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <Image
          src="/images/hero.jpg"
          alt="A business professional at work"
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-secondary/40" />
        <div className="absolute bottom-8 left-8 right-8 text-white">
          <p className="text-[15px] font-semibold uppercase tracking-[0.1em]">ProcureNow</p>
          <p className="mt-2 text-[27.5px] font-semibold leading-tight">Choose a new password.</p>
        </div>
      </div>

      <div className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">
          <h1 className="text-[32.5px] font-semibold">Reset password</h1>
          <p className="mt-1 text-[17px] text-ink-500">Enter your new password below.</p>

          {!ready && (
            <div className="mt-4">
              <Callout tone="info">Checking your reset link…</Callout>
            </div>
          )}
          {ready && !hasSession && (
            <div className="mt-4">
              <Callout tone="bad" title="Reset link not valid">
                This reset link is missing or has expired. Request a new one from the forgot password page.
              </Callout>
            </div>
          )}
          {notice && (
            <div className="mt-4">
              <Callout tone="info">{notice}</Callout>
            </div>
          )}
          {error && (
            <div className="mt-4">
              <Callout tone="bad" title="Could not update password">
                {error}
              </Callout>
            </div>
          )}

          {ready && hasSession && (
            <Card className="mt-5 p-5">
              <form onSubmit={onSubmit} className="space-y-4">
                <div>
                  <label htmlFor="password" className="label">
                    New password
                  </label>
                  <input
                    id="password"
                    type="password"
                    autoComplete="new-password"
                    required
                    minLength={8}
                    className="input"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <p className="field-hint">At least 8 characters.</p>
                </div>
                <button type="submit" className="btn-primary w-full" disabled={submitting}>
                  {submitting ? 'Updating…' : 'Update password'}
                </button>
              </form>
            </Card>
          )}

          <p className="mt-4 text-[16.5px] text-ink-500">
            Back to{' '}
            <Link href="/login" className="link">
              Log in
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  )
}
