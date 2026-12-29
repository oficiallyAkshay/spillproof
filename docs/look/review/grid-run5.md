Gate: FAIL. 2 medium open, no blocker or high. Run 4 M1 is fixed: at 1280 the grid starts at y 289 and all 7 check rows are in the first screen, in every state, and still with 10 unreadable repositories. Page order follows the drawn order at both widths in all 144 shots. New this round, both from the redraw that the shared shell now runs when the window crosses 760 px: after a failed read, a resize across 760 px draws the last good state as if it were the new one and removes the "could not read" alert (N1). The same resize closes an open how-to, drops keyboard focus to the page and resets the scroll to the top (N2).
Report: Grid direction of the Spillproof app look, round 5, REVIEW, FULL run of the design runbook (P0 to P7) by one independent reviewer, 3:42 PM EST, Dec 29, 2026. Read only: no page file changed; only this report and the evidence folder were written.

Counts by level (all findings): VISUAL 0, UI 2, UX 3, WORKFLOW 0, PRODUCT 2. Not flagged shallow: the read-only work loop was walked (Tab walk at both widths, resize across 760 px both ways and at 760 and 761, red cell click, how-to in To do, menu panel and Escape, deep link, bogus view, failed read before and after a resize, scripts off, 10x columns, zoom). Cheap-class calls: none made; every class is the reviewer's own judgment.

## Intake (P0)

- Surface: a dashboard or status page with a small workflow (an open leak: what to do, then check again; a repository it cannot read: give read access). It is drawn as a native Mac window with a menu bar item.
- Job, one sentence: let the owner of the watched repositories see at a glance which check found something in which repository, or could not say, and act on each open leak and each unreadable repository. Source: the `docs/look/README.md` direction table ("Coverage is the spine") and the head comment of `grid/view.mjs`. No program document states the job, so it is UNCONFIRMED, as in runs 1 to 4.
- Who: the owner of the repositories, from the menu bar item or the window, a few times a day.
- Can I rest: yes at both widths. The verdict is at y 161 at 1280 and y 265 on phone. Grid at 1280: y 289, 7 of 7 rows in the first screen. First To do action at 1280: y 763, in the first screen; on phone: y 504 of 844.
- System in force: `shared/base.css` tokens and `shared/parts.mjs`. Grid adds `grid/style.css`.
- Pages: one page. Views: Home, Repositories, Rules and the menu bar panel. 9 sample states, light and dark.
- Truth for numbers: `contract/samples` (last change d0f8025).
- Code under review: commit 4779d51 (the run 4 fix). It also changes `shared/shell.mjs`, which every direction mounts.
- Budget: one headless browser, one page at a time, every request outside the local static server blocked, closed at the end of each script.

## Run table

Evidence root: `.review/grid-r5-eval/`. Shots are named `shots/<d|m>-<state>-<view|menu>-<theme>.png` (d = 1280 x 860, m = 390 x 844): 144 shots, 9 states x 4 views x 2 themes x 2 widths. Metrics for every shot: `metrics.json` and `cap.log`. Walk: `interaction.txt` (I1 to I8). Skeptic: `skeptic.log`. Numbers: `numbers.log`. Accessibility tree: `aria-home.txt`. Console errors: `console.log` (empty, 0 errors in 144 loads). Scripts: `cap.mjs`, `walk.mjs`, `skeptic.mjs`.

