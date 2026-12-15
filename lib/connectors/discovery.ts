import { load, write } from '../data/store.ts'
import { fetchRemoteOpportunities, remoteConfigured, upsertRemoteOpportunities } from '../data/supabase-opportunities.ts'
import type { Opportunity } from '../domain/types.ts'
import { planDeadline, resolveDeadline } from '../domain/deadline.ts'
import { market, marketFor } from '../engines/countries.ts'
import { SEARCH_TERMS, classifyNotice } from '../domain/categories.ts'
import { classifyBidderScope } from '../domain/bidder-scope.ts'

const UA = 'ProcureNow/1.0 (opportunity discovery)'
const BROWSER_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const TIMEOUT_MS = 60_000

const WORLDBANK_API = 'https://search.worldbank.org/api/v2/procnotices'
const WORLDBANK_NOTICE = 'https://projects.worldbank.org/en/projects-operations/procurement-detail/'
const TED_API = 'https://api.ted.europa.eu/v3/notices/search'
const TED_NOTICE = 'https://ted.europa.eu/en/notice/'
const UNDP_SEARCH = 'https://procurement-notices.undp.org/search.cfm'
const UNDP_NOTICE = 'https://procurement-notices.undp.org/view_notice.cfm?notice_id='

const EXCLUDED = ['pharmaceutic', 'drug', 'narcotic', 'precursor', 'controlled substance', 'explosive', 'radioactive', 'ammunition', 'weapon', 'defence', 'defense', 'military', 'dual-use', 'dual use']
const ID_PREFIX: Record<string, string> = { worldbank: 'WB', ted: 'TED', undp: 'UNDP', afdb: 'AFDB' }

/** African country codes. Used to keep the African share of the inventory high. */
const AFRICA = new Set([
  'DZ', 'AO', 'BJ', 'BW', 'BF', 'BI', 'CM', 'CV', 'CF', 'TD', 'KM', 'CG', 'CD', 'CI', 'DJ',
  'EG', 'GQ', 'ER', 'SZ', 'ET', 'GA', 'GM', 'GH', 'GN', 'GW', 'KE', 'LS', 'LR', 'LY', 'MG',
  'MW', 'ML', 'MR', 'MU', 'MA', 'MZ', 'NA', 'NE', 'NG', 'RW', 'ST', 'SN', 'SC', 'SL', 'SO',
  'ZA', 'SS', 'SD', 'TZ', 'TG', 'TN', 'UG', 'ZM', 'ZW',
])
const NOT_GOODS = /consultant|individual contractor|internship|volunteer|temporary appointment|roster/i
const MONTHS: Record<string, string> = { jan: '01', feb: '02', mar: '03', apr: '04', may: '05', jun: '06', jul: '07', aug: '08', sep: '09', oct: '10', nov: '11', dec: '12' }

interface Candidate {
  sourceKey: 'worldbank' | 'ted' | 'undp' | 'afdb'
  sourceName: string
  dataset: string
  externalId: string
  url: string
  reference: string
  title: string
  buyer: string
  buyerNote: string | null
  countryCode: string
  text: string
  submissionMethod: string | null
  deadline: any
  publishedAt: string | null
  extra?: Record<string, unknown>
}

function mentions(text: string, term: string): boolean {
  if (term.length > 4) return text.includes(term)
  return new RegExp('\\b' + term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(text)
}
function sectorFor(title: string, body = ''): { code: string | null; name: string; excluded: boolean } {
  const lower = String(title || '').toLowerCase()
  if (EXCLUDED.some((t) => mentions(lower, t))) return { code: null, name: 'Other', excluded: true }
  // The title leads and the notice body only breaks ties, so a place name such
  // as "clinic" cannot outvote the goods the buyer names first.
  const sector = classifyNotice({ title, text: String(body || '').slice(0, 4000) })
  return { code: sector ? sector.code : null, name: sector ? sector.name : 'Other', excluded: false }
}
function typeFor(title: string): Opportunity['type'] {
  const t = title.toLowerCase()
  if (/rfq|quotation|quote/.test(t)) return 'rfq'
  if (/rfp|proposal/.test(t)) return 'rfp'
  if (/itb|invitation to bid|bid/.test(t)) return 'itb'
  if (/eoi|expression of interest/.test(t)) return 'eoi'
  if (/prequal/.test(t)) return 'prequalification'
  if (/rfi/.test(t)) return 'rfi'
  if (/framework/.test(t)) return 'framework'
  if (/grant/.test(t)) return 'grant'
  if (/consultant/.test(t)) return 'consulting'
  if (/works|construction/.test(t)) return 'works'
  if (/supply|goods/.test(t)) return 'supply'
  if (/service/.test(t)) return 'services'
  return 'other'
}
function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'notice'
}
function countryName(code: string): string {
  try { return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code } catch { return code }
}

