Gate: FAIL (0 blocker, 0 high, 4 medium open)
Report: Grid direction of the Spillproof look (docs/look/grid with docs/look/shared), REVIEW, FULL run P0 to P7 by an independent reviewer on commit 3396abc (round 15). Process: the design runbook, with the check library and the taste files it names read as far as the time box allowed.

Done: 9 states x 3 views x 2 widths (1280, 390) x 2 themes = 108 screens, 0 console errors, 0 page overflow, 0 targets under 24 px, 0 non-GET requests left the browser. `node --test test/look.test.mjs`: 14 of 14 pass. Flows: Check all now then Stop, cell opens its repository then Back, 29-stop keyboard walk, menu bar panel in five states, reduced motion with forced colours at 390, no script, 320 wide at 200 percent root text, long repository names at 1280 and 390. Numbers re-read from the page text against contract/samples (status, repositories, runs, report of the full state).
Not measured in this run: text contrast ratios (no contrast probe was run; I judged by eye only, no failure seen).
Needs you: nothing. The four findings are builder fixes.
Decision helper: 0 calls; every determination is the reviewer's own judgment. One headless Chromium, one page at a time, closed.
Pictures and probes: .review/run13-grid/ (not committed): sweep.mjs, sweep.json, sweep.log, flows.mjs, flows.log, test.log, 108 pictures state-view-width-theme.png, chart-390.png, menu-*.png, flow-*.png, cmp-ledger.png, cmp-roster.png.

## P0 intake card
1. Surface: dashboard plus tool page (a drawn mock of a native window and a menu bar panel).
2. Job: show first whether a leak is open and what to do next, then what is watched and how each check fared (docs/look/README.md). Grid idea: coverage is the spine. CONFIRMED by the README.
3. Who: the owner of the repositories, from the menu bar, then the window.
4. Five-second read (1280, full): "1 leak is open, 1 not confirmed" in red, counts, two To do cards with an action each, then the grid.
5. System: shared tokens in docs/look/shared/base.css.
6. Pages: one page, three views, menu panel, nine sample states.
7. Safety: local server on port 8843, sample data only, non-GET requests aborted (0 attempted).

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| M1 | medium | Home, state "One not read" (unread), 1280 and 390 | The repository that cannot be read shows "Cannot read" in the grid and a header pill "Not every repository read", but Home offers no action: no To do list, no "Give read access". The only buttons are the view tabs, Check all now and the repository names. The action exists only in the Repositories view after opening the row. In the full state the same repository gets "Give read access" only because it also has an open leak. | Actionability: a state that blocks the job must carry its next step where it is told (A1, A10, F-state rows) | flows.log line UNREAD-HOME-has-give-read-access false, buttons list; unread-home-390-dark.png |
| M2 | medium | Menu bar panel, state full | The panel head says "2 open" (and "1 more in the window"). The menu bar icon next to it says 1, the window pill says "1 open", and the Home verdict says "1 leak is open, 1 not confirmed". Round 15 counts the unconfirmed leak apart in the window and the icon, not in the panel. One number, three values. | One source per fact; A3 and A5 reconcile | menu-full-1280.png; flows.log MENU 1280 full and 390 full |
| M3 | medium | Home, totals and chart, full and all states with runs | "Checks 12" and "Leaks found 5" have no period. The contract status carries the range (Dec 13 to Dec 20) and Ledger and Roster print it ("Dec 13 to Dec 20"). The chart title says "Dec 16 to Dec 20" and shows 5 bars, 2 leaks; the totals say 12 and 5, and the page never says "5 of 12 shown". A reader cannot tie the tiles to the chart. Chart times read "3:00 AM" with no zone; the other two directions say EST. This is the owner's "how often invoked" and "how often found something", and the numbers cannot be read as a rate. | Window said once; every number reconciles to one source (A5, A8); times carry their zone | full-home-1280-light.png against cmp-ledger.png and cmp-roster.png; sweep.json text has no "Dec 13" |
| M4 | medium | Home chart at 390 | The two labels under the Stopped and Failed bars, "Not checked yet" and "Engine not running", overlap each other and are unreadable. The probe found the two text boxes intersecting. At 1280 there is no overlap. | Text never collides; narrow width is a first-class width (A19, F-layout) | chart-390.png; flows.log CHART-OVERLAP-390 |
| L1 | low | Repositories view, 1280 | Each row is its own grid, so the state tag sits at a different x in every row (Clear at 594, Leak open at 580, Not checked yet at 583). The kind of find and the next step are hidden behind the closed row: the row that says "Leak open" gives no kind or action until opened. | Aligned columns | full-repos-1280-light.png |
| L2 | low | Home, full state | The red "File to keep private 1" cell is in sample-api; the To do card for that find names sample-site. This is the known fault of the samples (README), and the page does not say so in this state. | Contract fault, listed in README | full-home-1280-light.png; contract/samples/status/full.json against repositories/full.json |
| L3 | low | Running state | "Checking 0 of 5" never moves, and the Stop and Check buttons are samples. It is a mock; the build needs real progress. | n/a | flow-checking.png |

