# Where to Campaign (working name)

**Status:** Upcoming idea. Nothing built.
**Last updated:** Dec. 2, 2026
**Based on:** the owner's Voter Sentiment NLP project (github.com/Makster04/Voter_Sentiment_NLP)

**People who'd be most useful for this part:**
- **NLP specialist (topic classification and sentiment):** the core role. Sorts posts by issue using the site's issue questions, reads the mood around each issue, and checks the model against hand-labeled posts.
- **Survey statistician (MRP):** corrects the online talk with survey data, so county numbers reflect actual voters and not just the loudest posters. Also figures out how much each number can be trusted.
- **Geospatial analyst:** places posts in the right state or county, builds the map, and handles House districts that split counties.
- **Election data analyst:** pulls registered voters, turnout and past margins from the Election Assistance Commission, the Census and the MIT Election Lab, and knows how each state reports them differently.
- **Data engineer:** builds the weekly pipeline from Reddit, Bluesky, Media Cloud and GDELT through official APIs only, keeps it within rate limits, and stores only counts, not usernames.
- **Computational social scientist:** knows the research on what online talk can and can't say about voters, and catches the biases (who's online, who posts) before they skew the map.
- **Data visualization specialist:** makes the map, the issue rankings and the "Where to go" table readable at a glance, with "Not enough data" shown clearly.
- **Privacy and ethics reviewer:** checks that nothing identifies individual voters, that small places are suppressed, and that the tool can't be used to target protected groups or discourage voting.

## What it is

A map of what voters in each state and county care about and talk about most in politics, shown with how many voters live there and how close their races are. It helps any candidate see where to go next and which issues to talk about once they're there.

## Who it's for

- **Candidates and campaigns, from every party:** where their issues land, and where the voters are.
- **Voters and reporters:** "What does my county care about, and does my member of Congress ever talk about it?"

## Already on the site

None of it. Pieces it could reuse:

- **The issue questions** used for Ideology and Your match, as the list of issues.
- **Members' floor speeches and press releases,** to compare what voters talk about with what their members talk about.
- **Find your members,** once The Hot Seat builds it (address to district).

## What it would show

### 1. The map
- Each state, and each county in it, shaded by its top issue.
- Click a place to see:
  - its top issues, ranked;
  - whether talk about each is rising or falling over the last 3 months;
  - the mood around each (worried, angry, hopeful or mixed).
- Filters: issue, time range and state.

### 2. The voters there
- Registered voters, and active voters.
- Turnout in the last two federal elections.
- Citizens of voting age.
- How close the last races were (president, Senate and House).

### 3. Where to go (the candidate view)
- Pick a race (a state or a House district) and the issues the candidate runs on.
- It lists the counties where those issues are top concerns, sorted by how many voters live there and how close the last races were.

| County | Registered voters | Last margin | Top issues there | Trend |
|---|---|---|---|---|
| (County A) | (number) | (± points) | (issue 1), (issue 2), (issue 3) | (issue 1) rising |

*(Placeholders only, not real data.)*

### 4. The gap (the voter view)
- For each member of Congress: their state's or district's top issues, shown next to how often they talk about those issues in speeches and press releases.
- Shown, never graded.

## Where the data would come from

### What people talk about

| Source | What it gives | Cost and access | Limits |
|---|---|---|---|
| **Reddit** (official API) | Posts and comments in state, city and county subreddits | Free for noncommercial use, with rate limits. Terms to check; new apps may need Reddit's approval | Skews young and online. A subreddit's place doesn't prove where posters live |
| **Bluesky** | Public posts | Free account. Terms to check | Smaller, and its users aren't a cross-section |
| **Local news** (Media Cloud, GDELT) | What local papers and TV stations cover, by state and sometimes city | Free (Media Cloud needs a free key) | Shows what's covered, not what people think |
| **Google Trends** | Search interest by state and media market | Free on the website. An official API for bulk use is to check | Not county level. Searches aren't opinions |
| **Threads** | Public posts | Waiting on Meta's token review | — |

### What voters say in surveys (to correct the online talk)

