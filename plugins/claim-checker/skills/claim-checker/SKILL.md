---
name: claim-checker
description: Link the sentences where a member of Congress says how they voted to one federal bill, so the roll calls can decide whether each matches, and queue them for review in CivicTrace. Use when asked to run the claim checker, check vote claims, or fill out Truthful Statements.
---

# Claim checker

Members often say how they voted without naming the bill by number ("I voted for the tax reform that lowered taxes"). `npm run truth:auto` only decides the sentences its rules are sure of. Here you read the rest and say which bill each one is about and which way it says they voted. `scripts/claim-check.mjs` then decides it from the roll calls, by the same rules truth:auto uses, and queues it for the owner. **You never decide whether a claim is true. The record does.** Nothing counts on the site until the owner approves it in the review desk.

## Run it

1. In the CivicTrace folder, merge origin/main first.
2. Run `npm run truth:find`. It collects the sentences from the saved campaign text, speeches and statements (in `.local/record-claim-candidates/`). Then run `npm run claims:check` to see how many wait.
3. Run `npm run claims:check -- --batch 20`. It prints 20 unread sentences, each with the person, date, source and link.
4. For each sentence, decide one of:
   - **A bill:** the sentence says how *they* voted on *one* bill *in Congress*. Give the bill as `<Congress>-<type>-<number>` (`117-hr-5376`, `115-hr-1`, `118-s-870`), the Congress being the one in which they cast that vote, before the sentence's date. Give `said` as `Yea` (for) or `Nay` (against). Give `name` as the words in the sentence that name or describe the bill, copied exactly ("the Inflation Reduction Act", "major tax-reform").
   - **Skip,** with a short reason, when any of these is true:
     - a city council, state legislature or other non-federal vote
     - several bills in one sentence, or a pattern of votes ("consistently voted to…", "voted a dozen times…")
     - a vote on a nomination, a procedural motion ("voted to advance…", cloture) or an amendment
     - you can't tell which bill it is, or which Congress
     - someone else's words, or not a claim about a vote at all
5. Save `.local/claim-checks.json`:
   `{"checks":[{"n":1,"bill":"117-hr-5376","said":"Yea","name":"the Inflation Reduction Act"},{"n":2,"skip":"a state senate vote"}]}`
   Answer every number. A number you leave out stays unread for the next batch.
6. Run `npm run claims:check -- --finish`. For each bill it checks the name against the bill's own titles (GovInfo), looks up their votes (Voteview) and decides: their final votes before the sentence's date, in one Congress, all one way, either match what they said or don't. It writes `data/claim-check-queue.json` and `.local/claim-check-report.md`.
7. Pass on the report in plain English: how many were queued (matching and not matching), 2 or 3 real examples with the quote, link and the vote, and what was left out and why. Then tell the owner: approve or turn them down in the review desk (`npm run review:desk`).
8. If `npm test` shows "# fail 0", commit `data/claim-check-queue.json`, push your branch and give the compare link with "Create pull request → Merge pull request → Confirm merge".

## Rules

- Say only which bill and which way. Never say whether the claim is true, and never pick a bill to make a claim match or not match.
- When in doubt, skip. A wrong bill can make a true claim look false, and that is the costly mistake. The title check catches some wrong links, not all, which is why a person approves each one.
- Copy `name` from the sentence exactly. Don't add words to make the title check pass. If no words in the sentence fit the bill's titles, the script leaves it out, and that's the right result.
- A claim the record can't decide (no final vote before the date, votes both ways, a bill they didn't vote on) is left out and marked read. Report it as "the record can't decide", never as false.
- Never change a score formula or a minimum, or any `data/` file other than the queue.
- Never open a pull request.

## Scheduling

It can run weekly in the cloud, since it needs no keys: GovInfo and Voteview are free. The owner approves the queue in the review desk.
