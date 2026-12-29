Gate: FAIL (0 blocker, 0 high, 1 medium open)
Report: Grid direction of the Spillproof look (docs/look/grid with docs/look/shared), REVIEW, FULL run P0 to P7 by an independent reviewer on commit 654209a (round 28). Process: the design runbook (headless review), the check library A1 to A30, the judge and the skeptic steps. Time box 25 minutes; the 108-screen sweep, the flow script and three probes ran in that time.

Done: 9 states x 3 views x 2 widths (1280, 390) x 2 themes = 108 screens, 0 console errors, 0 page overflow, 0 targets under 24 px, 0 text-contrast failures, 0 non-GET requests, 1 h1 on every Home. `node --test test/look.test.mjs`: 14 of 14 pass (test.log). Flows: Check all now then Stop, cell opens its repository, menu bar panel in 9 states x 2 widths, 31-stop keyboard walk, reduced motion, no script, 320 wide at 200 percent text, long names (52 and 100 characters) in all 3 views. Chart columns counted in every state at 320 and 390.
Run 15 had 2 medium findings (M1 Rules tag cut at long names, M2 chart cut at 320 and in running at 390). M1 is fixed. M2 is fixed at 390 (both states) and at 320 in the full state; one case is left at 320 in the running state (M1 below).
Needs you: nothing. The finding is a builder fix.
Decision helper: 0 calls. One headless Chromium, one page at a time (a second context only for 320 wide and long names, never two pages at once), closed at the end. Server on port 8921, stopped.
Pictures and probes: .review/run16-grid/ (not committed): sweep.mjs/.json/.log, flows.mjs/.log, probe5, probe6, probe7 (.mjs and .log), test.log, 108 pictures state-view-width-theme.png, chart-*.png, name-*.png, menu-*.png, flow-*.png, zoom200-running-320.png.

## P0 intake card
1. Surface: dashboard plus tool page (a drawn mock of a native window and a menu bar panel).
2. Job: show first whether a leak is open and what to do next, then what is watched and how each check fared (docs/look/README.md and the ticket idea: what is watched, how often invoked, how often found something, how many repositories, current state of any leak per repository; Home with history or a graph, a repository view, a rules view). Grid idea: coverage is the spine (checks by repository). Source: README, confirmed.
3. Who: the owner of the repositories, from the menu bar, then the window.
4. Five-second read (1280, full): "1 leak is open, 1 not confirmed" in red, three counts with the period under them, two To do cards with an action each, the grid, the chart.
5. Pages and states: Home, Repositories, Rules; full, thin, empty, clear, leak, norecord, unread, offline, running.

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| M1 | medium | Home chart, running state, 320 wide | Round 28 narrowed the columns, so full fits at 320 (5 of 5, plot 276 of 276) and running fits at 390 (6 of 6, 346 of 346). At 320 in the running state there are 6 columns and the plot is 276 wide against 305 needed. The newest column, "Checking", is cut to "Che", "Dec" and "4:0" (hidden columns: 1). The plot scrolls inside itself, but nothing says so: no fade, no arrow, no label; `.rc-plot` has no name or tab stop (probe5 RUNCHART at 390 shows ti null, role null, label null). A cut label looks like an error. 320 wide is a width of the brief. This is the run 15 M2 root at its last width. | Newest value in view at a first-class narrow width; a cut chart reads as an error (A19, A20) | chart-running-320.png; probe6.log C320 running (plot [276,305], visible 5 of 6); probe7.log CH 320 running (hidden 1); zoom200-running-320.png |
| L1 | low | Repositories view, 1280 | Each row is its own grid, so the state tag sits at a different x in each row. Unchanged since run 14. | Aligned columns | flows.log REPOS-ROW-geometry |
| L2 | low | Home, full | The "File to keep private 1" cell is in sample-api, the To do card for it names sample-site (known sample fault, README, not said on the page). Unchanged. | Contract fault in README | full-home-1280-light.png |
| L3 | low | Running | "Checking 0 of 5" never moves; mock. | n/a | flows.log CHECK-click |
| L4 | low | Browser Back after a cell click | A cell uses replaceState, so Back leaves the page. In the real window there is no Back. | A15 | flows.log BACK |
| L5 | low | Home chart, full | A stopped check that read 2 repositories says "Not checked yet" under "Stopped" (the contract word, but it can read as nothing checked). "The latest 5 of 12 checks" leaves out the running check that runs/full lists first. | Plain words (A6) | full-home-1280-light.png |
| L6 | low | Repositories, 390 | The Cannot read row has an empty line under the name; axis time labels are 11 px (8 in the sweep, allowed by the label floor). | Even rhythm | sweep.json f11 |
| L7 | low | Home, 320, grid | The grid scrolls inside its own region and cuts "sample-api / Leak open" at the edge; it has a name, role and tab stop ("Checks by repository, scrolls sideways") so this is by design. | none | zoom200-running-320.png; probe5.log SCROLLERS |

Low items are not counted in the gate.

## Run 15 findings, each re-checked on the served page

