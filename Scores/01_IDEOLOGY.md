# 1. Ideology (a position, not a grade)

**Purpose:** where they stand from liberal to conservative, overall and by topic. Leaning one way isn't treated as good or bad, so it gets a scale instead of a letter.

**What it uses:** their votes, sponsored and cosponsored bills, official acts, dated statements, interest-group ratings, and Voteview's DW-NOMINATE score.

**What the tab shows:**

- The overall lean on a scale from −100 to +100: very liberal, liberal, moderate, conservative or very conservative.
- A lean for each category of questions, with the evidence behind it.
- Group ratings, shown in opposing pairs. Each group's name is colored by its lean: red for a group that mostly helps Republicans, blue for one that mostly helps Democrats, grey for a bipartisan one (yellow is kept for groups that call themselves libertarian). The colors are shown, not scored.
- DW-NOMINATE.
- Your Match: you pick your own sides, and it shows how close they are to you.

**How it's calculated:**

1. **Each question gets a stance.** Their actions count toward a side:
   - **Votes and cosponsorships:** 1 point each.
   - **Sponsoring a bill or an official act:** 1.5.
   - **A group rating:** up to 3. Groups tied to a question (public/questions.json "groups"): abortion (SBA, RFA, Planned Parenthood, NRLC and Students for Life Action since Dec. 19, 2026), donation limits (End Citizens United), school vouchers (NEA, which counts on one question only); the owner approved these ties on Dec. 19, 2026. Groups on no question count only in the ratings lean below.
   - **A statement:** 3 when they have no record on the question, 1 when they do.
   - **Limits:** each bill counts once. A statement is cancelled by a later vote the other way.
   - **State legislators** (since Dec. 2, 2026): bills from their state legislature count the same way once tagged by hand to the question they decide. Only votes that decide a bill count (passage, third reading, enactment, concurring, a veto override); a "no" on a motion to table or postpone, amendments and committee votes don't. Their state record is listed on the profile, with each bill that counts marked. A sitting member's state legislature record from before Congress (the 229 members added by `npm run state:service`, Dec. 6, 2026) counts in Ideology the same way since Dec. 18, 2026 (approved), once its bills are tagged. It still counts in no other score; Working Families First doesn't use it.
   - **Reintroduced bills (since Dec. 3, 2026):** a bill introduced again under the name of one already coded for a question gets the same side with no one reviewing (`npm run bills:auto`), in Congress and within a state. The name must be an act's own name, coded one way only, and in Congress every bill with that name must have sponsors of one party and one policy area.
   - **Stance** = (points for one side − points for the other) ÷ all points. It needs at least 3 points.
