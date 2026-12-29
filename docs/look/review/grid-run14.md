Gate: FAIL (0 blocker, 0 high, 3 medium open)
Report: Grid direction of the Spillproof look (docs/look/grid with docs/look/shared), REVIEW, FULL run P0 to P7 by an independent reviewer on commit 04d2005 (round 17). Process: the design runbook (section 7.4, headless review), the check library A1 to A30 and the judge and skeptic steps.

Done: 9 states x 3 views x 2 widths (1280, 390) x 2 themes = 108 screens, 0 console errors, 0 page overflow, 0 targets under 24 px, 0 text-contrast failures (probe: computed colour against the nearest solid background, 4.5 for small text, 3 for large), 0 non-GET requests left the browser, 1 h1 on every Home. `node --test test/look.test.mjs`: 14 of 14 pass (test.log). Flows: Check all now then Stop, cell opens its repository, menu bar panel in 9 states x 2 widths, 31-stop keyboard walk, reduced motion with forced colours, no script, 320 wide at 200 percent text, long names (a 205-character name and a 52-character name). Numbers re-read from the page text against contract/samples (status, repositories, runs, report).
All 4 medium findings and 3 low findings of run 13 were re-checked on the served page: 3 fixed (M1, M2, M4 as written), 1 only half fixed (M3), 3 low unchanged. Two new medium findings were found and one old one is now visible (see the table).
Needs you: nothing. The three findings are builder fixes.
Decision helper: 0 calls; every determination is the reviewer's own judgment. One headless Chromium, one page at a time (a second context only for reduced motion, long names and no script, never two pages at once), closed at the end. Server on port 8853, stopped.
Pictures and probes: .review/run14-grid/ (not committed): sweep.mjs, sweep.json, sweep.log, flows.mjs, flows.log, probe2.mjs to probe4.mjs, test.log, 108 pictures state-view-width-theme.png, chart-full-390.png, chart-390-scrolled-max.png, menu-*.png, flow-*.png, cmp-ledger.png, cmp-roster.png.

