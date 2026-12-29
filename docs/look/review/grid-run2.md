Gate: FAIL. 4 medium open, no blocker or high. All 16 findings of run 1 are fixed or reduced to a low. New this round: at 1280 the Tab order runs To do before the grid, against the drawn order (M1); the how-to inside a Repositories row takes on the row layout and a second disclosure mark (M2); the grid caption says "the list of open leaks is below the grid" where it is above (phone) or absent (clear, thin, one not read) (M3); the "File to keep private" red cell promises "see the leak and what to do" and opens a row with no action for that find (M4).
Report: Grid direction of the Spillproof app look, round 2, REVIEW, FULL run of the design runbook (P0 to P7) by one independent reviewer, 3:16 PM EST, Dec 29, 2026. Read only: no page file changed; only this report and the evidence folder were written.

Counts by level (all findings): VISUAL 1, UI 4, UX 3, WORKFLOW 1, PRODUCT 1. Not flagged shallow: the read-only work loop was walked (red cell click, Enter on a red cell, Give read access opened, menu panel and Escape, deep link, bogus view, failed read, scripts off).

## Intake (P0)

- Surface: dashboard or status page with a small workflow (open leak, what to do, check again; cannot read, give read access), drawn as a native Mac window with a menu bar item.
- Job, one sentence: let the owner of the watched repositories see in a glance which check found something in which repository, or could not say, and act on each open leak and each unreadable repository. Source: `docs/look/README.md` direction table and the head comment of `grid/view.mjs`. No program document states the job; UNCONFIRMED, as in run 1.
- Who: the owner of the repositories, from the menu bar item or the window, a few times a day.
- Can I rest: yes. 1280: verdict at 161 px, grid at 293, To do at 710 of 860 (first row in view). 390: verdict at 265, To do at 406, first action in the first screen; grid at 908.
- System in force: `shared/base.css` tokens and `shared/parts.mjs`; Grid adds `grid/style.css`.
- Pages: one page; views Home, Repositories, Rules, menu bar panel; 9 sample states; light and dark.
- Truth for numbers: `contract/samples`.
- Budget: one headless browser, one page at a time, every request outside the local static server blocked; closed at the end of each script.

## Run table

Evidence root: `.review/grid-r2-eval/`. Shots are `shots/<d|m>-<state>-<view|menu>-<theme>.png` (d = 1280 wide, m = 390 wide): 144 shots, 9 states x 4 views x 2 themes x 2 widths. Metrics of every shot: `metrics.json`, `cap.log`, `summary.txt`. Walk: `interaction.txt`, `int-run.log`, `int-run2.log`. Skeptic: `skeptic.log`. Numbers: `numbers.log`. Console errors: `console.log` (empty, 0 errors in 144 loads).