| Run 15 | Result | Evidence |
|---|---|---|
| M1 Rules view, long repository names cut at 390 | Fixed. Names of 52 and 100 characters wrap inside the tag, the count "1" stays visible at the right, 0 elements past the window edge in Home, Repositories and Rules, page width 390. | name-n100-rules-390.png; probe5.log NAME lines (over: []); flows.log LONG |
| M2 chart cut at 320 (full) and at 390 (running) | Fixed for full at 320 and for running at 390. Not fixed for running at 320: new M1 above. | probe6.log; probe7.log CH lines; chart-full-320.png |
| L1 to L6 of run 15 | Unchanged and low (L1 to L6 above). | table above |

## Numbers checked against contract/samples

| On the page | Sample | Result |
|---|---|---|
| Full: Repositories watched 5; Checks 12; Leaks found 5; Dec 13 to Dec 20, EST | repositories/full, status/full | match |
| Full: Last check 1 h 27 min ago, found 2 leaks | report/full | match |
| Full: sample-api key open 1 d; sample-site file open 2 h | status/full age_ms 93600000 and 7200000 | match |
| Full: "1 leak is open, 1 not confirmed" | status open_now 2; repositories/full says sample-site is unreadable | by design, said on the page |
| Full chart: 0, stopped, failed, 0, 2 finds | runs/full | match |
| Leak: 2 repositories, 3 checks, 1 leak, "1 shown of 3", sample-api private address open 10 min | status/leak-open, runs/leak-open, repositories/leak-open | match (README names the 3 against 1 fault, shown on the page) |
| Clear: "2 shown of 9" | status/all-clear, runs/all-clear | match (sample fault in README) |
| Menu badge, pill, verdict and panel in 9 states | same samples | agree in all 9 (flows.log MENU) |

## Owner words (docs/look/README.md and the ticket idea)

| Ask | Where Grid answers | Result |
|---|---|---|
| What is watched | "Repositories watched 5", column heads, Repositories view | pass |
| How often invoked | "Checks 12" with the period under it, the chart | pass |
| How often it found something | "Leaks found 5" and the bars | pass at 1280, 390 and 320 full; M1 at 320 running |
| How many repositories | tile and view title | pass |
| Current state of any leak per repository | tag under each column head, cell counts, To do, Repositories view | pass |
| Home with history or a graph | "Checks over time" under the grid | pass; M1 at 320 running |
| A repository view | Repositories view | pass; L1 |
| A rules view | Rules view: seven checks and where each found something | pass (long names now fixed) |

## Four named questions

- Information design: order holds at 1280 and 390: verdict, three counts, the period under them, last check, To do, grid, chart. The unconfirmed leak is told once in To do and once in the column. No fault found beyond the low items.
- Data visualization: an unknown is a hatched cell, never zero; the chart has a legend, direct labels and "5 of 12". Flaw: the running state at 320 cuts the newest column with no sign of scrolling (M1).
- Actionability: Replace the secret, Give read access, Rewrite the history on the To do cards; a cell opens its repository; the unread state offers a how-to with Check again; engine off offers Try again; Check all now turns into Stop. No gap found.
- The owner's own words: 8 of 8 asks have an answer; the graph fails only in one state at 320 (M1).

## Layout copy check

Round 28 changed only docs/look/grid/style.css (2 lines): git show --stat HEAD. No layout moved this round.
- Chart left, totals right: not in Grid (counts in a row on top, chart under the grid). Not copied.
- Open-leak rows: Grid uses cards in a two-column list; the other directions use a table of rows (Ledger) or fold the leak into the repository row (Roster). Different. Actions and words come from shared parts by design.
- Repository chips: Grid puts a tag under each column head; Roster beside the name; Ledger has none. Different.
- Older round: the coverage matrix with a merged hatched column dates from the Grid file added in the "Drop Ring, Board and Digest; draw Grid" commit and is in neither other direction. No layout looks copied across directions or kept from an older round. I did not re-draw the other two directions this run; the comparison pictures of run 15 stand for them, and no layout file of theirs changed in round 28.

## Skeptic

I tried to disprove M1 on a fresh context at 320 and 390.
- At 390 running, 6 of 6 columns fit, so I did not report it. At 320 the plot is 276 and the six columns need 305: 1 column hidden, the same count in two probes.
- Disproof tried: the plot scrolls, so the data is reachable (scrollWidth 305 over clientWidth 276). True, but the cut is on the newest column, the one the owner watches during a run, and nothing says it scrolls. The To do cards name the same leak, so it stays medium, not high.
- Disproof tried: the 200 percent text run at 320 (probe7 Z200: no overflowing element in 27 screens outside the named scrollers). My zoom2 picture shows text at normal size because the style override did not take hold on the running page; the flows.log ZOOM320 (3 screens, real text zoom) stands as the 200 percent evidence. I do not claim running at 320 with 200 percent text.
- The 26 text overlaps in the sweep come from text inside closed disclosures; flows.log OVERLAP on 16 open screens found 0. Dropped.
- A count that differs between icon, pill, panel and verdict: none, all 9 states agree.

## Native Mac window and menu bar extra

