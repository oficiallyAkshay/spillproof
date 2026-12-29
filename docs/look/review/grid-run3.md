Gate: FAIL. 3 medium open, no blocker or high. Of the 4 run 2 mediums, M2 and M3 are fixed, M4 is reduced to a low and M1 is fixed for the grid and To do but its fix brought new faults. New this round: the new "Go to the list of open leaks" link is drawn at the bottom of Home, below the list it points to, yet is the fifth Tab stop (N1); on phone To do now sits under the grid, so no action and no way to one is in the first screen (N2); on phone the grid caption runs past the right edge of the grid region and is cut off (N3).
Report: Grid direction of the Spillproof app look, round 3, REVIEW, FULL run of the design runbook (P0 to P7) by one independent reviewer, 3:40 PM EST, Dec 29, 2026. Read only: no page file changed; only this report and the evidence folder were written.

Counts by level (all findings): VISUAL 0, UI 3, UX 3, WORKFLOW 1, PRODUCT 1. Not flagged shallow: the read-only work loop was walked (red cell click, skip link, Tab walk at both widths, how-to in a Repositories row, menu panel and Escape, deep link, bogus view, failed read, scripts off).

## Intake (P0)

- Surface: dashboard or status page with a small workflow (open leak, what to do, check again; cannot read, give read access), drawn as a native Mac window with a menu bar item.
- Job, one sentence: let the owner of the watched repositories see in a glance which check found something in which repository, or could not say, and act on each open leak and each unreadable repository. Source: `docs/look/README.md` direction table and the head comment of `grid/view.mjs`. No program document states the job; UNCONFIRMED, as in runs 1 and 2.
- Who: the owner of the repositories, from the menu bar item or the window, a few times a day.
- Can I rest: yes at both widths (verdict at y 161 at 1280, y 265 on phone). First action: 1280 at y 756 of 841, in the first screen; phone at y 1010 of 901, below the first screen (N2).
- System in force: `shared/base.css` tokens and `shared/parts.mjs`; Grid adds `grid/style.css`.
- Pages: one page; views Home, Repositories, Rules, menu bar panel; 9 sample states; light and dark.
- Truth for numbers: `contract/samples` (unchanged since run 2).
- Code under review: commit f045b76 (the run 2 fixes).
- Budget: one headless browser, one page at a time, every request outside the local static server blocked; closed at the end of each script.

## Run table

Evidence root: `.review/grid-r3-eval/`. Shots are `shots/<d|m>-<state>-<view|menu>-<theme>.png` (d = 1280 wide, m = 390 wide): 144 shots, 9 states x 4 views x 2 themes x 2 widths. Metrics of every shot: `metrics.json`, `cap.log`. Walk: `interaction.txt` (I1 to I11). Skeptic: `skeptic.log`. Numbers: `numbers.log`. Accessibility tree: `aria-home.txt`. Console errors: `console.log` (empty, 0 errors in 144 loads).