| Step | Lane or question | Result | Evidence |
|---|---|---|---|
| P0 | Intake | pass, job UNCONFIRMED (no program document gives it) | this report, Intake |
| P1 | Capture | pass: 144 shots, DOM metrics, contrast of every text node, target sizes, focus walk, reduced motion, forced colours, 10x and long name, failed read, scripts off | `cap.log`, `metrics.json`, `interaction.txt` |
| P2 | Lane 1 taste and defaults | finding (L2); merged cells with a hatch read as "no data here" and cut 14 repeated words to 2; one accent, system font, no gradient text or glow | shots/d-full-home-light.png |
| P2 | Lane 2 information and data truth | finding (M3, M4); five numbers re-derived, all pass (P4) | `numbers.log`, shots/d-full-home-light.png |
| P2 | Lane 3 states | finding (L3, L5); running marks the grid as the last finished check; empty and no-record Rules say "Not checked yet" | shots/d-running-home-light.png, shots/d-empty-rules-light.png |
| P2 | Lane 4 interaction | finding (M4); red cells are buttons, mouse and Enter both open the repository row | `interaction.txt` I1, I4, i-cell-click.png |
| P2 | Lane 5 motion and delight | pass: 0 animations under reduced motion in the running state | `int-run2.log` I10 |
| P2 | Lane 6 design-system drift | finding (M2): `.rrow summary` rules reach the nested how-to summary | i-cell-click.png, `skeptic.log` S2 |
| P2 | Lane 7 copy | finding (M3, L1, L3) | shots/d-clear-home-light.png, shots/m-full-home-light.png |
| P2 | Lane 8 landing narrative | does not fit: not a landing page | n/a |
| P2 | Lane 9 3D and canvas | does not fit: no canvas | n/a |
| P2 | Lane 10 access and performance | finding (M1); contrast pass: 0 text pairs under 4.5 to 1 in 144 shots; merged "Cannot read this repository" 6.92 light, 8.61 dark; 0 buttons under 24 px (menu bar item fixed); focus ring 2 px solid on every stop, no trap; table has row and column headers and a caption; merged cells use rowspan (accessibility tree in `aria-grid.txt`); limits: no screen reader speech, no zoom run this round | `interaction.txt` I3, `aria-grid.txt`, `metrics.json` |
| P2 | Lane 11 workflow | pass: an unreadable repository now has a "Cannot read" row with Give read access and Check again | shots/d-unread-home-light.png, i-grant.png |
| P2 | Lane 12 responsive (practice defaults) | pass: 0 page overflow in 72 of 72 phone shots; sticky check column 92 px, sample-api head 225 to 335 inside 368; To do first on phone. Limit: sticky header on phone not measured (the scroll probe was inconclusive) | shots/m-full-home-light.png, `interaction.txt` I7 |
| P2 | Lane 13 | merged into A1 to A30 below | n/a |
| P2 | Lane 14 product, outcome, workflow (read only) | finding (M4, L1); write steps not run: write | Lane 14 |
| P3 | Judge | pass: findings merged by fix, each with rule, evidence, probe | Findings |
| P4 | Skeptic | pass: M1 to M4 and L1 to L3 re-run on two fresh loads, all reproduced; nothing demoted; five numbers re-derived | `skeptic.log` |
| P5 | Improve | not run: the reviewer is read only by the brief | n/a |
| P6 | Verify | not run: nothing was changed | n/a |
| P7 | Report | pass | this file |
| Native | Native Mac window lane | not run: the design runbook has no lane for a native Mac window. Checked by eye against the Apple Human Interface Guidelines, notes below, not counted | shots/d-full-home-light.png, shots/d-full-menu-light.png |
| A1 | Five-second test | pass: verdict, pill, grid in the top third at 1280 | shots/d-full-home-light.png |
| A2 | Can I rest | pass: verdict colour, words, pill and menu bar mark agree in all 9 states | shots/d-clear-home-light.png, shots/d-unread-home-dark.png |
| A3 | Is anything red | finding (M4): the red File cell in sample-api has no open leak or action behind it | shots/d-full-home-light.png, `skeptic.log` S4 |
| A4 | Distant read, then click in | finding (M4) | i-cell-click.png |
| A5 | Reconcile | pass: report line and grid now carry a conflict note; Home and Repositories times are labelled finish and start | `numbers.log` |
| A6 | Lying signal | finding (M3): a caption points to a list that is not there | shots/d-clear-home-light.png |
| A7 | Stranger explainer | pass: the caption names what a cell counts | shots/d-full-home-light.png |
| A8 | Trace the logic | does not fit: no decision logic on the page | n/a |
| A9 | First-time visitor (read only) | pass: Give read access opens in place with its sentence and Check again | i-grant.png |
| A10 | Expert in a hurry | finding (M1): Tab reaches To do (y 748) before the grid (y 289) at 1280; Escape closes the menu panel | `interaction.txt` I3, I6 |
| A11 | Hostile network | pass: engine off says so with Try again; a failed sample read shows "could not read its data" and Try again | shots/d-offline-home-light.png, x-abort.png |
| A12 | 10x and 0x | pass: 50 columns scroll inside the region (6241 in 1026), header row 64 px with a 160 character name, header and check column stick; 0x says so in words | x-10x.png, x-10x-scrolled.png |
| A13 | Tab away and back | not run: fixed clock, no polling; nothing can age | n/a |
| A14 | Refresh | pass: state, theme, view and repository live in the address | `interaction.txt` I1 |
| A15 | Double click, back, deep link | pass (read-only part): `view=repos&repo=sample-api` opens that row; `view=bogus` marks Home; the write part not run: write | `interaction.txt` I5 |
| A16 | Wrong order | not run: write | n/a |
| A17 | Pre-mortem | finding: a month on, the owner clicks the red File cell, finds no action, and closes the window while the open file leak sits in sample-site (M4) | i-cell-click.png |
| A18 | Remove one | finding (L2, L3): "Cannot read" three times in one Repositories row; the running notice twice on Home | `skeptic.log` S5, S6 |
| A19 | Cheap or expensive | pass except M2 (a stretched how-to with two marks reads unfinished) | i-cell-click.png |
| A20 | Error-looking layout | finding (M2) | i-cell-click.png |
| A21 | Different concept | pass: unchanged from run 1 | n/a |
| A22 | Who calls whom | does not fit: not a system diagram | n/a |
| A23 | Code or AI | does not fit: no model-made parts | n/a |
| A24 | Self-diagnosis | pass: the unreadable repository names its fix | shots/d-unread-home-light.png |
| A25 | Honest to what is built | pass: every figure is a sample field or a format of one | `numbers.log` |
| A26 | Two layers, one language | does not fit: one layout | n/a |
| A27 | Adversarial text | pass (read-only part): the 160 character accented name is text, cut with an ellipsis, full name in the title | x-10x.png |
| A28 | Reduced everything | finding (L4): reduced motion pass; forced colours keep shapes and words (headless emulation, a limit); scripts off still shows "Reading the contract samples…" above the new no-script note | x-forced-colors.png, x-js-off.png |
| A29 | Bar page test | does not fit: not a tool page of the bar family | n/a |
| A30 | Old way | pass: real table, rowspan, caption, native details and summary | `grid/view.mjs` |

