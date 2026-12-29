Gate: FAIL. 1 medium open, no blocker or high. Both run 5 mediums are fixed and held on 4 of 4 fresh loads. N1: after a failed read, a resize across 760 px keeps the "could not read" alert and draws no verdict, and a failed first load no longer throws on the resize. N2: the crossing moves one node in place, so the open how-to stays open, focus stays on its control, and the 60 resizes in the timing probe all settle in the right order. Ledger, Roster and Gauge did not break: they no longer get a redraw on the crossing, and their disclosures, focus and failed-read alert stay. The open medium is older than this change and was not reported in run 5: Check all now, Stop and Check again rebuild the page and drop keyboard focus to the page (M1). It is in the shared shell, so Ledger and Gauge have it too.
Report: Grid direction of the Spillproof app look, round 6, REVIEW, FULL run of the design runbook (P0 to P7) by one independent reviewer, 3:52 PM EST, Dec 29, 2026. Read only: no page file changed. Only this report and the evidence folder were written.

Counts by level (all findings): VISUAL 0, UI 2, UX 4, WORKFLOW 0, PRODUCT 1. Not flagged as shallow: the read-only work loop was walked (Tab walk at both widths, 20 crossings of 760 px with focus on the page, in To do and in the grid, the exact edge 760 and 761, a resize that does not cross, red cell click, how-to in To do and in Cannot read, Check all now, Stop and Check again by keyboard, menu panel and Escape, menu open across a crossing, Repositories row across a crossing, deep link, bogus view, failed read on first load and on a state switch with a resize both ways, then Try again, scripts off, 10x columns, zoom). Cheap-class calls: none made. Every class is the reviewer's own judgment.

## Intake (P0)

- Surface: a dashboard or status page with a small workflow (an open leak: what to do, then check again; a repository it cannot read: give read access). It is drawn as a native Mac window with a menu bar item.
- Job, one sentence: let the owner of the watched repositories see at a glance which check found something in which repository, or could not say, and act on each open leak and each unreadable repository. Source: the `docs/look/README.md` direction table ("Coverage is the spine") and the head comment of `grid/view.mjs`. No program document states the job, so it is UNCONFIRMED, as in runs 1 to 5.
- Who: the owner of the repositories, from the menu bar item or the window, a few times a day.
- Can I rest: yes at both widths. The verdict is at y 161 at 1280 and at y 265 on phone. Grid table at 1280: y 294, 7 of 7 rows in the first screen in full, leak, unread, clear and running. First To do action at 1280: y 755 of 860. On phone: y 448 of 844.
- System in force: `shared/base.css` tokens and `shared/parts.mjs`. Grid adds `grid/style.css`.
- Pages: one page. Views: Home, Repositories, Rules and the menu bar panel. 9 sample states (the 8 of the brief plus Engine off), light and dark.
- Truth for numbers: `contract/samples`.
- Code under review: commit 44cb2fe (the run 5 fix). It changes `grid/view.mjs` (new `onWidth`) and `shared/shell.mjs` (the width listener is added only for a view that exports `onWidth`), which every direction mounts.
- Budget: one headless Chrome (Google Chrome through Playwright), one page at a time, every request outside the local static server blocked, browser closed at the end of each script.

## Run table

Evidence root: `.review/grid-r6/`. Shots are named `shots/<d|m>-<state>-<view|menu>-<theme>.png` (d = 1280 x 860, m = 390 x 844): 144 shots, 9 states x 4 views x 2 themes x 2 widths. Other directions: `shots/o-<direction>-*.png`. Metrics for every shot: `metrics.json` and `cap.log`. Walk: `interaction.txt` (I1 to I7). Crossing timing, scroll and focus after an action: `probe2.txt`. Other directions: `others.txt`, `m1-others.txt`, `look-test.log`. Skeptic: `skeptic.log`. Numbers: `numbers.log`. Accessibility tree: `aria-home.txt`. Console errors: `console.log` (empty, 0 errors in 144 loads). Scripts: `cap.mjs`, `walk.mjs`, `probe2.mjs`, `others.mjs`, `m1-others.mjs`, `skeptic.mjs`, `lib.mjs`.

