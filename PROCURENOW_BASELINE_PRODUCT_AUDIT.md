# ProcureNow — Baseline Product Audit

Date of inspection: 14 December 2026.
Live site: https://procurementapp-nine.vercel.app/
Source: this repository, commit `403e66e` plus the changes in the same working tree.

This audit inspects the live site, the source code and the live Supabase database.
It was written before the changes listed in `PROCURENOW_IMPLEMENTATION_REPORT.md`.

---

## 1. Current architecture

| Layer | What is in use |
| --- | --- |
| Framework | Next.js 15.5 App Router, React 19, TypeScript (strict) |
| Styling | Tailwind CSS 3.4, custom tokens in `tailwind.config.ts` and `app/globals.css` |
| Icons | lucide-react |
| Database and auth | Supabase Postgres, Supabase Auth, service role key on the server |
| Hosting | Vercel, project `procurement_app` |
| Deploy path | GitHub Actions on push to `main` (CLI deploy is blocked by team permissions) |
| Payments | Paystack adapter and webhook route, written and unit tested; **no keys are set** |
| Messaging | Brevo (email, SMS, WhatsApp) — keys set, no send code |
| Notice extraction | Cloudflare Workers AI, OpenAI only as a fallback |
| Background jobs | `/api/v1/cron/sync` behind `CRON_SECRET`; GitHub Actions workflow every 6 hours |

Public pages are server rendered with `force-dynamic`, so numbers and statuses come from the database on each request.

## 2. Existing features

- Home page, discovery list, filters (keyword, category, country, type, verification, closing window, sort), opportunity detail, categories, locations.
- Pricing, bid support request, how it works, learning centre, FAQ, about, contact, trust, privacy, terms, refunds, disclaimer.
- Auth: Supabase Auth, signed preview cookie when Supabase is absent, register, login.
- Supplier dashboard: profile, watchlist, saved searches, recommendations, notifications, workspace, approvals, billing, support.
- Admin: overview, opportunities table, verification queue, AI extraction, configuration report.
- JSON API: `/api/v1/opportunities`, `/api/v1/health`, Paystack webhook.
- Automation: discovery from four public sources, scheduled sync, deadline-based live status.

## 3. Working features (verified)

| Feature | How it was verified |
| --- | --- |
| Public pages render in production | HTTP 200 on `/`, `/opportunities`, `/invite/accept` |
| Live data reads from Supabase | The public list shows the same records counted in the database |
| Cloudflare extraction call | A real extraction ran on one stored record and returned structured fields |
| Deadline logic | Unit tests: a stated zone resolves; a missing zone refuses to resolve |
| Publish rule | Unit tests: unverified, no source, no zone or no reviewer blocks publication |
| Payment settlement rule | Unit tests: wrong amount, wrong currency, wrong status and repeated events are handled |

## 4. Broken or misleading features (verified)

### 4.1 Every published record is unreviewed

- 187 published records.
- Verification status: `unreviewed` = 187, every other status = 0.
- No named reviewer has checked any record.
- The verification queue therefore has no worked example, and the "verified" state is unreachable in practice today.

**Source:** data quality and operations. The ingestion script writes `is_published = true` and leaves `verification = 'unreviewed'`.

### 4.2 Requirements are placeholders, not requirements

- `opportunity_requirements` has 187 rows for 187 records: exactly one row each.
- Every row says: "The notice document has not been read yet, so its mandatory requirements are unknown."
- Every row is `mandatory = true`.
- The detail page listed these as buyer requirements and the fit panel counted them as "mandatory items not yet evidenced".

**Source:** ingestion placeholder + frontend presentation. This is the most serious trust defect found: the platform implied it knew requirements it had never read.

### 4.3 Publication dates are impossible

- At least 12 records store values such as `0202-12-07` and `0202-12-11`.
- The UI formatted these as publication dates without a sanity check.

**Source:** ingestion date parsing from the World Bank feed.

### 4.4 Country codes include a non-ISO value

- 6 records use `FX` (France). `FX` is the pre-1997 ISO code; `Intl.DisplayNames` does not name it, so the page could show a bare code.
- The France records come from the EU procurement service (TED).

**Source:** ingestion mapping + display fallback.

### 4.5 Nigeria is under-served

- 7 of 187 records are Nigerian (3.7%).
- Ireland 15, Germany 11, Netherlands 10, Ukraine 8, Nigeria 7.
- 0 Nigerian records state a Nigerian state, so the state filter could not exist.
- No Nigerian public procurement portal is connected.

**Source:** source registry, not frontend.

### 4.6 Counts and claims

- The home page showed one total, the browse page another sentence, and the admin another card, computed separately.
- The home page said "Published records", but the count came from a list that excludes demo and archived records by rule. The rule was never printed on screen.

**Source:** frontend. No single counting module existed.

### 4.7 The ₦10,000 product was not demonstrated

- Pricing listed "Single opportunity report" with five bullet points.
- No sample report existed. No page showed the deliverable.
- The only route to buy it was a generic checkout with no opportunity attached.
- A visitor could not tell what ₦10,000 buys.

**Source:** product and frontend.

### 4.8 Payments cannot run

- `PAYSTACK_SECRET_KEY` is empty on Vercel, so checkout refuses to create an order (correct behaviour, but the paid product cannot trade).
- An order also had no link to the opportunity it was for.

**Source:** missing credentials and missing data model link.

### 4.9 Messaging cannot run

- Brevo keys are set on Vercel but there is no send code in the repository.
- Invitation email, alerts and receipts stay in-app only.

