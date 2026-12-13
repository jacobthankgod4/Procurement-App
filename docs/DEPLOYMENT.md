# Deployment

## 1. Create the services

1. **Supabase** project, then run `supabase/migrations/0001_init.sql` (CLI: `supabase db push`).
2. **Vercel** project from this folder. Build command `npm run build`, output handled by Next.js.
3. **Paystack** account. Add the webhook URL `https://<your-domain>/api/v1/payments/webhooks/paystack` and copy the secret key.
4. Optional: Flutterwave, Brevo (email, SMS, WhatsApp), Sentry, PostHog.

## 2. Set the environment

Copy `.env.example`, fill values, and add them to the host. Never commit `.env*`. Server-only keys:
`SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`, `PAYSTACK_WEBHOOK_SECRET`, `FLUTTERWAVE_*`, `BREVO_API_KEY`,
`OPENAI_API_KEY`, `JOB_SECRET`.

Public keys are limited to `NEXT_PUBLIC_*`. No secret may start with `NEXT_PUBLIC_`.

## 2b. Deploy on Vercel

1. Import the repository `jacobthankgod4/Procurement-App` in Vercel. Keep the root directory as the repository root
   (the app is at the top of the repo). Framework preset: Next.js. Build command `npm run build`.
2. Add these environment variables to Production (and Preview, if you want a preview site):

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | the project URL from Supabase, Settings, API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | the anon public key |
| `SUPABASE_SERVICE_ROLE_KEY` | the service role key. Server only. |
| `CRON_SECRET` | the same value as the repository secret `SYNC_SECRET` |
| `NEXT_PUBLIC_APP_URL` | the live URL, for example `https://procurenow.vercel.app` |
| `NEXT_PUBLIC_APP_ENV` | `production` |

3. Deploy. Then check `https://<your-domain>/api/v1/health` and `https://<your-domain>/opportunities`.
4. Give the live base URL to the repository secret `SYNC_URL`, without a trailing slash. The GitHub Action then calls
   `POST /api/v1/cron/sync` on the site every 6 hours and the run writes to Supabase.

Notes:

- The sync route asks for `maxDuration = 300` seconds. A Hobby plan stops a function at 60 seconds. The workflow sends
  one request per source (`worldbank`, `ted`, `undp`, `afdb`) so each call is short. On Hobby, keep `limit` low.
- A hosted instance has no lasting disk. Without the Supabase keys the site falls back to the file store and shows the
  demo records only. The sync run needs `SUPABASE_SERVICE_ROLE_KEY` to keep the records.
- Vercel sets its own cron. The GitHub Action is the scheduler here; do not add a second one, or two runs will overlap.

## 3. Replace the preview data

The local store is for review only. Before launch:

1. Apply both migrations: `0001_init.sql` then `0002_ingest.sql` (category codes are needed before any record is written).
2. Set `SUPABASE_SERVICE_ROLE_KEY`. With it, `lib/data/supabase-opportunities.ts` stores and reads the records, and
   `lib/data/store.ts` uses Supabase. Without it the app falls back to the file store, which does not work on a host.
3. Copy the already-collected records with `npm run push:supabase`.
4. Load real notices through the scheduled run, then work the verification queue.
5. Demo records stay in the file store only. The Supabase read filters `is_published = true`, and discovery never writes
   a demo row.

## 4. Turn on payments

1. Test with `sk_test` keys first. No real money moves.
2. Pay with a test card, confirm the webhook arrives, and confirm the order becomes `paid` once.
3. Send the same webhook twice and confirm the second call does not settle twice.
4. Switch to live keys, then repeat one small real payment and a refund.

## 5. Checks before launch

- [ ] `npm run build` passes.
- [ ] `npm test` passes.
- [ ] `/api/v1/health` shows the integrations you expect as configured.
- [ ] Sign-up, sign-in and sign-out work with Supabase.
- [ ] A row in `opportunities` with `is_published = false` is not readable by an anonymous user.
- [ ] Another organisation's saved opportunity returns no rows.
- [ ] A document in storage is reachable only through a signed URL.
- [ ] Checkout is refused when keys are absent.
- [ ] Deadline display shows the zone and says when it was assumed.
- [ ] Policy pages reviewed by a lawyer.
- [ ] Backups enabled in Supabase and a restore tested.

## Backups and recovery

Supabase takes daily backups on paid plans. Export `pg_dump` weekly to your own storage. A restore test is part of
launch, not an afterthought. Storage objects need their own backup policy.

## Monitoring

Sentry for errors, uptime check on `/api/v1/health`, and a log alert on webhook signature failures. Do not log card data,
tokens or document contents.
