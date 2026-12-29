Gate: FAIL (0 blocker, 0 high, 3 medium open)

# Ledger direction, design review run 15

Report: the Ledger direction of the Spillproof look (`docs/look/ledger` with `docs/look/shared`), FULL run P0 to P7 of the design runbook on commit b4b3871 (round 19). The reviewer did not draw the page. Judge and skeptic were separate steps of one session. No helper agents were used. Phone rules are practice defaults.

Method: one headless Chromium with one page at a time, closed after each script; read-only (the sample actions change no data). Served from the checkout root at port 8861 (server stopped at the end), time zone America/New_York. Pictures and probes: `.review/run15-ledger/` (not committed). `node --test test/look.test.mjs`: 14 of 14 pass.

Job (P0, `docs/look/README.md` and the ticket idea): show whether a leak is open and what to do next, with time as the spine. Persona: the owner glancing at the app. Can I rest: yes. Heading, title-bar pill and menu bar icon answer in the first view of every state.

Coverage: 9 states x 3 views x 2 widths (1280, 390) x 2 themes = 108 pages, all reached (`sweep.json`). Console errors 0. Sideways page scroll 0. Targets under 24 px 0. Text under contrast (4.5, or 3 large) 0. Text under 12 px 0. Flows (`flows.json`, `p2.json`, `z3.json`, `flows2` output in the terminal): Check all now, Stop, double click, how-to and Check again, menu bar panel in 9 states, Escape, repository click from the panel and from Home, tab order at 1280 and 390 on 3 views, reduced motion, 320 wide with text doubled. The 150-character name with markup was re-run in `f2.cjs` (output in the terminal, no overflow reported by the sweep rows).

## Run 14 findings against the served page