Census ledger. Controls found: 9 sample chips and 3 theme chips (outside the app), menu bar item, 3 tabs, Check all now or Try again or Stop, repository buttons in the grid head (5), red-cell buttons (2), repository buttons in To do (2) and Cannot read (1), how-to disclosures (2) and Give read access (1), each with Check again, Repositories rows (5 disclosures), menu panel Check all now and Open Spillproof. Surfaces opened: menu panel, how-to, Give read access, Repositories from a red cell and from a column head, running state, deep link. Not reachable: the 7 earlier checks behind "5 shown of 12" (no control).

## Run 1 findings, checked

| Run 1 id | Now | Evidence |
|---|---|---|
| H1 Rules "None found" when nothing read | fixed: empty and no-record Rules say "Not checked yet" | shots/d-empty-rules-light.png, shots/d-norecord-rules-light.png |
| H2 cell count unnamed, disagrees with To do | fixed by its probe (caption "Each cell counts the finds of the last check"); the leftover click path is M4 | shots/d-full-home-light.png |
| M1 "5 of 5 checked" vs "Not checked yet" | fixed: conflict note under the report line | shots/d-full-home-light.png |
| M2 two times for one check | fixed: Repositories says "Check began 1 h 30 min ago", Home "Last check 1 h 27 min ago" (finish); both true | `numbers.log` |
| M3 old grid shown as current while running | fixed: running note and caption; leftover repeat is L3 | shots/d-running-home-light.png |
| M4 no action for an unreadable repository | fixed: Cannot read list with Give read access | shots/d-unread-home-light.png |
| M5 red cell leads nowhere | fixed: the cell is a button to the repository row; what it opens is M4 | `interaction.txt` I1, I4 |
| M6 phone grid | fixed: check column 92 px, two repositories in view, To do first | shots/m-full-home-light.png |
| M7 repeated cell words | fixed on Home (one merged cell per column); Repositories leftover is L2 | shots/d-full-home-light.png |
| M8 long name, many repositories | fixed: header 64 px with a 160 character name; header and column stick | x-10x-scrolled.png |
| L1 menu bar item under 24 px | fixed: 0 buttons under 24 px | `metrics.json` |
| L2 "(EST)" and "5 of 12" | partly: zone gone; "5 shown of 12" still has no way to the rest (in L3) | shots/d-full-home-light.png |
| L3 no h1, repeated Rules heading, bogus view | fixed: "Repositories 5", "What Spillproof checks", bogus marks Home | `interaction.txt` I5 |
| L4 scripts off | partly: a no-script note was added; the loading line stays (L4 here) | x-js-off.png |
| L5 no disclosure mark, "Nothing to list." | fixed: marks added, unreadable row says why; the mark leaks into the how-to (M2) | i-cell-click.png |
| L6 "Older commits" drawn as a kind of find | open, class C, owner's call (L6 here) | shots/d-full-home-light.png |

