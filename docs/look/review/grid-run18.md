Gate: PASS (0 blocker, 0 high, 0 medium open)
Report: Grid direction of the Spillproof look (docs/look/grid with docs/look/shared), REVIEW, FULL run P0 to P7 by an independent reviewer. Commit under review: 2a9eb68 (HEAD). The brief said round 28; HEAD is round 30 ("Grid chart text is 11 px at every width"), which changes 2 lines of docs/look/grid/style.css (the two narrow-width media rules of the chart). I reviewed HEAD. Process: the design runbook (headless review), the check library A1 to A30, the judge and the skeptic steps. Time box 25 minutes.

Done: 9 states x 3 views x 2 widths (1280, 390) x 2 themes = 108 screens: 0 console errors, 0 page overflow, 0 targets under 24 px, 0 text-contrast failures, 0 non-GET requests, 1 h1 on every Home. `node --test test/look.test.mjs`: 14 of 14 pass (test.log). Flows: Check all now then Stop, cell opens its repository, menu bar panel in 9 states x 2 widths, 31-stop keyboard walk, reduced motion, no script, long names (52 and 100 characters) in 3 views. 320 wide: 27 screens (9 states x 3 views) measured at 100 and at 200 percent text; text size measured in 81 screens (3 widths x 27): 0 text under 11 px (p12.log).
Run 17 had 1 medium (M1, chart text of 10 px at 320). It is fixed. The fix has a small cost, now low finding L1.
Needs you: nothing.
Decision helper: 0 calls. One headless Chromium, one page at a time, closed after each script. Server on port 8941.
Pictures and probes: .review/run18-grid/ (not committed): sweep.mjs/.json/.log, flows.mjs/.log, probe5 to probe7, p8 to p12 (.mjs and .log), test.log, 108 pictures state-view-width-theme.png, chart-*-320-*.png, chart-*-390.png, menu-*.png, flow-*.png.

## P0 intake card
1. Surface: dashboard plus tool page (a drawn mock of a native window and a menu bar panel).
2. Job: show first whether a leak is open and what to do next, then what is watched and how each check fared (README and ticket idea: what is watched, how often invoked, how often found something, how many repositories, current state of any leak per repository; Home with history of runs or a graph, a repository view, a rules view). Grid idea: coverage is the spine (checks by repository). Source: docs/look/README.md.
3. Who: the owner of the repositories, from the menu bar, then the window.
4. Five-second read (1280, full): "1 leak is open, 1 not confirmed" in red, three counts with the period under them, two To do cards with an action each, the grid, the chart.
5. Pages and states: Home, Repositories, Rules; full, thin, empty, clear, leak, norecord, unread, offline, running.

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| L1 | low | Home chart, running state, 320 wide | Round 30 hides the time under each date and sets the 11 px floor. Two results at 320 in the running state: (a) the words "Stopped" and "Checking" break inside the word ("Stoppe" / "d", "Checkin" / "g") because the column is 44 px; (b) the two newest columns both read "Dec 20" with no time, so the finished check (3:00 AM) and the running check (4:00 AM) cannot be told apart by the axis; "Checking" above the bar and the legend resolve it. Full state at 320 is clean (5 columns of 46 to 54 px, "Stopped" whole). At 390 and 1280 the time shows and no word breaks. Nothing is cut, 11 px holds. Reached only in the running state at 320, so low. | Error-looking layout (A20); axis labels unique (data visualization) | chart-running-320-light.png; chart-running-390.png; p8.log |
| L2 | low | Title bar tabs at 160 CSS px (320 wide at 200 percent page zoom) | The Home, Repositories, Rules control is wider than the window (right edge at 262 of 160) and is cut; Rules is out of reach. 160 px is below the 320 px reflow width. All sizes in the page are px (0 rem, 1 em in base.css), so a text-size-only setting changes nothing; the 200 percent text case cannot be tested as text only. Unchanged since run 17. | Reflow and text resize (A28) | p10.log |
| L3 | low | Repositories view, 1280 | Each row is its own grid, so the state tag sits at a different x in each row (580 to 595 px). Unchanged. | Aligned columns | full-repos-1280-light.png; flows.log REPOS-ROW-geometry |
| L4 | low | Home, full | The "File to keep private 1" cell is in sample-api, the To do card for that kind names sample-site (known sample fault, README). The page does not say so. Unchanged. | Contract fault in README | full-home-1280-light.png |
| L5 | low | Browser Back after a cell click | A cell uses replaceState, so Back leaves the page. In the real window there is no Back. | A15 | flows.log BACK |
| L6 | low | Home chart, full | A stopped check that read 2 repositories says "Not checked yet" under "Stopped"; "The latest 5 of 12 checks" leaves out the running check. Unchanged. | Plain words (A6) | full-home-1280-light.png |
| L7 | low | Home, 390 and 320, grid | The grid scrolls inside its own region and cuts the next column at the edge (at 320 in full: the "Leak open" tag of sample-api reads "Leak op"; in clear at 390 the third column is "sam"). The region has a name, role and tab stop, and To do says the same. Unchanged. | none | flow-zoom320-full-home.png; clear-home-390-dark.png; probe5.log SCROLLERS |
| L8 | low | Home, empty | "Check all now" is offered when nothing is watched. It answers a sample and does no harm. | Pointless control | empty-home-1280-light.png |
| L9 | low | Running | "Checking 0 of 5" never moves; mock. | n/a | flows.log CHECK-click |

