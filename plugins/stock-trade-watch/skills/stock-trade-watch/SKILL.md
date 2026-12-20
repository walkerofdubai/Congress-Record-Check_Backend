---
name: stock-trade-watch
description: Find new congressional stock trades through the Disclosed connector and queue them for review in CivicTrace. Use when asked to run or check the stock-trade watch, or for new member or spouse trades.
---

# Stock-trade watch

Disclosed's connector only works inside a Claude session, so this skill fetches the trades and `scripts/trade-watch.mjs` does the matching and saving. Nothing here changes a score.

## Run it

1. In the CivicTrace folder, merge origin/main first.
2. Call the Disclosed tool `get_recent_disclosures` with `days` 7 (use 30 for a first run or after a gap) and `limit` 50. Call it once per chamber (`house`, `senate`, `executive`) so one busy chamber can't crowd out the others. If a chamber returns 50, say the list may be cut off and rerun with a shorter `days`.
3. Save the replies, combined, as `.local/disclosed-trades.json` in the form `{"days":7,"trades":[ ...every trade object exactly as returned... ]}`. Do not edit, add or fill in any field. If a call failed, do not save a file for it, and say that chamber was not checked.
4. Run `npm run trades:watch`. It writes `data/trade-watch-queue.json`, `public/new-trades.json` (what profiles show under "Newly reported trades", the queue's trades minus any a reviewer marked wrong) and `.local/trade-watch-report.md`.
5. Before you commit and push, fetch and merge origin/main again. Other runs add to `data/trade-watch-queue.json` and `public/new-trades.json` on main while this branch waits, so a stale branch conflicts. If those two files conflict, take main's copy, then run `npm run trades:watch` again on the same `.local/disclosed-trades.json`: it only adds trades the queue doesn't already have, so the result is main's queue plus this run's new trades. Never hand-edit the queue.
6. Pass on the report in plain English, then say what the owner needs to do (review the queue; push the queue file if they want it kept).

## Rules

- The official filing (House Clerk, Senate eFD, OGE) is the record. Disclosed only finds the trade. A trade without an official link is left out.
- A member's own trades, and a spouse's, joint or dependent's, stay separate.
- Never say or imply wrongdoing. A disclosure is not misconduct, and the 45-day limit can run from when they learned of the trade. Say "reported", not "suspicious".
- Never change a score, an Ethics Record part or `data/` files other than the queue (and `public/new-trades.json`, which the script writes). Moving a trade into the official trade data is a later step the owner has not approved.
- If the connector fails or the script says "Not checked", say so. Never say "no new trades" unless the script said 0 new trades.
- The script cannot see the local database, so a trade the official data already has may still appear. Say so if relevant.
- Never open a pull request. After a push, give the compare link and say "Create pull request → Merge pull request → Confirm merge".

## Scheduling

Do not schedule it until the owner says to.
