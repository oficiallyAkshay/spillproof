Gate: FAIL
Report: Grid direction of the Spillproof app look, REVIEW, FULL run of the design runbook (P0 to P7) by one independent reviewer, 2:52 PM EST, Dec 29, 2026. Read only: no page file changed; only this report and the evidence folder were written.

Counts by level (all findings): VISUAL 2, UI 7, UX 4, WORKFLOW 2, PRODUCT 1. Not flagged shallow: the read-only work loop was walked (how-to opened, column head click, Check all now, Stop, menu panel, deep link and reload).

## Intake (P0)

- Surface: dashboard or status page with a small workflow (open leak, what to do, check again), drawn as a native Mac window with a menu bar item.
- Job, one sentence: let the owner of the watched repositories see in a glance which checks found something in which repository, or could not say, and act on each open leak. Source: `docs/look/README.md` (direction table: "Coverage is the spine") and the head comment of `grid/view.mjs`. No program document states the job in one sentence, so the job is UNCONFIRMED; both readings were tested (work page: fix the open leak; progress page: can I rest).
- Who: the owner of the repositories, from the menu bar item or the window, a few times a day.
- Can I rest: yes at 1280 (verdict at 161 px, red or green, matches the pill and the menu bar mark in all 9 states). At 390 the verdict is in the first view, the action list is not (To do starts at 789 px of 844).
- System in force: `shared/base.css` tokens and `shared/parts.mjs`; Grid adds `grid/style.css`.
- Pages: one page; views Home, Repositories, Rules, menu bar panel; 9 sample states (8 named in the brief plus Engine off); light and dark both declared.
- Truth for numbers: `contract/samples`.
- Budget: one headless browser (light page), one page at a time, guard of the design runbook installed on every context.

## Run table

Evidence root: `.review/grid-r1/`. Shots are `shots/<d|m>-<state>-<view|menu>-<theme>.png` (d = 1280 wide, m = 390 wide): 144 shots, 9 states x 4 views x 2 themes x 2 widths. Metrics of every shot: `metrics.json`, `cap.log`.