| Step | Lane or question | Result | Evidence |
|---|---|---|---|
| P0 | Intake | pass, job UNCONFIRMED (no program document gives it) | this report, Intake |
| P1 | Capture | pass: 144 shots, DOM positions, DOM order against drawn order, contrast of every text node, target sizes, Tab walk at both widths, resize across 760 px, failed read with and without a resize, reduced motion, forced colours, print, scripts off, 10x columns and a long accented name, zoom at 320 x 256 with root font at 200 percent | `cap.log`, `metrics.json`, `interaction.txt` |
| P2 | Lane 1 taste and defaults | pass: one accent, system font, no gradient text or glow; merged hatch cells kept | shots/d-full-home-light.png |
| P2 | Lane 2 information and data truth | pass on first load: six numbers re-derived (P4). The resize after a failed read shows numbers of another state: N1, filed under lane 3 | `numbers.log` |
| P2 | Lane 3 states | finding (N1): failed read, then a resize across 760 px, draws the full state's "2 leaks are open" under the pressed "Leak open" chip and removes the alert. finding (L2, carried): while a check runs, the note and the caption say the same thing. Low: when the first load fails, the resize throws "Cannot read properties of undefined (reading 'report')" (alert stays) | `interaction.txt` I3, I3b, s-n1-dark-700.png |
| P2 | Lane 4 interaction | finding (N2): crossing 760 px closes the open how-to and drops focus to the page; with focus on a red cell, focus moves to the sample-api column head. finding (L1, carried): the red File cell opens the sample-api row, which lists the find with no action for it | `interaction.txt` I2, I4 |
| P2 | Lane 5 motion and delight | pass: 0 running animations under reduced motion in the running state (A28) | `interaction.txt` I7 |
| P2 | Lane 6 design-system drift | finding (L5): the redraw on the 760 px crossing lives in `shared/shell.mjs`, so every direction redraws on that crossing, though only Grid draws a different order there. The dead `.skip` rule and the stale head comment stay (carried) | `shared/shell.mjs` line 92, `grid/style.css` line 46 |
| P2 | Lane 7 copy | pass: the caption now says "The open leaks are listed under To do.", which holds at both widths (run 4 L5 closed) | shots/d-full-home-light.png, shots/m-full-home-light.png |
| P2 | Lane 8 landing narrative | not applicable: not a landing page | n/a |
| P2 | Lane 9 3D and canvas | not applicable: no canvas | n/a |
| P2 | Lane 10 access and performance | finding (N2) on resize. On a still window: pass. Tab order matches drawn order at both widths: at 1280 tabs, Check all now, the grid region and its 7 buttons, then To do and Cannot read; at 390 tabs, Check all now, To do (6 stops), then the grid. 0 text pairs under 4.5 to 1 (3 to 1 for large text) in 144 shots. 0 targets under 24 px. Escape closes the menu panel. Zoom: 0 page overflow at 320 x 256 with root font at 200 percent. Accessibility-tree check (`aria-home.txt`): grid region named, table rows and column heads read in order; limits: no live-region announcements, no screen reader speech | `interaction.txt` I1, I4, I6, I8 |
| P2 | Lane 11 workflow | pass: the first action is in the first screen at both widths in every state with To do; the unreadable repository names its fix | `metrics.json` |
| P2 | Lane 12 responsive (practice defaults) | pass at fixed widths: 0 page overflow in 144 of 144 shots; the swap is exact at the breakpoint (761: grid first, 760: To do first, in DOM and drawn order). The resize itself: N2 | `interaction.txt` I2 |
| P2 | Lane 13 | merged into A1 to A30 below | n/a |
| P2 | Lane 14 product, outcome, workflow (read only) | finding (L1, carried; N1 as a trust fault); write steps not run: write | Lane 14 |
| P3 | Judge | pass: findings merged by fix, each with a rule, evidence and a probe | Findings |
| P4 | Skeptic | pass: N1, N2 and the M1 fix re-run on two fresh loads in dark theme at 1280 and 1440, the same both times; six numbers re-derived | `skeptic.log`, `numbers.log` |
| P5 | Improve | not run: the brief makes the reviewer read only | n/a |
| P6 | Verify | not run: this run changed nothing. The run 4 fixes are verified in "Run 4 findings, checked" | n/a |
| P7 | Report | pass | this file |
| Native | Native Mac window lane | not run: the design runbook has no lane for a native Mac window | n/a |
| A1 | Five-second test | pass: at 1280 in the full state the verdict, the report line and the grid head are in the top third; all 7 rows by y 656 | shots/d-full-home-light.png |
| A2 | Can I rest | pass on load: verdict colour, words, pill and menu bar mark agree in all 9 states. Fails after a failed read plus resize (N1) | shots/d-clear-home-light.png, s-n1-dark-700.png |
| A3 | Is anything red | finding (L1): the red File cell in sample-api leads to a row with no action for that find | `interaction.txt` I4 |
| A4 | Distant read, then click in | pass with L1: both red cells open sample-api in Repositories | i-cell-click.png |
| A5 | Reconcile | pass: answered in lane 2 | `numbers.log` |
| A6 | Lying signal | finding (N1): the pressed chip and the address say Leak open while the page draws the full state and no alert | s-n1-dark-700.png |
| A7 | Stranger explainer | pass: the caption that says what a cell counts reads in full at both widths | shots/m-full-home-light.png |
| A8 | Trace the logic | not applicable: no decision logic on the page | n/a |
| A9 | First-time visitor (read only) | pass: the To do how-to opens in place with its sentence and Check again | i-resize-before.png |
| A10 | Expert in a hurry | pass on a still window: at 1280 Tab reaches the first red cell in 8 stops after the tabs | `interaction.txt` I1 |
| A11 | Hostile network | finding (N1): the failed-read note is right until the window crosses 760 px. Engine off says so | i-failed-before.png, i-failed-after-resize.png |
| A12 | 10x and 0x | pass: 50 repositories, 10 of them unreadable: grid at y 289 (run 4: y 1279), 6778 px of columns scroll inside a 1026 px region, 0 page overflow; To do with 12 rows sits under the grid. 0x says so in words | `interaction.txt` I5, x-10x.png |
| A13 | Tab away and back | not run: fixed clock and no polling, so nothing can age | n/a |
| A14 | Refresh | pass: state, theme, view and repository live in the address | `interaction.txt` I3 |
| A15 | Double click, back, deep link | pass for the read-only part: `view=repos&repo=sample-api` opens that row and `view=bogus` marks Home. The write part is not run: write | `interaction.txt` I4 |
| A16 | Wrong order | not run: write | n/a |
| A17 | Pre-mortem | finding: a month on, the owner opens the window while the engine read fails, then drags the window narrower; the page now says the last good state under the new state's name. The owner rests on a stale answer (N1) | s-n1-dark-700.png |
| A18 | Remove one | finding (L2, carried): the running notice is said twice on Home | shots/d-running-home-light.png |
| A19 | Cheap or expensive | pass: nothing is cut off or stretched; the sample-site To do row still holds a tall empty band right of its note at 1280 (polish) | shots/d-full-home-light.png |
| A20 | Error-looking layout | pass | shots/m-full-home-dark.png |
| A21 | Different concept | pass: answered in lane 14 (d) | Lane 14 |
| A22 | Who calls whom | not applicable: not a system diagram | n/a |
| A23 | Code or AI | not applicable: no model-made parts | n/a |
| A24 | Self-diagnosis | pass: answered in lane 11 | shots/d-unread-home-light.png |
| A25 | Honest to what is built | pass on load: every figure is a sample field or a format of one | `numbers.log` |
| A26 | Two layers, one language | not applicable: one layout per width | n/a |
| A27 | Adversarial text | pass for the read-only part: a 172-character accented name renders as text with 0 page overflow; the ellipsis was not measured this round | x-10x.png |
| A28 | Reduced everything | pass: reduced motion gives 0 animations; forced colours keep shapes and words (headless emulation, a limit); scripts off shows only the no-script note; print keeps the full grid (0 px clipped) | x-forced-colors.png, x-js-off.png, x-print.png |
| A29 | Bar page test | not applicable: not a tool page of the bar family | n/a |
| A30 | Old way | finding (N2): the order swap is done by redrawing the page from a script, where moving one of the two existing nodes keeps focus, open state and scroll | `shared/shell.mjs` line 92, `grid/view.mjs` line 64 |

