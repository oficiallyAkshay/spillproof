Gate: FAIL (0 blocker, 0 high, 2 medium open)
Report: Grid direction of the Spillproof look (docs/look/grid with docs/look/shared), REVIEW, FULL run P0 to P7 by an independent reviewer on commit c5436ec (round 27). Process: the design runbook (headless review), the check library A1 to A30, the judge and the skeptic steps. Time box 25 minutes; the 108-screen sweep, the flow script and four probes ran in that time.

Done: 9 states x 3 views x 2 widths (1280, 390) x 2 themes = 108 screens, 0 console errors, 0 page overflow, 0 targets under 24 px, 0 text-contrast failures (computed colour against the nearest solid background), 0 non-GET requests left the browser, 1 h1 on every Home. `node --test test/look.test.mjs`: 14 of 14 pass (test.log). Flows: Check all now then Stop, cell opens its repository, menu bar panel in 9 states x 2 widths, 31-stop keyboard walk, reduced motion with forced colours, no script, 320 wide at 200 percent text, long names (52, 100 and 205 characters). Numbers re-read from the page against contract/samples (status/full, report/full, runs/full, repositories/full, and the leak state).
Run 14 had 3 medium findings (M1 cut chart at 390, M2 period at the foot, M3 one word a line in Repositories at 390): all 3 are fixed on the served page. Two new medium findings were found, both of the same family as the old ones (a value cut at a narrow width).
Needs you: nothing. Both findings are builder fixes.
Decision helper: 0 calls; every determination is the reviewer's own judgment. One headless Chromium, one page at a time (extra contexts only for reduced motion, long names and no script, never two pages at once), closed at the end. Server on port 8911, stopped. The Chromium wrapper in the cell bin failed to start (no ICU data), so the Chromium of the Playwright cache was used.
Pictures and probes: .review/run15-grid/ (not committed): sweep.mjs, sweep.json, sweep.log, flows.mjs, flows.log, probe5.mjs/.log, probe6.mjs/.log, cmp.mjs, test.log, 108 pictures state-view-width-theme.png, chart-*.png, name-*.png, menu-*.png, flow-*.png, cmp-ledger.png, cmp-roster.png.

## P0 intake card
1. Surface: dashboard plus tool page (a drawn mock of a native window and a menu bar panel).
2. Job: show first whether a leak is open and what to do next, then what is watched and how each check fared (docs/look/README.md and the ticket idea: what is watched, how often invoked, how often found something, how many repositories, current state of any leak per repository; Home with history or a graph, a repository view, a rules view). Grid idea: coverage is the spine (checks by repository). Source: README, confirmed.
3. Who: the owner of the repositories, from the menu bar, then the window.
4. Five-second read (1280, full): "1 leak is open, 1 not confirmed" in red, three counts with the period under them, two To do cards each with an action, then the grid, then the chart.
5. Pages and states: Home, Repositories, Rules; full, thin, empty, clear, leak, norecord, unread, offline, running.

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| M1 | medium | Rules view, 390 wide (and any narrow width), a repository whose name is 52 characters or longer, states with a leak | The tag that shows where a check found something (shape, name, count) does not wrap. With a 52 character name it ends at x 417 in a window that ends at 382 (35 px past); with a 100 character name (the host limit) it ends at 808. The window clips it, so the count after the name is cut and the name is cut, with no way to read the rest. In Home and Repositories the same names wrap or ellipsize correctly (0 elements past the window edge), so Rules is the one view left. Run 14 L5 saw this at 1 px with 52 characters; it is now 35 px with the same name, so it was not fixed. | Text and data never hidden at a first-class narrow width; 10x names (A12, A19, A20) | name-n100-rules-390.png; flow-long-rules-390.png; probe5.log NAME lines (over: LI, B, quiet, where at 417 and 808); flows.log LONG rules 390 |
| M2 | medium | Home chart, 320 wide (full and thin states with 5 checks) and 390 wide in the running state (6 columns) | Round 27 fixed 390 in the full state (5 columns of 60 px fit in 346). The columns keep a 60 px minimum, so at 320 the plot is 276 px against 316 needed: the newest column, Dec 20, the only bar with leaks (2), is cut (column right edge 338 against plot edge 298, 4 of 5 columns show). In the running state at 390 six columns need 385 px in 346: the "Checking" column is cut to "Ch" and "4:0". The plot scrolls inside itself, but nothing shows that it does: no edge fade, no arrow, no label, and it is a plain div with no name. A cut label looks like an error. 320 wide is one of the widths in the brief. | Newest value in view at a first-class narrow width; a cut chart reads as an error (A19, A20) | chart-full-320.png; chart-running-320.png; chart-running-390.png; chart-running-390-scrolled.png; probe6.log; probe5.log RUNCHART (plot 346/385, no tabindex, role or label) |
| L1 | low | Repositories view, 1280 | Each row is its own grid, so the state tag is at a different x in every row (594, 580, 583, 595, 594). Same as run 14 L1, unchanged. | Aligned columns | flows.log REPOS-ROW-geometry |
| L2 | low | Home, full | The "File to keep private 1" cell is in sample-api, the To do card for it names sample-site. Known fault of the samples (README), not said on the page. Unchanged. | Contract fault listed in README | full-home-1280-light.png |
| L3 | low | Running | "Checking 0 of 5" never moves; mock. Unchanged. | n/a | flow-checking.png |
| L4 | low | Browser Back after a cell click | A cell uses replaceState, so the browser Back button leaves the page (the log shows it went to the earlier address, the unread state). In the real window there is no Back; the tabs return to Home. Unchanged. | A15 | flows.log CELL-open and BACK |
| L5 | low | Home chart, full | A stopped check that did read 2 repositories says "Not checked yet" under "Stopped". This is the contract word (finds.unknown_reason "not_checked"), but beside "2 repositories checked" in the sample it can be read as "nothing was checked". Also "The latest 5 of 12 checks" leaves out the running check that runs/full lists first. | Plain words that do not mislead (A6) | full-home-1280-light.png; contract/samples/runs/full.json |
| L6 | low | Repositories, 390 | The Cannot read row has an empty line under the name (no sentence), so its card has blank space; Not checked yet has an extra bottom space. Axis time labels are 11 px (8 labels in the sweep), allowed by the label floor. | Even rhythm | full-repos-390-light.png; sweep.json f11 |

