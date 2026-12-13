'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { getSession, canReview } from '@/lib/auth/session'
import { setVerification, verificationFor } from '@/lib/data/store'
import { CHECKLIST, canTransition, type VerificationRecord } from '@/lib/domain/verification'
import type { VerificationStatus } from '@/lib/domain/types'

const ALLOWED: VerificationStatus[] = [
  'unreviewed', 'under_review', 'source_confirmed', 'verified', 'needs_clarification',
  'corrected', 'deadline_changed', 'disputed', 'withdrawn', 'expired', 'archived',
]

const input = z.object({
  opportunityId: z.string().min(1),
  next: z.string().min(1),
  reviewer: z.string().min(2, 'Name the reviewer.'),
  notes: z.string().max(2000).optional(),
})

export async function reviewAction(formData: FormData) {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!session.preview && !canReview(session.role)) redirect('/dashboard')

  const parsed = input.safeParse(Object.fromEntries(formData))
  if (!parsed.success) {
    redirect('/admin/verification?error=' + encodeURIComponent(parsed.error.issues[0].message))
  }
  const { opportunityId, next, reviewer, notes } = parsed.data
  if (!ALLOWED.includes(next as VerificationStatus)) {
    redirect('/admin/verification?error=' + encodeURIComponent('Unknown status.'))
  }

  const existing = await verificationFor(opportunityId)
  const from = existing?.status ?? 'unreviewed'
  if (existing && !canTransition(from, next as VerificationStatus)) {
    redirect('/admin/verification?error=' + encodeURIComponent(`Cannot move from ${from} to ${next}.`))
  }

  const checklist = CHECKLIST.map((item) => ({
    item,
    done: formData.get(`check:${item}`) === 'on',
  }))

  if (next === 'verified' && checklist.some((c) => !c.done)) {
    redirect('/admin/verification?error=' + encodeURIComponent('Every checklist item must be ticked before a record can be verified.'))
  }

  const record: VerificationRecord = {
    opportunityId,
    status: existing?.status ?? 'unreviewed',
    reviewer,
    checkedAt: new Date().toISOString(),
    sourceUrl: existing?.sourceUrl ?? null,
    notes: notes ?? '',
    checklist,
  }

  await setVerification(record, next as VerificationStatus, undefined, session.preview ? undefined : undefined)
  revalidatePath('/admin/verification')
  revalidatePath('/opportunities')
  redirect('/admin/verification?saved=1')
}
