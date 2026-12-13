/**
 * Session handling.
 *
 * With Supabase configured, sessions come from Supabase Auth. Without it this
 * local build uses a signed cookie so the product can be reviewed, and every
 * screen says the session is a preview. The cookie is signed and compared in
 * constant time; it is not a production identity provider.
 */

import { createHmac, timingSafeEqual, randomUUID } from 'node:crypto'
import { cookies } from 'next/headers'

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
  return process.env.SESSION_SECRET || process.env.PAYSTACK_WEBHOOK_SECRET || 'local-preview-secret-not-for-production'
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
