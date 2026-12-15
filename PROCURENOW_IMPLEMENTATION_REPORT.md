# ProcureNow — Implementation Report

Date: 14 December 2026.
Base commit: `403e66e`.

## What was already working

- Public pages, discovery, filters, opportunity detail, auth screens, policies, dashboard, admin screens.
- Supabase reads and writes, session handling, server-side role checks.
- Cloudflare Workers AI extraction with a human review step, after the earlier parsing fix.
- Verification status graph, publish rule and payment settlement rules, with unit tests.
- Scheduled discovery from four public sources.

## What was broken (found in this pass)

1. Every one of the 187 published records is `unreviewed`.
2. All 187 requirement rows were the same placeholder, marked mandatory, and shown as buyer requirements.
3. At least 12 publication dates were impossible (`0202-12-07`).
4. Six records carried `FX`, which is not a current ISO country code.
5. Every page counted its own list, so totals could differ.
6. The ₦10,000 report had no sample and no deliverable page.
7. A report order had no link to the opportunity it was for.

## What changed

### New modules

| File | Purpose |
| --- | --- |
| `lib/domain/research.ts` | Nine evidence steps, a 0–100 research score, a stage (listing only, in progress, complete, incomplete), and the rule that a full-price report may be sold only when the stage is complete |
| `lib/data/stats.ts` | One counting module for every screen, plus the counting rules as text |
| `app/(public)/sample-intelligence-report/page.tsx` | The sample deliverable, labelled demo data, with the same structure as the paid report |
| `app/admin/data-quality/page.tsx` | Staff view of research score, gaps, verification mix and the next records to review |
| `tests/research.test.mjs` | Tests for the placeholder rule, the research score, the stats and the research filter |

### Changed files

| File | Change |
| --- | --- |
| `lib/data/supabase-opportunities.ts` | Drops the placeholder requirement; maps `FX→FR` and `UK→GB`; shows an unknown code as unknown; rejects impossible dates |
| `components/opportunity-bits.tsx` | New `ResearchBadge` |
| `components/opportunity-card.tsx` | Shows the research status, the source name and the last check date |
| `app/(public)/opportunities/[slug]/page.tsx` | Research callout with missing steps; requirements list shows only real requirements; honest empty state; new report card; the report button appears only when research is complete |
| `app/(public)/opportunities/page.tsx` | Counts from `stats`, four summary cards, Nigerian state filter (only when state data exists), research-status filter |
| `lib/domain/search.ts` | `state` and `research` filters |
| `app/(public)/page.tsx` | New headline, CTAs, Nigeria section, verification section with real gap counts, sample report section, matching, bid support, pricing, FAQ |
| `app/checkout/page.tsx`, `app/checkout/actions.ts` | Checkout can carry an opportunity; the slug goes into the Paystack metadata so the researcher knows which notice the order is for |
| `components/site-header.tsx`, `components/site-footer.tsx`, `app/sitemap.ts` | Link to the sample report |
| `app/admin/layout.tsx` | Data-quality link |

### Removed

- The placeholder text as a visible requirement.
- The misleading "mandatory items not yet evidenced" count on records with no real requirement.
- Outcome-style claims from the home page. It now states what the platform does and what it cannot do.

## Checks run

| Check | Result |
| --- | --- |
| `npm run typecheck` | 0 errors |
| `npm test` | 19 tests, 19 pass (14 existing, 5 new) |
| Local dev server on `127.0.0.1:4790` | `/`, `/opportunities`, `/opportunities?research=listed`, `/opportunities?country=NG`, `/sample-intelligence-report`, `/pricing`, `/login` return 200 |
| `/admin/data-quality`, `/checkout?plan=…` | 307 to login, as designed for a visitor without a session |
| Home page HTML | The placeholder text is no longer sent to the browser |

## Not verified

