'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { z } from 'zod'
import { getSession } from '@/lib/auth/session'
import { addSearch, addSupportRequest, markNotificationsRead, toggleRequirement, toggleSaved, updateOrganisation } from '@/lib/data/store'

export async function toggleSaveAction(formData: FormData) {
  const session = await getSession()
  if (!session) redirect('/login')
  const id = String(formData.get('opportunityId') ?? '')
  const watchlist = String(formData.get('watchlistId') ?? 'wl-interested')
  if (id) toggleSaved(id, watchlist)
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
  updateOrganisation({
    name: data.name,
    country: data.country,
    countryName: data.country,
    categories,
    products: split(data.products),
    services: split(data.services),
    coverage: split(data.coverage),
    yearsOperating: data.years ?? null,
    certifications: split(data.certifications),
    profileComplete: Math.round((filled / 7) * 100),
  })
  revalidatePath('/dashboard/profile')
  redirect('/dashboard/profile?saved=1')
}

export async function markReadAction() {
  markNotificationsRead()
  revalidatePath('/dashboard/notifications')
}

export async function requirementAction(formData: FormData) {
  const session = await getSession()
  if (!session) redirect('/login')
  const opportunityId = String(formData.get('opportunityId') ?? '')
  const requirementId = String(formData.get('requirementId') ?? '')
  if (opportunityId && requirementId) toggleRequirement(opportunityId, requirementId)
  revalidatePath('/dashboard/workspace')
}

export async function saveSearchAction(formData: FormData) {
  const session = await getSession()
  if (!session) redirect('/login')
  const name = String(formData.get('name') ?? '').trim()
  const query = String(formData.get('query') ?? '').trim()
  if (!name) redirect('/dashboard/settings?error=' + encodeURIComponent('Give the search a name.'))
  addSearch({
    name,
    query,
    category: (String(formData.get('category') ?? '') || null) as string | null,
    country: (String(formData.get('country') ?? '') || null) as string | null,
    frequency: 'daily',
  })
  revalidatePath('/dashboard/settings')
}

export async function supportRequestAction(formData: FormData) {
  const session = await getSession()
  if (!session) redirect('/login')
  addSupportRequest({
    organisation: session.organisationId,
    plan: String(formData.get('plan') ?? 'not chosen'),
    opportunity: String(formData.get('opportunity') ?? 'not named'),
    scope: String(formData.get('scope') ?? ''),
  })
  revalidatePath('/dashboard/support')
  redirect('/dashboard/support?sent=1')
}