## P0 intake card
1. Surface: dashboard plus tool page (a drawn mock of a native window and a menu bar panel).
2. Job: show first whether a leak is open and what to do next, then what is watched and how each check fared (docs/look/README.md). Grid idea: coverage is the spine (checks by repository). Source: README, confirmed.
3. Who: the owner of the repositories, from the menu bar, then the window.
4. Five-second read (1280, full): "1 leak is open, 1 not confirmed" in red, three counts, two To do cards each with an action, then the grid.
5. Pages and states: Home, Repositories, Rules; full, thin, empty, clear, leak, norecord, unread, offline, running.

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| M1 | medium | Home chart, 390 wide, states full and running (and any state with 5 or more checks) | The chart columns have a 88 px minimum, so 5 columns need 472 px in a 346 px plot. The plot does not scroll (overflow visible), so the window body itself gets a sideways scroll of 112 px (body 486 wide in 374). At rest only 3 of 5 columns show (Dec 16, 17, 18 and a cut Dec 19); the newest check, Dec 20, the only bar with leaks (2), is out of view and only reached by dragging the whole page sideways, which also moves the To do cards and the grid. In the running state there are 6 columns and 3 show. At 1280 all 5 show. This is the round 17 change for run 13 M4 (labels now wrap, no overlap) but it traded the overlap for a cut chart. | Text and data never hidden at a first-class narrow width; the newest value must be in view (A19, A20; practice default for phone width) | chart-full-390.png; chart-390-scrolled-max.png; flows.log CHART lines (plot 346/472, lastR 494 against window 382, visibleCols 3 of 5, body scroll 112); full-home-390-light.png |
| M2 | medium | Home, all states with runs, 1280 and 390 | Run 13 M3 is fixed in words (the line "Dec 13 to Dec 20. Times in EST." exists and the chart note says "The latest 5 of 12 checks. The figures count all of them.") but the period line is drawn at the very bottom, under the chart and its legend, 850 px below the totals it qualifies (range top 1071 against counts top 219 at 1280; 1505 against 324 at 390, the last line of a 1564 px page). The cause is the style order: the line has the default order 5 and the chart has order 4, so on screen it reads as a footer of the chart, whose own title says "Dec 16 to Dec 20". The page now shows two ranges that differ (Dec 13 to Dec 20 at the foot, Dec 16 to Dec 20 above it), and the three tiles still carry no period beside them. In the page source (and for a screen reader) the line sits after the tiles, so source and picture disagree. Ledger prints the period on the same row as the tiles; Roster in the title of its list. | One window said once and where the numbers are; every number reconciles to one source and one place (A5, A8) | full-home-1280-light.png; flows.log RANGE-POS and RANGE-POS-390; docs/look/grid/style.css line 40 and 63 (order) |
| M3 | medium | Repositories view, 390 wide, every state with a checked repository | The row summary puts "Check began 1 h 30 min ago" into a column about 30 px wide, so the line breaks after every word: "Check / began / 1 / h / 30 / min / ago", 7 lines for one fact, and "0 finds" floats at the middle of that stack. Every checked row is 150 px tall instead of 40 px, and the view looks broken. At 1280 the row is one line. Not caused by the last round (the Repositories view was not touched), but not named in run 13. With a long repository name (205 characters, above the 100 character limit of the host) the name overflows the window and pushes the state tag out of view; with a 52 character name the row is correct (flows.log), so that part is low and not counted. | Narrow width is a first-class width; text does not break one word per line (A19, A20) | full-repos-390-light.png; flow-long-repos-390.png; flow-name52-repos-390.png |
| L1 | low | Repositories view, 1280 | Same as run 13 L1: each row is its own grid, so the state tag is at a different x in every row (594, 580, 583, 595, 594); kind of find and next step are behind the closed row. | Aligned columns | flows.log REPOS-ROW-geometry |
| L2 | low | Home, full | The "File to keep private 1" cell is in sample-api, the To do card for it names sample-site. Known fault of the samples (README), not said on the page. | Contract fault listed in README | full-home-1280-light.png |
| L3 | low | Running | "Checking 0 of 5" never moves; mock. | n/a | flow-checking.png |
| L4 | low | Browser Back after a cell click | A cell sets the repository view with replaceState (shell.mjs line 81), so browser Back leaves the page for the earlier address instead of returning to Home. In the real window Back does not exist; the tabs return to Home. Run 13 said Back returns to Home; I could not reproduce that with the browser button. | A15 | flows.log CELL-open and BACK |
| L5 | low | Rules view, 390, 52 character repository name | The count tag after the name ends 1 px past the window edge (383 against 382). | A12 | flows.log (probe4 line) |

Low items are not counted in the gate.

## Run 13 findings, each re-checked on the served page

| Run 13 | Result | Evidence |
|---|---|---|
| M1 unread Home has no action | Fixed. The unread state shows a To do card for sample-site with "Give read access" (opens the how-to "Give Spillproof read access to this repository. Then check again." with Check again). Same at 390, light and dark. | flows.log UNREAD-HOME, UNREAD-HOWTO; unread-home-390-dark.png |
| M2 panel says "2 open", icon 1 | Fixed. Panel head reads "1 leak is open, 1 not confirmed", the icon badge 1, the pill "1 open", the Home verdict the same words; leak state "1 leak is open" in all four places. | flows.log MENU lines |
| M3 no period on tiles and no "5 of 12" | Half fixed: the period and "The latest 5 of 12 checks. The figures count all of them." and the zone (EST) exist; the period is placed at the bottom (finding M2 now). | full-home-1280-light.png |
| M4 chart labels overlap at 390 | The overlap is gone (text probe finds no intersecting boxes with hidden text excluded), but the chart is now cut (finding M1 now). | chart-full-390.png |
| L1, L2, L3 | Unchanged, still low (L1, L2, L3 above). | pictures |

## Owner words (docs/look/README.md and the ticket idea)

| Ask | Where Grid answers | Result |
|---|---|---|
| What is watched | "Repositories watched 5", column heads, Repositories view | pass |
| How often invoked | "Checks 12" and the chart | finding M2 (the period is far from the number); the "5 of 12" note is there |
| How often it found something | "Leaks found 5" and the bars | finding M2; M1 at 390 hides the newest bar |
| How many repositories | tile and view title | pass |
| Current state of any leak per repository | tag under each column head, cell counts, To do, now also for an unread repository | pass |
| Home with history or a graph | "Checks over time" under the grid; beads for 2 checks or fewer | pass at 1280; finding M1 at 390 |
| A repository view | Repositories view | pass at 1280; finding M3 at 390; L1 |
| A rules view | Rules view: seven checks and where each found something | pass |

