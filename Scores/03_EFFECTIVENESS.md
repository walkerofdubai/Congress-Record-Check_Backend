# 3. Effectiveness

**Purpose:** whether they show up to vote, move their bills forward and work with the other party. It doesn't judge whether what they passed was good: Working Families First and Keeps Their Word cover that.

**Called Shows Up until November 29, 2026**, when it was `0.75 × Attendance + 0.25 × Get It Done`. Old `-showsup` links still open the tab, and so do new `-effectiveness` links.

**What it uses:** Voteview roll-call records from 2018 on; Congress.gov's record of how far each sponsored bill got; GovInfo's bill status files for this Congress's bills and their cosponsors (free, no key); and, once the Center for Effective Lawmaking allows it, its Legislative Effectiveness Scores.

**What the tab shows:** the breakdown, a **Lawmaking** card (the Center's score, waiting for its permission, and Get It Done as a bar against their party's typical rate), a **Working Across the Aisle** card (two bars against the typical member of their chamber), missed votes by year with any excused absences, and their sponsored and cosponsored bills.

**Each part in plain words** (the breakdown's rows: shown when a part's name is hovered, or on a phone at the top of its row once it's opened; `PART_MEANING` in `public/six-scores.js`):

- **Attendance:** How many of their roll-call votes they actually cast. *Why: You can't represent anyone on a vote you skip.*
- **Lawmaking:** How far the bills they sponsor get, compared with others in their party. *Why: Writing a bill is easy; getting it through committee and passed is the job.*
- **Working Across the Aisle:** How often their bills win cosponsors from the other party, and how often they back the other party's bills. *Why: Most laws need votes from both parties to pass.*

**How it's calculated:**

```text
Effectiveness = 0.30 × Attendance + 0.45 × Lawmaking + 0.25 × Working Across the Aisle
Attendance    = 100% − 5 × (% of votes missed)                          e.g., missing 2% scores 90.0%
Lawmaking     = Get It Done, until the Center for Effective Lawmaking allows its scores; then
                ½ × min(1, Legislative Effectiveness Score ÷ the Center's benchmark) + ½ × Get It Done
Get It Done   = 100% × min(1, their share of bills advanced ÷ their party's typical share in their chamber)
Working Across the Aisle = ½ × 100% × min(1, their share of bills with an other-party cosponsor ÷ typical)
                         + ½ × 100% × min(1, their share of cosponsorships on the other party's bills ÷ typical)
```

- **A part without a record drops out** and the others count more: with no cross-party record, Attendance counts 0.30 ÷ 0.75 = 40% and Lawmaking 60%. Attendance is required.
- **Attendance only:** a grade with Attendance alone is marked "attendance only" on the tab, the home card and the Scores page, and the Rankings page ranks those apart.
- **Advanced** means reported by a committee or got further: put on a calendar, passed a chamber, or became law.
- **Working Across the Aisle** counts this Congress's bills and joint resolutions (not simple or concurrent resolutions). "Typical" is the median member of their chamber with at least 5 sponsored bills (for the first rate) or 10 cosponsorships (for the second); a member short of one is scored on the other alone. Independents count with the party they caucus with. A withdrawn cosponsorship doesn't count.
- **Party leaders** (the Speaker, the floor leaders and the whips) are left out of Working Across the Aisle and out of its typical rates: by custom they rarely sponsor or cosponsor bills, so it drops out for them rather than counting as 0. They're listed by Congress in `LEADERS` in `scripts/build-across.mjs`.
- **The Center for Effective Lawmaking's benchmark** is the score expected of a member given their seniority, majority or minority party and committee or subcommittee chairs, so a first-term member in the minority isn't held to a chair's score. It publishes after each two-year Congress ends (the 118th, 2023–24, is the latest); a member with no finished Congress would use Get It Done alone. It would be cited as Volden and Wiseman, with a link to thelawmakers.org.
- **Excused absences** are removed, such as a documented medical or family leave.
- **Minimums:** 50 roll-call votes for Attendance, 10 sponsored bills for Get It Done.
- **Not graded:** delegates (D.C., Guam, the Virgin Islands, American Samoa, the Northern Mariana Islands) and Puerto Rico's Resident Commissioner, who can't vote on most House roll calls, such as final passage.

**How often it refreshes:** since Dec. 6, 2026 the upkeep (`scripts/autopilot.mjs`) re-reads missed votes, bills advanced and working across the aisle every day (since Dec. 10, 2026; every 7 days from Dec. 6, monthly before), so a vote shows in the score within about a day. No rule or minimum changed.

**Rebuilding it:** `npm run attendance:build`, `npm run getitdone:build`, and `npm run bills:index -- --from 119 --to 119` then `npm run across:build` (writes `public/across.json`). The autopilot in `npm start` runs all of these monthly.

## THINGS STILL NOT ADDED, UPDATED, OR CALCULATED YET

- **The Center for Effective Lawmaking's scores:** its site says its content "may not be reproduced, modified, or used without CEL's express written permission", so they wait on its permission. Until then Lawmaking is Get It Done alone.
- **Excused absences:** none has been reviewed yet for anyone, so every missed vote counts.
- **Get It Done for everyone:** read for all 497 members on Nov. 19, 2026, with typical rates for both parties in every Congress since 2017. Someone with fewer than 10 sponsored bills has no Lawmaking part. Rerun `npm run getitdone:build` now and then to keep it current.
- **Working Across the Aisle is this Congress only:** earlier Congresses' cross-party work isn't counted yet.
- **Attendance is as of its last build:** `public/attendance.json` was built Nov. 8, 2026, so later roll calls aren't counted until `npm run attendance:build` runs again.
- **Former members running again (Dec. 18, 2026):** a candidate or member-elect who served in Congress before has their old roll calls read too, through `data/former-members.json` (site id to Bioguide ID): Luria, Carl, Allred and McAdams. No rule or minimum changed; they just have votes to count now.
- **Older votes:** roll calls are read from 2018 on. Earlier years can be added with `npm run attendance:build -- --from 2016`.
- **Committee hearing attendance** isn't counted: there's no complete public record of it. Neither is help for people back home.

## A president: Agenda Enacted (approved Dec. 15, 2026)

- 100% × min(1, the share of White House-supported bills that became law in the term ÷ the median share of the 3 completed terms: Obama 2013–2017, Trump 2017–2021, Biden 2021–2025). Minimum 10 supported bills.
- Waits (never zero) until every Congress in each term and the statements are read. Days at personal properties are not scored.
