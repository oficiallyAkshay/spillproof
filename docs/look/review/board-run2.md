Gate: FAIL
Counts: blocker 0, high 2, medium 5, unanswered 1

Reviewer: independent, 12 minute budget, read-only. Shots in /tmp/rev-board/ (d-<state>-<theme>.png at 1400x900, m-<state>.png at 390x900, d/m-repos, d/m-rules, menu-light/dark). Page: docs/look/board/index.html with shared/parts.mjs, shared/data.mjs, board/view.mjs, board/style.css.

## Run table

| Item | Result | Evidence |
|---|---|---|
| P0 Intake | pass | page, keys and owner asks read from the brief |
| P1 Capture | pass (partial) | 9 states x light/dark desktop, 9 states phone, repos and rules both widths, menu bar panel; JS-off, print, forced colours not captured |
| P2 Lanes | partial: layout, spacing, colour, data-vis, state lanes run by eye; no scripted probes | shots above |
| P3 Judge | pass | findings below |
| P4 Skeptic | pass | F1 and F2 came from adding up the page |
| P5 Improve | not run: reviewer may not edit code | n/a |
| P6 Verify | not run: nothing was changed | n/a |
| P7 Report | pass | this file |
| Native Mac window lane | not run (no runbook lane); judged against Apple HIG by eye: traffic lights, segmented control, menu bar extra, system accent on the primary button and light/dark all follow the HIG. Gaps: no sidebar or toolbar structure, window resizes to its content on Repositories and Rules | d-repos-light.png, menu-light.png |

Attack questions (A#: result, evidence)
- A1 pass: the headline plus the three figures say what the page is for. d-full-light.png
- A2 pass: one glance gives the verdict in colour and words. d-full-light.png
- A3 pass: the Leaking column is first, and the menu bar panel lists the open ones. menu-light.png
- A4 pass: the 28px verdict reads from a distance, and a card click goes to the repository.
- A5 FAIL: see F1. d-full-light.png
- A6 pass: no lying indicator found. Shapes and words follow the state.
- A7 pass: the figures and column names are plain.
- A8 does not fit: no decision logic is shown on this page.
- A9 pass (read-only part): Home, Repositories and Rules are reachable and clear.
- A10 not run: keyboard and bulk paths need interaction.
- A11 pass: offline shows the engine banner and Try again. d-offline-light.png
- A12 pass with F3: zero data (d-empty-light.png, d-norecord-light.png) is handled. Ten times the data was not tested.
- A13 not run: no time passes in a static sample.
- A14 not run: write step.
- A15 not run: write step.
- A16 not run: write step.
- A17 pass: the pre-mortem is F1. A reader may think 2 finds of 5 were charted.
- A18 pass: the "Not checked yet" repeat in Repositories (F5) is the one removable item.
- A19 pass: edges and type are modest, nothing reads cheap.
- A20 FAIL: see F3 and F4. d-full-light.png, d-repos-light.png
- A21 pass: see the earlier-round answer.
- A22 does not fit: not a system diagram.
- A23 does not fit: no model-made parts.
- A24 pass: the page offers Check all now and "Try again".
- A25 pass: every figure comes from the contract samples.
- A26 does not fit: there is a single layout.
- A27 pass: view.mjs escapes every name through esc().
- A28 not run: reduced motion, forced colours and print not captured.
- A29 does not fit: not a tool page.
- A30 pass: native controls and system fonts.

## Findings

F1 HIGH, number truth, A5. Home, full state: the chart title says "Dec 13 to Dec 20", but the bars start on Dec 16 and number 5, while the first figure says "12 checks run". The bars add up to 2 finds while the second figure says "5 leaks found". The reader cannot tell why 5 bars do not make 12 checks, or 2 finds do not make 5. The chart shows only the runs the sample lists, and the totals cover more. Fix: show the range that is actually drawn ("last 5 checks"), or add a line "showing the latest 5 of 12"; make the finds caption say what 5 counts. Evidence: d-full-light.png, d-running-light.png.

F2 HIGH, no clipped text but cramped and colliding tables, A20. Repositories and Rules tables have no column gaps. In Rules the description runs straight into "None in the repositories read" (d-rules-dark.png). In Repositories "Not checked yet" appears twice side by side with no gap (d-repos-light.png). On the phone the rule columns are 4 to 6 lines tall and the repo names break mid-word ("sample-/lib") (m-rules.png, m-repos.png). Fix: add column padding, a fixed first column, and let names wrap only at hyphens; stack the rule description under the name on narrow widths.

F3 MEDIUM, empty space. The chart plots only a few columns at the left; the right 40 to 70 percent is empty and in the thin/clear/unread states the chart is one or two small bars floating under a blank band (d-thin-light.png, d-unread-light.png). Fix: size the plot to the number of runs (wider bars, or a narrower figure), or put the legend and a note in the free area.

F4 MEDIUM, empty window. Repositories and Rules content fills a quarter of the window and the window shrinks to fit, so the window height jumps between tabs (d-repos-light.png). Fix: set a minimum window height, as a real Mac window keeps its size.

F5 MEDIUM, repeated text. "Not checked yet" is the state tag, the Last check cell and the Finds cell for sample-kit (d-repos-light.png). Fix: show an en dash in the two data cells.

F6 MEDIUM, phone. The window header wraps: the status pill and Check all now drop to a second line under the tabs, and the three figures wrap 2 plus 1 with an orphan "5 repositories watched" (m-full.png). Fix: make the figures a three column grid with short labels, and keep the pill and button on the tab row or stack them cleanly.

F7 MEDIUM, bottom padding. In clear and dark the last line ("Last check ... nothing found") sits about 10px from the window edge, tighter than the 22px used elsewhere (d-clear-dark.png). Fix: add bottom padding to .pad.

Passes: the history chart is present, with a legend; outcomes are told apart by shape, word and fill (hatched stopped/failed, triangle leak, tick clear), so it is not colour-only. Menu bar panel is clear and lists repositories that need attention. Dark and light are both legible. All nine states render without clipped or broken content.

## Earlier round

Copied from an earlier round: no for the Home layout. Cards grouped into state columns (Leaking, Needs a look, Not checked, Clear) with a strip chart beneath is not in ledger (one chart as spine), roster (sidebar of repositories), gauge (menu bar cells) or the other new directions. Partly yes for Repositories and Rules: they are the same plain table as in ledger/view.mjs (the functions differ by a few lines only, and the menu panel code differs by 14 diff lines), so those two views are not a distinct direction. Fix: give them a board treatment or accept them as shared.