## Findings

| id | severity | level | class | one line |
|---|---|---|---|---|
| M1 | medium | UI | A | At 1280 the Tab order reads To do before the grid, against the drawn order |
| M2 | medium | VISUAL | A | The how-to inside an open Repositories row takes the row grid and a second disclosure mark |
| M3 | medium | UX | A | Caption says the open leaks list is below the grid; on phone it is above, in 3 states there is none |
| M4 | medium | PRODUCT | B | The red File cell promises "see the leak and what to do" and opens a row with no action for it |
| L1 | low | WORKFLOW | B | sample-site is listed twice on Home with two contrary actions and no link between them |
| L2 | low | UI | A | Repositories row of an unreadable repository says "Cannot read" three times |
| L3 | low | UX | A | Running: notice twice on Home, "Checking" twice in one bead; "5 shown of 12" has no way to the rest |
| L4 | low | UX | A | Scripts off: "Reading the contract samples…" stays above the no-script note |
| L5 | low | UI | A | While a check runs, Repositories and Rules show the last finds with no "last finished" mark |
| L6 | low | UI | C | "Older commits" is a scope, drawn as a kind of find with a green mark per repository (carried) |

### M1 medium: focus order differs from the drawn order
- Current: `.homepad` uses CSS `order` to draw the grid (y 289) above To do (y 710) at 1280, but the DOM keeps To do first; Tab goes Check all now, To do rows, Cannot read, then jumps up to the grid. `interaction.txt` I3, `skeptic.log` S1.
- Result: a keyboard or screen reader user meets the list before the grid that the eye sees first; the page scrolls down then back up.
- Expected: lane 10, WCAG 2.4.3 focus order and 1.3.2 meaningful sequence: visual order and reading order match.
- Probe: at 1280, `.o-todo` follows `.o-grid` in the DOM, or the order is the same at both widths; expect true.

### M2 medium: the nested how-to inherits the row layout
- Current: `.rrow summary` (grid of 14 px, 120 px, ...) and `.rrow summary::before` ("▸", "▾") also match the how-to summary inside `.rbody`; "Replace the secret" draws as a 339 px box with a stray "▾" before it and the chevron after it. `skeptic.log` S2, `i-cell-click.png`.
- Result: two disclosure marks on one control and a stretched button; reads unfinished; the how-to looks different here than on Home.
- Expected: lane 6, one look for one part (the how-to on Home).
- Probe: `.rrow .rbody summary` computed `display` not grid and `::before` content none; expect true.

### M3 medium: the caption points to a list that is not there
- Current: "The list of open leaks is below the grid." shows in every state with a grid: on phone the list is above (To do y 406, grid y 908); in All clear, Thin and One not read there is no open leaks list at all. `skeptic.log` S3, S3b.
- Result: a false sentence under the main figure of the page; the viewer looks for a list that does not exist.
- Expected: lane 7 and A6, a caption never states a layout or a thing that is not drawn.
- Probe: caption mentions the list only when `.todo:not(.blindsec)` exists, and says "above" or no direction on phone; expect true.

### M4 medium: the red File cell leads to no action
- Current: full state, the red "1" for File to keep private in sample-api has the title "Open sample-api: see the leak and what to do"; it opens the sample-api row, which lists "File to keep private: 1" and only the key leak's action. The open file leak is in sample-site (To do). `skeptic.log` S4, `i-cell-click.png`. The sample disagreement is the README's known fault; the promise in the title is the page's.
- Result: the most important mark on the page leads to a dead end for one of its two red cells; the owner can conclude the file find needs nothing.
- Expected: lane 4, click-through from every metric to proof; A3.
- Probe: for each `.gc.leak`, the opened row has a `.mine` action for that kind, or the cell title does not promise one; expect true.
- Ask: class B, no question.

