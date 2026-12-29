Gate: FAIL (0 blocker, 0 high, 3 medium open)

# Ledger direction, design review run 16

Report: the Ledger direction of the Spillproof look (`docs/look/ledger` with `docs/look/shared`), FULL run P0 to P7 of the design runbook. The served commit is 13b3c92. The Ledger files last changed in round 20 (commit 8e9b1e4); 13b3c92 (round 21) touched Roster only, so this is the round 20 Ledger. The reviewer did not draw the page. Judge and skeptic were separate steps of one session. No helper agents were used. Phone rules and the 320 at 200 percent bar are practice defaults.

Method: one headless Chromium with one page at a time, closed after each script; read-only (the sample actions change no data). Served from the checkout root at port 8871 (server stopped at the end), time zone America/New_York. Pictures and probes: `.review/run16-ledger/` (not committed). `node --test test/look.test.mjs`: 14 of 14 pass (`test.log`).

Job (P0, `docs/look/README.md` and the ticket idea): show whether a leak is open and what to do next, with time as the spine. Persona: the owner glancing at the app. Can I rest: yes. Heading, title-bar pill and menu bar icon answer in the first view of every state.

Coverage: 9 states x 3 views x 2 widths (1280, 390) x 2 themes = 108 pages, all reached (`sweep.json`). Console errors 0. Sideways page scroll 0. Targets under 24 px 0. Text under contrast (4.5, or 3 large) 0 (`contrast.json`, computed on all text in 108 combinations of theme, width, state, view). Text under 12 px 0. Layout overflow inside the window at 1280 and 390: 0. Flows (`flows.json`, `flows2.json`, `z3.json`, `z4.json`, `ov.json`): Check all now, Stop, double click, how-to and Check again, menu bar panel in 9 states, Escape, repository click from the panel and from Home, tab order at 1280 and 390 on 2 views, reduced motion, 150-character name with markup at 390, 320 wide with every font doubled, forced colours.

## Run 15 findings against the served page

