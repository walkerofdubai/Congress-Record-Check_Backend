# How Public Ledger would connect dark money to speeches

**Status:** Upcoming idea. Not built.
**Last updated:** Dec. 2, 2026

**People who'd be most useful for this part:**
- **NLP specialist (stance detection and topic classification):** the core role. Sorts speeches by issue and side, and tells "mentions an issue" apart from "takes a side."
- **Text reuse specialist:** finds speeches that repeat a group's own wording, with plagiarism-style matching.
- **Computational social scientist ("text as data" in political science):** knows the research methods for measuring positions from speeches.
- **Local-model ML engineer:** runs free models on your own machine efficiently, since paid services are out.
- **Labeling lead:** builds the hand-checked examples the model learns from and is tested against, and runs the review process.
- **Statistician (causal inference background):** designs the "before or after the money" comparisons so they don't suggest money changed anyone's mind.

## What it is

Comparing what politicians *say* on an issue with the sides taken by the groups that fund them or spend for them. Each comparison is made against their party, and checks whether the statement came before or after the money.

What dark money is, and what the site can and can't show about it: see [.03_DarkMoney-Politicians.md](.03_DarkMoney-Politicians.md).

## Groundwork it would build on

- Floor speeches from the Congressional Record, read daily.
- Press releases and campaign website text.
- Groups' sides on issues, taken from the votes each group took a side on.

## How it would work

- **The group's side on an issue:** from the votes it took a side on.
- **The politician's side:** from their statements tagged to that issue.
- **Compared with their party:** how often their statements match their funders' sides, next to how often their party's statements do on the same issues.
- **Before or after the money:** whether they said it before the group first gave or spent for them. A position held before the support isn't a change.
- **Position changes:** statements on the same issue that switch sides, with both quotes and dates.
- **Matching wording:** a speech that repeats a group's own phrasing.
- **No guessing:** "Position unclear" when a statement takes no clear side, and "No documented position" when the group has none. Mentioning an issue never counts as taking a side.

## Pieces to build

1. **Floor speeches sorted by issue and side** for everyone. This is the main step everything else waits on.
2. **Groups' own statements and press releases.**
3. **Committee hearing remarks and questions.**
4. **The comparisons:** funders' sides versus their party, before or after the money, position changes and matching wording.

## What it needs

- **A way to sort speeches at scale:** a free model running locally plus review, or by hand. Never a paid service.
- **The Threads token,** once Meta's review is done.
- **Where each tracked group publishes** its statements, with each site's terms checked first.
- **Hearing transcripts:** GovInfo has them free with no key, but often months after the hearing.

## Next step

Decide how speeches get sorted at scale. Then try it on one issue for a small group of members, with every result reviewed.

## What it won't show

That money changed what anyone said, or who funded a group that hides its donors.

## Related files

- `.(PARTIAL ADDITION)_DarkMoney-Politicians.md`
- `.(PARTIAL ADDITION)_DarkMoney-Legislation.md`
