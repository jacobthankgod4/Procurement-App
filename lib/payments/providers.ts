/**
 * Payment provider adapters.
 *
 * Rules held here:
 *  - A browser redirect never proves a payment; only a verified provider answer does.
 *  - The webhook signature is checked over the raw body.
 *  - The amount and currency are compared with the internal order.
 *  - A repeated webhook cannot grant a second entitlement.
 */

import { createHmac, timingSafeEqual } from 'node:crypto'

export interface InitialiseInput {
  email: string
  amountMinor: number
  currency: string
  reference: string
  callbackUrl: string
  metadata?: Record<string, string>
}

export interface InitialiseResult {
  ok: boolean
  authorisationUrl?: string
  reason?: string
}

export function paystackConfigured() {
  return Boolean(process.env.PAYSTACK_SECRET_KEY)
}

export function flutterwaveConfigured() {
  return Boolean(process.env.FLUTTERWAVE_SECRET_KEY)
}

export async function initialisePaystack(input: InitialiseInput): Promise<InitialiseResult> {
  const key = process.env.PAYSTACK_SECRET_KEY
  if (!key) return { ok: false, reason: 'Paystack is not configured. No order can be taken.' }
  const response = await fetch('https://api.paystack.co/transaction/initialize', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      email: input.email,
      amount: input.amountMinor,
      currency: input.currency,
      reference: input.reference,
      callback_url: input.callbackUrl,
      metadata: input.metadata ?? {},
    }),
  })
  const body = (await response.json()) as { status?: boolean; message?: string; data?: { authorization_url?: string } }
  if (!response.ok || !body.status || !body.data?.authorization_url) {
    return { ok: false, reason: body.message ?? `Paystack answered ${response.status}.` }
  }
  return { ok: true, authorisationUrl: body.data.authorization_url }
}

export async function initialiseFlutterwave(input: InitialiseInput): Promise<InitialiseResult> {
  const key = process.env.FLUTTERWAVE_SECRET_KEY
  if (!key) return { ok: false, reason: 'Flutterwave is not configured. No order can be taken.' }
  const response = await fetch('https://api.flutterwave.com/v3/payments', {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({
      tx_ref: input.reference,
      amount: input.amountMinor / 100,
      currency: input.currency,
      redirect_url: input.callbackUrl,
      customer: { email: input.email },
      meta: input.metadata ?? {},
    }),
  })
  const body = (await response.json()) as { status?: string; message?: string; data?: { link?: string } }
  if (!response.ok || body.status !== 'success' || !body.data?.link) {
    return { ok: false, reason: body.message ?? `Flutterwave answered ${response.status}.` }
  }
  return { ok: true, authorisationUrl: body.data.link }
}

/** Paystack signs the raw request body with HMAC-SHA512 of the secret key. */
export function verifyPaystackSignature(rawBody: string, signature: string | null): boolean {
  const key = process.env.PAYSTACK_SECRET_KEY
  if (!key || !signature) return false
  const expected = createHmac('sha512', key).update(rawBody).digest('hex')
  const a = Buffer.from(signature)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

/** Flutterwave sends the configured hash in the verif-hash header. */
export function verifyFlutterwaveSignature(header: string | null): boolean {
  const secret = process.env.FLUTTERWAVE_WEBHOOK_SECRET
  if (!secret || !header) return false
  const a = Buffer.from(header)
  const b = Buffer.from(secret)
  return a.length === b.length && timingSafeEqual(a, b)
}

export interface VerifiedTransaction {
  ok: boolean
  reason?: string
  reference: string
  providerReference: string
  amountMinor: number
  currency: string
  status: string
}

/**
 * Ask Paystack what actually happened to a transaction.
 *
 * This is a server-to-server call with the secret key. It is the independent
 * answer a browser redirect cannot give, and it lets the callback settle an
 * order even when the webhook is delayed or not yet configured.
 */
export async function verifyPaystackTransaction(reference: string): Promise<VerifiedTransaction> {
  const empty: VerifiedTransaction = {
    ok: false,
    reference,
    providerReference: '',
    amountMinor: 0,
    currency: '',
    status: '',
  }
  const key = process.env.PAYSTACK_SECRET_KEY
  if (!key) return { ...empty, reason: 'Paystack is not configured.' }

  let body: { status?: boolean; message?: string; data?: Record<string, unknown> } | null = null
  try {
    const response = await fetch(`https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`, {
      headers: { authorization: `Bearer ${key}` },
      cache: 'no-store',
      signal: AbortSignal.timeout(20_000),
    })
    body = await response.json().catch(() => null)
    if (!response.ok || !body?.status) {
      return { ...empty, reason: body?.message ?? `Paystack answered ${response.status}.` }
    }
  } catch {
    return { ...empty, reason: 'Paystack did not answer the verification call.' }
  }

  const data = body?.data ?? {}
  return {
    ok: true,
    reference: String(data.reference ?? reference),
    providerReference: String(data.id ?? ''),
    amountMinor: Number(data.amount ?? 0),
    currency: String(data.currency ?? ''),
    status: String(data.status ?? ''),
  }
}

export interface ProviderEvent {
  provider: 'paystack' | 'flutterwave'
  reference: string
  providerReference: string
  amountMinor: number
  currency: string
  status: string
}

export function parsePaystackEvent(payload: unknown): ProviderEvent | null {
  const body = payload as { event?: string; data?: { reference?: string; id?: number | string; amount?: number; currency?: string; status?: string } }
  const data = body?.data
  if (!data?.reference) return null
  return {
    provider: 'paystack',
    reference: String(data.reference),
    providerReference: String(data.id ?? ''),
    amountMinor: Number(data.amount ?? 0),
    currency: String(data.currency ?? ''),
    status: String(data.status ?? ''),
  }
}

export function parseFlutterwaveEvent(payload: unknown): ProviderEvent | null {
  const body = payload as { data?: { tx_ref?: string; id?: number | string; amount?: number; currency?: string; status?: string } }
  const data = body?.data
  if (!data?.tx_ref) return null
  return {
    provider: 'flutterwave',
    reference: String(data.tx_ref),
    providerReference: String(data.id ?? ''),
    amountMinor: Math.round(Number(data.amount ?? 0) * 100),
    currency: String(data.currency ?? ''),
    status: String(data.status ?? ''),
  }
}

export interface SettleInput {
  order: { reference: string; amount: number; currency: string; status: string }
  event: ProviderEvent
  successfulStatuses: string[]
}

/** Decide whether a verified event may settle an order. Pure, so it is testable. */
export function canSettle({ order, event, successfulStatuses }: SettleInput): { ok: boolean; reason?: string } {
  if (order.status === 'paid') return { ok: true }
  if (!successfulStatuses.includes(event.status.toLowerCase())) return { ok: false, reason: `Provider status "${event.status}" is not a success state.` }
  if (event.reference !== order.reference) return { ok: false, reason: 'Reference does not match the internal order.' }
  if (event.currency.toUpperCase() !== order.currency.toUpperCase()) return { ok: false, reason: 'Currency does not match the internal order.' }
  if (event.amountMinor !== Math.round(order.amount * 100)) return { ok: false, reason: 'Amount does not match the internal order.' }
  return { ok: true }
}
