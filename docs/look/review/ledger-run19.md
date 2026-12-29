Gate: PASS (0 blocker, 0 high, 0 medium open)

# Ledger direction, design review run 19

Report: the Ledger direction of the Spillproof look (`docs/look/ledger` with `docs/look/shared`), FULL run P0 to P7 of the design runbook. The brief said round 20; the served commit is 9899b6a, which is round 26. Since run 18 (f02191d) only `docs/look/ledger/style.css` changed for Ledger (round 26: the how-to box at 400 px and narrower). I did not draw the page. Judge and skeptic were separate steps of one session. No helper agents. Phone and 320 at 200 percent rules are practice defaults.

Method: one headless Chromium with one page at a time, closed after each script; read-only (sample actions change no data). Served from the checkout root at port 8901 (server stopped at the end), time zone America/New_York. Pictures and probes: `.review/run19-ledger/` (not committed). `node --test test/look.test.mjs`: 14 of 14 pass (`test.log`).

Job (P0, `docs/look/README.md` and the ticket idea): show whether a leak is open and what to do next, with time as the spine. Persona: the owner glancing at the app. Can I rest: yes. Heading, title-bar pill and menu bar icon answer in the first view of every state.

Coverage: 9 states x 3 views x 2 widths (1280, 390) x 2 themes = 108 pages, all reached (`sweep.json`, `sweep.out`). Console errors 0. Sideways page scroll 0. Targets under 24 px 0. Text under 12 px 0. Contrast failures 0 (`contrast.out`). Flows (`flows.json`, `f2.out`, `old.out`, `ov.out`, `z3.out`, `z4.out`, `bar.out`, `p320.out`, `sh.out`, `hw2.out`): Check all now, double click, Stop, how-to and Check again, menu bar panel in 9 states, Escape, repository click from the panel, tab order at 1280 and 390, reduced motion (0 animations), a 150-character name with markup at 390, 320 wide plain and with every font doubled, "Show older checks" in 9 states. Forced colours was not re-run: the source rule is unchanged (`style.css` line 97), so L4 stands from run 18.

## Run 18 findings against the served page

| Run 18 | Result on round 26 | Evidence |
|---|---|---|
| H1 how-to box cut at 400 and narrower on Repositories | fixed: the box sits at 22 to 298 at 320, 22 to 368 at 390, 22 to 378 at 400, inside windows that end at 312, 382, 392. Checked at 320, 360, 390, 400, 420, 500, 720, 1280 on full-repos, full-home, leak-repos: 24 of 24 inside | `hw2.out` |
| L13 heading count "5" cut at 320 doubled | remains (low): "5", "2", "3" still cut by the edge on Repositories | `ov.out`, `z4.out` |
| L14 bar scale not named | remains (low); the scale is shared: in the full state the 2-find row fills 240 of 240, the 0 rows fill 0; in leak, 1 find fills 100 percent | `bar.out` |
| L1, L2, L3, L6, L7, L8, L9, L11, L15 | remain, low, unchanged | `f2.out`, `flows.json`, `sweep.json`, `old.out` |
| L4 forced colours and unused `runChart`, `figures` | remain, low (source unchanged) | `style.css` 97, `parts.mjs` 134, 161 |

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| L16 | low | Home log, unread state | The Dec 20 row is tagged green "Clear" and counted 0 although one repository was not read; the partial scope ("All 5, 1 not read") is small grey text at the far right (same as L1, now seen again). The heading above is amber and says so. | A6 | `unread-home-1280-light.png` |
| L13 | low | Repositories, 320 wide, text doubled | The heading count (5, 2, 3) is cut by the window edge. The total is also on Home. | A12 | `ov.out`, `z4-repos.png` |
| L14 | low | Home log | Bar scale (find count over the largest count shown) is not named; zero rows draw an empty track beside "0". | A6, A18 | `bar.out` |
| L2 | low | Check all now | "Checking 0 of 5" never counts (fixed sample), and says 5 in the leak state where 2 repositories are watched. | A5 | `flows.json` |
| L3 | low | Repositories, full | sample-api shows the file leak that Open now gives to sample-site (sample fault, README). | A5 | `flows.json` sel |
| L4 | low | Source and forced colours | Unused `runChart` and `figures`; the forced-colours rule names `.bar`. | A30, A28 | `style.css`, `parts.mjs` |
| L6 | low | Repositories at 390 | No Last check column (the table is stacked); the number "2" before "Key or token 1, File to keep private 1" has no label. | A10 | `full-repos-390-light.png` |
| L7 | low | Home log | Each log row takes a tab stop and does nothing on Enter. | A28 | `f2.out` |
| L8 | low | Check all now, Stop | No log row for the owner's own action; the rows are the same before, during and after Stop. | A15, A16 | `flows.json` |
| L9 | low | Rules, offline | "Engine not running" in the title bar and "Your private list is in use. Found counts: engine not running." in the body. | A11 | `sweep.json` |
| L11 | low | "Show older checks" | Opens a note; only the full and running samples have a next page and it holds no rows. | A25 | `old.out` |
| L15 | low | Empty state | "Check all now" is offered although nothing is watched. | A16 | `sweep.json` empty-home |

