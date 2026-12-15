import fs from 'node:fs'
import path from 'node:path'
import { DEMO_OPPORTUNITIES, DEMO_ORGANISATION, DEMO_ORDERS, DEMO_SEARCHES, DEMO_WATCHLISTS } from './demo.ts'
import type { OpportunityStatus, Order, Opportunity, Organisation, SavedSearch, VerificationStatus, Watchlist } from '../domain/types.ts'
import { resolveDeadline } from '../domain/deadline.ts'
import { assessResearch, reportOnSale } from '../domain/research.ts'
import type { VerificationRecord } from '../domain/verification.ts'
import { fetchRemoteOpportunities, remoteConfigured, clearRemoteCache } from './supabase-opportunities.ts'
import * as remote from './supabase-userdata.ts'

const DIR = path.join(process.cwd(), 'data', 'local')
const FILE = path.join(DIR, 'store.json')

export interface Store {
  opportunities: Opportunity[]
  organisation: Organisation
  watchlists: Watchlist[]
  searches: SavedSearch[]
  orders: Order[]
  verifications: VerificationRecord[]
  notifications: { id: string; title: string; body: string; createdAt: string; read: boolean; href?: string }[]
  activity: { id: string; at: string; what: string }[]
}

function seed(): Store {
  return {
    opportunities: DEMO_OPPORTUNITIES,
    organisation: DEMO_ORGANISATION,
    watchlists: DEMO_WATCHLISTS,
    searches: DEMO_SEARCHES,
    orders: DEMO_ORDERS,
    verifications: [],
    notifications: [
      { id: 'n1', title: 'Welcome to ProcureNow', body: 'Start by exploring current opportunities and saving a shortlist.', createdAt: new Date().toISOString(), read: false, href: '/dashboard' },
    ],
    activity: [{ id: 'a1', at: new Date().toISOString(), what: 'Workspace created.' }],
  }
}

export function loadFile(): Store {
  if (!fs.existsSync(FILE)) {
    const fresh = seed()
    writeFile(fresh)
    return fresh
  }
  const parsed = JSON.parse(fs.readFileSync(FILE, 'utf8')) as Store
  if (parsed.organisation) {
    parsed.organisation.accountType = parsed.organisation.accountType ?? 'company'
    parsed.organisation.approvalPolicy = parsed.organisation.approvalPolicy ?? { requireApprovalForBid: false, approvers: [] }
  }
  for (const o of parsed.opportunities ?? []) {
    o.bidderScope = o.bidderScope ?? 'any'
  }
  return parsed
}

export function writeFile(store: Store) {
  try {
    if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true })
    fs.writeFileSync(FILE, JSON.stringify(store, null, 2), 'utf8')
  } catch (e) {
    console.warn('store write failed:', e && (e as Error).message)
  }
}

// backwards compat aliases
export const load = loadStore
export function write(store: Store) { writeFile(store) }

async function buildRemoteStore(orgId: string): Promise<Store> {
  const opportunities = await allOpportunities()
  const org = (await remote.getOrganisation(orgId)) ?? DEMO_ORGANISATION
  // watchlists
  const ids = await remote.getSavedIds(orgId)
  const wl: Watchlist = { id: 'wl-interested', name: 'Interested', opportunityIds: ids, isDefault: true }
  const searches = await remote.getSearches(orgId)
  const orders = await remote.getOrders(orgId)
  const notifications = await remote.getNotifications(orgId)
  return {
    opportunities,
    organisation: org,
    watchlists: [wl],
    searches,
    orders,
    verifications: [],
    notifications,
    activity: [],
  }
}

export async function loadStore(): Promise<Store> {
  if (!fs.existsSync(FILE)) {
    const fresh = seed()
    writeFile(fresh)
    return fresh
  }
  const parsed = JSON.parse(fs.readFileSync(FILE, 'utf8')) as Store
  if (parsed.organisation) {
    parsed.organisation.accountType = parsed.organisation.accountType ?? 'company'
    parsed.organisation.approvalPolicy = parsed.organisation.approvalPolicy ?? { requireApprovalForBid: false, approvers: [] }
  }
  for (const o of parsed.opportunities ?? []) o.bidderScope = o.bidderScope ?? 'any'
  return parsed
}

export async function loadForOrg(orgId: string): Promise<Store> {
  if (remote.userDataConfigured() && orgId && orgId !== 'org-demo') {
    return buildRemoteStore(orgId)
  }
  return loadFile()
}

