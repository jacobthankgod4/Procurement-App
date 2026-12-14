export function openaiConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.length > 0)
}

export interface ExtractedOpportunity {
  title: string
  buyer: string
  country: string
  category: string
  type: string
  summary: string
  deadline: string | null
  requirements: string[]
  confidence: number
}

/**
 * Extract structured fields from raw notice text. Returns null when no key is
 * configured, so the caller can fall back to manual entry. When a key exists,
 * the result is a draft that a human must review before saving.
 */
export async function extractOpportunityFromText(text: string): Promise<ExtractedOpportunity | null> {
  if (!openaiConfigured()) return null
  const apiKey = process.env.OPENAI_API_KEY!
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini'
  const prompt =
    'Extract procurement opportunity fields from the notice text below. ' +
    'Reply with JSON only: {"title":"","buyer":"","country":"","category":"","type":"","summary":"","deadline":"YYYY-MM-DDTHH:mm or null","requirements":[""],"confidence":0.0}. ' +
    'confidence is 0 to 1. Do not invent values; use null or empty string when not stated.\n\nNOTICE:\n' + text.slice(0, 12000)

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + apiKey },
      body: JSON.stringify({
        model,
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.1,
      }),
    })
    if (!res.ok) return null
    const data = await res.json()
    const content = data?.choices?.[0]?.message?.content
    if (!content) return null
    const parsed = JSON.parse(content)
    return {
      title: String(parsed.title ?? ''),
      buyer: String(parsed.buyer ?? ''),
      country: String(parsed.country ?? ''),
      category: String(parsed.category ?? ''),
      type: String(parsed.type ?? ''),
      summary: String(parsed.summary ?? ''),
      deadline: parsed.deadline ? String(parsed.deadline) : null,
      requirements: Array.isArray(parsed.requirements) ? parsed.requirements.map(String) : [],
      confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.5,
    }
  } catch {
    return null
  }
}