async function fetchText(url: string, opts: any = {}): Promise<string> {
  let last: any = null
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const res = await fetch(url, {
        method: opts.method || 'GET',
        body: opts.body,
        redirect: 'follow',
        headers: { 'user-agent': BROWSER_UA, accept: '*/*', ...(opts.headers || {}) },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      if (!res.ok) throw new Error('HTTP ' + res.status)
      return await res.text()
    } catch (e) { last = e; if (attempt < 3) await new Promise((r) => setTimeout(r, 1500 * attempt)) }
  }
  throw new Error((opts.label || url) + ': ' + (last && last.message))
}

// ---------- World Bank
async function worldbankCandidates(since: string): Promise<Candidate[]> {
  const terms = SEARCH_TERMS.join(' OR ')
  const out: Candidate[] = []
  for (const qterm of [terms, null]) {
    // The unfiltered pass is the coverage pass: it returns the recent notice
    // book, which is where African and small-market notices are found. The
    // term-filtered pass stays narrow so the pool is not all one sector.
    const params = new URLSearchParams({ format: 'json', rows: qterm ? '200' : '1000', notice_type: 'Invitation for Bids', strdate: since })
    if (qterm) params.set('qterm', qterm)
    let payload: any
    try { payload = JSON.parse(await fetchText(WORLDBANK_API + '?' + params.toString(), { label: 'World Bank notices' })) } catch { continue }
    const rows = Array.isArray(payload.procnotices) ? payload.procnotices : []
    for (const notice of rows) {
      if (!notice.id || !notice.bid_description) continue
      if (notice.notice_status && notice.notice_status !== 'Published') continue
      const mapped = marketFor(notice.project_ctry_name)
      if (!mapped) continue
      const text = String(notice.notice_text || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&[a-z]+;/g, ' ').replace(/\s+/g, ' ')
      out.push({
        sourceKey: 'worldbank', sourceName: 'World Bank Procurement Notices', dataset: WORLDBANK_API,
        externalId: notice.id, url: WORLDBANK_NOTICE + notice.id, reference: notice.bid_reference_no || notice.id,
        title: String(notice.bid_description).trim(), buyer: String(notice.project_name || 'World Bank project ' + notice.project_id).trim(),
        buyerNote: 'The feed publishes the World Bank project, not the executing agency.', countryCode: mapped.code, text,
        submissionMethod: notice.procurement_method_name || notice.notice_type || 'Not stated in feed',
        deadline: notice.submission_deadline_date ? planDeadline({ local: String(notice.submission_deadline_date).slice(0, 10) + 'T' + String(notice.submission_deadline_time || '23:59').slice(0, 5), text, country: mapped.code }) : null,
        publishedAt: notice.noticedate ?? null, extra: { projectId: notice.project_id ?? null },
      })
    }
  }
  return out
}