export function liveStatus(opportunity: Opportunity, now = new Date()): OpportunityStatus {
  if (opportunity.isDemo) return opportunity.status
  if (opportunity.status === 'awarded' || opportunity.status === 'cancelled') return opportunity.status
  const resolved = resolveDeadline(opportunity.deadline, now)
  if (!resolved.valid) return opportunity.status
  if (resolved.expired) return 'closed'
  return resolved.closingSoon ? 'closing_soon' : 'open'
}

function withLiveStatus(opportunity: Opportunity): Opportunity {
  const status = liveStatus(opportunity)
  return status === opportunity.status ? opportunity : { ...opportunity, status }
}

export async function allOpportunities(): Promise<Opportunity[]> {
  const remote = await fetchRemoteOpportunities()
  if (remote) return remote.map(withLiveStatus)
  return loadFile().opportunities.map(withLiveStatus)
}

export async function listOpportunities(): Promise<Opportunity[]> {
  const remote = await fetchRemoteOpportunities()
  if (remote && remote.length) {
    const liveRemote = remote.filter((o) => !o.isDemo)
    return (liveRemote.length ? liveRemote : remote).map(withLiveStatus)
  }
  const all = loadFile().opportunities
  const live = all.filter((o) => !o.isDemo)
  return (live.length ? live : all).map(withLiveStatus)
}

export async function getOpportunity(slugOrId: string): Promise<Opportunity | null> {
  const list = await listOpportunities()
  return list.find((o) => o.slug === slugOrId || o.id === slugOrId) ?? null
}

// ---- user data helpers that take orgId ----

export async function savedIds(orgId?: string): Promise<string[]> {
  if (orgId && orgId !== 'org-demo' && remote.userDataConfigured()) {
    return remote.getSavedIds(orgId)
  }
  return loadFile().watchlists.flatMap((w) => w.opportunityIds)
}

export async function toggleSaved(opportunityId: string, watchlistId = 'wl-interested', orgId?: string): Promise<{ saved: boolean }> {
  if (orgId && orgId !== 'org-demo' && remote.userDataConfigured()) {
    const r = await remote.toggleSavedRemote(orgId, opportunityId, watchlistId)
    if (r) return r
  }
  const store = loadFile()
  const list = store.watchlists.find((w) => w.id === watchlistId) ?? store.watchlists[0]
  if (!list) return { saved: false }
  const index = list.opportunityIds.indexOf(opportunityId)
  if (index >= 0) list.opportunityIds.splice(index, 1)
  else list.opportunityIds.push(opportunityId)
  store.activity.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), what: index >= 0 ? 'Removed an opportunity from a watchlist.' : 'Saved an opportunity to a watchlist.' })
  writeFile(store)
  return { saved: index < 0 }
}

export async function addSearch(input: Omit<SavedSearch, 'id'>, orgId?: string): Promise<SavedSearch> {
  if (orgId && orgId !== 'org-demo' && remote.userDataConfigured()) {
    const r = await remote.addSearchRemote(orgId, input)
    if (r) return r
  }
  const store = loadFile()
  const created = { ...input, id: crypto.randomUUID() }
  store.searches.push(created)
  writeFile(store)
  return created
}

export async function removeSearch(id: string, orgId?: string) {
  if (orgId && orgId !== 'org-demo' && remote.userDataConfigured()) {
    await remote.removeSearchRemote(orgId, id)
    return
  }
  const store = loadFile()
  store.searches = store.searches.filter((s) => s.id !== id)
  writeFile(store)
}

export async function updateOrganisation(patch: Partial<Organisation>, orgId?: string): Promise<Organisation> {
  const id = orgId ?? 'org-demo'
  if (id !== 'org-demo' && remote.userDataConfigured()) {
    const r = await remote.updateOrganisationRemote(id, patch)
    if (r) {
      // also keep file store in sync for local cache
      return r
    }
  }
  const store = loadFile()
  const countryName = patch.country ? (new Intl.DisplayNames(['en'], { type: 'region' }).of(patch.country) ?? patch.country) : store.organisation.countryName
  store.organisation = { ...store.organisation, ...patch, countryName, profileSavedAt: new Date().toISOString(), accountType: patch.accountType ?? store.organisation.accountType ?? 'company', approvalPolicy: patch.approvalPolicy ?? store.organisation.approvalPolicy ?? { requireApprovalForBid: false, approvers: [] } }
  store.activity.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), what: 'Business profile updated.' })
  writeFile(store)
  return store.organisation
}

