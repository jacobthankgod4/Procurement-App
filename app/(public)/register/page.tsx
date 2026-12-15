import Image from 'next/image'
import Link from 'next/link'
import { Callout, Card } from '@/components/ui'
import { signUpAction } from '../auth-actions'
import { supabaseConfigured } from '@/lib/auth/supabase-server'
import { COUNTRY_ZONES } from '@/lib/domain/deadline'
import { safeInternalPath } from '@/lib/utils'

export const metadata = { title: 'Create a free account' }
export const dynamic = 'force-dynamic'

const COUNTRIES = [
  ['NG', 'Nigeria'], ['KE', 'Kenya'], ['GH', 'Ghana'], ['UG', 'Uganda'], ['TZ', 'Tanzania'],
  ['ZM', 'Zambia'], ['RW', 'Rwanda'], ['ZA', 'South Africa'], ['GB', 'United Kingdom'],
  ['US', 'United States'], ['AE', 'United Arab Emirates'], ['IN', 'India'],
].filter(([code]) => COUNTRY_ZONES[code] || true)

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ error?: string; next?: string }> }) {
  const params = await searchParams
  const next = safeInternalPath(params.next)
  const preview = !supabaseConfigured()

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      <div className="relative hidden lg:block">
        <Image
          src="/images/logistics.jpg"
          alt="Two business professionals shaking hands"
          fill
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-secondary/40" />
        <div className="absolute bottom-8 left-8 right-8 text-white">
          <p className="text-[15px] font-semibold uppercase tracking-[0.1em]">ProcureNow</p>
          <p className="mt-2 text-[27.5px] font-semibold leading-tight">Create a free account and keep a shortlist.</p>
        </div>
      </div>

      <div className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">
          <h1 className="text-[32.5px] font-semibold">Create a free account</h1>
          <p className="mt-1 text-[17px] text-ink-500">No card. You can search and save a shortlist straight away.</p>

          {params.error && (
            <div className="mt-4">
              <Callout tone="bad" title="Could not create the account">
                {params.error}
              </Callout>
            </div>
          )}
          {preview && (
            <div className="mt-4">
              <Callout tone="warn" title="Preview registration">
                Registration is not connected to a real account store right now, so you enter a preview workspace. Connect
                Supabase before inviting real customers.
              </Callout>
            </div>
          )}

          <Card className="mt-5 p-5">
            <form action={signUpAction} className="space-y-4">
              {next && <input type="hidden" name="next" value={next} />}
              <div>
                <label htmlFor="accountType" className="label">
                  I am registering as
                </label>
                <select id="accountType" name="accountType" required className="input" defaultValue="company">
                  <option value="company">A company or organisation</option>
                  <option value="individual">An individual consultant</option>
                </select>
              </div>
              <div>
                <label htmlFor="name" className="label">
                  Your name
                </label>
                <input id="name" name="name" required autoComplete="name" className="input" />
              </div>
              <div>
                <label htmlFor="company" className="label">
                  Company or organisation name (optional for individuals)
                </label>
                <input id="company" name="company" autoComplete="organization" className="input" />
              </div>
              <div>
                <label htmlFor="country" className="label">
                  Country
                </label>
                <select id="country" name="country" required className="input" defaultValue="NG">
                  {COUNTRIES.map(([code, name]) => (
                    <option key={code} value={code}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="email" className="label">
                  Email
                </label>
                <input id="email" name="email" type="email" required autoComplete="email" className="input" />
              </div>
              <div>
                <label htmlFor="password" className="label">
                  Password
                </label>
                <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="input" />
                <p className="field-hint">At least 8 characters.</p>
              </div>
              <label className="flex items-start gap-2 text-[15.5px] leading-relaxed text-ink-500">
                <input type="checkbox" name="terms" className="mt-0.5" required />
                <span>
                  I accept the <Link href="/terms" className="link">terms</Link> and the{' '}
                  <Link href="/privacy" className="link">privacy policy</Link>.
                </span>
              </label>
              <button type="submit" className="btn-primary w-full">
                Create account
              </button>
            </form>
          </Card>

          <p className="mt-4 text-[16.5px] text-ink-500">
            Already registered?{' '}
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