### Low and polish line (at most 5 lines)
- L1 sample-site in To do ("Remove it from the files", with a conflict note) and in Cannot read ("Give read access") with no link between the two rows (shots/m-full-home-dark.png); L2 Repositories sample-site summary "Cannot read Cannot read Cannot read" (`skeptic.log` S5).
- L3 running: "A check is running..." as a note and again as the caption; first bead "Checking | Checking now"; "5 shown of 12" with no control to the rest (`skeptic.log` S6).
- L4 scripts off: "Reading the contract samples…" stays for ever above the no-script note (x-js-off.png); L5 running state: Repositories "2 finds" and Rules "sample-api 1" with no last-finished mark (shots/d-running-repos-light.png, shots/d-running-rules-light.png).
- L6 "Older commits" row: a scope drawn as a kind of find with green marks; class C, the owner's call.

## Lane 14 (read only)

- (a) Outcome: no private data stays public in any watched repository; for the owner.
- (b) Success measure: open leaks at zero and every repository read. Home now shows both: the verdict and the Cannot read list.
- (c) Per leak: 1 glance, 1 click on the how-to, 1 click Check again. Per unreadable repository: 1 click Give read access, 1 click Check again. Per red cell: 1 click, then for the File cell no action (M4).
- (d) Five outside ideas: the red cell opens its how-to in place; a "since last look" mark on new red cells; batch Check again; snooze with an expiry; read access granted from the merged cell.
- (e) The system could decide: re-check after a push (read only); ask for read access after two unreadable checks; fold all-green rows to a count.
- (f) Edge cases: empty, one, many (pass), long name (pass), missing (pass), conflict between sources (M4, L1), failure (pass), slow (not run: fixed samples), offline (pass).
- (g) State machine unchanged from run 1 except the running state now marks the grid and list as the last finished check.
- (h) Delight: the moment a red cell turns green is still unmarked.
- (i) Who acts: the owner, on every datum.

## P4 skeptic log and five numbers re-derived

M1 to M4, L1 to L3 reproduced on two fresh loads (`skeptic.log`); none demoted. Numbers from `contract/samples` (`numbers.log`):
1. "2 leaks are open" = `status/full.totals.open_now` 2. pass.
2. "Last check 1 h 27 min ago" = 09:30 minus 08:03 (`report/full.finished_at`). pass.
3. "Check began 1 h 30 min ago" = 09:30 minus 08:00 (`repositories/full.last_check`, a start time, now labelled). pass.
4. "open 1 d" = 93,600,000 ms (26 h, floor to days) and "open 2 h" = 7,200,000 ms, `status/full.open_leaks`. pass.
5. "5 shown of 12" = 6 sample runs minus the running row = 5, of `status/full.totals.runs` 12; running state "6 shown of 12". pass.

## Native Mac window (not run, notes against the Apple Human Interface Guidelines, not counted)
- Menu bar extra: a monochrome mark with the open count, and a short popover with two buttons, fits the menu bar extra guidance; Escape closes it.
- Toolbar: segmented control fits; a filled blue "Check all now" in the toolbar is still uncommon on the Mac, where toolbar items are usually borderless.
- Content: underlined link-style names and red-cell buttons read as a web page; a Mac table selects a row or cell and shows detail in an inspector.
- Window: traffic lights and unified title bar fit; no window title, which the guidelines expect unless the toolbar names the content.

## COVERAGE
| finding | outcome | reason |
|---|---|---|
| M1 to M4, L1 to L6 | NEEDS OWNER | the brief is read only: no fix was built; each finding carries its probe for the fix run |

## KEPT (delighter inventory)
- Merged hatch cells: one sentence per unknown column instead of seven.
- Shape plus colour in every cell; verdict, pill and menu bar mark agree in every state.
- Conflict notes for each disagreement of the samples.

COUNTS blocker=0 high=0 medium=4 low=6 unanswered=0
