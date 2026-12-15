/**
 * Supabase storage for opportunity records.
 *
 * The local file store cannot hold data on a hosted site: every deploy starts
 * with an empty filesystem, and two instances do not share a file. So when the
 * service role key is present, records are written to Supabase and read back
 * from it. Without keys the app keeps using the file store, and no call here
 * pretends to succeed.
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Deadline, Opportunity, Requirement } from '../domain/types.ts'
import { categoryCode, categoryName } from '../domain/categories.ts'
import { classifyBidderScope } from '../domain/bidder-scope.ts'
import { isPlaceholderRequirement } from '../domain/research.ts'

const PAGE = 500
const CACHE_MS = 20_000

let client: SupabaseClient | null = null
let cache: { at: number; data: Opportunity[] } | null = null

export function remoteConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY)
}

function db(): SupabaseClient {
  if (!client) {
    client = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  }
  return client
}

/**
 * Country codes found in live notices that are not current ISO 3166-1 alpha-2.
 * FX was the ISO code for metropolitan France before 1997, and notices from the
 * EU procurement service still carry it. UK is the common non-ISO form of GB.
 * No other code is guessed: an unknown code is shown with a warning instead.
 */
const COUNTRY_ALIASES: Record<string, string> = { FX: 'FR', UK: 'GB' }

function displayCountryName(code: string): string {
  const iso = COUNTRY_ALIASES[code] ?? code
  try {
    const name = new Intl.DisplayNames(['en'], { type: 'region' }).of(iso)
    return name && name !== iso ? name : `Unrecognised country code ${code}`
  } catch {
    return `Unrecognised country code ${code}`
  }
}

/**
 * A date is shown only when it is plausible. The World Bank feed produced
 * values such as 0202-12-07, which look like a real publication date.
 */
function saneDate(value: string | null | undefined): string | null {
  if (!value) return null
  const text = String(value).slice(0, 10)
  const match = text.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (!match) return null
  const year = Number(match[1])
  if (year < 1990 || year > new Date().getFullYear() + 2) return null
  const date = new Date(`${text}T00:00:00Z`)
  return Number.isNaN(date.getTime()) ? null : text
}

/** The stored category is a code; the app shows the taxonomy name. */
function categoryFor(code: string | null): string {
  return categoryName(code)
}

function toOpportunity(row: any, source: any, requirements: any[]): Opportunity {
  const code = row.country_code ? String(row.country_code).trim().toUpperCase() : ''
  // A deadline with an impossible date is treated as no deadline, so the page
  // says "not published" instead of printing a year 0202.
  const deadlineLocal = saneDate(String(row.deadline_local ?? '').slice(0, 10))
  const deadline: Deadline | null = row.deadline_local && deadlineLocal
    ? {
        local: String(row.deadline_local),
        timeZone: row.deadline_time_zone ?? null,
        source: (row.deadline_zone_source ?? 'unstated') as Deadline['source'],
        evidence: row.deadline_evidence ?? null,
        note: row.deadline_note ?? undefined,
      }
    : null
  // The ingestion placeholder ("the notice has not been read yet") is not a
  // buyer requirement. Drop it here so it is never sent to the browser or
  // counted as a mandatory item. The record then shows that requirements are
  // not extracted yet, which is the truth.
  const map: Requirement[] = (requirements || [])
    .filter((r) => !isPlaceholderRequirement(String(r.text)))
    .map((r) => ({
      id: String(r.id),
      text: String(r.text),
      mandatory: Boolean(r.mandatory),
      kind: r.kind,
      status: 'missing',
      sourcePage: r.source_page ?? null,
    }))
  return {
    id: String(row.slug),
    slug: String(row.slug),
    reference: String(row.reference),
    title: String(row.title),
    buyer: String(row.buyer),
    buyerType: row.buyer_type ?? 'unknown',
    category: categoryFor(row.category),
    subcategory: row.subcategory ?? null,
    type: row.type,
    country: code,
    countryName: displayCountryName(code),
    state: row.state ?? null,
    city: row.city ?? null,
    summary: String(row.summary),
    scope: row.scope ?? null,
    publishedAt: saneDate(row.published_at),
    deadline,
    status: row.status,
    verification: row.verification,
    lastCheckedAt: row.last_checked_at ?? null,
    reviewedBy: row.reviewed_by ?? null,
    reviewedAt: row.reviewed_at ?? null,
    researchScore: row.research_score === null || row.research_score === undefined ? null : Number(row.research_score),
    researchStage: row.research_stage ?? null,
    noticeExcerpt: row.notice_excerpt ?? null,
    noticeText: row.notice_text ?? null,
    currency: row.currency ?? null,
    estimatedValue: row.estimated_value === null || row.estimated_value === undefined ? null : Number(row.estimated_value),
    valueBasis: row.value_basis ?? null,
    tenderFee: row.tender_fee ?? null,
    bidSecurity: row.bid_security ?? null,
    siteVisit: row.site_visit ?? null,
    preBidMeeting: row.pre_bid_meeting ?? null,
    submissionMethod: row.submission_method ?? null,
    submissionAddress: row.submission_address ?? null,
    contact: row.contact ?? null,
    requirements: map,
    source: {
      name: source?.name ?? 'Source not recorded',
      dataset: source?.dataset ?? '',
      url: source?.url ?? '',
      retrievedAt: source?.retrieved_at ?? '',
      externalId: source?.external_id ?? undefined,
    },
    documents: Array.isArray(row.documents) ? row.documents : [],
    amendments: Array.isArray(row.amendments) ? row.amendments : [],
    tags: Array.isArray(row.tags) ? row.tags : [],
    isDemo: Boolean(row.is_demo),
    bidderScope: (row.bidder_scope === 'individual' || row.bidder_scope === 'company' || row.bidder_scope === 'any')
      ? row.bidder_scope
      : classifyBidderScope({ title: String(row.title), summary: String(row.summary), scope: row.scope ?? null, type: row.type, tags: Array.isArray(row.tags) ? row.tags : [] }),
  }
}

