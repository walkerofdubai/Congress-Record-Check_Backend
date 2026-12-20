---
name: research-scan
description: Search recent news and public records for developments that bear on CivicTrace's six scores, check each finding's identity match, log it in data/research-log.json and feed the review queues. Use when asked to run the research scan, brief on developments, or on the weekly schedule.
---

# CivicTrace research scan

Find recent articles and official records about members of Congress and candidates that bear on the six scores, summarize each in our own words, rate it, and log it. `scripts/research-scan.mjs` checks every finding before it is logged.

**A finding is a lead, never evidence.** It never sets or changes a grade, a verdict or a case. It becomes a task to check the primary record (an ethics statement, an FEC case, a roll call, a scorecard page), so a record nobody has read stays unknown, not clean.

## Run it

1. Merge origin/main. Run `npm run research:scan -- --context`. It prints the date of the last scan (scan from then, or the last 14 days), every item logged in the last 60 days (don't log those again; a new development in one is logged with `related` set to its url), the score keys and the topics.
2. Scope: if the owner names a person, topic, state or period, search that. Otherwise run the standard scan:
   - **ethics** (Ethics Record): House Ethics Committee, Office of Congressional Conduct, Senate Ethics Committee statements, investigations, reports
   - **fec** (Ethics Record, Big Money Independence): FEC enforcement cases, settlements, fines, complaints; indictments, pleas, convictions, court settlements
   - **fact-check** (Trustworthy): new fact-checks of members and candidates by FactCheck.org, PolitiFact, AP, Washington Post (only fact-checkers cleared in `data/fact-checkers.json` are counted later; a lead is fine)
   - **scorecard** (Ideology, Working Families First): interest group scorecard releases (AFL-CIO, NTU, CCAGW, League of Conservation Voters and the groups in `public/group-ratings.json`)
   - **promise** (Trustworthy): a pledge kept, broken or reversed, with the bill or vote that shows it
   - **vote** (Effectiveness, Ideology): major roll calls and enacted laws
   - **money** (Big Money Independence): super PAC and dark money spending, bundling, new donor disclosures
   Write short queries (1 to 6 words), one topic per query, and send them together. Use standard search first and extended only when results are thin or very recent. Fetch the page of anything that looks significant; don't judge from a snippet.
3. Sources:
   - Prefer the primary source (committee statement, FEC page, roll call, bill text, court filing, group's own scorecard) over coverage of it. When an article reports one, find it and save it as `primary_url`.
   - Never work around a paywall or a site the fetch tool declines. A paywalled article is logged with its headline and what is publicly visible, `access: "paywalled"`.
   - Summaries are in your own words, 2 or 3 sentences. At most one quoted phrase, under 15 words, and only when exact wording matters. Never store article text.
   - Campaign promises not yet in a bill, vote or deal are out of scope.
4. People: for each member or candidate a finding names, give `{"id": "<site id>", "as_written": "<the name as the article writes it, with title>", "state": "<their state as the article gives it>"}`. The script confirms them with the same name rules as `scripts/legal-check.mjs`: last name with their first name (or Nick for Nicholas), a different first name or middle initial is someone else, the state must match, and a name that fits two people in a state is refused. If the person isn't on the site (a former member, a challenger not tracked), put the name in `unmatched` and leave `people` empty. Never guess an id; a namesake is the usual trap (Mike Kelly is not Mark Kelly; Rep. Mike Collins is not Sen. Susan Collins).
5. Rate each finding `high`, `medium` or `low`:
   - **High**: it touches someone's grade (they are graded or provisional on a score it bears on) or an open item in the project instructions. The script lowers a High that touches neither to Medium.
   - **Medium**: worth a person's look; a lead in the review desk.
   - **Low**: background; logged, no action.
   Drop anything not relevant; don't log near misses.
6. Write `.local/research-scan/<date>.json`:
   ```
   {"run":"2026-12-06-weekly","findings":[{"url":"<article>","primary_url":"<the record, if any>","title":"…","publisher":"…","author":"…","published":"YYYY-MM-DD",
    "source_type":"news|government record|court record|report|press release|scorecard|fact-check|dataset|other","access":"open|paywalled|registration",
    "license":"all rights reserved","summary":"…","people":[{"id":"…","as_written":"…","state":"…"}],"unmatched":["…"],
    "topics":["ethics"],"scores":["ethics"],"open_item":"…(only if it bears on an open item)","significance":"high","rationale":"one sentence",
    "action":"what to check","related":"<url of an earlier logged item>","query":"the search that found it"}]}
   ```
   `scores` are `ideology`, `trustworthy`, `effectiveness`, `bmi`, `ethics`, `wff`; `topics` are `ethics`, `fec`, `fact-check`, `scorecard`, `promise`, `legal`, `vote`, `money`, `other`.
7. Run `npm run research:scan -- --dry-run .local/research-scan/<date>.json`. Read what was refused and why (an identity that didn't match, a repeat, a long quote) and fix the file, not the checks. Then run it without `--dry-run`. It writes `data/research-log.json`. An official House Ethics, OCC, Senate Ethics or FEC enforcement record about someone whose legal record is checked automatically is also added to `data/legal-review-queue.json` (the monthly `legal:check` keeps it waiting), where it is read and decided like any record the legal check finds. Every other High and Medium lead appears in the review desk (`npm run review:desk`): c means the record was looked at, d dismisses it.
8. Report in plain English: how many found, how many High and Medium, then each High with a short summary, why it matters, what to check and the link; Medium in a short list; a count of Low. Say what was refused and why, and that nothing changed a grade. Run `npm test`; on "# fail 0" commit `data/research-log.json` and `data/legal-review-queue.json`, push your branch and give the compare link with "Create pull request → Merge pull request → Confirm merge". Never open a pull request.

## Rules

- Never change a score, a verdict, a score formula or a minimum from a finding. Never write to `public/` or to `data/legal-reviews.json` from a scan.
- Unknown is not none: no finding means nothing was found in this scan, not that someone's record is clean.
- A finding about a person is not a finding of ours. Write "the committee said", "the FEC records", not "CivicTrace found".
- Allegations, investigations, charges and convictions are different things; say which the source says.
- Don't send email or post anything.

## Scheduling

Weekly, on the computer or cloud session that runs this repository, after the owner says to. It needs no API keys. Start Claude Code in this folder with "run the research scan".
