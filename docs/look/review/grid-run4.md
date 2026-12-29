Gate: FAIL. 1 medium open, no blocker or high. The 3 run 3 mediums are fixed: no skip link is left (N1), on phone the first action is back in the first screen at y 504 of 901 (N2), and the caption sits under the grid inside its region at every width (N3). New this round: To do now comes first at desktop widths too, so at 1280 the grid, the one thing this direction draws that no other does, starts at y 642 of a window whose view ends at y 841. Only 3 of its 7 check rows show before a scroll in the full state. With 10 unreadable repositories the grid starts at y 1279, off the first screen (M1).
Report: Grid direction of the Spillproof app look, round 4, REVIEW, FULL run of the design runbook (P0 to P7) by one independent reviewer, 3:34 PM EST, Dec 29, 2026. Read only: no page file changed; only this report and the evidence folder were written.

Counts by level (all findings): VISUAL 0, UI 3, UX 3, WORKFLOW 0, PRODUCT 1. Not flagged shallow: the read-only work loop was walked (Tab walk at both widths, red cell click, how-to in To do, menu panel and Escape, deep link, bogus view, failed read, scripts off, 10x columns, zoom). Cheap-class calls: none made; every class is the reviewer's own judgment.

## Intake (P0)

- Surface: a dashboard or status page with a small workflow (an open leak: what to do, then check again; a repository it cannot read: give read access). It is drawn as a native Mac window with a menu bar item.
- Job, one sentence: let the owner of the watched repositories see at a glance which check found something in which repository, or could not say, and act on each open leak and each unreadable repository. Source: the `docs/look/README.md` direction table ("Coverage is the spine") and the head comment of `grid/view.mjs`. No program document states the job, so it is UNCONFIRMED, as in runs 1 to 3.
- Who: the owner of the repositories, from the menu bar item or the window, a few times a day.
- Can I rest: yes at both widths. The verdict is at y 161 at 1280 and y 265 on phone. First action: y 339 at 1280 and y 504 on phone, both in the first screen. Grid: y 642 at 1280, with 3 of 7 rows in the first screen (M1).
- System in force: `shared/base.css` tokens and `shared/parts.mjs`. Grid adds `grid/style.css`.
- Pages: one page. Views: Home, Repositories, Rules and the menu bar panel. 9 sample states, light and dark.
- Truth for numbers: `contract/samples` (no change since 6cc4a11).
- Code under review: commit a629e1c (the run 3 fixes).
- Budget: one headless browser, one page at a time, every request outside the local static server blocked, closed at the end of each script.

## Run table

Evidence root: `.review/grid-r4-eval/`. Shots are named `shots/<d|m>-<state>-<view|menu>-<theme>.png` (d = 1280 wide, m = 390 wide): 144 shots, 9 states x 4 views x 2 themes x 2 widths. Metrics for every shot: `metrics.json` and `cap.log`. Walk: `interaction.txt` (I1 to I7) and `interaction-b.txt` (I8 to I12). Skeptic: `skeptic.log`. Numbers: `numbers.log`. Accessibility tree: `aria-home.txt`. Console errors: `console.log` (empty, 0 errors in 144 loads).

