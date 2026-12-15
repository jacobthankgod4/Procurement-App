/**
 * Turn a notice into researched facts and a signed record.
 *
 * The pipeline is: open the source, copy what it states, score the evidence,
 * and only then sign the record. When the evidence is incomplete the record is
 * saved as in-progress and is not sold.
 *
 * The reviewer name says what actually happened. It is not a person unless a
 * person signs. The automated reader is recorded as such, and the verification
 * status is `source_confirmed`, not `verified`.
 */

import { aiConfigured, aiProvider, aiModel } from '../ai/extract.ts'
import { cloudflareChat } from '../ai/cloudflare.ts'
import { openaiChat } from '../ai/openai.ts'
import { parseJsonObject } from '../ai/notice.ts'
import type { Opportunity, Requirement, VerificationStatus } from '../domain/types.ts'
import { assessResearch, isGapStatement, type ResearchAssessment } from '../domain/research.ts'
import { readNotice } from './read-notice.ts'
import { normaliseFacts, researchPrompt, type ResearchFacts } from './facts.ts'

const AUTOMATED_REVIEWER = 'ProcureNow notice reader (automated)'

export interface ResearchOutcome {
  ok: boolean
  reason?: string
  /** Fields to write back. Merged over the existing record. */
  patch: Partial<Opportunity> & { requirements?: Requirement[] }
  assessment: ResearchAssessment
  facts: ResearchFacts | null
  reviewer: string
  verification: VerificationStatus
  sourceRead: boolean
}

function sameDocument(a: { name: string; url: string | null }, b: { name: string; url: string | null }) {
  const left = (a.url ?? a.name).toLowerCase()
  const right = (b.url ?? b.name).toLowerCase()
  return left === right
}

function feeOrGap(value: ResearchFacts['tenderFee'] | undefined, label: string, readOn: string) {
  if (value) return value
  return {
    required: false,
    amount: null,
    currency: null,
    note: `The notice text read on ${readOn} does not state a ${label}. Confirm it in the tender document before bidding.`,
  }
}

export async function researchOpportunity(record: Opportunity): Promise<ResearchOutcome> {
  const readOn = new Date().toISOString().slice(0, 10)
  const read = await readNotice(record)

  const baseline: Opportunity = { ...record }
  const baseAssessment = assessResearch(baseline)

  if (!read.ok && !read.bodyRead) {
    return {
      ok: false,
      reason: read.reason ?? 'The notice could not be read.',
      patch: {},
      assessment: baseAssessment,
      facts: null,
      reviewer: '',
      verification: record.verification,
      sourceRead: false,
    }
  }

  let facts: ResearchFacts | null = null
  if (aiConfigured() && read.text.length > 250) {
    const prompt = researchPrompt(read.text)
    const provider = aiProvider()
    const answer = provider === 'cloudflare' ? await cloudflareChat(prompt) : await openaiChat(prompt)
    if (answer.ok && answer.text) {
      const parsed = parseJsonObject(answer.text)
      if (parsed) facts = normaliseFacts(parsed)
    }
  }

  const documents = [...(facts?.documents ?? []), ...read.documents]
    .filter((doc) => doc.name)
    .reduce<{ name: string; url: string | null; kind: string }[]>((list, doc) => {
      if (!list.some((existing) => sameDocument(existing, doc))) {
        list.push({ name: doc.name, url: doc.url ?? null, kind: doc.url ? 'tender_document' : 'notice' })
      }
      return list
    }, [])
  if (!documents.length && record.source?.url) {
    documents.push({ name: 'Original notice', url: record.source.url, kind: 'notice' })
  }

  const requirements: Requirement[] = (facts?.requirements ?? [])
    // A model sometimes returns "the mandatory list is in the tender document"
    // as a requirement. That is a gap statement, not a buyer requirement, and it
    // must not be counted as one or it would upgrade the report tier.
    .filter((item) => !isGapStatement(item.text))
    .map((item, index) => ({
      id: 'R' + (index + 1),
      text: item.text,
      mandatory: item.mandatory,
      kind: item.kind,
      status: 'missing',
      sourcePage: null,
    }))

  // When the notice is read but the mandatory list lives in a gated tender
  // document, say that in the record instead of leaving the section blank.
  if (!requirements.length && documents.length) {
    requirements.push({
      id: 'GAP',
      text:
        'The public notice does not carry the mandatory list. Read it in the tender document linked on this record, ' +
        'or request it from the buyer contact, before you decide to bid.',
      mandatory: false,
      kind: 'submission',
      status: 'missing',
      sourcePage: null,
    })
  }

  const contact = (() => {
    if (read.contact?.email) {
      return {
        name: read.contact.name ?? facts?.contact?.name ?? null,
        email: read.contact.email,
        phone: read.contact.phone ?? facts?.contact?.phone ?? null,
      }
    }
    return facts?.contact ?? null
  })()

  const reviewer = read.bodyRead ? AUTOMATED_REVIEWER + ' - full notice body' : AUTOMATED_REVIEWER + ' - public notice page'
  const verification: VerificationStatus = 'source_confirmed'

  const patch: Partial<Opportunity> = {
    summary: facts?.summary && facts.summary.length > 40 ? facts.summary : record.summary,
    scope: facts?.scope || record.scope,
    requirements,
    documents,
    contact: contact ?? record.contact,
    submissionMethod: facts?.submissionMethod ?? read.submissionMethod ?? record.submissionMethod,
    submissionAddress: facts?.submissionAddress ?? read.submissionAddress ?? record.submissionAddress,
    tenderFee: feeOrGap(facts?.tenderFee, 'tender fee', readOn),
    bidSecurity: feeOrGap(facts?.bidSecurity, 'bid security', readOn),
    noticeExcerpt: read.excerpt || record.noticeExcerpt || null,
    noticeText: read.text || record.noticeText || null,
    reviewedBy: reviewer,
    reviewedAt: new Date().toISOString(),
    lastCheckedAt: new Date().toISOString(),
  }

  const provisional: Opportunity = {
    ...record,
    ...patch,
    requirements: requirements.length ? requirements : record.requirements,
    verification,
  }
  const assessment = assessResearch(provisional)

  // A record is signed only when every evidence step is done. Otherwise it is
  // saved as research-in-progress: the work is visible, the sale is not.
  const signed = assessment.stage === 'complete'
  const finalVerification = signed ? verification : record.verification
  const finalAssessment = signed
    ? assessment
    : assessResearch({ ...provisional, verification: finalVerification, reviewedBy: signed ? reviewer : null })

  return {
    ok: true,
    patch: {
      ...patch,
      verification: finalVerification,
      reviewedBy: signed ? reviewer : null,
      researchScore: finalAssessment.score,
      researchStage: finalAssessment.stage,
    },
    assessment: finalAssessment,
    facts,
    reviewer: signed ? reviewer : '',
    verification: finalVerification,
    sourceRead: true,
  }
}

export { aiModel }
