/**
 * Read the original notice.
 *
 * Research means opening the source and copying what it says. This module knows
 * how to read each source the platform ingests, and it reports honestly when a
 * source is gated. It never invents a value.
 *
 *  - World Bank: the public API returns the full notice body and the contact.
 *  - UNDP: the public notice page is readable, but the tender document sits
 *    behind the supplier portal. We record the public facts and the document
 *    route, and we say the mandatory list is in that document.
 *  - TED: the notice page is protected by a browser challenge, so only the
 *    fields the API already published are used.
 *  - AfDB: the notice page may be behind a challenge; the listing fields stand.
 */

import type { Opportunity } from '../domain/types.ts'

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const TIMEOUT_MS = 45_000
const WORLDBANK_API = 'https://search.worldbank.org/api/v2/procnotices'

export type SourceKind = 'worldbank' | 'undp' | 'ted' | 'afdb' | 'other'

export interface NoticeDocument {
  name: string
  url: string | null
  kind: string
}

export interface NoticeRead {
  ok: boolean
  reason?: string
  sourceKind: SourceKind
  /** Plain text of the notice body, or the listing fields when the body is gated. */
  text: string
  /** A short verbatim excerpt, stored with the record as visible evidence. */
  excerpt: string
  documents: NoticeDocument[]
  contact: { name?: string | null; email?: string | null; phone?: string | null } | null
  submissionMethod: string | null
  submissionAddress: string | null
  /** True when the body we read contains the buyer's mandatory list. */
  bodyRead: boolean
}

const ENTITIES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '-', mdash: '-',
  rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', eacute: 'e', egrave: 'e', agrave: 'a',
  ccedil: 'c', ocirc: 'o', ucirc: 'u', icirc: 'i', ecirc: 'e', acirc: 'a', deg: 'o',
}

function decode(value: string): string {
  return value
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&([a-z]+);/gi, (m, name) => ENTITIES[String(name).toLowerCase()] ?? m)
}

export function htmlToText(html: string): string {
  const withoutBlocks = String(html ?? '')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<(?:br|\/p|\/div|\/li|\/tr|\/h[1-6])[^>]*>/gi, '\n')
  return decode(withoutBlocks.replace(/<[^>]+>/g, ' '))
    .replace(/\r/g, '')
    .replace(/[ \t\u00a0]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim()
}

function firstLine(text: string, max = 320): string {
  const clean = text.replace(/\s+/g, ' ').trim()
  return clean.length > max ? clean.slice(0, max).trimEnd() + '...' : clean
}

function emailIn(text: string): string | null {
  const match = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)
  return match ? match[0] : null
}

async function fetchText(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      redirect: 'follow',
      headers: { 'user-agent': UA, accept: 'text/html,application/json,*/*' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) return null
    return await res.text()
  } catch {
    return null
  }
}

function sourceKind(record: Opportunity): SourceKind {
  const name = String(record.source?.name ?? '').toLowerCase()
  if (name.includes('world bank')) return 'worldbank'
  if (name.includes('undp')) return 'undp'
  if (name.includes('ted')) return 'ted'
  if (name.includes('afdb')) return 'afdb'
  return 'other'
}

// ---------------------------------------------------------------- World Bank

interface WorldBankNotice {
  id?: string
  notice_text?: string
  contact_name?: string
  contact_email?: string
  contact_phone_no?: string
  contact_address?: string
  contact_organization?: string
  procurement_method_name?: string
  notice_type?: string
  bid_description?: string
  project_name?: string
  submission_deadline_date?: string
  submission_deadline_time?: string
}

