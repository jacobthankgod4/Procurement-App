import Link from 'next/link'
import { Callout, Card } from '@/components/ui'
import { signInAction } from '../auth-actions'
import { supabaseConfigured } from '@/lib/auth/supabase-server'

export const metadata = { title: 'Log in' }
export const dynamic = 'force-dynamic'

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string; notice?: string }> }) {
  const params = await searchParams
  const preview = !supabaseConfigured()

  return (
    <div className="container-page flex max-w-md flex-col py-12">
      <h1 className="text-[26px] font-semibold">Log in</h1>
      <p className="mt-1 text-[13.5px] text-ink-500">Your saved opportunities, alerts and bid workspaces.</p>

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
          <button type="submit" className="btn-primary w-full">
            Log in
          </button>
        </form>
      </Card>

      <p className="mt-4 text-[13px] text-ink-500">
        No account?{' '}
        <Link href="/register" className="link">
          Create a free one
        </Link>
        .
      </p>
    </div>
  )
}