Low items are not counted. Counts: blocker 0, high 0, medium 0 open.

## Information design, data visualization, actionability, the owner's words

Information design: strong. One column in reading order: answer, four facts, what is open with its step, then the check log, newest first. The counted-apart rule ("1 leak is open, 1 not confirmed") holds in heading, pill, menu bar icon, panel, Open now and Repositories.

Data visualization: acceptable for a log decoration. All tracks have one length (240 at 1280, 304 at 390), so rows compare. No axis or scale note (L14); it does not show how often checks find something, only the count in each check.

Actionability: good. Each open leak has its named step; the how-to box and Check again are now reachable at every tested width (H1 fixed). Stop is not cut at 320 doubled (22 to 106 in a window that ends at 312).

The owner's words:

| Asked | Result |
|---|---|
| What is watched | pass: "5 repositories watched"; names on Repositories |
| How often invoked | partly: "12 checks" and a range "Dec 13 to Dec 20"; no rate; newest 5 shown |
| How often found something | partly: "5 leaks found"; each row says what it found; the bar compares rows |
| How many repositories | pass |
| Current state of any leak per repository | pass on Repositories and in Open now |
| Home with history of runs or graph | partly: log with in-row bars; the older-checks control opens on nothing in the samples (a sample limit, README) |
| A repository view | pass at all tested widths |
| A rules view | pass: each rule with "N found" or "None found" |

## Layout from an earlier round or another direction

Ledger is one column: sentence, facts line, Open now, log. Round 26 changed a media block, not the layout idea. Chart-left with totals-right is not in Ledger; Roster Home has four tiles on top, repositories left, a day-slot chart and table right (`other-roster-full-home.png`). Grid has a To do row of cards and a check-by-repository grid (`other-grid-full-home.png`). Open-leak rows: Ledger "Open now", Roster repository rows and Grid "To do" cards share the sentence ("Not confirmed: the last check could not read ...") and the button; a shared part, not a Ledger layout idea and not from an older Ledger round. Repository chips: Ledger uses state tags only in the Repositories table; Roster uses them on Home, Grid under each column. The log with a bar in each row is Ledger's own. No layout in Ledger looks copied from another direction or an older round.

## Skeptic (P4)