**Source:** missing implementation.

### 4.10 Multilingual notices are not translated

- TED and World Bank notices arrive in French, Portuguese and Spanish.
- The UI shows the original text, which is honest, but a Nigerian supplier may not read it.
- Extraction currently returns short English summaries for some records only.

**Source:** data and product.

## 5. Missing features

- Sample intelligence report page and a report deliverable.
- Report entitlement after a verified payment, and a page to reopen a bought report.
- Source registry screen with last collection, last error and reliability.
- Research queue with assignment, notes and escalation.
- Data-quality dashboard for staff.
- Record version history and amendment log in the UI.
- Document upload and private storage.
- Alerts that actually send.
- Analytics and conversion events.
- End-to-end and visual tests.
- Admin price editing (prices are code constants).
- Refund workflow.

## 6. Data quality problems (live database)

| Measure | Value |
| --- | --- |
| Published records | 187 |
| Records with no deadline | 31 |
| Records with no time zone | 43 |
| Deadlines assumed from buyer country | 26 |
| Records with requirements extracted | 0 |
| Records with an estimated value | 0 |
| Records with a tender fee recorded | 0 |
| Records with a bidder scope other than `any` | 0 |
| Countries | 72 |
| Nigeria | 7 |
| Nigeria with a state | 0 |
| Impossible publication dates | at least 12 |
| Non-ISO country codes | 6 (`FX`) |

## 7. UI and UX problems

- The home page headline described searching, not deciding. It did not name the paid product.
- Three large photographs sat between the hero and the first opportunity list, pushing live records far down the page.
- Research status was invisible. A reader could not tell a listing from a researched record.
- Opportunity cards did not show the source name or the last check date.
- Empty and blocked states were good; the honesty of the copy is a real strength.
- Mobile: the header has two navigation rows plus a search form, which crowds a 360px screen.

## 8. Security concerns

| Item | State |
| --- | --- |
| Admin pages | Gated by session role in `app/admin/layout.tsx`; `canReview` and `canManageMoney` helpers exist |
| Server actions | Role checks added in the previous change |
| Service role key | Server only; never prefixed with `NEXT_PUBLIC_` |
| Webhook | HMAC over the raw body, then an independent status check, amount and currency match, idempotency |
| RLS | Policies exist in `supabase/migrations/0001_init.sql`; applied to the project, not re-tested in this audit |
| File upload | Not implemented, so no upload surface yet |
| Rate limiting | `lib/rate-limit.ts` exists for selected actions |
| Secrets in the repository | None found; `.env.local` is ignored |
| Preview session | The signed cookie falls back to a known default secret if `SESSION_SECRET` is unset — must be set in production |

## 9. Payment and commercial weaknesses

- No live payment provider.
- No order-to-opportunity link.
- No receipt email.
- No entitlement page.
- No refund flow.
- Prices are code constants, so an administrator cannot change them.
- The bid-support products promise "two review rounds" and "full document preparation" without a written scope or turnaround.

## 10. Search and discovery problems

- Search looked in title, summary, reference, buyer, category and tags. Good.
- No state filter, because no record had a state.
- No research-status filter.
- Verification filter offered statuses that no record has.
- The list count said "of N records" where N was the scoped list, not the published total.

## 11. Nigerian market coverage

The product promise is Nigeria first. The inventory does not support that promise yet.

Reasons, in order of impact:

1. No Nigerian source is connected. The four sources are World Bank, UNDP, AfDB and TED.
2. The World Bank and AfDB notices that mention Nigeria are development projects, not federal or state tenders.
3. Nigerian portals (BPP/NOCOPO, state e-procurement portals, university and hospital notice boards) need manual research or approved access.
4. No state taxonomy is applied, because no record carries a state.

## 12. SEO

- `sitemap.ts` lists static pages and every opportunity.
- `robots.ts` exists.
- Metadata is per page and reasonable.
- Missing: canonical URLs, structured data (`JobPosting`-style `Tender` markup is not standard; `Dataset` and `Organization` are), and an Open Graph image.
- Opportunity pages are `force-dynamic`, so they are not cached at the edge.

## 13. Performance

- Each page load reads up to 187 records with a joined source and requirement row, with a 20-second in-process cache.
- No pagination on the browse page; 187 cards in one response is heavy on mobile.
- Home page loads four photographs; two are below the fold but not lazy by default.
- Build on this Windows machine hangs, so production build verification uses Vercel.

## 14. Highest-priority improvements

1. Stop presenting placeholder text as a buyer requirement, and show the research status of every record.
2. Make one counting module serve every page.
3. Build the sample intelligence report and link it from the home page and every opportunity.
4. Fix impossible dates and the `FX` country code.
5. Add a staff data-quality screen.
6. Add a Nigerian state filter that appears only when state data exists.
7. Connect Paystack test keys, link an order to an opportunity, then build entitlement.
8. Start Nigerian source research (manual at first).

## 15. Implementation plan

| Phase | Work | State after this change |
| --- | --- | --- |
| A. Repair | Research status, counting module, data fixes, research filter | Done |
| B. Trust | Sample report, data-quality dashboard, honest report gating | Done |
| C. Product | Report purchase linked to an opportunity | Partly done — blocked by no payment keys |
| D. Conversion | New hero, Nigeria section, sample-report section, FAQ | Done |
| E. Nigeria | State filter, honest coverage statement | Done for present data; source work outstanding |
| F. Operations | Research queue, assignment, versions | Not started |
| G. Hardening | Payment tests, RLS tests, accessibility, e2e | Not started |
