Gate: FAIL
Counts: blocker 0, high 2, medium 4, unanswered 0

Reviewer did not draw this page. No code edited. Shots in /tmp/rev-digest/. Note: first parallel capture of full-light caught the loading text; retaken with a 1.5 s wait.

## Run table

| Phase | Result | Evidence |
|---|---|---|
| P0 Intake | pass | task text read |
| P1 Capture | pass | /tmp/rev-digest/*.png: 9 states light, 3 dark, 3 phone, 2 menu, repos, rules |
| P2 Lanes | partial | visual, state, responsive, data-viz by eye; keyboard, forced colours, print not run |
| P3 Judge | pass | findings below |
| P4 Skeptic | pass | A1-A30 below |
| P5 Improve | not run: reviewer must not edit code |
| P6 Verify | not run: no fix made |
| P7 Report | pass | this file |
| Lane: native Mac window (Apple Human Interface Guidelines) | not run (no runbook lane) | Judged by eye: title bar, traffic lights, segmented control, menu bar extra, popover all read native. |

| Attack | Result | Evidence |
|---|---|---|
| A1 | pass | d-full-light.png: headline plus leak rows say what the page is for |
| A2 | pass | d-clear / d-thin: green pill, 'No leak is open.' |
| A3 | pass | menu-leak.png, d-leak-light.png: one headline, one place for open leaks |
| A4 | pass | big headline readable at distance; chart value labels small (see M3) |
| A5 | fail, finding H2 | d-full-light.png vs contract/samples/runs/full.json |
| A6 | pass | no always-on indicator seen |
| A7 | pass | figures labelled in words |
| A8 | does not fit | no decision logic on this page |
| A9 | not run: write (read-only part: tabs reach repos and rules) | repos.png, rules.png |
| A10 | not run: no keyboard or bulk path in a static look page | - |
| A11 | pass | d-offline-light.png: plain banner and Try again |
| A12 | not run: only contract samples, no 10x data; zero data seen | d-empty-light.png |
| A13 | does not fit | static look page |
| A14 | not run: write/reload state | - |
| A15 | not run: write | - |
| A16 | not run: write | - |
| A17 | fail, finding H2 | 12 checks run beside 5 bars could drive a wrong reading |
| A18 | pass | every element carries a number or a state |
| A19 | pass | edges and type read as native |
| A20 | fail, finding M2 | d-thin-light.png, d-leak-light.png, d-full-light.png right third |
| A21 | fail, finding H1 | ledger.png vs d-leak-light.png |
| A22 | does not fit | not a system diagram |
| A23 | does not fit | no model in this page |
| A24 | does not fit | look page |
| A25 | pass | shows only fields in samples |
| A26 | does not fit | one view language (window plus menu panel agree: menu-leak.png) |
| A27 | not run: samples only, repo names escaped by esc() in view.mjs (read) | view.mjs |
| A28 | not run: reduced motion, forced colours, print not driven in 12 minutes | - |
| A29 | does not fit | not a tool page |
| A30 | pass | native-looking controls, no old-way widget |

## What the owner asked for, checked
- History chart: present, readable, legend present (Clear, Stopped, Failed, Leaks found, Checking), shape plus colour, labelled values, light and dark. d-full-light.png, d-full-dark.png, d-running-light.png.
- Three figures (checks run, leaks found, repositories watched) and spill state (headline, pill, menu bar icon): present in every state.
- Repository view and rules view: present (repos.png, rules.png).
- Menu bar panel (menu-leak.png, menu-full-dark.png): repository name sits above its text with a clear gap, no grey box, no bullet, icon has clear space from title. Pass.
- Leak row on Home (d-leak-light.png): spacing even, no stray full stop after the age. Pass.
- Phone width: m-full.png, m-leak.png: stacks cleanly, figures wrap to two lines (third figure drops alone), chart still readable. Pass with M4.
- States: full, thin, empty, clear, leak, norecord, unread, offline, running all render; none broken.

## Findings

### H1 high: layout is the Ledger concept again
Evidence: ledger.png, ledger/view.mjs vs digest/view.mjs, d-leak-light.png. Both are one headline, the open items, one time chart of finds per check, then a log of checks. Digest adds three figures and sentences in place of tags, but the spine (time, chart, log) is the same, and the chart component is shared with Board and Ring. See earlier-round answer.
Fix: give Digest a structure a Ledger user would not recognise (for example the day sentences are the page and the chart folds into the headline as a small strip), or merge it with Ledger and drop one.

### H2 high: numbers do not reconcile on Home
Evidence: d-full-light.png. Figures say 12 checks run and 5 leaks found over Dec 13 to Dec 20, the chart shows 5 finished bars (2 finds in total), the log shows the same 6 runs. Contract runs/full.json is paged (6 of 12) and status totals are 12 and 5; the page never says the chart is partial. A reader adds bars (2) and gets a different total than the figure (5). Also "5 leaks found" beside "2 leaks open" is not explained.
Fix: add a line "Showing the latest 6 of 12 checks" under the chart title (page.total and page.size are in the sample), and label the figure "leaks found, Dec 13 to Dec 20".

### M1 medium: duplicated sentences on Repositories
Evidence: repos.png. "Not checked yet. Not checked yet." and "Cannot read. Cannot read." Tag and text say the same thing twice; looks like a bug.
Fix: when the state tag already says it, drop the last-check and finds clauses, or show one.

### M2 medium: empty space and a collapsed chart on thin states
Evidence: d-thin-light.png, d-unread-light.png: about 120 px of blank chart area above one or two tiny bars; d-leak-light.png: one bar in 700 px. All states: right third of a 1400 px window is empty (content capped at 760 px).
Fix: scale chart height to the data (short chart when max is 0 or 1), centre or widen the column.

### M3 medium: headline and figures nearly touch in no-leak states
Evidence: d-thin-light.png, d-clear-light.png: "No leak is open." sits about 8 px above the figures; in leak states the gap is 24 px. Inconsistent rhythm.
Fix: give the lede block the same bottom margin when no open list is shown.

### M4 medium: phone width figures
Evidence: m-full.png, m-leak.png: the third figure wraps alone onto a second line, leaving a ragged block; the open-leak row text wraps to three lines ("Private address, open 10 / min").
Fix: three equal columns at small size with smaller numerals, and keep "open 10 min" unbroken.

### Low (not counted)
- Running state: title bar is 4 px shorter than other states (d-running-light.png) so tabs shift on switching.
- Full state clips mid-row at the window bottom; fine as scroll, but no fade or scrollbar cue.

## Earlier-round answer
Yes, in part. Digest repeats Ledger's layout: headline, open leaks, time chart of finds per check, log of checks. Ledger (ledger.png) is the same shape with outcome tags under the bars; Digest only swaps tags for sentences and adds a figures row. Not copied from Roster (sidebar of repositories) or Gauge (menu bar first, cell per repository).
