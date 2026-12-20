---
name: disclosure-reader
description: Read congressional financial disclosures that were filed as scanned images (no text), from their page images, and save them for CivicTrace. Use when asked to read the scanned or unread disclosures, or who still has "Not read yet" on their financial disclosure.
---

# Disclosure reader

Some members file their annual report as a scanned image, so the refresh's text reader gets nothing. This skill reads those pages by sight. `scripts/disclosure-gaps.mjs` says who is waiting and `scripts/scanned-disclosures.mjs` checks and saves what you read. Nothing here changes a score.

## Run it

1. In the CivicTrace folder, merge origin/main first. Run `node scripts/disclosure-gaps.mjs` (the autopilot does this too), then `node scripts/scanned-disclosures.mjs --list`.
2. For each person waiting (do a few at a time): `node scripts/scanned-disclosures.mjs --render <id>`, then look at each page image in `.local/scans/<id>/`. If Tesseract is installed (`brew install tesseract poppler`, on the owner's Mac), run `node scripts/scanned-disclosures.mjs --ocr <id>` too: it saves each page's printed words to `ocr-N.txt`. On a computer without a way to look at the images, OCR text is the backup, with the limits below.
3. Write `.local/scanned-reads.json` as `{"reports":[{"id","doc","url","pages", "assets":{"items":[...]}, "income":..., ...}]}`. `doc` and `url` are copied from the list, never typed from memory. Schedules: `assets`, `income`, `positions`, `agreements`, `gifts`, `travel`, `liabilities`, `transactions`. Each item is `{name|source, value|amount, owner, page, quote}`, where `quote` is the line as printed.
4. Run `node scripts/scanned-disclosures.mjs --import`. Fix anything it refuses. It writes `data/scanned-disclosures.json`.
5. Say in plain English who was read, who wasn't, and what the owner needs to do (commit and push `data/scanned-disclosures.json`).

## Rules

- OCR reads words, not ticked boxes. A Yes/No answer, an asset's value range, a type of income and "none" are never taken from OCR text alone: when only OCR is available, leave them null and read the names, dollar amounts and dates only. A page OCR calls unread is unknown, never an empty schedule.

- Unknown is not none. A schedule you could not read or did not reach is `null`. "None" is only `{none:true,page}` for a page you saw that shows the schedule empty.
- Page 1's Yes/No answers must agree with the schedule pages. If the form says Yes but the schedule is blank (or the reverse), leave that schedule null and say why in `notes`.
- Values are the ranges printed on the form (for example $15,001 - $50,000). Never turn a range into a number, and never fill in a value you can't read: leave the item out and say so.
- Check the name and state on the form against the person. A namesake or a spouse's line is not theirs: owner SP, DC or JT stays marked as printed.
- Never say or imply wrongdoing. Never change a score, Ethics Record or any other file. Never open a pull request; after a push give the compare link and say "Create pull request → Merge pull request → Confirm merge".
- Leave the president out (his OGE report has its own job).