export async function addOrder(order: Order, orgId?: string) {
  const id = orgId ?? 'org-demo'
  if (id !== 'org-demo' && remote.userDataConfigured()) {
    await remote.addOrderRemote(id, order)
  }
  const store = loadFile()
  store.orders.unshift(order)
  writeFile(store)
  return order
}

export async function findOrder(reference: string): Promise<Order | null> {
  if (remote.userDataConfigured()) {
    const r = await remote.findOrderRemote(reference)
    if (r) return r
  }
  return loadFile().orders.find((o) => o.reference === reference) ?? null
}

export async function markOrderPaid(reference: string, providerReference: string): Promise<{ ok: boolean; reason?: string; order?: Order }> {
  if (remote.userDataConfigured()) {
    const r = await remote.markOrderPaidRemote(reference, providerReference)
    if (r.ok || r.reason !== 'Supabase not configured.') return r
  }
  const store = loadFile()
  const order = store.orders.find((o) => o.reference === reference)
  if (!order) return { ok: false, reason: 'Unknown order reference.' }
  if (order.status === 'paid') return { ok: true, order }
  if (order.status === 'failed' || order.status === 'abandoned') return { ok: false, reason: `Order is ${order.status} and cannot be paid.` }
  order.status = 'paid'
  order.paidAt = new Date().toISOString()
  order.providerReference = providerReference
  // Bundle: grant five credits (recorded as activity; remote ledger handles persistence).
  if (order.productId === 'report_bundle') {
    store.activity.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), what: `Five report credits granted for order ${order.reference}.` })
  }
  store.activity.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), what: `Order ${order.reference} paid after provider verification.` })
  writeFile(store)
  return { ok: true, order }
}

export async function orders(orgId?: string): Promise<Order[]> {
  if (orgId && orgId !== 'org-demo' && remote.userDataConfigured()) {
    const r = await remote.getOrders(orgId)
    if (r.length) return r
  }
  return loadFile().orders
}

/** Number of unused report credits from paid five-report bundles. */
export async function availableBundleCredits(orgId?: string): Promise<number> {
  const id = orgId ?? 'org-demo'
  if (id !== 'org-demo' && remote.userDataConfigured()) {
    const bal = await remote.creditBalanceRemote(id)
    if (bal !== null) return Math.max(0, bal)
  }
  const list = await orders(orgId)
  const granted = list.filter((o) => o.status === 'paid' && o.productId === 'report_bundle').length * 5
  const used = list.filter((o) => o.status === 'paid' && o.productId === 'intelligence_pack' && o.amount === 0).length
  return Math.max(0, granted - used)
}