| Step | Lane or question | Result | Evidence |
|---|---|---|---|
| P0 | Intake | pass, job UNCONFIRMED (no program document gives it) | this report, Intake |
| P1 | Capture | pass: 144 shots, DOM positions, contrast of every text node, target sizes, Tab walk at both widths, reduced motion, forced colours, failed read, scripts off. Not repeated this round: 10x and long name (no code change touched the table head or sizes) | `cap.log`, `metrics.json`, `interaction.txt` |
| P2 | Lane 1 taste and defaults | pass: one accent, system font, no gradient text or glow; merged hatch cells kept; L6 carried | shots/d-full-home-light.png |
| P2 | Lane 2 information and data truth | pass: five numbers re-derived (P4); caption now names the list only when one exists | `numbers.log`, `metrics.json` |
| P2 | Lane 3 states | finding (L3): running note and caption say the same thing; Repositories and Rules now carry the running notice (run 2 L5 fixed) | shots/d-running-home-light.png, shots/d-running-repos-light.png |
| P2 | Lane 4 interaction | finding (L1): the red File cell now promises only "its finds in the last check" and opens the sample-api row, which lists the find with no action | `interaction.txt` I4, i-cell-click.png |
| P2 | Lane 5 motion and delight | pass: 0 running animations under reduced motion in the running state | `interaction.txt` I9 |
| P2 | Lane 6 design-system drift | pass: the nested how-to is `display: block`, no `::before` mark, 145 px wide; the row summary keeps its grid and mark (run 2 M2 fixed) | `interaction.txt` I3, i-repos-api-howto.png |
| P2 | Lane 7 copy | finding (N1): "Go to the list of 2 open leaks" sits under the list it names | shots/d-full-home-light.png, `interaction.txt` I1 |
| P2 | Lane 8 landing narrative | not applicable: not a landing page | n/a |
| P2 | Lane 9 3D and canvas | not applicable: no canvas | n/a |
| P2 | Lane 10 access and performance | finding (N1): Tab stop 5 is the skip link at y 1335, stop 6 the grid at y 293; contrast pass: 0 text pairs under 4.5 to 1 in 144 shots; 0 buttons under 24 px; Escape closes the menu panel; table has caption, row and column headers, rowspan for merged cells (accessibility-tree check, `aria-home.txt`; limits: no live-region announcements, no screen reader speech). Zoom to 400 percent not run: time box | `interaction.txt` I1, I7, I10, `metrics.json` |
| P2 | Lane 11 workflow | finding (N2): on phone the first action is below the first screen; per-leak and per-unreadable loops unchanged from run 2 | `skeptic.log`, shots/m-full-home-light.png |
| P2 | Lane 12 responsive (practice defaults) | finding (N2, N3): 0 page overflow in 72 of 72 phone shots; caption 687 px wide in a 346 px region (full, running), 422 in 346 (clear) | `interaction.txt` I5, `skeptic.log` |
| P2 | Lane 13 | merged into A1 to A30 below | n/a |
| P2 | Lane 14 product, outcome, workflow (read only) | finding (N2, L1); write steps not run: write | Lane 14 |
| P3 | Judge | pass: findings merged by fix, each with rule, evidence, probe | Findings |
| P4 | Skeptic | pass: N1, N2, N3 re-run on two fresh loads in dark theme, all reproduced; M4 demoted to low (title no longer promises an action); five numbers re-derived | `skeptic.log`, `numbers.log` |
| P5 | Improve | not run: the reviewer is read only by the brief | n/a |
| P6 | Verify | not run: nothing was changed by this run; the run 2 fixes are verified in "Run 2 findings, checked" | n/a |
| P7 | Report | pass | this file |
| Native | Native Mac window lane | not run: the design runbook has no lane for a native Mac window. Run 2 notes against the Apple Human Interface Guidelines still hold; nothing in the window frame changed | n/a |
| A1 | Five-second test | pass: verdict, pill, grid in the top third at 1280 | shots/d-full-home-light.png |
| A2 | Can I rest | pass: verdict colour, words, pill and menu bar mark agree in all 9 states | shots/d-clear-home-light.png, shots/d-unread-home-dark.png |
| A3 | Is anything red | finding (L1): the red File cell in sample-api still leads to a row with no action for that find | `interaction.txt` I4 |
| A4 | Distant read, then click in | pass with L1: both red cells open sample-api in Repositories | i-cell-click.png |
| A5 | Reconcile | pass: answered in lane 2 | `numbers.log` |
| A6 | Lying signal | finding (N1): a "Go to" link placed after its target | `interaction.txt` I1 |
| A7 | Stranger explainer | finding (N3): the caption that names what a cell counts is cut off on phone | `interaction.txt` I5 |
| A8 | Trace the logic | not applicable: no decision logic on the page | n/a |
| A9 | First-time visitor (read only) | pass: Give read access opens in place with its sentence and Check again | shots/d-unread-home-light.png |
| A10 | Expert in a hurry | finding (N1): focus goes from Check all now to the page bottom, then back to the grid; after the skip link, Tab lands on the first To do row (pass) | `interaction.txt` I1, I2 |
| A11 | Hostile network | pass: engine off says so; a failed sample read says "Spillproof could not read its data" with Try again | shots/d-offline-home-light.png, x-abort.png |
| A12 | 10x and 0x | not run: time box; no change since run 2 touched the table head or column sizes (run 2 pass) | n/a |
| A13 | Tab away and back | not run: fixed clock, no polling; nothing can age | n/a |
| A14 | Refresh | finding (L4): state lives in the address, but after the skip link "#todo" stays and rides along to Rules and Repositories | `interaction.txt` I2 |
| A15 | Double click, back, deep link | pass (read-only part): `view=repos&repo=sample-api` opens that row; `view=bogus` marks Home; the write part not run: write | `interaction.txt` I4, I7 |
| A16 | Wrong order | not run: write | n/a |
| A17 | Pre-mortem | finding: a month on, the owner opens the window on a phone-size pane, sees a red verdict and a grid, and has to scroll past the whole grid to find any action (N2) | shots/m-full-home-light.png |
| A18 | Remove one | finding (L3): the running notice twice on Home | `interaction.txt` I6 |
| A19 | Cheap or expensive | finding (N3): a sentence cut mid-word at the region edge reads unfinished | shots/m-full-home-light.png |
| A20 | Error-looking layout | finding (N3) | shots/m-full-home-light.png |
| A21 | Different concept | pass: answered in lane 14 (d) | Lane 14 |
| A22 | Who calls whom | not applicable: not a system diagram | n/a |
| A23 | Code or AI | not applicable: no model-made parts | n/a |
| A24 | Self-diagnosis | pass: answered in lane 11; the unreadable repository names its fix | shots/d-unread-home-light.png |
| A25 | Honest to what is built | pass: every figure is a sample field or a format of one | `numbers.log` |
| A26 | Two layers, one language | not applicable: one layout | n/a |
| A27 | Adversarial text | not run: time box; no change since run 2 touched name rendering (run 2 pass) | n/a |
| A28 | Reduced everything | pass: reduced motion 0 animations; forced colours keep shapes and words (headless emulation, a limit); scripts off now shows only the no-script note (run 2 L4 fixed); print not run: time box | x-forced-colors.png, x-js-off.png |
| A29 | Bar page test | not applicable: not a tool page of the bar family | n/a |
| A30 | Old way | pass: real table, rowspan, caption, native details and summary; a plain in-page anchor for the skip link | `grid/view.mjs` |

