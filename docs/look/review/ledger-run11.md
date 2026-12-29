Gate: FAIL (0 blocker, 0 high, 5 medium open)

# Ledger direction, design review run 11

Report: the Ledger direction of the Spillproof look (`docs/look/ledger` with `docs/look/shared`), REVIEW, FULL run P0 to P7 on commit 256bbb1 (round 13), finished about 4:51 PM EST on Dec 29, 2026 (time box 12 minutes). Reviewer did not draw the page. The judge and skeptic passes were run by the same session as separate steps with their own probes; phone rules are practice defaults.

Method: one headless Chromium through the read-only habit (no write steps; the sample actions change no data), one page at a time, closed at the end. Served at port 8700 from the repository root. Pictures and scripts: `.review/run11-ledger/` (not committed).

Job (P0, source: `docs/look/README.md`): show whether a leak is open and what to do next, with time as the spine (a chart of the checks). Persona: the owner glancing at the app. Can I rest: yes, the heading and the title-bar mark answer in the first view on all states.

Coverage: 9 states x 3 views x 2 widths (1280, 390) x 2 themes = 108 pages, all reached and pictured or read (`sweep.json`). Console errors 0, text under contrast 0, targets under 24 px 0, sideways page scroll 0 on all 108 (the contrast and target probes found real text and buttons on every page, so they could fail). Flows (`flows.json`): Check all now, double click, Stop (after 800 ms and in the running state), menu bar panel and Escape, repository link from Home, reload and Back, unknown view, aborted read, slow read, reduced motion, forced colours, print, scripts off, 320 wide at root font 200 percent, 10 times the repositories with a 200-character and a markup name, tab walk.

## Findings (all medium, all judged and re-run)

| Id | Where | Observation | Rule | Confidence | Evidence |
|---|---|---|---|---|---|
| F1 | Running, Home, 1280 and 390 | After Stop the heading and the control say "Stopped", but the chart still draws the "Checking" column beside the old checks. Seen in run 10 (N2) and again now | A6 lying signal, A16 | seen | `running-stop-1280.png`, `flows.json` |
| F2 | Full, Home, 1280 | Tab order: title bar, then the right column (open list), then the chart from right to left (Dec 20 to Dec 16). The chart is the left half and reads oldest to newest. Carried from run 9 and 10 (N9) | A10, F4 focus order | measured | `f2.cjs` output, `full-home-1280-light.png` |
| F3 | Full, Home and Repositories | sample-site reads "Cannot read" but its row and its Home entry offer only "Remove it from the files"; the read-access step shows only when no leak is open on the row. Grid names this case on Home with "Give read access". Carried from run 10 (F3) | F2 information, A17 pre-mortem | seen | `full-repos-1280-light.png`, `compare-grid-full-home-1280.png` |
| F4 | Full, Repositories, 390 (10x data, long name) | A long repository name is cut at 28 characters but still runs under the State and Finds columns ("...__x=1>None"). The markup name was escaped (no script ran) | A12 | measured | `tenx-390.png`, `flows.json` tenx |
| F5 | Thin and All clear, Home, 1280 | With one check the chart is one slot of 450 px: the "0" sits near the top and the 3 px bar floats 100 px lower; about 250 px of window is empty under the content (also Empty, No record, Offline at 1280 and the unread Repositories view at 390) | A20 error-looking layout | seen | `thin-home-1280-dark.png`, `unread-repos-390-dark.png` |

Low, not counted: Back leaves the app (views use replaceState; run 10 N11), unknown `view` marks no tab (N12), a click on Stop in the first 500 ms is dropped with no sign, with scripts off the page stays on "Reading the contract samples", Full Home says "5 of 5 repositories checked" while Repositories says sample-kit is not checked yet (a documented fault of the samples, `docs/look/README.md`).

## Skeptic (P4)