| Step | Lane or question | Result | Evidence |
|---|---|---|---|
| P0 | Intake | pass, job UNCONFIRMED (no program document gives it) | this report, Intake |
| P1 | Capture | pass: 144 shots, DOM positions, contrast of every text node, target sizes, Tab walk at both widths, reduced motion, forced colours, print, scripts off, failed read, 10x columns and a long accented name, zoom at 320 x 256 with root font at 200 percent | `cap.log`, `metrics.json`, `interaction.txt`, `interaction-b.txt` |
| P2 | Lane 1 taste and defaults | pass: one accent, system font, no gradient text or glow; merged hatch cells kept | shots/d-full-home-light.png |
| P2 | Lane 2 information and data truth | pass: five numbers re-derived (P4) | `numbers.log` |
| P2 | Lane 3 states | finding (L2): while a check runs, the note and the caption still say the same thing | `interaction.txt` I6 |
| P2 | Lane 4 interaction | finding (L1): the red File cell opens the sample-api row, which lists the find with no action for it | `interaction.txt` I2, i-cell-click.png |
| P2 | Lane 5 motion and delight | pass: 0 running animations under reduced motion in the running state | `interaction-b.txt` I9 |
| P2 | Lane 6 design-system drift | finding (L6): the `.skip` rule stays in `grid/style.css` with no element that uses it | `grid/style.css` line 46 |
| P2 | Lane 7 copy | finding (L5): the caption under the grid tells the reader that the list is above the grid | shots/d-full-home-light.png |
| P2 | Lane 8 landing narrative | not applicable: not a landing page | n/a |
| P2 | Lane 9 3D and canvas | not applicable: no canvas | n/a |
| P2 | Lane 10 access and performance | pass. Tab order matches drawn order at both widths: tabs, Check all now, the To do rows (y 331 to 576), then the grid region (y 478 after scroll) and its buttons; ring 2 px solid on every stop. Contrast: 0 text pairs under 4.5 to 1 (3 to 1 for large text) in 144 shots. 0 buttons under 24 px. Escape closes the menu panel. The table is described by the caption through `aria-describedby`. Zoom: 0 page overflow at 320 x 256 with root font at 200 percent. Accessibility-tree check (`aria-home.txt`); limits: no live-region announcements, no screen reader speech | `interaction.txt` I1, I4, `interaction-b.txt` I11, I12 |
| P2 | Lane 11 workflow | pass: the first action is in the first screen at both widths in every state with To do; the unreadable repository names its fix | `skeptic.log` |
| P2 | Lane 12 responsive (practice defaults) | pass: 0 page overflow in 72 of 72 phone shots; the caption is 346 px wide in a 346 px region and ends 0 px past it (run 3: 342 px past) | `skeptic.log`, `metrics.json` |
| P2 | Lane 13 | merged into A1 to A30 below | n/a |
| P2 | Lane 14 product, outcome, workflow (read only) | finding (M1, L1); write steps not run: write | Lane 14 |
| P3 | Judge | pass: findings merged by fix, each with a rule, evidence and a probe | Findings |
| P4 | Skeptic | pass: M1 and the three run 3 fixes re-run on two fresh loads in dark theme at 1280, 1440 and 390, all the same both times; five numbers re-derived | `skeptic.log`, `numbers.log` |
| P5 | Improve | not run: the brief makes the reviewer read only | n/a |
| P6 | Verify | not run: this run changed nothing. The run 3 fixes are verified in "Run 3 findings, checked" | n/a |
| P7 | Report | pass | this file |
| Native | Native Mac window lane | not run: the design runbook has no lane for a native Mac window. The window frame did not change since run 2 | n/a |
| A1 | Five-second test | finding (M1): at 1280 in the full state the top third (to y 287) holds the verdict and the report line. The grid starts at y 642 | shots/d-full-home-light.png |
| A2 | Can I rest | pass: verdict colour, words, pill and menu bar mark agree in all 9 states | shots/d-clear-home-light.png, shots/d-unread-home-dark.png |
| A3 | Is anything red | finding (L1): the red File cell in sample-api leads to a row with no action for that find | `interaction.txt` I2 |
| A4 | Distant read, then click in | pass with L1: both red cells open sample-api in Repositories | i-cell-click.png |
| A5 | Reconcile | pass: answered in lane 2 | `numbers.log` |
| A6 | Lying signal | pass: the skip link is gone; the caption's "above the grid" is now true at every width | `skeptic.log` |
| A7 | Stranger explainer | pass: the caption that says what a cell counts reads in full at both widths | shots/m-full-home-light.png |
| A8 | Trace the logic | not applicable: no decision logic on the page | n/a |
| A9 | First-time visitor (read only) | pass: the To do how-to opens in place with its sentence and Check again | i-todo-howto.png |
| A10 | Expert in a hurry | pass: Tab goes Check all now, To do, grid, with no jump to the page bottom | `interaction.txt` I1 |
| A11 | Hostile network | pass: engine off says so; a failed status read says "Spillproof could not read its data" with Try again | shots/d-offline-home-light.png, x-abort.png |
| A12 | 10x and 0x | finding (M1): 50 columns scroll inside the region (6683 in 1026), 0 page overflow, header row 64 px with a long accented name. But the 10 unreadable repositories add 10 Cannot read rows, and the grid starts at y 1279. 0x says so in words | `interaction-b.txt` I10, x-10x.png |
| A13 | Tab away and back | not run: fixed clock and no polling, so nothing can age | n/a |
| A14 | Refresh | pass: state, theme, view and repository live in the address; no hash is left now that the skip link is gone (run 3 L4 fixed) | `interaction.txt` I4, I5 |
| A15 | Double click, back, deep link | pass for the read-only part: `view=repos&repo=sample-api` opens that row and `view=bogus` marks Home. The write part is not run: write | `interaction.txt` I5 |
| A16 | Wrong order | not run: write | n/a |
| A17 | Pre-mortem | finding: a month on, the owner has a few repositories the app cannot read, opens the window, and sees a long list and no grid. The view that answers "which check in which repository" needs a scroll (M1) | x-10x.png |
| A18 | Remove one | finding (L2, L5): the running notice is said twice on Home; the caption points to a list the reader has just passed | `interaction.txt` I6 |
| A19 | Cheap or expensive | pass: nothing is cut off or stretched; the sample-site To do row has a tall empty band to the right of the conflict note (polish) | shots/d-full-home-light.png |
| A20 | Error-looking layout | pass | shots/m-full-home-dark.png |
| A21 | Different concept | pass: answered in lane 14 (d) | Lane 14 |
| A22 | Who calls whom | not applicable: not a system diagram | n/a |
| A23 | Code or AI | not applicable: no model-made parts | n/a |
| A24 | Self-diagnosis | pass: answered in lane 11 | shots/d-unread-home-light.png |
| A25 | Honest to what is built | pass: every figure is a sample field or a format of one | `numbers.log` |
| A26 | Two layers, one language | not applicable: one layout | n/a |
| A27 | Adversarial text | pass for the read-only part: a 169-character accented name is text, cut with an ellipsis, with the full 169 characters in the title | x-10x.png, `interaction-b.txt` V1 |
| A28 | Reduced everything | pass: reduced motion gives 0 animations; forced colours keep shapes and words (headless emulation, a limit); scripts off shows only the no-script note; print keeps the full grid (0 px clipped in the full state) | x-forced-colors.png, x-js-off.png, x-print.png |
| A29 | Bar page test | not applicable: not a tool page of the bar family | n/a |
| A30 | Old way | pass: a real table with rowspan, native details and summary, and the caption tied to the table by `aria-describedby` | `grid/view.mjs` |

