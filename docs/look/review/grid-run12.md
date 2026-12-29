Gate: FAIL (0 blocker, 0 high, 1 medium open)
Report: Grid direction of the Spillproof look (docs/look/grid with docs/look/shared), REVIEW, FULL run by an independent reviewer after round 14, finished inside the 12 minute box. Process: the design runbook.

Done: 9 states (full, thin, empty, clear, leak, norecord, unread, running, offline) x 3 views x 2 widths (1280, 390) x 2 themes (light, dark) = 108 screens, 0 console errors, 0 page overflow, 0 targets under 24 px, 0 contrast failures (4.5 text, 3 large), 24 screens with 11 px time labels. Flows: Back, double click on Check all now, cell opens its repository, reload, 40-stop keyboard walk, menu bar panel at 390 with forced colours and reduced motion, no script, 320 px wide with 200 percent root text. Numbers re-read from the page text of the samples.
Round 14 check: the column tag is gone and the cell says "Cannot read" once (fixed as specified); an open leak in an unreadable column now says "The last check could not read it, so the grid cannot show it." (run 11 M2 fixed). Cannot-read is still told six times on Full and on One not read (M1 below). The README no longer says Grid has no chart (run 11 L4 fixed).
Needs you: nothing. The finding is a builder fix.
Decision helper: 0 calls; every determination is the reviewer's own judgment. One headless browser, one page at a time, closed.
Pictures and logs: .review/run12-grid/ (not committed): sweep.json, sweep.log, flows.log, 108 pictures state-view-width-theme.png, flow-menu-390-forced.png, flow-home-390-forced.png, flow-zoom-320.png.

## P0 intake card
1. Surface: dashboard plus tool page (drawn mock of a native window and a menu bar panel).
2. Job: show first whether a leak is open and what to do next, then what is watched and how each check fared (docs/look/README.md). Grid idea: coverage is the spine. CONFIRMED.
3. Who: the owner of the repositories, from the menu bar, then the window.
4. Can I rest (1280, full): yes in 5 s, "2 leaks are open" in red, counts under it, next steps in the first view.
5. System: shared tokens in docs/look/shared/base.css.
6. Pages: one page, three views, panel, nine sample states.
7. Safety: local server, non-GET requests aborted (0 attempted), sample data only.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake | pass | this card |
| P1 capture | pass: 108 screens, 0 errors, 0 overflow | sweep.json, sweep.log |
| P2 taste | pass with L1, L5 | full-home-1280-light.png |
| P2 data truth | pass: run 11 M2 fixed; the sample fault between status and repositories is told on the page | full-home-1280-light.png |
| P2 states (9 states) | pass: empty, no record, engine off each say one plain sentence; running and unread keep the grid | flows.log (TEXT lines) |
| P2 interaction and access | pass (40 tab stops, every one has a ring; cell opens its repository; double click starts one run, "Checking 0 of 5") | flows.log |
| P2 responsive | pass (grid scrolls sideways inside its region at 390, first column sticky) | full-home-390-dark.png |
| P2 motion, forced colours, no script, 200 percent | pass (panel left 8, right 382 at 390; no-script sentence shown; 320 wide at 200 percent: scrollWidth 320) | flow-menu-390-forced.png, flow-zoom-320.png, flows.log |
| P2 copy | M1 (told six times) | flows.log |
| P2 design system | pass (shared tokens, one ring) | style.css |
| P2 landing story, 3D, canvas | does not fit | no such surface |
| P2 workflow (write steps) | not run: write (Check all now answers a sample; 0 non-GET requests left the browser) | flows.log |
| P3 judge | pass: 1 medium, 5 low, none above medium | below |
| P4 skeptic | pass: M1 re-counted on a fresh load of full and of unread; 11 px labels re-read on a second pass of the sweep (two sweeps, same result) | flows.log, sweep.json |
| P5 improve | pass | Directions below |
| P6 verify | pass: served page opened at 127.0.0.1:8731 | pictures |
| P7 report | pass | this file |
| Native Mac window lane (native-mac-windows.md) | not run: HTML mock, no native window; by hand on the mock: NW02, NW03, NW04, NW05, NW06 pass, NW07 and NW12 not applicable, NW01 drawn frame is right for a mock and must be the system frame in the build; NW08, NW09, NW10, NW13 need the running window | full-home-1280-light.png |
| A1 five-second | pass: "2 leaks are open" and the next step | full-home-1280-light.png |
| A2 can I rest | pass | same |
| A3 anything red | pass (red verdict, pill, menu bar count agree on 2) | same |
| A4 distant read | pass | same |
| A5 reconcile | pass: 2 open = To do rows 2; grid finds 1 + 1 = repositories view "2 finds" for sample-api; the sample fault is flagged by the new line | full-repos-1280-light.png |
| A6 lying signal | pass: the grid no longer shows a leak where the To do says there is none without saying so (run 11 M2) | full-home-1280-light.png |
| A7 stranger explainer | pass (caption under the grid) | same |
| A8 trace the logic | pass | same |
| A9 first-time visitor | pass | flows.log |
| A10 expert in a hurry | pass for keyboard; L3 for Back | flows.log |
| A11 hostile network | pass: engine off says one sentence and a Try again | flows.log |
| A12 10x and 0x | pass for 0x (empty, no record); 10x not run: the samples hold 5 repositories | flows.log |
| A13 tab away | does not fit: the sample has no clock | none |
| A14 refresh | pass: reload keeps view and repository | flows.log |
| A15 double click, back, deep link | L3 (view tabs add no history step; Back after Home, Repositories, Rules went to the previous page state=unread); deep link and double click pass | flows.log |
| A16 wrong order | not run: write | none |
| A17 pre-mortem | pass: the open leak in an unreadable column is now stated | full-home-1280-light.png |
| A18 remove one | M1 | flows.log |
| A19 cheap or expensive | pass | pictures |
| A20 error-looking layout | L1 (chart fills 60 percent of its width at 1280); L4 (the new To do sentence floats mid-row at 1280) | full-home-1280-light.png |
| A21 different concept | pass: see Opinion | none |
| A22, A23, A26, A29 | does not fit | no diagram, no model parts, one view, not a tool-page bar |
| A24 self-diagnosis | pass: the page offers Give read access | flows.log |
| A25 honest to what is built | pass | none |
| A27 adversarial text | pass: names go through esc(); long names cut with an ellipsis and a title | view.mjs |
| A28 reduced everything | pass for reduced motion, forced colours, no script; print not run: no print rule exists | flows.log |
| A30 old way | pass | none |