| Run 14 | Result on round 19 | Evidence |
|---|---|---|
| F1 "All 5, 1 not read" runs past the row rule at 1280 | fixed: the cell ends on the rule in full and unread, 0 overflowing rows in 6 states x 3 widths | `p2.json`, `full-home-1280-light.png`, `unread-home-1280-light.png` |
| F2 320 wide, text doubled: pill cut, Rules tab unreachable | not fixed: pill box 22 to 390 in a window that ends at 312; Rules tab at 294 to 384 (repos 300 to 390); the window still clips. Round 18 only let the title bar wrap, so the tab strip and the pill each sit on their own line but are still wider than the window (R1 below) | `z3.json`, `z3-home.png`, `z2.cjs` output |
| F3 no way to reach older checks | not fixed: `next_cursor` appears nowhere in `docs/look`; the text is unchanged ("Newest 5 of 12 checks. The totals above count all 12.") (R2 below) | `full-home-1280-light.png`, `contract/samples/runs/full.json` |
| L1 unread: amber heading, green "Clear" tag on the partial check | remains | `unread-home-1280-light.png` |
| L2 "Checking 0 of 5" never counts; says 5 while 2 are watched in the leak state | remains | `flows.json` t1, leakT |
| L3 Repositories full: sample-api carries the file leak that Open now gives to sample-site | remains | `full-repos-1280-dark.png` |
| L4 dead rules and unused shared `runChart`, `figures` | remains: 7 matching lines in `ledger/style.css`, 3 in `shared/base.css`, `runChart` and `figures` still exported and unused by Ledger | grep |
| L5 empty grey track beside a "0" | remains | `full-home-1280-light.png` |

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| R1 | medium | All views, 320 wide with text doubled (carried from run 14 F2) | The window clips (`overflow: hidden`). After doubling every font, the status pill is 22 to 390 wide in a window that ends at 312, so "1 leak open, 1 not confi" is cut. The Rules tab sits at 294 to 384 (Repositories view: 300 to 390), outside the window, so it cannot be seen or touched without the tool scrolling. The wrap added in round 18 did not make the tab strip or the pill narrower than the window; `.titlebar > * { flex-shrink: 0 }` and the nowrap pill still win at this size. Fix: let the pill and the tab strip shrink and wrap, or scroll the strip. Drops to low only if the owner rules 320 at 200 percent out of scope for a Mac window. | Responsive practice default, reflow with enlarged text (lane 10, lane 12) | `z3.json`, `z3-home.png`, `z3-repos.png`, `z3-rules.png` |
| R2 | medium | Home, full state ("Newest 5 of 12") (carried from run 14 F3) | The owner asked for Home with a history of runs. The page draws 5 of 12 and says the rest exist. The sample carries `page.next_cursor` `c0a1b2c34` and no code reads it or draws a control. A leak found six checks ago cannot be reached from the page. Roster says "Older ones are not loaded" in the same state, so the cut is at least named there; Ledger only names it. Fix: a "Show older checks" control that asks for the next page (the sample has no second page, so the control can show the sample answer or the empty end). Drops to low only if the owner rules five rows is the whole Home. | A10, A15, owner's words (history of runs) | `full-home-1280-light.png`, `runs/full.json` |
| R3 | medium | Home, leak state and all-clear state (new) | The facts line says "3 checks" (leak) and "9 checks" (clear) while the log below holds 1 and 2 rows, with no sentence about it. The "Newest N of M" sentence is drawn only when `runs.page.total` exceeds the page size, and in these samples the page total equals the rows, so the sentence stays away. The README names this as a fault of the samples, but the page can still reconcile: `status.totals.runs` is known and larger than the rows drawn, so the page could say "1 of 3 checks shown" as Roster does. Today a reader sees a count and a list that disagree and no word on why. | A5 reconcile, lane 2 (a number with its source) | `leak-home-1280-dark.png`, `sweep.json` (`leak-home-1280-light`, `clear-home-1280-light`), `contract/samples/runs/*.json` |
| L1 | low | Home log, unread state | Heading is amber, the Dec 20 row tag is green "Clear" with a bar at 0; the partial scope is a quiet word at the far right. | A6 | `unread-home-1280-light.png` |
| L2 | low | Check all now | "Checking 0 of 5" never counts (fixed sample); in the leak state it says 5 while 2 are watched. | A5 | `flows.json` |
| L3 | low | Repositories, full | sample-api shows "2 Key or token 1, File to keep private 1" while sample-site carries the open file leak (sample fault, not in the README list). | A5 | `full-repos-1280-dark.png` |
| L4 | low | Source | Dead rules of old chart layouts; unused shared `runChart`, `figures`; forced-colours rule names `.bar` not the log's `.lbar i`. | A30, A28 | `style.css`, `parts.mjs` |
| L5 | low | Home log | Zero-find rows draw an empty grey track beside a "0". | A18 | `full-home-1280-light.png` |
| L6 | low | Repositories at 390 | The Last check column is not drawn; only Name, State, Finds remain, so "In the last check" is lost on the phone width. | A10 | `full-repos-390-light.png` |
| L7 | low | Home log | Each log row takes a tab stop (5 stops) but does nothing on Enter; the row only has a tooltip. | A28 | `flows.json` tab_home1280 |

Low items are not counted in the gate. Counts: blocker 0, high 0, medium 3 open.

## Information design, data visualization, actionability, the owner's words

Information design: strong. One column in reading order: answer, four facts, what is open with its step, then the check log; time is the spine and one line is one check. The counted-apart rule ("1 leak is open, 1 not confirmed") holds in heading, pill, panel, Open now and Repositories. Faults: R2 (history stops at five rows), R3 (the count of checks and the rows disagree without a word).

Data visualization: weak but honest. The only drawn data is the find count as an in-row bar scaled to the largest shown check, with the number beside it. It has no scale; in the leak state one find fills the track. It does not show how often checks find something (12 checks and 5 leaks found is a figure, not a picture). I call a picture of the history optional for this direction; reach into the history (R2) is not.

Actionability: good. Each open leak has one button with how-to and Check again inside (checked: `flow-howto-1280.png`); the unconfirmed one offers read access; Home and Repositories give the same step. A stopped or failed check offers no step, which is right.

The owner's words:

| Asked | Result |
|---|---|
| What is watched | pass: "5 repositories watched", names on Repositories |
| How often invoked | partly: "12 checks" and a range; no rate; only 5 reachable (R2) |
| How often found something | partly: "5 leaks found"; shown rows say which checks found; 7 cannot be seen |
| How many repositories | pass |
| Current state of any leak per repository | pass on Repositories and in Open now |
| Home with history of runs or graph | partly: a log with in-row bars, newest 5 (R2, R3) |
| A repository view | pass |
| A rules view | pass: each rule with "N found" or "None found" and the note "Counts are for the repositories read." |

