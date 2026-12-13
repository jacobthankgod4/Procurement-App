/**
 * Match score.
 *
 * The score says how well a notice fits a supplier profile. It is not an
 * eligibility decision and the UI never presents it as one: eligibility is
 * decided against the buyer's stated requirements, which a person confirms.
 */

import type { Confidence, Opportunity, Organisation } from './types'

const WEIGHTS = {
  category: 35,
  product: 20,
  location: 15,
  type: 10,
  profile: 10,
  documentation: 10,
}

function overlap(a: string[], b: string[]) {
  const left = a.map((x) => x.toLowerCase().trim()).filter(Boolean)
  const right = b.map((x) => x.toLowerCase().trim()).filter(Boolean)
  const hits = left.filter((x) => right.some((y) => y === x || y.includes(x) || x.includes(y)))
  return { hits, ratio: left.length ? hits.length / left.length : 0 }
}

export function scoreMatch(org: Organisation | null, opportunity: Opportunity): Confidence {
  if (!org) {
    return {
      score: 0,
      reasons: [{ label: 'Profile', ok: false, detail: 'No business profile yet, so no match can be calculated.' }],
      classification: 'insufficient_information',
    }
  }

  const reasons: { label: string; ok: boolean; detail: string }[] = []
  let score = 0

  const categoryHit = overlap([opportunity.category, opportunity.subcategory ?? ''], org.categories)
  if (categoryHit.hits.length) {
    score += WEIGHTS.category
    reasons.push({ label: 'Category', ok: true, detail: `Your profile covers ${opportunity.category.replace(/_/g, ' ')}.` })
  } else {
    reasons.push({ label: 'Category', ok: false, detail: 'Your profile does not list this category.' })
  }

  const text = `${opportunity.title} ${opportunity.summary} ${opportunity.tags.join(' ')}`
  const productHit = overlap(org.products.concat(org.services), text.split(/[^a-zA-Z]+/).filter((w) => w.length > 3))
  if (productHit.hits.length) {
    score += WEIGHTS.product * Math.min(1, productHit.ratio + 0.4)
    reasons.push({
      label: 'Products and services',
      ok: true,
      detail: `The notice mentions ${productHit.hits.slice(0, 3).join(', ')}.`,
    })
  } else {
    reasons.push({ label: 'Products and services', ok: false, detail: 'No product or service tag appears in the notice title or summary.' })
  }

  const place = [opportunity.countryName, opportunity.state ?? '', opportunity.city ?? ''].filter(Boolean)
  const locationHit = org.coverage.some((c) => place.some((p) => p && (p.toLowerCase().includes(c.toLowerCase()) || c.toLowerCase().includes(p.toLowerCase()))))
  if (locationHit) {
    score += WEIGHTS.location
    reasons.push({ label: 'Location', ok: true, detail: `You cover ${opportunity.countryName}${opportunity.state ? ', ' + opportunity.state : ''}.` })
  } else {
    reasons.push({ label: 'Location', ok: false, detail: `Your coverage does not yet include ${opportunity.countryName}.` })
  }

  if (['supply', 'itb', 'ifb', 'rfq'].includes(opportunity.type)) {
    score += WEIGHTS.type
    reasons.push({ label: 'Opportunity type', ok: true, detail: 'A supply or bid notice suits a product supplier.' })
  } else {
    reasons.push({ label: 'Opportunity type', ok: true, detail: `This is a ${opportunity.type.replace(/_/g, ' ')} notice; confirm the scope suits you.` })
  }

  score += Math.round((WEIGHTS.profile * org.profileComplete) / 100)
  reasons.push({
    label: 'Profile completeness',
    ok: org.profileComplete >= 70,
    detail: `${org.profileComplete}% complete. A fuller profile sharpens the match.`,
  })

  const mandatory = opportunity.requirements.filter((r) => r.mandatory)
  const evidenced = mandatory.filter((r) => r.status === 'satisfied').length
  if (mandatory.length === 0) {
    score += WEIGHTS.documentation
    reasons.push({ label: 'Required documents', ok: true, detail: 'No mandatory document is listed in the structured record yet.' })
  } else if (evidenced === mandatory.length) {
    score += WEIGHTS.documentation
    reasons.push({ label: 'Required documents', ok: true, detail: 'Every listed mandatory document is marked as held.' })
  } else {
    score += Math.round((WEIGHTS.documentation * evidenced) / mandatory.length)
    reasons.push({
      label: 'Required documents',
      ok: false,
      detail: `${mandatory.length - evidenced} mandatory document(s) not yet marked as held.` +
        (org.certifications.length ? '' : ' No certification is recorded on your profile.'),
    })
  }

  score = Math.max(0, Math.min(100, Math.round(score)))
  const classification: Confidence['classification'] = !categoryHit.hits.length
    ? 'unlikely'
    : mandatory.length > 0 && evidenced < mandatory.length
      ? 'missing_requirement'
      : score >= 70
        ? 'potentially_suitable'
        : 'requires_review'

  return { score, reasons, classification }
}

export const CLASSIFICATION_LABEL: Record<Confidence['classification'], string> = {
  potentially_suitable: 'Potentially suitable',
  requires_review: 'Requires further review',
  missing_requirement: 'Missing an important requirement',
  unlikely: 'Unlikely to qualify',
  insufficient_information: 'Insufficient information',
}