Census ledger. Controls found: 9 sample chips and 3 theme chips (outside the app), the menu bar item, 3 tabs, Check all now (or Try again or Stop), 5 repository buttons in the grid head, 2 red-cell buttons, 2 repository buttons in To do and 1 in Cannot read, 2 how-to disclosures and Give read access (1), each with Check again, 5 Repositories rows (disclosures) with nested how-to, and the menu panel's Check all now and Open Spillproof. Surfaces opened: menu panel, how-to in To do, Repositories from a red cell, running state, deep link, bogus view, failed read, scripts off, print, zoom, 10x. Not reachable: the 6 earlier checks behind "6 shown of 12" (no control leads to them).

## Run 3 findings, checked

| Run 3 id | Now | Evidence |
|---|---|---|
| N1 skip link drawn last but focused early | fixed: no `.skip` element in any of 144 shots; Tab goes Check all now, then To do, then the grid | `metrics.json` (skip false everywhere), `interaction.txt` I1 |
| N2 on phone the first action left the first screen | fixed: first action at y 504 (full), 456 (leak), 507 (unread) and 452 (running), with the view ending at y 901 | `skeptic.log` |
| N3 caption cut off on phone | fixed: the caption is now a paragraph under the grid region, 346 px wide, ending 0 px past the region | `skeptic.log` (capPastRegion 0) |
| L1 red File cell and sample-site rows disagree | open, carried (L1 here) | `interaction.txt` I2, I7 |
| L2 running notice and caption repeat | open, carried (L2 here) | `interaction.txt` I6 |
| L3 "5 shown of 12" has no control | open, carried (L3 here); the running state reads "6 shown of 12" | `interaction.txt` I6 |
| L4 "#todo" stays in the address | fixed: the link that set it is gone | `interaction.txt` I4 |
| L5 "Older commits" drawn as a kind of find | open, class C, the owner's call (L4 here) | shots/d-full-home-light.png |

