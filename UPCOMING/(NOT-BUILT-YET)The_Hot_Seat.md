# The Hot Seat (working name)

**Status:** Upcoming idea. Nothing is built yet.
**Last updated:** Dec. 2, 2026

**People who'd be most useful for this part:**
- **News data engineer:** pulls in articles from the Guardian, Media Cloud, the New York Times and GDELT, removes duplicates, and groups stories about the same event.
- **NLP specialist (entity linking and event detection):** works out which member an article is about, and spots when a story is new instead of a rehash.
- **Geospatial analyst:** handles Find your members. Matching an address or ZIP code to a district is trickier than it sounds, because some ZIP codes cross district lines.
- **Political scientist (quantitative):** decides what counts as a "notable" break with their party or a "key" missed vote, so the automatic categories aren't noise.
Anomaly detection person: flags Money Moves, like stock trades close to related votes or sudden spending spikes in a race.
- **Research journalist or fact-checker:** not a DS role, but needed for the reviewed categories and the sourcing rules.

## What it is

A tab showing what's happening with members of Congress right now, sorted into categories, that helps people contact their own senators and representative about it. Every item shows where its information came from.

## Already on the site

None of the tab. Much of the data it would use is already collected:

- Roll calls and missed votes.
- FEC 24- and 48-hour reports.
- Stock trade reports.
- Promise deadlines.
- News from the New York Times and GDELT.

## Not built yet

All of it. The full plan is below.

## What it needs

- **Free keys:** The Guardian Open Platform and Media Cloud. The owner signs up and adds them to `.dev.vars`.
- **Free, no key:** the Census Geocoder (for Find your members), and the congress-legislators data (office phone numbers and contact forms).
- **Decisions:** the three under "Still to decide" at the end of this file.

## Next step

The owner's go-ahead, then rollout stage 1.

## Related files

- `.01_API_SOURCES_USED.md`: add the new keys once they're in use.
- `.02_WEBSITE_SOURCES_USED.md`: add each news outlet once its terms are checked.

---

## Purpose

A single place to see what's happening with members of Congress right now: who's dodging a decision, who's under fire, who broke from their party, who's missing votes. Then it helps you do something about it by calling your own senators and representative.

The six grades answer "What's their record?" This tab answers **"What's going on with them right now, and what can I do?"** Every item shows where its information came from.

## Who it's for

Everyday voters who see a headline or post and want to know whether it's true, how big a deal it is, and how to make their voice heard.

## What's on the page, top to bottom

**1. The call-to-action banner**
> **THEY WORK FOR YOU. MAKE THE CALL.**
> Your senators and representative count every call from people in their state or district. Tell them what you think before they decide.
> [Find your members] · Capitol switchboard: (202) 224-3121

**2. Find your members**
- Enter your ZIP code or address, and it shows your two senators and your representative, with their office numbers and contact forms (from senate.gov and house.gov).
- From then on, their items are marked "Your member" throughout the page.

**3. Filters**
- Category, chamber, party, state, a member search box, and "Only my members."
- Newest first by default.

**4. The feed**
- Items by category. Each category gets a short heading and the newest items.

## The categories

| Category | What it shows | How it's found | Effect on grades |
|---|---|---|---|
| **Still Quiet or Undecided** | Members with no clear position on a big upcoming vote, bill or nomination | Reviewed: statements, speeches and news, rechecked until the vote | After the vote, a clear commitment that flipped becomes a Trustworthy promise |
| **Mainstream Controversies** | Moments that drew real public backlash | Reviewed: at least two reputable sources and a real reaction | Shown, not scored |
| **Changed Their Tune** | A public stance followed by a vote the other way | Reviewed | Counts in Trustworthy when it's a promise |
| **Broke With Their Party** | Notable votes against most of their party | Automatic, from roll calls | Shown, not scored |
| **Promises Coming Due** | Promises near their 6-month mark, or about to be tested by an upcoming vote | Automatic, from the promise data | Feeds Trustworthy when settled |
| **Under Investigation** | New ethics complaints, investigations or indictments, and their outcomes | Reviewed | Counts in Ethics Record's Legal Trouble |
| **Money Moves** | Big super PAC spending in their race, large gifts from tracked groups, stock trades near related votes | Automatic, from FEC and trade reports | Links to Big Money Independence or Ethics Record |
| **Missing in Action** | Missed key votes, especially close ones | Automatic, from roll calls | Counts in Effectiveness |

## Sourcing

### What gets cited

Every claim in an item points to where it came from, not just a list at the bottom:
- **The headline facts:** what happened and when.
- **The reaction:** each group or person quoted as objecting.
- **Their response:** their own statement, post or interview.
- **Any number:** a vote count, a dollar amount, a poll result.

### How a citation looks

Each source shows:
- the **outlet** (AP, Texas Tribune, etc.) or the **official record** (Senate roll call, FEC filing);
- the **headline or document title**;
- the **date published**;
- a **link** to the original;
- an **archived copy** link, from the Wayback Machine, saved when the item is written in case the original moves or disappears;
- a **"paywall"** tag when the link needs a subscription.

### Required sources by category

| Category | Required sources |
|---|---|
| **Mainstream Controversies** | At least **2 reputable outlets**, ideally a wire service (AP or Reuters) plus a local paper from their state. For anything disputed, outlets with different readerships, so it isn't one side's story. |
| **Still Quiet or Undecided** | Their own words (statement, press release, floor speech, post, interview), or a news report quoting them. "No public position" cites the date it was last checked and where. |
| **Changed Their Tune** | The earlier stance (their own words) **and** the official roll call. |
| **Broke With Their Party / Missing in Action** | The official roll call (Senate.gov or the House Clerk, with Voteview as backup). Nothing else needed. |
| **Under Investigation** | Official documents (ethics committee, court filing, Justice Department release) or 2 reputable outlets reporting them. |
| **Money Moves** | The FEC filing or the member's trade report itself. |
| **Promises Coming Due** | The promise's original source and the deadline from the promise check. |