/** Redeem one report credit against an eligible notice. */
export async function redeemBundleCredit(orgId: string | undefined, slug: string): Promise<{ ok: boolean; reason?: string }> {
  const id = orgId ?? 'org-demo'
  const opportunity = await getOpportunity(slug)
  if (!reportOnSale(opportunity)) {
    return { ok: false, reason: 'That notice is not on sale, so a credit cannot be used for it.' }
  }
  if (assessResearch(opportunity!).tier !== 'notice') {
    return { ok: false, reason: 'This credit covers a notice-tier report only. Full dossiers need the upgrade difference.' }
  }
  const list = await orders(id)
  if (list.some((o) => o.status === 'paid' && o.opportunitySlug === slug)) {
    return { ok: false, reason: 'That report is already unlocked.' }
  }
  const credits = await availableBundleCredits(id)
  if (credits <= 0) {
    return { ok: false, reason: 'No report credits are left on this account.' }
  }
  if (id !== 'org-demo' && remote.userDataConfigured()) {
    const r = await remote.redeemBundleCreditRemote(id, slug)
    if (!r.ok) return r
  }
  const order: Order = {
    id: crypto.randomUUID(),
    reference: `PH-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    productId: 'intelligence_pack',
    amount: 0,
    currency: 'NGN',
    status: 'paid',
    provider: 'paystack',
    providerReference: 'bundle-credit',
    opportunitySlug: slug,
    createdAt: new Date().toISOString(),
    paidAt: new Date().toISOString(),
  }
  await addOrder(order, id)
  return { ok: true }
}

export async function verificationFor(opportunityId: string, orgId?: string): Promise<VerificationRecord | null> {
  // verification records are global per opportunity, not per org
  if (remote.userDataConfigured()) {
    const r = await remote.getVerification('any', opportunityId)
    if (r) return r
  }
  return loadFile().verifications.find((v) => v.opportunityId === opportunityId) ?? null
}

export async function setVerification(record: VerificationRecord, next: VerificationStatus, orgId?: string, reviewerId?: string): Promise<VerificationRecord> {
  if (remote.userDataConfigured()) {
    const r = await remote.setVerificationRemote(record.opportunityId, record, next, reviewerId)
    if (r) return r
  }
  const store = loadFile()
  const updated = { ...record, status: next, checkedAt: new Date().toISOString() }
  const index = store.verifications.findIndex((v) => v.opportunityId === record.opportunityId)
  if (index >= 0) store.verifications[index] = updated
  else store.verifications.push(updated)
  const opportunity = store.opportunities.find((o) => o.id === record.opportunityId)
  if (opportunity) opportunity.verification = next
  store.activity.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), what: `Verification moved to ${next.replace(/_/g, ' ')}.` })
  writeFile(store)
  return updated
}

export async function toggleRequirement(opportunityId: string, requirementId: string, orgId?: string): Promise<any> {
  if (orgId && orgId !== 'org-demo' && remote.userDataConfigured()) {
    const r = await remote.toggleRequirementRemote(orgId, opportunityId, requirementId)
    if (r) return r
  }
  const store = loadFile()
  const opportunity = store.opportunities.find((o) => o.id === opportunityId)
  const requirement = opportunity?.requirements.find((r) => r.id === requirementId)
  if (!opportunity || !requirement) return null
  requirement.status = requirement.status === 'satisfied' ? 'missing' : 'satisfied'
  writeFile(store)
  return requirement
}

export async function addSupportRequest(input: { organisation: string; plan: string; opportunity: string; scope: string }, orgId?: string, opportunitySlug?: string) {
  if (orgId && orgId !== 'org-demo' && remote.userDataConfigured()) {
    await remote.addSupportRequestRemote(orgId, input, opportunitySlug)
  }
  const store = loadFile()
  store.activity.unshift({
    id: crypto.randomUUID(),
    at: new Date().toISOString(),
    what: `Bid support request recorded: ${input.plan} for ${input.opportunity}.`,
  })
  store.notifications.unshift({
    id: crypto.randomUUID(),
    title: 'Bid support request received',
    body: 'A specialist will review the scope and send a quotation. No payment is taken before you accept it.',
    createdAt: new Date().toISOString(),
    read: false,
    href: '/dashboard/support',
  })
  writeFile(store)
  return true
}

export async function notifications(orgId?: string): Promise<Store['notifications']> {
  if (orgId && orgId !== 'org-demo' && remote.userDataConfigured()) {
    return remote.getNotifications(orgId)
  }
  return loadFile().notifications
}

export async function markNotificationsRead(orgId?: string) {
  if (orgId && orgId !== 'org-demo' && remote.userDataConfigured()) {
    await remote.markNotificationsReadRemote(orgId)
  }
  const store = loadFile()
  store.notifications = store.notifications.map((n) => ({ ...n, read: true }))
  writeFile(store)
  return store.notifications
}

export async function bidWorkspaces(orgId?: string) {
  if (orgId && orgId !== 'org-demo' && remote.userDataConfigured()) {
    return remote.getBidWorkspacesRemote(orgId)
  }
  return []
}

export async function setApprovalStatus(workspaceId: string, status: 'draft' | 'pending_approval' | 'approved' | 'rejected', note: string | null, orgId?: string, approvedBy?: string | null) {
  if (orgId && orgId !== 'org-demo' && remote.userDataConfigured()) {
    await remote.setApprovalStatusRemote(orgId, workspaceId, status, note, approvedBy ?? null)
  }
}

export async function updateApprovalPolicy(policy: { requireApprovalForBid: boolean; approvers: string[] }, orgId?: string) {
  if (orgId && orgId !== 'org-demo' && remote.userDataConfigured()) {
    await remote.updateApprovalPolicyRemote(orgId, policy)
  }
}

export async function inviteMember(email: string, role: string, orgId?: string, invitedBy?: string) {
  if (orgId && orgId !== 'org-demo' && remote.userDataConfigured()) {
    await remote.inviteMemberRemote(orgId, email, role, invitedBy ?? '')
  }
}

export async function listMembers(orgId?: string) {
  if (orgId && orgId !== 'org-demo' && remote.userDataConfigured()) {
    return remote.listMembersRemote(orgId)
  }
  return []
}

export function clearCache() { clearRemoteCache() }
