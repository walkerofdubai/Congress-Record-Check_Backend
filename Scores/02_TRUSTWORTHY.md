# 2. Trustworthy

Called **Keeps Their Word** until Dec. 2, 2026. Its code key is still `word`.

**Purpose:** whether they keep the promises they make to voters, and whether what they say is true. It measures follow-through and honesty, not whether you agree with them.

**Two parts:**

- **Campaign Promises Kept (70%):** their promises to voters, checked against what they did afterward. These are stated promises in their own words ("I will…") and implied promises (a position they ran on and were backed for, approved by a reviewer).
- **Truthful Statements (30%):** their claims as rated by independent fact-checkers, plus what they say about how they voted, checked against the roll calls.

**What it uses:**

- Promises from campaign sites, speeches, posts, press releases, debates and signed pledges ("I will…", "I'll vote to…").
- Each promise is matched to the votes and bills that decide it, using only actions dated after the promise.
- Implied promises, from `data/implied-promises.json` (reviewer-approved). Each needs three parts, each with a source:
  - **The signal:** sustained backing on one issue (group ratings, endorsements, money from that side), plus their own public words lining up with it. Money or ratings alone aren't enough.
  - **The break:** a deciding action against it. That's a vote on the issue itself, or a confirmation vote when the nominee's stance on it was the center of the fight and they explained their vote in those terms.
  - **The reaction:** their backers treated it as a broken commitment, for example by pulling endorsements, dropping ratings or stopping money.
- Published fact-checks of claims they made, from Google's Fact Check Tools (`npm run truth:export` on the computer with the local database). These count only from fact-checkers cleared in `data/fact-checkers.json`, meaning their terms allow showing the rating, the claim and a link.
- What they said about how they voted on a bill they name ("I voted for…", "I voted against…"), checked by a reviewer against the roll calls.
  - Only vote claims count (since Dec. 2, 2026). "I introduced…" or "I cosponsored…" is nearly always true, so counting it would only pad the score.
  - `npm run truth:find` lists the sentences (from campaign sites, floor speeches and collected statements) with any bill they name, by number or a well-known name ("the Inflation Reduction Act").
  - `npm run truth:votes` finds every roll call on each named bill in Voteview and how they voted (`.local/vote-claim-checks/`). A bill number is tried in the Congress of the claim's date and the four before it, and the reviewer matches the bill's title to the claim.
  - The reviewer judges the vote that decided the bill (passage, the final version, a veto override). Reviewed checks go in `data/record-claims.json`, after approval. The same claim on several pages counts once, at its newest date.

**What the tab shows:**

- The two parts in the breakdown.
- Their implied promises, or an example when they have none (Susan Collins and Roe v. Wade).
- Each stated promise with its verdict, the actions behind it and the reason.
- Each checked claim with its rating or whether it matches the roll calls, and its source.

Since Dec. 2, 2026 the promises and claims are listed in the Score breakdown: opening Kept, Partially kept, Broken or Allegedly broken shows that verdict's promises; Not counted yet groups its promises by why (waiting for review, unclear, no action yet, not tested yet, listed but not scored); and each Truthful Statements rating shows its claims. Each row shows its first 3, then Show all.

**Each part in plain words** (shown when a part's name is hovered, or on a phone at the top of its row once it's opened; `PART_MEANING` in `public/six-scores.js`):

- **Campaign Promises Kept:** Their promises to voters, in their own words or implied by the backing they ran on, checked against what they did afterward. *Why: Voters choose people on what they say they will do.*
- **Truthful Statements:** Their claims as rated by independent fact-checkers, and what they say about how they voted checked against the roll calls. *Why: You can only judge someone by what they say if what they say is true.*
- **Kept:** Promises they followed through on with their votes or bills. *Why: Doing what you told voters is the whole point of a promise.*
- **Partially kept:** Promises they acted on only in part; each counts half. *Why: Getting part of the way still means something, but less than keeping it.*
- **Broken:** Promises their own votes went against. *Why: Voters were told one thing and got the opposite.*
- **Allegedly broken:** Promises to act where they did nothing for a long time while others acted; counted the same as broken. *Why: Doing nothing on a promise can break it as surely as voting against it.*
- **Not counted yet:** Promises a reviewer still has to decide, ones with no action or test yet, and vague ones. *Why: A promise only counts once the record settles it.*

**How it's calculated:**

