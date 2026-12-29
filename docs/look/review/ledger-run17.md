Gate: FAIL (0 blocker, 0 high, 2 medium open)

# Ledger direction, design review run 17

Report: the Ledger direction of the Spillproof look (`docs/look/ledger` with `docs/look/shared`), FULL run P0 to P7 of the design runbook. The brief said round 20; the served commit is 9f79778, which is round 22. Since the run 16 commit (13b3c92) it changed Ledger in two files only (`view.mjs` +9 lines, `style.css` +2 lines): the "Show older checks" control, the Rules line for an unknown private list, and the 320 wide Repositories table. The reviewer did not draw the page. Judge and skeptic were separate steps of one session. No helper agents were used. Phone rules and the 320 at 200 percent bar are practice defaults.

Method: one headless Chromium with one page at a time, closed after each script; read-only (the sample actions change no data). Served from the checkout root at port 8881 (server stopped at the end), time zone America/New_York. Pictures and probes: `.review/run17-ledger/` (not committed). `node --test test/look.test.mjs`: 14 of 14 pass (`test.log`).

Job (P0, `docs/look/README.md` and the ticket idea): show whether a leak is open and what to do next, with time as the spine. Persona: the owner glancing at the app. Can I rest: yes. Heading, title-bar pill and menu bar icon answer in the first view of every state.

Coverage: 9 states x 3 views x 2 widths (1280, 390) x 2 themes = 108 pages, all reached (`sweep.json`, `sweep.out`). Console errors 0. Sideways page scroll 0. Targets under 24 px 0. Text under 12 px 0. Layout overflow inside the window at 1280 and 390: 0. Text under contrast (4.5, or 3 large) 0 across 108 combinations (`contrast.json`). Flows (`flows.json`, `flows.out`, `f2.out`, `older.json`, `ov.json`, `z3.json`, `bar.json`): Check all now, double click, Stop, how-to and Check again, menu bar panel in 9 states, Escape, repository click from the panel and Home, tab order at 1280 and 390 on 3 views, reduced motion, 150-character name with markup at 390, 320 wide plain and with every font doubled, "Show older checks" in 9 states.

## Run 16 findings against the served page