## Findings

| id | severity | level | class | one line |
|---|---|---|---|---|
| M1 | medium | UX | B | At desktop widths To do now comes before the grid and pushes the grid down: 3 of 7 rows in the first screen at 1280, none with 10 unreadable repositories |
| L1 | low | PRODUCT | B | Red File cell and sample-site rows: finds and actions disagree, with no conflict note in Repositories (carried) |
| L2 | low | UX | A | Running: the "last finished check" note and the caption say the same thing (carried) |
| L3 | low | UX | A | "6 shown of 12" has no way to the other checks (carried) |
| L4 | low | UI | C | "Older commits" is a scope, drawn as a kind of find with a green mark per repository (carried) |
| L5 | low | UI | A | The caption under the grid says the open leaks are "listed above the grid, under To do", a sentence about layout the reader has just seen |
| L6 | low | UI | A | The `.skip` rule is left in `grid/style.css`, and the head comment of `grid/view.mjs` still says "an open leak is a to-do under it" |

### M1 medium: the grid lost the first screen at desktop widths
- Current: commit a629e1c sets `.o-todo { order: 2 }` and `.o-grid { order: 3 }` at every width, and puts To do before the grid in the DOM. Commit 6cc4a11 had drawn the grid first on desktop on purpose, and the run 3 opinion said to keep it. At 1280 x 860 in the full state, To do with Cannot read is 349 px tall, the grid starts at y 642, and the window's view ends at y 841. 3 of 7 check rows show; in the running state 4 of 7; at 1440 x 900 4 of 7. In the leak and unread states the grid is whole (y 358). With 10 unreadable repositories (10x sample), the grid starts at y 1279, below the first screen. Evidence: `skeptic.log`, shots/d-full-home-light.png, x-10x.png.
- Result: the direction's spine ("Coverage is the spine", `docs/look/README.md`) is the part the owner must scroll to. The more repositories the app cannot read, the further the grid drops, though those repositories already show as one hatched column in the grid itself.
- Expected: A1 and lane 14. The Grid's defining view is in the first screen at desktop width, and fixing one finding does not undo an earlier deliberate choice (the run 3 N2 rule). Run 3 asked to keep DOM order equal to drawn order, which a single order at every width meets, but that order did not have to be To do first on desktop.
- Probe: at 1280 x 860, full state, count `.gridt tbody tr` whose bottom is at or above the bottom of `.scroll`. Expect 7; today it is 3.
- Ask: class B, no question. Ways that keep DOM order equal to drawn order: (a) at 761 px and wider, put To do in a column to the right of the grid (same DOM order, both in the first screen); (b) keep To do first, but fold Cannot read into one line ("1 repository cannot be read: Give read access"), since the grid already marks the column, and keep To do at most two rows before a "and N more" control; (c) the owner picks grid first or To do first on desktop (class C).