/**
 * Read published records from Supabase.
 * Returns null when Supabase is not configured or the read fails, so the caller
 * can fall back to the file store instead of showing an empty platform.
 */
export async function fetchRemoteOpportunities(): Promise<Opportunity[] | null> {
  if (!remoteConfigured()) return null
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.data

  const out: Opportunity[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db()
      .from('opportunities')
      .select('*, opportunity_sources(name,url,dataset,retrieved_at,external_id), opportunity_requirements(id,text,mandatory,kind,source_page)')
      .eq('is_published', true)
      .order('deadline_local', { ascending: true, nullsFirst: false })
      .range(from, from + PAGE - 1)
    if (error) {
      console.error('Supabase read failed:', error.message)
      return null
    }
    const rows = (data ?? []) as any[]
    for (const row of rows) {
      const sources = Array.isArray(row.opportunity_sources) ? row.opportunity_sources : []
      out.push(toOpportunity(row, sources[0] ?? null, row.opportunity_requirements ?? []))
    }
    if (rows.length < PAGE) break
  }
  cache = { at: Date.now(), data: out }
  return out
}

export function clearRemoteCache() {
  cache = null
}

function rowFor(o: Opportunity) {
  const published = o.publishedAt ? String(o.publishedAt).slice(0, 10) : null
  return {
    slug: o.slug,
    reference: o.reference,
    title: o.title,
    buyer: o.buyer,
    buyer_type: o.buyerType,
    category: categoryCode(o.category),
    subcategory: o.subcategory ?? null,
    type: o.type,
    country_code: o.country,
    state: o.state ?? null,
    city: o.city ?? null,
    summary: o.summary,
    scope: o.scope ?? null,
    published_at: published,
    deadline_local: o.deadline?.local ?? null,
    deadline_time_zone: o.deadline?.timeZone ?? null,
    deadline_zone_source: o.deadline?.source ?? null,
    deadline_note: o.deadline?.note ?? null,
    deadline_evidence: o.deadline?.evidence ?? null,
    status: o.status,
    verification: o.verification,
    last_checked_at: o.lastCheckedAt,
    reviewed_by: o.reviewedBy ?? null,
    reviewed_at: o.reviewedAt ?? null,
    research_score: o.researchScore ?? null,
    research_stage: o.researchStage ?? null,
    notice_excerpt: o.noticeExcerpt ?? null,
    notice_text: o.noticeText ?? null,
    currency: o.currency,
    estimated_value: o.estimatedValue,
    value_basis: o.valueBasis,
    tender_fee: o.tenderFee,
    bid_security: o.bidSecurity,
    site_visit: o.siteVisit,
    pre_bid_meeting: o.preBidMeeting,
    submission_method: o.submissionMethod,
    submission_address: o.submissionAddress,
    contact: o.contact,
    documents: o.documents,
    amendments: o.amendments,
    tags: o.tags,
    is_demo: o.isDemo,
    bidder_scope: o.bidderScope ?? 'any',
    is_published: true,
    updated_at: new Date().toISOString(),
  }
}

export interface RemoteWriteResult {
  ok: boolean
  created: number
  updated: number
  failed: number
  error?: string
}

