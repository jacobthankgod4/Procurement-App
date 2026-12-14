import Link from 'next/link'
import { Callout, Card, Empty, PageHeader } from '@/components/ui'
import { getSession } from '@/lib/auth/session'
import { pendingInvitationsRemote } from '@/lib/data/supabase-userdata'
import { acceptInvitationAction } from '../actions'

export const dynamic = 'force-dynamic'
export const metadata = { title: 'Accept invitation' }

export default async function AcceptInvitationPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams
  const session = await getSession()

  return (
    <div className="container-page max-w-2xl py-12">
      <PageHeader
        eyebrow="Team"
        title="Accept an invitation"
        description="An invitation belongs to one email address. Sign in with the address that received the email."
      />

      {params.error && <div className="mb-4"><Callout tone="bad">{params.error}</Callout></div>}

      {!session ? (
        <Card className="p-5">
          <p className="text-[13.5px] text-ink-500">Sign in first. Then open this page again.</p>
          <div className="mt-3 flex gap-2">
            <Link href="/login" className="btn-primary btn-sm">Log in</Link>
            <Link href="/register" className="btn-secondary btn-sm">Create account</Link>
          </div>
        </Card>
      ) : (
        <InvitationList email={session.email} />
      )}
    </div>
  )
}

async function InvitationList({ email }: { email: string }) {
  const invitations = await pendingInvitationsRemote(email)
  if (!invitations.length) {
    return (
      <Empty title="No open invitation for this address" action={<Link href="/dashboard" className="btn-secondary">Go to dashboard</Link>}>
        The invitation may have expired, or it was sent to another address. Ask the team owner to invite {email} again.
      </Empty>
    )
  }
  return (
    <div className="space-y-3">
      {invitations.map((invite) => (
        <Card key={invite.organisationId} className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div>
            <p className="text-[14px] font-medium">{invite.organisationName}</p>
            <p className="text-[12.5px] text-ink-400">Role: {invite.role.replace(/_/g, ' ')}</p>
          </div>
          <form action={acceptInvitationAction}>
            <button type="submit" className="btn-primary btn-sm">Join team</button>
          </form>
        </Card>
      ))}
      <p className="text-[12.5px] text-ink-500">
        Joining moves your profile to this team. Ask the owner first if you also keep your own account.
      </p>
    </div>
  )
}
