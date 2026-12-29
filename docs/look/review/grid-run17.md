Gate: FAIL (0 blocker, 0 high, 1 medium open)
Report: Grid direction of the Spillproof look (docs/look/grid with docs/look/shared), REVIEW, FULL run P0 to P7 by an independent reviewer. Commit under review: fd6dbcf (HEAD). The brief said round 28; HEAD is round 29 ("Grid running chart fits 320 wide"), which changes one line of docs/look/grid/style.css. I reviewed HEAD. Process: the design runbook (headless review), the check library A1 to A30, the judge and the skeptic steps. Time box 25 minutes.

Done: 9 states x 3 views x 2 widths (1280, 390) x 2 themes = 108 screens, 0 console errors, 0 page overflow, 0 targets under 24 px, 0 text-contrast failures, 0 non-GET requests, 1 h1 on every Home. `node --test test/look.test.mjs`: 14 of 14 pass (test.log). Flows: Check all now then Stop, cell opens its repository, menu bar panel in 9 states x 2 widths, 31-stop keyboard walk, reduced motion, no script, long names (52 and 100 characters) in 3 views, chart columns counted at 320 and 390. 320 wide: 27 screens (9 states x 3 views) measured for overflow and text size.
Run 16 had 1 medium (M1, running chart cut at 320). It is fixed: 6 of 6 columns fit, plot 276 of 276, 0 hidden. The fix has a cost: new finding M1 below (text of 10 px).
Needs you: nothing. The finding is a builder fix.
Decision helper: 0 calls. One headless Chromium, one page at a time (a second context only for 320, 160 and long names, never two pages at once), closed after each script. Server on port 8931, stopped at the end.
Pictures and probes: .review/run17-grid/ (not committed): sweep.mjs/.json/.log, flows.mjs/.log, probe5, probe6, probe7, p8 to p11 (.mjs and .log), test.log, 108 pictures state-view-width-theme.png, chart-*-320-*.png, running-home-390-dark.png, z200page-rules-160.png.

## P0 intake card
1. Surface: dashboard plus tool page (a drawn mock of a native window and a menu bar panel).
2. Job: show first whether a leak is open and what to do next, then what is watched and how each check fared (README and ticket idea: what is watched, how often invoked, how often found something, how many repositories, current state of any leak per repository; Home with history or a graph, a repository view, a rules view). Grid idea: coverage is the spine (checks by repository).
3. Who: the owner of the repositories, from the menu bar, then the window.
4. Five-second read (1280, full): "1 leak is open, 1 not confirmed" in red, three counts with the period under them, two To do cards with an action each, the grid, the chart.
5. Pages and states: Home, Repositories, Rules; full, thin, empty, clear, leak, norecord, unread, offline, running.

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| M1 | medium | Home chart, 320 wide (full and running); time labels also at 390 | Round 29 made the chart fit at 320 by setting every chart text to 10 px at 340 wide and narrower: counts ("0", "2"), status words ("Stopped", "Failed", "Checking"), the dates and the times. Measured at 320: 10 px in both states (p8.log: all 10 text items of full, 13 of running). At 390 the time under each date is 10 px too (p11.log: "3:00 AM", "4:00 AM"); that part came with round 27 and run 16 called it low. Round 29 widens it from a caption to the whole chart. The floor is 11 px for the smallest label and nothing a person must read under 11. The chart is the owner's "graph", so the words that say what each bar is sit under the floor at the narrow width the brief names. Only the chart: 0 other text under 11 px in the 27 screens at 320 (p9.log). | Text floor, F19.10 (nothing under 11 px; practice default) | chart-running-320-light.png; chart-full-320-light.png; p8.log; p9.log; p11.log |
| L1 | low | Home chart, running, 320 | The label "Checking" breaks inside the word ("Checkin" / "g") because the column is 44 px and the fix uses overflow-wrap: anywhere. Nothing is cut and the legend says "Checking", so it reads, but a broken word looks like an error (A20). Goes away with a fix for M1 that gives the newest column more room. | Error-looking layout (A20) | chart-running-320-light.png |
| L2 | low | Title bar tabs at 160 CSS px (320 wide at 200 percent page zoom) | The Home, Repositories, Rules control is wider than the window (right edge at 262 of 160) and is cut: "Reposito"; Rules is out of reach. 160 px is below the 320 px reflow width, so this is outside the brief unless "200 percent" is read as page zoom. All sizes in base.css and style.css are px (0 rem or em), so a text-size setting at 320 changes nothing, and the 200 percent text case from the brief cannot be tested as text only. | Reflow and text resize (A28) | z200page-rules-160.png; p10.log |
| L3 | low | Repositories view, 1280 | Each row is its own grid, so the state tag sits at a different x in each row. Unchanged since run 14. | Aligned columns | flows.log REPOS-ROW-geometry |
| L4 | low | Home, full | The "File to keep private 1" cell is in sample-api, the To do card for it names sample-site (known sample fault, README, not said on the page). Unchanged. | Contract fault in README | full-home-1280-light.png |
| L5 | low | Running | "Checking 0 of 5" never moves; mock. | n/a | flows.log CHECK-click |
| L6 | low | Browser Back after a cell click | A cell uses replaceState, so Back leaves the page. In the real window there is no Back. | A15 | flows.log BACK |
| L7 | low | Home chart, full | A stopped check that read 2 repositories says "Not checked yet" under "Stopped"; "The latest 5 of 12 checks" leaves out the running check. Unchanged. | Plain words (A6) | full-home-1280-light.png |
| L8 | low | Home, 390 and 320, grid | The grid scrolls inside its own region and cuts the third column ("sam" for sample-kit) at the edge; the unreadable sample-site column is off screen. The region has a name, role and tab stop, and To do says the same, so this is by design. | none | running-home-390-dark.png; probe5.log SCROLLERS |