Census ledger. Controls found: 9 sample chips and 3 theme chips (outside the app), the menu bar item, 3 tabs, Check all now (or Try again or Stop), 5 repository buttons in the grid head, 2 red-cell buttons, 2 repository buttons in To do and 1 in Cannot read, 2 how-to disclosures and Give read access (1), each with Check again, 5 Repositories rows (disclosures) with nested how-to, and the menu panel's Check all now and Open Spillproof. Surfaces opened: menu panel, how-to in To do, Repositories from a red cell, running state, deep link, bogus view, failed read (first load and state switch), resize across 760 px both ways, scripts off, print, zoom, 10x. Not reachable: the 6 earlier checks behind "6 shown of 12" (no control leads to them).

## Run 4 findings, checked

| Run 4 id | Now | Evidence |
|---|---|---|
| M1 grid too low on desktop | fixed: at 1280 the grid is at y 289 with 7 of 7 rows in view in full, leak, unread and running; 7 of 7 at 1440 in dark; y 289 with 10 unreadable repositories (was y 1279). Phone keeps To do first (first action y 504) | `metrics.json`, `skeptic.log`, x-10x.png |
| L1 red File cell and sample-site rows disagree | open, carried (L1 here) | `interaction.txt` I4 |
| L2 running notice and caption repeat | open, carried (L2 here) | shots/d-running-home-light.png |
| L3 "6 shown of 12" has no control | open, carried (L3 here) | shots/d-running-home-light.png |
| L4 "Older commits" drawn as a kind of find | open, class C, the owner's call (L4 here) | shots/d-full-home-light.png |
| L5 caption says the list is above the grid | fixed: it now says "listed under To do", true at both widths | `metrics.json` caption field |
| L6 dead `.skip` rule and stale head comment | open, carried (folded into L5 here). The head comment "an open leak is a to-do under it" is now true on desktop and false on phone | `grid/style.css` line 46, `grid/view.mjs` line 3 |

