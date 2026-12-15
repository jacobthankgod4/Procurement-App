/**
 * Session handling.
 *
 * With Supabase configured, sessions come from Supabase Auth. Without it this
 * local build uses a signed cookie so the product can be reviewed, and every
 * screen says the session is a preview. The cookie is signed and compared in
 * constant time; it is not a production identity provider.
 *
 * The cookie format and signing rules live in `session-token.ts` so they can be
 * tested on their own. This file adds the request-scoped helpers.
 */

import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { getUserOrgId } from '@/lib/data/supabase-userdata'
import {
  SESSION_COOKIE,
  decodeSession,
  encodeSession,
  previewSession,
  type Role,
  type Session,
} from './session-token'

export {
  SESSION_COOKIE,
  SessionConfigError,
  decodeSession,
  encodeSession,
  previewSession,
  sessionConfigured,
  type Role,
  type Session,
} from './session-token'

export const STAFF_ROLES: Role[] = ['staff_editor', 'verification_reviewer', 'finance_officer', 'bid_specialist', 'support', 'administrator']

export function isStaff(role: Role) {
  return STAFF_ROLES.includes(role)
}

export function canReview(role: Role) {
  return role === 'verification_reviewer' || role === 'administrator'
}

export function canManageMoney(role: Role) {
  return role === 'finance_officer' || role === 'administrator'
}

export async function getSession(): Promise<Session | null> {
  const jar = await cookies()
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (url && anon) {
    try {
      const supabase = createServerClient(url, anon, {
        cookies: {
          getAll() { return jar.getAll() },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => jar.set(name, value, options))
          },
        },
      })
      const { data } = await supabase.auth.getUser()
      const user = data?.user
      if (user) {
        // look up organisation id from profiles via service role is not available here;
        // fall back to the stored cookie value if it matches, else org-demo.
        const stored = decodeSession(jar.get(SESSION_COOKIE)?.value)
        let orgId = stored && stored.userId === user.id ? stored.organisationId : null
        if (!orgId || orgId === 'org-demo') {
          orgId = (await getUserOrgId(user.id)) ?? orgId ?? 'org-demo'
        }
        return {
          userId: user.id,
          email: user.email ?? '',
          name: (user.user_metadata?.full_name as string) || user.email?.split('@')[0] || 'User',
          role: 'supplier_owner',
          organisationId: orgId,
          preview: false,
        }
      }
    } catch {
      // fall through to cookie session
    }
  }
  return decodeSession(jar.get(SESSION_COOKIE)?.value)
}

export async function requireSession(): Promise<Session> {
  const session = await getSession()
  if (!session) throw new Error('AUTH_REQUIRED')
  return session
}