// ---------- TED
async function tedCandidates(): Promise<Candidate[]> {
  const query = 'deadline-receipt-tender-date-lot>=' + new Date().toISOString().slice(0, 10).replace(/-/g, '')
  const body = JSON.stringify({ query, fields: ['publication-number', 'notice-title', 'publication-date', 'deadline-receipt-tender-date-lot', 'organisation-country-buyer', 'buyer-name'], limit: 100 })
  const payload = JSON.parse(await fetchText(TED_API, { label: 'TED search', method: 'POST', body, headers: { 'content-type': 'application/json', accept: 'application/json', 'user-agent': UA } }))
  const notices = Array.isArray(payload.notices) ? payload.notices : []
  const out: Candidate[] = []
  for (const notice of notices) {
    const publication = notice['publication-number']
    const countryCode = (notice['organisation-country-buyer'] || [])[0]
    const mapped = countryCode ? marketFor(countryCode) : null
    if (!publication || !mapped) continue
    const titleField = notice['notice-title'] ?? {}
    const firstText = (v: any): string | null => (typeof v === 'string' ? v : (Array.isArray(v) ? (v.find((x) => typeof x === 'string') ?? null) : null))
    const title = firstText(titleField.eng) ?? firstText(titleField.mul) ?? Object.values(titleField).map(firstText).find(Boolean) ?? null
    if (!title) continue
    const deadlineRaw = [].concat(notice['deadline-receipt-tender-date-lot'] ?? [])[0] ?? null
    // offset deadline
    let deadline: any = null
    if (deadlineRaw) {
      const m = String(deadlineRaw).match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?([+-]\d{2}:\d{2})?$/)
      if (m) {
        const [, date, time, offset] = m
        const clock = time || '23:59'
        deadline = { local: date + 'T' + clock + (offset || ''), timeZone: offset ? 'UTC' + offset : 'UTC', source: offset ? 'source offset' : 'source date', evidence: deadlineRaw, note: offset ? 'The source publishes this deadline with its UTC offset (' + offset + ').' : 'The source publishes this deadline without an offset; 23:59 UTC is used for ordering only.' }
      }
    }
    out.push({
      sourceKey: 'ted', sourceName: 'EU TED', dataset: TED_API, externalId: publication, url: TED_NOTICE + publication,
      reference: publication, title: String(title).trim(),       buyer: String((() => { const v = notice['buyer-name']?.eng; return (typeof v === 'string' ? v : (Array.isArray(v) ? v[0] : null)) })() ?? 'Buyer not named in the search result'),
      buyerNote: null, countryCode: mapped.code, text: String(title), submissionMethod: 'Per TED notice', deadline,
      publishedAt: notice['publication-date'] ?? null,
    })
  }
  return out
}

// ---------- UNDP
function stripTags(v: string): string { return String(v || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim() }
function undpCell(rowHtml: string, label: string): string | null {
  const pattern = new RegExp('class="vacanciesTable__cell__label"[^>]*>\\s*' + label + '\\s*<\\/div>\\s*<[^>]+>([\\s\\S]*?)<\\/', 'i')
  const m = rowHtml.match(pattern)
  return m ? stripTags(m[1].replace(/<br\s*\/?>/gi, ' ')) : null
}
function undpDeadline(dateText: string, timeText: string, zoneText: string, country: string): any {
  const dm = dateText.match(/^(\d{2})-(\w{3})-(\d{2})$/)
  if (!dm) return null
  const month = MONTHS[String(dm[2]).toLowerCase()]
  const clock = String(timeText).match(/^(\d{1,2}):(\d{2})\s*([AP]M)$/i)
  if (!month || !clock) return null
  let hour = Number(clock[1]) % 12
  if (clock[3].toUpperCase() === 'PM') hour += 12
  const local = '20' + dm[3] + '-' + month + '-' + dm[1] + 'T' + String(hour).padStart(2, '0') + ':' + clock[2]
  return planDeadline({ local, text: zoneText, country })
}
async function undpCandidates(): Promise<Candidate[]> {
  const html = await fetchText(UNDP_SEARCH, { label: 'UNDP search' })
  const rows = [...html.matchAll(/<a href="([^"]+)" class="vacanciesTable[^"]*vacanciesTable__row"([\s\S]*?)<\/a>/g)]
  const out: Candidate[] = []
  for (const [, href, rowHtml] of rows) {
    const title = undpCell(rowHtml, 'Title')
    const reference = undpCell(rowHtml, 'Ref No')
    const office = undpCell(rowHtml, 'UNDP Office/Country')
    const process = undpCell(rowHtml, 'Process')
    const deadlineCell = undpCell(rowHtml, 'Deadline')
    const posted = undpCell(rowHtml, 'Posted')
    if (!title || !reference || !deadlineCell) continue
    const country = marketFor(reference.split('-')[1]) ?? marketFor(String(office || '').split('/')[1])
    if (!country) continue
    if (NOT_GOODS.test(title) || NOT_GOODS.test(process || '')) continue
    const parsed = deadlineCell.match(/^(\d{2}-\w{3}-\d{2})\s+(\d{1,2}:\d{2}\s*[AP]M)\s*\(([^)]{2,60})\)/i)
    if (!parsed) continue
    const [, dateText, timeText, zoneText] = parsed
    const deadline = undpDeadline(dateText, timeText, zoneText, country.code)
    if (!deadline) continue
    const noticeId = (href.match(/notice_id=(\d+)/) || [])[1]
    out.push({
      sourceKey: 'undp', sourceName: 'UNDP Procurement Notices', dataset: UNDP_SEARCH,
      externalId: reference, url: noticeId ? UNDP_NOTICE + noticeId : 'https://procurement-notices.undp.org/' + href.replace(/^\//, ''),
      reference, title, buyer: 'UNDP ' + country.name + ' (' + String(office || '').trim() + ')',
      buyerNote: null, countryCode: country.code, text: title, submissionMethod: process || 'Per UNDP notice', deadline,
      publishedAt: posted, extra: { office: String(office || '').trim() },
    })
  }
  return out
}