Low items are not counted in the gate.

## Run 16 finding, re-checked on the served page

| Run 16 | Result | Evidence |
|---|---|---|
| M1 running chart cut at 320, no sign it scrolls | Fixed. At 320 running: 6 of 6 columns, plot 276 of 276, last column right edge 298 = plot right edge, hidden 0. Full at 320: 5 of 5. At 390 both states fit (346 of 346). The plot no longer needs to scroll, so its missing name and tab stop (RUNCHART ti null) no longer matters at 320, 390 or 1280. Side effect: new M1 and L1. | probe6.log; probe7.log CH lines; chart-running-320-light.png and -dark.png |
| L1 to L7 of run 16 | Unchanged and low (L3 to L8 above; run 16 L6, the empty line under a Cannot read name at 390, I did not measure again). | table above |

## Numbers checked against contract/samples

Data and formats did not change since run 16; the test file passes and the sweep text was read again.

| On the page | Sample | Result |
|---|---|---|
| Full: Repositories watched 5; Checks 12; Leaks found 5; Dec 13 to Dec 20, EST | repositories/full, status/full | match |
| Full: Last check 1 h 27 min ago, found 2 leaks | report/full | match |
| Full: sample-api key open 1 d; sample-site file open 2 h | status/full | match |
| Full: "1 leak is open, 1 not confirmed" | status open_now 2; repositories/full says sample-site is unreadable | by design, said on the page |
| Full chart: 0, stopped, failed, 0, 2 finds; "5 of 12" | runs/full | match |
| Running chart: 6 of 12 with "Checking" last | runs/full plus the mock run | match (the running column is drawn by the page, not in a sample) |
| Leak: 2 repositories, 3 checks, 1 leak, "1 shown of 3", private address open 10 min in sample-api | status, runs, repositories leak-open | match (README names the 3 against 1 fault) |
| Clear: 3 repositories, 9 checks, 0 leaks, "2 shown of 9" | status/all-clear, runs/all-clear | match (README fault) |
| Thin: "Repository watched 1", "Check 1" (singular) | status/thin | match |
| Menu badge, pill, verdict and panel in 9 states | same samples | agree in all 9 (flows.log MENU) |

## Owner words (docs/look/README.md and the ticket idea)

