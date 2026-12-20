---
name: bill-influence
description: Pull who lobbied on each bill CivicTrace follows (Gov Relations) and how its sponsor was funded (Poliscope), and save them for the bill pages. Use when asked to run or refresh bill lobbying or sponsor funding.
---

# Bill influence

The Gov Relations and Poliscope connectors only work inside a Claude session, so this skill fetches the records and `scripts/bill-influence.mjs` checks and saves them. Nothing here changes a score.

## Run it

1. In the CivicTrace folder, merge origin/main first.
2. List the bills to pull: the ids in `public/research.json` `bills` (for example `119-s-1582`). For a first run do all; later runs only bills that have no entry in `public/bill-influence.json` or are older than 90 days (`pulled`).
3. For each bill, with its number written the usual way (`119-s-1582` is "S. 1582", congress 119; Poliscope writes it `S-119-1582`):
   - Gov Relations `who_lobbies_on_bill` (bill "S. 1582", congress 119). Keep `reports_naming_it`, `firms_naming_it`, `clients_naming_it`, `url`, and for each of the top 15 `companies` by reports: `name`, `url`, `reports`, `lobbying_through`.
   - Poliscope `get_bill_lobbying` with `limit` 1. Keep `meta.total` as the cross-check count. (It is a different count from Gov Relations, which is expected: say so, never reconcile them.)
   - Poliscope `get_bill_sponsor_funding` with `limit` 10. Keep the sponsor's `name`, `bioguide_id`, `party`, `state` and `funding`: `cycles`, `num_donors`, `total_raised`, `small_dollar_pct` and `top_donors` (`name`, `type`, `total`, `num_contributions`, `entity_id`).
4. Save everything as `.local/bill-influence.json` in the form `{"pulled":"YYYY-MM-DD","bills":[{"bill":"119-s-1582","lobbying":{"reports":319,"clients":113,"firms":86,"url":"…","xcheck":{"filings":382,"source":"Poliscope"},"top":[{"name":"…","url":"…","reports":18,"through":["…"]}]},"sponsor":{"name":"…","bioguide":"…","party":"…","state":"…","funding":{"cycles":[2020],"donors":10999,"raised":33337851,"smallPct":11.8,"top":[{"name":"…","type":"pac","total":106600,"gifts":2,"entityId":"…"}]}}}]}`. Do not edit, round, add or fill in any value. If a call failed, leave that part out and say which bill and part was not checked.
5. Run `npm run bill-influence`. It writes `public/bill-influence.json`, `data/bill-influence-queue.json` and `.local/bill-influence-report.md`.
6. Pass on the report in plain English, then say what the owner needs to do (review the queue; push the two files).

## Rules

- Lobbying and sponsor funding are association. A report naming a bill does not say whether the client was for or against it, and a gift to the sponsor does not show it changed a vote. Never say or imply cause.
- The official record is lda.gov and the FEC. The connectors only find it. A client without a govrelations.ai or lda.gov link is left out.
- Never merge companies or donors by name. "Visa Inc" and "Visa U.S.A. Inc." stay separate and are queued for review.
- Individual donors are never named; the script drops them.
- A bill the connectors did not return shows as "not read yet", never as "no lobbying".
- Never change a score, `data/` files other than the queue, or run on a schedule until the owner says so.
- Never open a pull request. After a push, give the compare link and say "Create pull request → Merge pull request → Confirm merge".