## Findings

| id | severity | level | class | one line |
|---|---|---|---|---|
| N1 | medium | PRODUCT | A | After a failed read, a resize across 760 px draws the last good state under the new state's name and removes the "could not read" alert |
| N2 | medium | UX | A | A resize across 760 px rebuilds the page: the open how-to closes, focus drops to the page (or moves to another control) and the scroll goes back to the top |
| L1 | low | PRODUCT | B | Red File cell and sample-site rows: finds and actions disagree, with no conflict note in Repositories (carried) |
| L2 | low | UX | A | Running: the "last finished check" note and the caption say the same thing (carried) |
| L3 | low | UX | A | "6 shown of 12" has no way to the other checks (carried) |
| L4 | low | UI | C | "Older commits" is a scope, drawn as a kind of find with a green mark per repository (carried) |
| L5 | low | UI | A | The 760 px redraw sits in the shared shell, so every direction pays for a Grid-only need; dead `.skip` rule and the head comment stay |

### N1 medium: a resize after a failed read shows the wrong state
- Current: `shell.mjs` line 92 calls `draw()` on every 760 px crossing. `draw()` reads the module variable `data`, which a failed `load()` leaves at the previous state. Steps: open the full state at 1280, make `status/leak-open.json` fail, click Leak open: the alert "Spillproof could not read its data" shows (right). Narrow the window to 700: the alert is gone, the page reads "2 leaks are open" with the full state's report line and conflict note, the Leak open chip stays pressed and the address says `state=leak`. When the first load fails, the same resize throws "Cannot read properties of undefined (reading 'report')"; the alert stays only because the throw stops the draw. Reproduced on 4 of 4 fresh loads (dark, 1280 and 1440). Evidence: `interaction.txt` I3, I3b, `skeptic.log`, s-n1-dark-700.png.
- Result: the page breaks its own rule, "It draws nothing it cannot read", and shows a stale answer as the current one. Capped at medium: seen only in a forced state (a failed read).
- Expected: lane 3 (a state with an exit that leads to a wrong state) and A6. A redraw draws the last outcome of `load()`, a failure included.
- Probe: the steps above; read `[role=alert]` and `.verdict` after the resize. Expect the alert present and no `.verdict`; today the alert is absent and `.verdict` reads "2 leaks are open".
- Ask: class A, no question. Keep the failure in the state (for example clear `data` or set a failed flag in `load()`), and have the width handler call the same draw path that `load()` last used; or, with the N2 fix below, drop the redraw.

### N2 medium: crossing 760 px throws away what the owner was doing
- Current: the crossing rebuilds `#stage` with `innerHTML`. With the sample-api how-to open and its summary focused at 1280, a resize to 700 leaves 0 how-tos open and focus on the page body. With focus on a red cell at 700, the resize to 1280 puts focus on the sample-api column head (the focus restore matches `data-repo`, which the head and both red cells share), so the next Tab goes on from the head row. The window's scroll box goes from 300 to 0. A resize that does not cross 760 (1280 to 900) keeps the same nodes, so only the crossing does this. Reproduced on 4 of 4 fresh loads. Evidence: `interaction.txt` I2, `skeptic.log`, i-resize-before.png, i-resize-700.png.
- Result: a keyboard user who narrows the window (or tiles it at half width on a 1440 screen) loses their place; a reader with a how-to open loses it.
- Expected: lane 10 (focus not lost), lane 4 (panels keep their state), A30 (the platform way). The run 4 brief asked that page order follow the layout at each width; that holds, and it can hold without a rebuild.
- Probe: at 1280 open `.o-todo details`, focus its summary, resize to 700. Expect `details[open]` count 1 and focus on that summary; today 0 and BODY.
- Ask: class A, no question. Keep one page build and, on the crossing, move only the region that does not hold focus (`insertBefore` of `.o-todo` before or after `.o-grid`). Focus, open how-tos and scroll then stay, N1 goes away with the redraw, and the listener can move from the shared shell into `grid/view.mjs` (L5).