async function readWorldBank(record: Opportunity): Promise<NoticeRead> {
  const external = record.source?.externalId || (record.source?.url?.match(/procurement-detail\/([^/?#]+)/) ?? [])[1]
  const base: NoticeRead = {
    ok: false,
    sourceKind: 'worldbank',
    text: '',
    excerpt: '',
    documents: [],
    contact: null,
    submissionMethod: record.submissionMethod,
    submissionAddress: null,
    bodyRead: false,
  }
  if (!external) return { ...base, reason: 'The World Bank notice id is not recorded.' }

  const raw = await fetchText(`${WORLDBANK_API}?format=json&id=${encodeURIComponent(external)}`)
  if (!raw) return { ...base, reason: 'The World Bank API did not answer.' }

  let notice: WorldBankNotice | null = null
  try {
    const payload = JSON.parse(raw)
    notice = Array.isArray(payload?.procnotices) ? payload.procnotices[0] : null
  } catch {
    return { ...base, reason: 'The World Bank API returned an unreadable answer.' }
  }
  if (!notice) return { ...base, reason: 'The World Bank API returned no notice for this id.' }

  const body = htmlToText(String(notice.notice_text ?? ''))
  const text = [notice.project_name, notice.bid_description, body].filter(Boolean).join('\n').trim()
  const contact = notice.contact_email || notice.contact_name
    ? {
        name: notice.contact_name ?? notice.contact_organization ?? null,
        email: notice.contact_email ?? emailIn(body),
        phone: notice.contact_phone_no ?? null,
      }
    : null

  return {
    ok: true,
    sourceKind: 'worldbank',
    text,
    excerpt: firstLine(body || String(notice.bid_description ?? '')),
    documents: body
      ? [{ name: 'Original notice text (World Bank)', url: record.source?.url ?? null, kind: 'notice' }]
      : [],
    contact,
    submissionMethod: notice.procurement_method_name ?? notice.notice_type ?? record.submissionMethod,
    submissionAddress: notice.contact_address ?? null,
    bodyRead: body.length > 400,
  }
}

// --------------------------------------------------------------------- UNDP

async function readUndp(record: Opportunity): Promise<NoticeRead> {
  const base: NoticeRead = {
    ok: false,
    sourceKind: 'undp',
    text: '',
    excerpt: '',
    documents: [],
    contact: null,
    submissionMethod: record.submissionMethod,
    submissionAddress: null,
    bodyRead: false,
  }
  if (!record.source?.url) return { ...base, reason: 'The UNDP notice address is not recorded.' }

  const html = await fetchText(record.source.url)
  if (!html) return { ...base, reason: 'The UNDP notice page did not answer.' }

  const text = htmlToText(html)
  const contactBlock = text.match(/Contact\s+([^\n]{3,160})/i)?.[1] ?? ''
  const email = emailIn(contactBlock) ?? emailIn(text)
  const contactName = contactBlock.split('-')[0]?.trim() || null

  const documents: NoticeDocument[] = []
  const sharepoint = html.match(/href="(https:\/\/undp\.sharepoint\.com\/[^"]+Negotiation[^"]*)"/i)?.[1]
  if (sharepoint) {
    documents.push({ name: 'Negotiation documents (UNDP SharePoint)', url: decode(sharepoint), kind: 'tender_document' })
  }
  const quicklink = record.source.url.includes('view_negotiation.cfm')
    ? record.source.url.replace('view_negotiation.cfm', 'view_negotiation_dlink.cfm')
    : null
  if (quicklink) {
    documents.push({ name: 'Tender document (supplier portal login required)', url: quicklink, kind: 'tender_document' })
  }
  documents.push({ name: 'Original UNDP notice', url: record.source.url, kind: 'notice' })

  return {
    ok: true,
    sourceKind: 'undp',
    text,
    excerpt: firstLine(text.slice(Math.max(0, text.indexOf(record.reference)), text.indexOf(record.reference) + 900) || text),
    documents,
    contact: email ? { name: contactName, email, phone: null } : null,
    submissionMethod: record.submissionMethod,
    submissionAddress: null,
    // The mandatory list is inside the tender document, not in the public page.
    bodyRead: false,
  }
}

// ------------------------------------------------------------------- others

async function readGeneric(record: Opportunity, kind: SourceKind): Promise<NoticeRead> {
  const documents: NoticeDocument[] = []
  if (record.source?.url) {
    documents.push({ name: 'Original notice', url: record.source.url, kind: 'notice' })
  }
  const html = record.source?.url ? await fetchText(record.source.url) : null
  const text = html ? htmlToText(html) : ''
  const usable = text.length > 400
  return {
    ok: Boolean(record.source?.url),
    sourceKind: kind,
    text: usable ? text : [record.title, record.summary].filter(Boolean).join('\n'),
    excerpt: firstLine(usable ? text : record.summary || record.title),
    documents,
    contact: emailIn(text) ? { name: null, email: emailIn(text), phone: null } : null,
    submissionMethod: record.submissionMethod,
    submissionAddress: null,
    bodyRead: usable && kind !== 'ted',
  }
}

export async function readNotice(record: Opportunity): Promise<NoticeRead> {
  switch (sourceKind(record)) {
    case 'worldbank':
      return readWorldBank(record)
    case 'undp':
      return readUndp(record)
    case 'ted':
      return readGeneric(record, 'ted')
    case 'afdb':
      return readGeneric(record, 'afdb')
    default:
      return readGeneric(record, 'other')
  }
}