| Run 16 | Result on round 22 | Evidence |
|---|---|---|
| R1a 320 plain: "Cannot read" tag runs under the Finds text | fixed: the Last check column is dropped at 320, tag and text no longer overlap. The overlap probe still names "2 h x Not confirmed"; I looked at the picture: those are two inline pieces of one wrapped sentence, legible, so the probe hit is not a fault | `w320-full-repos.png`, `ov.out` |
| R1b 320, text doubled: names end in "sam…", tag drawn over text, count "5" cut | not fixed: names still end in "sam…" after three letters, the tags break inside the word ("Lea / k / ope / n", "Cle / ar"), the count "5" is cut at the window edge. The tag over the finds text is gone | `z4-repos.png`, `z3.json` (clippedLeaf "5", bodyX 6), `ov.out` |
| R1c Stop button cut by 10 px at 320, text doubled | not fixed: Stop spans 238 to 322 in a window that ends at 312, same numbers twice | `sh.cjs` run twice, `z4-running-home.png` |
| R2 no way to reach older checks | fixed in kind: "Show older checks" appears in the full and running states (the two samples with `next_cursor`), is a 146 x 30 px button, opens and says "The sample answer holds no older page of checks." It reaches no older row, because no sample has a second page; the README names this. Residual wording in L11 | `older.json`, `older-open-1280.png` |
| R3 Rules thin: "Nothing recorded yet" read as the page state | fixed: the line now reads "Private list: nothing recorded yet." beside "None found" for the two rules | `sweep.json` thin-rules-1280-light |
| L1 unread: green "Clear" on the partial check | remains (low) | `unread-home-1280-light.png` |
| L2 "Checking 0 of 5" never counts, says 5 when 2 are watched | remains (low) | `flows.json` leakT |
| L3 sample-api shows the file leak that Open now gives to sample-site | remains (sample fault, low) | `full-repos-1280-dark.png` |
| L4 dead code | remains (low): `runChart` and `figures` still exported and unused by Ledger; forced-colours rule still names `.bar` and not the log's `.lbar` | grep |
| L5 empty grey track beside a "0" | remains (low), now measured with N1 | `bar.json` |
| L6 Last check column missing at 390 | remains (low); at 320 it is now dropped on purpose | `unread-repos-390-light.png` |
| L7 log rows take a tab stop and do nothing | remains (low) | `f2.out` tab_home1280 |
| L8 no log row for the owner's own Check all now or Stop | remains (low): rows before, during and after Stop are the same 5 | `flows.json` running, afterStop |
| L9 offline Rules says "Your private list is in use." | remains (low) | `sweep.json` offline-rules-1280-light |

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| R1 | medium | Repositories and the running title bar, 320 wide with every font doubled (carried from run 16, parts b and c) | The plain 320 fault is fixed; the doubled-text fault is not. (a) Stop, the safe-exit control, reaches 322 in a window that ends at 312, so it is cut by 10 px. (b) On Repositories each name ends in "sam…" after three letters, so sample-lib, sample-api and sample-site cannot be told apart without a hover; state tags break inside the word ("Lea / k / ope / n", "Cle / ar"); the heading count "5" is cut at the edge. Home and Rules are clean. Fix: let the title bar actions wrap, give the name column a minimum width or stack name over tag at narrow widths, and set the tag to `white-space: nowrap`. Drops to low only if the owner rules 320 at 200 percent out of scope for a Mac window. | Reflow with enlarged text, lane 10 and lane 12, A12 | `z4-repos.png`, `z4-running-home.png`, `sh.cjs` (stop 238 to 322, window 312), `z3.json`, `ov.out` |
| N1 | medium | Home, check log, 1280 wide (new) | The bar has no common scale. Each bar is 100 percent of its own track, and the track is the flexible column that shrinks with the text of the kinds beside it. Measured widths: 618 px in a row with no finds, 365 px in the Dec 20 row of the full state, 397 px in the running state, 513 px in the leak state. So the 2-find bar (365 px) is shorter than the 1-find bar of the leak state (513 px), and in the full picture the one filled bar stops at about 767 px while the empty tracks of the rows above and below run to about 1020 px. With real data, two checks with the same count but different kind lists would draw two lengths. At 390 the kinds text is hidden and all tracks are 294 px, so the fault is a 1280 one. This is the only drawn data on the page. Fix: give the bar column a fixed width (or put the kinds text in its own column) so every track has one length. | A5, A6 lying signal, lane 2 and data visualization (a bar length must encode one number on one scale) | `bar.json` (run twice), `full-home-1280-light.png`, `lrow2` and `.lw` in `docs/look/ledger/style.css` lines 132 to 135 |
| L1 | low | Home log, unread state | Heading is amber; the Dec 20 row is tagged green "Clear" with a bar at 0; the partial scope is a quiet word at the far right. | A6 | `unread-home-1280-light.png` |
| L2 | low | Check all now | "Checking 0 of 5" never counts (fixed sample); in the leak state it says 5 while 2 are watched. | A5 | `flows.json` |
| L3 | low | Repositories, full | sample-api shows "2 Key or token 1, File to keep private 1" while sample-site carries the open file leak (sample fault). | A5 | `full-repos-1280-dark.png` |
| L4 | low | Source | Unused `runChart` and `figures`; forced-colours rule names `.bar`, so the log bar and its track vanish in forced colours. | A30, A28 | grep, `style.css` line 97 |
| L5 | low | Home log | Zero-find rows draw a full-width empty grey track beside a "0". | A18 | `full-home-1280-light.png` |
| L6 | low | Repositories at 390 | The Last check column is not drawn. | A10 | `unread-repos-390-light.png` |
| L7 | low | Home log | Each log row takes a tab stop and does nothing on Enter. | A28 | `f2.out` |
| L8 | low | Check all now, Stop | The log gets no row for the owner's own action; Stop leaves the log as it was. | A15, A16 | `flows.json` |
| L9 | low | Rules, offline state | "Engine not running" in the title bar and "Your private list is in use." in the body. | A11 | `sweep.json` |
| L10 | low | Repositories, plain 320 | The "Not checked yet" tag breaks inside the word ("Not / checke / d yet"). Text is whole and readable. | A20 | `w320-full-repos.png` |
| L11 | low | Home, "Show older checks" | The button opens a note in prototype words ("The sample answer holds no older page of checks"); in a real build the words must change. The control does not exist in the leak and clear states, where the log also holds fewer rows than the total ("Newest 1 of 3"), because those samples have no `next_cursor`. Escape does not close it (native details). | A25 | `older.json` |
| L12 | low | Title bar, 320 wide, text doubled | The wrapped title bar takes about half of a 900 px high window, so the log gets a thin slice. | A12 | `hz-full-home-bottom.png` |

Low items are not counted in the gate. Counts: blocker 0, high 0, medium 2 open.

## Information design, data visualization, actionability, the owner's words

Information design: strong. One column in reading order: answer, four facts, what is open with its step, then the check log, newest first, one line for each check. The counted-apart rule ("1 leak is open, 1 not confirmed") holds in the heading, pill, panel, Open now and Repositories. Run 16 gaps closed: the Rules line no longer contradicts Home in the thin state, and the log now has a way toward older checks (an empty end in the samples).