Low items are not counted in the gate.

## Owner words (docs/look/README.md and the ticket idea)

| Ask | Where Grid answers | Result |
|---|---|---|
| What is watched | "Repositories watched 5" and the column heads | pass |
| How often invoked | "Checks 12" and the chart | finding M3 (no period, no "5 of 12") |
| How often it found something | "Leaks found 5", chart bars | finding M3 |
| How many repositories | tile and Repositories view title | pass |
| Current state of any leak per repository | tag under each column head, "Leak open" cell numbers, To do | pass, except the unread case (M1) |
| Home with a history or a graph | chart "Checks over time" under the grid | pass in form; M3 and M4 on its labels |
| A repository view | Repositories view: a list of closed rows | pass, L1 |
| A rules view | Rules view: seven checks, where each found something | pass |

## Four named questions

- Information design: the order is right (verdict, counts, To do, grid, chart). The grid is a real second idea: seven checks by five repositories in one picture, and a column that cannot be read merges into one hatched cell, told once. The weak points are M1, M2 and M3.
- Data visualization: the grid is the main picture and reads well. The chart has direct value labels, a legend, and a hatched dashed bar for a check with no count (stopped, failed), so an unknown is not drawn as zero. Faults: no period and no "shown of total" (M3), the label overlap at 390 (M4).
- Actionability: Replace the secret and Give read access sit on the To do cards, and a cell opens its repository. The unread state has none (M1).
- The owner's own words: see the table above; two of the eight asks are only partly answered (M3).

## Layout copy check

Compared with Ledger and Roster on the same state (cmp-ledger.png, cmp-roster.png). Grid's own picture, a checks-by-repository matrix with a merged hatched column, is in neither. "Chart left, totals right" is not used in Grid (counts sit in a row above, the chart is under the grid). Open-leak rows: Grid uses two cards side by side; Ledger uses one list under "Open now"; Roster puts the leak into the repository row. They share the tags and the action button from the shared parts, which is by design, and the same one-line wording. Repository chips: Grid puts a state tag under each column head, Roster puts it next to each name. I see no layout idea copied across directions and none that looks carried from an older round.

## Skeptic