| Ask | Where Grid answers | Result |
|---|---|---|
| What is watched | "Repositories watched 5", column heads, Repositories view | pass |
| How often invoked | "Checks 12" with the period under it, the chart | pass |
| How often it found something | "Leaks found 5" and the bars | pass; the words under the bars are under the text floor at 320 (M1) |
| How many repositories | tile and view title | pass |
| Current state of any leak per repository | tag under each column head, cell counts, To do, Repositories view | pass |
| Home with history or a graph | "Checks over time" under the grid | pass; M1 |
| A repository view | Repositories view | pass; L3 |
| A rules view | Rules view: seven checks and where each found something | pass |

## Four named questions

- Information design: order holds at 1280, 390 and 320: verdict, three counts, the period under them, last check, To do, grid, chart. The unconfirmed leak is told once in To do and once in its column. No fault beyond the low items.
- Data visualization: an unknown is a hatched cell, never zero; the chart has a legend, direct labels and "5 of 12"; the newest value is now in view at every width. Flaw: chart text at 10 px at 320 (M1) and a split word (L1).
- Actionability: Replace the secret, Give read access, Rewrite the history on the To do cards; a cell opens its repository; unread offers a how-to with Check again; engine off offers Try again; Check all now turns into Stop. No gap found.
- The owner's own words: 8 of 8 asks have an answer; the graph passes in meaning and fails only on text size at 320 (M1).

## Layout copy check

Round 29 changed only docs/look/grid/style.css (1 line): `git show --stat HEAD`. Layout files of the other two directions and the shared files did not change from round 28 to HEAD (git diff --stat empty).
- Chart left, totals right: not in Grid (counts in a row on top, chart under the grid). Not copied.
- Open-leak rows: Grid uses two To do cards; Ledger uses a table of rows; Roster folds the leak into the repository row. Different. Action words come from shared parts by design.
- Repository chips: Grid puts a state tag under each column head; Roster beside the name; Ledger has none. Different.
- Older round: the checks-by-repository matrix is in neither other direction and is not a layout kept from an older round. I did not re-draw the other two directions this run; I rely on the file diff and the run 16 comparison. No layout looks copied.

## Skeptic

I tried to disprove M1.
- Disproof tried: 10 px is a practice default, not an owner rule, and the labels have good contrast (0 contrast failures). True, and it is why M1 is medium, not high: nothing is cut and every value is readable at 320 in a close look. Against: the floor row says nothing a person must read under 11 px, the chart is the owner's graph, and the cause is a deliberate line in round 29, so a builder can fix it in one edit (for example 11 px with date and time on one wrapped line, or fewer words in the narrow column).
- Disproof tried: the 320 case is rare for a Mac window. The brief names 320 as a first-class width, and the page is judged at it; kept.
- L2 (tabs cut at 160 px): I tried to make it a medium. Against: 160 CSS px is half the reflow width; no brief width reaches it. Kept low.
- The 26 text overlaps in sweep.json come from text inside closed disclosures; flows.log OVERLAP on 16 open screens found 0. Dropped.
- A count that differs between icon, pill, panel and verdict: none, all 9 states agree.

## Native Mac window and menu bar extra

