# 4. Big Money Independence

**Purpose:** how independent their money is from special interests: who funds them and what they own. It doesn't measure how they vote. The formula is adapted from IntegrityIndex.us.

**What it uses:**

- FEC reports: gift sizes, PAC money by type, joint fundraising, and gifts that groups like AIPAC or Club for Growth collect and forward.
- Annual financial disclosures: stock holdings and trades.
- Pledges, and bills they've sponsored or cosponsored.

**What the tab shows:** each part's points, a money map, and a timeline of net worth, stocks and trades.

**Each part in plain words** (shown on the tab when the part's name is hovered, or on a phone at the top of its row once it's opened; `UNBOUGHT_MEANING` in `public/six-scores.js`):

- **Small-Donor Support** (called Donor until Dec. 2, 2026)**:** Points for how much of their money comes from regular people giving small amounts, like $200 or less. Checks of $2,000 or more count for little. *Why: When most of the money comes from lots of everyday voters, those voters are who they answer to, not a few wealthy donors.*
- **PAC Money by Type** (called PAC Penalty until Dec. 2, 2026)**:** Points off for money from PACs (political action committees), groups that pool money to back candidates. Corporate and lobbyist PACs cost the most, union and issue PACs the least. *Why: PACs give to win access and influence, so their money can pull a politician toward what those groups want.*
- **Share from PACs** (called PAC Reliance until Dec. 2, 2026)**:** Points off for how much of their money comes from PACs of any kind. The bigger the share, the more off. *Why: A politician whose campaign depends on PAC money has a harder time voting against those PACs.*
- **Bundled Donations** (called Bundled Gifts Penalty until Dec. 2, 2026)**:** Points off for donations a group collected from its members and handed over together, like checks gathered by AIPAC or Club for Growth. Donation sites like ActBlue and WinRed don't count. *Why: Each gift may be small, but the group gets credit for the whole pile, and it can expect a say in return.*
- **Stocks Owned** (called Stock Penalty until Dec. 2, 2026)**:** Points off for owning stock in individual companies, based on what it's worth. Mutual funds and blind trusts don't count. *Why: When they own part of a company, their votes on laws that affect it can help their own wallet, which may not be what's best for the public.*
- **Stock Trading** (called Trade Penalty until Dec. 2, 2026)**:** Points off for how often, and for how much, they bought or sold stocks while in office. It isn't proof of insider trading: a formal accusation would show under Ethics Record. *Why: Lawmakers get inside information, like closed-door briefings, before the public. Trading in office lets them profit from it, which would be insider trading, even when no one has shown they did.*
- **Independence Bonuses** (called Bonuses until Dec. 2, 2026)**:** Extra points for three things: no corporate PAC money (+5); no money from tracked lobbies like Big Pharma or Big Oil (+5); owning no individual stocks (+1). *Why: With no money ties to those interests, there's less pulling on their votes.*
- **Reform Pledges** (called Pledges and bills until Dec. 2, 2026)**:** One extra point for each of four reforms they back by signing a pledge or (co)sponsoring a bill: no corporate PAC money, a ban on former members lobbying, a ban on stock trading in Congress, and overturning Citizens United. Broken pledges don't count. *Why: It shows they're willing to limit money's influence on everyone, themselves included.*

**On the home page's cards:** the same grade as the profile's Overview, worked out from the same records the refresh has read (the FEC's gift sizes, the stocks on their annual report and this cycle's trades). It says what it's waiting for when a record isn't read yet.

**Shown, not counted:** outside groups' spending, which a candidate can't control, and lobbyists' gifts, whose campaign gifts the FEC numbers above already include:

- Ads that named them near an election (FEC electioneering communications).
- What corporations and unions spent telling their members how to vote on them (FEC communication costs).
- Lobbyists' political gifts that name them (LDA.gov LD-203), with lobbyists added up, never named.
- The groups behind outside spending, with a nonprofit's own tax return (IRS Form 990) where it has one, since a nonprofit doesn't name its donors.

**How it's calculated:**

```text
75% + Small-Donor Support − PAC Money by Type − Share from PACs − Bundled Donations − Stocks Owned − Stock Trading + Independence Bonuses + Reform Pledges
(never below 0% or above 100%)
```

Each part adds or takes off percentage points, so the score is a percentage to one decimal.

