/**
 * OpenAI fallback.
 *
 * Cloudflare Workers AI is the default provider. This module stays for accounts
 * that already hold an OpenAI key. It fails closed when no key is present.
 */

import { noticePrompt, normalizeExtraction, parseJsonObject, type ExtractedOpportunity } from './notice.ts'

export type { ExtractedOpportunity }

export function openaiConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim())
}

export function openaiModel(): string {
  return process.env.OPENAI_MODEL || process.env.OPENAI_DEFAULT_MODEL || 'gpt-4o-mini'
}

export interface OpenAIResult {
  ok: boolean
  text?: string
  reason?: string
}

export async function openaiChat(prompt: string): Promise<OpenAIResult> {
  if (!openaiConfigured()) return { ok: false, reason: 'OPENAI_API_KEY is not set.' }
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + process.env.OPENAI_API_KEY!.trim() },
      body: JSON.stringify({
        model: openaiModel(),
        messages: [{ role: 'user', content: prompt }],
        response_format: { type: 'json_object' },
        temperature: 0.1,
      }),
      signal: AbortSignal.timeout(30_000),
    })
    const body: any = await res.json().catch(() => null)
    if (!res.ok) return { ok: false, reason: body?.error?.message ?? `OpenAI answered ${res.status}.` }
    const text = body?.choices?.[0]?.message?.content
    if (!text) return { ok: false, reason: 'OpenAI returned no text.' }
    return { ok: true, text: String(text) }
  } catch (error: any) {
    return { ok: false, reason: error?.message ? String(error.message) : 'OpenAI request failed.' }
  }
}

/** Kept for callers that still import the old name. */
export async function extractOpportunityFromText(text: string): Promise<ExtractedOpportunity | null> {
  if (!openaiConfigured()) return null
  const result = await openaiChat(noticePrompt(text))
  if (!result.ok || !result.text) return null
  const parsed = parseJsonObject(result.text)
  return parsed ? normalizeExtraction(parsed) : null
}