| Source | What it gives | Cost and access |
|---|---|---|
| **Cooperative Election Study** (Harvard Dataverse) | Tens of thousands of people each election year, with their state and county, and their issue views | Free |
| **AP VoteCast** | Voters' top issues by state at each election | Access to check |

### How many voters live there

| Source | What it gives | Cost and access |
|---|---|---|
| **The Election Administration and Voting Survey** (U.S. Election Assistance Commission) | Registered and active voters and turnout, by county (or town in some states) | Free |
| **Census (American Community Survey)** | Citizens of voting age, by county | Free key |
| **MIT Election Data and Science Lab** | Past results by county | Free |
| **State election offices** | Up-to-date registration counts, by party where states register by party | Free summary counts only. Never buy voter files |

## How it would work

1. **Collect** posts and articles through official APIs only, keeping only the political ones.
2. **Sort each one by issue,** using the site's issue questions and a free model run locally. Check it against a hand-labeled set and publish the accuracy.
3. **Catch new issues** the list doesn't cover yet (topic discovery), for a reviewer to add.
4. **Read the mood** for each issue (worried, angry, hopeful), not just positive or negative.
5. **Place each post:** the state from the subreddit or profile, and the county only when the source makes it clear (a county or city subreddit, or a local outlet).
6. **Correct with surveys:** adjust the online talk toward what surveys say people in that state or county care about, using multilevel regression and poststratification ("MRP"). That way loud online groups don't stand in for everyone.
7. **Add** the voter counts and past margins. House districts that split counties are matched with a county-to-district crosswalk.
8. **Refresh weekly,** showing the date and how many posts and survey answers each number rests on.

## What changes from the README

- **Pushshift and psaw no longer work** for the public: Reddit cut off Pushshift in 2023. Reddit's official API replaces them.
- **Twitter/X is out:** reading posts costs money now.
- **VADER and TextBlob** misread political talk and sarcasm. A model checked against hand-labeled posts replaces them, with mood labels beyond positive and negative.
- **LDA topic modeling** becomes a fixed issue list (the site's issue questions) plus topic discovery (such as BERTopic) to catch new issues.
- **Word clouds** become ranked issue lists and trends, which are easier to compare between places.
- **Swing states only** becomes every state, with a "close races" filter.

## Rules

- **Aggregate only.** Counts by state and county. Never individual voters, usernames, profiles or quotes from private people.
- **Minimum size.** A place with too few posts shows "Not enough data," never a guess.
- **The same tool for everyone.** Every candidate and party sees the same thing. No private versions.
- **Uncertainty shown.** Each number shows what it rests on.
- **Online talk isn't everyone.** The page says so plainly, and the numbers are corrected with surveys.
- **No targeting by race, religion or other protected traits,** and nothing meant to discourage anyone from voting.
- **Free sources only,** through official APIs, with terms checked, and no getting around bot checks.
- **Not part of any grade.**

## What it needs

- **Keys and accounts, all free:** a Reddit API app (may need approval), Media Cloud, Census and a Bluesky account.
- **Skills:**
  - an NLP specialist (issue sorting and mood);
  - a survey statistician (MRP);
  - a geospatial analyst (counties, and districts that split them);
  - an election data analyst (registration and results).
- **The decisions below.**

## Next step

Decide where it lives (below). Then a small test: one state, Reddit plus local news, posts sorted by the site's issue questions and checked by hand.

## Still to decide

1. **Where it lives:** on Public Ledger, or as its own site growing out of the Voter Sentiment NLP project. Public Ledger grades politicians, and a "where to campaign" tool serves candidates, so mixing them could make the site look like it's helping campaigns. One way to keep it on Public Ledger: lead with the voter view ("what your county cares about," and the gap), with the candidate view open to everyone equally.
2. **The name.**
3. **How often it refreshes** (weekly suggested).

## Related files

- `.(UPCOMING IDEA)_DarkMoney-Speech.md`: the same issue sorting, used on speeches.
- `.(UPCOMING IDEA)_TheHotSeat.md`: Find your members.
- `.01_API_SOURCES_USED.md`: add the new keys once they're in use.
