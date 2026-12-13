/**
 * Brevo messaging.
 *
 * One account covers email, SMS and WhatsApp. Each channel is independent:
 * email needs an API key (or SMTP login) and a sender address; SMS needs an
 * approved sender name; WhatsApp needs approved templates. A channel that is
 * not ready fails closed and records the reason; it never pretends to send.
 */

const API = 'https://api.brevo.com/v3'

function apiKey() {
  return process.env.BREVO_API_KEY?.trim() || ''
}

export function brevoEmailConfigured() {
  return Boolean((apiKey() || (process.env.BREVO_SMTP_LOGIN && process.env.BREVO_SMTP_KEY)) && process.env.BREVO_SENDER_EMAIL)
}

export function brevoSmsConfigured() {
  return Boolean(apiKey() && process.env.BREVO_SMS_SENDER)
}

export function brevoWhatsAppConfigured() {
  return Boolean(apiKey() && process.env.BREVO_WHATSAPP_SENDER)
}

export interface SendResult {
  ok: boolean
  reason?: string
  messageId?: string
}

async function brevoFetch(path: string, init: RequestInit): Promise<{ ok: boolean; status: number; body: any }> {
  const key = apiKey()
  if (!key) return { ok: false, status: 0, body: { message: 'BREVO_API_KEY is not set.' } }
  try {
    const res = await fetch(API + path, {
      ...init,
      headers: { 'api-key': key, 'content-type': 'application/json', accept: 'application/json', ...(init.headers || {}) },
    })
    const text = await res.text()
    let body: any = {}
    try { body = text ? JSON.parse(text) : {} } catch { body = { message: text } }
    return { ok: res.ok, status: res.status, body }
  } catch (e: any) {
    return { ok: false, status: 0, body: { message: e?.message ?? 'Network error.' } }
  }
}

export async function sendEmail(input: { to: string; subject: string; html?: string; text?: string }): Promise<SendResult> {
  if (!brevoEmailConfigured()) {
    return { ok: false, reason: 'Brevo email is not configured: set BREVO_API_KEY (or SMTP login and key) and BREVO_SENDER_EMAIL.' }
  }
  const senderEmail = process.env.BREVO_SENDER_EMAIL!
  const senderName = process.env.BREVO_SENDER_NAME || 'ProcureNow'
  const result = await brevoFetch('/smtp/email', {
    method: 'POST',
    body: JSON.stringify({
      sender: { name: senderName, email: senderEmail },
      to: [{ email: input.to }],
      subject: input.subject,
      htmlContent: input.html ?? undefined,
      textContent: input.text ?? undefined,
    }),
  })
  if (!result.ok) {
    return { ok: false, reason: result.body?.message ?? `Brevo answered ${result.status}.` }
  }
  return { ok: true, messageId: result.body?.messageId }
}

export async function sendSms(input: { to: string; content: string }): Promise<SendResult> {
  if (!brevoSmsConfigured()) {
    return { ok: false, reason: 'Brevo SMS is not configured: set BREVO_API_KEY and BREVO_SMS_SENDER.' }
  }
  const result = await brevoFetch('/transactionalSMS/sms', {
    method: 'POST',
    body: JSON.stringify({
      sender: process.env.BREVO_SMS_SENDER,
      recipient: input.to,
      content: input.content,
      type: 'transactional',
    }),
  })
  if (!result.ok) {
    return { ok: false, reason: result.body?.message ?? `Brevo answered ${result.status}.` }
  }
  return { ok: true, messageId: result.body?.messageId ?? result.body?.reference }
}

export async function sendWhatsApp(input: { to: string; content: string }): Promise<SendResult> {
  if (!brevoWhatsAppConfigured()) {
    return { ok: false, reason: 'Brevo WhatsApp is not configured: set BREVO_API_KEY and BREVO_WHATSAPP_SENDER.' }
  }
  // Brevo WhatsApp transactional messages use an approved template. A free-form
  // text is only allowed inside an open 24-hour session, so we attempt a text
  // message and let Brevo reject it if no session or template exists.
  const result = await brevoFetch('/whatsapp/sendMessage', {
    method: 'POST',
    body: JSON.stringify({
      sender: process.env.BREVO_WHATSAPP_SENDER,
      recipient: input.to,
      text: input.content,
      type: 'text',
    }),
  })
  if (!result.ok) {
    return { ok: false, reason: result.body?.message ?? `Brevo answered ${result.status}.` }
  }
  return { ok: true, messageId: result.body?.messageId }
}
