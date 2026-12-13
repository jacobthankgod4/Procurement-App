# ProcureNow

Procurement intelligence, tender discovery and bid support.

**Discover. Qualify. Bid.**

A separate product from the Waide Procurement OS console. Nothing here shares code, data or configuration with that project.

## What this build does

| Area | State |
| --- | --- |
| Public site: home, discovery, detail, categories, locations, pricing, bid support, about, contact, learning centre, FAQ, trust, privacy, terms, refunds, disclaimer, login, register | Built, server rendered |
| Opportunity search and filters: keyword, category, country, type, verification, closing window, sort | Built |
| Opportunity detail: scope, requirements, fees, submission, source link, verification, match score | Built |
| Verification workflow: 11 statuses, transition graph, checklist, reviewer name, publish rule | Built, demo data |
| Supplier accounts, session, profile, watchlists, saved searches, notifications | Built on a local file store; Supabase for real accounts |
| Bid workspace: requirement checklist per saved opportunity | Built; document upload needs storage |
| Bid support requests | Request recorded in the store; email needs Brevo |
| Pricing and checkout | Catalogue as data; checkout refuses until Paystack keys exist |
| Payments: Paystack adapter, webhook signature, amount and currency check, idempotent settlement | Written and unit tested; not live (no keys) |
| Flutterwave adapter | Written, refuses without keys |
| Admin: overview, opportunity table, verification queue, configuration report | Built, demo data |
| PostgreSQL schema, RLS policies | `supabase/migrations/0001_init.sql`; applied to the Supabase project (32 tables) |
| Tests | 14 domain tests, `npm test` |
| Build | `npm run build` passes |

## Quick start

```bash
npm install
npm run dev      # http://127.0.0.1:4790
npm test         # domain rules
npm run build    # production build
```

The app runs with no credentials. In that state it uses:

- a local file store at `data/local/store.json`, reset by deleting the folder;
- clearly labelled **DEMO DATA**: fictional buyers, references and `.test` links;
- a **preview sign-in** that does not check a password, and says so on the page.

## Configuration

Copy `.env.example` to `.env.local` and fill what you have. Nothing is required to browse.

| Capability | Variables | Without them |
| --- | --- | --- |
| Real accounts, database, private storage | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Preview session; no file upload |
| Payments | `PAYSTACK_SECRET_KEY`, `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY`, `PAYSTACK_WEBHOOK_SECRET` | Checkout button disabled; no order created |
| Alternative payments | `FLUTTERWAVE_SECRET_KEY`, `FLUTTERWAVE_WEBHOOK_SECRET` | Adapter refuses |
| Messaging | `BREVO_API_KEY`, `BREVO_SENDER_EMAIL` (plus SMS/WhatsApp sender fields) | Off; Brevo covers email, SMS and WhatsApp |
| AI extraction | `OPENAI_API_KEY`, `OPENAI_DEFAULT_MODEL` | Manual extraction only |
| Background jobs | `JOB_SECRET` | Scheduled routes reject calls |

`/admin/config` and `/api/v1/health` report this state from the environment, without printing values.

## Architecture

```text
app/
  (public)/          public site, auth screens, policies
  dashboard/         supplier workspace
  admin/             staff area (verification queue, configuration)
  api/v1/            JSON API: opportunities, health, Paystack webhook
  checkout/          order review and payment start
components/          UI primitives, header, footer, opportunity parts
lib/
  domain/            dates and zones, pricing, matching, verification, search
  data/              demo data and the local repository
  auth/              signed session, optional Supabase credential check
  payments/          provider adapters and settlement rules
  content/           policy copy
supabase/migrations/ PostgreSQL schema with RLS
tests/               domain tests (node:test)
```

Business rules live in `lib/domain` as plain TypeScript with no I/O, so they are testable and cannot be overridden by a page.

## Safety rules held in code

- A deadline with no evidenced time zone does not resolve to an instant.
- A country with several time zones gets no assumed zone.
- Publishing needs a verified status, an http source, an evidenced zone, a named reviewer and a complete checklist.
- A payment is settled only after a signature check, a status check, and an exact amount and currency match.
- An unpaid plan grants no paid entitlement.
- No invented value, buyer, requirement, contact or statistic is shown.

## Automated collection

The platform reads the sources on a schedule, not from a fixed snapshot.

- `GET` or `POST /api/v1/cron/sync` runs discovery. It needs `CRON_SECRET` (or `JOB_SECRET`) and refuses every call without it.
- `.github/workflows/opportunity-sync.yml` calls that endpoint every 6 hours. Add two repository secrets: `SYNC_URL` (the deployed base URL) and `SYNC_SECRET` (the same value as `CRON_SECRET`).
- `npm run sync` runs discovery from a terminal.
- Record status is worked out from the deadline on every read, so a record cannot stay "open" after its deadline passes.

### Where records are stored

- With `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` set, discovery writes to the `opportunities`,
  `opportunity_sources` and `opportunity_requirements` tables, and the pages read from Supabase. This is the path a
  hosted site uses: a serverless instance has no lasting disk.
- Without those keys, discovery writes `data/local/store.json` and the pages read that file. This is the local path only.
- `supabase/migrations/0001_init.sql` creates the tables. `0002_ingest.sql` adds the category codes, the deadline note and
  evidence columns, and the source dataset column. Apply both before the first hosted run.
- `npm run push:supabase` copies the local records into Supabase once, so the two stores agree.

Categories come from `lib/domain/categories.ts`. A notice gets a category only when its text matches a keyword rule there; unmatched notices show as `Other`.

## What is not built yet

These are tracked for a future release. Each one stays off and fails closed until its credentials and code are in place.

### Integrations pending

- [ ] Brevo email delivery code. The sender is verified and keys are set, but no send code runs yet; messages stay in-app.
- [ ] Brevo SMS sender approval (`ProcureNow` requested). SMS stays off until Brevo approves the name.
- [ ] Brevo WhatsApp. Needs a paid plan and approved templates; the free plan is not eligible.
- [ ] Swap the Gmail sender for a verified custom domain (for example `alerts@procurenow.ng`). Brevo marks freemail as not recommended for deliverability.
- [ ] Supabase session refresh (`@supabase/ssr` middleware). Sessions last 8 hours, then the user signs in again.
- [ ] File upload and private storage (needs Supabase storage).
- [ ] UNGM notices. Needs client ID/OTP and notice read scope approved by the UNGM Secretariat.
- [ ] AfDB direct access. Cloudflare blocks every path; sync depends on the Apify actor token.
- [ ] OpenAI document extraction (needs a key; the pipeline is manual in this build).
- [ ] Sync-run history in the database. Each run returns a JSON report now; the report is not stored yet.
- [ ] Playwright end-to-end tests and visual regression.
- [ ] Legal review of the policy text.

### Other integrations not yet wired

- [ ] Flutterwave payments (adapter written, refuses without keys).
- [ ] Sentry error monitoring and PostHog analytics.
- [ ] SMS/WhatsApp opt-in storage and consent records per channel.

## Deployment

See `docs/DEPLOYMENT.md`. In short: Vercel for the app, Supabase for Postgres, auth and storage, then set the environment variables and the Paystack webhook URL.
