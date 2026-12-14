/**
 * Notice text to research facts.
 *
 * The model copies values out of the notice. It is told, in the prompt and in
 * the normaliser, that an absent value stays absent. A field the notice does
 * not state becomes null and the report prints the gap.
 */

export interface FactRequirement {
  text: string
  mandatory: boolean
  kind: 'document' | 'technical' | 'commercial' | 'eligibility' | 'submission'
}

export interface FactDocument {
  name: string
  url: string | null
}

export interface FactFee {
  required: boolean
  amount: number | null
  currency: string | null
  note: string
}

export interface ResearchFacts {
  summary: string
  scope: string
  requirements: FactRequirement[]
  documents: FactDocument[]
  contact: { name: string | null; email: string | null; phone: string | null } | null
  submissionMethod: string | null
  submissionAddress: string | null
  tenderFee: FactFee | null
  bidSecurity: FactFee | null
  confidence: number
}

const MAX_TEXT = 14000
const MAX_REQUIREMENTS = 24
const MAX_DOCUMENTS = 12

export function researchPrompt(text: string): string {
  return (
    'You read a public procurement notice and copy facts into JSON.\n' +
    'Reply with JSON only, no prose and no markdown. Shape:\n' +
    '{"summary":"two sentences on what the buyer wants, only from the text",' +
    '"scope":"the goods, works or services, one or two sentences",' +
    '"requirements":[{"text":"one requirement per item","mandatory":true,"kind":"document|technical|commercial|eligibility|submission"}],' +
    '"documents":[{"name":"document the bidder must submit or read","url":null}],' +
    '"contact":{"name":"","email":"","phone":""},' +
    '"submissionMethod":"how and where the offer is submitted",' +
    '"submissionAddress":"the address or portal, or null",' +
    '"tenderFee":{"required":false,"amount":null,"currency":null,"note":"what the text says, or that it is not stated"},' +
    '"bidSecurity":{"required":false,"amount":null,"currency":null,"note":"what the text says, or that it is not stated"},' +
    '"confidence":0.0}\n' +
    'Rules: copy only what the text states. Use null or an empty list when it is not stated. ' +
    'Never invent a deadline, an amount, a document, a reference or a contact. ' +
    'If the text says the mandatory requirements are inside a tender document that is not included, ' +
    'return one requirement that says exactly that, with kind "document". ' +
    'kind must be one of: document, technical, commercial, eligibility, submission. ' +
    'confidence is 0 to 1 and says how much of the notice you could read.\n\nNOTICE:\n' +
    text.slice(0, MAX_TEXT)
  )
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : ''
}

function nullableText(value: unknown): string | null {
  const out = text(value)
  return out ? out : null
}

function fee(value: unknown): FactFee | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as Record<string, unknown>
  const note = text(raw.note)
  const amount = typeof raw.amount === 'number' && Number.isFinite(raw.amount) ? raw.amount : null
  const currency = nullableText(raw.currency)
  const required = raw.required === true
  if (!required && !amount && !note) return null
  return { required, amount, currency, note: note || (required ? 'Required by the notice.' : 'Not stated in the notice.') }
}

const KINDS = new Set(['document', 'technical', 'commercial', 'eligibility', 'submission'])

export function normaliseFacts(raw: Record<string, unknown>): ResearchFacts {
  const requirements: FactRequirement[] = Array.isArray(raw.requirements)
    ? raw.requirements
        .map((item) => {
          if (typeof item === 'string') {
            return { text: item.trim(), mandatory: true, kind: 'document' as const }
          }
          if (!item || typeof item !== 'object') return null
          const row = item as Record<string, unknown>
          const label = text(row.text)
          if (!label) return null
          const kind = text(row.kind).toLowerCase()
          return {
            text: label,
            mandatory: row.mandatory !== false,
            kind: (KINDS.has(kind) ? kind : 'document') as FactRequirement['kind'],
          }
        })
        .filter(Boolean)
        .slice(0, MAX_REQUIREMENTS) as FactRequirement[]
    : []

  const documents: FactDocument[] = Array.isArray(raw.documents)
    ? raw.documents
        .map((item) => {
          if (typeof item === 'string') return item.trim() ? { name: item.trim(), url: null } : null
          if (!item || typeof item !== 'object') return null
          const row = item as Record<string, unknown>
          const name = text(row.name)
          if (!name) return null
          return { name, url: nullableText(row.url) }
        })
        .filter(Boolean)
        .slice(0, MAX_DOCUMENTS) as FactDocument[]
    : []

  const contactRaw = raw.contact && typeof raw.contact === 'object' ? (raw.contact as Record<string, unknown>) : null
  const contact = contactRaw
    ? {
        name: nullableText(contactRaw.name),
        email: nullableText(contactRaw.email),
        phone: nullableText(contactRaw.phone),
      }
    : null

  const confidence = typeof raw.confidence === 'number' && raw.confidence >= 0 && raw.confidence <= 1 ? raw.confidence : 0

  return {
    summary: text(raw.summary),
    scope: text(raw.scope),
    requirements,
    documents,
    contact: contact && (contact.name || contact.email || contact.phone) ? contact : null,
    submissionMethod: nullableText(raw.submissionMethod),
    submissionAddress: nullableText(raw.submissionAddress),
    tenderFee: fee(raw.tenderFee),
    bidSecurity: fee(raw.bidSecurity),
    confidence,
  }
}
