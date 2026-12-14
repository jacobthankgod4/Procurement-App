'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { getSession } from '@/lib/auth/session'
import { addSearch, addSupportRequest, inviteMember, markNotificationsRead, setApprovalStatus, toggleRequirement, toggleSaved, updateOrganisation } from '@/lib/data/store'
import { uploadDocumentRemote } from '@/lib/data/supabase-userdata'
import { sendEmail } from '@/lib/messaging/brevo'

export async function toggleSaveAction(formData: FormData) {
  const session = await getSession()
  if (!session) redirect('/login')
  const id = String(formData.get('opportunityId') ?? '')
  const watchlist = String(formData.get('watchlistId') ?? 'wl-interested')
  if (id) await toggleSaved(id, watchlist, session.organisationId)
  revalidatePath('/dashboard/watchlist')
}

const profileSchema = z.object({
  name: z.string().min(2),
  country: z.string().min(2),
  categories: z.string().optional(),
  products: z.string().optional(),
  services: z.string().optional(),
  coverage: z.string().optional(),
  years: z.coerce.number().int().min(0).max(200).optional(),
  certifications: z.string().optional(),
})

const split = (value?: string) =>
  (value ?? '')
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)

export async function updateProfileAction(formData: FormData) {
  const session = await getSession()
  if (!session) redirect('/login')
  const parsed = profileSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) redirect('/dashboard/profile?error=' + encodeURIComponent(parsed.error.issues[0].message))
  const data = parsed.data
  const categories = split(data.categories)
  const filled = [
    data.name,
    data.country,
    categories.length ? 'y' : '',
    data.products ? 'y' : '',
    data.services ? 'y' : '',
    data.coverage ? 'y' : '',
    data.certifications ? 'y' : '',
  ].filter(Boolean).length
  await updateOrganisation({
    name: data.name,
    country: data.country,
    categories,
    products: split(data.products),
    services: split(data.services),
    coverage: split(data.coverage),
    yearsOperating: data.years ?? null,
    certifications: split(data.certifications),
    profileComplete: Math.round((filled / 7) * 100),
  }, session.organisationId)
  revalidatePath('/dashboard/profile')
  redirect('/dashboard/profile?saved=1')
}

export async function setApprovalStatusAction(formData: FormData) {
  const session = await getSession()
  if (!session) redirect('/login')
  const workspaceId = String(formData.get('workspaceId') ?? '')
  const status = String(formData.get('status') ?? 'pending_approval') as 'draft' | 'pending_approval' | 'approved' | 'rejected'
  const note = String(formData.get('note') ?? '').trim() || null
  if (workspaceId) await setApprovalStatus(workspaceId, status, note, session.organisationId, session.userId)
  revalidatePath('/dashboard/approvals')
  redirect('/dashboard/approvals?sent=1')
}

export async function inviteMemberAction(formData: FormData) {
  const session = await getSession()
  if (!session) redirect('/login')
  const email = String(formData.get('email') ?? '').trim()
  const role = String(formData.get('role') ?? 'supplier_member')
  if (email) await inviteMember(email, role, session.organisationId, session.userId)
  revalidatePath('/dashboard/settings')
  redirect('/dashboard/settings?invited=1')
}

export async function markReadAction() {
  const session = await getSession()
  if (session) await markNotificationsRead(session.organisationId)
  revalidatePath('/dashboard/notifications')
}

export async function requirementAction(formData: FormData) {
  const session = await getSession()
  if (!session) redirect('/login')
  const opportunityId = String(formData.get('opportunityId') ?? '')
  const requirementId = String(formData.get('requirementId') ?? '')
  if (opportunityId && requirementId) await toggleRequirement(opportunityId, requirementId, session.organisationId)
  revalidatePath('/dashboard/workspace')
}

export async function saveSearchAction(formData: FormData) {
  const session = await getSession()
  if (!session) redirect('/login')
  const name = String(formData.get('name') ?? '').trim()
  const query = String(formData.get('query') ?? '').trim()
  if (!name) redirect('/dashboard/settings?error=' + encodeURIComponent('Give the search a name.'))
  await addSearch({
    name,
    query,
    category: (String(formData.get('category') ?? '') || null) as string | null,
    country: (String(formData.get('country') ?? '') || null) as string | null,
    frequency: 'daily',
  }, session.organisationId)
  revalidatePath('/dashboard/settings')
}

export async function supportRequestAction(formData: FormData) {
  const session = await getSession()
  if (!session) redirect('/login')
  const plan = String(formData.get('plan') ?? 'not chosen')
  const opportunity = String(formData.get('opportunity') ?? 'not named')
  const scope = String(formData.get('scope') ?? '')
  await addSupportRequest({ organisation: session.organisationId, plan, opportunity, scope }, session.organisationId, undefined)
  // Send a confirmation email when Brevo is configured. Failure is recorded but
  // does not block the request: the request is already saved in-app.
  if (session.email && !session.email.endsWith('.test')) {
    await sendEmail({
      to: session.email,
      subject: 'We received your bid support request',
      text:
        'Your bid support request has been recorded.\n\n' +
        'Package: ' + plan + '\n' +
        'Opportunity: ' + opportunity + '\n\n' +
        'A specialist will reply with a quotation before any payment.\n\n' +
        'ProcureNow',
    }).catch(() => undefined)
  }
  revalidatePath('/dashboard/support')
  redirect('/dashboard/support?sent=1')
}

export async function uploadDocumentAction(formData: FormData) {
  const session = await getSession()
  if (!session) redirect('/login')
  const file = formData.get('file')
  if (!(file instanceof File) || file.size === 0) {
    redirect('/dashboard/profile?error=' + encodeURIComponent('Choose a file first.'))
  }
  if (file.size > 10 * 1024 * 1024) {
    redirect('/dashboard/profile?error=' + encodeURIComponent('File is larger than 10 MB.'))
  }
  const kind = String(formData.get('kind') ?? 'other')
  const buffer = new Uint8Array(await file.arrayBuffer())
  const result = await uploadDocumentRemote(session.organisationId, file.name, kind, buffer, file.type || 'application/octet-stream')
  if (!result.ok) {
    redirect('/dashboard/profile?error=' + encodeURIComponent(result.reason ?? 'Upload failed.'))
  }
  revalidatePath('/dashboard/profile')
  redirect('/dashboard/profile?uploaded=1')
}