/** Write records to Supabase. Existing rows are matched on `slug`. */
export async function upsertRemoteOpportunities(records: Opportunity[]): Promise<RemoteWriteResult> {
  if (!remoteConfigured()) return { ok: false, created: 0, updated: 0, failed: 0, error: 'Supabase is not configured.' }
  if (!records.length) return { ok: true, created: 0, updated: 0, failed: 0 }

  const unique = new Map(records.map((o) => [o.slug, o]))
  const list = [...unique.values()]
  const slugs = list.map((o) => o.slug)

  const existing = new Set<string>()
  for (let i = 0; i < slugs.length; i += PAGE) {
    const { data, error } = await db().from('opportunities').select('slug').in('slug', slugs.slice(i, i + PAGE))
    if (error) return { ok: false, created: 0, updated: 0, failed: list.length, error: error.message }
    for (const row of (data ?? []) as any[]) existing.add(row.slug)
  }

  const ids = new Map<string, string>()
  let failed = 0
  let firstError: string | undefined

  for (let i = 0; i < list.length; i += 100) {
    const chunk = list.slice(i, i + 100)
    const { data, error } = await db().from('opportunities').upsert(chunk.map(rowFor), { onConflict: 'slug' }).select('id,slug')
    if (error) {
      failed += chunk.length
      firstError = firstError ?? error.message
      continue
    }
    for (const row of (data ?? []) as any[]) ids.set(row.slug, row.id)
  }

  // Source and requirement rows are replaced, not merged: the notice is the truth.
  const written = [...ids.entries()]
  const uuidList = written.map(([, id]) => id)
  if (uuidList.length) {
    await db().from('opportunity_sources').delete().in('opportunity_id', uuidList)
    await db().from('opportunity_requirements').delete().in('opportunity_id', uuidList)

    const sourceRows = written.map(([slug, id]) => {
      const o = unique.get(slug)!
      return {
        opportunity_id: id,
        name: o.source.name,
        dataset: o.source.dataset,
        url: o.source.url,
        retrieved_at: o.source.retrievedAt || new Date().toISOString(),
        external_id: o.source.externalId ?? null,
      }
    })
    const requirementRows = written.flatMap(([slug, id]) => {
      const o = unique.get(slug)!
      return o.requirements.map((r, index) => ({
        opportunity_id: id,
        text: r.text,
        mandatory: r.mandatory,
        kind: r.kind,
        source_page: r.sourcePage ?? null,
        position: index,
      }))
    })
    for (let i = 0; i < sourceRows.length; i += 100) {
      const { error } = await db().from('opportunity_sources').insert(sourceRows.slice(i, i + 100))
      if (error) {
        failed += 1
        firstError = firstError ?? error.message
      }
    }
    for (let i = 0; i < requirementRows.length; i += 200) {
      const { error } = await db().from('opportunity_requirements').insert(requirementRows.slice(i, i + 200))
      if (error) {
        failed += 1
        firstError = firstError ?? error.message
      }
    }
  }

  clearRemoteCache()
  const created = list.filter((o) => !existing.has(o.slug)).length
  return {
    ok: failed === 0,
    created,
    updated: written.length - created,
    failed,
    error: firstError,
  }
}

/**
 * Persist the result of one research pass.
 *
 * Only the researched columns move. The publication state of the notice is not
 * touched, so a research run cannot silently publish or unpublish a record.
 */
export async function saveResearch(
  record: Opportunity,
  checklist: { item: string; done: boolean }[] = [],
): Promise<{ ok: boolean; error?: string }> {
  if (!remoteConfigured()) return { ok: false, error: 'Supabase is not configured.' }

  const { data: found, error: lookupError } = await db()
    .from('opportunities')
    .select('id')
    .eq('slug', record.slug)
    .maybeSingle()
  if (lookupError) return { ok: false, error: lookupError.message }
  if (!found) return { ok: false, error: 'No opportunity with slug ' + record.slug }

  const id = String(found.id)
  const { error: updateError } = await db()
    .from('opportunities')
    .update({
      summary: record.summary,
      scope: record.scope ?? null,
      verification: record.verification,
      reviewed_by: record.reviewedBy ?? null,
      reviewed_at: record.reviewedAt ?? null,
      research_score: record.researchScore ?? null,
      research_stage: record.researchStage ?? null,
      notice_excerpt: record.noticeExcerpt ?? null,
      notice_text: record.noticeText ?? null,
      last_checked_at: record.lastCheckedAt,
      contact: record.contact,
      documents: record.documents,
      tender_fee: record.tenderFee,
      bid_security: record.bidSecurity,
      submission_method: record.submissionMethod,
      submission_address: record.submissionAddress,
      updated_at: new Date().toISOString(),
    })
    .eq('id', id)
  if (updateError) return { ok: false, error: updateError.message }

  await db().from('opportunity_requirements').delete().eq('opportunity_id', id)
  const rows = record.requirements
    .filter((r) => String(r.text).trim().length > 0)
    .map((r, index) => ({
      opportunity_id: id,
      text: r.text,
      mandatory: r.mandatory,
      kind: r.kind,
      source_page: r.sourcePage ?? null,
      position: index,
    }))
  if (rows.length) {
    const { error } = await db().from('opportunity_requirements').insert(rows)
    if (error) return { ok: false, error: error.message }
  }

  if (record.reviewedBy) {
    await db().from('verification_records').insert({
      opportunity_id: id,
      status: record.verification,
      reviewer: record.reviewedBy,
      source_url: record.source?.url ?? null,
      notes: 'Research pass: notice opened and facts copied. Score ' + (record.researchScore ?? 0) + '/100.',
      checklist: checklist.length ? checklist : [],
      checked_at: record.reviewedAt ?? new Date().toISOString(),
    })
  }

  clearRemoteCache()
  return { ok: true }
}