| Run 15 | Result on round 20 | Evidence |
|---|---|---|
| R1 320 wide, text doubled: pill cut, Rules tab out of the window | fixed for Home and Rules: pill 22 to 298 and tabs 25 to 292 now sit inside a window that ends at 312, both wrap, nothing is clipped. Not fixed for Repositories and for the Stop button (new R1 below) | `z3.json`, `z3-home.png`, `z4-home.png` |
| R2 no way to reach older checks | not fixed: no `next_cursor` or control in any Ledger file; `runs/full.json` still carries `c0a1b2c34`. Text unchanged: "Newest 5 of 12 checks. The totals above count all 12." Carried as R2 | grep, `full-home-1280-light.png` |
| R3 facts say 3 and 9 checks, log holds 1 and 2 rows, no word on why | fixed: leak says "Newest 1 of 3 checks. The totals above count all 3." and all-clear says "Newest 2 of 9 checks." The unread state says the same; thin (1 of 1) says nothing, which is right | `sweep.json` leak-home, clear-home, unread-home |
| L1 unread: green "Clear" on the partial check | remains (low) | `unread-home-1280-light.png` |
| L2 "Checking 0 of 5" never counts, says 5 when 2 are watched | remains (low) | `flows.json` leakT |
| L3 sample-api shows the file leak that Open now gives to sample-site | remains (sample fault, low) | `full-repos-1280-dark.png` |
| L4 dead code | remains (low): `runChart` and `figures` still exported and unused by Ledger; `.lrow` rules (3 lines) have no element; the forced-colours rule names `.bar`, not the log's bar | grep, `forced-colors-full-home.png` |
| L5 empty grey track beside a "0" | remains (low) | `full-home-1280-light.png` |
| L6 Last check column missing at 390 | remains (low) | `long-repos-390.png` |
| L7 log rows take a tab stop and do nothing | remains (low) | `flows2.json` tab_home1280 |

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| R1 | medium | Repositories and running state, 320 wide, plain and with every font doubled | Round 20 fixed the title bar but the same width still breaks elsewhere. (a) At 320 with normal text the "Cannot read" tag runs under the Finds text: "Cannot rea" is cut and "File to keep private" starts on top of it; the overlap probe names "2 h x Not confirmed" in the full and running states. (b) With text doubled the Repositories heading count "5" is cut at the window edge, every repository name ends in an ellipsis after three letters ("sam…" for sample-lib, sample-api and sample-site, so rows cannot be told apart without a hover), and the "Leak open" tag is drawn over "2 Key or token 1". (c) In the running state the Stop button reaches 322 in a window that ends at 312, so the safe-exit control is cut by 10 px. Home and Rules are clean. Fix: let the tag wrap under the name or drop the column at narrow widths, give the name a minimum width, and let the title bar button wrap. Drops to low only if the owner rules 320 at 200 percent out of scope for a Mac window. | Reflow with enlarged text, lane 10 and lane 12, A12 | `w320-full-repos.png`, `z4-repos.png`, `z4-running-home.png`, `ov.json`, `z4.json`, `sh.cjs` output (stop 238 to 322, window 312) |
| R2 | medium | Home, full state ("Newest 5 of 12") (carried from run 14 and run 15) | The owner asked for Home with a history of runs. The page draws 5 of 12 and says the rest exist; the sample carries `page.next_cursor` and nothing reads it. A leak found seven checks ago cannot be reached from the page. Roster says "6 of 12 checks on record. Older ones are not loaded." in the same state, so the other direction at least offers more rows. Fix: a "Show older checks" control that asks for the next page (the sample has no second page, so the control can show the sample answer or the empty end). Drops to low only if the owner rules five rows is the whole Home. | A10, A15, owner's words (history of runs) | `full-home-1280-light.png`, `runs/full.json`, grep of `docs/look/ledger` |
| R3 | medium | Rules, thin state (new) | The line under the heading reads "Nothing recorded yet" while Home in the same state says "1 check" and the rules below say "None found". The words come from the private list answer (`rules/thin.json`: `private_list` unknown, reason `no_record`) and are printed alone, so they read as the state of the whole page and contradict Home. Fix: say what is unknown ("Private list: nothing recorded yet", or "Not known whether a private list is in use"). | A5 reconcile, A6 lying signal, lane 2 | `thin-rules-1280-light.png`, `sweep.json` thin-rules-1280-light, `contract/samples/rules/thin.json` |
| L1 | low | Home log, unread state | Heading is amber; the Dec 20 row is tagged green "Clear" with a bar at 0; the partial scope sits in a quiet word at the far right. | A6 | `unread-home-1280-light.png` |
| L2 | low | Check all now | "Checking 0 of 5" never counts (fixed sample); in the leak state it says 5 while 2 are watched. | A5 | `flows.json` |
| L3 | low | Repositories, full | sample-api shows "2 Key or token 1, File to keep private 1" while sample-site carries the open file leak (sample fault). | A5 | `full-repos-1280-dark.png` |
| L4 | low | Source | Unused `runChart` and `figures`, `.lrow` rules with no element, the forced-colours rule names `.bar`. In forced colours the find bar and its track vanish and the count is left alone. | A30, A28 | `forced-colors-full-home.png`, grep |
| L5 | low | Home log | Zero-find rows draw an empty grey track beside a "0". | A18 | `full-home-1280-light.png` |
| L6 | low | Repositories at 390 | The Last check column is not drawn. | A10 | `long-repos-390.png` |
| L7 | low | Home log | Each log row takes a tab stop and does nothing on Enter. | A28 | `flows2.json` |
| L8 | low | Check all now, Stop | After Check all now the title bar says "Checking 0 of 5" but the log gets no "Checking now" row, which the running sample does draw; after Stop the title bar says "Stopped" and the log has no stopped row. The log, the page's spine, does not show the owner's own action. | A15, A16 | `flows.json` (running rows equal before rows), `sweep.json` running-home |
| L9 | low | Rules, offline state | Under "Engine not running" the Rules view still says "Your private list is in use." (the rules answer is separate in the samples, and the count line says it is unknown). | A11 | `sweep.json` offline-rules-1280-light |

Low items are not counted in the gate. Counts: blocker 0, high 0, medium 3 open.

## Information design, data visualization, actionability, the owner's words

Information design: strong. One column in reading order: answer, four facts, what is open with its step, then the check log. Time is the spine and one line is one check. The counted-apart rule ("1 leak is open, 1 not confirmed") holds in heading, pill, panel, Open now and Repositories. Round 20 closed the count-and-rows gap: the cut sentence now uses the status total. Faults: R2 (history stops at five rows), R3 (one line on Rules contradicts Home in the thin state).

Data visualization: weak but honest. The only drawn data is the find count as an in-row bar scaled to the largest shown check, with the number beside it. It has no scale, a single find fills the track (leak state), and it does not show how often checks find something. It is the same as run 15 and I call it acceptable for this direction because the page is a log; the lost bars in forced colours (L4) and the empty tracks (L5) are low.

Actionability: good. Each open leak has one button with the how-to and Check again inside (`flow-howto-1280.png`); the unconfirmed one offers read access; Home and Repositories give the same step; the menu bar panel lists the open leaks and opens the repository on click (`menuRepoUrl`). A stopped or failed check offers no step, which is right. Stop is clipped at 320 with doubled text (R1c).

