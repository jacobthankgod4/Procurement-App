# ProcureNow — Customer Journey Tests

Date: 14 December 2026. Environment: local dev server `127.0.0.1:4790` connected to the live Supabase project.

Only the checks below were run. Anything not listed was not tested.

## Journey A — New visitor

| Step | Check | Result |
| --- | --- | --- |
| Home page loads | HTTP 200, shows the headline and the two calls to action | Pass |
| Home counts | 187 published, 7 Nigerian, 72 countries, 24 categories | Pass |
| Browse list | `/opportunities` 200 | Pass |
| Filter by country | `/opportunities?country=NG` shows "7 of 187 published records" | Pass |
| Filter by research status | `/opportunities?research=listed` shows "187 of 187" | Pass |
| Open a notice | `/opportunities/undp-undp-nga-01553` shows "Listing only", the research message and the report card | Pass |
| Sample report | `/sample-intelligence-report` 200, shows every section and the demo-data label | Pass |
| Register page loads | `/register` 200 (not submitted) | Pass |

## Journey B — Report purchase

| Step | Result |
| --- | --- |
| The report button appears on a record | Not reached: no record is research complete, so the button correctly does not appear |
| Checkout page with a product | 307 to login for a visitor, as designed |
| Order created, Paystack initialised, entitlement granted, report reopened, PDF downloaded | **Not tested.** No Paystack key is set, so the flow cannot start |

## Journey C — Failed payment

Not tested. It needs a configured provider.

## Journey D — Supplier matching

Not tested in the browser. The scoring rules are covered by unit tests (`tests/domain.test.mjs`).

## Journey E — Bid workspace

Not tested. There is no upload path yet.

## Journey F — Admin research

| Step | Result |
| --- | --- |
| Admin area without a session | 307 to login | Pass |
| Data-quality screen | Not viewed as a signed-in staff user |
| Review a notice, sign verification, publish | Not tested |

## Journey G — Data isolation

Not tested with two organisations.

## Automated checks

| Check | Result |
| --- | --- |
| `npm run typecheck` | 0 errors |
| `npm test` | 19 tests, 19 pass |
| Placeholder requirement absent from the home page HTML | Pass (0 occurrences) |
| Placeholder requirement absent from the opportunity page | Pass |

## Visual checks

Screenshots were taken on the production site and saved in `screenshots/`:

- `home-desktop-2.png` — home hero at 1440px.
- `home-desktop-opportunities.png` — recently published and Nigeria sections at 1440px.
- `home-mobile-hero.png` — home at 390px.
- `home-mobile.png` — statistics and list at 390px.
- `sample-report-desktop.png` — sample report at 1440px.
- `opportunity-desktop.png` — a Nigerian notice at 1440px.

Checked: no horizontal overflow at 390px (`scrollWidth` 375, `innerWidth` 390), the card list renders, and the research label and report card appear.

Not checked: 360px, 768px, 1024px and 1920px; keyboard navigation; a screen reader.