| Step | Lane or question | Result | Evidence |
|---|---|---|---|
| P0 | Intake | pass, job UNCONFIRMED (no program document gives it) | this report, Intake |
| P1 | Capture | pass: 144 shots, DOM metrics, contrast of every text node, focus walk, forced states, 10x data, failed read, scripts off | `cap.log`, `metrics.json`, `forced.json` |
| P2 | Lane 1 taste and defaults | finding (M7, L6); no gradient text, no glow, one accent, system font, modest radii | shots/d-full-home-light.png |
| P2 | Lane 2 information and data truth | finding (H2, M1, M2); five numbers re-derived, see P4 | shots/d-full-home-light.png, shots/d-full-repos-light.png |
| P2 | Lane 3 states | finding (H1, M3); state machine below | shots/d-running-home-light.png, shots/d-empty-rules-light.png |
| P2 | Lane 4 interaction | finding (M5) | interaction.txt, shots/i-col-click.png |
| P2 | Lane 5 motion and delight | pass: one spinner, stopped under reduced motion (measured animation-name none on 3 of 3) | forced.json |
| P2 | Lane 6 design-system drift | finding (L5): Repositories rows have no disclosure mark, the how-to summary has one | shots/d-full-repos-dark.png |
| P2 | Lane 7 copy | finding (L2, L3) | shots/d-clear-home-light.png, shots/d-full-rules-light.png |
| P2 | Lane 8 landing narrative | does not fit: not a landing page | n/a |
| P2 | Lane 9 3D and canvas | does not fit: no canvas | n/a |
| P2 | Lane 10 access and performance | finding (L1, L3); contrast pass: 0 text pairs under 4.5 to 1 in 144 shots, light and dark; focus ring 2 px solid on all 28 stops, no trap; zoom proxy (320 wide, root 200 percent) has no sideways page scroll; accessibility-tree check run on the grid (row header, then cells "None found", "1", "Not yet", "Not read"); limits: no live-region speech, no VoiceOver role speech | focus-walk.txt, interaction.txt, shots/x-zoom-320.png |
| P2 | Lane 11 workflow | finding (M4, M3); answers A24 | shots/d-unread-home-light.png |
| P2 | Lane 12 responsive (practice defaults) | finding (M6); no page overflow at 390 in 72 of 72 shots | shots/m-full-home-light.png, metrics.json |
| P2 | Lane 13 | merged into A1 to A30 below | n/a |
| P2 | Lane 14 product, outcome, workflow (read only) | finding (H2, M4, M5); answers A21; write steps not run: write | this report, Lane 14 |
| P3 | Judge | pass: findings merged by fix, each with rule, evidence, probe | Findings |
| P4 | Skeptic | pass: every HIGH and MEDIUM re-run on two fresh loads, all reproduced; nothing demoted; five numbers re-derived | skeptic.log |
| P5 | Improve | not run: the reviewer is read only by the brief; three directions in text given under Opinion | n/a |
| P6 | Verify | not run: nothing was changed | n/a |
| P7 | Report | pass | this file |
| Native | Native Mac window lane | not run: the design runbook has no lane for a native Mac window. Checked by eye against the Apple Human Interface Guidelines, notes below, not counted | shots/d-full-home-light.png, shots/d-full-menu-light.png |
| A1 | Five-second test | pass: verdict, pill and grid in the top third at 1280 | shots/d-full-home-light.png |
| A2 | Can I rest | pass: verdict colour, words and menu bar mark agree in all 9 states | shots/d-clear-home-light.png, shots/d-unread-home-dark.png |
| A3 | Is anything red | finding: a red cell sits in a repository that the To do does not list for that kind (H2) | shots/d-full-home-light.png |
| A4 | Distant read, then click in | finding (M5) | interaction.txt |
| A5 | Reconcile | finding (H2, M1, M2); answered in lane 2 | skeptic.log |
| A6 | Lying signal | finding: "None found" under every rule when nothing is watched or nothing is recorded (H1) | shots/d-empty-rules-light.png, shots/d-norecord-rules-light.png |
| A7 | Stranger explainer | finding: the grid has no caption saying what a cell counts (part of H2); the rest is plain words | shots/d-full-home-light.png |
| A8 | Trace the logic | does not fit: the page shows no decision logic | n/a |
| A9 | First-time visitor (read only) | pass: the how-to opens in the window (box 981 to 1251 of 1280) with the fix and Check again | shots/i-howto-open.png |
| A10 | Expert in a hurry | pass: every control by Tab in reading order; Escape closes the menu panel and the how-to; the grid region takes focus to scroll | focus-walk.txt |
| A11 | Hostile network | pass: engine off shows one sentence and Try again; a failed sample read shows "could not read its data" and Try again, draws nothing as clear | shots/d-offline-home-light.png, shots/x-abort-runs.png |
| A12 | 10x and 0x | finding (M8); 0x pass: empty and no-record states say so in words | shots/x-10x.png, shots/d-empty-home-light.png |
| A13 | Tab away and back | not run: the sample page has a fixed clock and no polling; nothing can age | n/a |
| A14 | Refresh | pass: state, theme, view and selected repository live in the address and survive a reload | interaction.txt |
| A15 | Double click, back, deep link | pass (read-only part): deep link to Repositories with sample-site opens that row; the write part not run: write | interaction.txt |
| A16 | Wrong order | not run: write (Stop before Check needs a running check the samples cannot start) | n/a |
| A17 | Pre-mortem | finding: a month on, the owner fixes the file leak in sample-api because the grid shows it there, while the open one is in sample-site (H2); or never grants read access because nothing asks (M4) | shots/d-full-home-light.png |
| A18 | Remove one | finding (M7, L3) | shots/d-full-home-light.png, shots/d-full-repos-dark.png |
| A19 | Cheap or expensive | pass: system font, native-like controls, one accent; nothing reads cheap | shots/d-full-home-dark.png |
| A20 | Error-looking layout | finding (M8): the header row grows to 15 lines with one long name | shots/x-10x.png |
| A21 | Different concept | pass with note: a checks by repository grid is new among the four directions; answered in lane 14 (d) | Lane 14 |
| A22 | Who calls whom | does not fit: not a system diagram | n/a |
| A23 | Code or AI | does not fit: no model-made parts | n/a |
| A24 | Self-diagnosis | finding: answered in lane 11 (M4) | shots/d-unread-home-light.png |
| A25 | Honest to what is built | pass: every figure is a sample field or a format of one; Check all now and Stop only switch samples, as the README says | `docs/look/README.md` |
| A26 | Two layers, one language | does not fit: one layout only | n/a |
| A27 | Adversarial text | pass (read-only part): every name goes through the escape function; the 160 character accented name rendered as text | shots/x-10x.png |
| A28 | Reduced everything | finding (L4): reduced motion pass; forced colours keep shapes and words (headless emulation, borders only, a limit); print shows the window; scripts off shows "Reading the contract samples…" for ever | forced.json, shots/x-forced-colors.png, shots/x-print.png, shots/x-js-off.png |
| A29 | Bar page test | does not fit: not a tool page of the bar family | n/a |
| A30 | Old way | pass: native details and summary, a real table with row and column headers, no library | `grid/view.mjs` |

