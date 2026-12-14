'use server'

import { randomUUID } from 'node:crypto'
import { redirect } from 'next/navigation'
import { extractNotice } from '@/lib/ai/extract'
import { saveExtractionJob } from '@/lib/ai/jobs'
import { getSession, isStaff } from '@/lib/auth/session'
import { classifyBidderScope } from '@/lib/domain/bidder-scope'
import { categoryName, classifyCategory } from '@/lib/domain/categories'
import { planDeadline } from '@/lib/domain/deadline'
import type { Opportunity } from '@/lib/domain/types'
import { remoteConfigured, upsertRemoteOpportunities } from '@/lib/data/supabase-opportunities'

const TYPES: Opportunity['type'][] = ['rfq', 'rfp', 'itb', 'eoi', 'prequalification', 'rfi', 'framework', 'grant', 'consulting', 'works', 'supply', 'services', 'other']
const BUYER_TYPES: Opportunity['buyerType'][] = ['government', 'donor', 'un_agency', 'private', 'unknown']

async function staffOnly() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!isStaff(session.role) && !session.preview) redirect('/dashboard')
  return session
}

const field = (formData: FormData, key: string) => String(formData.get(key) ?? '').trim()

export async function extractAction(formData: FormData) {
  await staffOnly()
  const text = field(formData, 'text')
  if (!text) redirect('/admin/extract?error=' + encodeURIComponent('Paste the notice text first.'))
  const outcome = await extractNotice(text)
  if (!outcome.ok) redirect('/admin/extract?error=' + encodeURIComponent(outcome.reason))
  const job = await saveExtractionJob({
    model: outcome.model,
    provider: outcome.provider,
    sourceText: text,
    result: outcome.result,
  })
  const params = new URLSearchParams({ draft: JSON.stringify(outcome.result) })
  if (!job.ok) params.set('jobError', job.reason ?? 'The job was not recorded.')
  redirect('/admin/extract?' + params.toString())
}

export async function saveExtractedAction(formData: FormData) {
  const session = await staffOnly()
  const title = field(formData, 'title')
  const buyer = field(formData, 'buyer')
  const reference = field(formData, 'reference')
  const country = field(formData, 'country').toUpperCase()
  const sourceUrl = field(formData, 'sourceUrl')

  if (!title || !buyer || !reference) {
    redirect('/admin/extract?error=' + encodeURIComponent('Title, buyer and reference are required. Nothing was saved.'))
  }
  if (!/^[A-Z]{2}$/.test(country)) {
    redirect('/admin/extract?error=' + encodeURIComponent('Country must be a two-letter code, for example NG or KE.'))
  }
  if (!sourceUrl || !/^https?:\/\//i.test(sourceUrl)) {
    redirect('/admin/extract?error=' + encodeURIComponent('A source address is required so the record can be checked.'))
  }
  if (!remoteConfigured()) {
    redirect('/admin/extract?error=' + encodeURIComponent('Supabase is not configured, so the record was not saved.'))
  }

  const summary = field(formData, 'summary') || title
  const category = categoryName(classifyCategory(title + ' ' + summary)?.code ?? null)
  const typeInput = field(formData, 'type').toLowerCase()
  const type = (TYPES.includes(typeInput as Opportunity['type']) ? typeInput : 'other') as Opportunity['type']
  const buyerInput = field(formData, 'buyerType').toLowerCase()
  const buyerType = (BUYER_TYPES.includes(buyerInput as Opportunity['buyerType']) ? buyerInput : 'unknown') as Opportunity['buyerType']
  const deadlineInput = field(formData, 'deadline')
  const requirements = field(formData, 'requirements')
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 20)
  const key = randomUUID().slice(0, 8)

  const record: Opportunity = {
    id: 'OPP-ADM-' + key,
    slug: 'admin-' + key,
    reference,
    title,
    buyer,
    buyerType,
    category,
    subcategory: null,
    type,
    country,
    countryName: (() => {
      try {
        return new Intl.DisplayNames(['en'], { type: 'region' }).of(country) ?? country
      } catch {
        return country
      }
    })(),
    state: null,
    city: null,
    summary,
    scope: null,
    publishedAt: null,
    deadline: deadlineInput ? planDeadline({ local: deadlineInput, text: '', country }) : null,
    status: 'open',
    verification: 'unreviewed',
    lastCheckedAt: null,
    currency: null,
    estimatedValue: null,
    valueBasis: null,
    tenderFee: null,
    bidSecurity: null,
    siteVisit: null,
    preBidMeeting: null,
    submissionMethod: null,
    submissionAddress: null,
    contact: null,
    requirements: requirements.length
      ? requirements.map((text, index) => ({
          id: 'R' + (index + 1),
          text,
          mandatory: true,
          kind: 'document' as const,
          status: 'missing' as const,
          sourcePage: null,
        }))
      : [
          {
            id: 'R1',
            text: 'The notice document has not been read, so its mandatory requirements are unknown. Copy them out of the notice before any bid decision.',
            mandatory: true,
            kind: 'document',
            status: 'missing',
            sourcePage: null,
          },
        ],
    source: {
      name: field(formData, 'sourceName') || 'Manual entry by staff',
      dataset: sourceUrl,
      url: sourceUrl,
      retrievedAt: new Date().toISOString(),
      externalId: reference,
    },
    documents: [],
    amendments: [],
    tags: [],
    isDemo: false,
    bidderScope: classifyBidderScope({ title, summary, scope: null, type, tags: [] }),
  }

  const saved = await upsertRemoteOpportunities([record])
  if (!saved.ok) {
    redirect('/admin/extract?error=' + encodeURIComponent(saved.error ?? 'The record could not be saved.'))
  }
  redirect('/admin/opportunities?saved=1&by=' + encodeURIComponent(session.email))
}
