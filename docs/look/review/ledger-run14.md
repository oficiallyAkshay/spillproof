Gate: FAIL (0 blocker, 0 high, 3 medium open)

# Ledger direction, design review run 14

Report: the Ledger direction of the Spillproof look (`docs/look/ledger` with `docs/look/shared`), REVIEW, FULL run P0 to P7 of the design runbook on commit 04d2005 (round 17). The reviewer did not draw the page. Judge and skeptic were separate steps of one session. No helper agents were used. Phone rules are practice defaults.

Method: one headless Chromium, one page at a time, closed at the end; read-only (the sample actions change no data). Served from the repository root at port 8851, time zone America/New_York. Pictures and probes: `.review/run14-ledger/` (not committed). `node --test test/look.test.mjs`: 14 of 14 pass.

Job (P0, `docs/look/README.md` and the ticket idea): show whether a leak is open and what to do next, with time as the spine. Persona: the owner glancing at the app. Can I rest: yes, heading, title-bar pill and menu bar icon answer in the first view of every state.

Coverage: 9 states x 3 views x 2 widths (1280, 390) x 2 themes = 108 pages, all reached (`sweep.json`). Console errors 0. Sideways page scroll 0. Targets under 24 px 0. Text under contrast (4.5, or 3 large) 0. Text under 12 px 0. Flows (`flows.json`, `flows2.json`, `p2.json`, `z320.json`): Check all now, Stop, double click, how-to and Check again, menu bar panel in 9 states, Escape, repository click from the panel and from Home, tab order at 1280 and 390 on 3 views, reduced motion, 150-character repository name with markup at 390, 320 wide with text doubled.

## Run 13 findings against the served page

| Run 13 | Result on round 17 | Evidence |
|---|---|---|
| F1 Repositories and Home disagree on the step for sample-site | fixed: the row reads "File to keep private, open 2 h, Not confirmed" with "Give read access", the same as Home | `full-repos-1280-light.png` |
| F2 stopped check says "Not checked yet" | fixed: "Stopped before it counted", failed row "Failed before it counted" | `full-home-1280-light.png` |
| F3 partial check tagged Clear with no mark | partly fixed: the row now says "All 5, 1 not read", but the text overflows its column (F1 below) and the tag stays green "Clear" (L1) | `unread-home-1280-light.png`, `p2.json` |
| F4 scope hidden at 390 | fixed: scope sits on its own line under each check at 390 and 320 | `full-home-390-light.png` |
| F5 no way to reach older checks | not fixed: only the wording changed ("Newest 5 of 12 checks. The totals above count all 12."); no control (F3 below) | `full-home-1280-light.png` |
| L1 to L7 (low) | L1 (title bar "Checking 0 of 5" while 2 watched, no log row added in the leak state), L2 (forced colours bar), L5 (dead code, 37 lines still match old chart classes; shared `runChart`, `figures`, a second `reportLine`), L6, L7 remain | `flows.json`, `style.css` |

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| F1 | medium | Home log, 1280, full and One-not-read states (light and dark), first row | Round 16 added ", 1 not read" to the scope cell. The cell is 64 px wide with no wrap. "All 5, 1 not read" is about 96 px, so it runs past the right end of the row rules, about 30 px into the window padding, while every other row ends on the rule. Probe: `.ls` of that row has scrollWidth above clientWidth. The one fact the round was meant to add sits on the row that looks broken. | A6, A20 (layout that reads as a fault) | `unread-home-1280-light.png`, `full-home-1280-dark.png`, `p2.json` (clipped true) |
| F2 | medium | All views, 320 wide with text at 200 percent | The window clips its content (`overflow: hidden`) and the title bar does not wrap. The status pill is cut ("1 leak open, 1 not confi"), and the Rules tab lies at x 294 to 384 in a window that ends at 312: it cannot be seen or touched. A click in the probe only works because the tool scrolls the hidden content. Text size was doubled by script on every text element (a text-only enlarge); the page is not zoom-proof. | Responsive practice default, reflow with enlarged text | `z320-full-home.png`, `z320.json`, `z2.cjs` output |
| F3 | medium | Home, full state ("Newest 5 of 12") | The owner asked for a history of runs. The page shows 5 of 12 and states the rest exist; `contract/samples/runs/full.json` carries `next_cursor` `c0a1b2c34`, and no code path reads it or draws a control. A leak found six checks ago cannot be reached. Round 16 only reworded the sentence. Would drop to low only if the owner rules that five rows is the whole Home. | A10, A15, owner's words (history of runs) | `full-home-1280-light.png`, `runs/full.json` |
| L1 | low | Home log, unread state | Heading is amber "not every repository was read" and the Dec 20 row tag is still green "Clear"; the amber fact is a quiet word at the far right. | A6 | `unread-home-1280-light.png` |
| L2 | low | Check all now | "Checking 0 of 5" never counts (fixed sample); in the leak state it says 5 while 2 are watched; the full state adds no "Checking" log row, the Check runs state does. | A5 | `flows.json` t1, leakT, leakRun |
| L3 | low | Repositories, full state | sample-api shows "2 Key or token 1, File to keep private 1" while sample-site carries the open file leak (sample fault, not in the README list of known sample faults). | A5 | `full-repos-1280-light.png`, samples |
| L4 | low | Source | Dead rules for old chart layouts (37 lines match) and unused shared `runChart`, `figures`; forced-colours rule names `.bar`, the log uses `.lbar i`. | A30, A28 | `style.css`, `parts.mjs` |
| L5 | low | Home log | Zero-find rows draw an empty grey track that adds nothing beside the "0". | A18 | `full-home-1280-light.png` |

