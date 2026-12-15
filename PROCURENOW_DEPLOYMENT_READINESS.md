# ProcureNow — Deployment Readiness

## Can this change be deployed?

The application code is ready to deploy:

- `npm run typecheck` passes with 0 errors.
- `npm test` passes, 21 of 21.
- `next build` succeeds.
- The production database migration `0004_research.sql` has been applied.
- The live site serves the current build (last verified after commit `77de240`).

## Environment variables on Vercel

Present: Supabase URL, anon key and service role key; Cloudflare account ID and token; Brevo keys; Apify token.

Required before money can move:

| Variable | Effect when missing |
| --- | --- |
| `PAYSTACK_SECRET_KEY` | Checkout refuses; no report can be sold |
| `SESSION_SECRET` | No session cookie can be signed in production. Sign-in and registration return a readable "temporarily unavailable" message instead of creating a session (before this was handled they returned HTTP 500), so no one can log in or register |

Optional hardening (the code has safe fallbacks):

| Variable | Fallback when missing |
| --- | --- |
| `NEXT_PUBLIC_APP_URL` | The callback origin is read from the request host |
| `PAYSTACK_WEBHOOK_SECRET` | Not used: the webhook is signed with `PAYSTACK_SECRET_KEY` |
| `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | Not used: checkout is a server-side redirect to Paystack |

## Before selling a report

1. Add `PAYSTACK_SECRET_KEY` (live or test) to Vercel for Production, Preview and Development.
2. Redeploy so the new environment variable is loaded.
3. Buy one test report and confirm the callback unlocks it. The callback verifies the
   transaction with Paystack server-side and compares the reference, amount and currency
   with the internal order; a browser redirect alone grants nothing.
4. Set the Paystack webhook to `/api/v1/payments/webhooks/paystack`. This is optional for
   settlement (the callback verifies directly) but gives a second, independent path.

## Current inventory

- 316 published records: 167 African, 149 elsewhere.
- 169 records researched and signed, with reviewer, review time, score and notice excerpt.
- 165 on sale: 102 African, 63 global. 22 full-notice tier, 143 notice tier.
- 147 records remain unresearched or unpublishable and are not sold.
- No sold record still carries the "not read yet" placeholder.

## Operational risks

- Ingestion publishes records immediately with `verification = 'unreviewed'`. The research
  badge and the sale gate make that visible; the record is not sold until it is signed.
- The browse page returns all records in one response. Pagination is needed as the
  inventory grows.
- The in-process cache is 20 seconds per instance. Fine at this size.

## Rollback

Revert the commit and redeploy. `0004_research.sql` is additive (new nullable columns),
so the previous build keeps working against the same database.
