Gate: FAIL
Counts: blocker 0, high 2, medium 5, unanswered 2

# Ring run 2: independent review (by hand, ~12 min, no helpers, no code edited)

Shots in /tmp/rev-ring/: d-<state>.png (1400x900, all nine states), d-full-dark, d-leak-dark, d-repos, d-rules, d-menu, d-menu-run, m-full, m-running, m-leak, m-dark (390 wide). Shots need a 2.5 s wait (page loads samples async).

## Run table
| Item | Result | Evidence |
|---|---|---|
| P0 intake | pass | page, states, queries given in the brief |
| P1 capture | pass (by hand) | all shots above; no harness |
| P2 lanes | partial | visual, states, data lanes run by eye; a11y/contrast, keyboard, reduced-motion not run (time) |
| P3 judge | pass | findings below |
| P4 skeptic | not run (no helper; same session) | |
| P5 improve | not run (review only, no edits) | |
| P6 verify | not run (no edits) | |
| P7 report | pass | this file |
| Native Mac window lane (HIG: menu bar extra, window, sidebar/toolbar) | not run (no runbook lane); judged by eye only: segmented Home/Repositories/Rules in the title bar is a toolbar pattern, menu bar extra is a popover; no sidebar. No blocker seen | d-menu.png |
| A1 | pass: "2 leaks are open" reads at once | d-full.png |
| A2 | pass | d-full, d-clear |
| A3 | pass (strip plus menu bar count) | d-full |
| A4 | pass | d-full |
| A5 | FAIL, see F1 | d-full, d-repos |
| A6 | pass for state chip; see F1 for the ring | d-full |
| A7 | pass | d-full |
| A8 | does not fit (no decision logic shown) | |
| A9 | not run (read only walk of home, repos, rules only) | d-repos, d-rules |
| A10 | not run (keyboard path not tested) | |
| A11 | pass: engine off state is plain with Try again | d-offline.png |
| A12 | partial: thin (1 check) and empty pass; 10x and long names not run | d-thin, d-empty |
| A13 | not run | |
| A14 | not run | |
| A15 | not run | |
| A16 | not run | |
| A17 | see F1 (owner trusts ring, misses sample-site) | |
| A18 | see F5 (legend repeats ring) | d-full |
| A19 | pass: edges and type read finished | d-full, d-full-dark |
| A20 | FAIL, see F6 | d-thin, d-leak-dark |
| A21 | answered below | |
| A22 | does not fit | |
| A23 | does not fit | |
| A24 | not run | |
| A25 | pass: bars, donut, log are drawn from samples | d-full |
| A26 | does not fit (no 3D) | |
| A27 | not run | |
| A28 | not run | |
| A29 | does not fit | |
| A30 | not run | |

Checked and fine: history chart present with title, dated bars, value labels, hatched stopped/failed/checking, and a four-to-five item legend (d-full, d-running). Running state: window and title bar are not cut off, spinner has a normal size, Checking row has a hatched bar and a log row (d-running, d-menu-run). Three headline numbers (checks run, leaks found, repositories watched) are on Home. Repositories and Rules views exist. Dark theme holds contrast (d-leak-dark). Empty, norecord, offline are short and honest.

## Findings
### F1 HIGH. Two answers to "which repositories leak" on one screen (data truth, A5/A17)
Full state: strip lists 2 leaks (sample-api, sample-site); donut legend says "1 with a leak" and "1 not readable"; sample-site card says "Cannot read" while the strip calls it a leak; menu panel says 2 open. Evidence: d-full.png, d-repos.png. Fix: derive leak marks for strip, ring, cards, menu from one source (open_leaks), or mark the disagreeing repository explicitly.

### F2 HIGH. Phone width cuts the chart and hides the ring (390 wide)
Chart is clipped at the right edge (only Dec 16 to 18 plus a sliver of 19 show, no scroll cue); the donut and log are far below inside a clipped window; "2 open" chip and Check all now sit flush under the tab bar, touching the heading. Evidence: m-full.png, m-running.png. Fix: at narrow width stack chart bars to fit (5 bars at ~50 px), put the legend under it, give the chip row 12 px space.

### F3 MEDIUM. Totals do not reconcile to what is drawn
"12 checks run, 5 leaks found" sit over a chart of 5 runs whose finds sum to 2, with the title "Dec 13 to Dec 20". Nothing says the totals cover a longer period. I did not trace each figure to the samples (unanswered). Fix: label the totals period ("all time" or "last 7 days") and say "showing 5 of 12" on the chart.

### F4 MEDIUM. Spinner row is cramped: "Checking 0 of 5" runs straight into the Stop button (no gap) and the toolbar has no room to grow. d-running.png. Fix: 8 px gap, keep the label from wrapping.

### F5 MEDIUM. Menu bar panel repeats the window: same headline, same two leaks and same wording, no actions beyond Stop, no Open window or Check now. d-menu.png, d-menu-run.png. Fix: panel shows count, newest leak, Check now, Open Spillproof only.

### F6 MEDIUM. Stray spacing and empty space
Legend chips touch the "Log of the 5 newest of 12 checks" heading (no gap); in thin and leak states a single bar leaves most of the chart plot empty and the window ends with a plain footer line (d-leak-dark.png, d-thin.png). The right column (donut) ends 150 px above the log, leaving a hole under the legend. Fix: 16 px between legend and next heading; for 1 to 2 runs draw a narrower chart or a one-line note.

### F7 MEDIUM. Log is cut at the window edge in the full state: 5 rows promised ("5 newest"), 3 visible, no scroll cue or fade (d-full.png). Window scrolls (shared/base.css .scroll), but nothing says so. Fix: show a fade or a "2 more" line, or cap the window to fit.

Unanswered: every number traced to contract/samples (done only by eye for full and leak); contrast ratios, keyboard, reduced motion (A10, A28).

## Earlier-round answer
No. The layout is not copied from ledger, roster or gauge. Ring has a leak strip on top, a three-figure row, a bar chart plus a donut with legend, and a log table. Ledger puts one time-chart as spine, gauge puts a verdict plus line chart and stats, roster is repository-led. The open-leak strip rows resemble the earlier "open-leak rows" in kind (a row per leak with repository and action), and the donut legend has a family likeness to repository chips, but the donut as the repository summary and the strip-over-chart-over-log order are new. Caveat: I compared view code and my memory of the earlier shots, not side-by-side shots, so confidence is moderate.
