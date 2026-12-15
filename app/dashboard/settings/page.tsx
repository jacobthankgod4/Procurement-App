import { Callout, Card, PageHeader } from '@/components/ui'
import { loadForOrg, listMembers } from '@/lib/data/store'
import { inviteMemberAction, saveSearchAction } from '../actions'
import { getSession } from '@/lib/auth/session'
import { brevoEmailConfigured, brevoSmsConfigured, brevoWhatsAppConfigured } from '@/lib/messaging/brevo'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Settings' }

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ invited?: string; mail?: string; error?: string }> }) {
  const params = await searchParams
  const session = await getSession()
  const store = await loadForOrg(session?.organisationId ?? 'org-demo')
  const members = await listMembers(session?.organisationId)

  return (
    <>
      <PageHeader title="Settings" description="Account, saved searches, alerts and data requests." />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h2 className="text-[19px] font-semibold">Account</h2>
          <p className="mt-2 text-[16.5px] text-ink-500">Email: {session?.email ?? 'Not signed in'}</p>
          <p className="text-[16.5px] text-ink-500">Role: {session?.role.replace(/_/g, ' ') ?? '—'}</p>
          <p className="mt-2 text-[15px] text-ink-400">
            {session?.preview
              ? 'Preview session. Sign in with a real account for full access.'
              : 'Signed in with Supabase credentials.'}
          </p>
          <div className="mt-3">
            <Callout tone="info" title="Data requests">
              To export or delete your data, write to the contact address. Deletion is performed by staff while a
              self-service export is not built.
            </Callout>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-[19px] font-semibold">Notification channels</h2>
          <ul className="mt-2 space-y-2 text-[16.5px] text-ink-500">
            <li>In-app: on</li>
            <li>Email: {brevoEmailConfigured() ? 'configured' : 'not configured'}</li>
            <li>SMS: {brevoSmsConfigured() ? 'configured (sender approval required by Brevo)' : 'not configured'}</li>
            <li>WhatsApp: {brevoWhatsAppConfigured() ? 'configured (approved templates required)' : 'not configured'}</li>
          </ul>
          <p className="mt-2 text-[15px] text-ink-400">
            A channel is never shown as on when its provider is missing. Opt-in is recorded per channel when the provider
            is configured.
          </p>
        </Card>
      </div>

      <Card className="mt-4 p-5">
        <h2 className="text-[19px] font-semibold">Team members</h2>
        <p className="mt-1 text-[15.5px] text-ink-500">Invite colleagues with a role. They accept by signing in with the invited email.</p>
        {params?.error && <div className="mt-3"><Callout tone="bad">{params.error}</Callout></div>}
        {params?.invited && (
          <div className="mt-3">
            <Callout tone={params.mail === 'sent' ? 'ok' : 'warn'}>
              {params.mail === 'sent'
                ? 'Invitation saved and the email was sent.'
                : 'Invitation saved, but the email was not sent. Brevo email is not configured, so tell the person to open /invite/accept after signing in.'}
            </Callout>
          </div>
        )}
        <ul className="mt-3 space-y-2">
          {members.map((m) => (
            <li key={m.email} className="flex items-center justify-between rounded-lg border border-line px-3 py-2 text-[16.5px]">
              <span>{m.email}</span>
              <span className="text-ink-400">{m.role.replace(/_/g, ' ')}{m.accepted ? ' · accepted' : ' · pending'}</span>
            </li>
          ))}
          {members.length === 0 && <li className="text-[16.5px] text-ink-500">No invitations yet.</li>}
        </ul>
        <form action={inviteMemberAction} className="mt-4 grid gap-3 sm:grid-cols-[1fr_160px_auto]">
          <div>
            <label htmlFor="email" className="label">Email</label>
            <input id="email" name="email" type="email" required className="input" placeholder="colleague@company.com" />
          </div>
          <div>
            <label htmlFor="role" className="label">Role</label>
            <select id="role" name="role" className="input">
              <option value="supplier_member">Member</option>
              <option value="supplier_owner">Owner</option>
              <option value="bid_specialist">Bid specialist</option>
            </select>
          </div>
          <div className="flex items-end">
            <button type="submit" className="btn-primary">Invite</button>
          </div>
        </form>
      </Card>

      <Card className="mt-4 p-5">
        <h2 className="text-[19px] font-semibold">Saved searches</h2>
        <p className="mt-1 text-[15.5px] text-ink-500">A saved search is the basis for an alert. Alerts stay in-app until an email provider is configured.</p>

        <ul className="mt-3 space-y-2">
          {store.searches.map((search) => (
            <li key={search.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line px-3 py-2">
              <div>
                <p className="text-[16.5px] font-medium">{search.name}</p>
                <p className="text-[16.5px] text-ink-400">
                  {search.query || 'no keyword'}
                  {search.category ? ` · ${search.category}` : ''}
                  {search.country ? ` · ${search.country}` : ''} · {search.frequency}
                </p>
              </div>
              <span className="text-[16.5px] text-ink-400">In-app only</span>
            </li>
          ))}
          {store.searches.length === 0 && <li className="text-[16.5px] text-ink-500">No saved search yet.</li>}
        </ul>

        <form action={saveSearchAction} className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <div>
            <label htmlFor="name" className="label">Name</label>
            <input id="name" name="name" required className="input" placeholder="Medical supply, Nigeria" />
          </div>
          <div>
            <label htmlFor="query" className="label">Keyword</label>
            <input id="query" name="query" className="input" placeholder="wheelchair" />
          </div>
          <div className="flex items-end">
            <button type="submit" className="btn-primary">Save search</button>
          </div>
        </form>
      </Card>
    </>
  )
}