Data visualization: weak. The only drawn data is the find count as an in-row bar plus the number. The bar has no scale and no shared length (N1), a zero is an empty track the size of the row (L5), a single find fills its track in the leak state, and the bar does not show how often checks find something. It is acceptable only as a log decoration; as a chart it cannot be read across rows.

Actionability: good. Each open leak has one button with the how-to and Check again inside; the unconfirmed one offers read access; Home, Repositories and the menu bar panel give the same step; the panel opens the repository on click. A stopped or failed check offers no step, which is right. Stop is clipped at 320 with doubled text (R1).

The owner's words:

| Asked | Result |
|---|---|
| What is watched | pass: "5 repositories watched", names on Repositories |
| How often invoked | partly: "12 checks" and a range; no rate; 5 shown, older ones named but not drawn (the sample has no second page) |
| How often found something | partly: "5 leaks found"; the shown rows say which checks found; the bar cannot be read across rows (N1) |
| How many repositories | pass |
| Current state of any leak per repository | pass on Repositories and in Open now |
| Home with history of runs or graph | partly: a log with in-row bars, newest 5, a control for older checks that opens on nothing in the samples |
| A repository view | pass |
| A rules view | pass: each rule with "N found" or "None found"; the thin state is now consistent |

## Layout from an earlier round or another direction

Ledger is one column: sentence, facts line, Open now, log. It has been that since the round 15 redraw (README) and round 22 changed two files by 11 lines, none of them layout. Chart-left with totals-right is not in Ledger; it is Roster Home (tiles on top, repositories left, day-slot chart and table right, `other-roster-full-home.png`). Grid has a To do row of cards and a check-by-repository grid (`other-grid-full-home.png`). Open-leak rows: Ledger "Open now", Roster repository rows and Grid "To do" cards share the same pieces and nearly the same sentence ("Not confirmed: the last check could not read ..."), with the same action button. That is one shared part, not an idea Ledger owns, and not copied from an older Ledger round. Repository chips: Ledger uses state tags only in the Repositories table; Roster uses them on Home, Grid under each column. The check log with a bar in each row is Ledger's own and is not Roster's day-slot chart or Grid's grid. I see no layout in Ledger from another direction or from an older round.

## Skeptic (P4)