```text
Trustworthy = 70% × Campaign Promises Kept + 30% × Truthful Statements

Campaign Promises Kept = 100% × (Kept + ½ × Partially kept) ÷ (Kept + Partially kept + Broken + Allegedly broken)

Truthful Statements = 100% × (True + ¾ × Mostly true + ½ × Half true + ¼ × Mostly false + vote claims that match the roll calls) ÷ checked claims
```

- **A part without enough drops out** and the other counts in full. Campaign Promises Kept needs 3 decided promises. Truthful Statements needs 5 checked claims, at least 1 of them a published fact-check (since Dec. 2, 2026), so what they say about their own votes can't grade them alone.
- **Kept:** they voted for, sponsored or cosponsored it, on at least 2 bills, and nothing afterward went against it.
- **Partially kept (½):** they backed a version that goes only partway.
- **Broken:** they voted against it, on at least 2 bills (or backed it, then voted against it on 2 later bills).
- **Allegedly broken:** 6 months or more in office with no action on it while colleagues were acting on it. Counted as broken once a reviewer confirms it. Until then it's listed as "Allegedly broken · waiting for review" and not counted.
- **Not counted:** unclear cases (until reviewed), no action yet, and not tested yet (for example, a candidate who isn't in office, or a promise with only one bill on it so far).
- **One bill isn't enough (since Nov. 18, 2026):** when every action after a promise is on a single bill, it isn't called kept or broken. It waits for a second bill, unless a reviewer settles it.
- **Implied promises** count the same as stated ones once approved. Later actions still count: a bill to restore what was lost can make one partly kept.
- **State legislators (since Dec. 2, 2026):** someone who never served in Congress has their promises checked against their state legislature record instead: their state bills tagged to the issue questions, with the same rules (2 bills, one count per bill). Each action reads "In the state legislature." A promise made after their last state action is "Not tested yet." Since the rest of their legislature's record isn't on file, a promise with no action of theirs waits for a reviewer before it can read allegedly broken. Their state campaigns are collected too (the election years in the years they served), so promises from those races can be checked.
- **Claims about state votes (since Dec. 2, 2026):** a claim naming a state legislature bill ("I voted for HB 4714") is checked against their state record: their recorded votes on that bill, the ones that decide it marked. A reviewer decides each, as with Congress.
- **Fact-check ratings:**
  - True 1, mostly true ¾, half true ½, mostly false ¼, false 0.
  - The Washington Post's one to four Pinocchios count as mostly true through false.
  - A rating off that scale ("misleading", "needs context") isn't counted.
  - Only claims they made count, not claims about them.
- **For a president:** PolitiFact's tracker also counts.

## THINGS STILL NOT ADDED, UPDATED, OR CALCULATED YET

- **Fact-checkers' terms (checked Dec. 2, 2026):** only FactCheck.org is cleared in `data/fact-checkers.json`. PolitiFact and Check Your Fact need written permission. The Washington Post's, AP's, Reuters', USA Today's, Snopes' and AFP's terms couldn't be read, and Lead Stories gives none. Until PolitiFact agrees, few people have 5 fact-checked claims.
- **Fact-checks for more people:** the local refresh reads fact-checks only for the people it tracks with IDs (the full profiles).
- **Vote claims:** 51 checked for 34 people (approved Dec. 2, 2026), and all match the roll calls. Nobody's grade moves yet: no one has 5 checked claims with a fact-check among them (Jahana Hayes has 5 vote claims and no fact-check). Only 69 of the 609 vote sentences found name a bill the tools can identify; the rest name none, or name it in words the alias list doesn't have.
- **Implied promises:** none approved yet.
- **Promises waiting on a verdict (Dec. 2, 2026):** 724 promises for 206 people, and 123 people graded (82 House members added Dec. 2 in 11 reviewed batches of campaign-site and floor-speech tags).
  - About 25 House members are one counted promise short of a grade, and most of the rest have one or two usable sentences or none. They wait for the campaign websites the December job is reading.
  - The 12 "allegedly broken" verdicts were reviewed Dec. 2: 4 confirmed, 6 found kept, 1 not a promise and 1 unclear.
  - 80 aren't tested yet: the person isn't in office, nothing that decides the promise has come up, or only one bill on it has.
  - 10 have no action yet, not 6 months on.
  - 8 unclear ones wait for review.
- **Promise trackers:** PolitiFact's trackers count only for the president. No tracker is read for anyone else.
- **Debates and interviews on video or audio** aren't read. This is on hold.