Lane not run: the design runbook has no lane for a native window, and this is an HTML mock. Checked by hand against Apple's Human Interface Guidelines for a menu bar extra and a window, and the native window standard (NW rows), on the mock only:
- The panel hangs under the status item and stays inside the screen at 1280 and 390 (rect in flows.log MENU: 948 to 1268 at 1280; 8 to 382 at 390).
- The icon carries the number of open leaks and matches the pill and verdict in all 9 states.
- The panel is a glance and a door: status, newest leak, Check all now (Stop while running), Open Spillproof. "and 1 more in the window" does not say the second leak is the unconfirmed one (low).
- The window draws its own traffic lights and menu bar: right for a mock, wrong for the build (NW01, NW02): the build must use the system frame. Tabs as a segmented control in the title bar are allowed.
- Not checkable here: key and inactive window look (NW09), dark mode follow of the system, VoiceOver, system Reduce Motion. Not run.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake | pass | intake card above |
| P1 capture | pass: 108 screens, 0 errors, 0 overflow, 0 small targets | sweep.json, sweep.log |
| P2 taste | pass | full-home-1280-light.png |
| P2 data truth | pass; L4, L7 low | numbers table |
| P2 states (9) | pass: each state says one plain sentence; unread carries an action; running keeps the last grid and says so | sweep.json |
| P2 interaction and access | pass: 31 tab stops with a 2 px ring; Check all now then Stop works; a cell opens its repository; the grid scroller has name, role and tab stop | flows.log KEYS, CHECK-click, AFTER-STOP, CELL-open; probe5.log |
| P2 responsive | finding M1 (text size at 320), L1, L2; no overflow at 1280, 390, 320 | p8.log, p9.log, chart-running-320-light.png |
| P2 motion, no script | pass: 0 animations with reduced motion; no-script sentence | flows.log REDUCED, NOSCRIPT |
| P2 200 percent text at 320 | finding L2: sizes are px, text-only zoom cannot be tested; page zoom (160 px) cuts the tabs | p10.log |
| P2 contrast | pass: 0 failures in 108 screens (text only) | sweep.log |
| P2 copy | pass; L7 low | sweep.json |
| P2 design system | pass: shared tokens, one ring; finding M1 on text size | style.css |
| P2 landing story, 3D, canvas | does not fit: no such surface | none |
| P2 workflow (write steps) | not run: write steps (Check all now answers a sample; 0 non-GET requests) | flows.log |
| Native Mac window and menu bar extra | not run: the design runbook has no lane for a native window; hand check above | menu-*.png, flows.log MENU |
| P3 judge | pass: 1 medium, 8 low, none above medium | this file |
| P4 skeptic | pass | skeptic section |
| P5 improve | pass, fix named: M1 raise the chart text to 11 px at 320 and make room another way (wrap date and time, shorten "Not checked yet" and "Engine not running" in the narrow column, or let the chart scroll with a visible edge and a name). No redesign drawn: a review run | table above |
| P6 verify | pass: served page opened at 127.0.0.1:8931 | pictures |
| P7 report | pass | this file |
| A1 five-second | pass | full-home-1280-light.png |
| A2 can I rest | pass | same |
| A3 anything red | pass: icon, pill, verdict, panel agree | flows.log MENU |
| A4 distant read | pass: verdict 28 px | same |
| A5 reconcile | pass: period under counts, "5 of 12" said | numbers table |
| A6 lying signal | pass; L7 low | sweep.json |
| A7 stranger explainer | pass: caption under the grid | same |
| A8 trace the logic | pass | numbers table |
| A9 first-time visitor | pass (read part) | sweep.json |
| A10 expert in a hurry | pass: 31 tab stops, Check all now in 17 | flows.log KEYS |
| A11 hostile network | pass: engine off says one sentence and Try again | offline-home-390-dark.png |
| A12 10x and 0x | pass for long names (52, 100) in 3 views; 0x pass (empty, norecord); 10x of repositories not run: samples hold 5 | flows.log LONG; probe5.log NAME |
| A13 tab away | does not fit: the sample has no clock | none |
| A14 refresh | pass: query keys keep state, view, repository | flows.log |
| A15 double click, back, deep link | pass for deep link; L6 low for Back | flows.log |
| A16 wrong order | not run: write | none |
| A17 pre-mortem | pass | full-home-1280-light.png |
| A18 remove one | pass | none |
| A19 cheap or expensive | pass at 1280 and 390; M1 at 320 (text size) | chart-running-320-light.png |
| A20 error-looking layout | finding L1 ("Checkin g") | chart-running-320-light.png |
| A21 different concept | pass: a checks by repository matrix is not a list, log or repository table | layout copy section |
| A22 who calls whom | does not fit: no system diagram | none |
| A23 code or AI | does not fit: no model part shown | none |
| A24 self-diagnosis | pass: engine off offers Try again; unread offers a how-to | flows.log UNREAD-HOWTO |
| A25 honest to what is built | pass; L5 low | flows.log |
| A26 two layers | does not fit: three tabs of one window | none |
| A27 adversarial text | pass for the read part: names go through esc() and long names render as text | probe5.log NAME |
| A28 reduced everything | pass for reduced motion and no script; finding L2 for text size; forced colours and print not run this round | flows.log REDUCED, NOSCRIPT, p10.log |
| A29 bar page | does not fit: not a tool page of another product | none |
| A30 old way | pass: native details and a table with scope headers | view.mjs |

Gate: FAIL (0 blocker, 0 high, 1 medium open)