Census ledger. Controls found: 9 sample chips and 3 theme chips (outside the app), menu bar item, 3 tabs, status pill (not a control), Check all now or Try again or Stop, repository buttons in the grid head (5), repository buttons in To do (2), how-to disclosures (2) each with Check again, Repositories rows (5 disclosures), menu panel Check all now and Open Spillproof. Surfaces opened: menu bar panel, how-to on a To do row, Repositories after a column head click, the checking and stopped states, a Repositories row by deep link. Surfaces not reachable: a page for one check or one cell (none exists), the 7 earlier checks behind "5 of 12" (no control).

State machine (from the page, marked where it differs):

    norecord --Check all now--> running --Stop--> stopped (old grid, "Stopped")
       |                           |
    empty (Check all now disabled) +--done--> full / clear / leak / unread
                                   |
                       * differs: while running, the old grid and verdict
                         stay with no mark that they are the last check (M3)
    any --engine off--> offline --Try again--> reload

## Findings

| id | severity | level | class | one line |
|---|---|---|---|---|
| H1 | high | UX | A | Rules says "None found" under every rule when nothing is watched or recorded |
| H2 | high | PRODUCT | B | Grid cells count finds of the last check with no caption; they disagree with To do on where the file leak is |
| M1 | medium | UI | B | "5 of 5 repositories checked" sits above a column that reads "Not checked yet" with no conflict note |
| M2 | medium | UI | A | Two times for one last check: "1 h 27 min ago" on Home, "Checked 1 h 30 min ago" on Repositories |
| M3 | medium | UX | B | While a check runs, the old grid and verdict stay with no mark; the bead says Checking three times |
| M4 | medium | WORKFLOW | B | An unreadable repository has no action: not in To do, no "Give read access" |
| M5 | medium | WORKFLOW | B | A red cell is not a control; only the column head leads on, to a list that does not show the cell |
| M6 | medium | UI | B | Phone 390: one repository column in view, the leak column cut at the edge, To do below the fold (practice default) |
| M7 | medium | VISUAL | B | "Not yet" and "Not read" repeat 7 times down a column under a head that already says it |
| M8 | medium | UI | B | One long name grows the header to 15 lines; the header row does not stick |
| L1 | low | UI | A | Menu bar item is 30 x 22 px, under the 24 px floor |
| L2 | low | UX | A | Bead heading names a zone (EST) over beads that show no clock time; "5 of 12" with no way to the rest |
| L3 | low | UI | A | Repositories and Rules have no h1; "Rules" heading repeats the tab; an unknown view marks no tab |
| L4 | low | UX | A | Scripts off shows "Reading the contract samples…" for ever |
| L5 | low | VISUAL | A | Repositories rows open but have no disclosure mark; sample-site row says "Nothing to list." beside its open leak |
| L6 | low | UI | C | "Older commits" is a scope of the checks, drawn as a kind of find with a green mark per repository |

### H1 high: Rules draws an unknown as clear
- Current: in the empty state every rule reads "None found"; in the no-record state every rule reads "None in the repositories read", while no repository was read. `shots/d-empty-rules-light.png`, `shots/d-norecord-rules-light.png`, `skeptic.log` S3 and S3b.
- Result: a viewer reads "the rules found nothing" when nothing was checked. The README test rule says an unknown must never be drawn as clear.
- Expected: lane 3 and A6 (no lying signal); when no repository was read, each rule says "Not checked yet".
- Probe: open `?state=empty&view=rules`; expect no "None found" text. Confidence measured, seen twice.
- Ask: class A, no question.

### H2 high: what a grid cell counts is not said, and it disagrees with To do
- Current: full state, the File row shows a red "1" under sample-api and "Not read" under sample-site; To do lists the file leak in sample-site and only the key leak in sample-api. The cells are finds of the last check (`repositories.finds.by_kind`), To do is open leaks (`status.open_leaks`). No caption, legend or label says so. `shots/d-full-home-light.png`, `skeptic.log` S6 and S9.
- Result: the main task (which repository to fix for which kind) reads wrong from the spine of the page. Part of the disagreement is the known fault of the samples (README), but the page gives no way to tell finds from open leaks.
- Expected: lane 2 (one source per number, a number names what it counts, WP8).
- Probe: count `.gc.leak` per repository and compare with `.todo li` per repository; expect equal, or a caption naming "finds in the last check".
- Ask: class B, no question.

