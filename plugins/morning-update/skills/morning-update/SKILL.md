---
name: morning-update
description: Run the CivicTrace morning update on the computer that has the API keys, then explain the result in plain English. Use when asked to run, check or schedule the morning data update.
---

# Morning update

The job is `npm run morning` (scripts/morning.mjs). It does the checking around the upkeep that scripts/autopilot.mjs already runs. It does not add data sources of its own.

## Run it

1. Work in the CivicTrace folder on the Mac that has `.dev.vars`. Merge origin/main first.
2. Run `npm run morning`. Add `-- --no-push` to keep the branch local, `-- --skip-sources` to skip the source check.
3. Read `.local/morning-report.md`. It is already in plain English. Pass it on, then say what the owner needs to do.

## What the script does

- Makes its own copy of the repo (a git worktree beside this one, branch `data/morning-YYYY-MM-DD` from origin/main), so a running `npm start` never sees files move.
- Runs `npm test` first. If main is already red it stops and says so.
- Lists which keys are set (names only) and which sources answer.
- Runs each job autopilot says is due, one at a time. A job that fails, or whose files shrink by a fifth or more, has its files put back. A job that works gets its own commit.
- Rebuilds the funders, promises and score coverage and compares with what is saved. A rebuild that only moves the "built" date is dropped.
- Runs `npm test` again. Red: nothing is pushed. Green: the branch is pushed and the report gives the compare link.

## Rules

- Never push to main and never open a pull request. After a push, give the compare link and say "Create pull request → Merge pull request → Confirm merge".
- Never write a key into a file, a commit or a report.
- Never change a score formula or a minimum to make a test pass. If a test fails, show the cause with real numbers and ask.
- A record that was not read stays unknown or waiting, never a clean record. If a source was refused, say so; do not fill in from memory.
- Third-party trade connectors (Disclosed, ValuEdge) can cross-check; official filings stay the record.
- When a job fails twice, autopilot raises a reminder. Look at the reason in the report (for example lda.gov 403 or usaspending 503) and say whether it looks like a key, a block or a code bug.

## Scheduling

Do not schedule it until the owner says to. Then ask which way: a daily scheduled task on the Mac that starts Claude Code in this folder with "run the morning update", or a launchd or cron entry that runs `npm run morning`. Pick a time when `npm start` is not mid-way through an FEC job.
