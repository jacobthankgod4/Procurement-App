/**
 * Extraction jobs.
 *
 * Every model call leaves a row in ai_extraction_jobs with the notice text and
 * the draft result. The draft starts in 'review' because a human must accept it.
 */

import { createClient } from '@supabase/supabase-js'
import type { ExtractedOpportunity } from './notice.ts'

function configured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
}

export async function saveExtractionJob(input: {
  model: string
  provider: string
  sourceText: string
  result: ExtractedOpportunity
}): Promise<{ ok: boolean; id?: string; reason?: string }> {
  if (!configured()) return { ok: false, reason: 'Supabase is not configured, so the job was not recorded.' }
  try {
    const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const { data, error } = await db
      .from('ai_extraction_jobs')
      .insert({
        status: 'review',
        model: input.provider + ':' + input.model,
        result: input.result,
        confidence: input.result.confidence,
        source_text: input.sourceText.slice(0, 20000),
      })
      .select('id')
      .single()
    if (error) return { ok: false, reason: error.message }
    return { ok: true, id: data?.id ? String(data.id) : undefined }
  } catch (error: any) {
    return { ok: false, reason: error?.message ? String(error.message) : 'The job could not be recorded.' }
  }
}