Low items are not counted in the gate. Counts: blocker 0, high 0, medium 3 open.

## Information design, data visualization, actionability, the owner's words

Information design: strong. One column in reading order: answer, four facts, what is open with its step, then the check log. Time is the spine and one line is one check. Counted-apart rule ("1 leak is open, 1 not confirmed") holds in heading, pill, panel and Repositories. Faults: F1 (the new fact is drawn off its column), F3 (history stops at five rows).

Data visualization: weak but honest. The only drawn data is the find count as an in-row bar scaled to the largest shown check, with the number beside it. It is fine for five rows. It has no scale, and in the leak state a single find fills the track. It does not show how often checks find something (12 checks, 5 leaks found is a figure, not a picture). I judge a picture of the history optional here; the reach into the history (F3) is not.

Actionability: good. Each open leak has one button, with how-to and Check again inside, and an unconfirmed one offers read access. Both views now give the same step (run 13 F1 fixed). A stopped or failed check offers no step.

The owner's words:

| Asked | Result |
|---|---|
| What is watched | pass: "5 repositories watched", names on Repositories |
| How often invoked | partly: "12 checks" and a range; no rate; only 5 reachable (F3) |
| How often found something | partly: "5 leaks found"; the shown rows say which checks found; the other 7 cannot be seen |
| How many repositories | pass |
| Current state of any leak per repository | pass on Repositories and in Open now |
| Home with history of runs or graph | partly: a log with in-row bars, newest 5 (F3) |
| A repository view | pass |
| A rules view | pass: each rule with "N found" or "None found", note "Counts are for the repositories read." |

## Layout from an earlier round or another direction

Chart-left with totals-right is not in Ledger (one column, no grid). It still lives in Roster Home: tiles on top, repositories left, column chart and a "Checks" table right (`other-roster-full-home.png`). Open-leak rows: Ledger "Open now", Roster repository rows and Grid "To do" cards carry the same pieces and nearly the same sentence ("Not confirmed: the last check could not read ..."); this is a shared part, not a Ledger idea. Repository chips: Ledger has state tags only in the Repositories table; Roster uses them on Home. The check log with a bar in each row is Ledger's own and is not copied from Roster's table or Grid's chart. I see no layout in Ledger lifted from an older round; the one overlap to name is the open-leak row.

## Skeptic (P4)

