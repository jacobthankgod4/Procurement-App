import Image from 'next/image'
import Link from 'next/link'
import { Callout, Card } from '@/components/ui'
import { signInAction } from '../auth-actions'
import { supabaseConfigured } from '@/lib/auth/supabase-server'
import { safeInternalPath } from '@/lib/utils'

export const metadata = { title: 'Log in' }
export const dynamic = 'force-dynamic'

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string; next?: string }> }) {
  const params = await searchParams
  const next = safeInternalPath(params.next)
  const preview = !supabaseConfigured()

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
          <p className="mt-2 text-[27.5px] font-semibold leading-tight">Find procurement opportunities you can bid on.</p>
        </div>
      </div>

      <div className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">
          <h1 className="text-[32.5px] font-semibold">Log in</h1>
          <p className="mt-1 text-[17px] text-ink-500">Your saved opportunities, alerts and bid workspaces.</p>

          {params.notice && (
            <div className="mt-4">
              <Callout tone="info">{params.notice}</Callout>
            </div>
          )}
          {params.error && (
            <div className="mt-4">
              <Callout tone="bad" title="Could not sign you in">
                {params.error}
              </Callout>
            </div>
          )}
          {preview && (
            <div className="mt-4">
              <Callout tone="warn" title="Preview sign-in">
                Sign-in is not connected to a password check right now. Any email and an 8-character password opens a
                preview workspace. Connect Supabase for real accounts.
              </Callout>
            </div>
          )}

          <Card className="mt-5 p-5">
            <form action={signInAction} className="space-y-4">
              {next && <input type="hidden" name="next" value={next} />}
              <div>
                <label htmlFor="email" className="label">
                  Email
                </label>
                <input id="email" name="email" type="email" autoComplete="email" required className="input" placeholder="you@company.com" />
              </div>
              <div>
                <label htmlFor="password" className="label">
                  Password
                </label>
                <input id="password" name="password" type="password" autoComplete="current-password" required minLength={8} className="input" />
              </div>
              <div className="text-right">
                <Link href="/forgot-password" className="link text-[15.5px]">
                  Forgot password?
                </Link>
              </div>
              <button type="submit" className="btn-primary w-full">
                Log in
              </button>
            </form>
          </Card>

          <p className="mt-4 text-[16.5px] text-ink-500">
            No account?{' '}
            <Link href={next ? '/register?next=' + encodeURIComponent(next) : '/register'} className="link">
              Create a free one
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  )
}