Low items are not counted in the gate.

## Run 14 findings, each re-checked on the served page

| Run 14 | Result | Evidence |
|---|---|---|
| M1 chart cut at 390 (full, running) | Fixed for full at 390: plot 346/346, 5 of 5 columns visible, body no longer scrolls sideways. Not fixed at 320 or for the running state at 390: new finding M2 (same root, narrower case). | flows.log CHART lines; chart-full-390.png |
| M2 period line at the foot | Fixed. "Dec 13 to Dec 20. Times in EST." now sits 53 px under the counts (range top 272, counts 219 at 1280; 377 and 324 at 390), before the To do cards, in the same order as the page source. The chart title keeps its own range (Dec 16 to Dec 20) with the line "The latest 5 of 12 checks. The figures count all of them." which reconciles the two ranges. | flows.log RANGE-POS and RANGE-POS-390; full-home-1280-light.png |
| M3 Repositories 390 one word a line | Fixed. The row is name and tag on the first line, then "Check began 1 h 30 min ago", then "0 finds", each on one line. | full-repos-390-light.png |
| L1 to L5 | L1 to L4 unchanged and low. L5 (52 character name in Rules) is now a medium: M1. | table above |

## Numbers checked against contract/samples

| On the page (full, Home) | Sample | Result |
|---|---|---|
| Repositories watched 5 | repositories/full totals.repositories 5 | match |
| Checks 12, Leaks found 5 | status/full totals.runs 12, leaks_found 5 | match |
| Dec 13 to Dec 20, EST | status/full range 2026-12-13 to 2026-12-20 | match |
| Last check 1 h 27 min ago, found 2 | report/full finished 08:03, generated 09:30, total 2 | match |
| Check began 1 h 30 min ago | repositories/full last_check 08:00 | match |
| sample-api key open 1 d; sample-site file open 2 h | status/full age_ms 93600000 and 7200000 | match (26 h shown as 1 d) |
| "1 leak is open, 1 not confirmed" against status open_now 2 | repositories/full says sample-site is unreadable | by design of round 15, said on the page |
| Chart bars 0, stopped, failed, 0, 2 | runs/full | match |
| Leak state: 2 repositories, 3 checks, 1 leak, "1 shown of 3" | status/leak-open and runs/leak-open (README names the 3 against 1 fault) | match, fault said on the page |

## Owner words (docs/look/README.md and the ticket idea)

