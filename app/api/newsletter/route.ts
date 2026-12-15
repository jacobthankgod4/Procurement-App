import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) return null
  return createClient(url, key, { auth: { persistSession: false } })
}

export async function POST(request: Request) {
  let body: { email?: string; consent?: boolean; source?: string } = {}
  const contentType = request.headers.get('content-type') || ''
  try {
    if (contentType.includes('application/json')) {
      body = await request.json()
    } else {
      const form = await request.formData()
      body = { email: String(form.get('email') ?? ''), consent: form.get('consent') === 'on' || form.get('consent') === 'true', source: String(form.get('source') ?? 'website') }
    }
  } catch {
    return NextResponse.json({ ok: false, reason: 'Invalid request body.' }, { status: 400 })
  }
  // A plain form post implies consent by submission.
  if (body.consent === undefined) body.consent = true
  const email = String(body.email ?? '').trim().toLowerCase()
  if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, reason: 'Enter a valid email address.' }, { status: 400 })
  }
  if (!body.consent) {
    return NextResponse.json({ ok: false, reason: 'Consent is required.' }, { status: 400 })
  }
  const client = db()
  if (!client) {
    return NextResponse.json({ ok: false, reason: 'Newsletter service is not configured.' }, { status: 503 })
  }
  // Duplicate detection
  const { data: existing } = await client.from('newsletter_subscriptions').select('id, status').eq('email', email).maybeSingle()
  if (existing) {
    if (existing.status === 'unsubscribed') {
      await client.from('newsletter_subscriptions').update({ status: 'pending', consent_at: new Date().toISOString() }).eq('id', existing.id)
    }
    return NextResponse.json({ ok: true, status: 'already_subscribed' })
  }
  const { error } = await client.from('newsletter_subscriptions').insert({
    email,
    status: 'pending',
    consent_at: new Date().toISOString(),
    source: body.source ?? 'website',
  })
  if (error) {
    return NextResponse.json({ ok: false, reason: error.message }, { status: 500 })
  }
  return NextResponse.json({ ok: true, status: 'pending_confirmation' })
}
