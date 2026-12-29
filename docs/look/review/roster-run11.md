Gate: FAIL (0 blocker, 0 high, 3 medium open)

# Roster, design review run 11

Report: Roster direction of the Spillproof look (`docs/look/roster`), FULL review by one independent reviewer, December 29, 2026, inside a 12 minute box. Read only: nothing under `docs/look` was changed. Pictures and probe output: `.review/run11-roster/` (not committed).

Method: one headless Chromium (playwright), one page at a time, closed at the end. Probe matrix: 9 states x 3 views x 1280 and 390 x light and dark = 108 pages, each with a DOM probe (page overflow, elements past the edge, targets under 24 px, text under 12 px, h1 count) in `matrix.json`. Pictures were looked at for Full (1280 light, 390 dark and scrolled), Empty (1280 light), Leak open (390 light), and Grid and Ledger Home at 1280 for comparison. Repositories and Rules views, the other states, the menu panel (menu=1) and dark pictures beyond Full were probed but not looked at. Lanes, judge and skeptic ran in this one session; no helper was called.

## Findings

| ID | Severity | Finding | Evidence |
|---|---|---|---|
| M1 | medium | Home states no answer. It opens with four count tiles; "2 leaks are open" is only in the small toolbar pill. Grid and Ledger both print it as a headline. Empty, No record and Engine off have no h1 at all (run 10 L8, still open). | `full-home-1280-light.png`, `matrix.json` h1 = 0 |
| M2 | medium | Copy contradicts the rows: "5 of 5 repositories checked" sits beside sample-kit "Not checked yet" (Full, Check runs). | `full-home-1280-light.png` |
| M3 | medium | sample-site is "Cannot read" yet also shows an open leak line "File to keep private open 2 h" in red; "2 leaks found" counts it. Grid says nothing is known about an unreadable repository. Two stories in one row. | `full-home-1280-light.png`, `grid-home-1280.png` |

No page overflows sideways at 1280 or 390 in any state, view or theme; no target under 24 px; no text under 12 px. The only element past the edge at 390 is the how-to box in Full and Check runs (right edge 439 px), which is in the inspector off the visible window; not confirmed as a fault.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake and job | pass | job: show whether a leak is open and what to do, and what was checked |
| P1 capture, 9 states x 3 views x 2 widths x 2 themes | pass (probe on all 108; pictures of a subset) | `matrix.json`, `*.png` |
| P2 layout and responsive lane | pass | `matrix.json`, `full-home-390-scrolled.png` |
| P2 contrast and dark theme lane | pass on pictures seen; probe contrast not run | `full-home-390-dark.png` |
| P2 targets and text size lane | pass | `matrix.json` |
| P2 copy and count lane | fail (M2, M3) | `full-home-1280-light.png` |
| P2 product and outcome lane (read only) | fail (M1) | `full-home-1280-light.png` |
| P2 native Mac window lane (NW01 to NW13) | not run: no Swift app here, this is an HTML mock; NW09 key state needs a person | none |
| A1 to A30 attacks that fit (overflow, narrow width, dark, empty, long data, offline, one repo unreadable, counts agree) | pass except counts (M2, M3) | `matrix.json` |
| A attacks on keyboard order, focus, menu panel, click outside, 200 percent text | not run: time box | none |
| P3 judge | done: 3 medium | this table |
| P4 skeptic | done: M1 kept (answer is missing, not just small); M3 kept; one candidate dropped (how-to box edge, off screen) | this table |
| P5 improve | not run: report only, no file under docs/look may change | none |
| P6 verify, P7 report | pass | this file |

Run 10 findings not rechecked this run (time box): chart weak spots R1 and R2 no longer apply, the page now has a check log table instead of a chart; the "6 of 12 vs 5 drawn" count now reads "5 of 12 checks shown. The totals count all of them." and is consistent.

COUNTS {"blocker":0,"high":0,"medium":3,"unanswered":0}