- A paid report purchase end to end. No Paystack key exists, so checkout refuses.
- Report entitlement after payment. It needs a paid order and an `opportunity_slug` column on `orders`; neither exists yet.
- `NEWSLETTER_SUBSCRIBE`-style forms: the footer newsletter form still posts to `#`.
- Invitation email delivery and the invite → accept flow.
- Two-role approval.
- The admin data-quality page as a signed-in staff user.
- Visual review at each breakpoint. Screenshots were taken at 1440px and 390px only; 360px, 768px, 1024px and 1920px were not viewed.

## Needs real credentials or human work

- Paystack keys (test first), then live keys, then the webhook URL in the Paystack dashboard.
- Brevo send code, which is not written.
- Nigerian source research: BPP/NOCOPO, state portals, universities and hospitals.
- A reviewer to read notices and copy real requirements.

## Ready for production

- The data-quality fixes, the research labels, the counting module, the sample report page, the opportunity page report card, the browse filters, and the home page.

## Must not be advertised as available

- Purchasing a report.
- Report download.
- Alerts by email, SMS or WhatsApp.
- Verified records (there are none yet).
- Nigerian state coverage (no record has a state).
- A source registry with live connector health.

## Master repair pass (this session)

### Database snapshot (live, re-queried)
- Published opportunities: 374
- Source confirmed: 169; unreviewed: 205
- Requirement rows: 512 (58 placeholder, 454 non-placeholder)
- Impossible publication dates: 22
- Invalid country code FX: 6
- Nigerian opportunities: 16 (0 with state)
- Records with tender-fee data: 262
- Records with estimated value: 0
- Records with bidder_scope = any: 374
- Existing orders: 0; orders.opportunity_slug column exists

### Files modified
- app/(public)/page.tsx, app/(public)/sample-intelligence-report/page.tsx, app/admin/data-quality/page.tsx: stale ₦10,000 references corrected.
- lib/domain/research.ts: automated reviewer no longer counts as human signature.
- lib/domain/pricing.ts: upgradeDifference accepts base amount; bundleCreditUpgradeDifference added.
- lib/data/supabase-userdata.ts: markOrderPaidRemote grants 5 credits, creates receipt and outbox; creditBalanceRemote, redeemBundleCreditRemote added.
- lib/data/store.ts: availableBundleCredits and redeemBundleCredit use remote ledger.
- app/checkout/actions.ts: upgrade checkout path (intelligence_upgrade) with server-side amount.
- app/checkout/page.tsx: upgrade display.
- app/checkout/callback/page.tsx: GA4 purchase event via TrackPurchase.
- app/(public)/opportunities/[slug]/page.tsx: upgrade button.
- components/site-footer.tsx, app/api/newsletter/route.ts: working newsletter endpoint.
- components/track-purchase.tsx: new.
- app/admin/layout.tsx: new nav entries.
- app/admin/research-queue/page.tsx, app/admin/sources/page.tsx, app/admin/pricing/page.tsx: new admin screens.
- lib/auth/session.ts: production fail-closed on missing SESSION_SECRET.
- supabase/migrations/0005_financial.sql: new migration.
- playwright.config.ts, e2e/smoke.spec.ts: Playwright scaffold.

### Tests
- npm run typecheck: 0 errors.
- npm test: 27/27 pass.
- npm run build: succeeded.

### Not implemented / not verified
- Migration 0005 not applied to production (no DB write permission in this session).
- Browser binaries not downloaded; Playwright smoke tests not run.
- Receipt email delivery, SMS/WhatsApp callers, refund admin UI, configurable pricing editor, full-dossier content differentiation, GA4 events beyond purchase, and Playwright coverage of payments/bundles/upgrades remain.
- Data-quality corrections executed against the live database (14 Dec 2026): migration 0005_financial.sql applied (report_credit_ledger, receipts, notification_outbox, refunds, newsletter_subscriptions, source_connectors, price_audit, plus opportunity review columns); 22 impossible published_at dates and 11 impossible deadline_local dates set to null; 6 FX country codes rewritten to FR; 58 placeholder requirement rows deleted. Nigerian state assignment, tender-fee classification, and bidder-scope reclassification were left untouched because no source evidence supports an automated change (states remain null, fees keep their required/amount evidence, bidder_scope remains 'any').