## Findings

M1 (medium, A18 and F-rows story; run 11 M1 only half fixed). Cannot-read is still stated six times on one screen. Full 1280: summary line "1 of them not readable", the new To do line "could not read it", the "Cannot read" heading, "Spillproof cannot read it, so nothing is known about it", the hatched cell "Cannot read", the caption "or cannot be read". One not read at 390: pill "Not every repository read", headline "not every repository was read", summary line, section heading, section sentence, cell, chart label "Clear, 1 not read" (text search count of the phrases: 6 on full, 6 on unread). The round dropped the column tag but added the To do line, so the count did not fall. Repro: ?state=unread&view=home at 390, or ?state=full at 1280. Evidence: flows.log (CANNOT-READ mentions), unread-home-390-light.png, full-home-1280-light.png. Fix class A: keep the section and the cell; drop the summary clause "1 of them not readable" and the section sentence, and let the To do line carry the leak case.

Low:
L1 (A20) at 1280 the chart fills 60 percent of its width in Full and under 15 percent in Leak open (one bar), so the right is empty. leak-home-1280-dark.png.
L2 (F-rows text floor, 12 px) the time labels under the chart bars are 11 px: 24 of 108 screens, 68 elements (selector small). sweep.json.
L3 (A15) the view tabs add no history step, so Back leaves the page. flows.log.
L4 (A20) in Full at 1280 the sentence "The last check could not read it, so the grid cannot show it." sits in the middle of the To do row between the name and the button, not under the name as at 390. full-home-1280-light.png, full-home-390-dark.png.
L5 (F-rows alignment) in the Repositories view the status pills start at a different x in each row (580 to 595 px at 1280), so the column reads ragged. full-repos-1280-light.png.

## Directions (P5)
1. Tell cannot-read once (M1), class A.
2. Put the To do sentence under the repository name, as at 390 (L4), class A.
3. Size the chart plot to its bars (L1) and set the time labels at 12 px (L2), class B.
Recommended: 1 first.

## Opinion
Is Grid clearly different in idea from Ledger and Roster: yes. Grid is a matrix of checks by repository where one glance finds the wrong cell; Ledger is time first and Roster is repositories first. Caveat from run 11 stands: the chart at the bottom is the same one Ledger leads with. What to remove: three of the six cannot-read lines.

COUNTS {"blocker":0,"high":0,"medium":1,"unanswered":0}
