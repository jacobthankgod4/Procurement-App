/**
 * Provider choice for notice extraction.
 *
 * Cloudflare Workers AI comes first because it has a free daily allowance.
 * OpenAI is used only when a key is present and Cloudflare is not configured.
 * When neither is ready the call reports why, and no record is created.
 */

import { cloudflareAiConfigured, cloudflareChat, cloudflareModel } from './cloudflare.ts'
import { noticePrompt, normalizeExtraction, parseJsonObject, type ExtractedOpportunity } from './notice.ts'
import { openaiChat, openaiConfigured, openaiModel } from './openai.ts'

export type { ExtractedOpportunity }
export type AiProvider = 'cloudflare' | 'openai'

export function aiProvider(): AiProvider | null {
  if (cloudflareAiConfigured()) return 'cloudflare'
  if (openaiConfigured()) return 'openai'
  return null
}

export function aiConfigured(): boolean {
  return aiProvider() !== null
}

export function aiProviderLabel(): string {
  const provider = aiProvider()
  if (provider === 'cloudflare') return 'Cloudflare Workers AI (' + cloudflareModel() + ')'
  if (provider === 'openai') return 'OpenAI (' + openaiModel() + ')'
  return 'not configured'
}

export function aiModel(): string {
  const provider = aiProvider()
  return provider === 'cloudflare' ? cloudflareModel() : provider === 'openai' ? openaiModel() : ''
}

export type ExtractOutcome =
  | { ok: true; provider: AiProvider; model: string; result: ExtractedOpportunity }
  | { ok: false; reason: string }

export async function extractNotice(text: string): Promise<ExtractOutcome> {
  const provider = aiProvider()
  if (!provider) {
    return {
      ok: false,
      reason: 'Extraction is not available. Set CLOUDFLARE_ACCOUNT_ID and CLOUDFLARE_API_TOKEN, or enter the record manually.',
    }
  }
  const prompt = noticePrompt(text)
  const answer = provider === 'cloudflare' ? await cloudflareChat(prompt) : await openaiChat(prompt)
  if (!answer.ok || !answer.text) return { ok: false, reason: answer.reason ?? 'The model returned no text.' }
  const parsed = parseJsonObject(answer.text)
  if (!parsed) return { ok: false, reason: 'The model did not return JSON. Try the notice again, or enter the record manually.' }
  return { ok: true, provider, model: aiModel(), result: normalizeExtraction(parsed) }
}
