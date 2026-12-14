# ProcureNow — Security Review

Scope: the code in this repository and the production configuration reported by `/api/v1/health` and `/admin/config`.
This is a code and configuration review. It is not a penetration test.

## Access control

| Control | Finding |
| --- | --- |
| Admin area | `app/admin/layout.tsx` requires a session and a staff role, or a preview session. Preview sessions are labelled on screen. |
| Review actions | `canReview` allows `verification_reviewer` and `administrator` only. |
| Money actions | `canManageMoney` allows `finance_officer` and `administrator` only. |
| Server actions | Role checks run inside the action, not only in the page that renders the form. |
| Organisation isolation | User data is read and written by `organisationId` from the session. Supabase RLS policies exist in `supabase/migrations/0001_init.sql`. |

**Risk:** the preview session grants staff screens when no real staff account is configured. It is clearly labelled, but it must be impossible to reach in production. Today it is reachable because `isStaff` is bypassed by `session.preview`. Recommendation: refuse preview sessions when `NODE_ENV === 'production'`.

**Risk:** RLS policies were not re-tested in this review. They must be tested with two real organisations before the product takes customer documents.

## Secrets

- Only `NEXT_PUBLIC_*` values reach the browser.
- `SUPABASE_SERVICE_ROLE_KEY`, `PAYSTACK_SECRET_KEY`, `BREVO_API_KEY`, `CLOUDFLARE_API_TOKEN` and `APIFY_TOKEN` are read on the server only.
- `.env.local` is ignored by git. No secret was found in the repository.
- `SESSION_SECRET` must be set in production. When it is missing, the cookie signer falls back to `PAYSTACK_WEBHOOK_SECRET` and then to a public default string. A known default makes session forgery possible.

**Action required:** set `SESSION_SECRET` to a random 32+ byte value on Vercel.

## Payments

- The webhook verifies the HMAC signature over the raw body.
- Settlement then checks the status, the amount, the currency and the reference against the stored order.
- A duplicate event for a paid order returns success without a second entitlement.
- Access is never granted from a browser redirect.
- No card data is stored.

**Not tested:** no live or test key is set, so no real webhook has been received in this environment.

## Input handling

- Server actions read `FormData` and validate known values.
- Search parameters are read as strings; they reach the query only as filters, not as SQL.
- Supabase access uses the client library, so queries are parameterised.
- Zod is available and used in parts of the codebase, but not every form validates with it.

## Uploads and storage

No upload is implemented yet. When it is added, it needs: file type allow-list, size limit, a private bucket, signed URLs with a short expiry, and an organisation-scoped path.

## Logging

- Extraction failures log an error message, not the API key.
- No personal data is written to the console in the paths reviewed.

## Rate limiting

`lib/rate-limit.ts` exists and is used on selected actions. It is in-memory, so it resets on each serverless instance. It is not a defence against a distributed attack.

## Data protection (Nigeria Data Protection Act 2023)

The platform stores names, business emails, phone numbers, business documents and payment references.

Steps that need legal advice:

- A lawful basis for processing and a retention period.
- A privacy notice that names the data controller and the NDPC-registered status where required.
- A data-subject request route (access, correction, deletion).
- A breach notification procedure.
- Where data is stored outside Nigeria, the transfer basis.

The current `/privacy` page is a starting draft. It must be reviewed by a Nigerian lawyer before paid use.

## Priority actions

1. Set `SESSION_SECRET` in production.
2. Disable preview sessions in production.
3. Test RLS with two organisations.
4. Add a signed-URL and private-bucket design before document upload goes live.
5. Get the privacy notice reviewed.