## Layout from an earlier round or another direction

Ledger is one column: sentence, facts line, Open now, log. Chart-left with totals-right is not in Ledger; it lives in Roster Home (tiles on top, repositories left, day-slot chart and table right, `other-roster-full-home.png`). Open-leak rows: Ledger "Open now", Roster repository rows and Grid "To do" cards carry the same pieces and nearly the same sentence ("Not confirmed: the last check could not read ..."). That is one shared part across all three directions, not Ledger's idea. Repository chips: Ledger uses state tags only in the Repositories table; Roster uses them on Home; Grid under each column. Grid and Ledger both draw "Repositories watched / Checks / Leaks found" and the sentence "Last check ... It found 2 leaks." (shared fact line, in one row for Ledger, three tiles for Roster, three labels for Grid). The check log with a bar in each row is Ledger's own and is not copied from Roster's chart or Grid's grid. Ledger code did not change in round 19 (the commit touched Roster, README and reports), so nothing new was lifted. I see no layout in Ledger from an older round.

## Skeptic (P4)

R1: re-measured, not read from the picture: pill box 22 to 390 and Rules tab 294 to 384 against a window right edge of 312 (`z3.json`), and the picture shows the pill cut and the tab strip cut at "Repositories". The doubling script scales fonts only, not zoom, and the sample bar above the app is not part of the app; the cut is inside `.window`. Held at medium for the same reason as run 14 (an unchanged finding after a round that claimed to fix the title bar at 320).
R2: grep for `next_cursor` and `cursor` in `docs/look` finds nothing. Held.
R3: re-derived from the files: `runs/leak-open.json` page total 1, `status/leak-open.json` totals runs 3; `runs/all-clear.json` total 2, `status/all-clear.json` totals runs 9. The page text lists "3 checks" and one row with no sentence. Held at medium because Roster shows the page can name the gap; it would drop to low if the owner rules that sample faults are not for the page to explain.
Dropped as false: tab order (visual equals tab order at 1280 and 390 on 3 views; the first stops are the sample bar, not the app); "Checking 0 of 5" never counting (sample limit; low L2); a first suspicion that the "Last check" line at the foot of the log hides the age (it is the same minutes as the menu panel, 1 h 27 min, so it reconciles).
Numbers checked on the served page against `contract/samples`: Full: 5 repositories = 5 rows on Repositories; 12 checks and 5 leaks found = `status/full` totals; "1 leak is open, 1 not confirmed" = open_now 2 split by the unreadable repository; Dec 20 row "2, Key or token 1, File to keep private 1, All 5, 1 not read" = report plus run; "Last check 1 h 27 min ago" = 08:03Z to 09:30Z; Rules key 3 and file 2 = totals by kind. Leak: 1 open, 3 checks, 2 repositories, 1 row. Clear: 9 checks, 3 repositories, log says "All 5" (sample fault named in the README, drawn as is). Thin: 1 check, 1 repository. Unread: 2 repositories, 9 checks, 0 found, "All 5, 1 not read". All match their sources; the only mismatch is the one in R3, which is a missing sentence and not a wrong number.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake, job, run plan | pass | this file |
| P1 capture, 108 pages | pass | `sweep.json`, `*-light.png` |
| P2 lanes | see below | |
| P3 judge | finding: 3 medium, 0 high | table above |
| P4 skeptic | pass | section above |
| P5 improve | pass: the fix is named in each finding (a FULL review draws no redesign) | table above |
| P6 verify | pass: each finding seen on the served page | `.review/run15-ledger/` |
| P7 report | pass | this file |
| Lane 1 taste | finding: none new; L5 low | `full-home-1280-light.png` |
| Lane 2 data truth | finding R3 | skeptic numbers |
| Lane 3 states | pass for empty, norecord, offline, running, thin, unread, full; finding R3 in leak and clear | `sweep.json` |
| Lane 4 interaction | pass: Check all now, double click, Stop, how-to, Check again, Escape, panel, repo click; L2, L7 low | `flows.json`, `flow-howto-1280.png` |
| Lane 5 motion | pass: reduced motion leaves 0 running animations | `flows.json` anims |
| Lane 6 design-system drift | pass for tokens; L4 low | `style.css` |
| Lane 7 copy | pass | pictures |
| Lane 8 landing narrative | does not fit: not a landing page | |
| Lane 9 3D and canvas | does not fit: none | |
| Lane 10 access and performance | pass for contrast 0, targets 0, errors 0, focus rings; finding R1 for enlarged text | `sweep.json`, `z3-home.png` |
| Lane 11 workflow UX | finding R2 | `full-home-1280-light.png` |
| Lane 12 responsive | pass at 390 (no sideways scroll, 108 pages); finding R1 at 320 with large text; L6 low | `sweep.json`, `z3.json` |
| Lane 13 attack questions | rows below | |
| Lane 14 read-only walk | pass: all views reached by click and by address, no write made | `flows.json` |
| Native Mac window (menu bar extra, window) | not run: the design runbook has no lane for a native window and this is a web mock. Read as a bar against Apple's Human Interface Guidelines for a menu bar extra and a window: the panel opens under the icon, shows the state first and one action, closes on Escape and on Close; the drawn traffic lights are legal in a mock and must be the system frame in the build; no critical control sits in a bottom bar. Not measured on a real window, a real menu bar or the system text size. | `menu-full-1280.png`, `flows.json` |
| A1 five-second test | pass | `full-home-1280-light.png` |
| A2 can I rest | pass | same |
| A3 is anything red | pass | `leak-home-1280-dark.png` |
| A4 distant read, click in | pass | same |
| A5 reconcile | finding R3; L2, L3 low | `leak-home-1280-dark.png`, `flows.json` |
| A6 lying signal | L1 low (green "Clear" on a partial check) | `unread-home-1280-light.png` |
| A7 stranger explainer | pass | pictures |
| A8 trace the logic | pass | `full-home-1280-light.png` |
| A9 first-time visitor | pass: norecord and empty tell the first step | `sweep.json` text |
| A10 expert in a hurry | finding R2; L6 low | `runs/full.json` |
| A11 hostile network | pass: offline says what to do and offers Try again | `sweep.json` offline text, `flows.json` menu_offline |
| A12 10x and 0x | pass for zero data and long names (no sideways scroll); finding R1 for enlarged text | `flows.json`, `z3.json` |
| A13 tab away and back | does not fit: static samples, no clock | |
| A14 refresh | pass: state, view, repo in the address | `flows.json` repoClickUrl |
| A15 double click, back, deep link | finding R2 (no path to older checks); double click and deep link pass | `flows.json` |
| A16 wrong order | pass: Check again disabled in a run, Stop shows only while running | `flows.json` |
| A17 pre-mortem | pass in words for the partial check; L1 low | pictures |
| A18 remove one | L5 low | |
| A19 cheap or expensive | pass | pictures |
| A20 error-looking layout | pass: the run 14 overflow is gone (0 overflowing rows) | `p2.json` |
| A21 different concept | pass with a note on the shared open-leak row and fact line | section "Layout" |
| A22 who calls whom | does not fit: no system diagram | |
| A23 code or AI | does not fit: no model output on the page | |
| A24 self-diagnosis | does not fit: steps shown are for the owner only | |
| A25 honest to what is built | pass: sample actions marked in the README | `docs/look/README.md` |
| A26 two layers, one language | does not fit: one view type | |
| A27 adversarial text | not run this round: the 150-character markup name was re-run in the terminal only and gave no overflow; no picture kept (run 14 picture still stands for the same code) | `f2.cjs` |
| A28 reduced everything | pass for reduced motion; forced colours loses the bar (L4 low); L7 low; print and no-script not run: not part of the app idea | `flows.json` |
| A29 bar page test | does not fit: not a tool page of another product | |
| A30 old way | L4 low: dead code of old rounds | `style.css` |

Gate: FAIL (0 blocker, 0 high, 3 medium open)