### Low and polish line (at most 5 lines)
- L1 the red File cell opens sample-api, which lists "File to keep private: 1" with no action; the open file leak is in sample-site, whose row offers both Give read access and "Remove it from the files" with no conflict note (`interaction.txt` I4). L2 running: "A check is running. The list and the grid show the last finished check." and the caption "The grid shows the last finished check." L3 "6 shown of 12" has no control to the rest.
- L4 the "Older commits" row is a scope drawn as a kind of find, with green marks; class C, the owner's call.
- L5 the `matchMedia` listener in `shared/shell.mjs` redraws every direction on the crossing, though only Grid draws a different order there; the `.skip` rule (`grid/style.css` line 46) is still dead; the head comment of `grid/view.mjs` line 3 says the to-do is under the grid, false on phone.
- Polish: the sample-site To do row at 1280 holds a two-line note at 70ch, which leaves a tall empty band to the right of the note. At 1280 the second To do row is cut by the window edge at y 841, so the owner sees one leak card and part of the second before a scroll; the grid above it already shows both red cells.

## Lane 14 (read only)

- (a) Outcome: no private data stays public in any watched repository. It is for the owner.
- (b) Success measure: open leaks at zero and every repository read. Home shows both: the verdict and the Cannot read list.
- (c) Per leak: 1 glance, 1 click on the how-to, 1 click on Check again. At 1280 the first leak action is in the first screen; the second needs a short scroll. On phone both leak actions are in the first screen. To answer "which check in which repository" at 1280: 0 scrolls (run 4: 1).
- (d) Five outside ideas: the red cell opens its how-to in place; a "since last look" mark on new red cells; batch Check again; snooze with an expiry; one "N repositories cannot be read" line with a batch Give read access.
- (e) What the system could decide: check again after a push (read only); ask for read access after two unreadable checks; fold rows that are green in every repository into a count.
- (f) Edge cases: empty (pass), one (pass), many columns (pass), many unreadable repositories (pass, was M1), long name (pass), missing (pass), conflict between sources (L1), failure (N1 after a resize), slow (not run: fixed samples), offline (pass), narrow width (pass), resize across the breakpoint (N2).
- (g) State machine: unchanged from run 4, except that the failed-read state now has an exit through a window resize into the previous state's view (N1).
- (h) Delight: nothing marks the moment a red cell turns green.
- (i) Who acts: the owner, on every datum.

## P4 skeptic log and six numbers re-derived

N1 and N2 reproduced on two fresh loads each in dark theme at 1280 and 1440 (4 of 4). The M1 fix held on all four loads (7 of 7 rows). Nothing was demoted. Numbers from `contract/samples` (`numbers.log`):
1. "2 leaks are open" = `status/full.totals.open_now` 2. pass.
2. "Last check 1 h 27 min ago" = `generated_at` 09:30 minus `report/full.finished_at` 08:03 = 1:27:00. pass.
3. "Check began 1 h 30 min ago" = `generated_at` minus sample-api `last_check` 08:00 = 1:30:00. pass.
4. "open 1 d" and "open 2 h" = `age_ms` of 26.0 h and 2.0 h in `status/full.open_leaks`. pass.
5. "6 shown of 12" while running = 6 rows in `runs/full` of `status/full.totals.runs` 12. pass.
6. "5 of 5 repositories checked" = `report/full` 5 of 5. pass.

## OPINION
- The layout is right now: grid first on desktop, action first on phone, page order equal to drawn order. Keep it.
- Do the swap by moving one node, not by redrawing the page. That fixes N1 and N2 in one change and lets the shared shell drop the listener.
- The carried lows (L1 to L3) are small copy and data fixes; L4 waits for the owner.

## COVERAGE
| finding | outcome | reason |
|---|---|---|
| N1, N2, L1 to L5 | NEEDS OWNER | the brief is read only: no fix was built; each finding carries its probe for the fix run |

## KEPT (delighter inventory)
- KEPT: grid first on desktop, with all 7 rows in the first screen (run 4 M1 fix).
- KEPT: on phone, the action comes first and the grid under it.
- KEPT: merged hatch cells, with one sentence per unknown column.
- KEPT: shape plus colour in every cell; verdict, pill and menu bar mark agree in every state on load.
- KEPT: conflict notes on Home for each disagreement of the samples.

COUNTS blocker=0 high=0 medium=2 low=5 unanswered=0
