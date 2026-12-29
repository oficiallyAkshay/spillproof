Gate: FAIL (0 blocker, 0 high, 1 medium open)

# Ledger direction, design review run 12

Report: the Ledger direction of the Spillproof look (`docs/look/ledger` with `docs/look/shared`), REVIEW, FULL run P0 to P7 of the design runbook on commit 2579802 (round 14), time box 12 minutes. The reviewer did not draw the page. The judge and skeptic passes were run by the same session as separate steps with their own probes; phone rules are practice defaults.

Method: one headless Chromium, one page at a time, closed at the end; read-only (the sample actions change no data). Served at port 8731 from the repository root. Pictures, scripts and probe output: `.review/run12-ledger/` (not committed).

Job (P0, source `docs/look/README.md`): show whether a leak is open and what to do next, time as the spine. Persona: the owner glancing at the app. Can I rest: yes, the heading and the title-bar mark answer in the first view on every state.

Coverage: 9 states (full, thin, empty, clear, leak, norecord, unread, offline, running) x 3 views x 2 widths (1280, 390) x 2 themes = 108 pages, all reached (`sweep.json`). Console errors 0. Sideways page scroll 0. Targets under 24 px 0. Text under contrast 0 (the probe found real text on every page, so it could fail). Text under 12 px: 11 px chart scope labels on 24 pages (L1 below). Flows (`flows.json`): Stop in running state, tab walk at 1280 and 390, repository rows with an open leak on an unreadable row, thin chart geometry, double click on Check all now, menu bar panel and Escape, reduced motion plus forced colours, long repository name at 390 (172 characters, markup in it), 320 wide at root font 200 percent.

## Round 14 fixes, verified

| Run 11 finding | Result | Evidence |
|---|---|---|
| Stop leaves the Checking column | fixed: before Stop 6 columns incl. "Dec 20 4:00 AM. Checking", after Stop 5 and no Checking | `flows.json` runBefore, runAfter, `running-stop-1280.png` |
| Tab order: chart before open list | fixed at 1280 (Home, Repositories, Rules, Check all now, 5 chart columns, then sample-api, Replace the secret); NOT fixed at 390, see F1 | `flows.json` tabFull1280, `tab390.cjs` output |
| Read-access step on an unreadable row with an open leak | fixed: sample-site row shows "Remove it from the files" and "The last check could not read it. Give Spillproof read access..." | `flows.json` rows_full, `full-repos-1280.png` |
| Long repository name at 390 | fixed: name ends in an ellipsis inside its column (cell 22 to 137, text ends 125), page width 390 = scroll width 390, markup shown as text | `flows.json` long390, `long-390.png` |
| Thin chart empty look | partly: one check now draws a short strip (bars box 165 px high, bar 47 px under its number), but the window still has about 250 px empty below it, see L2 | `thin-home-1280-dark.png`, `flows.json` thinGeom |

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| F1 | medium | Full and Leak open, Home, 390 | The round 14 rule `.grid .rail { order: -1 }` puts the open list and the totals above the chart on the phone, but the page source still holds the chart first. Tab goes Check all now, then the chart (y 755), then jumps back up to sample-api (y 331) and Replace the secret. Focus order differs from visual order. The same CSS order also puts the chart, the hero, under the fold on a phone. | F4.11 keyboard order, F13.30 source order equals priority, A10 | `.review/run12-ledger/tab390.cjs` output (y values per stop), `full-home-390-light.png` |
| L1 | low | Home with a chart, 1280 and 390 (24 pages) | The chart scope labels ("All 5", "1 repo", "Push") are 11 px (`.col-scope`). Allowed by F19.10 (11 px floor), under the phone floor of 12 px | F13.11 | `sweep.json` small field |
| L2 | low | Thin, Home, 1280 and 390 | With one check the idle slots are drawn at different baseline heights (Dec 13 to Dec 18 at one height, Dec 19 lower, Dec 20 lowest) and the day label "Dec 13 to Dec 18" wraps to two lines. About 250 px of the 1280 window stays empty under the content. Better than run 11 F5, not an error read | A20 | `thin-home-1280-dark.png`, `thin-home-390.png` |
| L3 | low | Repositories, 390 | The Last check column is dropped at 390, so "In the last check" is not shown; a name is cut at 14 characters ("sample-avery...") but the full name is in the title | A12 | `long-390.png` |

Low items are not counted in the gate.

## Skeptic (P4)