| Step | Lane or question | Result | Evidence |
|---|---|---|---|
| P0 | Intake | pass, job UNCONFIRMED (no program document gives it) | this report, Intake |
| P1 | Capture | pass: 144 shots, DOM positions, DOM order against drawn order, contrast of every text node (0 under the bar), target sizes (0 under 24 px), Tab walk at both widths, 20 crossings of 760 px with frame waits, failed read with a resize both ways and on first load, reduced motion, forced colours, print, scripts off, 10x columns and a 168-character accented name, zoom at 320 x 256 with root font at 200 percent, 108 loads of the other three directions | `cap.log`, `metrics.json`, `interaction.txt`, `probe2.txt`, `others.txt` |
| P2 | Lane 1 taste and defaults | pass: one accent, system font, no gradient text or glow. Merged hatch cells kept | shots/d-full-home-light.png |
| P2 | Lane 2 information and data truth | pass: seven numbers re-derived (P4). The resize after a failed read no longer shows numbers of another state | `numbers.log`, s-n1-dark-700.png |
| P2 | Lane 3 states | pass for N1: failed read, then 1280 to 700, 700 to 1280 and 390 to 1280, keeps the alert and draws no verdict. Try again after the source returns draws the leak state, and the next crossing moves it right. Failed first load plus resize: 0 page errors (run 5: a throw). finding (L2, carried): while a check runs, the note and the caption say the same thing | `interaction.txt` I3a to I3g, i-n1-1280-to-700.png, i-n1-firstload-700.png |
| P2 | Lane 4 interaction | pass for N2: the crossing keeps the open how-to (1 of 1), the Cannot read how-to (1 of 1), the open Repositories row, the open menu panel and focus on its control. finding (M1): Check all now, Stop and Check again rebuild the page: the how-to closes and focus goes to the page. finding (L1, carried): the red File cell opens the sample-api row, which lists the find with no action for it | `interaction.txt` I2, I4, `probe2.txt` P2-C, `skeptic.log` |
| P2 | Lane 5 motion and delight | pass: 0 running animations under reduced motion in the running state, 3 without it (A28) | `interaction.txt` I6a |
| P2 | Lane 6 design-system drift | pass for run 5 L5: the shell now adds the width listener only for a view that exports `onWidth`, and only Grid does. The head comment of `grid/view.mjs` is now true at both widths. finding (L5, narrowed): the dead `.skip` rule stays. M1 sits in the shared `draw()` and reaches Ledger and Gauge (Roster keeps focus on Stop) | `grid/style.css` line 46, `m1-others.txt` |
| P2 | Lane 7 copy | pass: the caption "The open leaks are listed under To do." holds at both widths | shots/d-full-home-light.png, shots/m-full-home-light.png |
| P2 | Lane 8 landing narrative | not applicable: not a landing page | n/a |
| P2 | Lane 9 3D and canvas | not applicable: no canvas | n/a |
| P2 | Lane 10 access and performance | finding (M1): after Enter on Check all now, Stop or Check again, focus is on the page and the next Tab goes to the first sample chip above the app. finding (L6): when focus is in the grid, a narrowing crossing keeps it but puts the focused control below the window edge. Pass for the rest: Tab order matches drawn order at both widths (1280: tabs, Check all now, grid region, 5 heads, 2 red cells, then To do and Cannot read. 390: tabs, Check all now, To do and Cannot read (6 stops), then the grid). 0 text pairs under 4.5 to 1 (3 to 1 for large text) in 144 shots. 0 targets under 24 px. Escape closes the menu panel. Zoom: 0 page overflow at 320 x 256 with root font at 200 percent. Accessibility-tree check (`aria-home.txt`): region, navigation, heading, table with column heads, in reading order. Limits: no live-region announcements, no screen reader speech | `interaction.txt` I1, I6d, `probe2.txt` P2-C, `skeptic.log`, `aria-home.txt` |
| P2 | Lane 11 workflow | pass: the first action is in the first screen at both widths in every state with To do. The unreadable repository names its fix (A24). The Check again step is hit by M1 | `metrics.json`, `skeptic.log` |
| P2 | Lane 12 responsive (practice defaults) | pass: 0 page overflow in 144 of 144 shots. The swap is exact at the breakpoint (761: grid first, 760: To do first). 20 of 20 crossings settle in the right DOM order within 2 frames, with focus on the page, in To do and in the grid. A resize that does not cross keeps the order. Low (L6): the reading place under the scroll is not kept on a crossing | `probe2.txt` P2-A, P2-B |
| P2 | Lane 13 | merged into A1 to A30 below | n/a |
| P2 | Lane 14 product, outcome, workflow (read only) | finding (L1, carried); M1 hits the loop step "Check again". Write steps not run: write | Lane 14 |
| P2 | Other directions (shared shell change) | pass: Ledger, Roster and Gauge, 36 loads each (9 states x 2 widths x 2 themes): 0 page overflow, 0 console errors. A crossing of 760 px keeps the same window node, the open disclosure and focus, on Home and Repositories. A failed read plus resize keeps the alert. `node --test test/look.test.mjs`: 18 of 18 pass | `others.txt`, `look-test.log`, shots/o-*.png |
| P3 | Judge | pass: findings merged by fix, each with a rule, evidence and a probe | Findings |
| P4 | Skeptic | pass: N1, N2, M1 and L6 re-run on two fresh loads each in dark at 1280 and 1440, the same each time. A first walk read without frame waits showed 4 crossings in the wrong order. The re-run with frame waits gave 0 of 60, so the cause was the walk's timing (the media change event fires on the next frame), not the page. Seven numbers re-derived | `skeptic.log`, `probe2.txt`, `numbers.log` |
| P5 | Improve | not run: the brief makes the reviewer read only | n/a |
| P6 | Verify | not run: this run changed nothing. The run 5 fixes are verified in "Run 5 findings, checked" | n/a |
| P7 | Report | pass | this file |
| Native | Native Mac window lane | not run: no lane in the runbook | n/a |
| A1 | Five-second test | pass: at 1280 in the full state the verdict, the report line and the grid head are in the top third. All 7 rows are in view by y 656 | shots/d-full-home-light.png |
| A2 | Can I rest | pass: verdict colour, words, pill and menu bar mark agree in all 9 states, and now also after a failed read plus resize | shots/d-clear-home-light.png, s-n1-dark-700.png |
| A3 | Is anything red | finding (L1): the red File cell in sample-api leads to a row with no action for that find | `interaction.txt` I4a |
| A4 | Distant read, then click in | pass with L1: both red cells open sample-api in Repositories | i-cell-click.png |
| A5 | Reconcile | pass: answered in lane 2 | `numbers.log` |
| A6 | Lying signal | pass: the pressed Leak open chip and the address now go with the alert after a resize (run 5 N1 closed) | i-n1-1280-to-700.png |
| A7 | Stranger explainer | pass: the caption that says what a cell counts reads in full at both widths | shots/m-full-home-light.png |
| A8 | Trace the logic | not applicable: no decision logic on the page | n/a |
| A9 | First-time visitor (read only) | pass: the To do how-to opens in place with its sentence and Check again | i-n2-before-1280.png |
| A10 | Expert in a hurry | finding (M1): after Check all now the keyboard user starts again from the sample chips. On a still window: pass, Tab reaches the first red cell in 8 stops after the tabs | `interaction.txt` I1, `probe2.txt` P2-C |
| A11 | Hostile network | pass: the failed-read note stays through resizes, and Try again recovers when the source returns. Engine off says so | `interaction.txt` I3, shots/d-offline-home-light.png |
| A12 | 10x and 0x | pass: 50 repositories, 20 of them unreadable: grid table at y 294, 6688 px of columns scroll inside a 1026 px region, 0 page overflow at 1280 and at 390 after a crossing. To do and Cannot read hold 22 rows under the grid. 0x says so in words | `interaction.txt` I5, x-10x.png |
| A13 | Tab away and back | not run: fixed clock and no polling, so nothing can age | n/a |
| A14 | Refresh | pass: state, theme, view and repository live in the address | `interaction.txt` I4 |
| A15 | Double click, back, deep link | pass for the read-only part: `view=repos&repo=sample-api` opens that row, and `view=bogus` marks Home. The write part is not run: write | `interaction.txt` I4b, I4c |
| A16 | Wrong order | not run: write | n/a |
| A17 | Pre-mortem | finding (M1): a month on, the owner works by keyboard and presses Check again in a how-to. The how-to closes, focus goes to the page, and the next Tab lands on the sample chip row above the window | s-m1-after-check-again.png |
| A18 | Remove one | finding (L2, carried): the running notice is said twice on Home | shots/d-running-home-dark.png |
| A19 | Cheap or expensive | pass: nothing is cut off or stretched. The sample-site To do row still holds a tall empty band to the right of its note at 1280 (polish) | shots/d-running-home-dark.png |
| A20 | Error-looking layout | pass | shots/m-full-home-dark.png |
| A21 | Different concept | pass: answered in lane 14 (d) | Lane 14 |
| A22 | Who calls whom | not applicable: not a system diagram | n/a |
| A23 | Code or AI | not applicable: no model-made parts | n/a |
| A24 | Self-diagnosis | pass: answered in lane 11 | shots/d-unread-home-light.png |
| A25 | Honest to what is built | pass: every figure is a sample field or a format of one | `numbers.log` |
| A26 | Two layers, one language | not applicable: one layout per width | n/a |
| A27 | Adversarial text | pass for the read-only part: a 168-character accented name is cut with an ellipsis at 150 px in the grid head, with the full name in its title. 0 page overflow | `interaction.txt` I5a, x-10x.png |
| A28 | Reduced everything | pass: reduced motion gives 0 animations. Forced colours keep shapes and words (headless emulation, a limit). Scripts off shows only the no-script note. Print keeps the full grid (0 px clipped) | x-forced-colors.png, x-js-off.png, x-print.png |
| A29 | Bar page test | not applicable: not a tool page of the bar family | n/a |
| A30 | Old way | pass: the swap now moves one existing node (`before` and `after`), the platform way, in place of a rebuild. Its CSS `order` keeps drawn order equal to DOM order | `grid/view.mjs` line 10, `probe2.txt` P2-A |

