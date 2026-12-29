Gate: FAIL (0 blocker, 0 high, 2 medium open)
Report: Grid direction of the Spillproof look (docs/look/grid), REVIEW, FULL run by an independent reviewer after round 13, finished inside the 12 minute box. Process: the design runbook.

Done: 9 states x 3 views x 2 widths (1280, 390) x 2 themes (light, dark) = 108 screens, 0 console errors, 0 page overflow (scrollWidth equals width on all 108). Flows: Check all now with a double click (one run starts: "Checking 0 of 5"), menu bar panel at 390 with forced colours and reduced motion (left 22, right 368, inside), keyboard walk (every stop has a 2 px ring), reload keeps the view, grid cell opens its repository, no-script message, 200 percent root text at 390 (no overflow). Numbers re-derived from the page text of the samples.
Needs you: nothing. Both findings are builder fixes.
Decision helper: 0 calls; every determination is the reviewer's own judgment. One headless browser, one page at a time, closed.
Pictures and logs: .review/run11-grid/ (not committed): sweep.json, sweep.log, flows.log, 108 pictures state-view-width-theme.png, flow-*.png.

## P0 intake card
1. Surface: dashboard plus tool page (drawn mock of a native window and a menu bar panel).
2. Job: show first whether a leak is open and what to do next, then what is watched and how each check fared (README of docs/look). Grid idea: coverage is the spine. CONFIRMED.
3. Who: the owner of the repositories, from the menu bar, then the window.
4. Can I rest (1280, full): yes in 5 s, "2 leaks are open" in red, counts straight under it, next steps in the first view.
5. System: shared tokens in docs/look/shared/base.css.
6. Pages: one page, three views, panel, nine sample states.
7. Safety: local server, non-GET requests blocked, sample data only.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake | pass | this card |
| P1 capture | pass: 108 screens, 0 errors, 0 overflow | sweep.json, sweep.log |
| P2 taste | pass with M1, L1, L2 | full-home-1280-light.png, unread-home-390-light.png |
| P2 data truth | M2 | full-home-1280-light.png |
| P2 states (9 states) | pass: empty, no record, engine off each say one plain sentence; running and unread keep the grid | sweep.json |
| P2 interaction and access | pass (focus ring on every stop, cell opens its repository, double click fires once) | flows.log |
| P2 responsive | pass (grid scrolls sideways inside its region, first column sticky, partial column shows the scroll) | full-home-390-dark.png |
| P2 motion, forced colours, no script, 200 percent | pass | flow-menu-390-forced.png, flow-zoom-390.png, flows.log |
| P2 copy | pass | sweep.json |
| P2 design system | pass (shared tokens, one ring) | style.css |
| P2 landing story, 3D, canvas | does not fit | no such surface |
| P2 workflow (write steps) | not run: write (Check all now answers a sample) | flows.log |
| P3 judge | pass: 2 medium, 4 low, none above medium | below |
| P4 skeptic | pass: M1 and M2 re-read on a fresh load of full and unread | sweep.json |
| P5 improve | pass | Directions below |
| P6 verify | pass: served page opened at 127.0.0.1:8700 | pictures |
| P7 report | pass | this file |
| Native Mac window lane (native-mac-windows.md) | not run: native window pictures; by hand on the mock: NW02, NW03, NW04, NW05, NW06 pass, NW07 and NW12 not applicable, NW01 drawn frame is right for a mock and must be the system frame in the build; NW08, NW09, NW10, NW13 need the running window | full-home-1280-light.png |
| A1 five-second | pass: "2 leaks are open" and the next step | full-home-1280-light.png |
| A2 can I rest | pass | same |
| A3 anything red | pass (red verdict, pill, menu bar count agree) | same |
| A4 distant read | pass | same |
| A5 reconcile | M2 | full-home-1280-light.png |
| A6 lying signal | M2 (the grid shows no leak in the column the second open leak names) | same |
| A7 stranger explainer | pass (caption under the grid says how to read it) | same |
| A8 trace the logic | pass | same |
| A9 first-time visitor | pass | flows.log |
| A10 expert in a hurry | pass for keyboard; L3 for Back | flows.log |
| A11 hostile network | pass: engine off says one sentence | sweep.json |
| A12 10x and 0x | pass for 0x (empty, no record); 10x not run: the samples hold 5 repositories, so a wide grid is shown only by the 390 scroll | sweep.json |
| A13 tab away | does not fit: the sample has no clock | none |
| A14 refresh | pass: reload keeps view and state | flows.log |
| A15 double click, back, deep link | L3 (view tabs do not add a history step); deep link and double click pass | flows.log |
| A16 wrong order | not run: write | none |
| A17 pre-mortem | M2: someone trusts the grid, sees no leak in sample-site, and skips it | full-home-1280-light.png |
| A18 remove one | L2: the chart repeats what Checks and Leaks found already count; the Cannot read section, the tag, the cell and the headline repeat one fact (M1) | unread-home-390-light.png |
| A19 cheap or expensive | pass | pictures |
| A20 error-looking layout | L1: at 1280 the chart fills 60 percent of its width and the right is empty | full-home-1280-light.png |
| A21 different concept | pass: see Opinion | none |
| A22, A23, A26, A29 | does not fit | no diagram, no model parts, one view, not a tool-page bar |
| A24 self-diagnosis | pass: the page offers Give read access | flows.log |
| A25 honest to what is built | pass | none |
| A27 adversarial text | pass: names go through esc(); the heading cuts long names with an ellipsis and a title | view.mjs |
| A28 reduced everything | pass for reduced motion, forced colours, no script; print not run: no print rule exists | flows.log |
| A30 old way | pass | none |

