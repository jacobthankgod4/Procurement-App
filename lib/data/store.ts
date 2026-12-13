/**
 * Local repository.
 *
 * This build ships a file-backed store so the product can be run and reviewed
 * without external accounts. It is for local and preview use only: one process
 * writes the file, so it is not a multi-user database.
 *
 * Production path: run `supabase/migrations/*.sql` and implement the same
 * functions against Supabase. The function signatures below are the contract.
 */

import fs from 'node:fs'
import path from 'node:path'
import { DEMO_OPPORTUNITIES, DEMO_ORGANISATION, DEMO_ORDERS, DEMO_SEARCHES, DEMO_WATCHLISTS } from './demo.ts'
import type { OpportunityStatus, Order, Opportunity, Organisation, SavedSearch, VerificationStatus, Watchlist } from '../domain/types.ts'
import { resolveDeadline } from '../domain/deadline.ts'
import type { VerificationRecord } from '../domain/verification.ts'
import { fetchRemoteOpportunities, remoteConfigured } from './supabase-opportunities.ts'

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

export function load(): Store {
  if (!fs.existsSync(FILE)) {
    const fresh = seed()
    write(fresh)
    return fresh
  }
  return JSON.parse(fs.readFileSync(FILE, 'utf8')) as Store
}

export function write(store: Store) {
  try {
    if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true })
    fs.writeFileSync(FILE, JSON.stringify(store, null, 2), 'utf8')
  } catch (e) {
    // A hosted instance has no lasting disk. There the database is the store,
    // so a failed file write must not stop the page or the sync run. Locally
    // the folder is writable, so this never hides a real local error.
    console.warn('store write failed:', e && (e as Error).message)
  }
}

/**
 * Status comes from the deadline, not from the stored field. A record cannot
 * stay "open" after its deadline passes just because nobody re-synced it.
 */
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

/**
 * Records come from Supabase when it is configured, so a hosted instance reads
 * what the schedule wrote. Without keys the file store answers instead.
 */
export async function allOpportunities(): Promise<Opportunity[]> {
  const remote = await fetchRemoteOpportunities()
  if (remote) return remote.map(withLiveStatus)
  return load().opportunities.map(withLiveStatus)
}

/** Public list: hide demo rows once real records exist. */
export async function listOpportunities(): Promise<Opportunity[]> {
  const remote = await fetchRemoteOpportunities()
  if (remote && remote.length) {
    const liveRemote = remote.filter((o) => !o.isDemo)
    return (liveRemote.length ? liveRemote : remote).map(withLiveStatus)
  }
  const all = load().opportunities
  const live = all.filter((o) => !o.isDemo)
  return (live.length ? live : all).map(withLiveStatus)
}

export async function getOpportunity(slugOrId: string): Promise<Opportunity | null> {
  const list = await listOpportunities()
  return list.find((o) => o.slug === slugOrId || o.id === slugOrId) ?? null
}

export function savedIds(): string[] {
  const store = load()
  return store.watchlists.flatMap((w) => w.opportunityIds)
}

export function toggleSaved(opportunityId: string, watchlistId = 'wl-interested'): { saved: boolean } {
  const store = load()
  const list = store.watchlists.find((w) => w.id === watchlistId) ?? store.watchlists[0]
  if (!list) return { saved: false }
  const index = list.opportunityIds.indexOf(opportunityId)
  if (index >= 0) list.opportunityIds.splice(index, 1)
  else list.opportunityIds.push(opportunityId)
  store.activity.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), what: index >= 0 ? 'Removed an opportunity from a watchlist.' : 'Saved an opportunity to a watchlist.' })
  write(store)
  return { saved: index < 0 }
}

export function addSearch(input: Omit<SavedSearch, 'id'>): SavedSearch {
  const store = load()
  const created = { ...input, id: crypto.randomUUID() }
  store.searches.push(created)
  write(store)
  return created
}

export function removeSearch(id: string) {
  const store = load()
  store.searches = store.searches.filter((s) => s.id !== id)
  write(store)
}

export function updateOrganisation(patch: Partial<Organisation>) {
  const store = load()
  store.organisation = { ...store.organisation, ...patch, profileSavedAt: new Date().toISOString() }
  store.activity.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), what: 'Business profile updated.' })
  write(store)
  return store.organisation
}

export function addOrder(order: Order) {
  const store = load()
  store.orders.unshift(order)
  write(store)
  return order
}

export function findOrder(reference: string): Order | null {
  return load().orders.find((o) => o.reference === reference) ?? null
}

/** Payment is only ever marked paid by a verified provider event. */
export function markOrderPaid(reference: string, providerReference: string): { ok: boolean; reason?: string; order?: Order } {
  const store = load()
  const order = store.orders.find((o) => o.reference === reference)
  if (!order) return { ok: false, reason: 'Unknown order reference.' }
  if (order.status === 'paid') return { ok: true, order }
  if (order.status === 'failed' || order.status === 'abandoned') return { ok: false, reason: `Order is ${order.status} and cannot be paid.` }
  order.status = 'paid'
  order.paidAt = new Date().toISOString()
  order.providerReference = providerReference
  store.activity.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), what: `Order ${order.reference} paid after provider verification.` })
  write(store)
  return { ok: true, order }
}

export function orders(): Order[] {
  return load().orders
}

export function verificationFor(opportunityId: string): VerificationRecord | null {
  return load().verifications.find((v) => v.opportunityId === opportunityId) ?? null
}

export function setVerification(record: VerificationRecord, next: VerificationStatus): VerificationRecord {
  const store = load()
  const updated = { ...record, status: next, checkedAt: new Date().toISOString() }
  const index = store.verifications.findIndex((v) => v.opportunityId === record.opportunityId)
  if (index >= 0) store.verifications[index] = updated
  else store.verifications.push(updated)
  const opportunity = store.opportunities.find((o) => o.id === record.opportunityId)
  if (opportunity) opportunity.verification = next
  store.activity.unshift({ id: crypto.randomUUID(), at: new Date().toISOString(), what: `Verification moved to ${next.replace(/_/g, ' ')}.` })
  write(store)
  return updated
}

/** A requirement tick is the supplier's own note, not a buyer decision. */
export function toggleRequirement(opportunityId: string, requirementId: string) {
  const store = load()
  const opportunity = store.opportunities.find((o) => o.id === opportunityId)
  const requirement = opportunity?.requirements.find((r) => r.id === requirementId)
  if (!opportunity || !requirement) return null
  requirement.status = requirement.status === 'satisfied' ? 'missing' : 'satisfied'
  write(store)
  return requirement
}

export function addSupportRequest(input: { organisation: string; plan: string; opportunity: string; scope: string }) {
  const store = load()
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
  write(store)
  return true
}

export function notifications() {
  return load().notifications
}

export function markNotificationsRead() {
  const store = load()
  store.notifications = store.notifications.map((n) => ({ ...n, read: true }))
  write(store)
  return store.notifications
}
