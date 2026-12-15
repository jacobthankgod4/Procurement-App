# SEO implementation report

## Changed files

- `app/(public)/page.tsx` — added metadata and canonical URL.
- `app/(public)/opportunities/page.tsx` — converted metadata to `generateMetadata`; added canonical URL; noindex for filtered query URLs.
- `app/(public)/opportunities/[slug]/page.tsx` — improved title and description; canonical and OpenGraph; JSON-LD for the notice and breadcrumbs.
- `app/(public)/pricing/page.tsx` — improved metadata and canonical URL; Product/Offer JSON-LD from the catalogue.
- `app/(public)/bid-support/page.tsx` — improved metadata and canonical URL.
- `app/(public)/how-it-works/page.tsx` — improved metadata and canonical URL.
- `app/(public)/categories/page.tsx` — improved metadata and canonical URL; links to dedicated category pages.
- `app/(public)/categories/[slug]/page.tsx` — new dedicated category page with filtered notices.
- `app/(public)/locations/page.tsx` — improved metadata and canonical URL; links to dedicated country and state pages.
- `app/(public)/locations/country/[code]/page.tsx` — new dedicated country page.
- `app/(public)/locations/state/[state]/page.tsx` — new dedicated state page.
- `app/(public)/faq/page.tsx` — improved metadata and canonical URL.
- `app/(public)/learn/page.tsx` — improved metadata, canonical URL and links to new guides.
- `app/(public)/learn/bpp-registration/page.tsx` — new guide with official BPP links.
- `app/(public)/learn/nocop/page.tsx` — new guide explaining NOCOPO.
- `app/(public)/learn/find-opportunities/page.tsx` — new guide on finding notices.
- `app/(public)/learn/bid-security-tender-fee/page.tsx` — new guide on bid security and tender fees.
- `app/layout.tsx` — added Organization JSON-LD, search engine verification placeholders and optional GA4 script.
- `app/sitemap.ts` — added guide, category, country and state URLs.
- `docs/keyword-research-template.csv` — keyword research template.

## Tested features

- `npm run typecheck`: 0 errors.
- `npm test`: 27 tests, 27 pass, 0 fail.
- `npm run build`: succeeded.

## Search engine configuration

- `robots.ts` allows crawling of public pages and blocks dashboard, admin, checkout and API routes.
- Sitemap includes static pages, opportunity pages, guides, category pages, country pages and state pages.
- Filtered opportunity URLs use canonical `/opportunities` and `noindex, follow`.
- Canonical URLs added to key public pages.
- Verification meta tags are emitted only when `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` or `NEXT_PUBLIC_BING_SITE_VERIFICATION` are set.
- GA4 loads only when `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set.

## Outstanding dependencies

- No Google Keyword Planner, Google Search Console, Bing Webmaster Tools or competitor SEO tool credentials were available. No search volumes, positions or traffic figures were invented.
- The keyword spreadsheet is a template only.
- Guides are general information and should be reviewed by a procurement specialist before publication.
- Analytics conversion events for registrations, report purchases and bid-support enquiries still need GA4 event wiring.
- Product/Offer markup should be checked against the final visible pricing content before relying on rich results.