H1 fix: re-run on fresh loads, 8 widths x 3 pages, all inside the window. The fix was checked at the widths that failed in run 18 (320, 390) and at 400 and 420 on both sides of the new rule's edge. No disproof found; it is closed, not downgraded.
No new medium or high: the only candidates were L16 (Clear tag on a partial check) and the doubled-text clip. L16 held low: the heading, pill and menu bar icon all state "not every repository was read", and the row text says "1 not read". Clip held low: the digit is cut but the total shows on Home.
Dropped as false: `z320_*` rows in `flows.json` (the script doubles fonts again on each element, so `bodyX` there is not a page fault; `z3` and `z4` double once and are valid); the "1 h 27 min ago x 2" overlap at 320 doubled in `ov.out` (two boxes of one wrapped sentence, `ovl.out`, `z4-home-full.png`).
Numbers checked on the served page against `contract/samples`: Full: 5 repositories = `repositories/full`; 12 checks and 5 leaks found = `status/full`; "1 leak is open, 1 not confirmed" = 2 open split by the unreadable repository; Dec 20 row "2, Key or token 1, File to keep private 1, All 5, 1 not read" = `runs/full`; "Newest 5 of 12" and in running "Newest 6 of 12" = rows drawn. Leak: 1 open, 3 checks, 2 repositories, "Newest 1 of 3". Clear: 9 checks, 3 repositories, "Newest 2 of 9" (rows read "All 5": sample fault, README). Thin: 1 check, 1 repository. Unread: 2 repositories, 9 checks, 0 found. Empty, norecord and offline name no number. All match; the unequal sample counts are named in the README.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake, job, run plan | pass | this file |
| P1 capture, 108 pages | pass | `sweep.json`, `*.png` |
| P2 lanes | see below | |
| P3 judge | pass: 0 blocker, 0 high, 0 medium | table above |
| P4 skeptic | pass | section above |
| P5 improve | pass: nothing to fix above low; a FULL review draws no redesign | table above |
| P6 verify | pass: each run 18 finding checked on the served page | `hw2.out` |
| P7 report | pass | this file |
| Lane 1 taste | pass; L14 low | `full-home-1280-light.png` |
| Lane 2 data truth | pass: numbers match; bar scale shared | `bar.out` |
| Lane 3 states | pass for all 9 states in all views; L9, L15, L16 low | `sweep.json` |
| Lane 4 interaction | pass: Check all now, Stop, double click, Escape, panel, older control, how-to; L2, L7, L8 low | `flows.json`, `hw2.out` |
| Lane 5 motion | pass: reduced motion leaves 0 animations | `flows.json` anims |
| Lane 6 design-system drift | pass for tokens; L4 low | `style.css` |
| Lane 7 copy | pass; L11 low | pictures |
| Lane 8 landing narrative | does not fit: not a landing page | |
| Lane 9 3D and canvas | does not fit: none | |
| Lane 10 access and performance | pass: contrast 0, targets 0, errors 0, focus order; forced colours not re-run (source unchanged, L4) | `sweep.out`, `contrast.out` |
| Lane 11 workflow UX | pass: the closing step is reachable at every width | `hw2.out` |
| Lane 12 responsive | pass at 390 and 320; 320 doubled L13 low | `p320.out`, `z4.out`, `ov.out` |
| Lane 13 attack questions | rows below | |
| Lane 14 read-only walk | pass: every view reached by click and by address, no write made | `flows.json` |
| Native Mac window (menu bar extra, window) | not run: the design runbook has no lane for a native window and this is a web mock. Read as a bar against Apple's Human Interface Guidelines for a menu bar extra and a window: the panel opens under the icon, shows state first and one action, closes on Escape and on Close; the drawn traffic lights are fine in a mock and must be the system frame in the build; the menu bar icon carries the count with a shape (triangle, shield), not colour alone. Not measured on a real window, menu bar or system text size. | `menu-*.png`, `flows.json` menu rows |
| A1 five-second test | pass | `full-home-1280-light.png` |
| A2 can I rest | pass | same |
| A3 is anything red | pass | `leak-home-1280-dark.png` |
| A4 distant read, click in | pass | `full-home-1280-light.png` |
| A5 reconcile | pass; L2, L3 low | skeptic numbers |
| A6 lying signal | pass; L14, L16 low | `unread-home-1280-light.png` |
| A7 stranger explainer | pass | pictures |
| A8 trace the logic | pass | `full-home-1280-light.png` |
| A9 first-time visitor | pass: norecord and empty tell the first step | `sweep.json` |
| A10 expert in a hurry | pass; L6 low | `hw2.out` |
| A11 hostile network | pass: offline says what to do and offers Try again; L9 low | `flows.json` menu_offline |
| A12 10x and 0x | pass for zero data and a 150-character name with markup; L13 low | `f2.out`, `ov.out` |
| A13 tab away and back | does not fit: static samples, no clock | |
| A14 refresh | pass: state, view and repository in the address | `flows.json` repoClickUrl |
| A15 double click, back, deep link | pass; L8 low | `flows.json` |
| A16 wrong order | pass: Stop only while running; L15 low | `flows.json` |
| A17 pre-mortem | pass in words for the partial check; L16 low | pictures |
| A18 remove one | L14 low (empty tracks beside "0") | `full-home-1280-light.png` |
| A19 cheap or expensive | pass | pictures |
| A20 error-looking layout | pass: 0 overflow at 1280 and 390 | `sweep.out` |
| A21 different concept | pass with a note on the shared open-leak row | section "Layout" |
| A22 who calls whom | does not fit: no system diagram | |
| A23 code or AI | does not fit: no model output on the page | |
| A24 self-diagnosis | does not fit: the steps shown are for the owner only | |
| A25 honest to what is built | pass: sample actions marked in the README; L11 low | `docs/look/README.md` |
| A26 two layers, one language | does not fit: one view type | |
| A27 adversarial text | pass: 150-character name with an image tag at 390, no image drawn | `f2.out` |
| A28 reduced everything | pass for reduced motion; forced colours not re-run (L4); L7 low; print and no-script not run: not part of the app idea | `flows.json` |
| A29 bar page test | does not fit: not a tool page of another product | |
| A30 old way | L4 low: dead code of old rounds | `parts.mjs` |

Gate: PASS (0 blocker, 0 high, 0 medium open)
