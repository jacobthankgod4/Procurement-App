# API

Base path: `/api/v1`. Responses are JSON. Errors use `{ "error": { "code": "...", "message": "..." } }`.

## GET /api/v1/opportunities

Public. Returns stored opportunities with the same filters as the discovery page.

| Parameter | Type | Notes |
| --- | --- | --- |
| `q` | string, max 120 | keyword |
| `category` | string | category code |
| `country` | ISO 3166-1 alpha-2 | buyer country |
| `type` | string | `rfp`, `itb`, `eoi`, ... |
| `closing` | `any`, `7`, `14`, `30`, `open` | closing window |
| `sort` | `relevance`, `closing`, `published` | order |
| `limit` | 1 to 100, default 25 | page size |
| `offset` | integer, default 0 | page start |

Example:

```bash
curl "http://127.0.0.1:4790/api/v1/opportunities?category=medical_equipment&closing=14&limit=5"
```

```json
{ "data": [ { "id": "DEMO-0001", "title": "Supply of manual wheelchairs and walking aids", "isDemo": true } ],
  "meta": { "total": 1, "limit": 5, "offset": 0, "demo": true } }
```

Invalid input returns 400 with `INVALID_QUERY`.

## POST /api/v1/payments/webhooks/paystack

Called by Paystack only.

1. The raw body is checked against `x-paystack-signature` (HMAC-SHA512 of the secret key). A bad signature returns 401 `BAD_SIGNATURE`.
2. The reference must match an order we hold, or the call is acknowledged and ignored.
3. Status must be `success`, currency and amount must equal the order.
4. A repeat of a paid order returns `settled: true` without granting twice.

## GET /api/v1/health

Public. Reports which integrations have credentials. No values are returned.

```json
{ "status": "ok", "time": "...", "integrations": [{ "id": "paystack", "state": "not_configured" }], "configured": 0, "total": 8 }
```

## Not implemented yet

Auth, saved opportunities, watchlists, alerts, checkout initialisation, support requests and admin routes exist as server
actions and pages rather than public JSON routes. The OpenAPI description in `docs/openapi.json` covers the three routes
above only, and says so.

## Rate limiting

None in this build. Add Upstash Redis before exposing the API publicly, with per-IP limits on search and per-account
limits on writes.