R1: re-run twice on fresh loads (`sh.cjs` twice: stop 238.4 to 322.4, window 312; `z3.cjs` and `z4.cjs` once each, same picture). The doubling script sets each element's font to twice its computed size once, so it does not compound (run 16 dropped a compounding variant). Held at medium because the cut control is Stop; the plain 320 case is fixed, so the part that remains needs the doubled text.
N1: re-derived from the CSS: `.lw` is a grid with columns `minmax(40px, 1fr) 28px minmax(0, auto)`; the third column holds the kinds text, so the first (the track) is what remains. Measured on fresh loads twice (`bar.cjs` run twice, same numbers). Possible disproof: the samples hold only one non-zero row per state, so no sample shows two non-zero bars of different length in one picture; the mismatch visible in one picture is between the filled bar's end (about 767 px) and the neighbouring empty tracks (about 1020 px), and across states (365 vs 513 px). Held at medium because the bar is the only drawn data and the failure follows from the layout, not from a sample.
Dropped as false: the overlap probe hits "2 h x Not confirmed" at 320 plain (inline pieces of one sentence, legible); "Checking 0 of 5" (sample limit, L2); the unread count of 2 repositories against "All 5, 1 not read" (README sample fault); Escape not closing the older control (native details, not a promise of the page).
Numbers checked on the served page against `contract/samples`: Full: 5 repositories = `repositories/full` totals; 12 checks and 5 leaks found = `status/full`; "1 leak is open, 1 not confirmed" = open_now 2 split by the unreadable repository; Dec 20 row "2, Key or token 1, File to keep private 1, All 5, 1 not read" = report plus run; Rules key 3 and file 2 = totals by kind (sum 5 = leaks found); "Last check 1 h 27 min ago" = 08:03Z to 09:30Z; "Newest 5 of 12" and in the running state "Newest 6 of 12" = rows drawn. Leak: 1 open, 3 checks, 2 repositories, 1 row, "Newest 1 of 3". Clear: 9 checks, 3 repositories, 2 rows, "Newest 2 of 9". Thin: 1 check, 1 repository, 1 row; Rules thin shows 2 rules = `rules/thin.json` (2 checks). Unread: 2 repositories, 9 checks, 0 found. Empty and norecord say "Not checked yet" or nothing for rule counts and no zero. All match.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake, job, run plan | pass | this file |
| P1 capture, 108 pages | pass | `sweep.json`, `*.png` |
| P2 lanes | see below | |
| P3 judge | finding: 2 medium, 0 high | table above |
| P4 skeptic | pass | section above |
| P5 improve | pass: the fix is named in each finding (a FULL review draws no redesign) | table above |
| P6 verify | pass: each finding seen on the served page and re-run | `.review/run17-ledger/` |
| P7 report | pass | this file |
| Lane 1 taste | finding: none new; L5 low | `full-home-1280-light.png` |
| Lane 2 data truth | finding N1 (bar scale); numbers pass | skeptic numbers, `bar.json` |
| Lane 3 states | pass for empty, norecord, offline, running, thin, unread, full, leak, clear in all views; L9 low | `sweep.json` |
| Lane 4 interaction | pass: Check all now, double click, Stop, how-to, Check again, Escape, panel, repo click, older control; L2, L7, L8 low | `flows.json`, `older.json` |
| Lane 5 motion | pass: reduced motion leaves 0 running animations | `flows.json` anims |
| Lane 6 design-system drift | pass for tokens; L4 low | `style.css` |
| Lane 7 copy | pass; L11 low | pictures |
| Lane 8 landing narrative | does not fit: not a landing page | |
| Lane 9 3D and canvas | does not fit: none | |
| Lane 10 access and performance | pass for contrast 0, targets 0, errors 0, focus order; finding R1 for enlarged text | `sweep.json`, `contrast.json` |
| Lane 11 workflow UX | pass: the older-checks path exists; L8 low | `older.json` |
| Lane 12 responsive | pass at 390 and plain 320; finding R1 at 320 doubled; L6, L10, L12 low | `sweep.json`, `ov.json`, `z4-repos.png` |
| Lane 13 attack questions | rows below | |
| Lane 14 read-only walk | pass: all views reached by click and by address, no write made | `flows.json` |
| Native Mac window (menu bar extra, window) | not run: the design runbook has no lane for a native window and this is a web mock. Read as a bar against Apple's Human Interface Guidelines for a menu bar extra and a window: the panel opens under the icon, shows the state first and one action, closes on Escape and on Close; the drawn traffic lights are fine in a mock and must be the system frame in the build; the menu bar icon carries the count with a shape, not colour alone. Not measured on a real window, a real menu bar or the system text size. | `flows.json` menu rows, `full-home-1280-light.png` |
| A1 five-second test | pass | `full-home-1280-light.png` |
| A2 can I rest | pass | same |
| A3 is anything red | pass | `full-home-390-dark.png` |
| A4 distant read, click in | pass | same |
| A5 reconcile | finding N1; L2, L3 low | `bar.json`, `flows.json` |
| A6 lying signal | finding N1; L1 low | `bar.json`, `unread-home-1280-light.png` |
| A7 stranger explainer | pass | pictures |
| A8 trace the logic | pass | `full-home-1280-light.png` |
| A9 first-time visitor | pass: norecord and empty tell the first step | `sweep.json` text |
| A10 expert in a hurry | pass: older control and tab order work; L6 low | `older.json`, `f2.out` |
| A11 hostile network | pass: offline says what to do and offers Try again; L9 low | `flows.json` menu_offline |
| A12 10x and 0x | pass for zero data and long names (150 characters with markup: no sideways scroll, no image drawn); finding R1 for enlarged text; L12 low | `f2.out`, `z4-repos.png` |
| A13 tab away and back | does not fit: static samples, no clock | |
| A14 refresh | pass: state, view, repo in the address | `flows.json` repoClickUrl |
| A15 double click, back, deep link | pass: double click and deep link; L8 low | `flows.json` |
| A16 wrong order | pass: Check again disabled in a run, Stop only while running; L8 low | `flows.json` |
| A17 pre-mortem | pass in words for the partial check; L1 low | pictures |
| A18 remove one | L5 low | `full-home-1280-light.png` |
| A19 cheap or expensive | pass | pictures |
| A20 error-looking layout | finding N1 (bar ends short of the neighbouring tracks); L10 low; 0 overflow at 1280 and 390 | `full-home-1280-light.png`, `w320-full-repos.png` |
| A21 different concept | pass with a note on the shared open-leak row | section "Layout" |
| A22 who calls whom | does not fit: no system diagram | |
| A23 code or AI | does not fit: no model output on the page | |
| A24 self-diagnosis | does not fit: steps shown are for the owner only | |
| A25 honest to what is built | pass: sample actions marked in the README; L11 low for the prototype words | `docs/look/README.md`, `older.json` |
| A26 two layers, one language | does not fit: one view type | |
| A27 adversarial text | pass: 150-character name with an image tag at 390 on Home and Repositories, no image drawn | `f2.out` long_home, long_repos |
| A28 reduced everything | pass for reduced motion; forced colours loses the log bar (L4 low); L7 low; print and no-script not run: not part of the app idea | `flows.json`, `style.css` |
| A29 bar page test | does not fit: not a tool page of another product | |
| A30 old way | L4 low: dead code of old rounds | `parts.mjs`, `style.css` |

Gate: FAIL (0 blocker, 0 high, 2 medium open)
