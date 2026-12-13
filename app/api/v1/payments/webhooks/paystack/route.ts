import { NextResponse } from 'next/server'
import { findOrder, markOrderPaid } from '@/lib/data/store'
import { canSettle, parsePaystackEvent, verifyPaystackSignature } from '@/lib/payments/providers'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Paystack webhook.
 *
 * Order of checks, and nothing is skipped:
 *  1. the raw body is signed with the secret key;
 *  2. the event parses and names a reference we hold;
 *  3. status, currency and amount match the internal order;
 *  4. a repeat of the same event cannot grant access twice.
 */
export async function POST(request: Request) {
  const raw = await request.text()
  const signature = request.headers.get('x-paystack-signature')
  if (!verifyPaystackSignature(raw, signature)) {
    return NextResponse.json({ error: { code: 'BAD_SIGNATURE', message: 'Signature check failed.' } }, { status: 401 })
  }

  let payload: unknown
  try {
    payload = JSON.parse(raw)
  } catch {
    return NextResponse.json({ error: { code: 'BAD_JSON', message: 'Body is not JSON.' } }, { status: 400 })
  }

  const event = parsePaystackEvent(payload)
  if (!event) {
    return NextResponse.json({ received: true, ignored: 'No reference in the event.' })
  }

  const order = await findOrder(event.reference)
  if (!order) {
    return NextResponse.json({ received: true, ignored: 'Unknown order reference.' })
  }

  const decision = canSettle({ order, event, successfulStatuses: ['success'] })
  if (!decision.ok) {
    return NextResponse.json({ received: true, refused: decision.reason }, { status: 200 })
  }

  const settled = await markOrderPaid(order.reference, event.providerReference)
  return NextResponse.json({ received: true, settled: settled.ok, order: order.reference })
}
