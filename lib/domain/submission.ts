/**
 * How and where a supplier must submit an offer.
 *
 * "No postal address is stated" is not the same as "there is no submission
 * route". When the notice names a supplier portal, that portal is the route,
 * and the page must say so instead of printing "Not stated".
 *
 * Everything here is read from the stored notice text and fields. Nothing is
 * inferred beyond the words the buyer used.
 */

export interface SubmissionInput {
  submissionMethod?: string | null
  submissionAddress?: string | null
  noticeText?: string | null
  contact?: { name?: string | null; email?: string | null; phone?: string | null } | null
}

export interface SubmissionRoute {
  /** Portal, email or sealed envelope. Null when the notice states no route. */
  method: string | null
  /** The named system, when the notice names one. */
  portal: string | null
  /** The buyer's own sentence about how to submit, quoted from the notice. */
  instructions: string | null
  /** A published email route. */
  email: string | null
  /** A physical or postal address, only when one was published. */
  address: string | null
  /** True when at least one usable submission route is known. */
  known: boolean
}

const PORTALS: { pattern: RegExp; name: string }[] = [
  { pattern: /\bquantum\b/i, name: 'UNDP Quantum supplier portal' },
  { pattern: /\bundp\s+(?:supplier|e-?tendering)\s+portal\b/i, name: 'UNDP supplier portal' },
  { pattern: /\bun\s+global\s+marketplace\b|\bungm\b/i, name: 'UN Global Marketplace' },
  { pattern: /\bted\s*\(|ted\.europa|\btenders\s+electronic\s+daily\b/i, name: 'TED (Tenders Electronic Daily)' },
  { pattern: /\bworld\s+bank\s+(?:step|e-?procurement)\b/i, name: 'World Bank STEP' },
  { pattern: /\bafdb\s+(?:e-?procurement|portal)\b/i, name: 'AfDB e-procurement portal' },
]

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i
const CHROME = /\bcookie|privacy|newsletter|unsubscribe|all rights reserved|sign in|log in/i

function sentence(text: string, pattern: RegExp): string | null {
  const sentences = text
    .replace(/\s+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 50 && s.length <= 300)
  const usable = sentences.filter((s) => pattern.test(s) && !CHROME.test(s))
  // Prefer the sentence that says where the offer goes over one that only
  // mentions subscribing to a guide.
  const direct = usable.find((s) => /submi\w+[^.]{0,60}\b(offer|proposal|bid|quotation|tender|system|portal)\b/i.test(s))
  return direct ?? usable[0] ?? null
}

export function submissionRoute(input: SubmissionInput): SubmissionRoute {
  const notice = String(input.noticeText ?? '')
  const method = String(input.submissionMethod ?? '').trim() || null
  const address = String(input.submissionAddress ?? '').trim() || null
  const haystack = [method, address, notice].filter(Boolean).join('\n')

  const portal = PORTALS.find((p) => p.pattern.test(haystack))?.name ?? null
  const email = input.contact?.email ?? (haystack.match(EMAIL)?.[0] ?? null)

  let routeMethod = method
  if (portal) routeMethod = 'Online supplier portal'
  else if (/e-?mail/i.test(haystack) && email) routeMethod = 'Email submission'
  else if (!routeMethod && /sealed|envelope|hand[- ]deliver|courier/i.test(haystack)) routeMethod = 'Sealed envelope or courier'

  const instructions =
    (portal ? sentence(notice, /\bsubmi\w*|\bproposals?\b|\bquotations?\b|\boffers?\b/i) : null) ??
    (notice ? sentence(notice, /\bsubmi|offer must|proposals? must/i) : null)

  return {
    method: routeMethod,
    portal,
    instructions,
    email,
    address,
    known: Boolean(routeMethod || portal || email || address),
  }
}

/** One plain sentence that a supplier can act on, or null. */
export function submissionSummary(route: SubmissionRoute): string | null {
  if (route.portal) {
    return `Offers go through the ${route.portal}. Read the solicitation document for the detailed submission instructions.`
  }
  if (route.email) return `Offers are sent by email to ${route.email}.`
  if (route.method) return `Submission method stated by the buyer: ${route.method}.`
  return null
}
