import Image from 'next/image'
import Link from 'next/link'
import { Callout, Card } from '@/components/ui'
import { requestPasswordResetAction } from '../auth-actions'
import { supabaseConfigured } from '@/lib/auth/supabase-server'
import { safeInternalPath } from '@/lib/utils'

export const metadata = { title: 'Forgot password' }
export const dynamic = 'force-dynamic'

export default async function ForgotPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string; next?: string }> }) {
  const params = await searchParams
  const next = safeInternalPath(params.next)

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
          <p className="mt-2 text-[27.5px] font-semibold leading-tight">Reset your password.</p>
        </div>
      </div>

      <div className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">
          <h1 className="text-[32.5px] font-semibold">Forgot password</h1>
          <p className="mt-1 text-[17px] text-ink-500">Enter your email and we will send a link to reset it.</p>

          {params.notice && (
            <div className="mt-4">
              <Callout tone="info">{params.notice}</Callout>
            </div>
          )}
          {params.error && (
            <div className="mt-4">
              <Callout tone="bad" title="Could not send the reset email">
                {params.error}
              </Callout>
            </div>
          )}

          <Card className="mt-5 p-5">
            <form action={requestPasswordResetAction} className="space-y-4">
              {next && <input type="hidden" name="next" value={next} />}
              <div>
                <label htmlFor="email" className="label">
                  Email
                </label>
                <input id="email" name="email" type="email" autoComplete="email" required className="input" placeholder="you@company.com" />
              </div>
              <button type="submit" className="btn-primary w-full">
                Send reset link
              </button>
            </form>
          </Card>

          <p className="mt-4 text-[16.5px] text-ink-500">
            Remembered it?{' '}
            <Link href={next ? '/login?next=' + encodeURIComponent(next) : '/login'} className="link">
              Log in
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  )
}
