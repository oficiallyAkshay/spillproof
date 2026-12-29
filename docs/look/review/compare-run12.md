# Compare, run 12: does any layout come from the earlier round?

Date: 2026-12-29. Independent reviewer, read-only.

## Sources and limits

- docs/look begins at commit 6a6551f. Before it the repository holds only a plain Swift window that lists typed states (`app/Sources/SpillproofApp/App.swift`) and a site page; neither has a designed Home. No older picture exists in git history.
- The earlier round's pictures (the radar and the three text-only options Verdict, Tape, Seal) are not in the repository or the worktree. Their structure is taken from what `docs/look/review/compare-run6.md` records. I did not open the earlier picture myself; this is the main limit of the verdicts.
- Pictures of today's pages (light, Home, state full and leak, at 1280 and 390): `.review/run12-compare/{ledger,roster,grid}-{full,leak}-{1280,390}.png`. Not committed.

## Earlier structure, as recorded

Radar: header with a range control at top right; a half-circle chart on the left with the open count at its centre; an "Open leaks" panel of rows on the right; a strip of totals ("Last 7 days") below. Verdict: one sentence. Tape: bars from found to fixed, open leaks as cards and rows. Seal: repository sidebar with a leak table beside it.

## Today, in plain words

- Ledger Home, 1280: sentence headline; two columns. Left: bar chart of the checks, one bar per check, newest on the right. Right: "Open now" rows (repository, kind, age, next-step button), then a totals list for the range (watched, checks, repository checks, leaks found, kind chips, last-check line). At 390 the columns stack: headline, open rows, totals, then chart.
- Roster Home, 1280: sentence headline; a row of four count tiles; two columns. Left: list of repositories, each with a state tag and its open leak or "Nothing open". Right: table of checks, newest first, with result and found count. At 390 it stacks.
- Grid Home, 1280: sentence headline; a count line; "To do" cards for open leaks; a "Cannot read" card; then a matrix of checks (rows) by repository (columns) with hatched columns for repositories with no result; the chart of checks last, under the matrix. At 390 the matrix scrolls or narrows and the order is unchanged.
- Leak state: Ledger shows one open row plus one tall bar; Roster shows one repository with a leak tag and one clear; Grid shows one card, one marked cell in the matrix and one bar.

## What past reviewers flagged, against today's pages

- Chart on the left, open leaks and totals on the right (run 6): still present in Ledger. Not present in Roster (repositories left, checks table right, no chart) or Grid (single column, matrix in the middle).
- Open leaks as rows with a next-step button: Ledger and Roster do this; it is data the contract requires, but the placement in Ledger (right column beside the chart) is the radar's panel placement.
- Repository chips and a repository list: run 6 flagged a chip row (Gauge, now removed) and Roster's list. Roster's Home list is now the main body, with tags, not chips and not a sidebar; the Seal arrangement (sidebar plus table beside) is not repeated, because the list sits in the page body with tiles above and a checks table beside it, not a leak table.
- Rust sentence headline: shared by all three; it comes from the earlier brief ("keep the sentence") and is data wording, not layout. It stays shared and not counted below.

## Are the three different in idea?

Yes. Ledger: time is the spine (bars of checks). Roster: repositories are the spine (a list with state tags). Grid: coverage is the spine (a checks-by-repository matrix, with the chart last). The three differ in region order, in what carries the page, and in the chart's place. They share the headline, the tab bar, the top bar and the button, which come from the shared base.

## Verdicts

- Ledger: yes, because its Home keeps the radar's composition: a chart as the left half, an open-leaks panel of rows as the right half, totals in the same right column under the rows. Only the chart type changed (bars for a half-circle). Evidence: `.review/run12-compare/ledger-full-1280.png`, `ledger-leak-1280.png`; the same chart-left, totals-right layout run 6 flagged. Caveat: judged from the recorded description of the earlier picture, not from the picture.
- Roster: no layout comes from an earlier round. The Home is a repository list with tags beside a log of checks, under count tiles; no chart, no dial, no sidebar, no leak cards. The nearest earlier idea (Seal's repository spine) is shared only as the idea of listing repositories. Evidence: `.review/run12-compare/roster-full-1280.png`, `roster-leak-1280.png`.
- Grid: no layout comes from an earlier round. A checks-by-repository matrix with hatched unreadable columns, to-do cards above it and the chart last; nothing in the earlier four matches. Evidence: `.review/run12-compare/grid-full-1280.png`, `grid-leak-1280.png`, `grid-full-390.png`.

COMPARE {"ledger":"yes","roster":"no","grid":"no"}
