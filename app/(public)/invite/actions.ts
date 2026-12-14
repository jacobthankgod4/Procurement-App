'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'
import { acceptInvitationRemote } from '@/lib/data/supabase-userdata'

export async function acceptInvitationAction() {
  const session = await getSession()
  if (!session) redirect('/login')
  const result = await acceptInvitationRemote(session.userId, session.email)
  if (!result.ok) {
    redirect('/invite/accept?error=' + encodeURIComponent(result.reason ?? 'The invitation could not be accepted.'))
  }
  revalidatePath('/dashboard')
  redirect('/dashboard?joined=1')
}