### What counts as reputable

- **Yes:** wire services, major national outlets, established local papers and TV stations, official government records.
- **Supporting only, never alone:** opinion pieces, partisan sites, press releases from opponents or advocacy groups. These can show the reaction but can't establish the facts.
- **Never:** anonymous social posts, rumor sites, AI-generated "news."

### How the articles are used

The site writes its own short summary and links to the article. It doesn't copy articles or long quotes, only a short quote where someone's exact words matter. Before relying on a news source the site doesn't already use, its terms are checked, the same way the fact-checkers were checked.

## What each item shows

- **Headline:** a plain, neutral summary.
- **Who:** name, party, state, a photo, and a link to their profile.
- **When,** plus a **status:** Open, Resolved, or Vote coming (date).
- **The reaction,** for controversies: who objected and how.
- **Their response,** whenever one exists.
- **Numbered citations** on each claim, opening to the full source list.
- **Last checked:** the date the item was last verified.
- **Effect on grades:** "Counts toward Ethics Record" (or whichever applies), or "Shown, not scored."
- **Contact (Name):** their Washington and home-office phone numbers, their contact form, and a fill-in call script.

## The call script, offered on each item

> "Hi, my name is ___ and I'm a constituent from (ZIP). I'm calling about (issue or bill). I'd like (Senator/Representative Name) to ___, because ___. Thank you."

The caller fills in their own position. The site never tells people which way to push.

## On every profile

- A **Contact box** on the Overview with their office numbers, contact form and the call script.
- An **In the Spotlight** list of that member's items from this tab, with the same citations, so the same entries show in both places.

## How it stays current

- **Automatic items** (party breaks, missed votes, money moves, promises coming due) come from records the site already reads, cite those records directly, and go live on their own.
- **Reviewed items** (undecided boards, controversies, changed stances, investigations) are drafted from the news the daily refresh collects, with every source checked. They go live after the owner approves each batch, the same way promise tags do.
- Items are updated when the story changes, for example when someone states a position or an investigation closes. Each update is dated and cited.
- The site's existing link checker also covers these sources, so a broken link gets flagged and switched to its archived copy.
- New items can also appear in Latest updates on the home page.

## Ground rules

- **Every claim is cited.** No source, no item.
- **One standard for both parties.** Each reviewed batch is checked for balance.
- **Neutral wording.** Facts go in the headline; criticism goes in the reaction section.
- **No rumors.** Unconfirmed claims wait.
- **Their side is always included** when they've responded.
- **Corrections are visible.**
- **No telling people how to vote or what to ask for.** The call to action is "tell them what *you* think."
- **The sourcing rules are public:** a "How we source this" page in Methodology lists these standards.

## Examples

**Mainstream Controversies**
> **Ted Cruz (R-TX) · Feb. 17–18, 2021 · Trip to Cancún during the Texas winter storm**
> While millions of Texans were without power or heat, Cruz flew with his family to Cancún, then flew back the next day after photos spread online.¹ ²
> **Reaction:** Criticized by Democrats and some Republicans; the Texas Democratic Party called for his resignation.³
> **His response:** First said he was dropping off his daughters,⁴ later called the trip "a mistake."⁵
> *Shown, not scored* · Last checked (date) · [Contact Sen. Cruz]
>
> **Sources**
> 1. AP · (headline) · Feb. 18, 2021 · link · archived copy
> 2. Texas Tribune · (headline) · Feb. 18, 2021 · link · archived copy
> 3. (Outlet) · (headline) · (date) · link · archived copy
> 4. Cruz's statement · Feb. 18, 2021 · link · archived copy
> 5. (Outlet, interview) · (date) · link · archived copy

**Broke With Their Party** (from roll-call data the site already has)
> **Thom Tillis (R-NC) · July 1, 2025 · Voted against the One Big Beautiful Bill**
> One of three Republican senators to vote no on final passage.¹
> *Shown, not scored* · Last checked (date) · [Contact Sen. Tillis]
>
> **Sources**
> 1. U.S. Senate roll call vote on H.R. 1, July 1, 2025 · senate.gov · Voteview

**Still Quiet or Undecided** (illustration only; real boards would use real votes and sources)
> **Upcoming vote: (Bill name), expected (date)**
> Yes: 41 · No: 38 · Leaning: 6 · **No public position: 15**
> Sen. ___ (D-__): no public statement as of (date); checked their press releases, floor speeches and posts¹ · [Call before the vote]
>
> **Sources**
> 1. Where it was checked, with dates

The real headlines and links would come from the actual articles when an item is written. No citation goes up unchecked.

## Rollout

1. **First:** the tab, the banner, Find your members, the Contact box on profiles, the "How we source this" page, plus Broke With Their Party, Missing in Action and Mainstream Controversies.
2. **Next:** Still Quiet or Undecided, with the owner picking which upcoming votes get a board.
3. **Then:** Changed Their Tune, Under Investigation, Money Moves and Promises Coming Due.

## Still to decide

1. The tab's name: "The Hot Seat," "Watchlist," or something else.
2. Who picks the votes for the undecided boards: the owner alone, or suggested by Claude and approved by the owner.
3. Whether new items show in Latest updates on the home page.
