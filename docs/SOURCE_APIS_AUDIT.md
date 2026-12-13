# Source API audit — ProcureNow vs the UNGM Developer Center

Audited: 12 December 2026. Scope: the ProcureNow project at `procurenow/`, and the
UNGM API catalogue at `developer.ungm.org`.

## 1. Direct answer

**No UNGM API is integrated. No procurement source API is integrated at all.**

Evidence from the code:

- `rg -i "ungm" procurenow/` returns **0 matches**. No client, no token call, no endpoint constant.
- The only outbound API calls in the project are the two payment adapters:
  `api.paystack.co/transaction/initialize` and `api.flutterwave.com/v3/payments`.
- There is no connector module, no sync runner, no scheduled job and no API key for any procurement
  source. `source_connectors` and `source_sync_runs` exist as empty tables in
  `supabase/migrations/0001_init.sql`; nothing writes to them.
- The site reads `lib/data/demo.ts` through the local store. Every record is marked `isDemo`.

So the earlier statement stands and is worth repeating plainly: ProcureNow currently has **no live
procurement data**. The public pages show demo records only.

## 2. What each UNGM API family does, and what it means here

| Family | What it does | Token needed | Needed by ProcureNow? | State |
| --- | --- | --- | --- | --- |
| Getting started (connectivity check) | Confirms a token works | Any valid token | Only as a health check after credentials exist | Not integrated |
| Authentication — client secret, token, refresh, secret update/reset, redirect URI, OIDC | Issues and manages access | Client ID + secret from UNGM | Yes, for any server-to-server sync | Not integrated |
| Vendor API (create, sync, search, documents, contacts, helpers) | Reads and writes supplier records in UNGM | Client credentials for `SyncVendors`; user token for the rest | Optional. Useful to confirm a supplier's UNGM number and contacts | Not integrated |
| Individual consultant API | Consultant records | Client credentials for `SyncIndividualConsultants` | No. ProcureNow serves firms | Not integrated |
| Implementing partner API | Partner records | Not on the client-credentials list | No | Not integrated |
| Notice and Expression of Interest API (22 articles) | Creates, publishes and reads notices | **User token via Authorization Code Grant** | Yes for discovery, but see §3 | Not integrated |
| Contract Award API | Publishes awards | Agency user token | No. We do not publish awards | Not integrated |
| Long Term Agreement API | Publishes LTAs | Agency user token | No | Not integrated |
| Sanctions API + Ineligible Vendor Lists | Sanctions and ineligibility records | **Client credentials** for `VendorSanctions` and `IneligibilityLists` | Yes, for supplier screening | Not integrated |

## 3. The constraint that decides the notice question

The UNGM documentation is specific, and the two pages disagree in wording:

- **Client Credentials Grant** lists the resources a machine token may reach:
  `GET /API/SyncVendors`, `GET /API/SyncIndividualConsultants`, `GET /API/ExpressionsOfInterest`,
  `GET /API/IneligibilityLists`, `GET /API/VendorSanctions`, `POST /API/Vendors`.
  **`/API/Notices` is not on that list.**
- **Get Notices** says it "will return all the notices" but requires a user access token from the
  Authorization Code Grant.
- **Search notices** says: "you have access to all the notices **created by your agency**", with the
  same user-token requirement.

Consequence: a third-party product cannot read the full UNGM notice list with client credentials.
Reading notices needs a UNGM **user** to authorise the app, and the documented search is scoped to
that user's agency. Building UNGM notice discovery therefore needs an agreement with the UNGM
secretariat (an agency client with read scope), not more code.

Measured behaviour, anonymous:

| Request | Result |
| --- | --- |
| `GET https://ungm.org/API/Notices` | `301` → `https://www.ungm.org/API/Notices`, then `401` `{"error":{"message":"Authorization has been denied for this request."}}` |
| `GET https://www.ungm.org/API/VendorSanctions` | `401`, same body |
| `POST https://www.ungm.org/API/token` (dummy client) | `411 Length Required` from the host, so the endpoint is live but needs a real client and a body |
| `GET https://www.ungm.org/Public/Notice` | `403` (bot protection on the public site) |