- **Small-Donor Support:** up to +16 (House) or +14 (Senate). Smaller gifts earn more; a campaign funded entirely by small gifts gets the full amount.
- **PAC Money by Type:** each PAC dollar times a rate by type, with corporate PACs costing the most and unions the least. For example, $100,000 from corporate PACs costs a House member 1.5 points and a senator 1. Capped at 30.
- **Share from PACs:** up to −10, rising with PACs' share of all receipts.
- **Bundled Donations** (IntegrityIndex.us's Earmark Penalty, called Bundled Gifts Penalty from Nov. 28 to Dec. 2, 2026; "earmark" reads as Congress's spending earmarks, and "gifts" as gifts to the politician): forwarded gifts × 0.00002, so $50,000 costs 1 point. Capped at 30, like the PAC Penalty (since Nov. 18, 2026; IntegrityIndex.us gives no cap). $3.35M routed through AIPAC would otherwise cost 67 points. When not every group has been searched for someone, the total found is a floor: the tab says "at least" and marks the penalty "so far" (since Nov. 20, 2026).
- **Stocks Owned:** up to −20 for individual stocks held. Nothing for a qualified blind trust.
- **Stock Trading:** up to −20, rising with the number of trades. Someone not sitting in Congress (a candidate, a member-elect) files no trade reports, so it is 0 for them (since Nov. 18, 2026). A member's trade reports count once they have all been read; that read stays counted for 14 days while the refresh re-reads them, and the grade says the day it was made (since Nov. 19, 2026; before, it lapsed after 36 hours, so a refresh that fell a day behind put most members back to waiting).
- **Independence Bonuses:** +5 for no corporate PAC money, +5 for no lobby money, +1 for holding no individual stocks. Since Nov. 28, 2026 the first two are shown as one badge, **No corporate PAC or lobby money** (+10 for both, +5 of 10 for one, shown with ½ and "1 of 2"), with each half's ✓ or ✕ under it: they play the same role, special-interest money given to the campaign, and a lobby's own corporate PAC fails both. The points don't change: each half still counts +5 on its own, as the formula adds them.
  - **No lobby money** (since Nov. 26, 2026): nothing this cycle from any of the eight tracked lobbies (the Pro-Israel Lobby, Big Pharma, Health Insurers + PBMs, Big Oil, Big Tech + AI, Crypto, Big Defense and Wall Street; not the cause groups added Nov. 28, 2026, Pro-Union, Pro-Environment and Pro-Peace / Two-State + Palestine, which are shown apart and never count), neither a check from one of their PACs nor a gift a group collected and passed on. It reads exactly what Tracking Lobby Money shows beside the score: ✓ on all eight earns it, ✕ on any one doesn't, and it waits while a tracker isn't read yet. No corporate PAC money only looks at PACs the FEC lists as corporate, so someone can earn it and still take a lot from a lobby: Cory Booker took no corporate PAC checks this cycle, but about $717,000 from the Pro-Israel Lobby, almost all of it gifts routed through AIPAC's PAC. This bonus is ours, not IntegrityIndex.us's.
- **Reform Pledges:** +1 each for pledging to take no corporate PAC money (listed under the bonuses until Nov. 26, 2026, for the same +1), and for backing a lobbying ban, a congressional stock-trading ban, or overturning Citizens United, by pledge or by sponsoring or cosponsoring a bill.

**Needs:** this cycle's FEC report, PAC money sorted by type (the reviewed PAC lines must cover at least 80% of the cycle's PAC money, or the FEC's bulk files give the whole cycle's money by type, with a total within 80–120% of the campaign's; otherwise the PAC part waits, since Nov. 20, 2026, rather than spread a few reports' mix over the whole cycle), and their disclosure read: holdings and trades for a member of Congress, their candidate financial report for anyone else. A president isn't graded.

**Shown at most 100%:** IntegrityIndex.us's final score has no upper cap, but a grade here is a percentage, so a House member with every bonus and pledge (up to 107 since the No lobby money bonus) shows 100%.

## THINGS STILL NOT ADDED, UPDATED, OR CALCULATED YET

- **Ten numbers IntegrityIndex.us's page leaves out** are filled in here and labeled on the tab, for example the caps of 30 on PAC Money by Type and Bundled Donations and the Share from PACs midpoint of 20%. They still need confirming.
- **Senate candidates' reports** are read only once someone saves them from Senate eFD (`npm run efd:import`); House candidates' are read by the refresh.
- **Gift sizes from the FEC** are read only for the 45 full profiles. For everyone else, itemized gifts count at the not-yet-sorted rate.
- **Holdings and trades:**
  - The blind-trust and no-stocks statuses still need review (`npm run review:holdings`).
  - The House and Senate trade readers haven't had their first full live run.
  - Senate eFD turns the refresh away, so senators' reports are fetched by hand.
- **Forwarded gifts are a floor:**
  - Only the groups found forwarding gifts are read. Others, such as Council for a Livable World, need their committees added.
  - Three totals are missing: Ricketts' from Club for Growth, Stelson's from EMILY's List and Hageman's from the Senate Conservatives Fund.
- **PAC types:** 163 PAC names aren't sorted by type yet, though 98% of PAC money is.
- **PAC lines for 8 full profiles:** 25 full profiles have under 80% of their PAC money in the reports reviewed here. For 17 of them the bulk files' whole-cycle totals match their campaign and are used. For 8 they don't (Hamilton: $15,000 of $245,500 reviewed, $153,061 in the bulk files; Brown, Flanagan, Rutinel, Ricketts and Castor have too little there; Hern's and Letlow's also hold their House campaigns), so their PAC part waits until more reports are read. Since Nov. 24, 2026, `npm run pacs:lines` (`scripts/fill-pac-lines.mjs`, with the FEC key) reads every report in each one's money period from the FEC's processed PAC contributions (Schedule A, line 11C) and replaces the sample. A report the FEC hasn't processed yet (it takes a few weeks after filing) isn't itemized, and the tab names it: Hamilton's pre-general report ($50,500) keeps her at 79% for now, so run it again once the FEC has processed the October and December reports.
- **The tab and the other places it shows can differ:**
  - The tab's own figure credits joint fundraising back to the people who gave, and fills in PAC lines from the refresh.
  - The profile's Overview, the home card, the rankings and the share card don't do this yet.
  - So for someone whose joint fundraising has been read, the numbers can differ.
- **A president** isn't graded.
