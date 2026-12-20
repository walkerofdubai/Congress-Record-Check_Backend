# Interview finder (since Dec. 16, 2026)

A weekly scheduled task finds interviews and press Q&As where a member of Congress said yes or no to one of the
27 items in "Stance on Mainstream Issues" (`public/mainstream-issues.js`). It uses the Echonews news search and the
TinyFish web search and page reader. It only **queues** what it finds in `data/interview-queue.json`. Nothing shows on
the site until the owner approves it (sets `status` to `approved`), and the site does not read this file yet.

## What counts
- The person was **asked about that exact issue** (or announced it themselves in an interview) and answered **yes or no**.
  `$15 minimum wage` needs the $15 (or a raise to $15+); "a raise" alone is the broader question and does not count.
  "Cancel student debt" needs cancelling or forgiving student debt, not a plan to refinance it.
- No leans, no dodges ("I'd have to look at it"), no votes, bills, tweets about something else, or "supports X, so must support Y".
- **Primary only**: the transcript or video of the interview, or a news story by the outlet that ran or witnessed it,
  naming the question and the answer. Not accepted: opinion blogs, Substacks, Wikipedia, campaign opponents' mailers,
  and posts that list stances with no interview linked. Example from the first test (Dec. 16, 2026): "Ossoff the Centrist"
  (mandissent.com) says he is "against forgiving" student loans and "against raising the minimum wage" but cites no
  interview, only vote pages, so it is not queued.
- Name traps: the same last name (Mike Collins vs Susan Collins, Jim vs Tom Carper), a former holder of the seat, a
  state legislator or candidate with the same name, a quote about a *different* politician in the same story. Check the
  first name, state and office in the story itself before queuing.
- Skip anything already in the queue (same person, issue, link, or day) and anything older than their current term
  unless the story is the first time they answered (put the real interview date, never the story date).

## What a queue item is
`{id, person, issue, side, kind, asked, quote, date, url, outlet, found, status:"pending"}`
- `person` is the site id (`public/senate.json`, `public/house.json`, `public/members-elect.json`); `issue` is the item's label exactly.
- `side` is `support` or `oppose`, meaning what they said about the issue as worded (not the question's side).
- `kind` is `direct` (their own words, the transcript/video) or `reported` (a story says they answered yes or no).
- `asked` is the question as put to them; `quote` the exact words (for `reported`, the story's sentence).
- `date` is the day of the interview; `found` the day the finder saw it.
- id format: `<person>-<issue slug>-<date>`.

`npm run interviews:check` validates the file (also part of `npm test`).

## Weekly procedure (the scheduled task)
1. `git fetch origin main`, start from it, work on the branch the session gives you, never open a pull request.
2. For each issue, search news (TinyFish `domain_type=news`, Echonews hybrid search) for phrases like
   `<issue words> "asked whether" | "told" | "said no to" | "said yes to" | "when asked" interview` for the past 10 days,
   plus a name-specific search for the people the issue is in the news for. Echonews is thin on mainstream outlets, so lean on TinyFish.
3. Open each candidate story or transcript (TinyFish `fetch_content`) and apply "What counts". Quote exactly.
4. Append passing items to `data/interview-queue.json`, run `npm run interviews:check` and `npm test` (must show `# fail 0`).
5. Commit and push the data file. If nothing was found, do not commit; just report the week's search and what was rejected and why.
6. Report: how many were found, each with person, issue, answer, quote and link, and what was rejected.
