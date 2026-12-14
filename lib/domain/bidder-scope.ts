import type { Opportunity } from './types.ts'

function fold(value: string): string {
  return String(value || '').toLowerCase()
}

const INDIVIDUAL_TERMS = [
  'individual consultant',
  'individual contractor',
  'individual expert',
  'individual services',
  'natural person',
  'sole proprietor',
  'personal services contract',
  'consultant (individual)',
]

const COMPANY_TERMS = [
  'company registration',
  'registered company',
  'legal entity',
  'bidder must be a company',
  'supplier must be registered',
  'firm registration',
  'corporate bidder',
]

export function classifyBidderScope(input: { title?: string; summary?: string; scope?: string | null; type?: string; tags?: string[] }): 'individual' | 'company' | 'any' {
  const text = fold([input.title, input.summary, input.scope, input.type, ...(input.tags ?? [])].join(' '))
  if (INDIVIDUAL_TERMS.some((t) => text.includes(t))) return 'individual'
  if (/\bindividual\b/.test(text) && /consult/.test(text)) return 'individual'
  if (COMPANY_TERMS.some((t) => text.includes(t))) return 'company'
  return 'any'
}

export function classifyBidderScopeForOpportunity(o: Opportunity): 'individual' | 'company' | 'any' {
  return classifyBidderScope({ title: o.title, summary: o.summary, scope: o.scope, type: o.type, tags: o.tags })
}