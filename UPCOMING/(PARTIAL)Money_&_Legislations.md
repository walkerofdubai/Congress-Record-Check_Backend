# Dark money and legislation: what's not built yet

**Status:** Partial addition.
**Last updated:** Dec. 2, 2026

**People who'd be most useful for this part:**
- **Legislative data analyst:** knows roll calls, amendments and committee procedure, and parses Congress.gov's bill actions and Voteview.
- **Political scientist:** sets the party comparison baseline, so "voted its way" is judged against how the party voted.
- **Data visualization specialist:** builds the money-and-votes timeline so it reads at a glance.
- **NLP specialist (information extraction):** pulls groups' positions out of key-vote letters and scorecards at scale.
- **Lobbying researcher:** finds which groups took sides on which bills.
  
## What's already there

The Legislation tab and a page for each of the 49 bills. Each page shows each group's side, its money, how open its money is, the vote, and whether the lawmakers it helped voted its way. What's built is described in [.03_DarkMoney-Legislation.md](.03_DarkMoney-Legislation.md). This file covers only what's missing.

## Not built yet

### 1. A party comparison next to "voted its way"

- **What it would show:** on each bill page, how the rest of the lawmaker's party voted. Example: America's Credit Unions spent $754K to help Susan Collins and backed the GENIUS Act. Collins voted Yea on June 17, 2025, and **so did 96.2% of Senate Republicans.** So the vote says more about her party than about the money.
- **Needs:** nothing new. The roll calls' party splits are already on file.

### 2. A money-and-votes timeline

- **What it would show:** on one line, when a group gave or spent, when it took its side on the bill, and when the votes happened.
- **Needs:** nothing new. The FEC dates and vote dates are already on file.

### 3. Amendments and committee actions

- **What it would show:** the votes and steps before the final vote, like amendments that changed the bill and committee votes, not just floor passage.
- **Needs:** Congress.gov's bill actions and Voteview's amendment votes. Both are free and already used elsewhere on the site.

### 4. Ads about bills

- **What it would show:** issue ads that name a tracked bill, from the online ad libraries and TV stations' public files. They never reach the FEC.
- **Same sources and rules as** number 5 in `.(PARTIAL ADDITION)_DarkMoney-Politicians.md`: text and numbers only, shown but never counted, each source cleared first.

### 5. More groups' sides on bills

- **What it would show:** more bills, and key-vote letters and scorecards from more groups.
- **Needs:** finding and checking each group's letters and scorecards.

## Next step

Number 1, the party comparison, since its data is already on file.

## Related files

- `.03_DarkMoney-Legislation.md` (what's built)
- `.(PARTIAL ADDITION)_DarkMoney-Politicians.md`
- `.(UPCOMING IDEA)_DarkMoney-Speech.md`