Low items are not counted in the gate.

## Run 17 findings, checked on the served page

| Run 17 | Result | Evidence |
|---|---|---|
| M1 chart text of 10 px at 320 | Fixed. 0 text under 11 px in 81 screens (3 widths x 9 states x 3 views); at 320 every chart item is 11 px (p8.log: full 5 columns, running 6 columns). The time label is now hidden at 320 instead of drawn small. New cost: L1. | p12.log; p8.log; chart-full-320-dark.png |
| L1 split word "Checkin g" | Not fixed, worse: "Stoppe d" as well, in the running state at 320 only. Low (L1 above). | chart-running-320-light.png |
| L2 tabs cut at 160 px | Unchanged (L2). | p10.log |
| L3 repository row tags not aligned | Unchanged (L3). | flows.log |
| L4 sample fault not said | Unchanged (L4). | full-home-1280-light.png |
| L5 "Checking 0 of 5" never moves | Unchanged (L9). | flows.log |
| L6 Back after a cell click | Unchanged (L5). | flows.log BACK |
| L7 "Not checked yet" under Stopped | Unchanged (L6). | full-home-1280-light.png |
| L8 grid scroller cuts a column | Unchanged (L7). | probe5.log |

Chart still fits: at 320 plot 276 of 276, last column right edge 298 = plot right edge, 0 hidden (probe6.log, probe7.log); at 390 346 of 346 (flows.log CHART).

## Numbers checked against contract/samples

The data and the format code did not change since run 17 (git diff of docs/look, test and contract between fd6dbcf and HEAD: style.css only); the test file passes and the sweep text was read again.

| On the page | Sample | Result |
|---|---|---|
| Full: Repositories watched 5; Checks 12; Leaks found 5; Dec 13 to Dec 20, EST | repositories/full (5), status/full totals (12 runs, 5 leaks, range) | match |
| Full: Last check 1 h 27 min ago, found 2 leaks | report/full (finished 08:03, 2 found; generated 09:30) | match |
| Full: "1 leak is open, 1 not confirmed" | status/full open_now 2; sample-site unreadable in repositories/full | by design, said on the page |
| Full: sample-api key open 1 d; sample-site file open 2 h | status/full | match |
| Full chart: 0, stopped, failed, 0, 2 finds; "5 of 12" | runs/full (page size 6 incl. the running one, total 12) | match |
| Leak: 2 repositories, 3 checks, 1 leak, "1 shown of 3", private address open 10 min in sample-api | status/leak-open (runs 3, leaks 1) | match (README names the 3 against 1 fault) |
| Clear: 3 repositories, 9 checks, 0 leaks, "2 shown of 9" | status/all-clear (runs 9) | match (README fault) |
| Thin: "Repository watched 1", "Check 1" (singular) | status/thin | match |
| Unread: 2 repositories, 9 checks | repositories and status of the unread sample | match |
| Menu badge, pill, verdict and panel in 9 states | same samples | agree in all 9 (flows.log MENU) |

## Owner words (docs/look/README.md and the ticket idea)