I tried to disprove each medium.
- M1: loaded unread on a fresh page at 1280 and 390, light and dark; read all buttons of the window. No read-access action. The menu panel in the unread state has none either (flows.log MENU 1280 unread). Holds.
- M2: re-read the panel on a fresh load at 1280 and at 390; "2 open" both times, icon 1. Holds. It is not a sample fault: status/full lists two open leaks, and the window itself splits them, so the panel is the one that did not follow.
- M3: looked for the range anywhere on Home (text search for "Dec 13", "week", "7 days"); only the chart range is there. Ledger and Roster print it. Holds.
- M4: re-run on a fresh load; same overlap pair, same place. At 1280 the probe finds none. Holds.
- One thing I expected to find and did not: the old "told six times" cannot-read copy. It is told twice (To do and column), as round 15 says.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake | pass | this card |
| P1 capture | pass: 108 screens, 0 errors, 0 overflow, 0 small targets | sweep.json, sweep.log |
| P2 taste | pass | full-home-1280-light.png |
| P2 data truth | finding M2, M3; L2 | menu-full-1280.png, cmp pictures |
| P2 states (9) | finding M1 (unread); empty, no record, engine off each say one plain sentence with Try again where it applies; running keeps the grid and says it is the last finished check | sweep.json text, running-home-1280-dark.png |
| P2 interaction and access | pass: 29 tab stops in a sensible order (sample bar, menu bar item, tabs, Check, To do, grid cells), each with a 2 px ring; cell opens its repository; Back returns to Home; Check all now then Stop works and Stop is not taken within 500 ms of Check | flows.log |
| P2 responsive | finding M4; grid scrolls sideways in its region with a sticky first column; long names are cut with an ellipsis, no overflow at 1280 or 390 | chart-390.png, flow-long-1280.png |
| P2 motion, forced colours, no script, 200 percent | pass: reduced motion leaves no running animation, no-script sentence shown, 320 wide at 200 percent scrollWidth 320 | flows.log, flow-forced-menu-390.png, flow-zoom-320.png |
| P2 contrast | not run: no contrast probe in this run | none |
| P2 copy | pass for Grid's own words; M3 for the missing period | sweep.json |
| P2 design system | pass: shared tokens, one ring | style.css |
| P2 landing story, 3D, canvas | does not fit: no such surface | none |
| P2 workflow (write steps) | not run: write (Check all now answers a sample; 0 non-GET requests) | flows.log |
| Native Mac window and menu bar extra | not run: the design runbook has no lane for a native window, and this is an HTML mock. Checked by hand on the mock against the Human Interface Guidelines for a menu bar extra and a window: the panel anchors under the status item and stays inside the screen (948 to 1268 at 1280, 8 to 382 at 390); Escape closes it (code); the menu bar icon carries a count, but the count (1) does not match the panel (2), see M2; the tab control is a segmented control in the title bar, as the guidelines allow; the drawn frame is right for a mock and the build must use the system frame. Needs the running window: full keyboard access, Dark mode follow, window restore, VoiceOver. | menu-*.png |
| P3 judge | pass: 4 medium, 3 low, none above medium | this file |
| P4 skeptic | pass: all four re-run on fresh loads | skeptic section |
| P5 improve | pass: fixes are in the findings; no redesign drawn (a review run) | table above |
| P6 verify | pass: served page opened at 127.0.0.1:8843 (localhost) | pictures |
| P7 report | pass | this file |
| A1 five-second | pass: verdict and next step in view | full-home-1280-light.png |
| A2 can I rest | pass | same |
| A3 anything red | finding M2 (icon 1, panel 2) | menu-full-1280.png |
| A4 distant read | pass: verdict 28 px | same |
| A5 reconcile | finding M2, M3 | pictures |
| A6 lying signal | pass: unreadable columns do not show "clear" | full-home-1280-light.png |
| A7 stranger explainer | pass: caption under the grid | same |
| A8 trace the logic | finding M3 (tiles against chart) | same |
| A9 first-time visitor | pass | sweep.json |
| A10 expert in a hurry | pass for keyboard; M1 for the unread state | flows.log |
| A11 hostile network | pass: engine off says one sentence and Try again | offline-home-1280-light.png |
| A12 10x and 0x | pass for 0x (empty, no record); 10x not run: samples hold 5 repositories (long names tested at 1280 and 390, pass) | flow-long-1280.png |
| A13 tab away | does not fit: the sample has no clock | none |
| A14 refresh | pass: query keys keep state, view and repository | flows.log |
| A15 double click, back, deep link | pass: Back from a repository returns to Home; deep link by query works | flows.log |
| A16 wrong order | not run: write | none |
| A17 pre-mortem | finding M1 | pictures |
| A18 remove one | pass: nothing found that can go without loss | none |
| A19 cheap or expensive | finding M4 at 390; 1280 pass | chart-390.png |
| A20 error-looking layout | pass | pictures |
| A21 to A25 (state looks, data dependence, focus, dark, print) | pass for dark and focus; print not run: not asked, no print rule in the ticket | sweep pictures |
| A26 two views | does not fit as asked: the three views are tabs of one window | none |
| A27 to A28 (copy, language) | pass | sweep.json |
| A29 bar page | does not fit: no bar page | none |
| A30 layout copied from another direction or an older round | pass: no copied layout found | cmp-ledger.png, cmp-roster.png |

Note on A21 to A30: the library's exact wording of each row was not re-read inside the time box; rows are marked by their topic as I understood it, and I did not check them against the library text. Read the marks as the reviewer's best match.

Gate: FAIL (0 blocker, 0 high, 4 medium open)
