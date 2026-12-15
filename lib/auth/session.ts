/**
 * Session handling.
 *
 * With Supabase configured, sessions come from Supabase Auth. Without it this
 * local build uses a signed cookie so the product can be reviewed, and every
 * screen says the session is a preview. The cookie is signed and compared in
 * constant time; it is not a production identity provider.
 */

import { createHmac, createHash, timingSafeEqual, randomUUID } from 'node:crypto'
import { cookies } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { getUserOrgId } from '@/lib/data/supabase-userdata'

export const SESSION_COOKIE = 'ph_session'

export type Role = 'supplier_owner' | 'supplier_member' | 'staff_editor' | 'verification_reviewer' | 'finance_officer' | 'bid_specialist' | 'support' | 'administrator'

export interface Session {
  userId: string
  email: string
  name: string
  role: Role
  organisationId: string
  preview: boolean
}

function secret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET
  // In production a dedicated secret is required. Fail closed rather than
  // signing sessions with a shared or derived value.
  if (process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET is required in production. Set it in the deployment environment.')
  }
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return createHash('sha256').update('procurenow-session:' + process.env.SUPABASE_SERVICE_ROLE_KEY).digest('hex')
  }
  return process.env.PAYSTACK_WEBHOOK_SECRET || 'local-preview-secret-not-for-production'
}

function sign(payload: string) {
  return createHmac('sha256', secret()).update(payload).digest('base64url')
}

export function encodeSession(session: Session): string {
  const payload = Buffer.from(JSON.stringify(session)).toString('base64url')
  return `${payload}.${sign(payload)}`
}

export function decodeSession(value: string | undefined): Session | null {
  if (!value) return null
  const [payload, signature] = value.split('.')
  if (!payload || !signature) return null
  const expected = sign(payload)
  const a = Buffer.from(signature)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Session
  } catch {
    return null
  }
}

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

export function previewSession(email = 'owner@demo.procurenow.test'): Session {
  return {
    userId: randomUUID(),
    email,
    name: 'Demo Owner',
    role: 'supplier_owner',
    organisationId: 'org-demo',
    preview: true,
  }
}
