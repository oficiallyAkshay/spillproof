Gate: FAIL (0 blocker, 0 high, 1 medium open)

# Ledger direction, design review run 18

Report: the Ledger direction of the Spillproof look (`docs/look/ledger` with `docs/look/shared`), FULL run P0 to P7 of the design runbook. The brief said round 20; the served commit is f02191d, which is round 24. Since the run 17 commit (9f79778) the code changed in two Ledger-relevant places only: `docs/look/ledger/style.css` (4 lines: the bar column is a fixed 240 px track, and a block of rules for 400 px and narrower) and `docs/look/roster/style.css` (2 lines). The reviewer did not draw the page. Judge and skeptic were separate steps of one session. No helper agents were used. Phone rules and the 320 at 200 percent bar are practice defaults.

Method: one headless Chromium with one page at a time, closed after each script; read-only (sample actions change no data). Served from the checkout root at port 8891 (server stopped at the end), time zone America/New_York. Pictures and probes: `.review/run18-ledger/` (not committed). `node --test test/look.test.mjs`: 14 of 14 pass (`test.log`).

Job (P0, `docs/look/README.md` and the ticket idea): show whether a leak is open and what to do next, with time as the spine. Persona: the owner glancing at the app. Can I rest: yes. Heading, title-bar pill and menu bar icon answer in the first view of every state.

Coverage: 9 states x 3 views x 2 widths (1280, 390) x 2 themes = 108 pages, all reached (`sweep.json`, `sweep.out`). Console errors 0. Sideways page scroll 0. Targets under 24 px 0. Text under 12 px 0. Text under contrast 0 across the sweep (`contrast.out`). Flows (`flows.json`, `f2.out`, `old.out`, `ov.out`, `z3.json`, `z4.json`, `bar.json`, `p320.cjs`, `hw2.out`): Check all now, double click, Stop, how-to and Check again, menu bar panel in 9 states, Escape, repository click from the panel, tab order at 1280 and 390 on 3 views, reduced motion (0 animations), forced colours, 150-character name with markup at 390, 320 wide plain and with every font doubled, "Show older checks" in 9 states. One probe artefact dropped: `z320_*` in `flows.json` doubles fonts again on each element (the compounding variant), so its `bodyX 128` is not a page fault; `z3.cjs` and `z4.cjs` double once and are the valid probes.

## Run 17 findings against the served page

| Run 17 | Result on round 24 | Evidence |
|---|---|---|
| R1a Stop cut by 10 px at 320 doubled | fixed: Stop spans 22 to 106 in a window that ends at 312 | `sh.out` |
| R1b names end in "sam...", tags break inside the word | fixed: whole names (sample-lib, sample-api, sample-kit, sample-site, sample-docs) and whole tags at 320 doubled | `z4-repos.png`, `ov.out` |
| R1c heading count "5" cut at the edge | remains, now low (L13): the "5" is cut by 6 px at 320 doubled; the total is also on Home | `z4-repos.png`, `z3.json` bodyX 6 |
| N1 bar has no common scale | fixed in kind: every track is 240 px at 1280 (304 at 390) in all states; a fill is the find count over the largest count among the rows shown. The scale is not named on the page (L14) | `bar.json`, `full-home-1280-light.png` |
| L1 to L12 | L1, L2, L3, L5, L6, L7, L8, L9 remain (low, unchanged); L4 remains (forced colours still drops the log bar, picture `forced-full-home.png`); L10 and L12: the 320 plain table is clean, the 320 doubled title bar still takes a large slice of the window; L11 remains | `p320.cjs`, `old.out`, `forced-full-home.png` |

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| H1 | medium | Repositories, "Replace the secret" and "Rewrite the history" how-to, windows 400 px wide and narrower (new in round 24) | The how-to box opens at x = -91 in a window that starts at 8, so the left 99 px of the text and the Check again button sit outside the window and cannot be read or reached. Measured at 390 and 320, full and leak states. At 500 and wider, and on Home at every width, the box is inside the window. The same probe on the run 17 commit (9f79778) puts the box at 28 to 298 at 320 and 98 to 368 at 390, so round 24 caused it: the new rule block for 400 px and narrower makes table rows and cells blocks, which moves the box's anchor. This is the one step that closes a leak (make the secret invalid, then check again). Fix: anchor the box to the row, or let it sit in the flow under the button at 400 px and narrower, as it does on Home. | F4 interaction, A10, A16; a control must be reachable at every width | `howto-open-390-repos.png`, `hw2.out` (new and old, 5 widths x 3 pages), `sweep.out` (6 pages flag it) |
| L13 | low | Repositories, 320 wide, text doubled | The heading count "5" is cut by 6 px. | A12 | `z3.json` |
| L14 | low | Home log | The bar is the find count over the largest count shown, so one find fills the track in the leak state and two fill it in the full state; the page does not say so. Zero rows still draw an empty grey track beside "0" (L5). | A6 | `bar.json` |
| L1 | low | Home log, unread state | Heading is amber; the Dec 20 row (4 of 5 read) is tagged green "Clear"; the partial scope is a quiet word at the far right. | A6 | `unread-home-1280-light.png` |
| L2 | low | Check all now | "Checking 0 of 5" never counts (fixed sample); says 5 when 2 are watched in the leak state. | A5 | `flows.json` |
| L3 | low | Repositories, full | sample-api shows the file leak that Open now gives to sample-site (sample fault). | A5 | `full-repos-1280-dark.png` |
| L4 | low | Source and forced colours | Unused `runChart` and `figures`; the forced-colours rule names `.bar`, so the log bar and track vanish; the number stays. | A30, A28 | `forced-full-home.png` |
| L6 | low | Repositories at 390 | No Last check column (the table is stacked). | A10 | `full-repos-390-light.png` |
| L7 | low | Home log | Each log row takes a tab stop and does nothing on Enter. | A28 | `f2.out` |
| L8 | low | Check all now, Stop | No log row for the owner's own action; the 5 rows are the same before, during and after Stop. | A15, A16 | `flows.json` |
| L9 | low | Rules, offline | "Engine not running" in the title bar and "Your private list is in use." in the body. | A11 | `sweep.json` |
| L11 | low | "Show older checks" | Opens a note in prototype words; only the full and running samples have a next page, and it holds no rows. | A25 | `old.out` |
| L15 | low | Empty state | "Check all now" is offered although nothing is watched. | A16 | `sweep.json` empty-home |