### M1 medium: report line and grid column disagree
- Current: "5 of 5 repositories checked" above sample-kit "Not checked yet" and seven "Not yet" cells. `skeptic.log` S1.
- Result: two figures on one screen that cannot both be true; To do has a conflict note for its case, this case has none.
- Expected: lane 2, A5.
- Probe: report line count against the number of columns not "Not checked yet"; expect equal or a note.

### M2 medium: two times for one last check
- Current: Home "Last check 1 h 27 min ago" (finish time), Repositories "Checked 1 h 30 min ago" (start time). `skeptic.log` S2.
- Result: the same check has two ages.
- Expected: lane 2, one source per number (the shared code says "One source for last check").
- Probe: compare the two texts; expect the same age.

### M3 medium: an old grid shown as current during a check
- Current: running state shows "2 leaks are open" and the full grid, no report line and no mark that the cells are from the last check; first bead reads "Checking | Checking now | All repositories, Checking now". `shots/d-running-home-light.png`, `skeptic.log` S4.
- Result: the viewer cannot tell old from new while a check runs.
- Expected: lane 3 known fault "an old result shown while a new one runs"; A18 for the triple word.
- Probe: running state, grid text or label contains "last check"; expect true.

### M4 medium: no action for an unreadable repository
- Current: One not read state: the cell says "Not read" seven times, To do is absent, no "Give read access" anywhere, though the contract has that next step. `shots/d-unread-home-light.png`, `skeptic.log` S8.
- Result: the page knows the fix and does not offer it; the owner must infer it.
- Expected: lane 11 self-diagnosis (A24).
- Probe: unread state, text "read access" present; expect true.

### M5 medium: the red cell leads nowhere
- Current: `.gc.leak` is not in a button or link (cursor auto); the column head opens Repositories, which lists kinds and open leaks but not the cell's find. `skeptic.log` S10, `shots/i-col-click.png`.
- Result: from the most important mark on the page, there is no click to proof or to the fix.
- Expected: lane 4 "click-through from every metric to proof".
- Probe: `.gc.leak` closest button; expect one.

### M6 medium (practice default): phone grid
- Current: at 390 the grid is 344 px wide with 822 px of columns; the sticky check column takes 150 px, so one repository shows; the sample-api head sits at 315 to 391 px, cut at the edge; To do starts at 789 of 844. `shots/m-full-home-light.png`, `skeptic.log` S5.
- Result: on a phone the grid answers for one repository at a time and the leak is half hidden.
- Expected: section 8 practice defaults ("can I rest" in the first screen; tables use cards or a pinned first column).
- Probe: phone, sample-api head right edge; expect at or under the grid right edge.

### M7 medium: repeated cell words
- Current: sample-kit column "Not yet" x7 and sample-site column "Not read" x7 under heads "Not checked yet" and "Cannot read"; the Repositories row of sample-site says "Cannot read" three times. `shots/d-full-home-light.png`, `shots/d-full-repos-dark.png`.
- Result: 14 cells of noise in a 35-cell grid; the eye has to skip them to find the red cells.
- Expected: lane 1 "a value never repeats its label"; A18. One merged cell per column says it once.
- Probe: count `.gc.mute` and `.gc.warn` per column; expect 1.

### M8 medium: long name and many repositories
- Current: a 160 character accented name wraps the header to 15 lines; 50 repositories make 6871 px of sideways scroll in a 1026 px region; the header row does not stick when the body scrolls. `shots/x-10x.png`, `forced.json` tenx.
- Result: the grid stops being a glance at 10x.
- Expected: A12, A20.
- Probe: header row height with the long name; expect under 3 lines.

### Low and polish line (practice defaults and copy, at most 5 lines)
- L1 menu bar item 30 x 22 px (`metrics.json` tiny); L2 "(EST)" over beads with no clock time and "5 of 12" with no way to the rest (`shots/d-clear-home-light.png`); L3 no h1 on Repositories and Rules, "Rules" heading under the Rules tab, `view=bogus` marks no tab (`interaction.txt`).
- L4 scripts off: "Reading the contract samples…" for ever (`shots/x-js-off.png`); L5 Repositories rows have no disclosure mark, and the open sample-site row says "Nothing to list." beside its open leak with no conflict note (`interaction.txt`).
- L6 "Older commits" rule text says it widens where the checks look, yet it is drawn as a kind of find with a green mark per repository (`shots/d-full-home-light.png`); class C: the meaning of the row is the owner's call.