// ---------- AfDB (via Apify Cloudflare bypass)
const APIFY_AFDB_ACTOR = 'publicmoney~afdb-procurement-scraper'
const APIFY_AFDB_RUNSYNC = 'https://api.apify.com/v2/acts/' + APIFY_AFDB_ACTOR + '/run-sync-get-dataset-items'

interface AfdbItem {
  title?: string | null
  publicationDate?: string | null
  noticeType?: string | null
  categories?: string[] | null
  projectCode?: string | null
  keywords?: string[] | null
  description?: string | null
  documents?: { url?: string | null; title?: string | null }[] | null
  lastUpdated?: string | null
  nodeId?: string | number | null
  noticeUrl?: string | null
}

async function afdbCandidates(): Promise<Candidate[]> {
  const token = process.env.APIFY_TOKEN || process.env.AFDB_APIFY_TOKEN
  if (!token) throw new Error('APIFY_TOKEN is not set; AfDB needs a Cloudflare-bypass token (Apify).')
  const since = new Date(Date.now() - 120 * 86400000).toISOString().slice(0, 10)
  const body = JSON.stringify({ publishedFrom: since, maxPages: 3, fetchDetails: true, maxItems: 100 })
  const url = APIFY_AFDB_RUNSYNC + '?token=' + encodeURIComponent(token) + '&timeout=280'
  const text = await fetchText(url, { label: 'Apify AfDB scraper', method: 'POST', body, headers: { 'content-type': 'application/json', accept: 'application/json' } })
  let items: AfdbItem[]
  try { items = JSON.parse(text) } catch { throw new Error('Apify AfDB scraper: invalid JSON response') }
  if (!Array.isArray(items)) throw new Error('Apify AfDB scraper: unexpected response (not an array)')
  const out: Candidate[] = []
  for (const item of items) {
    const title = String(item.title || '').trim()
    if (!title) continue
    const keywords = Array.isArray(item.keywords) ? item.keywords : []
    const resolved = new Set<string>()
    for (const kw of keywords) {
      const m = marketFor(kw)
      if (m) resolved.add(m.code)
    }
    if (resolved.size !== 1) continue
    const country = [...resolved][0]
    const mapped = market(country)
    if (!mapped) continue
    const bodyText = String(item.description || title).replace(/\s+/g, ' ').trim()
    if (NOT_GOODS.test(title) || NOT_GOODS.test(bodyText)) continue
    const sector = sectorFor(title + ' ' + bodyText)
    if (sector.excluded || !sector.code) continue
    const externalId = String(item.nodeId ?? item.noticeUrl ?? title).slice(0, 80)
    const noticeUrl = item.noticeUrl ? String(item.noticeUrl) : 'https://www.afdb.org/en/projects-and-operations/procurement'
    out.push({
      sourceKey: 'afdb', sourceName: 'AfDB Procurement Notices', dataset: 'https://www.afdb.org/en/projects-and-operations/procurement (via Apify)',
      externalId, url: noticeUrl,
      reference: item.projectCode ? String(item.projectCode) : externalId,
      title, buyer: item.projectCode ? ('AfDB-financed project ' + String(item.projectCode)) : 'AfDB-financed project',
      buyerNote: 'The notice does not name the executing agency in the listing; read the notice document.',
      countryCode: country, text: bodyText, submissionMethod: item.noticeType ? String(item.noticeType) : 'Per AfDB notice',
      deadline: null, publishedAt: item.publicationDate ?? null,
      extra: { noticeType: item.noticeType ?? null, projectCode: item.projectCode ?? null, documents: item.documents ?? null },
    })
  }
  return out
}