The owner's words:

| Asked | Result |
|---|---|
| What is watched | pass: "5 repositories watched", names on Repositories |
| How often invoked | partly: "12 checks" and a range; no rate; only 5 reachable (R2) |
| How often found something | partly: "5 leaks found"; shown rows say which checks found; 7 cannot be seen (R2) |
| How many repositories | pass |
| Current state of any leak per repository | pass on Repositories and in Open now |
| Home with history of runs or graph | partly: a log with in-row bars, newest 5 (R2) |
| A repository view | pass |
| A rules view | pass: each rule with "N found" or "None found"; R3 for the thin state |

## Layout from an earlier round or another direction

Ledger is one column: sentence, facts line, Open now, log. Chart-left with totals-right is not in Ledger; it lives in Roster Home (tiles on top, repositories left, day-slot chart and table right, `other-roster-full-home.png`). Grid has a To do row of cards and a check-by-repository grid (`other-grid-full-home.png`). Open-leak rows: Ledger "Open now", Roster repository rows and Grid "To do" cards carry the same pieces and nearly the same sentence ("Not confirmed: the last check could not read ..."). That is one shared part across the three directions, not an idea Ledger owns, and not copied from an older Ledger round. Repository chips: Ledger uses state tags only in the Repositories table; Roster uses them on Home; Grid under each column. The check log with a bar in each row is Ledger's own and is not Roster's day-slot chart or Grid's grid. Round 20 changed one sentence and two CSS lines in Ledger only; nothing new was lifted from another direction. I see no layout in Ledger from an older round.

## Skeptic (P4)