Low items are not counted in the gate. Counts: blocker 0, high 0, medium 1 open.

## Information design, data visualization, actionability, the owner's words

Information design: strong. One column in reading order: answer, four facts, what is open with its step, then the check log, newest first. The counted-apart rule ("1 leak is open, 1 not confirmed") holds in heading, pill, panel, Open now and Repositories.

Data visualization: acceptable for a log decoration. Tracks now share one length, so rows compare with each other. There is no axis or scale note, a zero is an empty track, and the bar does not show how often checks find something.

Actionability: good on Home and on wide Repositories; broken on Repositories at 400 px and narrower, where the how-to box is cut (H1). Stop is no longer cut.

The owner's words:

| Asked | Result |
|---|---|
| What is watched | pass: "5 repositories watched", names on Repositories |
| How often invoked | partly: "12 checks" and a range; no rate; 5 shown, older named but no sample holds them |
| How often found something | partly: "5 leaks found"; each row says which checks found; the bar now compares across rows (L14) |
| How many repositories | pass |
| Current state of any leak per repository | pass on Repositories and in Open now |
| Home with history of runs or graph | partly: log with in-row bars, newest 5, an older-checks control that opens on nothing in the samples |
| A repository view | pass at 500 wide and up; H1 below 400 |
| A rules view | pass: each rule with "N found" or "None found" |

## Layout from an earlier round or another direction

Ledger is one column: sentence, facts line, Open now, log. Round 24 changed one grid column and a media block, not the layout idea. Chart-left with totals-right is not in Ledger; Roster Home has four tiles on top, repositories left, a day-slot chart and table right (`other-roster-full-home.png`). Grid has a To do row of cards and a check-by-repository grid (`other-grid-full-home.png`). Open-leak rows: Ledger "Open now", Roster repository rows and Grid "To do" cards share the same sentence ("Not confirmed: the last check could not read ...") and button, a shared part, not Ledger's own idea and not copied from an older Ledger round. Repository chips: Ledger uses state tags only in the Repositories table; Roster uses them on Home, Grid under each column. The log with a bar in each row is Ledger's own. I see no layout in Ledger copied from another direction or an older round.

## Skeptic (P4)