| Ask | Where Grid answers | Result |
|---|---|---|
| What is watched | "Repositories watched 5", column heads, Repositories view | pass |
| How often invoked | "Checks 12", the period under it, the chart | pass |
| How often it found something | "Leaks found 5" and the bars | pass at 1280 and 390; M2 at 320 |
| How many repositories | tile and view title | pass |
| Current state of any leak per repository | tag under each column head, cell counts, To do, Repositories view | pass |
| Home with history or a graph | "Checks over time" under the grid | pass at 1280 and 390 (full); M2 at 320 and in the running state |
| A repository view | Repositories view | pass; L1 |
| A rules view | Rules view: seven checks and where each found something | pass; M1 for long names |

## Four named questions

- Information design: order is right at 1280 and 390: verdict, three counts, the period under them, last check, To do, grid, chart. The period now qualifies the counts it sits under (the run 14 fault). The grid is a real second idea. Remaining flaw: Rules loses data for long names (M1).
- Data visualization: an unknown is drawn as a hatched cell, never as zero; the chart has a legend and direct labels; "5 of 12" is said. Remaining flaw: at 320 and in the running state the newest column is cut without any sign that the plot scrolls (M2).
- Actionability: Replace the secret and Give read access are on the To do cards, a cell opens its repository, the unread state offers a how-to with Check again, the engine-off state offers Try again. No gap found.
- The owner's own words: 8 of 8 asks have an answer; two (graph, rules view) fail only at narrow widths or for long names (M2, M1).

## Layout copy check

Compared with Ledger and Roster in the same state at 1280 (cmp-ledger.png, cmp-roster.png).
- Chart left, totals right: not in Grid (counts in a row on top, the chart under the grid). Roster has the list left and the chart right with four tiles above; Ledger has a bar inside each row. Not copied.
- Open-leak rows: Grid uses two cards in a two-column list; Ledger one "Open now" table of rows; Roster folds the leak into the repository row. Different. The two actions and their words come from shared parts by design.
- Repository chips: Grid puts a tag under each column head; Roster puts it beside the name; Ledger has none. Different.
- Older round: the coverage matrix with a merged hatched column is in neither other direction and is from round 13 (git log of docs/look/grid). Round 27 only changed chart widths, the period line and the Repositories row at 390. No layout idea looks copied across directions or kept from an older round.

## Skeptic

I tried to disprove each finding on a fresh page load.
- M1: re-ran with names of 52 and 100 characters on separate contexts; both overflow in Rules only (Home and Repositories show 0 overflowing elements). Disproof tried: maybe the name is clipped on purpose with an ellipsis; it is not, the tag has no ellipsis and its count is the part cut. Another disproof: names above 100 characters cannot exist on the host; 100 is the limit, and 52 already fails. Holds. Counted medium, not high: the leak is also named in To do and Home, which wrap correctly.
- M2: re-measured at 320 and 390 on fresh contexts. At 390 in the full state it is fine (5 of 5), so I did not report it; at 320 4 of 5 show, in the running state at 390 5 of 6 show. Disproof tried: the plot does scroll (scrollWidth 316 against 276, 385 against 346), so the data is reachable; but the cut is on the newest column and nothing signals it. Held at medium because the reach exists and the To do cards name the same leak.
- Earlier guess that the 26 text overlaps in the first sweep were faults: they came from text inside closed disclosures; the second probe that skips hidden text found 0 in 16 screens. Dropped.
- One thing I expected and did not find: a count that differs between the icon, the pill, the panel and the Home verdict. All 9 states agree.

## Native Mac window and menu bar extra