## Lane 14 (read only)

- (a) Outcome: no private data stays public in any watched repository; for the owner.
- (b) Success measure: open leaks at zero and every repository read. The page shows open count (verdict) but not "repositories read" as one figure on Home; the report line says it in prose.
- (c) Per leak, from the walk: 1 glance, 1 click to open the how-to, 1 click Check again; 0 waits in the sample. Per unreadable repository: no path (M4).
- (d) Five outside ideas: a cell click that opens the find with file and line; snooze or accept-risk with an expiry; a "since last look" mark on new red cells; batch Check again for the repositories with open leaks; read access granted from the cell.
- (e) The system could decide: re-check a repository after a push by itself (safety limit: read only), ask for read access when a repository stays unreadable for two checks, hide all-green rows behind a count.
- (f) Edge cases: empty, one, many (M8), long name (M8), missing (unread), conflict between sources (H2, M1), failure (pass), slow (not run: fixed samples), offline (pass).
- (g) State machine above; a cell that turns from red to green after Check again should animate once.
- (h) Delight in the loop: the moment a red cell turns green is the relief; today nothing marks it.
- (i) Who acts: every datum on the grid is the owner's to act on; none is fixed by a bot.

## P4 skeptic log and five numbers re-derived

All 10 skeptic probes reproduced on two fresh loads (`skeptic.log`); none demoted, no false positive. Numbers re-derived from `contract/samples`:
1. Verdict "2 leaks are open" = `status/full.totals.open_now` 2. pass.
2. "1 h 27 min ago" = 09:30 minus 08:03 (`report/full.finished_at`). pass.
3. "Checked 1 h 30 min ago" = 09:30 minus 08:00 (`repositories/full.last_check`, a start time). Mismatch with 2 (M2).
4. Grid red cells sum 2 = `repositories/full` sample-api by_kind key 1 + file 1; To do 2 = `status/full.open_leaks` sample-api key + sample-site file. Same total, different leaks (H2).
5. Beads "5 of 12" = 6 sample runs minus the stale running row = 5, of `status/full.totals.runs` 12. pass.

## Native Mac window (not run, notes against the Apple Human Interface Guidelines, not counted)
- Menu bar extra: a monochrome mark whose shape changes by state, with the open count beside it, fits the guidance for menu bar extras; its popover holds a short status and two buttons, which fits.
- Toolbar: a segmented control for the three views fits; a filled blue "Check all now" in the toolbar is uncommon on the Mac, where toolbar items are usually borderless.
- Content: underlined link-style repository names inside a table read as a web page; a Mac table selects a row and shows detail.
- Window: traffic lights and a unified title bar fit; the window has no title text, which the guidelines expect unless the toolbar names the content.

## Opinion (at most 5 lines)
1. Make the grid count one thing and say it: open leaks per repository and kind, the same set as To do; move "finds of the last check" to Repositories.
2. Say "Not checked yet" and "Cannot read" once per column (one merged cell with its action), not seven times.
3. Make the red cell the control: it opens the how-to for that leak, so To do becomes a second path, not the only one.
4. Directions in text (P5 not run): "keep him fast" (cells are the actions), "let the system decide" (asks for read access, re-checks after a push), "make it calm" (all-green rows fold to one line, only red and unknown stay). Recommended: "keep him fast", because it shrinks the loop to one click per leak.

## COVERAGE
| finding | outcome | reason |
|---|---|---|
| H1 to H2, M1 to M8, L1 to L6 | NEEDS OWNER | the brief is read only: no fix was built; each finding carries its probe for the fix run |

## KEPT (delighter inventory of the before)
- Shape plus colour in every cell (triangle, ring, diamond, check): KEPT.
- The conflict note in To do that says the sources disagree: KEPT, and asked for in M1 and L5.
- The verdict, pill and menu bar mark that agree in every state: KEPT.
- Three qualities: a glance tells coverage; nothing unknown is drawn as clear on Home; every fix is one click from the leak.

COUNTS blocker=0 high=2 medium=8 low=6 unanswered=0