## Four named questions

- Information design: order is right at 1280 (verdict, counts, last check, To do, grid, chart). The grid is a real second idea. The period line out of place (M2) breaks the one thing that makes the counts readable as rates.
- Data visualization: the grid reads well, an unknown is drawn as a hatched cell and never as zero, the chart has a legend and direct labels, "5 of 12" is said. At 390 the chart hides its newest and most important column (M1).
- Actionability: Replace the secret and Give read access sit on the To do cards, a cell opens its repository, the unread state now has its action. No gap found.
- The owner's own words: 8 of 8 asks have an answer; two (how often invoked, how often found) are only readable with the period at the foot (M2); the history graph is cut at phone width (M1).

## Layout copy check

Compared with Ledger and Roster in the same state (cmp-ledger.png, cmp-roster.png).
- Chart left, totals right: not in Grid (counts in a row on top, chart under the grid). Roster has a list on the left and the check chart on the right, with a tile row above; Grid does not.
- Open-leak rows: Grid uses cards in a two-column list; Ledger one list "Open now" with rows; Roster folds the leak into the repository row. Different. The same action button and wording come from the shared parts, by design.
- Repository chips: Grid puts a tag under each column head; Roster puts it next to the name. Different.
- Older round: Grid's coverage matrix with a merged hatched column is in neither other direction and is not a leftover of an older round (git log of docs/look/grid shows it from round 13). No layout idea looks copied across directions.

## Skeptic

I tried to disprove each finding on a fresh page load.
- M1: reloaded at 390 on a fresh context; measured plot 346/472, last column right edge 494 against window 382, the window body scrolls by 112 px; set scrollLeft to the maximum and the Dec 20 column appears (lastL 294 to lastR 382), so the data is reachable only by moving the whole body. Could the chart scroll by itself? overflow-x is visible (style.css line 66 overrides base.css line 150). Holds. Counted as medium, not high: the data exists, the width is a practice default, and the window title bar and the To do cards already name the leak.
- M2: re-measured on two loads at both widths. Holds. Disproof tried: maybe the line is meant as a footnote; but its text says the range of the tiles, run 13 M3 asked for it beside them, and it repeats a range that differs from the chart title.
- M3: re-run with a fresh context at 390 in light and dark, same stack; the same view at 1280 is one line. Holds.
- A first sweep flagged 26 text overlaps; I re-ran with hidden (closed disclosure) text excluded and found 0. Those were false hits; none is reported.
- A first guess that the chart in the running state also hides the "Checking" column: confirmed in flows.log (6 columns, 3 visible); it is the same root cause as M1.
- One thing I expected and did not find: a menu panel count that differs from the window. All 9 states agree.

## Native Mac window and menu bar extra

