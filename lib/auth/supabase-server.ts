/**
 * Supabase credential check.
 *
 * Used only when NEXT_PUBLIC_SUPABASE_URL and the anon key are set. It checks a
 * password with Supabase Auth and returns the user id. Session refresh is NOT
 * implemented in this build: the signed cookie lasts one hour, after which the
 * user signs in again. Full session management needs `@supabase/ssr` and its
 * middleware; that is a named remaining task, not a hidden one.
 */

import { createClient } from '@supabase/supabase-js'

export function supabaseConfigured() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
}

function client() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

function siteUrl(path: string) {
  const base = process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://procurementapp-nine.vercel.app'
  return base.replace(/\/$/, '') + path
}

export async function signIn(email: string, password: string): Promise<{ ok: boolean; userId?: string; reason?: string }> {
  if (!supabaseConfigured()) return { ok: false, reason: 'Supabase is not configured.' }
  const { data, error } = await client().auth.signInWithPassword({ email, password })
  if (error || !data.user) return { ok: false, reason: error?.message ?? 'Sign-in failed.' }
  return { ok: true, userId: data.user.id }
}

export async function requestPasswordReset(email: string): Promise<{ ok: boolean; reason?: string }> {
  if (!supabaseConfigured()) return { ok: false, reason: 'Supabase is not configured.' }
  const { error } = await client().auth.resetPasswordForEmail(email, {
    redirectTo: siteUrl('/reset-password'),
  })
  if (error) return { ok: false, reason: error.message }
  return { ok: true }
}

export async function signUp(email: string, password: string, name: string): Promise<{ ok: boolean; userId?: string; reason?: string; needsConfirmation?: boolean }> {
  if (!supabaseConfigured()) return { ok: false, reason: 'Supabase is not configured.' }
  const { data, error } = await client().auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
      emailRedirectTo: siteUrl('/login'),
    },
  })
  if (error) return { ok: false, reason: error.message }
  return { ok: true, userId: data.user?.id, needsConfirmation: !data.session }
}
