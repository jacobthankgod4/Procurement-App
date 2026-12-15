/**
 * Deadline resolution.
 *
 * A deadline is only a fact when its zone is known. The source text is read for
 * a stated zone; when it states none the buyer country's single civil time may
 * be used, and that use is labelled as an assumption. A country with several
 * zones gets no guess: the instant stays unconfirmed.
 */

import type { Deadline } from './types'

const ZONES: { re: RegExp; zone: string; label: string }[] = [
  { re: /\bWAT\b/, zone: 'Africa/Lagos', label: 'WAT' },
  { re: /\bwest\s+africa(?:n)?\s+time\b/i, zone: 'Africa/Lagos', label: 'West Africa Time' },
  { re: /\bEAT\b/, zone: 'Africa/Nairobi', label: 'EAT' },
  { re: /\beast\s+africa(?:n)?\s+time\b/i, zone: 'Africa/Nairobi', label: 'East Africa Time' },
  { re: /\bCAT\b/, zone: 'Africa/Maputo', label: 'CAT' },
  { re: /\bSAST\b/, zone: 'Africa/Johannesburg', label: 'SAST' },
  { re: /\bCET\b/, zone: 'Europe/Brussels', label: 'CET' },
  { re: /\bCEST\b/, zone: 'Europe/Brussels', label: 'CEST' },
  { re: /\bbruxelles\b|\bbrussels\s+time\b/i, zone: 'Europe/Brussels', label: 'Brussels time' },
  { re: /\bnew\s+york\s+time\b/i, zone: 'America/New_York', label: 'New York time' },
  { re: /\bgeneva\s+time\b/i, zone: 'Europe/Zurich', label: 'Geneva time' },
  { re: /\bGMT\b/, zone: 'UTC', label: 'GMT' },
  { re: /\bUTC\b/, zone: 'UTC', label: 'UTC' },
]

/** Countries with one national civil time. Multi-zone states are left out. */
export const COUNTRY_ZONES: Record<string, string> = {
  NG: 'Africa/Lagos', GH: 'Africa/Accra', KE: 'Africa/Nairobi', UG: 'Africa/Kampala',
  TZ: 'Africa/Dar_es_Salaam', ZM: 'Africa/Lusaka', RW: 'Africa/Kigali', ZA: 'Africa/Johannesburg',
  BW: 'Africa/Gaborone', NA: 'Africa/Windhoek', MW: 'Africa/Blantyre', MZ: 'Africa/Maputo',
  ZW: 'Africa/Harare', AO: 'Africa/Luanda', ET: 'Africa/Addis_Ababa', EG: 'Africa/Cairo',
  TN: 'Africa/Tunis', DZ: 'Africa/Algiers', MA: 'Africa/Casablanca', SN: 'Africa/Dakar',
  GM: 'Africa/Banjul', GN: 'Africa/Conakry', SL: 'Africa/Freetown', LR: 'Africa/Monrovia',
  CI: 'Africa/Abidjan', BF: 'Africa/Ouagadougou', ML: 'Africa/Bamako', NE: 'Africa/Niamey',
  BJ: 'Africa/Porto-Novo', TG: 'Africa/Lome', CM: 'Africa/Douala', GA: 'Africa/Libreville',
  CG: 'Africa/Brazzaville', CD: 'Africa/Kinshasa', CF: 'Africa/Bangui', TD: 'Africa/Ndjamena',
  MR: 'Africa/Nouakchott', SS: 'Africa/Juba', SD: 'Africa/Khartoum', DJ: 'Africa/Djibouti',
  SO: 'Africa/Mogadishu', ER: 'Africa/Asmara', MG: 'Indian/Antananarivo', MU: 'Indian/Mauritius',
  GB: 'Europe/London', IE: 'Europe/Dublin', PT: 'Europe/Lisbon', FR: 'Europe/Paris',
  BE: 'Europe/Brussels', NL: 'Europe/Amsterdam', DE: 'Europe/Berlin', IT: 'Europe/Rome',
  ES: 'Europe/Madrid', AT: 'Europe/Vienna', CH: 'Europe/Zurich', DK: 'Europe/Copenhagen',
  NO: 'Europe/Oslo', SE: 'Europe/Stockholm', FI: 'Europe/Helsinki', PL: 'Europe/Warsaw',
  CZ: 'Europe/Prague', SK: 'Europe/Bratislava', HU: 'Europe/Budapest', RO: 'Europe/Bucharest',
  BG: 'Europe/Sofia', GR: 'Europe/Athens', HR: 'Europe/Zagreb', RS: 'Europe/Belgrade',
  TR: 'Europe/Istanbul', UA: 'Europe/Kyiv', CN: 'Asia/Shanghai', JP: 'Asia/Tokyo',
  KR: 'Asia/Seoul', SG: 'Asia/Singapore', MY: 'Asia/Kuala_Lumpur', TH: 'Asia/Bangkok',
  VN: 'Asia/Ho_Chi_Minh', PH: 'Asia/Manila', PK: 'Asia/Karachi', BD: 'Asia/Dhaka',
  LK: 'Asia/Colombo', AE: 'Asia/Dubai', SA: 'Asia/Riyadh', QA: 'Asia/Qatar', KW: 'Asia/Kuwait',
  OM: 'Asia/Muscat', BH: 'Asia/Bahrain', JO: 'Asia/Amman', LB: 'Asia/Beirut', IQ: 'Asia/Baghdad',
  AR: 'America/Argentina/Buenos_Aires', CL: 'America/Santiago', PE: 'America/Lima', CO: 'America/Bogota',
  NZ: 'Pacific/Auckland',
}

export function buyerZone(country: string): string | null {
  return COUNTRY_ZONES[country.toUpperCase()] ?? null
}