Lane not run as a lane: the design runbook has no lane for a native window, and this is an HTML mock. Checked by hand against the Human Interface Guidelines for a menu bar extra and a window, on the mock only:
- The panel hangs under the status item and stays inside the screen (948 to 1268 at 1280, 8 to 382 at 390).
- The icon changes shape with state (triangle, shield, question) so colour is not the only sign, and carries the count of open leaks; the count matches the panel and window now.
- The panel offers the status, the newest leak, "Check all now" and "Open Spillproof", in line with a menu bar extra that is a glance and a door.
- The tabs are a segmented control in the title bar, allowed by the guidelines. The drawn frame is right for a mock; the build must use the system frame and system menu bar.
- Not checkable here: Dark mode follow, full keyboard access to the extra, window restore, VoiceOver, Reduce Motion from the system. Listed as not run.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake | pass | intake card above |
| P1 capture | pass: 108 screens, 0 errors, 0 overflow, 0 small targets | sweep.json, sweep.log |
| P2 taste | pass | full-home-1280-light.png |
| P2 data truth | finding M2; L2 | full-home-1280-light.png, flows.log |
| P2 states (9) | pass: each state says one plain sentence; unread now carries an action; running keeps the last grid and says so | sweep.json |
| P2 interaction and access | pass: 31 tab stops in a sensible order, each with a 2 px ring; Check all now then Stop works; a cell opens its repository | flows.log KEYS, CHECK-click, AFTER-STOP, CELL-open |
| P2 responsive | finding M1, M3 | chart-full-390.png, full-repos-390-light.png |
| P2 motion, forced colours, no script, 200 percent | pass: 0 running infinite animations with reduced motion, 390 and 1280 no overflow; no-script sentence; 320 wide at 200 percent scrollWidth 320 in 3 views | flows.log REDUCED, NOSCRIPT, ZOOM320 |
| P2 contrast | pass: probe found 0 failures in 108 screens (text only; chart bars and hatch not measured) | sweep.log |
| P2 copy | pass | sweep.json |
| P2 design system | pass: shared tokens, one ring | style.css |
| P2 landing story, 3D, canvas | does not fit: no such surface | none |
| P2 workflow (write steps) | not run: write (Check all now answers a sample; 0 non-GET requests) | flows.log |
| Native Mac window and menu bar extra | not run: the design runbook has no lane for a native window; hand check against the Human Interface Guidelines in the section above | menu-*.png |
| P3 judge | pass: 3 medium, 5 low, none above medium; separate pass from the capture | this file |
| P4 skeptic | pass: all three re-run on fresh loads, one false alarm dropped | skeptic section |
| P5 improve | pass: fixes are in the findings (M1 let the plot scroll itself or lower the column minimum so 5 columns fit in 346 px; M2 draw the period beside the tiles, same order as the source; M3 let the "Check began" text wrap as a line under the name at 390). No redesign drawn: a review run | table above |
| P6 verify | pass: served page opened at 127.0.0.1:8853 | pictures |
| P7 report | pass | this file |
| A1 five-second | pass | full-home-1280-light.png |
| A2 can I rest | pass | same |
| A3 anything red | pass: icon, pill, verdict and panel agree | flows.log MENU |
| A4 distant read | pass: verdict 28 px | same |
| A5 reconcile | finding M2 | full-home-1280-light.png |
| A6 lying signal | pass: unreadable columns never say clear; "None in the repositories read" when one is unread | sweep.json |
| A7 stranger explainer | pass: caption under the grid | same |
| A8 trace the logic | finding M2 | same |
| A9 first-time visitor | pass (read part) | sweep.json |
| A10 expert in a hurry | pass: tab order and a 2 px ring; Check all now reachable in 17 stops | flows.log KEYS |
| A11 hostile network | pass: engine off says one sentence and Try again | offline-home-1280-light.png |
| A12 10x and 0x | 0x pass (empty, norecord); long name: low L5 and part of M3; 10x not run: samples hold 5 repositories | flow-long-*.png |
| A13 tab away | does not fit: the sample has no clock | none |
| A14 refresh | pass: query keys keep state, view and repository | flows.log |
| A15 double click, back, deep link | pass for deep link; low L4 for Back | flows.log |
| A16 wrong order | not run: write | none |
| A17 pre-mortem | pass: the one bad decision found is reading "5 leaks" as a rate without the period (M2) | full-home-1280-light.png |
| A18 remove one | pass: nothing found that can go without loss | none |
| A19 cheap or expensive | finding M1, M3 at 390; 1280 pass | chart-full-390.png, full-repos-390-light.png |
| A20 error-looking layout | finding M1, M3 (a cut chart and a one-word-a-line row look like errors) | same |
| A21 different concept | pass: a checks by repository matrix is not a list, a log or a gauge | cmp-ledger.png, cmp-roster.png |
| A22 who calls whom | does not fit: no system diagram | none |
| A23 code or AI | does not fit: no model part is shown | none |
| A24 self-diagnosis | pass: the check engine off state offers Try again; an unread repository offers a how-to, a fix only the owner can do | sweep.json |
| A25 honest to what is built | pass: the grid and chart draw contract numbers; running "0 of 5" is a mock (L3) | flows.log |
| A26 two layers | does not fit: the three views are tabs of one window, no flat and 3D | none |
| A27 adversarial text | pass for the read part: names pass through esc() in the page source and long names render as text | view.mjs, flow-long-home-390.png |
| A28 reduced everything | pass for reduced motion, forced colours, no script; print not run: not asked | flows.log |
| A29 bar page | does not fit: not a tool page of another product | none |
| A30 old way | pass: native details and a table with scope headers; a tab bar built by hand is fine for a mock, the build uses the system control | view.mjs |

Gate: FAIL (0 blocker, 0 high, 3 medium open)
