/**
 * Cloudflare Workers AI.
 *
 * The free plan gives a daily allowance of neurons, so this is the default
 * provider for notice extraction. The REST API needs an account id and an API
 * token with the "Workers AI" permission. Without both, the call fails closed
 * and the caller reports that extraction is not configured.
 */

const API = 'https://api.cloudflare.com/client/v4/accounts'

export const DEFAULT_CLOUDFLARE_MODEL = '@cf/meta/llama-3.3-70b-instruct-fp8-fast'

export function cloudflareAiConfigured(): boolean {
  return Boolean(process.env.CLOUDFLARE_ACCOUNT_ID?.trim() && process.env.CLOUDFLARE_API_TOKEN?.trim())
}

export function cloudflareModel(): string {
  return process.env.CLOUDFLARE_AI_MODEL?.trim() || DEFAULT_CLOUDFLARE_MODEL
}

export interface ChatResult {
  ok: boolean
  text?: string
  reason?: string
}

/**
 * Workers AI answers in more than one shape. The chat models put the text in
 * choices[0].message.content, and result.response holds either the same text or
 * an object when the model answered with JSON. Read all of them.
 */
function textFromResult(result: any): string {
  if (typeof result === 'string') return result.trim()
  if (!result || typeof result !== 'object') return ''
  const content = result.choices?.[0]?.message?.content
  if (typeof content === 'string' && content.trim()) return content.trim()
  if (Array.isArray(content)) {
    const joined = content.map((part: any) => (typeof part === 'string' ? part : String(part?.text ?? ''))).join('')
    if (joined.trim()) return joined.trim()
  }
  const response = result.response
  if (typeof response === 'string' && response.trim()) return response.trim()
  if (response && typeof response === 'object') return JSON.stringify(response)
  return ''
}

export async function cloudflareChat(prompt: string): Promise<ChatResult> {
  if (!cloudflareAiConfigured()) {
    return { ok: false, reason: 'CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN are not set.' }
  }
  const account = process.env.CLOUDFLARE_ACCOUNT_ID!.trim()
  const model = cloudflareModel()
  try {
    const res = await fetch(`${API}/${account}/ai/run/${model}`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer ' + process.env.CLOUDFLARE_API_TOKEN!.trim(),
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.1,
        max_tokens: 1400,
      }),
      signal: AbortSignal.timeout(30_000),
    })
    const body: any = await res.json().catch(() => null)
    if (!res.ok || !body?.success) {
      const detail = body?.errors?.[0]?.message ?? `Cloudflare answered ${res.status}.`
      return { ok: false, reason: String(detail) }
    }
    const text = textFromResult(body.result)
    if (!text) return { ok: false, reason: 'Cloudflare returned no text.' }
    return { ok: true, text }
  } catch (error: any) {
    return { ok: false, reason: error?.message ? String(error.message) : 'Cloudflare request failed.' }
  }
}