| Ask | Where Grid answers | Result |
|---|---|---|
| What is watched | "Repositories watched 5", grid column heads, Repositories view | pass |
| How often invoked | "Checks 12" with the period under it, the chart (full, running) and the newest-first list (leak, clear, thin, unread) | pass |
| How often it found something | "Leaks found 5", bars with a number, "Leaks found" tag in the list | pass |
| How many repositories | tile and view title | pass |
| Current state of any leak per repository | tag under each column head, cell counts, To do, Repositories view | pass |
| Home with history of runs or a graph | chart in full and running; a list of cards in the other states, because the samples hold 1 to 2 checks | pass |
| A repository view | Repositories view: one row each, state, last check, finds, a detail inside | pass; L3 |
| A rules view | Rules view: seven checks and where each found something | pass |

## Four named questions

- Information design: order holds at 1280, 390 and 320: verdict, three counts, the period under them, last check, To do, grid, chart or list. The unconfirmed leak is told once in To do and once in its column. No fault beyond the low items.
- Data visualization: an unknown is a hatched cell, never zero; the chart has a legend, direct labels and "5 of 12"; the newest value is in view at every width; text is 11 px or more everywhere. Flaw: at 320 in the running state a word splits and the axis repeats "Dec 20" (L1).
- Actionability: Replace the secret, Give read access, Rewrite the history on the To do cards; a cell opens its repository; unread offers a how-to with Check again; engine off offers Try again; Check all now turns into Stop and back to Check all now with "Stopped". No gap found.
- The owner's own words: 8 of 8 asks have an answer; the graph passes in meaning and size, with the low flaw L1.

## Layout copy check

Round 29 and 30 changed only docs/look/grid/style.css. Layout files of the other two directions and the shared files did not change since the run 17 sweep (git diff stat of fd6dbcf to HEAD: style.css only). I compared Grid with the Ledger picture of this round (.review/run18-ledger/full-home-1280-light.png); the Roster picture of this round was not on disk, so I rely on the file diff and the README for Roster.
- Chart left, totals right: not in Grid (counts in a row on top, chart under the grid). Not copied.
- Open-leak rows: Grid uses two To do cards side by side with a coloured edge; Ledger uses a bordered table of rows with a name, a sentence and an action. Different. The action words come from shared parts by design.
- Repository chips: Grid puts a state tag under each column head; Roster beside the name; Ledger has none. Different.
- Older round: the checks-by-repository matrix is in neither other direction. No layout looks copied from another direction or an earlier round.

## Skeptic

I tried to disprove the pass and to raise L1.
- Raise L1 to medium: the chart is the owner's graph, and "Stoppe / d" looks like an error (A20). Against: it happens only in the running state at 320 (the full state at 320 is whole), nothing is cut, text is 11 px, contrast is good, the legend names every status, and the bar says "Checking". Two duplicate "Dec 20" labels sit next to one bar named "Checking" and one bar with a count. Kept low. A builder should still fix it (for example: let the newest column be wider, or print "Dec 20, 4 AM" on the running column only).
- The 26 text overlaps in sweep.json come from text inside closed disclosures; flows.log OVERLAP on 16 open screens found 0. Dropped.
- p12.log SPLIT lines (all widths) are the flex rows of icon plus word, not split words; I confirmed the real split by picture only at 320 running.
- A count that differs between icon, pill, panel and verdict: none, all 9 states agree.
- L2 (tabs cut at 160 px) as medium: 160 CSS px is half the reflow width; no brief width reaches it. Kept low.
- "Check began 1 h 30 min ago" in Repositories against "Last check 1 h 27 min ago" on Home: the first is the start, the second the finish (3 min run, report/full). Words differ and say so; no fault.

## Native Mac window and menu bar extra

