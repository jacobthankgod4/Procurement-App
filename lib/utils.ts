import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Money is shown in the market's own currency; no rate is invented. */
export function money(amount: number | null | undefined, currency = 'NGN', locale = 'en-NG') {
  if (amount === null || amount === undefined) return 'Not stated'
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(amount)
}

export function compact(amount: number | null | undefined, currency = 'NGN') {
  if (amount === null || amount === undefined) return '—'
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(amount) + ' ' + currency
}

const ACRONYMS = new Set(['rfp', 'rfq', 'itb', 'ifb', 'eoi', 'reoi', 'rfi', 'ict', 'ngo', 'sme', 'vat'])
const SMALL = new Set(['and', 'of', 'for', 'the', 'in', 'on', 'to', 'at', 'by'])

export function titleCase(value: string) {
  return value
    .replace(/[_-]+/g, ' ')
    .trim()
    .split(/\s+/)
    .map((word, index) => {
      const lower = word.toLowerCase()
      if (ACRONYMS.has(lower)) return word.toUpperCase()
      if (index > 0 && SMALL.has(lower)) return lower
      return word.charAt(0).toUpperCase() + word.slice(1)
    })
    .join(' ')
}

export function plural(count: number, one: string, many = one + 's') {
  return `${count} ${count === 1 ? one : many}`
}

/**
 * Accept only a path on this site as a post-login destination.
 *
 * `//host`, a backslash or a scheme would turn "login, then continue" into an
 * open redirect, so anything that is not a plain "/..." path is discarded.
 */
export function safeInternalPath(value: unknown): string | null {
  const path = typeof value === 'string' ? value.trim() : ''
  if (!path.startsWith('/')) return null
  if (path.startsWith('//') || path.includes('\\') || /[\r\n]/.test(path)) return null
  return path
}