function toOpportunity(c: Candidate, retrievedAt: string): Opportunity {
  const sector = sectorFor(c.title, c.text)
  const prefix = ID_PREFIX[c.sourceKey]
  const slug = slugify(prefix.toLowerCase() + '-' + c.externalId)
  const id = 'OPP-' + prefix + '-' + String(c.externalId).replace(/[^A-Za-z0-9-]/g, '-')
  const type = typeFor(c.title)
  const buyerType = c.sourceKey === 'worldbank' ? 'donor' : c.sourceKey === 'undp' ? 'un_agency' : 'government'
  const category = sector.name
  const status = ((): Opportunity['status'] => {
    if (!c.deadline) return 'open'
    const r = resolveDeadline(c.deadline, new Date())
    if (r.closingSoon) return 'closing_soon'
    return 'open'
  })()
  return {
    id, slug, reference: c.reference, title: c.title, buyer: c.buyer, buyerType, category,
    subcategory: null, type, country: c.countryCode, countryName: countryName(c.countryCode),
    state: null, city: null, summary: c.title, scope: null, publishedAt: c.publishedAt,
    deadline: c.deadline, status, verification: 'unreviewed', lastCheckedAt: null,
    currency: null, estimatedValue: null, valueBasis: null, tenderFee: null, bidSecurity: null,
    siteVisit: null, preBidMeeting: null, submissionMethod: c.submissionMethod, submissionAddress: null,
    contact: null, requirements: [{ id: 'R1', text: 'The notice document has not been read yet, so its mandatory requirements are unknown. Copy them out of the notice before any bid decision.', mandatory: true, kind: 'document', status: 'missing', sourcePage: null }],
    source: { name: c.sourceName, dataset: c.dataset, url: c.url, retrievedAt, externalId: String(c.externalId) },
    documents: [], amendments: [], tags: sector.code ? [sector.code] : [], isDemo: false,
    bidderScope: classifyBidderScope({ title: c.title, summary: c.title, scope: null, type, tags: sector.code ? [sector.code] : [] }),
  }
}

export interface DiscoveryResult {
  fetched: number; classified: number; open: number; created: number; updated: number; duplicates: number; skipped: number; unmapped: number
  sources: Record<string, { ok: boolean; candidates?: number; kept?: number; error?: string }>
  blocked: Record<string, string>
  storage: { target: 'supabase' | 'file'; written?: number; failed?: number; error?: string }
}