Census ledger. Controls found: 9 sample chips and 3 theme chips (outside the app), menu bar item, 3 tabs, Check all now or Try again or Stop, skip link (new, Home with open leaks), repository buttons in the grid head (5), red-cell buttons (2), repository buttons in To do (2) and Cannot read (1), how-to disclosures (2) and Give read access (1), each with Check again, Repositories rows (5 disclosures) with nested how-to, menu panel Check all now and Open Spillproof. Surfaces opened: menu panel, how-to in Repositories, skip link target, Repositories from a red cell, running state on all three views, deep link, bogus view, failed read, scripts off. Not reachable: the 7 earlier checks behind "5 shown of 12" (no control).

## Run 2 findings, checked

| Run 2 id | Now | Evidence |
|---|---|---|
| M1 Tab reads To do before the grid at 1280 | fixed for grid and To do: DOM and drawn order now match (grid y 289, To do y 710; Tab grid then To do). The fix added a skip link whose drawn place breaks the same rule (N1) and dropped To do first on phone (N2) | `interaction.txt` I1 |
| M2 nested how-to takes the row layout | fixed: `display: block`, `::before` none, 145 px | `interaction.txt` I3, i-repos-api-howto.png |
| M3 caption points to a list that is not there | fixed: the list sentence shows only with open leaks and names no direction ("listed under To do") | `metrics.json` caption per state |
| M4 red File cell promises "see the leak and what to do" | reduced to low (L1): the title now says "its finds in the last check", which is true; the row still offers no action for the File find | `interaction.txt` I4 |
| L1 sample-site twice on Home with contrary actions | open, now also in one Repositories row: Give read access and "File to keep private, open 2 h / Remove it from the files", no conflict note there (in L1 here) | `interaction.txt` I6 |
| L2 "Cannot read" three times in one row | fixed: once in the summary | i-repos-site.png |
| L3 running repeats; "5 shown of 12" no control | partly: bead shows "Checking" once; note and caption still repeat; no control to the rest (L3 here) | `interaction.txt` I6 |
| L4 scripts off loading line | fixed: only the no-script note shows | x-js-off.png |
| L5 Repositories and Rules while running | fixed: both carry "A check is running. These figures are from the last finished check." | shots/d-running-repos-light.png, shots/d-running-rules-light.png |
| L6 "Older commits" drawn as a kind of find | open, class C, owner's call (L5 here) | shots/d-full-home-light.png |