Census ledger. Controls found: 9 sample chips and 3 theme chips (outside the app), the menu bar item, 3 tabs, Check all now (or Try again, or Stop), the grid region, 5 repository buttons in the grid head, 2 red-cell buttons, 2 repository buttons in To do and 1 in Cannot read, 3 how-to disclosures (2 in To do, 1 in Cannot read), each with Check again, 5 Repositories rows (disclosures) with nested how-to, and the menu panel's Check all now and Open Spillproof. Surfaces opened: menu panel (by address and by click), how-to in To do and in Cannot read, Repositories from a red cell, running state by Check all now, stopped state by Stop, deep link, bogus view, failed read (first load and state switch) with Try again, resize across 760 px with each of these open, scripts off, print, zoom, 10x. Not reachable: the earlier checks behind "5 shown of 12" (no control leads to them).

## Run 5 findings, checked

| Run 5 id | Now | Evidence |
|---|---|---|
| N1 a resize after a failed read shows the wrong state | fixed: alert kept and no verdict after 1280 to 700, 390 to 1280 and back, on 4 of 4 fresh skeptic loads. Failed first load plus resize: 0 page errors | `interaction.txt` I3, `skeptic.log`, s-n1-dark-700.png |
| N2 crossing 760 px throws away what the owner was doing | fixed: same nodes after the crossing. Open how-to 1 of 1, focus on its summary, and the summary at y 457 after (y 463 before), so the reader's place holds. Focus on a red cell stays on that cell when widening (run 5: it moved to the column head). 20 of 20 crossings in the right order. A narrow edge case remains as L6 (low) | `interaction.txt` I2, `probe2.txt`, `skeptic.log`, i-n2-before-1280.png, i-n2-after-700.png |
| L1 red File cell and sample-site rows disagree | open, carried (L1 here) | `interaction.txt` I4a |
| L2 running notice and caption repeat | open, carried (L2 here) | shots/d-running-home-dark.png |
| L3 "6 shown of 12" has no control | open, carried (L3 here). It reads "5 shown of 12" in full and "6 shown of 12" while running | shots/d-running-home-dark.png |
| L4 "Older commits" drawn as a kind of find | open, class C, the owner's call (L4 here) | shots/d-full-home-light.png |
| L5 the redraw in the shared shell, dead `.skip` rule, stale head comment | mostly fixed: the listener runs only for a view with `onWidth`, and the head comment is true at both widths. The dead `.skip` rule stays (L5 here) | `shared/shell.mjs` line 93, `grid/style.css` line 46 |