H1: re-run on fresh loads with a separate script for old and new code (`hw2.cjs`, 30 pages); the old copy of the stylesheet is the run 17 commit. Possible disproof: the sweep already flagged the six pages but the run 17 sweep reported none, so the flag is new. The picture shows the cut. Held at medium, not high: it is a phone width (practice default), the same step is reachable on Home at every width, and Repositories at 500 and up is fine.
L13 held low: the digit is cut but recognisable and the total is shown on Home.
L14 held low: the number sits beside every bar.
Dropped as false: the `z320_*` rows in `flows.json` (compounding script); the `howto-box` hits in the sweep for `over` at 390 are the same defect as H1, not separate.
Numbers checked on the served page against `contract/samples`: Full: 5 repositories = `repositories/full` totals; 12 checks and 5 leaks found = `status/full`; "1 leak is open, 1 not confirmed" = open_now 2 split by the unreadable repository; Dec 20 row "2, Key or token 1, File to keep private 1, All 5, 1 not read" = `runs/full`; Rules key 3 found = by_kind key 3; "Newest 5 of 12" and in running "Newest 6 of 12" = rows drawn. Leak: 1 open, 3 checks, 2 repositories, "Newest 1 of 3". Clear: 9 checks, 3 repositories, "Newest 2 of 9". Thin: 1 check, 1 repository. Unread: 2 repositories, 9 checks, 0 found. Empty, norecord and offline name no number. The unequal sample counts are named in the README as sample faults. All match.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake, job, run plan | pass | this file |
| P1 capture, 108 pages | pass | `sweep.json`, `*.png` |
| P2 lanes | see below | |
| P3 judge | finding: 1 medium, 0 high | table above |
| P4 skeptic | pass | section above |
| P5 improve | pass: the fix is named in the finding (a FULL review draws no redesign) | table above |
| P6 verify | pass: each run 17 finding checked on the served page; H1 re-run against the old commit | `hw2.out` |
| P7 report | pass | this file |
| Lane 1 taste | pass; L14 low | `full-home-1280-light.png` |
| Lane 2 data truth | pass: numbers match; bar scale fixed | `bar.json` |
| Lane 3 states | pass for all 9 states in all views; L9, L15 low | `sweep.json` |
| Lane 4 interaction | finding H1 (how-to at 400 and narrower); Check all now, Stop, double click, Escape, panel, older control pass; L2, L7, L8 low | `hw2.out`, `flows.json` |
| Lane 5 motion | pass: reduced motion leaves 0 animations | `flows.json` anims |
| Lane 6 design-system drift | pass for tokens; L4 low | `style.css` |
| Lane 7 copy | pass; L11 low | pictures |
| Lane 8 landing narrative | does not fit: not a landing page | |
| Lane 9 3D and canvas | does not fit: none | |
| Lane 10 access and performance | pass: contrast 0, targets 0, errors 0, focus order; forced colours L4 | `sweep.out`, `contrast.out` |
| Lane 11 workflow UX | finding H1 (the closing step is cut on a narrow Repositories) | `howto-open-390-repos.png` |
| Lane 12 responsive | finding H1; 320 plain clean; 320 doubled: L13 | `p320.cjs`, `z4-repos.png` |
| Lane 13 attack questions | rows below | |
| Lane 14 read-only walk | pass: every view reached by click and by address, no write made | `flows.json` |
| Native Mac window (menu bar extra, window) | not run: the design runbook has no lane for a native window and this is a web mock. Read as a bar against Apple's Human Interface Guidelines for a menu bar extra and a window: the panel opens under the icon, shows state first and one action, closes on Escape and on Close; the drawn traffic lights are fine in a mock and must be the system frame in the build; the menu bar icon carries the count with a shape, not colour alone. Not measured on a real window, menu bar or system text size. | `flows.json` menu rows |
| A1 five-second test | pass | `full-home-1280-light.png` |
| A2 can I rest | pass | same |
| A3 is anything red | pass | `full-home-390-dark.png` |
| A4 distant read, click in | pass | same |
| A5 reconcile | pass; L2, L3 low | skeptic numbers |
| A6 lying signal | pass; L1, L14 low | `unread-home-1280-light.png` |
| A7 stranger explainer | pass | pictures |
| A8 trace the logic | pass | `full-home-1280-light.png` |
| A9 first-time visitor | pass: norecord and empty tell the first step | `sweep.json` text |
| A10 expert in a hurry | finding H1 on the how-to path at 400 and narrower; L6 low | `hw2.out` |
| A11 hostile network | pass: offline says what to do and offers Try again; L9 low | `flows.json` menu_offline |
| A12 10x and 0x | pass for zero data and a 150-character name with markup; L13 low | `f2.out`, `z3.json` |
| A13 tab away and back | does not fit: static samples, no clock | |
| A14 refresh | pass: state, view and repository in the address | `flows.json` repoClickUrl |
| A15 double click, back, deep link | pass; L8 low | `flows.json` |
| A16 wrong order | pass: Check again disabled in a run, Stop only while running; L15 low | `flows.json` |
| A17 pre-mortem | pass in words for the partial check; L1 low | pictures |
| A18 remove one | L14 low (empty tracks beside "0") | `full-home-1280-light.png` |
| A19 cheap or expensive | pass | pictures |
| A20 error-looking layout | pass: 0 overflow at 1280 and 390 apart from H1 | `sweep.out` |
| A21 different concept | pass with a note on the shared open-leak row | section "Layout" |
| A22 who calls whom | does not fit: no system diagram | |
| A23 code or AI | does not fit: no model output on the page | |
| A24 self-diagnosis | does not fit: the steps shown are for the owner only | |
| A25 honest to what is built | pass: sample actions marked in the README; L11 low | `docs/look/README.md` |
| A26 two layers, one language | does not fit: one view type | |
| A27 adversarial text | pass: 150-character name with an image tag at 390, no image drawn | `f2.out` |
| A28 reduced everything | pass for reduced motion; forced colours loses the log bar (L4); L7 low; print and no-script not run: not part of the app idea | `forced-full-home.png` |
| A29 bar page test | does not fit: not a tool page of another product | |
| A30 old way | L4 low: dead code of old rounds | `parts.mjs` |

Gate: FAIL (0 blocker, 0 high, 1 medium open)