Lane not run: the design runbook has no lane for a native window, and this is an HTML mock. Checked by hand against Apple's Human Interface Guidelines for a menu bar extra and a window, on the mock only:
- The panel hangs under the status item and stays inside the screen at 1280 and 390 (rect in flows.log MENU: 948 to 1268 at 1280; 8 to 382 at 390).
- The icon carries the number of open leaks and matches the pill and verdict in all 9 states.
- The panel is a glance and a door: status, newest leak, Check all now (Stop while running), Open Spillproof. "and 1 more in the window" does not say the second leak is the unconfirmed one (low, not counted).
- The window draws its own traffic lights and menu bar: right for a mock, wrong for the build; the build must use the system frame. Tabs as a segmented control in the title bar are allowed.
- Not checkable here: key and inactive window look, dark mode follow of the system, VoiceOver, system Reduce Motion. Not run.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake | pass | intake card above |
| P1 capture | pass: 108 screens, 0 errors, 0 overflow, 0 small targets | sweep.json, sweep.log |
| P2 taste | pass | full-home-1280-light.png |
| P2 data truth | pass; L4, L6 low | numbers table |
| P2 states (9) | pass: each state says one plain sentence; unread carries an action; running keeps the last grid and says so | sweep.json |
| P2 interaction and access | pass: 31 tab stops with a 2 px ring; Check all now then Stop works; a cell opens its repository; the grid scroller has name, role and tab stop | flows.log KEYS, CHECK-click, AFTER-STOP, CELL-open; probe5.log |
| P2 responsive | pass at 1280, 390, 320 for overflow and text size; finding L1 (running chart at 320) | p8.log, p9.log, p12.log, chart-running-320-light.png |
| P2 motion, no script | pass: 0 animations with reduced motion; no-script sentence | flows.log REDUCED, NOSCRIPT |
| P2 200 percent text at 320 | finding L2: sizes are px, text-only zoom cannot be tested; page zoom (160 px) cuts the tabs | p10.log |
| P2 contrast | pass: 0 failures in 108 screens (text only) | sweep.log |
| P2 copy | pass; L6 low | sweep.json |
| P2 design system | pass: shared tokens, one ring, text floor 11 px | style.css, p12.log |
| P2 landing story, 3D, canvas | does not fit: no such surface | none |
| P2 workflow (write steps) | not run: write steps (Check all now answers a sample; 0 non-GET requests) | flows.log |
| Native Mac window and menu bar extra | not run: the design runbook has no lane for a native window; hand check above | menu-*.png, flows.log MENU |
| P3 judge | pass: 0 medium and above, 9 low | this file |
| P4 skeptic | pass | skeptic section |
| P5 improve | pass: fix named for L1 (wider newest column or a time on the running column). No redesign drawn: a review run | findings table |
| P6 verify | pass: served page opened at 127.0.0.1:8941 | pictures |
| P7 report | pass | this file |
| A1 five-second | pass | full-home-1280-light.png |
| A2 can I rest | pass | same |
| A3 anything red | pass: icon, pill, verdict, panel agree | flows.log MENU |
| A4 distant read | pass: verdict 28 px | same |
| A5 reconcile | pass: period under counts, "5 of 12" said | numbers table |
| A6 lying signal | pass; L6 low | sweep.json |
| A7 stranger explainer | pass: caption under the grid | same |
| A8 trace the logic | pass | numbers table |
| A9 first-time visitor | pass (read part) | sweep.json |
| A10 expert in a hurry | pass: 31 tab stops, Check all now in 17 | flows.log KEYS |
| A11 hostile network | pass: engine off says one sentence and Try again | offline-home-390-dark.png |
| A12 10x and 0x | pass for long names (52, 100) in 3 views; 0x pass (empty, norecord); 10x of repositories not run: samples hold 5 | flows.log LONG; probe5.log NAME |
| A13 tab away | does not fit: the sample has no clock | none |
| A14 refresh | pass: query keys keep state, view, repository | flows.log CELL-open |
| A15 double click, back, deep link | pass for deep link; L5 low for Back | flows.log BACK |
| A16 wrong order | not run: write | none |
| A17 pre-mortem | pass | full-home-1280-light.png |
| A18 remove one | pass | none |
| A19 cheap or expensive | pass at 1280, 390, 320 | chart-full-320-dark.png |
| A20 error-looking layout | finding L1 ("Stoppe d", "Checkin g", running, 320) | chart-running-320-light.png |
| A21 different concept | pass: a checks by repository matrix is not a list, log or repository table | layout copy section |
| A22 who calls whom | does not fit: no system diagram | none |
| A23 code or AI | does not fit: no model part shown | none |
| A24 self-diagnosis | pass: engine off offers Try again; unread offers a how-to | flows.log UNREAD-HOWTO |
| A25 honest to what is built | pass; L9 low | flows.log |
| A26 two layers | does not fit: three tabs of one window | none |
| A27 adversarial text | pass for the read part: long names render as text without overflow | probe5.log NAME |
| A28 reduced everything | pass for reduced motion and no script; finding L2 for text size; forced colours and print not run | flows.log REDUCED, NOSCRIPT, p10.log |
| A29 bar page | does not fit: not a tool page of another product | none |
| A30 old way | pass: native details and a table with scope headers | view.mjs |

Gate: PASS (0 blocker, 0 high, 0 medium open)