export async function runDiscovery(options: { limit?: number; days?: number; sources?: string[]; dryRun?: boolean; africaShare?: number } = {}): Promise<DiscoveryResult> {
  const limit = options.limit ?? 12
  const days = options.days ?? 120
  const dryRun = options.dryRun ?? false
  const defaultSources = ['worldbank', 'ted', 'undp']
  if (process.env.APIFY_TOKEN || process.env.AFDB_APIFY_TOKEN) defaultSources.push('afdb')
  const chosen = options.sources && options.sources.length ? options.sources : defaultSources
  const since = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10)
  const counts = { fetched: 0, classified: 0, open: 0, created: 0, updated: 0, duplicates: 0, skipped: 0, unmapped: 0, failedWrite: 0 }
  const runners: Record<string, () => Promise<Candidate[]>> = {
    worldbank: () => worldbankCandidates(since),
    ted: () => tedCandidates(),
    undp: () => undpCandidates(),
  }
  if (process.env.APIFY_TOKEN || process.env.AFDB_APIFY_TOKEN) runners.afdb = () => afdbCandidates()
  const sourceState: Record<string, any> = {}
  const pool = new Map<string, { candidate: Candidate; closes: number }>()
  for (const key of chosen) {
    if (key === 'afdb' && !(process.env.APIFY_TOKEN || process.env.AFDB_APIFY_TOKEN)) { sourceState[key] = { ok: false, error: 'APIFY_TOKEN is not set' }; continue }
    if (!runners[key]) { sourceState[key] = { ok: false, error: 'unknown source' }; continue }
    try {
      const candidates = await runners[key]()
      let kept = 0
      for (const cand of candidates) {
        counts.fetched += 1
        const sector = sectorFor(cand.title + ' ' + cand.text)
        if (sector.excluded) { counts.skipped += 1; continue }
        counts.classified += 1
        if (!sector.code) counts.unmapped += 1
        const closes = cand.deadline ? new Date(cand.deadline.local).getTime() : Infinity
        if (cand.deadline && (Number.isNaN(closes) || closes <= Date.now())) { counts.skipped += 1; continue }
        counts.open += 1
        kept += 1
        pool.set(key + ':' + cand.externalId, { candidate: cand, closes })
      }
      sourceState[key] = { ok: true, candidates: candidates.length, kept }
    } catch (e: any) {
      sourceState[key] = { ok: false, error: e && e.message }
    }
  }
  const ordered = [...pool.values()]
    .map((e) => ({ record: toOpportunity(e.candidate, new Date().toISOString()), closes: e.closes }))
    .sort((a, b) => a.closes - b.closes)

  // Keep African coverage high without dropping the rest of the world: merge
  // the two queues at a fixed share. A pure sort by closing date drowned the
  // African notices under the larger European book.
  const ranked = (() => {
    const share = Math.min(0.9, Math.max(0.1, options.africaShare ?? 0.65))
    const african = ordered.filter((entry) => AFRICA.has(entry.record.country))
    const global = ordered.filter((entry) => !AFRICA.has(entry.record.country))
    if (!african.length || !global.length) return ordered
    const ratio = share / (1 - share)
    const out: typeof ordered = []
    let a = 0
    let g = 0
    while (a < african.length || g < global.length) {
      const wantAfrican = a < african.length && (g >= global.length || a < Math.ceil((g + 1) * ratio))
      if (wantAfrican) out.push(african[a++])
      else out.push(global[g++])
    }
    return out
  })()

  const store = await load()
  // A hosted instance starts with an empty file store, so the records already in
  // the database are the ones a run must compare against.
  const remote = remoteConfigured() ? (await fetchRemoteOpportunities()) ?? [] : []
  const known = [...remote, ...store.opportunities]
  const knownIds = new Set(known.map((o) => o.id))
  const added: Opportunity[] = []

  // refresh existing
  const touched: Opportunity[] = []
  for (const entry of ranked) {
    const rec = entry.record
    const existing = known.find((o) => o.id === rec.id || (o.source?.externalId && o.source.externalId === rec.source.externalId))
    if (!existing) continue
    if (existing.id !== rec.id) { existing.id = rec.id }
    existing.title = rec.title
    existing.deadline = rec.deadline
    existing.source = { ...existing.source, ...rec.source }
    counts.updated += 1
    touched.push(existing)
  }

  for (const entry of ranked) {
    if (added.length >= limit) break
    const rec = entry.record
    if (knownIds.has(rec.id)) continue
    const dup = known.find((o) => o.reference === rec.reference && o.buyer === rec.buyer)
    if (dup) { counts.duplicates += 1; continue }
    store.opportunities.push(rec)
    known.push(rec)
    knownIds.add(rec.id)
    added.push(rec)
    counts.created += 1
  }

  if (!dryRun) {
    write(store)
  }

  // The file store is per instance, so a hosted run must also reach the database.
  let storage: DiscoveryResult['storage'] = { target: 'file' }
  if (remoteConfigured()) {
    if (dryRun) {
      storage = { target: 'supabase' }
    } else {
      const saved = await upsertRemoteOpportunities([...added, ...touched])
      storage = { target: 'supabase', written: saved.created + saved.updated, failed: saved.failed, error: saved.error }
      if (!saved.ok) counts.failedWrite = saved.failed
    }
  }

  return {
    fetched: counts.fetched, classified: counts.classified, open: counts.open,     created: counts.created, updated: counts.updated, duplicates: counts.duplicates, skipped: counts.skipped, unmapped: counts.unmapped,
    storage,
    sources: sourceState,
    blocked: ((): Record<string, string> => {
      const b: Record<string, string> = { ungm: 'Public site is a browser application with no anonymous notice feed or API; needs a registered supplier account.' }
      if (!(process.env.APIFY_TOKEN || process.env.AFDB_APIFY_TOKEN)) b.afdb = 'afdb.org returns a Cloudflare challenge to every anonymous request; set APIFY_TOKEN (Apify) to enable the AfDB connector.'
      return b
    })(),
  }
}