Lane not run as a lane: the design runbook has no lane for a native window, and this is an HTML mock. Checked by hand against Apple's Human Interface Guidelines for a menu bar extra and a window, and the native window standard (NW rows), on the mock only:
- The panel hangs under the status item and stays inside the screen at 1280 and 390 (menu-full-390.png).
- The icon changes shape with state and carries the number of open leaks; it matches the pill and verdict in all 9 states.
- The panel is a glance and a door: status, newest leak, Check all now (Stop while running), Open Spillproof. "and 1 more in the window" does not say the second leak is the unconfirmed one (low).
- The window draws its own traffic lights and menu bar: right for a mock, wrong for the build (NW01, NW02): the build must use the system frame. Tabs as a segmented control in the title bar are allowed.
- Not checkable here: key and inactive window look (NW09), dark mode follow, VoiceOver, system Reduce Motion. Not run.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake | pass | intake card above |
| P1 capture | pass: 108 screens, 0 errors, 0 overflow, 0 small targets | sweep.json, sweep.log |
| P2 taste | pass | full-home-1280-light.png |
| P2 data truth | pass; L2, L5 low | numbers table |
| P2 states (9) | pass: each state says one plain sentence; unread carries an action; running keeps the last grid and says so | sweep.json |
| P2 interaction and access | pass: 31 tab stops with a 2 px ring; Check all now then Stop works; a cell opens its repository; the grid scroller has name, role and tab stop. The chart plot has none (part of M1) | flows.log KEYS, CHECK-click, AFTER-STOP, CELL-open; probe5.log |
| P2 responsive | finding M1 | chart-running-320.png |
| P2 motion, no script, 200 percent | pass: 0 animations with reduced motion; no-script sentence; 320 at 200 percent no overflow in 3 screens | flows.log REDUCED, NOSCRIPT, ZOOM320 |
| P2 contrast | pass: 0 failures in 108 screens (text only) | sweep.log |
| P2 copy | pass; L5 low | sweep.json |
| P2 design system | pass: shared tokens, one ring | style.css |
| P2 landing story, 3D, canvas | does not fit: no such surface | none |
| P2 workflow (write steps) | not run: write steps (Check all now answers a sample; 0 non-GET requests) | flows.log |
| Native Mac window and menu bar extra | not run: the design runbook has no lane for a native window; hand check above | menu-*.png |
| P3 judge | pass: 1 medium, 7 low, none above medium | this file |
| P4 skeptic | pass | skeptic section |
| P5 improve | pass, fix named: at 320 lower the column minimum once more for six columns, or show an edge fade or arrow and make the plot a named, focusable region as the grid is. No redesign drawn: a review run | table above |
| P6 verify | pass: served page opened at 127.0.0.1:8921 | pictures |
| P7 report | pass | this file |
| A1 five-second | pass | full-home-1280-light.png |
| A2 can I rest | pass | same |
| A3 anything red | pass: icon, pill, verdict, panel agree | flows.log MENU |
| A4 distant read | pass: verdict 28 px | same |
| A5 reconcile | pass: period under counts, "5 of 12" said | numbers table |
| A6 lying signal | pass; L5 low | sweep.json |
| A7 stranger explainer | pass: caption under the grid | same |
| A8 trace the logic | pass | numbers table |
| A9 first-time visitor | pass (read part) | sweep.json |
| A10 expert in a hurry | pass: 31 tab stops, Check all now in 17 | flows.log KEYS |
| A11 hostile network | pass: engine off says one sentence and Try again | offline-home-390-light.png |
| A12 10x and 0x | pass for long names (52, 100) in 3 views; 0x pass (empty, norecord); 10x of repositories not run: samples hold 5 | name-*.png |
| A13 tab away | does not fit: the sample has no clock | none |
| A14 refresh | pass: query keys keep state, view, repository | flows.log |
| A15 double click, back, deep link | pass for deep link; L4 low for Back | flows.log |
| A16 wrong order | not run: write | none |
| A17 pre-mortem | pass | full-home-1280-light.png |
| A18 remove one | pass | none |
| A19 cheap or expensive | finding M1 at 320 running; 1280 and 390 pass | chart-running-320.png |
| A20 error-looking layout | finding M1 ("Che", "4:0" cut) | chart-running-320.png |
| A21 different concept | pass: a checks by repository matrix is not a list, log or repository table | layout copy section |
| A22 who calls whom | does not fit: no system diagram | none |
| A23 code or AI | does not fit: no model part shown | none |
| A24 self-diagnosis | pass: engine off offers Try again; unread offers a how-to | flows.log UNREAD-HOWTO |
| A25 honest to what is built | pass; L3 low | flows.log |
| A26 two layers | does not fit: three tabs of one window | none |
| A27 adversarial text | pass for the read part: names go through esc() and long names render as text | view.mjs, name-n100-rules-390.png |
| A28 reduced everything | pass for reduced motion and no script; forced colours and print not run this round | flows.log REDUCED, NOSCRIPT |
| A29 bar page | does not fit: not a tool page of another product | none |
| A30 old way | pass: native details and a table with scope headers | view.mjs |

Gate: FAIL (0 blocker, 0 high, 1 medium open)
