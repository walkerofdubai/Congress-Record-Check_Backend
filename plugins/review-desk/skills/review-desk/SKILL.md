---
name: review-desk
description: Walk the CivicTrace owner through everything that waits for a person (vote claims, pledges, stock trades, legal records, promises against the record) a few at a time, and record their one-letter answers. Use when the owner asks to review the queues, run the review desk, or approve what the plugins found.
---

# Review desk

The promise finder, claim checker, stock-trade watch and legal check all end with "a person reviews the queue". The desk puts every queue in one place. `scripts/review-desk.mjs` shows the items and records the answers through each queue's own files and checks. **The owner decides. You present and record.**

## Run it

1. In the CivicTrace folder, merge origin/main first.
2. Run `npm run review:desk` and tell the owner how many wait in each queue.
3. Run `npm run review:desk -- --next 10`. Show the 10 items in the chat, numbered as printed, each in a few plain lines: who, what they said or what was found, the link, the date, what the record shows and what each answer does. Keep the links clickable. Don't add your own verdict. If the owner asks what you think, give your reasons from the item's own text and record, and say it's their call.
4. Collect the owner's answers, for example "1 y, 2 n, 3 through 5 y". The letters:
   - **vote claim:** y counts it · n turns it down (the wrong bill, or not their claim)
   - **pledge:** y approves it · n turns it down
   - **stock trade:** y the filing shows this trade · n it doesn't (wrong person or details)
   - **legal record:** n not about them · y about them (a case to write)
   - **promise against the record:** y takes the draft verdict · k kept · p partly · b broken · c changed position · w waiting · u unclear · n not a promise or the wrong bill
   - **s** or no answer: skip it for now
5. Run `npm run review:desk -- --decide "1y 2n 3-5y"` with their answers. It says what each answer did and which files changed.
6. Run what it lists under "Next":
   - `npm run statements:record` after pledges are approved
   - `npm run truth:build` after vote claims are counted
   - for a legal record marked "about them", write the case in `data/legal-reviews.json` in the same form as the other cases (title, type, date, decided, status, stage, kind, summary, outcome, sources, following `Scores/05_ETHICS_RECORD.md`) and add its link to that person's `records`. Show the owner the case before committing.
7. Offer the next 10. When the owner stops, run `npm test`. If it shows "# fail 0", commit the changed files, push your branch and give the compare link with "Create pull request → Merge pull request → Confirm merge".

## Rules

- Never answer for the owner, and never run `--decide` with letters they didn't give.
- Show each item's link. The saved page or official filing is the record. Disclosed, the claim checker's bill link and the promise finder's draft are only leads.
- A stock trade is never "suspicious". A disclosure isn't wrongdoing, and the 45-day limit can run from when they learned of the trade.
- "Not about them" on a legal record is for a namesake or a passing mention, never to clear someone of a real case.
- Never change a score formula or a minimum.
- Never open a pull request.

## Scheduling

Don't schedule it. It needs the owner's answers. Run it whenever they have ten minutes, on the phone or at the computer.