## Findings

| id | severity | level | class | one line |
|---|---|---|---|---|
| M1 | medium | UX | A | Check all now, Stop and Check again rebuild the page: focus goes to the page and an open how-to closes. This is older than this change and also in Ledger and Gauge |
| L1 | low | PRODUCT | B | The red File cell and the sample-site rows disagree on finds and actions, with no conflict note in Repositories (carried) |
| L2 | low | UX | A | Running: the "last finished check" note and the caption say the same thing (carried) |
| L3 | low | UX | A | "5 shown of 12" has no way to the other checks (carried) |
| L4 | low | UI | C | "Older commits" is a scope, drawn as a kind of find with a green mark per repository (carried) |
| L5 | low | UI | A | The dead `.skip` rule stays in `grid/style.css` |
| L6 | low | UX | A | A narrowing crossing keeps focus in the grid but leaves the focused control out of view, and the reading place under the scroll is not kept |

### M1 medium: the main actions drop keyboard focus
- Current: `shell.mjs` `draw()` rebuilds `#stage` with `innerHTML` on every click, then gives focus back to an element that has the same `data-` attributes. Check all now (`data-action="check"`) becomes Stop (`data-action="stop"`), so nothing matches. Check again in a how-to keeps `data-action="check"`, but while a check runs every Check again is disabled, so focus fails. Result in all four cases: Enter on Check all now, on Stop, on Check again in a how-to, and on the menu panel's Check all now puts focus on BODY. The how-to closes, and the next Tab goes to the "Full" sample chip above the app. Reproduced on 4 of 4 fresh loads (dark, 1280 and 1440). The same happens in Ledger and Gauge. Roster keeps focus on Stop. The code in `draw()` is the same as in run 5, so this change did not cause it. Run 5 did not report it. Evidence: `probe2.txt` P2-C, `skeptic.log`, `m1-others.txt`, s-m1-after-check-again.png.
- Result: a keyboard user who starts or stops a check, or checks again after a fix, loses their place. They must Tab past 12 sample chips and the tabs to get back. Capped at medium: no number or state is wrong.
- Expected: lane 10 (focus not lost), lane 4 (panels keep their state), lane 11 (the loop action leaves the user ready for the next item).
- Probe: at 1280, focus `.titlebar [data-action=check]`, press Enter. Then open the first `.o-todo details`, focus its Check again, press Enter. Expect focus on Stop in the first case, and in the second focus on the same how-to (or its row). Today both are BODY.
- Ask: class A, no question. In `draw()`, when the focused control was the check slot, put focus back on the control now in that slot (`.titlebar .check button`, or the how-to's summary for a Check again). Or keep the nodes and change only the control.

### L6 low: a focused control can leave the view on a narrowing crossing
- Current: with focus on a red cell at 1280, narrowing to 390 keeps focus on that cell (right), but To do moves above the grid and the cell is now at y 1169 in a window whose scroll box ends at y 901. Nothing scrolls it into view. With focus on the page and the scroll box at 400, the scroll value stays 400, but the line at the top changes from the "Private address" grid row to the sample-site To do card. Reproduced 4 of 4. Evidence: `skeptic.log` L6, `probe2.txt` P2-B, s-l6-390.png.
- Result: after a resize, a keyboard user does not see where focus is until they press a key. A reader sees other content. A crossing is rare, so the harm is small. Practice default.
- Expected: lane 10 (focus visible), lane 12.
- Probe: focus `.gc.leak`, resize 1280 to 390, read the focused control's box against `.body`. Expect it in view. Today it is out of view.
- Ask: class A. After the move in `onWidth`, call `scrollIntoView({ block: "nearest" })` on the focused element when it is inside the moved region's sibling.

### Low and polish line (at most 5 lines)
- L1: the red File cell opens sample-api, which lists "File to keep private: 1" with no action. The open file leak is in sample-site, whose row offers both Give read access and "Remove it from the files" with no conflict note (`interaction.txt` I4a). L2 running: "A check is running. The list and the grid show the last finished check." and the caption "The grid shows the last finished check." L3: "5 shown of 12" has no control to the rest.
- L4: the "Older commits" row is a scope drawn as a kind of find, with green marks. Class C, the owner's call.
- L5: the `.skip` rule (`grid/style.css` line 46) matches nothing on the page.
- Polish: the sample-site To do row at 1280 holds a two-line note at 70ch, which leaves a tall empty band to the right of the note. At 1280 the second To do card is cut by the window edge, so the owner sees one leak card and part of the second before a scroll. The grid above already shows both red cells.

## Lane 14 (read only)

- (a) Outcome: no private data stays public in any watched repository. It is for the owner.
- (b) Success measure: open leaks at zero and every repository read. Home shows both: the verdict and the Cannot read list.
- (c) Per leak: 1 glance, 1 click on the how-to, 1 click on Check again. By keyboard, after Check again the user starts again from the top (M1). At 1280 the first leak action is in the first screen and the second needs a short scroll. On phone both leak actions are in the first screen.
- (d) Five outside ideas: the red cell opens its how-to in place; a "since last look" mark on new red cells; batch Check again; snooze with an expiry; one "N repositories cannot be read" line with a batch Give read access.
- (e) What the system could decide: check again after a push (read only); ask for read access after two unreadable checks; fold rows that are green in every repository into a count.
- (f) Edge cases: empty (pass), one (pass), many columns (pass), many unreadable repositories (pass), long name (pass, ellipsis measured), missing (pass), conflict between sources (L1), failure (pass, now also across a resize), slow (not run: fixed samples), offline (pass), narrow width (pass), resize across the breakpoint (pass, L6 low).
- (g) State machine: unchanged from run 5, except that the failed-read state no longer has an exit through a window resize. Its only exits are Try again and a state chip.
- (h) Delight: nothing marks the moment a red cell turns green.
- (i) Who acts: the owner, on every datum.

## P4 skeptic log and seven numbers re-derived

N1, N2, M1 and L6 were re-run on two fresh loads each in dark theme at 1280 and 1440 (4 of 4 each, the same every time). Nothing was demoted. One false lead was dropped: the first walk read the DOM 100 to 150 ms after each resize without waiting for a frame, and 4 reads showed the old order. With 2 frames of wait, 0 of 60 crossings were wrong. Cause: the walk's timing, not the page. Numbers from `contract/samples` (`numbers.log`):
1. "2 leaks are open" = `status/full.totals.open_now` 2. pass.
2. "Last check 1 h 27 min ago" = `generated_at` 09:30 minus `report/full.finished_at` 08:03 = 87 min. pass.
3. "Check began 1 h 30 min ago" = `generated_at` minus sample-api `last_check` 08:00 = 90 min. pass.
4. "open 1 d" and "open 2 h" = `age_ms` of 26.0 h and 2.0 h in `status/full.open_leaks`. pass.
5. "5 shown of 12" in full and "6 shown of 12" while running = 6 rows in `runs/full`, less the stale running row when the report is not running, of `status/full.totals.runs` 12. pass.
6. "5 of 5 repositories checked" = `report/full` 5 of 5. pass.
7. sample-api red cells "1" and "1" = `repositories/full` sample-api `by_kind` key 1 and file 1. pass.

## OPINION
- The run 5 fix is right: one node moves, nothing is rebuilt, and the shell gives the width listener only to the view that needs it. Keep it.
- The last medium is the same fault one level up: `draw()` rebuilds on every click. Restore focus to the check slot (or keep the nodes), and the loop is clean by keyboard in all four directions.
- L6 is a one-line scroll after the move. The carried lows (L1 to L3) are small copy and data fixes. L4 waits for the owner.

## COVERAGE
| finding | outcome | reason |
|---|---|---|
| M1, L1 to L6 | NEEDS OWNER | the brief is read only: no fix was built. Each finding carries its probe for the fix run |

## KEPT (delighter inventory)
- KEPT: grid first on desktop, with all 7 rows in the first screen.
- KEPT: on phone, the action comes first and the grid under it, in page order too.
- KEPT: the crossing moves one region and keeps the open how-to and focus.
- KEPT: merged hatch cells, with one sentence per unknown column.
- KEPT: shape plus colour in every cell. Verdict, pill and menu bar mark agree in every state, and after a failed read plus resize.

COUNTS blocker=0 high=0 medium=1 low=6 unanswered=0
