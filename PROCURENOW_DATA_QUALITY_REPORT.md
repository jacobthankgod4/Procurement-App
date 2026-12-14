# ProcureNow — Data Quality Report

Measured on 14 December 2026 against the live Supabase project (`xlqizsifdiypgrlshdyi`) and the production site.

## Published inventory

| Measure | Value | Note |
| --- | --- | --- |
| Published records | 187 | `is_published = true` |
| Demo records in production | 0 | Good |
| Open now | Deadlines that still resolve | See the admin data-quality screen for the live figure |
| No deadline | 31 | Cannot be scheduled or alerted on |
| No time zone | 43 | 26 of these use the buyer-country zone, labelled as an assumption |
| Impossible publication dates | at least 12 | `0202-12-07` and similar |
| Non-ISO country code | 6 | `FX` (France) |
| Countries | 72 | |
| Nigeria | 7 | 3.7% of the inventory |
| Nigeria with a state | 0 | So no state could be filtered |
| Estimated value recorded | 0 | Never invented, which is correct |
| Tender fee recorded | 0 | Never invented, which is correct |
| Bidder scope other than `any` | 0 | The classifier has nothing to classify |

## Requirements

- 187 requirement rows for 187 records, one each.
- Every row is the same placeholder: "The notice document has not been read yet…".
- Every row is marked `mandatory = true`.
- Result: the public page showed a mandatory item for every record, and no record had a real requirement.

**Change made:** the placeholder is no longer shown as a buyer requirement, and it is no longer counted as a mandatory item. The record now says the requirements have not been copied out yet. A research score of 0–100 is shown instead, with the missing steps named.

## Verification

- `unreviewed` = 187. Every other status = 0.
- No reviewer name is recorded for any record.
- The publish rule (verified status, http source, evidenced zone, named reviewer, complete checklist) is implemented and tested, but it is not applied to the ingestion path: ingest writes records as published and unreviewed.

**Risk:** a public reader sees 187 records with no verification. The UI must not imply otherwise. It now shows "Listing only" or "Research in progress" per record.

**Recommended operation:** ingest to a draft state, then let a reviewer publish. Until that exists, the research badge and the data-quality screen are the honest control.

## Sources

| Dataset | Records |
| --- | --- |
| World Bank procurement notices API | Largest share |
| UNDP procurement notices | Second |
| AfDB via Apify | Present, dependent on the token |
| EU TED API | The European share, including the `FX` records |

All 187 records have an `https` source URL. That is the strongest part of the data.

## Fixes applied in code

1. **Dates:** a date outside 1990–current+2 years becomes `null`, so the page says "Not stated" instead of printing year 0202. Applied to publication dates and deadlines.
2. **Country codes:** `FX → FR` and `UK → GB` are mapped. Any other unknown code is shown as "Unrecognised country code XX", never guessed.
3. **Placeholder requirements:** filtered out of the requirement list and the mandatory count.
4. **Research score:** nine evidence steps, one score, shown on the record and in the admin screen.
5. **One counting module:** `lib/data/stats.ts` now supplies the home page, browse page, category page counts and the admin screens.
6. **Nigeria:** a state filter appears only when at least one Nigerian record has a state. No state is invented.

## What still needs human work

- Read each notice and copy its real requirements. This is the single largest task: 187 records.
- Record the buyer's own reference, deadline text, time zone evidence, tender fee and bid security from the notice.
- Sign verification with a reviewer name.
- Add Nigerian sources and Nigerian records.
- Correct the 12 impossible dates at the source, not only in display.

The platform cannot sell a complete report until this work is done for the records it sells.
