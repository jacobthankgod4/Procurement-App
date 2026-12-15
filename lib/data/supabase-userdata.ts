import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { remoteConfigured } from './supabase-opportunities.ts'
import type { Opportunity, Organisation, Order, SavedSearch, Watchlist } from '../domain/types.ts'
import type { VerificationRecord } from '../domain/verification.ts'
import type { VerificationStatus } from '../domain/types.ts'
function countryName(code: string): string {
  try {
    return new Intl.DisplayNames(['en'], { type: 'region' }).of(code) || code
  } catch {
    return code
  }
}

function db(): SupabaseClient {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export function userDataConfigured(): boolean {
  return remoteConfigured()
}

export async function getUserOrgId(userId: string): Promise<string | null> {
  if (!userDataConfigured()) return null
  try {
    const { data } = await db().from('profiles').select('organisation_id').eq('id', userId).maybeSingle()
    return data?.organisation_id ? String(data.organisation_id) : null
  } catch {
    return null
  }
}

async function orgRow(orgId: string) {
  const { data } = await db().from('organisations').select('*').eq('id', orgId).maybeSingle()
  return data
}

async function supplierRow(orgId: string) {
  const { data } = await db().from('supplier_profiles').select('*').eq('organisation_id', orgId).maybeSingle()
  return data
}

export async function getOrganisation(orgId: string): Promise<Organisation | null> {
  if (!userDataConfigured()) return null
  try {
    const o = await orgRow(orgId)
    if (!o) return null
    const s = await supplierRow(orgId)
    return {
      id: String(o.id),
      name: String(o.name),
      country: String(o.country_code),
      countryName: o.country_code ? (countryName(String(o.country_code)) || String(o.country_code)) : '',
      registeredNumber: o.registered_number ?? null,
      categories: Array.isArray(s?.categories) ? s.categories : [],
      products: Array.isArray(s?.products) ? s.products : [],
      services: Array.isArray(s?.services) ? s.services : [],
      coverage: Array.isArray(s?.coverage) ? s.coverage : [],
      yearsOperating: s?.years_operating ?? null,
      certifications: Array.isArray(s?.certifications) ? s.certifications : [],
      profileComplete: Number(o.profile_complete ?? 0),
      plan: (o.plan ?? 'free') as Organisation['plan'],
      profileSavedAt: s?.updated_at ? String(s.updated_at) : null,
      accountType: (o.account_type === 'individual' ? 'individual' : 'company') as Organisation['accountType'],
      approvalPolicy: (o.approval_policy && typeof o.approval_policy === 'object') ? o.approval_policy : { requireApprovalForBid: false, approvers: [] },
    }
  } catch {
    return null
  }
}

export async function ensureOrganisationForUser(userId: string, email: string, name: string, company: string, country: string, accountType: 'individual' | 'company' = 'company'): Promise<string | null> {
  if (!userDataConfigured()) return null
  try {
    // Profile may already exist.
    const { data: existingProfile } = await db().from('profiles').select('organisation_id').eq('id', userId).maybeSingle()
    if (existingProfile?.organisation_id) return String(existingProfile.organisation_id)

    const code = (country || '').slice(0, 2).toUpperCase() || 'NG'
    const { data: org, error: orgErr } = await db().from('organisations').insert({
      name: company || name || 'Supplier',
      country_code: code,
      plan: 'free',
      profile_complete: 0,
      account_type: accountType,
    }).select('id').single()
    if (orgErr || !org) return null

    await db().from('profiles').upsert({
      id: userId,
      organisation_id: org.id,
      full_name: name,
      email,
      role: 'supplier_owner',
    })
    await db().from('organisation_members').upsert({
      organisation_id: org.id,
      profile_id: userId,
      role: 'supplier_owner',
    })
    // default watchlist
    try { await db().from('watchlists').insert({ organisation_id: org.id, name: 'Interested' }) } catch { /* ignore */ }
    return String(org.id)
  } catch {
    return null
  }
}

export async function updateOrganisationRemote(orgId: string, patch: Partial<Organisation>): Promise<Organisation | null> {
  if (!userDataConfigured()) return null
  try {
    const o = await orgRow(orgId)
    if (!o) return null
    await db().from('organisations').update({
      name: patch.name ?? o.name,
      country_code: patch.country ?? o.country_code,
      profile_complete: patch.profileComplete ?? o.profile_complete,
      plan: patch.plan ?? o.plan,
      account_type: patch.accountType ?? o.account_type ?? 'company',
      approval_policy: patch.approvalPolicy ?? o.approval_policy ?? { requireApprovalForBid: false, approvers: [] },
      updated_at: new Date().toISOString(),
    }).eq('id', orgId)
    await db().from('supplier_profiles').upsert({
      organisation_id: orgId,
      categories: patch.categories ?? (await supplierRow(orgId))?.categories ?? [],
      products: patch.products ?? (await supplierRow(orgId))?.products ?? [],
      services: patch.services ?? (await supplierRow(orgId))?.services ?? [],
      coverage: patch.coverage ?? (await supplierRow(orgId))?.coverage ?? [],
      years_operating: patch.yearsOperating ?? (await supplierRow(orgId))?.years_operating ?? null,
      certifications: patch.certifications ?? (await supplierRow(orgId))?.certifications ?? [],
      updated_at: new Date().toISOString(),
    })
    return await getOrganisation(orgId)
  } catch {
    return null
  }
}

export async function getSavedIds(orgId: string): Promise<string[]> {
  if (!userDataConfigured()) return []
  try {
    const { data } = await db().from('saved_opportunities').select('opportunity_id, opportunities(slug)').eq('organisation_id', orgId)
    return (data ?? []).map((r: any) => r.opportunities?.slug ?? r.opportunity_id).filter(Boolean)
  } catch {
    return []
  }
}

export async function toggleSavedRemote(orgId: string, opportunitySlug: string, watchlistId?: string): Promise<{ saved: boolean } | null> {
  if (!userDataConfigured()) return null
  try {
    // resolve opportunity uuid
    const { data: opp } = await db().from('opportunities').select('id').eq('slug', opportunitySlug).maybeSingle()
    if (!opp) return null
    // default watchlist
    let wlId = watchlistId
    if (!wlId) {
      const { data: wl } = await db().from('watchlists').select('id').eq('organisation_id', orgId).limit(1).maybeSingle()
      wlId = wl?.id
      if (!wlId) {
        const { data: created } = await db().from('watchlists').insert({ organisation_id: orgId, name: 'Interested' }).select('id').single()
        wlId = created?.id
      }
    }
    const { data: existing } = await db().from('saved_opportunities').select('opportunity_id').eq('organisation_id', orgId).eq('opportunity_id', opp.id).maybeSingle()
    if (existing) {
      await db().from('saved_opportunities').delete().eq('organisation_id', orgId).eq('opportunity_id', opp.id)
      return { saved: false }
    }
    await db().from('saved_opportunities').insert({ organisation_id: orgId, opportunity_id: opp.id, watchlist_id: wlId ?? null })
    return { saved: true }
  } catch {
    return null
  }
}

export async function getSearches(orgId: string): Promise<SavedSearch[]> {
  if (!userDataConfigured()) return []
  try {
    const { data } = await db().from('saved_searches').select('*').eq('organisation_id', orgId)
    return (data ?? []).map((r: any) => ({
      id: String(r.id),
      name: String(r.name),
      query: r.query ?? '',
      category: r.category ?? null,
      country: r.country_code ?? null,
      frequency: (r.frequency ?? 'daily') as SavedSearch['frequency'],
    }))
  } catch {
    return []
  }
}

export async function addSearchRemote(orgId: string, input: Omit<SavedSearch, 'id'>): Promise<SavedSearch | null> {
  if (!userDataConfigured()) return null
  try {
    const { data } = await db().from('saved_searches').insert({
      organisation_id: orgId,
      name: input.name,
      query: input.query,
      category: input.category,
      country_code: input.country,
      frequency: input.frequency,
    }).select('*').single()
    if (!data) return null
    return { id: String(data.id), name: String(data.name), query: data.query ?? '', category: data.category ?? null, country: data.country_code ?? null, frequency: data.frequency ?? 'daily' }
  } catch {
    return null
  }
}

export async function removeSearchRemote(orgId: string, id: string): Promise<boolean> {
  if (!userDataConfigured()) return false
  try {
    await db().from('saved_searches').delete().eq('id', id).eq('organisation_id', orgId)
    return true
  } catch {
    return false
  }
}

export async function creditBalanceRemote(orgId: string): Promise<number | null> {
  if (!userDataConfigured()) return null
  try {
    const { data } = await db().from('report_credit_ledger').select('quantity').eq('organisation_id', orgId)
    if (!data) return 0
    return data.reduce((sum: number, r: any) => sum + Number(r.quantity ?? 0), 0)
  } catch {
    return null
  }
}

export async function redeemBundleCreditRemote(orgId: string, slug: string): Promise<{ ok: boolean; reason?: string }> {
  if (!userDataConfigured()) return { ok: false, reason: 'Supabase not configured.' }
  try {
    const balance = await creditBalanceRemote(orgId)
    if (balance === null || balance <= 0) return { ok: false, reason: 'No report credits are left on this account.' }
    // duplicate redemption check
    const { data: existing } = await db().from('report_credit_ledger').select('id').eq('organisation_id', orgId).eq('credit_type', 'redemption').eq('opportunity_slug', slug)
    if (existing && existing.length > 0) return { ok: false, reason: 'That report is already unlocked.' }
    await db().from('report_credit_ledger').insert({
      organisation_id: orgId,
      credit_type: 'redemption',
      quantity: -1,
      opportunity_slug: slug,
      currency: 'NGN',
      note: 'Bundle credit redeemed for notice-tier report.',
    })
    return { ok: true }
  } catch (e: any) {
    return { ok: false, reason: e?.message ?? 'Redemption failed.' }
  }
}

export async function getOrders(orgId: string): Promise<Order[]> {
  if (!userDataConfigured()) return []
  try {
    const { data } = await db().from('orders').select('*').eq('organisation_id', orgId).order('created_at', { ascending: false })
    return (data ?? []).map((r: any) => ({
      id: String(r.id),
      reference: String(r.reference),
      productId: String(r.plan_id),
      amount: Number(r.amount),
      currency: String(r.currency),
      status: r.status,
      provider: r.provider,
      providerReference: r.provider_reference ?? null,
      opportunitySlug: r.opportunity_slug ?? null,
      createdAt: String(r.created_at),
      paidAt: r.paid_at ?? null,
    }))
  } catch {
    return []
  }
}

export async function addOrderRemote(orgId: string, order: Order): Promise<boolean> {
  if (!userDataConfigured()) return false
  try {
    await db().from('orders').insert({
      id: order.id,
      organisation_id: orgId,
      reference: order.reference,
      plan_id: order.productId,
      amount: order.amount,
      currency: order.currency,
      status: order.status,
      provider: order.provider,
      provider_reference: order.providerReference,
      opportunity_slug: order.opportunitySlug ?? null,
      created_at: order.createdAt,
      paid_at: order.paidAt,
    })
    return true
  } catch {
    return false
  }
}

export async function findOrderRemote(reference: string): Promise<Order | null> {
  if (!userDataConfigured()) return null
  try {
    const { data } = await db().from('orders').select('*').eq('reference', reference).maybeSingle()
    if (!data) return null
    return {
      id: String(data.id),
      reference: String(data.reference),
      productId: String(data.plan_id),
      amount: Number(data.amount),
      currency: String(data.currency),
      status: data.status,
      provider: data.provider,
      providerReference: data.provider_reference ?? null,
      opportunitySlug: data.opportunity_slug ?? null,
      createdAt: String(data.created_at),
      paidAt: data.paid_at ?? null,
    }
  } catch {
    return null
  }
}

export async function markOrderPaidRemote(reference: string, providerReference: string): Promise<{ ok: boolean; reason?: string; order?: Order }> {
  if (!userDataConfigured()) return { ok: false, reason: 'Supabase not configured.' }
  try {
    const { data: row } = await db().from('orders').select('*').eq('reference', reference).maybeSingle()
    if (!row) return { ok: false, reason: 'Unknown order reference.' }
    const order = await findOrderRemote(reference)
    if (!order) return { ok: false, reason: 'Unknown order reference.' }
    if (order.status === 'paid') return { ok: true, order }
    if (order.status === 'failed' || order.status === 'abandoned') return { ok: false, reason: `Order is ${order.status} and cannot be paid.` }
    await db().from('orders').update({ status: 'paid', paid_at: new Date().toISOString(), provider_reference: providerReference }).eq('reference', reference)

    const orgId = String(row.organisation_id)
    // Bundle: grant exactly five credits to the immutable ledger.
    if (order.productId === 'report_bundle') {
      await db().from('report_credit_ledger').insert({
        organisation_id: orgId,
        order_id: row.id,
        credit_type: 'bundle_grant',
        quantity: 5,
        currency: order.currency,
        note: 'Five-report bundle paid and verified.',
      })
    }
    // Receipt record.
    await db().from('receipts').upsert({
      order_id: row.id,
      organisation_id: orgId,
      product_name: order.productId,
      amount: order.amount,
      currency: order.currency,
    }, { onConflict: 'order_id' })
    // Outbox: receipt email.
    await db().from('notification_outbox').insert({
      organisation_id: orgId,
      channel: 'email',
      recipient: '',
      template: 'receipt',
      payload: { reference: order.reference, amount: order.amount, currency: order.currency },
      status: 'pending',
    })

    const updated = await findOrderRemote(reference)
    return { ok: true, order: updated ?? order }
  } catch (e: any) {
    return { ok: false, reason: e?.message ?? 'Update failed.' }
  }
}

export async function getVerification(orgId: string, opportunitySlug: string): Promise<VerificationRecord | null> {
  if (!userDataConfigured()) return null
  try {
    const { data: opp } = await db().from('opportunities').select('id').eq('slug', opportunitySlug).maybeSingle()
    if (!opp) return null
    const { data } = await db().from('verification_records').select('*').eq('opportunity_id', opp.id).order('checked_at', { ascending: false }).limit(1).maybeSingle()
    if (!data) return null
    return {
      opportunityId: opportunitySlug,
      status: data.status,
      reviewer: data.reviewer ?? null,
      checkedAt: data.checked_at ?? null,
      sourceUrl: data.source_url ?? null,
      notes: data.notes ?? '',
      checklist: Array.isArray(data.checklist) ? data.checklist : [],
    }
  } catch {
    return null
  }
}

export async function setVerificationRemote(opportunitySlug: string, record: VerificationRecord, next: VerificationStatus, reviewerId?: string): Promise<VerificationRecord | null> {
  if (!userDataConfigured()) return null
  try {
    const { data: opp } = await db().from('opportunities').select('id').eq('slug', opportunitySlug).maybeSingle()
    if (!opp) return null
    const updated = { ...record, status: next, checkedAt: new Date().toISOString() }
    await db().from('verification_records').insert({
      opportunity_id: opp.id,
      status: next,
      reviewer: record.reviewer,
      reviewer_id: reviewerId ?? null,
      source_url: record.sourceUrl,
      notes: record.notes,
      checklist: record.checklist,
      checked_at: updated.checkedAt,
    })
    await db().from('opportunities').update({ verification: next }).eq('id', opp.id)
    return updated
  } catch {
    return null
  }
}

export async function toggleRequirementRemote(orgId: string, opportunitySlug: string, requirementId: string): Promise<any> {
  if (!userDataConfigured()) return null
  try {
    // find opportunity uuid
    const { data: opp } = await db().from('opportunities').select('id').eq('slug', opportunitySlug).maybeSingle()
    if (!opp) return null
    // find or create bid workspace
    const { data: ws } = await db().from('bid_workspaces').select('id').eq('organisation_id', orgId).eq('opportunity_id', opp.id).maybeSingle()
    let wsId = ws?.id
    if (!wsId) {
      const { data: created } = await db().from('bid_workspaces').insert({ organisation_id: orgId, opportunity_id: opp.id }).select('id').single()
      wsId = created?.id
    }
    if (!wsId) return null
    // find existing checklist item
    const { data: items } = await db().from('bid_checklist_items').select('*').eq('workspace_id', wsId).eq('requirement_id', requirementId)
    const existing = items?.[0]
    const currentStatus = existing?.status ?? 'not_started'
    const next = currentStatus === 'completed' ? 'not_started' : 'completed'
    if (existing) {
      await db().from('bid_checklist_items').update({ status: next }).eq('id', existing.id)
    } else {
      await db().from('bid_checklist_items').insert({ workspace_id: wsId, requirement_id: requirementId, text: 'Requirement', status: next })
    }
    // map back to requirement status
    const reqStatus = next === 'completed' ? 'satisfied' : 'missing'
    return { id: requirementId, status: reqStatus }
  } catch {
    return null
  }
}

export async function getNotifications(orgId: string): Promise<{ id: string; title: string; body: string; createdAt: string; read: boolean; href?: string }[]> {
  if (!userDataConfigured()) return []
  try {
    const { data } = await db().from('notifications').select('*').eq('organisation_id', orgId).order('created_at', { ascending: false })
    return (data ?? []).map((r: any) => ({
      id: String(r.id),
      title: String(r.title),
      body: String(r.body),
      createdAt: String(r.created_at),
      read: Boolean(r.read_at),
      href: r.href ?? undefined,
    }))
  } catch {
    return []
  }
}

export async function markNotificationsReadRemote(orgId: string): Promise<boolean> {
  if (!userDataConfigured()) return false
  try {
    await db().from('notifications').update({ read_at: new Date().toISOString() }).eq('organisation_id', orgId).is('read_at', null)
    return true
  } catch {
    return false
  }
}

export async function addSupportRequestRemote(orgId: string, input: { organisation: string; plan: string; opportunity: string; scope: string }, opportunitySlug?: string): Promise<boolean> {
  if (!userDataConfigured()) return false
  try {
    let oppId: string | null = null
    if (opportunitySlug) {
      const { data: opp } = await db().from('opportunities').select('id').eq('slug', opportunitySlug).maybeSingle()
      oppId = opp?.id ?? null
    }
    await db().from('support_requests').insert({
      organisation_id: orgId,
      opportunity_id: oppId,
      scope: input.scope,
      status: 'requested',
    })
    await db().from('notifications').insert({
      organisation_id: orgId,
      title: 'Bid support request received',
      body: 'A specialist will review the scope and send a quotation. No payment is taken before you accept it.',
      href: '/dashboard/support',
    })
    return true
  } catch {
    return false
  }
}

export async function uploadDocumentRemote(orgId: string, name: string, kind: string, buffer: Uint8Array, contentType: string): Promise<{ ok: boolean; reason?: string; path?: string }> {
  if (!userDataConfigured()) return { ok: false, reason: 'Supabase is not configured.' }
  try {
    // Ensure the private bucket exists. Failure is ignored: it may already exist.
    await db().storage.createBucket('bid-documents', { public: false }).catch(() => undefined)
    const path = `${orgId}/${Date.now()}-${name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
    const { error: upErr } = await db().storage.from('bid-documents').upload(path, buffer, { contentType, upsert: false })
    if (upErr) return { ok: false, reason: upErr.message }
    await db().from('supplier_documents').insert({
      organisation_id: orgId,
      name,
      storage_path: path,
      kind,
    })
    return { ok: true, path }
  } catch (e: any) {
    return { ok: false, reason: e?.message ?? 'Upload failed.' }
  }
}

export async function listDocumentsRemote(orgId: string): Promise<{ id: string; name: string; kind: string; createdAt: string }[]> {
  if (!userDataConfigured()) return []
  try {
    const { data } = await db().from('supplier_documents').select('id,name,kind,created_at').eq('organisation_id', orgId)
    return (data ?? []).map((r: any) => ({ id: String(r.id), name: String(r.name), kind: String(r.kind), createdAt: String(r.created_at) }))
  } catch {
    return []
  }
}

export async function getRequirementTicks(orgId: string, opportunitySlug: string): Promise<Record<string, string>> {
  if (!userDataConfigured()) return {}
  try {
    const { data: opp } = await db().from('opportunities').select('id').eq('slug', opportunitySlug).maybeSingle()
    if (!opp) return {}
    const { data: ws } = await db().from('bid_workspaces').select('id').eq('organisation_id', orgId).eq('opportunity_id', opp.id).maybeSingle()
    if (!ws) return {}
    const { data: items } = await db().from('bid_checklist_items').select('requirement_id,status').eq('workspace_id', ws.id)
    const out: Record<string, string> = {}
    for (const r of items ?? []) {
      if (r.requirement_id) out[String(r.requirement_id)] = r.status === 'completed' ? 'satisfied' : 'missing'
    }
    return out
  } catch {
    return {}
  }
}

export async function getBidWorkspacesRemote(orgId: string): Promise<{ id: string; opportunitySlug: string; opportunityTitle: string; stage: string; approvalStatus: string; approvalNote: string | null; createdAt: string }[]> {
  if (!userDataConfigured()) return []
  try {
    const { data } = await db().from('bid_workspaces').select('id,stage,approval_status,approval_note,created_at,opportunities(slug,title)').eq('organisation_id', orgId).order('created_at', { ascending: false })
    return (data ?? []).map((r: any) => ({
      id: String(r.id),
      opportunitySlug: String(r.opportunities?.slug ?? ''),
      opportunityTitle: String(r.opportunities?.title ?? 'Opportunity'),
      stage: String(r.stage ?? 'open'),
      approvalStatus: String(r.approval_status ?? 'draft'),
      approvalNote: r.approval_note ?? null,
      createdAt: String(r.created_at),
    }))
  } catch {
    return []
  }
}

export async function setApprovalStatusRemote(orgId: string, workspaceId: string, status: 'draft' | 'pending_approval' | 'approved' | 'rejected', note: string | null, approvedBy: string | null): Promise<boolean> {
  if (!userDataConfigured()) return false
  try {
    await db().from('bid_workspaces').update({
      approval_status: status,
      approval_note: note,
      approved_by: approvedBy,
      approved_at: status === 'approved' || status === 'rejected' ? new Date().toISOString() : null,
    }).eq('id', workspaceId).eq('organisation_id', orgId)
    await db().from('notifications').insert({
      organisation_id: orgId,
      title: 'Approval ' + status.replace('_', ' '),
      body: 'Bid workspace approval status changed to ' + status.replace('_', ' ') + '.',
      href: '/dashboard/approvals',
    })
    return true
  } catch {
    return false
  }
}

export async function updateApprovalPolicyRemote(orgId: string, policy: { requireApprovalForBid: boolean; approvers: string[] }): Promise<boolean> {
  if (!userDataConfigured()) return false
  try {
    await db().from('organisations').update({ approval_policy: policy, updated_at: new Date().toISOString() }).eq('id', orgId)
    return true
  } catch {
    return false
  }
}

export async function inviteMemberRemote(orgId: string, email: string, role: string, invitedBy: string): Promise<boolean> {
  if (!userDataConfigured()) return false
  try {
    await db().from('organisation_invitations').upsert({
      organisation_id: orgId,
      email,
      role,
      invited_by: invitedBy,
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    })
    return true
  } catch {
    return false
  }
}

export async function listMembersRemote(orgId: string): Promise<{ email: string; role: string; accepted: boolean }[]> {
  if (!userDataConfigured()) return []
  try {
    const { data } = await db().from('organisation_invitations').select('email,role,accepted_at').eq('organisation_id', orgId)
    return (data ?? []).map((r: any) => ({ email: String(r.email), role: String(r.role), accepted: Boolean(r.accepted_at) }))
  } catch {
    return []
  }
}

export interface PendingInvitation {
  organisationId: string
  organisationName: string
  role: string
}

export async function pendingInvitationsRemote(email: string): Promise<PendingInvitation[]> {
  if (!userDataConfigured() || !email) return []
  try {
    const { data } = await db()
      .from('organisation_invitations')
      .select('organisation_id,role,expires_at,accepted_at,organisations(name)')
      .eq('email', email)
      .is('accepted_at', null)
    return (data ?? [])
      .filter((r: any) => !r.expires_at || new Date(r.expires_at).getTime() > Date.now())
      .map((r: any) => ({
        organisationId: String(r.organisation_id),
        organisationName: String(r.organisations?.name ?? 'A team'),
        role: String(r.role ?? 'supplier_member'),
      }))
  } catch {
    return []
  }
}

/**
 * Join the team that invited this email address. The profile moves to the
 * inviting organisation, a membership row is written, and the invitation is
 * marked accepted. Nothing is accepted for an email that was not invited.
 */
export async function acceptInvitationRemote(userId: string, email: string): Promise<{ ok: boolean; organisationId?: string; reason?: string }> {
  if (!userDataConfigured()) return { ok: false, reason: 'Supabase is not configured, so the invitation cannot be accepted.' }
  try {
    const { data: rows, error } = await db()
      .from('organisation_invitations')
      .select('id,organisation_id,role,expires_at,accepted_at')
      .eq('email', email)
      .is('accepted_at', null)
    if (error) return { ok: false, reason: error.message }
    const live = (rows ?? []).filter((r: any) => !r.expires_at || new Date(r.expires_at).getTime() > Date.now())
    if (!live.length) return { ok: false, reason: 'There is no open invitation for this address.' }
    const invite: any = live[0]

    const { error: profileError } = await db().from('profiles').update({ organisation_id: invite.organisation_id }).eq('id', userId)
    if (profileError) return { ok: false, reason: profileError.message }

    const { error: memberError } = await db()
      .from('organisation_members')
      .upsert({ organisation_id: invite.organisation_id, profile_id: userId, role: invite.role }, { onConflict: 'organisation_id,profile_id' })
    if (memberError) return { ok: false, reason: memberError.message }

    const { error: acceptError } = await db()
      .from('organisation_invitations')
      .update({ accepted_at: new Date().toISOString() })
      .eq('id', invite.id)
    if (acceptError) return { ok: false, reason: acceptError.message }

    return { ok: true, organisationId: String(invite.organisation_id) }
  } catch (error: any) {
    return { ok: false, reason: error?.message ? String(error.message) : 'The invitation could not be accepted.' }
  }
}

export async function addActivityRemote(orgId: string, what: string): Promise<boolean> {
  // activity is not a table; store in audit_logs best-effort
  if (!userDataConfigured()) return false
  try {
    await db().from('audit_logs').insert({ actor_label: orgId, action: 'activity', subject: what })
    return true
  } catch {
    return false
  }
}
