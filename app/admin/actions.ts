'use server'

import { redirect } from 'next/navigation'
import { getSession } from '@/lib/auth/session'
import { extractOpportunityFromText } from '@/lib/ai/openai'

export async function extractAction(formData: FormData) {
  const session = await getSession()
  if (!session) redirect('/login')
  const text = String(formData.get('text') ?? '').trim()
  if (!text) redirect('/admin/extract?error=' + encodeURIComponent('Paste notice text first.'))
  const result = await extractOpportunityFromText(text)
  if (!result) {
    redirect('/admin/extract?error=' + encodeURIComponent('Extraction is not available. Set OPENAI_API_KEY, or enter the record manually.'))
  }
  const encoded = encodeURIComponent(JSON.stringify(result))
  redirect('/admin/extract?result=' + encoded)
}