### Low and polish line (at most 5 lines)
- L1 the red File cell opens sample-api, which lists "File to keep private: 1" with no action. The open file leak is in sample-site, whose Repositories row offers both Give read access and "Remove it from the files" with no conflict note (`interaction.txt` I2, I7). L2 running: "A check is running. The list and the grid show the last finished check." and the caption "The grid shows the last finished check." L3 "6 shown of 12" has no control to the rest.
- L4 the "Older commits" row is a scope drawn as a kind of find, with green marks; class C, the owner's call.
- L5 now that To do is first at every width, "The open leaks are listed above the grid, under To do." describes a layout the reader passed a moment ago; the first sentence of the caption is enough.
- L6 dead `.skip` rule (`grid/style.css` line 46) and a stale head comment (`grid/view.mjs` line 3: "an open leak is a to-do under it").
- Polish: the sample-site To do row at 1280 holds a two-line conflict note at 70ch, which leaves a tall empty band between it and "Remove it from the files".

## Lane 14 (read only)

- (a) Outcome: no private data stays public in any watched repository. It is for the owner.
- (b) Success measure: open leaks at zero and every repository read. Home shows both: the verdict and the Cannot read list.
- (c) Per leak: 1 glance, 1 click on the how-to, 1 click on Check again, at both widths with no scroll. Per unreadable repository: 1 click on Give read access, 1 click on Check again. To answer "which check in which repository" at 1280 in the full state: 1 scroll (M1).
- (d) Five outside ideas: the red cell opens its how-to in place; a "since last look" mark on new red cells; batch Check again; snooze with an expiry; one "N repositories cannot be read" line with a batch Give read access.
- (e) What the system could decide: check again after a push (read only); ask for read access after two unreadable checks; fold rows that are green in every repository into a count.
- (f) Edge cases: empty (pass), one (pass), many columns (pass), many unreadable repositories (M1), long name (pass), missing (pass), conflict between sources (L1), failure (pass), slow (not run: fixed samples), offline (pass), narrow width (pass).
- (g) State machine: unchanged from run 3.
- (h) Delight: nothing marks the moment a red cell turns green.
- (i) Who acts: the owner, on every datum.

## P4 skeptic log and five numbers re-derived

M1 reproduced on two fresh loads in dark theme at 1280 x 860 and 1440 x 900 (the full and running states). The three run 3 fixes held on both loads at all three widths (`skeptic.log`). Nothing was demoted. Numbers from `contract/samples` (`numbers.log`):
1. "2 leaks are open" = `status/full.totals.open_now` 2. pass.
2. "Last check 1 h 27 min ago" = `generated_at` minus `report/full.finished_at` = 1:27:00. pass.
3. "Check began 1 h 30 min ago" = `generated_at` minus sample-api `last_check` = 1:30:00. pass.
4. "open 1 d" and "open 2 h" = `age_ms` of 26.0 h and 2.0 h in `status/full.open_leaks`. pass.
5. "6 shown of 12" while running = 6 runs in `runs/full` of `status/full.totals.runs` 12. pass.

## OPINION
- Let the grid lead on desktop again, either beside To do or above a short To do. One column per repository already says "cannot read", so the separate Cannot read list can be one line.
- Drop the second caption sentence and the running caption; each says what the page already shows.
- Delete the dead `.skip` rule and fix the head comment while touching the file.
- Keep the phone order as it is now: action first, grid under it.

## COVERAGE
| finding | outcome | reason |
|---|---|---|
| M1, L1 to L6 | NEEDS OWNER | the brief is read only: no fix was built; each finding carries its probe for the fix run |

## KEPT (delighter inventory)
- KEPT: merged hatch cells, with one sentence per unknown column (shots/d-full-home-light.png).
- KEPT: shape plus colour in every cell; verdict, pill and menu bar mark agree in every state.
- KEPT: conflict notes on Home for each disagreement of the samples.
- KEPT: the running notice on all three views.
- KEPT: on phone, the action comes first and the grid under it (run 3 N2 fix).

COUNTS blocker=0 high=0 medium=1 low=6 unanswered=0