## Findings

| id | severity | level | class | one line |
|---|---|---|---|---|
| N1 | medium | UI | A | The skip link is drawn at the bottom of Home, below its target, but is Tab stop 5 before the grid |
| N2 | medium | UX | B | On phone To do moved under the grid: no action and no way to one in the first screen |
| N3 | medium | UI | A | On phone the grid caption is as wide as the table and is cut off at the region edge |
| L1 | low | PRODUCT | B | Red File cell and sample-site rows: finds and actions disagree, with no conflict note in Repositories |
| L2 | low | UX | A | Running: the "last finished check" notice and the caption say the same thing |
| L3 | low | UX | A | "5 shown of 12" has no way to the other 7 checks |
| L4 | low | WORKFLOW | A | "#todo" stays in the address after the skip link and follows to other views |
| L5 | low | UI | C | "Older commits" is a scope, drawn as a kind of find with a green mark per repository (carried) |

### N1 medium: the skip link is drawn last but focused early
- Current: `skip(d)` puts `<p class="skip">` before `.o-grid` in the DOM, but `.homepad > * { order: 5 }` gives it no lower order, so it draws after the beads: y 1334 at 1280 (grid y 289), y 2025 on phone (grid y 406). Tab: Check all now, then the skip link at y 1335, then the grid at y 293. `interaction.txt` I1, `skeptic.log`.
- Result: the link that should save a scroll sits below the list it points to, and a keyboard user is sent to the page bottom and back. The same fault class as run 2 M1, moved to a new element.
- Expected: lane 10, WCAG 2.4.3 focus order and 1.3.2 meaningful sequence; lane 7, a "Go to" link precedes its target.
- Probe: on Home in the full state, drawn y of `.skip` is less than drawn y of `.o-grid`; expect true at 1280 and 390.

### N2 medium: on phone the first action left the first screen
- Current: the fix removed the phone rule that drew To do first (commit 6cc4a11 put it there on purpose). Phone, full state: grid y 406, To do y 916, first action y 1010, screen bottom 901; leak state first action y 954; running y 958. In run 2 To do was at y 406 with its first action in the first screen. The skip link meant to bridge this is at y 2025 (N1). `skeptic.log`.
- Result: on a narrow window the owner sees the red verdict and a grid that scrolls sideways, and must scroll past all seven check rows to act.
- Expected: lane 11 and lane 12: the main action of a work loop is in the first screen at phone width; a fix of one finding does not undo an earlier deliberate choice.
- Probe: at 390 x 844, full state, drawn y of the first `.todo .step summary` is less than the visible bottom of `.scroll`, or a visible link to `#todo` is; expect true.
- Ask: class B, no question. Two ways: draw To do first on phone again while keeping DOM order equal to drawn order at each width, or keep grid first and place the skip link above the grid (fixes N1 too).

### N3 medium: the caption is cut off on phone
- Current: the `<caption>` takes the table width (687 px in full and running, 422 px in clear) inside a 346 px scrolling region; "Each cell counts the finds of the last check in that repo" ends at the region edge with no ellipsis. `interaction.txt` I5, shots/m-full-home-light.png. Likely present in run 2 as well; not reported there.
- Result: the one sentence that names what a cell counts (the run 1 H2 fix) cannot be read on phone without scrolling the grid sideways.
- Expected: lane 12, text is never clipped at phone width; A7, a stranger can read the legend.
- Probe: at 390, full state, `.gcap` right edge is not past `.gridwrap` right edge; expect true (today 342 px past).