export function statedZone(text: string | null | undefined) {
  const body = String(text || '')
  for (const token of ZONES) {
    const match = body.match(token.re)
    if (match) {
      const start = Math.max(0, (match.index ?? 0) - 30)
      return { timeZone: token.zone, label: token.label, evidence: body.slice(start, start + 90).trim() }
    }
  }
  return null
}

/** Build the stored deadline from a published wall clock and the source text. */
export function planDeadline(input: {
  local: string
  text?: string | null
  country: string
  dateOnly?: boolean
}): Deadline {
  const { local, text, country, dateOnly } = input
  const stated = statedZone(text)
  if (stated) {
    return {
      local,
      timeZone: stated.timeZone,
      source: 'notice text',
      evidence: stated.evidence,
      note: `Time zone taken from the notice (${stated.label}).${dateOnly ? ' Date only; 23:59 is used for ordering.' : ''}`,
    }
  }
  const zone = buyerZone(country)
  if (!zone) {
    return {
      local,
      timeZone: null,
      source: 'unstated',
      evidence: null,
      note: `The source states no time zone and no single civil time is recorded for ${country}. Confirm the zone on the notice.`,
    }
  }
  return {
    local,
    timeZone: zone,
    source: 'buyer country',
    evidence: null,
    note: `The source states no time zone. Read in the buyer country zone (${zone}) as an assumption, not an observation.`,
  }
}

export interface ResolvedDeadline {
  valid: boolean
  utc?: string
  hoursLeft?: number
  expired?: boolean
  closingSoon?: boolean
  note?: string
}

export function resolveDeadline(deadline: Deadline | null, now = new Date()): ResolvedDeadline {
  if (!deadline) return { valid: false, note: 'No deadline published.' }
  if (!deadline.timeZone) {
    return { valid: false, note: 'The time zone is not evidenced, so the instant cannot be fixed.' }
  }
  const [date, time = '23:59'] = deadline.local.split(/[T ]/)
  const guess = new Date(`${date}T${time}:00Z`)
  if (Number.isNaN(guess.getTime())) return { valid: false, note: 'Unreadable deadline.' }
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: deadline.timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  const parts = Object.fromEntries(formatter.formatToParts(guess).map((p) => [p.type, p.value]))
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour === '24' ? '00' : parts.hour),
    Number(parts.minute),
    Number(parts.second),
  )
  const utc = new Date(guess.getTime() - (asUtc - guess.getTime()))
  const ms = utc.getTime() - now.getTime()
  return {
    valid: true,
    utc: utc.toISOString(),
    hoursLeft: Math.round((ms / 3600000) * 10) / 10,
    expired: ms <= 0,
    closingSoon: ms > 0 && ms < 72 * 3600000,
  }
}

export const ZONE_LABELS: Record<string, string> = {
  'Africa/Lagos': 'WAT',
  'Africa/Accra': 'GMT',
  'Africa/Nairobi': 'EAT',
  'Africa/Kampala': 'EAT',
  'Africa/Dar_es_Salaam': 'EAT',
  'Africa/Lusaka': 'CAT',
  'Africa/Kigali': 'CAT',
  'Africa/Maputo': 'CAT',
  'Africa/Johannesburg': 'SAST',
  'Europe/London': 'GMT',
  'Europe/Brussels': 'CET',
  'Europe/Paris': 'CET',
  'Europe/Zurich': 'CET',
  'America/New_York': 'New York time',
  'America/Washington': 'Washington time',
  'Europe/Amsterdam': 'CET',
  'Europe/Berlin': 'CET',
  'Europe/Rome': 'CET',
  'Europe/Madrid': 'CET',
  'Asia/Dubai': 'GST',
  UTC: 'UTC',
}

export function zoneLabel(zone: string | null | undefined): string {
  if (!zone) return 'zone not stated'
  return ZONE_LABELS[zone] ?? zone
}

/** Show a stored wall-clock value ("2026-12-18T11:00 Africa/Lagos") as readable text. */
export function formatLocal(value: string | null | undefined): string {
  if (!value) return 'Not stated'
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?(?:\s+([A-Za-z]+\/[A-Za-z_]+))?$/)
  if (!match) return String(value)
  const date = new Date(`${match[1]}-${match[2]}-${match[3]}T00:00:00Z`)
  const dateText = Number.isNaN(date.getTime())
    ? `${match[1]}-${match[2]}-${match[3]}`
    : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
  if (!match[4]) return dateText
  return `${dateText}, ${match[4]}:${match[5]}${match[6] ? ' ' + zoneLabel(match[6]) : ''}`
}

export function formatDeadline(deadline: Deadline | null): string {
  if (!deadline) return 'Not published'
  return `${formatLocal(deadline.local)} · ${zoneLabel(deadline.timeZone)}`
}

/**
 * The same closing instant shown in another zone, for a supplier who works in
 * it. The published wall clock and its own zone stay on the page; this is an
 * aid, not a replacement.
 */
export function deadlineInZone(deadline: Deadline | null, zone: string, label = ''): string | null {
  const resolved = resolveDeadline(deadline)
  if (!resolved.valid || !resolved.utc) return null
  try {
    const text = new Intl.DateTimeFormat('en-GB', {
      timeZone: zone,
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(new Date(resolved.utc))
    return label ? `${text} ${label}` : text
  } catch {
    return null
  }
}

/** The closing wall clock as published, with no assumed conversion. */
export function publishedDeadline(deadline: Deadline | null): string {
  if (!deadline) return 'Not published'
  return deadline.timeZone ? formatDeadline(deadline) : `${formatLocal(deadline.local)} · ${deadline.source === 'unstated' ? 'zone not stated' : 'zone unconfirmed'}`
}