R1: re-measured with the overlap probe (`ov.cjs`: leaf boxes that intersect by more than 2 px), the Stop box (238 to 322 against window 312) and the pictures. My first 200 percent run (`z320-*.png`, html and body both at 200 percent) compounded to 400 percent and showed a clipped "Repositori"; I dropped that run as my own error and use only the doubling script of run 15 (`z3`, `z4`). The plain-320 overlap ("Cannot read" under "File to keep private") needs no font change and is visible in `w320-full-repos.png`. Held at medium because (a) alone is a plain-width overlap of readable text; the 200 percent parts alone would be low.
R2: grep for `cursor` in `docs/look/ledger` and `docs/look/shared` finds nothing but CSS `cursor:` rules. Held.
R3: re-derived from the files: `rules/thin.json` has `private_list.state = unknown`, reason `no_record`; the page prints `unknownText` of that reason as the whole lede. Held at medium because the line states the opposite of Home in the same state; it would drop to low if the owner rules a word on a quiet line is not a signal.
Dropped as false: the log shows 5 rows of the 6 in `runs/full.json` (the sixth is the running row, filtered out when no check runs, and shown in the running state); tab order at 390 with non-rising tops (focus scrolls the body; visual order equals tab order at 1280 and 390); "Checking 0 of 5" never counting (sample limit, L2); a suspicion that "Newest 5 of 12" miscounts (12 includes the running row of the sample, README names the sample counts).
Numbers checked on the served page against `contract/samples`: Full: 5 repositories = `repositories/full` totals; 12 checks and 5 leaks found = `status/full` totals; "1 leak is open, 1 not confirmed" = open_now 2 split by the unreadable repository; Dec 20 row "2, Key or token 1, File to keep private 1, All 5, 1 not read" = report plus run; Rules key 3 and file 2 = totals by kind; "Last check 1 h 27 min ago" = 08:03Z to 09:30Z. Leak: 1 open, 3 checks, 2 repositories, 1 row, "Newest 1 of 3". Clear: 9 checks, 3 repositories, 2 rows, "Newest 2 of 9", log says "All 5" (sample fault in the README, drawn as is). Thin: 1 check, 1 repository, 1 row. Unread: 2 repositories, 9 checks, 0 found, "All 5, 1 not read". All match; the only mismatch is the words in R3.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake, job, run plan | pass | this file |
| P1 capture, 108 pages | pass | `sweep.json`, `*.png` |
| P2 lanes | see below | |
| P3 judge | finding: 3 medium, 0 high | table above |
| P4 skeptic | pass | section above |
| P5 improve | pass: the fix is named in each finding (a FULL review draws no redesign) | table above |
| P6 verify | pass: each finding seen on the served page | `.review/run16-ledger/` |
| P7 report | pass | this file |
| Lane 1 taste | finding: none new; L5 low | `full-home-1280-light.png` |
| Lane 2 data truth | finding R3; run 15 R3 fixed | skeptic numbers |
| Lane 3 states | pass for empty, norecord, offline, running, thin, unread, full, leak, clear in all views except R3 (thin Rules) | `sweep.json` |
| Lane 4 interaction | pass: Check all now, double click, Stop, how-to, Check again, Escape, panel, repo click; L2, L7, L8 low | `flows.json`, `flows2.json` |
| Lane 5 motion | pass: reduced motion leaves 0 running animations | `flows.json` anims |
| Lane 6 design-system drift | pass for tokens; L4 low | `style.css` |
| Lane 7 copy | pass; R3 words | pictures |
| Lane 8 landing narrative | does not fit: not a landing page | |
| Lane 9 3D and canvas | does not fit: none | |
| Lane 10 access and performance | pass for contrast 0, targets 0, errors 0, focus rings; finding R1 for enlarged text and 320 | `sweep.json`, `contrast.json`, `ov.json` |
| Lane 11 workflow UX | finding R2 | `full-home-1280-light.png` |
| Lane 12 responsive | pass at 390 (no sideways scroll, 108 pages); finding R1 at 320; L6 low | `sweep.json`, `ov.json` |
| Lane 13 attack questions | rows below | |
| Lane 14 read-only walk | pass: all views reached by click and by address, no write made | `flows.json` |
| Native Mac window (menu bar extra, window) | not run: the design runbook has no lane for a native window and this is a web mock. Read as a bar against Apple's Human Interface Guidelines for a menu bar extra and a window: the panel opens under the icon, shows the state first and one action, closes on Escape and on Close; the drawn traffic lights are fine in a mock and must be the system frame in the build; the menu bar icon carries the count with a shape, not colour alone. Not measured on a real window, a real menu bar or the system text size. | `menu-full-1280.png`, `flows.json` |
| A1 five-second test | pass | `full-home-1280-light.png` |
| A2 can I rest | pass | same |
| A3 is anything red | pass | `leak-home-390-dark.png` |
| A4 distant read, click in | pass | same |
| A5 reconcile | finding R3; L2, L3 low; run 15 R3 fixed | `sweep.json`, `flows.json` |
| A6 lying signal | finding R3; L1 low | `unread-home-1280-light.png` |
| A7 stranger explainer | pass | pictures |
| A8 trace the logic | pass | `full-home-1280-light.png` |
| A9 first-time visitor | pass: norecord and empty tell the first step | `sweep.json` text |
| A10 expert in a hurry | finding R2; L6 low | `runs/full.json` |
| A11 hostile network | pass: offline says what to do and offers Try again; L9 low | `sweep.json`, `flows.json` menu_offline |
| A12 10x and 0x | pass for zero data and long names (150 characters with markup: no sideways scroll, name ends in an ellipsis, 0 injected images); finding R1 for enlarged text | `flows2.json`, `long-repos-390.png`, `z4.json` |
| A13 tab away and back | does not fit: static samples, no clock | |
| A14 refresh | pass: state, view, repo in the address | `flows.json` repoClickUrl |
| A15 double click, back, deep link | finding R2 (no path to older checks); L8 low; double click and deep link pass | `flows.json` |
| A16 wrong order | pass: Check again disabled in a run, Stop shows only while running; L8 low | `flows.json` |
| A17 pre-mortem | pass in words for the partial check; L1 low | pictures |
| A18 remove one | L5 low | `full-home-1280-light.png` |
| A19 cheap or expensive | pass | pictures |
| A20 error-looking layout | finding R1 (overlap at 320); 0 overflow at 1280 and 390 | `w320-full-repos.png`, `sweep.json` |
| A21 different concept | pass with a note on the shared open-leak row and fact line | section "Layout" |
| A22 who calls whom | does not fit: no system diagram | |
| A23 code or AI | does not fit: no model output on the page | |
| A24 self-diagnosis | does not fit: steps shown are for the owner only | |
| A25 honest to what is built | pass: sample actions marked in the README | `docs/look/README.md` |
| A26 two layers, one language | does not fit: one view type | |
| A27 adversarial text | pass: 150-character name with an image tag at 390 on Home and Repositories, no image drawn, no script run | `flows2.json` long_home, long_repos, `long-repos-390.png` |
| A28 reduced everything | pass for reduced motion; forced colours loses the bar (L4 low); L7 low; print and no-script not run: not part of the app idea | `flows.json`, `forced-colors-full-home.png` |
| A29 bar page test | does not fit: not a tool page of another product | |
| A30 old way | L4 low: dead code of old rounds | `style.css`, `parts.mjs` |

Gate: FAIL (0 blocker, 0 high, 3 medium open)
