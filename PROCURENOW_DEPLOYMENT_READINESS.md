# ProcureNow — Deployment Readiness

## Can this change be deployed?

The application code is ready to deploy:

- `npm run typecheck` passes with 0 errors.
- `npm test` passes, 19 of 19.
- Every changed page returned HTTP 200 on the local dev server.
- No database migration is needed for these changes.

## Environment variables on Vercel

Present: Supabase URL, anon key and service role key; Cloudflare account ID and token; Brevo keys; Apify token.

Missing and needed before money can move:

| Variable | Effect when missing |
| --- | --- |
| `PAYSTACK_SECRET_KEY` | Checkout refuses; no report can be sold |
| `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | Same |
| `PAYSTACK_WEBHOOK_SECRET` | No webhook can be verified |
| `SESSION_SECRET` | Cookies fall back to a public default secret |
| `CRON_SECRET` | Scheduled discovery rejects every call |
| `NEXT_PUBLIC_APP_URL` | Callback URLs fall back to `127.0.0.1` |

## Before selling a report

1. Connect Paystack in test mode and set the webhook URL `/api/v1/payments/webhooks/paystack`.
2. Add `opportunity_slug` to `orders` so a paid report can be found again. A migration is required.
3. Build the report page and the entitlement check.
4. Run a test purchase and confirm access is granted only after the webhook.
5. Make at least one record research complete, so the report button can appear.

## Before advertising the inventory

1. A reviewer must read notices and sign verification. Today 0 of 187 are verified.
2. Requirements must be copied from real notices. Today 0 of 187 have real requirements.
3. Nigerian sources must be added. Today 7 of 187 records are Nigerian and none has a state.

## Operational risks

- Ingestion publishes records immediately with `verification = 'unreviewed'`. The public list shows all of them. This is honest only because the research badge is now visible.
- The browse page returns all 187 records in one response, about 2 MB of HTML. Pagination is needed before the inventory grows.
- The in-process cache is 20 seconds per instance. Fine at this size.

## Rollback

Revert the commit and redeploy. No schema change is involved, so there is no data rollback.