F1 re-run on a fresh load of the running state: the "Checking" column is present before and after Stop (same text list both times). F2 read twice (flows run and a second tab walk): same order both times. F3 read from the served rows. F4 and F5 seen once on a fresh load with forced data (F4 is a forced state: capped at medium). Numbers re-derived from the samples (`status/full`, `runs/full`, `repositories/full`): Checks 12 = runs total 12; Repository checks 56; Leaks found 5 = 3 + 2; Repositories watched 5 = 5 rows; "5 of 12 checks shown" = page size 6 with the running column excluded; open list 2 = 2. All match.
False positives dropped: "Stop does nothing" (my own click came within 500 ms; the page ignores that on purpose; Stop works at 800 ms); 0 others.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake, run plan | pass | this file |
| P1 capture, 108 pages | pass | `sweep.json` |
| P3 judge | pass: 5 medium, 0 high | table above |
| P4 skeptic | pass | section above |
| P5 improve | pass: fixes named in Opinion | below |
| P6 verify | pass: findings seen on the served page | `.review/run11-ledger/` |
| P7 report | pass | this file |
| Lane 1 taste | finding F5 | `thin-home-1280-dark.png` |
| Lane 2 data truth | pass, F3 | samples |
| Lane 3 states | finding F1 | `running-stop-1280.png` |
| Lane 4 interaction | finding F2; Check, double click, Stop, menu Escape pass | `flows.json` |
| Lane 5 motion | pass: reduced motion leaves 0 running animations | `flows.json` |
| Lane 6 design-system drift | not run: time box (run 10 N18 carried, not re-counted) | |
| Lane 7 copy | pass | `sweep.json` text |
| Lane 8 landing narrative | does not fit: not a landing page | |
| Lane 9 3D and canvas | does not fit: none | |
| Lane 10 access and performance | pass: contrast 0, targets 0, forced colours keep bars | `flow-forced-colors-1280.png` |
| Lane 11 workflow UX | finding F3 | `full-repos-1280-light.png` |
| Lane 12 responsive | pass at 390 and 320 (0 past the edge, 200 percent font); F4, F5 | `w320-200pct-repos.png` |
| Lane 14 product, outcome | pass with F3; write steps not run: write | `menu-1280.png` |
| Native Mac window lane | not run: no native window is built (the window is drawn in HTML); NW rows need Swift source or a running app | |
| A1 five-second test | pass | `full-home-1280-light.png` |
| A2 can I rest | pass | same |
| A3 is anything red | pass | `unread-home-1280-light.png` |
| A4 distant read, then click in | pass | `flow-repolink-1280.png` |
| A5 reconcile | pass on the page | skeptic section |
| A6 lying signal | finding F1 | `running-stop-1280.png` |
| A7 stranger explainer | pass | |
| A8 trace the logic | pass | |
| A9 first-time visitor | pass: Empty and No record say what to do first | `empty-home-1280-light.png` |
| A10 expert in a hurry | finding F2 | `f2.cjs` |
| A11 hostile network | pass: aborted read says it draws nothing it cannot read; slow read shows "Reading" | `flow-aborted-1280.png` |
| A12 10x and 0x | finding F4; 0x pass; markup name escaped | `tenx-390.png` |
| A13 tab away and back | does not fit: no live clock | |
| A14 refresh | pass: state, view and repository stay in the address | `flows.json` repoReload |
| A15 double click, back, deep link | double click pass, deep link pass; Back low (replaceState) | `flows.json` |
| A16 wrong order | finding F1 (Stop in running state) | |
| A17 pre-mortem | finding F3 | |
| A18 remove one | pass | |
| A19 cheap or expensive | pass | |
| A20 error-looking layout | finding F5 | `thin-home-1280-dark.png` |
| A21 different concept | pass: time chart is the hero, unlike Roster and Grid | compare pictures |
| A22 who calls whom | does not fit: no system diagram | |
| A23 code or AI | does not fit: no model output | |
| A24 self-diagnosis | pass | |
| A25 honest to what is built | pass: actions show sample answers only | |
| A26 two layers | does not fit: no flat and 3D pair | |
| A27 adversarial text | pass: markup name rendered as text, no script ran | `flows.json` tenx |
| A28 reduced everything | pass: reduced motion 0 running, forced colours keep bars, print renders; scripts off shows only the loading line | `flow-print-1280.png` |
| A29 bar page test | does not fit: not that tool family | |
| A30 old way | not run: time box (run 10 carried) | |

## Concept difference

Ledger: time is the spine (a chart of the checks is the hero, the answer and open list sit in a rail). Roster: repositories are the spine (tiles and a repository list, the check log as a small table). Grid: coverage is the spine (a rule by repository grid). Clearly different in idea; the one overlap is that Roster's right column also lists the checks newest first, but as a table, not the hero.

## Opinion

Make Stop remove the Checking column, put the rail after the chart in focus order, and show the read-access step first on an unreadable row. Give a lone check a short strip so one clear check does not leave a quarter of the window empty.

COUNTS {"blocker":0,"high":0,"medium":5,"unanswered":0}
