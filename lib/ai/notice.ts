/**
 * Notice text to structured draft.
 *
 * The prompt and the normaliser live here so every provider returns the same
 * shape. Nothing here saves a record: a human reviews the draft first.
 */

export interface ExtractedOpportunity {
  reference: string
  title: string
  buyer: string
  buyerType: string
  country: string
  category: string
  type: string
  summary: string
  sourceUrl: string
  deadline: string | null
  requirements: string[]
  confidence: number
}

const MAX_TEXT = 12000
const MAX_REQUIREMENTS = 20

export function noticePrompt(text: string): string {
  return (
    'You read public procurement notices and copy fields into JSON.\n' +
    'Reply with JSON only, no prose and no markdown. Use this shape:\n' +
    '{"reference":"","title":"","buyer":"","buyerType":"government|donor|un_agency|private|unknown",' +
    '"country":"ISO 3166-1 alpha-2 code","category":"one of the wording in the notice",' +
    '"type":"rfq|rfp|itb|eoi|prequalification|rfi|framework|grant|consulting|works|supply|services|other",' +
    '"summary":"two sentences, only from the text","sourceUrl":"the notice address if the text contains one",' +
    '"deadline":"YYYY-MM-DDTHH:mm or null","requirements":["one mandatory requirement per item"],"confidence":0.0}\n' +
    'Copy values. Do not guess. Use an empty string or null when the text does not state the value. ' +
    'confidence is 0 to 1 and says how much of the text you could read.\n\nNOTICE:\n' +
    text.slice(0, MAX_TEXT)
  )
}

/** The model may wrap JSON in prose or a code fence. Take the first object. */
export function parseJsonObject(raw: string): Record<string, unknown> | null {
  if (!raw) return null
  const text = raw.replace(/```json/gi, '```').replace(/```/g, ' ')
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  if (start === -1 || end === -1 || end <= start) return null
  try {
    const value = JSON.parse(text.slice(start, end + 1))
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null
  } catch {
    return null
  }
}

export function normalizeExtraction(raw: Record<string, unknown>): ExtractedOpportunity {
  const str = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')
  const list = (value: unknown): string[] =>
    Array.isArray(value) ? value.map((v) => String(v).trim()).filter(Boolean).slice(0, MAX_REQUIREMENTS) : []
  const country = str(raw.country).toUpperCase()
  return {
    reference: str(raw.reference),
    title: str(raw.title),
    buyer: str(raw.buyer),
    buyerType: str(raw.buyerType).toLowerCase(),
    country: /^[A-Z]{2}$/.test(country) ? country : '',
    category: str(raw.category),
    type: str(raw.type).toLowerCase(),
    summary: str(raw.summary),
    sourceUrl: str(raw.sourceUrl),
    deadline: str(raw.deadline) || null,
    requirements: list(raw.requirements),
    confidence: typeof raw.confidence === 'number' && raw.confidence >= 0 && raw.confidence <= 1 ? raw.confidence : 0,
  }
}
