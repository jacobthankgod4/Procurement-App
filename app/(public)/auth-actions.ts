'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { SESSION_COOKIE, encodeSession, previewSession, sessionConfigured, type Session } from '@/lib/auth/session'
import { requestPasswordReset, signIn, signUp, supabaseConfigured } from '@/lib/auth/supabase-server'
import { ensureOrganisationForUser } from '@/lib/data/supabase-userdata'
import { sendEmail } from '@/lib/messaging/brevo'
import { safeInternalPath } from '@/lib/utils'

const credentials = z.object({
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(8, 'Use at least 8 characters.'),
})

const registration = credentials.extend({
  name: z.string().min(2, 'Enter your name.'),
  company: z.string().optional().default(''),
  country: z.string().min(2, 'Choose a country.'),
  accountType: z.enum(['individual', 'company']).default('company'),
  terms: z.literal('on', { errorMap: () => ({ message: 'Please accept the terms.' }) }),
})

const UNAVAILABLE = 'Sign-in is temporarily unavailable. Please try again shortly.'

/**
 * A server action that throws returns an opaque HTTP 500 to the browser.
 * Anything that can fail for an environmental reason (missing signing secret,
 * an auth provider timeout, a cookie that cannot be written) is caught in the
 * action and turned into a readable message on the form instead.
 */
async function writeSession(session: Session) {
  const jar = await cookies()
  jar.set(SESSION_COOKIE, encodeSession(session), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 8,
  })
}

export async function signInAction(formData: FormData) {
  // Where to go after a successful sign-in (for example, back to checkout with
  // the chosen notice). Only a path on this site is accepted.
  const next = safeInternalPath(formData.get('next'))
  const keep = next ? '&next=' + encodeURIComponent(next) : ''
  const parsed = credentials.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  })
  if (!parsed.success) {
    redirect('/login?error=' + encodeURIComponent(parsed.error.issues[0].message) + keep)
  }

  let failure: string | null = null
  if (supabaseConfigured()) {
    if (!sessionConfigured()) {
      // The signer fails closed in production without SESSION_SECRET. Say so
      // here and in the server log rather than crashing the request.
      console.error('[auth] sign-in unavailable: SESSION_SECRET is not set in this environment')
      redirect('/login?error=' + encodeURIComponent(UNAVAILABLE) + keep)
    }
    try {
      const result = await signIn(parsed.data.email, parsed.data.password)
      if (!result.ok) {
        failure = result.reason ?? 'Sign-in failed.'
      } else {
        const userId = result.userId ?? 'supabase-user'
        const orgId = (await ensureOrganisationForUser(userId, parsed.data.email, parsed.data.email.split('@')[0], parsed.data.email.split('@')[0], '')) ?? 'org-demo'
        await writeSession({
          userId,
          email: parsed.data.email,
          name: parsed.data.email.split('@')[0],
          role: 'supplier_owner',
          organisationId: orgId,
          preview: false,
        })
      }
    } catch (error) {
      console.error('[auth] sign-in failed while creating the session', error)
      failure = UNAVAILABLE
    }
  } else {
    /* Preview build: no password is checked, and the UI says so before you type. */
    await writeSession({ ...previewSession(parsed.data.email), preview: true })
  }
  if (failure) redirect('/login?error=' + encodeURIComponent(failure) + keep)
  redirect(next ?? '/dashboard')
}

export async function signUpAction(formData: FormData) {
  const next = safeInternalPath(formData.get('next'))
  const keep = next ? '&next=' + encodeURIComponent(next) : ''
  const parsed = registration.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    name: formData.get('name'),
    company: formData.get('company'),
    country: formData.get('country'),
    accountType: formData.get('accountType'),
    terms: formData.get('terms'),
  })
  if (!parsed.success) {
    redirect('/register?error=' + encodeURIComponent(parsed.error.issues[0].message) + keep)
  }
  if (parsed.data.accountType === 'company' && (!parsed.data.company || parsed.data.company.trim().length < 2)) {
    redirect('/register?error=' + encodeURIComponent('Enter your company name.') + keep)
  }

  let failure: string | null = null
  let notice: string | null = null
  if (supabaseConfigured()) {
    if (!sessionConfigured()) {
      console.error('[auth] registration unavailable: SESSION_SECRET is not set in this environment')
      redirect('/register?error=' + encodeURIComponent('Registration is temporarily unavailable. Please try again shortly.') + keep)
    }
    try {
      const result = await signUp(parsed.data.email, parsed.data.password, parsed.data.name)
      if (!result.ok) {
        failure = result.reason ?? 'Registration failed.'
      } else if (result.needsConfirmation) {
        notice = 'Check your email to confirm the account, then sign in.'
      } else {
        const userId = result.userId ?? 'supabase-user'
        const orgName = parsed.data.company && parsed.data.company.trim().length >= 2 ? parsed.data.company : parsed.data.name
        const orgId = (await ensureOrganisationForUser(userId, parsed.data.email, parsed.data.name, orgName, parsed.data.country, parsed.data.accountType)) ?? 'org-demo'
        await writeSession({
          userId,
          email: parsed.data.email,
          name: parsed.data.name,
          role: 'supplier_owner',
          organisationId: orgId,
          preview: false,
        })
      }
    } catch (error) {
      console.error('[auth] registration failed while creating the session', error)
      failure = 'Registration is temporarily unavailable. Please try again shortly.'
    }
  } else {
    await writeSession({ ...previewSession(parsed.data.email), name: parsed.data.name })
  }
  if (failure) redirect('/register?error=' + encodeURIComponent(failure) + keep)
  if (notice) redirect('/login?notice=' + encodeURIComponent(notice) + keep)
  // Send a welcome email when Brevo is configured. Failure does not block sign-up.
  await sendEmail({
    to: parsed.data.email,
    subject: 'Welcome to ProcureNow',
    text:
      'Hello ' + parsed.data.name + ',\n\n' +
      'Your ProcureNow account is ready. You can now search published procurement opportunities, ' +
      'save a shortlist and build a bid workspace.\n\n' +
      'The original public notice is always one click away from every record.\n\n' +
      'ProcureNow',
  }).catch(() => undefined)
  redirect(next ?? '/dashboard')
}

export async function requestPasswordResetAction(formData: FormData) {
  const email = String(formData.get('email') ?? '').trim()
  if (!email) redirect('/forgot-password?error=' + encodeURIComponent('Enter your email address.'))
  let failure: string | null = null
  if (supabaseConfigured()) {
    try {
      const result = await requestPasswordReset(email)
      if (!result.ok) failure = result.reason ?? 'Could not send the reset email.'
    } catch (error) {
      console.error('[auth] password reset request failed', error)
      failure = 'Could not send the reset email. Please try again shortly.'
    }
  }
  if (failure) redirect('/forgot-password?error=' + encodeURIComponent(failure))
  redirect('/forgot-password?notice=' + encodeURIComponent('Check your email for a link to reset your password.'))
}

export async function signOutAction() {
  const jar = await cookies()
  jar.delete(SESSION_COOKIE)
  redirect('/')
}