F1 re-run on a second page load of state leak at 390: same order (y 678 chart, then 331 sample-api). Round 14 CSS read: the order rule is inside `@media (max-width: 720px)`, so it cannot affect 1280, which matches the probe. Numbers re-derived from the samples on Full Home: Checks 12, Repository checks 56, Leaks found 5 = 3 + 2, Repositories watched 5 = 5 rows, "5 of 12 checks on record are shown" = 5 drawn columns after the running column is dropped. All match. False positives dropped: "offscreen text" at 390 on Home (chart columns inside the horizontally scrolling strip, which opens on today; 0 page overflow); the title-bar control reading "StoppedCheck all now" after Stop (a label plus a control, both visible).

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake, run plan | pass | this file |
| P1 capture, 108 pages | pass | `sweep.json` |
| P3 judge | pass: 1 medium, 0 high | table above |
| P4 skeptic | pass | section above |
| P5 improve | pass: fix named in Opinion | below |
| P6 verify | pass: findings seen on the served page | `.review/run12-ledger/` |
| P7 report | pass | this file |
| Lane 1 taste | pass; L2 low | `thin-home-1280-dark.png` |
| Lane 2 data truth | pass | skeptic numbers |
| Lane 3 states | pass: Stop now clean | `running-stop-1280.png` |
| Lane 4 interaction | finding F1; Check all now, double click, Stop, menu Escape pass | `flows.json` |
| Lane 5 motion | pass: reduced motion leaves 0 running animations | `flows.json` anims |
| Lane 6 design-system drift | not run: time box (carried from run 10) | |
| Lane 7 copy | pass | `sweep.json`, pictures |
| Lane 8 landing narrative | does not fit: not a landing page | |
| Lane 9 3D and canvas | does not fit: none | |
| Lane 10 access and performance | pass: contrast 0, targets 0, console errors 0, forced colours draws | `forced-1280.png` |
| Lane 11 workflow UX | pass: read-access step now on the unreadable row | `full-repos-1280.png` |
| Lane 12 responsive | finding F1; pass at 390 and 320 with 200 percent font (0 past the edge) | `w320-200.png`, `long-390.png` |
| Lane 14 product, outcome | pass; write steps not run: write | `menu-1280.png` |
| Native Mac window lane | not run: the window is an HTML mock. NW rows passed by hand on the mock: a title bar with a three-light mark, a view switch, one main button, a menu bar item with a count and a name, Escape closes the panel, text not clipped at 390. Native-only rows (real traffic lights, system font, vibrancy, window resize) need a built window | `menu-1280.png` |
| A1 five-second test | pass | `full-home-1280-light.png` |
| A2 can I rest | pass | same |
| A3 is anything red | pass | `unread-home-1280-light.png` |
| A4 distant read, then click in | pass | `leak-home-1280-light.png` |
| A5 reconcile | pass | skeptic section |
| A6 lying signal | pass: Stop removes Checking | `running-stop-1280.png` |
| A7 stranger explainer | pass | `full-home-1280-light.png` |
| A8 trace the logic | pass | skeptic section |
| A9 first-time visitor | pass: Empty and No record say what to do first | `empty-home-1280-light.png`, `norecord-home-1280-light.png` |
| A10 expert in a hurry | finding F1 (phone width); 1280 pass | `tab390.cjs` |
| A11 hostile network | does not fit: no network step was changed in round 14; run 11 pass carried | |
| A12 10x and 0x | pass: long name fits; L3 low | `long-390.png` |
| A13 tab away and back | does not fit: no live clock | |
| A14 refresh | pass: state, view and repository stay in the address | `flows.json` |
| A15 double click, back, deep link | pass: double click leaves one running check; deep link opens the right view | `flows.json` dbl |
| A16 wrong order | pass: Stop in running state | `running-stop-1280.png` |
| A17 pre-mortem | pass: read-access step reachable on an unreadable row with an open leak | `full-repos-1280.png` |
| A18 remove one | pass | |
| A19 cheap or expensive | pass | `full-home-1280-light.png` |
| A20 error-looking layout | L2 low | `thin-home-1280-dark.png` |
| A21 different concept | pass: time chart is the hero | pictures |
| A22 who calls whom | does not fit: no system diagram | |
| A23 code or AI | does not fit: no model output | |
| A24 self-diagnosis | pass | |
| A25 honest to what is built | pass: actions show sample answers only | `flows.json` |
| A26 two layers | does not fit: no flat and 3D pair | |
| A27 adversarial text | pass: markup name rendered as text | `long-390.png` |
| A28 reduced everything | pass: reduced motion 0 running, forced colours draw; print and scripts off not re-run (round 14 touched neither) | `forced-1280.png` |
| A29 bar page test | does not fit: not that tool family | |
| A30 old way | not run: time box (run 10 carried) | |

## Opinion

Keep the chart first in the source and, at 390, either leave the rail after the chart or move the chart under the sentence, so the focus order and the picture agree. Give the scope labels 12 px.

COUNTS {"blocker":0,"high":0,"medium":1,"unanswered":0}
