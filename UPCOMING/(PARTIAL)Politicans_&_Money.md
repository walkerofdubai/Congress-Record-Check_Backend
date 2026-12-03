# Dark money and politicians: what's not built yet

**Status:** Partial addition.
**Last updated:** Dec. 2, 2026

**People who'd be most useful for this part**
- **Campaign finance data analyst:** knows FEC data's quirks, like groups that file but aren't PACs, money forwarded through groups, and double counting.
- **Entity resolution specialist:** matches the same group or LLC across FEC filings, IRS tax returns and ProPublica, even when names are spelled differently.
- **Data engineer (big files):** handles the bulk IRS tax-return downloads and reading their grant lists.
- **Network analyst:** follows grants backward through chains of nonprofits.
Document AI and OCR specialist: reads TV stations' scanned ad-buy files for the ads that never reach the FEC.
- **Investigative data journalist:** writes the Methodology explainer in plain words and sanity-checks findings.

## What's already there

Most of the money trail on each profile is built: campaign money, outside spending, super PAC donors, "lists few donors" flags, nonprofits' tax returns and the eight Trackers. What's built is described in [.03_DarkMoney-Politicians.md](.03_DarkMoney-Politicians.md). This file covers only what's missing.

## Not built yet

### 1. How open the outside money is, per race

- **What it would show:** how much of the outside money for and against each person comes from groups that hide their donors. For example: "(Name): (amount) in outside spending; (share) from groups that list few donors."
- **How:** add up each race's outside spending in three groups:
  - from groups that report their donors;
  - from groups flagged "lists few donors";
  - from super PACs whose largest donors are nonprofits that don't name theirs.
- **Where:** the profile's Big Money Independence tab, under "Shown, not counted."
- **Half there:** the flags already exist; nothing adds them up per race.
- **Needs:** nothing new. The data is already collected.

### 2. A dark money explainer on the Methodology page

- **What it would show:**
  - what dark money is;
  - how the site follows money to the last group that reports it;
  - what "lists few donors" and "doesn't name its donors" mean;
  - why no score measures it;
  - what can't be shown.
- **Today:** the phrase appears only as a heading on a home-page card.
- **Needs:** the owner's sign-off on the wording.

### 3. Following grants backward

- **What it would show:** more of the nonprofits that gave to a group, not just the ones another followed nonprofit happens to list.
- **How:** read the grant lists in every nonprofit return the IRS posts, and find the grants to the groups followed here.
- **Limit:** the trail still stops where a return's donor list is blacked out.
- **Needs:** much more IRS e-file downloading and reading (free, no key, but large).

### 4. LLC donors to super PACs

- **What it would show:** a flag on super PAC donors that are limited liability companies, a common way to hide who really gave.
- **Needs:** nothing new. The donor names already say "LLC."

### 5. Ads that never reach the FEC

- **What it would show:** online ads, and TV and radio ads outside the 30- and 60-day windows, that name a profiled member. They never show up in FEC reports.
- **Where they could come from (each to be checked):**

| Source | What it has | To check |
|---|---|---|
| Meta's Ad Library | Ads about social issues, elections or politics on Facebook and Instagram: who paid, spending and reach ranges, dates | Access rules (may need a developer account only the owner can set up) and terms |
| Google's political ads report | Election ads on Google and YouTube: advertiser, spending ranges, dates | Terms, and coverage (mainly ads about candidates, not issue ads) |
| TV and radio stations' public files (FCC) | Records of political ad buys, including ads on national legislative issues | Free search; many are scanned PDFs |

- **Rules:**
  - Text and numbers only: no ad videos, audio or images.
  - Spending shown as the range the source gives.
  - Shown, never counted in a grade.
  - Each source used only after its terms are checked.

## Next step

Number 1, since its data is already on file.

## Related files

- `.03_DarkMoney-Politicians.md` (what's built)
- `.(PARTIAL ADDITION)_DarkMoney-Legislation.md`
- `.(UPCOMING IDEA)_DarkMoney-Speech.md`