Lane not run as a lane: the design runbook has no lane for a native window, and this is an HTML mock. Checked by hand against Apple's Human Interface Guidelines for a menu bar extra and a window, on the mock only:
- The panel hangs under the status item and stays inside the screen at 1280 and 390 (menu-full-390.png).
- The icon changes shape with state (triangle, shield, question) so colour is not the only sign, and carries the number of open leaks; the number matches the pill and the verdict in all 9 states.
- The panel offers the status, the newest leak, "Check all now" and "Open Spillproof": a glance and a door, as the guidelines ask of an extra. The line "and 1 more in the window" does not say that the second leak is the unconfirmed one (low).
- The tabs are a segmented control in the title bar, allowed. The drawn frame and menu bar are right for a mock; the build must use the system frame and system menu bar.
- Not checkable here: dark mode follow, full keyboard access to the extra, window restore, VoiceOver, system Reduce Motion. Listed as not run.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake | pass | intake card above |
| P1 capture | pass: 108 screens, 0 errors, 0 overflow, 0 small targets | sweep.json, sweep.log |
| P2 taste | pass | full-home-1280-light.png |
| P2 data truth | pass; L2 and L5 low | numbers table, flows.log |
| P2 states (9) | pass: each state says one plain sentence; unread carries an action; running keeps the last grid and says so | sweep.json |
| P2 interaction and access | pass: 31 tab stops, each with a 2 px ring; Check all now then Stop works; a cell opens its repository; the grid scroller has a name, role and tab stop | flows.log KEYS, CHECK-click, AFTER-STOP, CELL-open; probe5.log SCROLLERS |
| P2 responsive | finding M1, M2 | name-n100-rules-390.png, chart-full-320.png |
| P2 motion, forced colours, no script, 200 percent | pass: 0 running infinite animations with reduced motion, no overflow at 390 and 1280; no-script sentence; 320 wide at 200 percent scrollWidth 320 in 3 views | flows.log REDUCED, NOSCRIPT, ZOOM320 |
| P2 contrast | pass: 0 failures in 108 screens (text only; bars and hatch not measured) | sweep.log |
| P2 copy | pass; L5 low | sweep.json |
| P2 design system | pass: shared tokens, one ring | style.css |
| P2 landing story, 3D, canvas | does not fit: no such surface | none |
| P2 workflow (write steps) | not run: write (Check all now answers a sample; 0 non-GET requests) | flows.log |
| Native Mac window and menu bar extra | not run: the design runbook has no lane for a native window; hand check against Apple's guidelines above | menu-*.png |
| P3 judge | pass: 2 medium, 6 low, none above medium; separate pass from the capture | this file |
| P4 skeptic | pass: both re-run on fresh loads, one false alarm dropped | skeptic section |
| P5 improve | pass, fixes named: M1 let the tag wrap or ellipsize in Rules like the other views; M2 lower the column minimum at 320 or show a fade or arrow on the plot edge and make the plot a named, focusable region as the grid is. No redesign drawn: a review run | table above |
| P6 verify | pass: served page opened at 127.0.0.1:8911 | pictures |
| P7 report | pass | this file |
| A1 five-second | pass | full-home-1280-light.png |
| A2 can I rest | pass | same |
| A3 anything red | pass: icon, pill, verdict and panel agree | flows.log MENU |
| A4 distant read | pass: verdict 28 px | same |
| A5 reconcile | pass: period under the counts, "5 of 12" said | numbers table |
| A6 lying signal | pass; L5 low | sweep.json |
| A7 stranger explainer | pass: caption under the grid | same |
| A8 trace the logic | pass | numbers table |
| A9 first-time visitor | pass (read part) | sweep.json |
| A10 expert in a hurry | pass: 31 tab stops, Check all now reachable in 17 | flows.log KEYS |
| A11 hostile network | pass: engine off says one sentence and Try again | offline-home-390-light.png |
| A12 10x and 0x | finding M1 (long names in Rules); 0x pass (empty, norecord); 10x of repositories not run: samples hold 5 | name-*.png |
| A13 tab away | does not fit: the sample has no clock | none |
| A14 refresh | pass: query keys keep state, view and repository | flows.log |
| A15 double click, back, deep link | pass for deep link; low L4 for Back | flows.log |
| A16 wrong order | not run: write | none |
| A17 pre-mortem | pass: no bad decision found from the read | full-home-1280-light.png |
| A18 remove one | pass: nothing found that can go without loss | none |
| A19 cheap or expensive | finding M1, M2 at narrow widths; 1280 pass | chart-full-320.png |
| A20 error-looking layout | finding M2 (cut "Ch" and "4:0"), M1 | chart-running-390.png |
| A21 different concept | pass: a checks by repository matrix is not a list, a log or a table of repositories | cmp-ledger.png, cmp-roster.png |
| A22 who calls whom | does not fit: no system diagram | none |
| A23 code or AI | does not fit: no model part is shown | none |
| A24 self-diagnosis | pass: engine off offers Try again; an unread repository offers a how-to | flows.log UNREAD-HOWTO |
| A25 honest to what is built | pass: grid and chart draw contract numbers; running "0 of 5" is a mock (L3) | flows.log |
| A26 two layers | does not fit: the three views are tabs of one window, no flat and 3D | none |
| A27 adversarial text | pass for the read part: names pass through esc() in view.mjs and long names render as text | view.mjs, flow-long-home-390.png |
| A28 reduced everything | pass for reduced motion, forced colours, no script; print not run: not asked | flows.log |
| A29 bar page | does not fit: not a tool page of another product | none |
| A30 old way | pass: native details and a table with scope headers; the hand-built tab bar is fine for a mock | view.mjs |

Gate: FAIL (0 blocker, 0 high, 2 medium open)
