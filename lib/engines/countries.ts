/**
 * Country resolution for opportunity discovery. Ported from the console project.
 * Resolves a published country name or code to an ISO 3166-1 alpha-2 code and
 * a display name. No country list is invented: names come from Intl.DisplayNames.
 */

const display = new Intl.DisplayNames(['en'], { type: 'region' })

const ALPHA3: Record<string, string> = {
  NGA: 'NG', KEN: 'KE', GHA: 'GH', UGA: 'UG', TZA: 'TZ', ZMB: 'ZM', RWA: 'RW',
  ZAF: 'ZA', BWA: 'BW', ETH: 'ET', EGY: 'EG', USA: 'US', GBR: 'GB', DEU: 'DE',
  FRA: 'FR', NLD: 'NL', BEL: 'BE', ITA: 'IT', ESP: 'ES', CAN: 'CA', AUS: 'AU',
  IND: 'IN', CHN: 'CN', ARE: 'AE', TUR: 'TR', BRA: 'BR', CHE: 'CH', SWE: 'SE',
  NOR: 'NO', DNK: 'DK', FIN: 'FI', POL: 'PL', PRT: 'PT', AUT: 'AT', IRL: 'IE',
  JPN: 'JP', KOR: 'KR', SGP: 'SG', MYS: 'MY', THA: 'TH', VNM: 'VN', PHL: 'PH',
  IDN: 'ID', PAK: 'PK', BGD: 'BD', LKA: 'LK', NPL: 'NP', SAU: 'SA', QAT: 'QA',
  KWT: 'KW', OMN: 'OM', BHR: 'BH', JOR: 'JO', LBN: 'LB', ISR: 'IL', MAR: 'MA',
  TUN: 'TN', DZA: 'DZ', SEN: 'SN', CIV: 'CI', CMR: 'CM', COD: 'CD', MOZ: 'MZ',
  MWI: 'MW', ZWE: 'ZW', AGO: 'AO', SSD: 'SS', SDN: 'SD', SOM: 'SO', LBR: 'LR',
  SLE: 'SL', GMB: 'GM', GIN: 'GN', BEN: 'BJ', TGO: 'TG', BFA: 'BF', MLI: 'ML',
  NER: 'NE', TCD: 'TD', CAF: 'CF', COG: 'CG', GAB: 'GA', BDI: 'BI', ERI: 'ER',
  DJI: 'DJ', LBY: 'LY', MRT: 'MR', CPV: 'CV', STP: 'ST', SYC: 'SC', MUS: 'MU',
  MDG: 'MG', LSO: 'LS', SWZ: 'SZ', NAM: 'NA', COL: 'CO', PER: 'PE', CHL: 'CL',
  ARG: 'AR', MEX: 'MX', UKR: 'UA', ROU: 'RO', BGR: 'BG', GRC: 'GR', HRV: 'HR',
  SVN: 'SI', SVK: 'SK', CZE: 'CZ', HUN: 'HU', LTU: 'LT', LVA: 'LV', EST: 'EE',
  SRB: 'RS', BIH: 'BA', ALB: 'AL', MKD: 'MK', MDA: 'MD', GEO: 'GE', ARM: 'AM',
  AZE: 'AZ', KAZ: 'KZ', UZB: 'UZ', MNG: 'MN', KHM: 'KH', LAO: 'LA', MMR: 'MM',
  PNG: 'PG', FJI: 'FJ', IRQ: 'IQ', IRN: 'IR', AFG: 'AF', YEM: 'YE', SYR: 'SY',
}

const ALIASES: Record<string, string> = {
  'viet nam': 'VN', 'viet-nam': 'VN', 'lao pdr': 'LA', lao: 'LA',
  'russian federation': 'RU', russia: 'RU', 'türkiye': 'TR', turkiye: 'TR',
  'republic of korea': 'KR', 'korea, republic of': 'KR', 'south korea': 'KR',
  "korea, democratic people's republic of": 'KP', dprk: 'KP',
  'syrian arab republic': 'SY', 'iran, islamic republic of': 'IR',
  'tanzania, united republic of': 'TZ', tanzania: 'TZ',
  'moldova, republic of': 'MD', 'bolivia, plurinational state of': 'BO',
  'venezuela, bolivarian republic of': 'VE', 'czech republic': 'CZ',
  swaziland: 'SZ', eswatini: 'SZ', 'cape verde': 'CV', 'cabo verde': 'CV',
  "côte d'ivoire": 'CI', "cote d'ivoire": 'CI', 'ivory coast': 'CI',
  burma: 'MM', 'east timor': 'TL', 'timor-leste': 'TL',
  'united states of america': 'US', usa: 'US', 'u.s.a.': 'US', uk: 'GB',
  'great britain': 'GB', holland: 'NL', 'the netherlands': 'NL',
  'brunei darussalam': 'BN', 'hong kong sar': 'HK', macao: 'MO',
  'congo, democratic republic of the': 'CD', 'congo, democratic republic of': 'CD',
  'democratic republic of the congo': 'CD', 'dr congo': 'CD',
  'micronesia, federated states of': 'FM', micronesia: 'FM',
  'congo, republic of the': 'CG', 'republic of the congo': 'CG',
  palestine: 'PS', 'state of palestine': 'PS', vatican: 'VA',
}

const VALID = new Set<string>()
for (let first = 65; first <= 90; first += 1) {
  for (let second = 65; second <= 90; second += 1) {
    VALID.add(String.fromCharCode(first) + String.fromCharCode(second))
  }
}

let nameIndex: Map<string, string> | null = null
function index(): Map<string, string> {
  if (nameIndex) return nameIndex
  nameIndex = new Map()
  for (const code of VALID) {
    let name: string | undefined
    try { name = display.of(code) } catch { continue }
    if (!name || name.toUpperCase() === code || /unknown/i.test(name)) continue
    nameIndex.set(name.toLowerCase(), code)
  }
  return nameIndex
}

export function countryName(code: string): string | null {
  const value = String(code || '').toUpperCase()
  if (!VALID.has(value)) return null
  try {
    const name = display.of(value)
    if (!name || name.toUpperCase() === value || /unknown/i.test(name)) return null
    return name
  } catch { return null }
}

export function countryCodeForName(name: string): string | null {
  const text = String(name || '').trim().toLowerCase().replace(/\s+/g, ' ')
  if (!text) return null
  const idx = index()
  if (ALIASES[text]) return ALIASES[text]
  if (idx.has(text)) return idx.get(text) ?? null
  const head = text.split(/\s+[-–—(/]/)[0].trim()
  if (head && idx.has(head)) return idx.get(head) ?? null
  const hits = [...idx.entries()].filter(([entry]) => entry.startsWith(text) || text.startsWith(entry))
  return hits.length === 1 ? hits[0][1] : null
}

export function countryCodeForIso3(iso3: string): string | null {
  const key = String(iso3 || '').toUpperCase()
  if (ALPHA3[key]) return ALPHA3[key]
  if (VALID.has(key)) return key
  return null
}

import { buyerZone } from '../domain/deadline.ts'

export function market(code: string): { code: string; name: string; timeZone: string | null } | null {
  const value = String(code || '').toUpperCase()
  const name = countryName(value)
  if (!name) return null
  return { code: value, name, timeZone: buyerZone(value) }
}

export function marketFor(value: unknown): { code: string; name: string; timeZone: string | null } | null {
  const text = String(value || '').trim()
  if (!text) return null
  return market(countryCodeForName(text) ?? countryCodeForIso3(text) ?? '')
}