So there is no anonymous path, and no path at all until UNGM issues a client ID.

## 4. Other sources

As of this update, ProcureNow does ship three no-credential connectors, ported from the separate
Waide Procurement OS project (no code is shared; the logic was rewritten in TypeScript):

- World Bank procurement notices (`search.worldbank.org/api/v2/procnotices`)
- EU TED notices v3 (`api.ted.europa.eu/v3/notices/search`)
- UNDP procurement notices (`procurement-notices.undp.org/search.cfm`)

Run with `npm run fetch:opportunities` or `POST /api/v1/admin/sync` (guarded by `JOB_SECRET`).
One source remains deliberately unwired: UNGM (no anonymous feed). AfDB is now reachable through a
Cloudflare-bypass connector that runs the public Apify actor `publicmoney/afdb-procurement-scraper`
and requires an `APIFY_TOKEN` (free tier available). Without the token the connector fails closed and
AfDB stays in the blocked list.

## 5. What an integration would need, in order

1. **UNGM client ID and OTP** from the secretariat. Create the client secret with
   `PUT https://ungm.org/API/Clients('<id>')`.
2. **Token client** with caching: `POST https://ungm.org/API/token`,
   `grant_type=client_credentials`, cache the token until expiry, and treat `401` as "re-authenticate
   once, then fail closed". Never log the token.
3. **Sanctions sync** first, because it is permitted by client credentials and adds real value:
   `GET /API/VendorSanctions` and `GET /API/IneligibilityLists`, stored against supplier records with
   the source URL and retrieval time, screened by name with the match states already modelled.
4. **Vendor sync** only if the product verifies supplier UNGM numbers: `GET /API/SyncVendors` with
   paging, plus `GET /API/Vendors(...)/Documents` and contacts.
5. **Notices**: write the connector against the documented OData shape only after UNGM confirms
   read scope. The data model already fits: `Title`, `Reference`, `Type`, `TimeZone`, `Deadline`,
   `DatePublished`, `Status`, `UnspscIds`, `CountryISO3Codes`, `@odata.nextLink` paging, and
   `$filter`/`$expand` for deadlines and contacts.
6. **Jobs and recording**: a run row per sync with counts and errors, a source row per notice, and a
   reviewer task. The tables exist; the code does not.

Environment variables to add when credentials arrive:

```
UNGM_BASE_URL=https://www.ungm.org/API
UNGM_CLIENT_ID=
UNGM_CLIENT_SECRET=
UNGM_TOKEN_URL=https://www.ungm.org/API/token
UNGM_USER_TOKEN=        # only for notice reads, if UNGM grants a user-scoped client
```

Do not commit these, and do not put any of them in a `NEXT_PUBLIC_` variable.

## 6. Verification steps once credentials exist

```bash
# 1. token
curl -s -X POST "$UNGM_TOKEN_URL" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials&client_id=$UNGM_CLIENT_ID&client_secret=$UNGM_CLIENT_SECRET"

# 2. sanctions, with the token from step 1
curl -s -H "Authorization: Bearer $TOKEN" -H "Accept: application/json" \
  "$UNGM_BASE_URL/VendorSanctions"

# 3. notices — expect 401 until read scope is granted
curl -s -o /dev/null -w "%{http_code}\n" -H "Authorization: Bearer $TOKEN" \
  -H "Accept: application/json" "$UNGM_BASE_URL/Notices"
```

## 7. Honest summary

- The UNGM catalogue is documented and usable, but access is gated: a client ID is required, and
  notices are agency-scoped behind a user token.
- ProcureNow now ships four connectors (World Bank, TED, UNDP, and AfDB via Apify). UNGM remains unwired.
- The parts that can be built without a special agreement are sanctions and ineligible-vendor
  screening. The part the product most needs, notice discovery, is blocked on UNGM approval.
- Until then, the honest product is: a working platform, demo records clearly labelled, and a
  source registry ready for the first approved connector.