F1: re-measured, not read from the picture: `.ls` box 1082 to 1146 and the text wider than the box (clipped flag true on row 1 of full and unread); the row rule ends at 1148 and the text ends near 1178 in the picture. Held at medium: it is on the first log row of the first view, in two states, and not a mock-only artifact (no sample bar covers it). At 390 the same text wraps correctly, so the fault is 1280 only.
F2: the doubling script scales fonts only, not zoom, and the sample bar above the app is not part of the app. The cut is inside `.window`. A real browser text enlarge at 320 would meet the same `overflow: hidden` and nowrap title bar. Held at medium; if the owner treats 320 at 200 percent as out of scope for a Mac window, it drops to low.
F3: grep for `next_cursor` in `docs/look` finds nothing. Held.
Dropped as false: tab order (visual equals tab order at 1280 and 390: Home, Repositories, Rules, Check all now, sample-api, Replace the secret, sample-site, Give read access, then log rows; no focus lost, 0 elements without a ring); "Checking 0 of 5" never counting (sample limit); the sample-bar buttons that tab before and after the app (not part of the app).
Numbers checked on the served page against `contract/samples`: Full: 5 repositories = 5 rows on Repositories; 12 checks, 5 leaks found = `status/full` totals; "1 leak is open, 1 not confirmed" = open_now 2 split by the unreadable repository; Dec 20 row 2 = report key 1 + file 1; "Last check 1 h 27 min ago" = 08:03Z to 09:30Z; Rules key 3 and file 2 = totals by kind. Leak: 1 open, 3 checks, 2 repositories. Clear: 9 checks, 3 repositories, log says "All 5" (sample fault in the README, drawn as is). Thin: 1 check, 1 repository. All match.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake, job, run plan | pass | this file |
| P1 capture, 108 pages | pass | `sweep.json`, `*-light.png` |
| P2 lanes | see below | |
| P3 judge | finding: 3 medium, 0 high | table above |
| P4 skeptic | pass | section above |
| P5 improve | pass: the fix is named in each finding | table above |
| P6 verify | pass: each finding seen on the served page | `.review/run14-ledger/` |
| P7 report | pass | this file |
| Lane 1 taste | finding F1; L5 low | `unread-home-1280-light.png` |
| Lane 2 data truth | pass | skeptic numbers |
| Lane 3 states | pass for empty, norecord, offline, running, thin, clear, leak; finding F1 in full and unread | `sweep.json` |
| Lane 4 interaction | pass: Check all now, double click, Stop, how-to, Check again, Escape, panel, repo click; L2 low | `flows.json` |
| Lane 5 motion | pass: reduced motion leaves 0 running animations | `flows.json` anims |
| Lane 6 design-system drift | pass for tokens; L4 low (dead rules) | `style.css` |
| Lane 7 copy | pass: stopped and failed words fixed | pictures |
| Lane 8 landing narrative | does not fit: not a landing page | |
| Lane 9 3D and canvas | does not fit: none | |
| Lane 10 access and performance | pass: contrast 0, targets 0, errors 0, focus rings on all; finding F2 for enlarged text | `sweep.json`, `z320-full-home.png` |
| Lane 11 workflow UX | finding F3 | `full-home-1280-light.png` |
| Lane 12 responsive | pass at 390; finding F2 at 320 with large text; 150-character name with markup shows as text, 0 images, 0 overflow | `z320.json`, `flows2.json`, `long-home-390.png` |
| Lane 13 attack questions | rows below | |
| Lane 14 read-only walk | pass: all views reached by click and by address, no write made | `flows.json` |
| Native Mac window (menu bar extra, window) | not run: the design runbook has no lane for a native window and this is a web mock. Read as a bar against Apple's Human Interface Guidelines for a menu bar extra and a window: the panel closes on Escape and on Close, shows state first and one action; the drawn traffic lights are legal in a mock and must be the system frame in the build; no critical control sits in a bottom bar. Not measured on a real window. | `menu-*-1280.png` |
| A1 five-second test | pass | `full-home-1280-light.png` |
| A2 can I rest | pass | same |
| A3 is anything red | pass | `leak-home-1280-light.png` |
| A4 distant read, click in | pass | same |
| A5 reconcile | pass for run 13 F1; L2, L3 low | `flows.json` |
| A6 lying signal | finding F1 (new fact drawn off column); L1 low | `unread-home-1280-light.png` |
| A7 stranger explainer | pass | pictures |
| A8 trace the logic | pass | `full-home-1280-light.png` |
| A9 first-time visitor | pass: norecord and empty tell the first step | `sweep.json` text |
| A10 expert in a hurry | finding F3 | `runs/full.json` |
| A11 hostile network | pass: offline says what to do and offers Try again | `offline-home-390-light.png` |
| A12 10x and 0x | pass: long name and zero data fine; F2 for enlarged text | `long-home-390.png` |
| A13 tab away and back | does not fit: static samples, no clock | |
| A14 refresh | pass: state, view, repo in the address | `flows.json` |
| A15 double click, back, deep link | finding F3 (no path to older checks); double click and deep link pass | `flows.json` |
| A16 wrong order | pass: Stop before the first 500 ms ignored, Check again disabled in a run | `flows.json` |
| A17 pre-mortem | pass: partial check no longer reads as plain clear in words; L1 low | pictures |
| A18 remove one | L5 low | |
| A19 cheap or expensive | pass | pictures |
| A20 error-looking layout | finding F1 | `unread-home-1280-light.png` |
| A21 different concept | pass with a note on the shared open-leak row | section "Layout" |
| A22 who calls whom | does not fit: no system diagram | |
| A23 code or AI | does not fit: no model output on the page | |
| A24 self-diagnosis | does not fit: steps shown are for the owner only | |
| A25 honest to what is built | pass: sample actions marked in the README | `docs/look/README.md` |
| A26 two layers, one language | does not fit: one view type | |
| A27 adversarial text | pass: markup in a name shows as text | `flows2.json` |
| A28 reduced everything | pass for reduced motion; forced colours loses the bar (L4 low); print and no-script not run: not part of the app idea | `flows.json` |
| A29 bar page test | does not fit: not a tool page of another product | |
| A30 old way | L4 low: dead code of old rounds | `style.css` |

Gate: FAIL (0 blocker, 0 high, 3 medium open)
