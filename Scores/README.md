# How the six scores work

Five are grades, shown as a percentage to one decimal and a letter with a plus or minus (A+ is 97.0% and up, A 93.0%, A− 90.0%, B+ 87.0%, B 83.0%, B− 80.0%, C+ 77.0%, C 73.0%, C− 70.0%, D+ 67.0%, D 63.0%, D− 60.0%, F below 60.0%); the letter comes from the one-decimal percentage. Ideology is a position, not a grade. Missing data never counts as zero: a score without enough evidence shows "Not graded".

The parts inside two grades that aren't shares of anything are numbers from 0 to 100 with one decimal and no % sign: Ethics Record' Trade Conflicts, Stock Disclosure Dodger and Legal Trouble (the points its cases take off), and Working Families First's Corporation Compromised with its two parts. Every other part is a percentage.

1. [Ideology](01_IDEOLOGY.md) (a position, not a grade)
2. [Trustworthy](02_TRUSTWORTHY.md) (called Keeps Their Word until Dec. 2, 2026)
3. [Effectiveness](03_EFFECTIVENESS.md) (called Shows Up until November 29, 2026)
4. [Big Money Independence](04_BIG_MONEY_INDEPENDENCE.md)
5. [Ethics Record](05_ETHICS_RECORD.md)
6. [Working Families First](06_WORKING_FAMILIES_FIRST.md)

**On the home page's cards** they're in two groups: **Dark Money Affiliated Scores** (Big Money Independence, Ethics Record and Working Families First) and **Other Scores** (Ideology, Trustworthy and Effectiveness). The card's third group, **Wealth** (net worth, stocks owned and stock trades this cycle), comes from their own disclosures and isn't a score.

The calculations are in `public/six-scores.js`; Lobbied Bills' name matching is in `public/lobbied.js`.

**Breakdown hover cards (since Dec. 18, 2026):** hovering a breakdown row's name (or opening it on a phone) shows a card with **What it measures**, **Why it matters** and **Example**, in the same design as the PAC cards. The example is plain words with made-up cases, no calculation. The text is in `UNBOUGHT_MEANING` and `PART_MEANING` (`public/six-scores.js`). It changes no score.