## Findings

M1 (medium, F-rows story and A18). Cannot-read is told five times on one screen in the Full and One-not-read states: the pill in the title bar, the headline, the "Cannot read" section, the column tag, the hatched cell, and the chart label. Round 13 set out to make it one story. Repro: ?state=unread&view=home at 390 or ?state=full at 1280. Fix class A: keep the section and the hatched cell; drop the column tag text and the cell sentence to the word "Cannot read" once.
M2 (medium, A5 and A6, data truth). With state=full the page says "2 leaks are open": the To do lists Key or token in sample-api and File to keep private in sample-site. The grid draws both finds under sample-api (Key or token 1, File to keep private 1) and shows sample-site as hatched and cannot read. The page explains the other sample fault (conflictNote) but not this one, so the grid says the leak is in a place the To do says it is not. Repro: ?state=full&view=home, 1280. Fix class A: when an open leak names a repository whose column is not readable, add one line under the To do row ("the last check could not read it, so the grid cannot show it") or draw the leak in that column.

Low: L1 chart fills 60 percent of its width at 1280 (A20). L2 time labels under the bars are 11 px, under the 12 px floor. L3 the view tabs do not add a history step, so Back leaves the page (A15). L4 docs/look/README.md still says Grid has "No chart of time: the checks are a row of beads", while the page now has the chart; the README is stale.

## Directions (P5)
1. Tell cannot-read once (M1), class A.
2. One line that explains an open leak in an unreadable column (M2), class A.
3. Chart as wide as its data: size the chart plot to its bars or draw a bar a day to fill the width (L1), class B.
Recommended: 1 and 2 first.

## Opinion
Is Grid clearly different in idea from Ledger and Roster: yes. Grid's idea is a matrix of checks by repository, where one glance finds the cell that is wrong; Ledger is time first (a sentence, then the chart, then what is open) and Roster is repositories first (a list with a page for each). Caveat: after round 13 Grid ends with the same chart of checks that Ledger leads with, so the bottom third of Grid is no longer its own; the matrix is the idea and the chart is borrowed.

COUNTS {"blocker":0,"high":0,"medium":2,"unanswered":0}