### Low and polish line (at most 5 lines)
- L1 the red File cell opens sample-api, which lists "File to keep private: 1" with no action; the open file leak is in sample-site, whose Repositories row offers both Give read access and "Remove it from the files" with no conflict note (`interaction.txt` I4, I6). The samples disagree (known); the page could say so in the row, as Home does.
- L2 running: "A check is running. The list and the grid show the last finished check." and the caption "The grid shows the last finished check." (`interaction.txt` I6); L3 "5 shown of 12" with no control to the rest.
- L4 after the skip link the address keeps "#todo", which follows to `view=rules#todo` and `view=repos` (`interaction.txt` I2).
- L5 "Older commits" row: a scope drawn as a kind of find with green marks; class C, the owner's call.

## Lane 14 (read only)

- (a) Outcome: no private data stays public in any watched repository; for the owner.
- (b) Success measure: open leaks at zero and every repository read. Home shows both: the verdict and the Cannot read list.
- (c) Per leak: 1 glance, 1 click on the how-to, 1 click Check again; on phone add a scroll past the grid (N2). Per unreadable repository: 1 click Give read access, 1 click Check again. Per red cell: 1 click to the repository row; for the File cell no action there (L1).
- (d) Five outside ideas: the red cell opens its how-to in place; a "since last look" mark on new red cells; batch Check again; snooze with an expiry; a compact "2 to do" bar pinned above the grid on narrow widths.
- (e) The system could decide: re-check after a push (read only); ask for read access after two unreadable checks; fold all-green rows to a count.
- (f) Edge cases: empty, one, many (run 2 pass), long name (run 2 pass), missing (pass), conflict between sources (L1), failure (pass), slow (not run: fixed samples), offline (pass), narrow width (N2, N3).
- (g) State machine unchanged from run 2; the running state now marks all three views as the last finished check.
- (h) Delight: the moment a red cell turns green is still unmarked.
- (i) Who acts: the owner, on every datum.

## P4 skeptic log and five numbers re-derived

N1, N2, N3 reproduced on two fresh loads each in dark theme (`skeptic.log`); N3 does not show in the leak state, where the table fits. M4 demoted to low: the title no longer makes the promise the finding was about. Numbers from `contract/samples` (`numbers.log`):
1. "2 leaks are open" = `status/full.totals.open_now` 2. pass.
2. "Last check 1 h 27 min ago" = 09:30 (`generated_at`) minus 08:03 (`report/full.finished_at`). pass.
3. "Check began 1 h 30 min ago" = 09:30 minus 08:00 (`repositories/full` sample-api `last_check`). pass.
4. "open 1 d" = 93,600,000 ms and "open 2 h" = 7,200,000 ms, `status/full.open_leaks`. pass.
5. "6 shown of 12" in the running state = 6 sample runs of `status/full.totals.runs` 12. pass.

## OPINION
- Remove the skip link once To do is in the first screen at every width; one ordering rule per width is less than a link that patches it.
- Say the sample-site conflict once per place it shows (Home has it; Repositories does not), then the owner never has to compare two rows.
- Drop the running caption; the note above the grid already says it.
- Keep the grid first on desktop: it is the one thing no other direction draws.

## COVERAGE
| finding | outcome | reason |
|---|---|---|
| N1 to N3, L1 to L5 | NEEDS OWNER | the brief is read only: no fix was built; each finding carries its probe for the fix run |

## KEPT (delighter inventory)
- KEPT: merged hatch cells, one sentence per unknown column (shots/d-full-home-light.png).
- KEPT: shape plus colour in every cell; verdict, pill and menu bar mark agree in every state.
- KEPT: conflict notes on Home for each disagreement of the samples.
- KEPT: the running notice now on all three views.

COUNTS blocker=0 high=0 medium=3 low=5 unanswered=0
