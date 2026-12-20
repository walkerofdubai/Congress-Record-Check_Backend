---
name: ratings-finder
description: Pull the missing interest-group scorecard ratings (NTU, CCAGW, AFL-CIO and others) from each group's own page through the built-in browser on the owner's Mac, then add them to CivicTrace. Use when asked to fill in interest group ratings or read a group that says "reader still to be written" or "its site turns scripts away".
---

# Ratings finder

Some groups' scorecards can't be collected by `npm run ratings:collect` (no reader yet, or the site turns scripts away). A Claude session with the built-in browser (`mcp__remote-devices__Claude_Browser__browser_repl`) can open the page as a visitor, read the ratings off it, and hand them to `scripts/ratings-import.mjs`, which checks them and matches them to profiles. The cloud container cannot reach these sites; only the Mac's browser can.

## Run it

1. Merge origin/main. Pick the group(s): `node -e "import('./scripts/collect-ratings.mjs').then(m=>console.log(Object.entries(m.PROBED).map(([k,v])=>k+' '+v[3]).join('\n')))"` lists each unread group and why. Work only on `to-build`, `blocked` and `not-found` ones. Do these by status:
   - `permission` (HRC, ACLU): do nothing until the owner says permission was granted.
   - `none`, `no-list`, `states`, `old`: nothing to read. Say so.
   - `image` (NSSF, Defenders, NETWORK, AAUW): read the picture, show the owner the names and scores beside the picture, and write `source:"image"`. The import refuses it until the owner has checked it and you set `confirmed:true`.
   - `blocked`: try the page once in the browser. If it shows a bot check ("Just a moment", captcha, "verify you are not a bot"), stop: that group stays "not read yet". Never click through, solve or work around a check. Do not use another browser or disguise the visit.
2. Open the group's page with `browser.tabs.create`, read its terms/robots notes if they are linked, and read only the public scorecard pages, one page at a time. Close popups (email sign-ups) by removing them, never fill a form. Fetching the site's own listing pages with `fetch` inside `page.evaluate` is fine (same site, the page's own paging), a few at a time.
3. Take only the newest session/year the page names, and write every row from the page as it shows it. Never fill a gap, never estimate, never copy from another group. A member the page lists without a score is left out (unknown, not 0).
4. Save `.local/ratings-pulled/<group key>.json`:
   `{"group":"ntu","year":"2025","source":"page","url":"<scorecard page>","rows":[{"name":"Joni Ernst","alt":"<name as the table shows, if different>","state":"IA","chamber":"S","district":null,"party":"R","score":76,"url":"<the member's page>"}]}`
   `score` is the group's own 0-100 number; `grade` is a letter A+ to F (use whichever the group gives, both if it gives both). `lifetime` is optional. `state` is required (read it from the page, or from a state filter, or the member page); do not guess it. House `district` when the page gives one.
5. Run `npm run ratings:import -- --dry-run .local/ratings-pulled/<group>.json`. Read what it says: rows left out and why, and the names that matched no profile. Namesakes are the trap: a legal first name against the one a member goes by ("Felix Moore" is Barry Moore), the same last name in one state, a former member. Check 3 or 4 real matches by eye and report them with their numbers. If a match looks wrong, fix the pull, not the data.
6. Run it for real (`npm run ratings:import -- <file>`). It writes `public/group-ratings.json`. The monthly `ratings:collect` keeps imported groups as they are.
7. Add a line to `data/site-updates.md` (newest first, under its month) and tell the owner in plain English: how many rated, how many matched, 2 or 3 real examples with score, year and link, then the exact git add, commit and push lines for `public/group-ratings.json` and `data/site-updates.md`. Never open a pull request. After a push give the compare link and say "Create pull request → Merge pull request → Confirm merge".

## Rules

- A rating is kept exactly as the group gives it, with year and link. Never invent, round, convert or combine.
- An unread group stays "not read yet". A failed or partial pull is reported as such, not saved: import refuses a file with fewer than 20 usable rows.
- A pull that covers only one chamber is not a finished group. Say which chamber is missing and do not call the group read.
- Respect the site: public scorecard pages only, a few requests at a time, no logins, no bot-check workarounds, nothing from a group on the permission list.
- Never change a score formula or minimum. Ratings lean is a check beside the issue leans and never part of a grade.

## Known pages (checked December 6, 2026)

- **NTU** (`ntu.org/ratecongress/`): the search form's results page pages 10 at a time: `/ratecongress/legislator/SearchResult/?name=&house=Senate|House&state=&page=N`. Rows hold name (legal first name), chamber, state, year, score. Many years are mixed in; keep only the newest year. Use the link's slug (`barry-moore`) as `name` and the table's name as `alt`. No district. Members with no score (new members) are left out.
- **AFL-CIO** (`aflcio.org/scorecard/legislators`): table of each member's year score and lifetime score, `?page=N` paging, House/Senate tabs, a year dropdown; also `/scorecard/export/<year>/house?_format=xlsx`.
- **CCAGW** (`ccagwratings.org/legislator-rating/`): one 533-row table with first name, last name, chamber, party, rating; no state column, so filter by the state dropdown to learn each state.
- **AEA** (`americanenergyalliance.org/american-energy-scorecard/`): the Senate and House tables are server-side DataTables; call `$('table').DataTable().page.len(600).draw()` and wait for more than 60 rows. Columns: state, district or class, name, party, score, lifetime. Rows marked N/A are former members (Rubio, Vance): leave out. Former members such as Grijalva, Waltz and S. Turner are left out too.
- **CWA** (`scorecard.cwa-union.org/legislators?years_target_id=2025&chamber=1|2&page=N`): each row links to a bioguide id; set `bioguide` on the row so matching is exact. Rows with no score are left out.
- **Common Cause** (`democracyscorecard.org/by-party/`): served an unrelated gambling spam page on December 9, 2026. Not used. Try Vote Smart or the group's own PDF.
- **Climate Hawks Vote**: endorsements only, no per-member rating.
- **National Right to Life**: Cloudflare check. Leave unread.

## Groups whose scorecard is a PDF or a picture (added Dec. 19, 2026)
`npm run ratings:pictures` saves each group's file in `.local/ratings-pictures/<key>/` and lists it in `queue.json`. A PDF with real text
(NSSF, NETWORK) is read with `pdftotext -layout` (needs poppler: `brew install poppler`) by `scripts/ratings-pdf.mjs`, which writes
`.local/ratings-pulled/<key>.json` with `source:"pdf"`; `npm run ratings:import` keeps those without a `confirmed` flag because it is
the group's own text. A real picture is read by a session (or `npm run ratings:ai`) and stays `source:"image"` until confirmed.
A page that answers with HTML (Defenders) is recorded `not-a-file` and never worked around. AAUW publishes check marks and no score, so it is "none".