2. **Category lean** = the average of its questions' leans.
3. **Overall lean** = the average of the categories. To be placed (since Dec. 3, 2026, the owner's call), it needs stances on at least 15 questions, spread over at least 5 categories with 2 or more in each. With fewer, a lean from at least 3 categories (the old minimum) shows as provisional: the number, marked, not placed on the scale and not ranked. One answer per category was too thin to place someone.
4. **Two independent checks,** shown beside the lean but not averaged in:
   - The ratings lean: a conservative group's score counts as 2 × score − 100, a liberal group's as the reverse.
   - DW-NOMINATE × 100.

## Stance on Mainstream Issues (since Dec. 10, 2026; statements only since Dec. 16, 2026)

Shown in the Summary section of the Overview tab (it was on this tab until Dec. 16, 2026). It marks 27 issues the owner picked (15 liberal, 12 conservative). Shown, never scored. Since Dec. 16, 2026 a mark comes only from what the person said (`public/mainstream-issues.js`), not from votes, bills or group ratings, and there are no leans:

- **Supports (a check):** they said they support the issue. A statement tagged to the issue's question on the issue's side.
- **Opposes (an X):** they said they oppose it, a statement on the other side of the question. Example: "I support Medicare for All" is a check on M4A; "I want a public option" is an X.
- **Said both:** statements on both sides.
- **No statement yet:** nothing they said on it in the records read. Never shown as opposes.
- **Not tracked yet:** no question covers the issue (Cancel Student Debt, Recognize Gaza Genocide, Ban Transgenderism in Sports, Deport All Undocumented Immigrants, Require Ten Commandments displays in schools, Eliminate Tax on Tips and Overtime).
- **Narrower than its question:** Arms Embargo on Israel, End Citizens United, Expand the Court, Ban on Semi-Automatic Weapons and National concealed carry can't be told apart from a statement on the whole question, so they read No statement yet.
- **Closest-question issues (blank since Dec. 16, 2026):** Wealth Tax for Billionaires, Raise Minimum Wage $15+, Federalize Voter ID law, Federally legalize Marijuana and More Drilling read the nearest question, which doesn't confirm the specific level or version, so they read No statement yet like the narrowed ones, until a statement names the issue itself.
- The earlier rule (votes, bills and ratings with a 3-point minimum, and Leans marks) is gone from this summary; those records are still in the question record on this tab and in the Ideology lean.

## THINGS STILL NOT ADDED, UPDATED, OR CALCULATED YET

- **Statements for most people:** 61 people have tagged statements. The 500-plus basic profiles are placed from their votes, sponsorships, group ratings and DW-NOMINATE, without what they've said.
- **25 of the 59 rating groups have no members loaded yet** (as of Dec. 19, 2026; the weekly ratings watch, data/ratings-watch.md, lists them):
  - 9 need a reader built (among them NTU, CWA, Common Cause and ADA).
  - 6 sites turn automated reading away (among them NFIB, the AFL-CIO and NRDC).
  - 4 post their scorecards only as images, and 3 are out of date.
  - 10 publish no scorecard.
  - The ACLU's and HRC's need their permission.
  - Giffords rates only state lawmakers; the Chamber of Commerce's wasn't found; the NRA's has no list; and one can't be read.
- **The four issues added Nov. 14, 2026** (civil liberties, criminal justice, housing, and Social Security and Medicare) count sponsorships only:
  - no roll-call votes on them yet;
  - no conservative-side housing bill yet;
  - few profiled sponsors on the Social Security bills.
- **Decisions waiting:**
  - the smallest record that gets a position bar (one action or statement for now);
  - a review of the liberal and conservative marks on the key votes;
  - whether the Republican Liberty Caucus counts as libertarian (yellow). No group is yellow yet.
- **Video and audio** (debates, interviews) aren't read for statements. This is on hold.

**How often new bills are read (since Dec. 6, 2026):** the upkeep re-reads the current Congress's bills, codes reintroduced ones and rebuilds the question record every day (since Dec. 10, 2026; every 7 days from Dec. 6, once a quarter before). No rule or minimum changed.

## Ratings read through a browser

Groups that `npm run ratings:collect` can't read (no reader yet, or the site turns scripts away) can be read by the ratings-finder plugin (`plugins/ratings-finder`) in the browser on the owner's Mac and added with `npm run ratings:import`. The rules: the group's own public page only; the newest year it names; ratings kept as the group gives them, with year and link; a member the page lists without a score is left out, never counted as 0; a group on the permission list or behind a bot check is never read; a picture is read only once the owner has checked the names and scores; a file with fewer than 20 usable rows is refused. Ratings never enter a grade.

## A president (approved Dec. 15, 2026)

- A signature on a bill with an alignment code counts like a Yea; a veto counts like a Nay (1 point each, one per bill).
- A White House formal position (statement of administration policy) counts at half weight, one credit per question, side and Congress (the latest), so repeated statements do not stack.
- Executive orders count once their codes are approved (code-executive-orders skill).
- The usual minimum applies: 3 points to place a question, 15 questions across 5 categories to grade.


## Where the Epstein files question sits (Dec. 18, 2026)

"Should the federal government release all of its Jeffrey Epstein files, including the client list, without redactions?" (`epstein-files`) is in the Criminal Justice category (it was Governance until Dec. 18, 2026). It has no liberal or conservative side, so it is on record but placed on no scale: moving it changed no one's lean, grade or minimum (checked on all 585 members). On the Top 3 issues card, "Epstein" is a Criminal Justice keyword (`scripts/top-issues.mjs`).
