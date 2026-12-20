---
name: promise-finder
description: Find specific, checkable campaign promises in a person's saved campaign text and queue them for review in CivicTrace. Use when asked to run the promise finder, find promises for someone, or fill out the Trustworthy score.
---

# Promise finder

You read what a person said and pick out the pledges a voter could later check. `scripts/promise-extractions.mjs` then checks every quote word for word against the saved page and queues it. Nothing here changes a score until the owner approves the queue.

## Run it

1. In the CivicTrace folder, merge origin/main first.
2. Choose the people. If the owner named some, use them. Otherwise take people with no promises found yet: `node scripts/score-coverage.mjs` lists who lacks a Trustworthy grade and why. Do a handful per run (5 to 10), not hundreds.
3. For each person run `npm run promises:extract -- --text <id>`. It prints the issue questions (id, label, what side 0 and side 1 mean) and every saved document with its link and date. If it says no saved documents, say that person was not read. Do not look for the text elsewhere, and never write from memory.
4. Pick out pledges. Count one only when all of these are true:
   - It commits them ("I will…", "I'll vote against…", "I support…") in their own voice, about something they could do in office.
   - It is specific and checkable: a vote, a bill or a clear policy. Skip slogans ("fighting for working families") and goals anyone could claim ("lower costs").
   - It fits one question in the list and takes one side of it by that question's wording. If it only gestures at the topic, skip it. (Example of a bad match: a pledge to pass "Grant's Law" on released criminals is not a pledge on a southern border wall.)
   - It is not someone else's words quoted on their page, sarcasm, or a description of a past vote.
   - Take at most one per question per campaign year, the clearest.
5. Save `.local/promise-extractions.json` as `{"extractions":[{"person":"<id>","question":"<question id>","side":0,"quote":"<copied exactly>","url":"<the document's link, exactly>"}]}`. Copy the quote character for character from the printed text. Never fix, shorten without `...`, or merge sentences. Do not add a date or source title; the script takes them from the page.
6. Run `npm run promises:extract`. It writes `data/promise-extractions-queue.json` and `.local/promise-extractions-report.md`.
7. Pass on the report in plain English: how many were queued, which were left out and why, and 2 or 3 real examples with quote, source link and date. Then say what the owner needs to do: look at the queue, run `npm run promises:extract -- --approve` (or with person ids), then `npm run statements:record`, then commit and push the files it wrote.

## Run it on the unread statements (a batch)

The weekly job counts the speeches, press releases and posts nobody has read yet (`data/collected-statements`) and leaves a "ready for a Claude batch" note in the morning report. When the owner says "Run the promise finder on the next 5 people" (or another number):

1. Merge origin/main first. Run `npm run promises:ai -- --dry-run` and say how many people and documents wait.
2. Run `npm run promises:ai -- --batch 5`. It prints the questions and each person's unread statements with their link and date, and remembers the batch in `.local/promise-batch.json`. Read it all.
3. Pick pledges by the rules below, exactly as for one person. Save `.local/promise-extractions.json` (same format as above, each item's `url` copied from the `===` line of the document the quote is in).
4. Run `npm run promises:ai -- --finish`. It checks every quote, queues what passes, and marks the batch read. If it says "Not checked", say so; the batch stays unread.
5. Report as in step 7 above. A person with no pledges in their statements still counts as read: say "read, nothing qualified", never "no promises exist".

## Rules

- Every quote needs a link and date from a saved page. Never invent or paraphrase a quote. If the script leaves one out, report it as left out, do not retry with edited wording to force it through.
- A pledge on file is not a kept or broken promise. Matching it to bills and votes is done afterward by `npm run statements:record` (build-promises), only with actions dated after the pledge.
- Unknown is not none: a person with no saved text is "not read", never "no promises".
- Never change a score formula or a minimum, or any `data/` file other than the queue.
- The script can't judge whether a pledge fits its question or side. Say so when presenting the queue.
- Never open a pull request. After a push, give the compare link and say "Create pull request → Merge pull request → Confirm merge".

## Scheduling

Run it by hand. The weekly autopilot job `promise-finder` only counts what is unread and leaves a note for the morning report; with `ANTHROPIC_API_KEY` in `.dev.vars` it would read them itself with the same checks and queue.
