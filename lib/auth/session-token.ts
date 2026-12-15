/**
 * Signed session cookie: pure functions, no Next.js or Supabase imports.
 *
 * Kept separate from `session.ts` so the signing rules can be unit tested
 * without a request context. `session.ts` re-exports everything here.
 *
 * In production a dedicated `SESSION_SECRET` is required to sign cookies.
 * When it is missing the signer fails closed (never falls back to a shared or
 * public value). `sessionConfigured()` lets the sign-in action report a clear
 * message instead of throwing an unhandled 500.
 */

import { createHmac, createHash, timingSafeEqual, randomUUID } from 'node:crypto'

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

/** Thrown when a cookie must be signed but production has no SESSION_SECRET. */
export class SessionConfigError extends Error {
  constructor() {
    super('SESSION_SECRET is required in production: cannot sign a session cookie without it.')
    this.name = 'SessionConfigError'
  }
}

/**
 * The key used to sign session cookies, or null when this environment cannot
 * sign safely (production without SESSION_SECRET).
 */
export function sessionSigningSecret(): string | null {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET
  // In production a dedicated secret is required. Fail closed rather than
  // signing sessions with a shared or derived value.
  if (process.env.NODE_ENV === 'production') return null
  if (process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return createHash('sha256').update('procurenow-session:' + process.env.SUPABASE_SERVICE_ROLE_KEY).digest('hex')
  }
  return process.env.PAYSTACK_WEBHOOK_SECRET || 'local-preview-secret-not-for-production'
}

/** True when this environment has what it needs to create a signed session. */
export function sessionConfigured(): boolean {
  return sessionSigningSecret() !== null
}

function sign(payload: string) {
  const secret = sessionSigningSecret()
  if (!secret) throw new SessionConfigError()
  return createHmac('sha256', secret).update(payload).digest('base64url')
}

export function encodeSession(session: Session): string {
  const payload = Buffer.from(JSON.stringify(session)).toString('base64url')
  return `${payload}.${sign(payload)}`
}

export function decodeSession(value: string | undefined): Session | null {
  if (!value) return null
  const [payload, signature] = value.split('.')
  if (!payload || !signature) return null
  let expected: string
  try {
    expected = sign(payload)
  } catch (error) {
    // A cookie cannot be verified without a signing key. Treat the visitor as
    // signed out; never let a misconfigured environment crash page rendering.
    if (error instanceof SessionConfigError) return null
    throw error
  }
  const a = Buffer.from(signature)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  try {
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Session
  } catch {
    return null
  }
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
