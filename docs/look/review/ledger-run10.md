Gate: FAIL (3 medium open)

# Ledger direction, design review run 10

Report: the Ledger direction of the Spillproof look (`docs/look/ledger/index.html` with `docs/look/shared`), REVIEW, FULL run P0 to P7 on commit 002b86f (round 10 fixes), finished 4:45 PM EST on Dec 29, 2026. Reviewer did not draw the page. Method: the design runbook (sections 3 to 12) and its check library, by one session; the judge and skeptic were separate passes with their own scripts.

Served from the repository root on port 8701 by a local static server. One headless Chromium through the read-only guard of the design runbook, one page at a time, closed at the end. Pictures and data: `.review/ledger-run10/` (not committed).

Coverage: 9 states (the 8 asked plus Engine off) x 3 views x 2 widths (1280, 390) x 2 themes = 108 pages, all reached and pictured (`sweep.json`). Flows walked: Check all now, Stop (after Check and from the running sample), double click, menu bar panel (open, Escape, a row) at 1280 and 390, Repositories reached from Home in Full, Leak open and One not read, keyboard walk, how-to open and Escape, failed read and Try again, reduced motion, unknown view, 320 wide, root font 200 percent (`flows.json`). Look test: `node --test test/look.test.mjs` passes 14 of 14. Console errors 0, low-contrast text 0, targets under 24 px 0, page sideways scroll 0 on all 108 pages.

## Run 9 findings, checked after round 10

| Run 9 | Now | Evidence |
|---|---|---|
| N1 near-empty plot | Partly fixed: with fewer than 3 checks the chart is an 80 px strip (Leak open: the 1 is 79 px). Open in Full: the 2 is still a 319 px slab with no scale, so one find is 79 px in one state and 160 px in another. Kept as F1 | `skeptic.json` N1, `full-home-1280-light.png`, `leak-home-1280-dark.png` |
| N2 Stop leaves "Checking" in the chart | Not fixed. Kept as F2 | `skeptic-N2-1.png`, `skeptic-N2-2.png` |
| N3 no step on Repositories | Fixed: each leak row carries its step; the unread row says "Give Spillproof read access to this repository, then check again." New fault from the fix: F3 | `flow-repos-from-home-*.png` |
| N4 "None found" for checks that did not run | Fixed: Empty, Rules reads "Not checked yet" on each rule; the private-word row is gone when no list is in use | `empty-rules-1280-light.png` |
| N5 table past the window at 390 | Fixed: 0 elements past the window on 108 pages; at 320 the table ends 14 px inside | `full-repos-390-light.png`, `w320-repos.png` |
| N6, N7 unexplained words | Not fixed ("Repository checks 56"; Thin Rules lede "Nothing recorded yet") | `full-home-1280-light.png`, `thin-rules-1280-light.png` |
| N8 mark and heading repeat | Not fixed | `full-home-1280-light.png` |
| N9 focus order | Not fixed: right column first, then the chart right to left | `flows.json` tabOrder |
| N10 empty window | Not fixed: 234 px empty under the content in All clear and Thin | `sweep.json` winBottomGap |
| N11 Back leaves the app | Not fixed: views still use replaceState | source `shared/shell.mjs` line 81 |
| N12 unknown view marks no tab | Not fixed | `flows.json` badView |
| N13 focus after failed read | Not fixed: focus on the body after failure and after Try again | `flows.json` failed, retry |
| N14 px type sizes | Not fixed: 0 rem units in `ledger/style.css` | source |
| N15 inner scroll not keyboard reachable at 390 | Not fixed for Rules (main 722 tall, 610 shown) | `sweep.json` mainScroll |
| N16 to N19 | Not re-tested in depth (N16 10x data, N17 window chrome, N19 platform popover); N18 drift: `.col-track` now set 6 times, 3 `!important` | source |
| Escape focus (run 9 kept item) | Improved: Escape on a how-to returns focus to its summary; Escape on the menu panel returns focus to the menu icon | `flows.json` howtoEsc, menuEsc1280 |

## The owner's four reasons, judged by name

| Reason | Verdict | Evidence |
|---|---|---|
| Taste and craft (design runbook) | Pass, with lows | Clean window, one accent, one answer heading; 0 contrast or target faults on 108 pages. Lows N8, N10, N18 remain |
| Information design | Finding F3 | All numbers match the samples. But a row that reads "Cannot read" now shows a fix-the-file step and hides the read-access step |
| Data visualization | Finding F1, F2 | Unknowns pass (dashed stub with "Unknown"). One find is drawn 79 px in Leak open and 160 px in Full, with no scale; after Stop the chart still draws a spinning "Checking" column |
| Actionability | Pass, with F3 | Each open leak has its step on Home and now on Repositories; the menu row lands on the marked row with its step. F3 hides the read-access step on the one row where it is the first thing to do |

What the app must show, as seen: whether a leak is open and what to do next (heading and Open now list with steps, first view on all 108 pages); what Spillproof watches (Rules, "Repositories watched"); how many checks ran ("Checks 12"); how many found something ("Leaks found 5", chart); how many repositories (5); the state of each leak (kind, age, step); a home with history, a repository view, a rules view. All present.

## Findings

### F1, medium: one find has no fixed size (N1, partly fixed)
- Current: Full, Home, 1280: the 2 is a 319 px bar, the 0 columns a 3 px stub, no axis or scale. Leak open: the 1 is a 79 px bar (the new short strip). Evidence `full-home-1280-light.png`, `leak-home-1280-dark.png`, `skeptic.json` N1_1, N1_2.
- Result: across states the same count has a different height; with 3 or more checks the largest value always fills the chart.
- Expected: the owner's data visualization reason; check library F2, A20.
- Probe: open `?state=full&view=home` at 1280, read `.bars .bar` heights (expect 319, 3, 3); then `?state=leak` (expect 79). Reproduced twice.
- Fix: one scale for every state (for example 40 px a find, capped at the track with the value printed), or a light whole-number axis; keep the short strip whenever the largest value is small, not only when fewer than 3 checks exist.

### F2, medium: after Stop, the chart still says "Checking" with a spinning ring (N2, not fixed)
- Current: Check runs, Home, 1280, press Stop: title bar "Stopped" and "Check all now"; the chart keeps 1 column reading "Checking" and the ring animation "spin" runs. Evidence `flow-running-stopped-1280.png`, `skeptic-N2-1.png`, `skeptic-N2-2.png`.
- Result: two signals on one screen disagree whether a check runs (A6).
- Expected: check library F3, A6.
- Probe: open `?state=running&view=home`, click `.titlebar [data-action="stop"]`; count `.bars .slot` with "Checking" (expect 1) and elements with an animation (expect `spin`). Reproduced twice.
- Fix: when the stop answer arrives, draw the running column as Stopped and stop the ring (the answer names the run).

### F3, medium (new, from the N3 fix): a "Cannot read" row shows a fix step and hides read access
- Current: Full, Repositories (both widths, both themes): `sample-site` reads "Cannot read" and its step is "Remove it from the files". The read-access step is shown only when the repository has no open leak, so here it is hidden. Evidence `full-repos-390-light.png`, `skeptic-R1-1.png`, `skeptic-R1-2.png`.
- Result: the person is told to fix a file in a repository Spillproof cannot read, and is not told to give read access, the step that comes first. The cause is the known sample fault (`status/full` lists `sample-site` as leaking), but a real repository can hold a leak recorded before it became unreadable, so the page must handle both.
- Expected: the owner's actionability and information design reasons; check library F12, A6.
- Probe: open `?state=full&view=repos`; read the `.tbl` row holding "Cannot read" (expect "sample-site Cannot read Remove it from the files"). Reproduced twice.
- Fix: on an unreadable row show the read-access step first, then the leak step with "(from the last read)"; never drop the read-access step.

### Low findings (open from run 9)

| Id | Finding | Evidence | Fix |
|---|---|---|---|
| N6 | "Repository checks 56" not explained; Rules count has no window | `full-home-1280-light.png` | Name it, or drop it; say the date range on Rules |
| N7 | Thin Rules lede only "Nothing recorded yet" | `thin-rules-1280-light.png` | "Private list: nothing recorded yet" |
| N8 | Title-bar mark and heading say the same fact on Home | `full-home-1280-light.png` | Let the heading carry it on Home |
| N9 | Focus runs right column first, then the chart right to left | `flows.json` tabOrder | Keep DOM and visual order the same |
| N10 | 234 px empty under content in All clear and Thin; about 100 px in Leak open | `clear-home-1280-light.png`, `leak-home-1280-dark.png` | Window takes its content height |
| N11 | Back leaves the app (replaceState) | `shared/shell.mjs` | Push one entry per view |
| N12 | Unknown view marks no tab | `flows.json` badView | Fall back to Home in the state |
| N13 | Focus on body after a failed read and after Try again | `flows.json` failed, retry | Focus Try again, then the heading |
| N14 | No rem units; root font change does not grow type | source | Use rem |
| N15 | Rules at 390: inner scroll hides 112 px, not keyboard reachable | `sweep.json` mainScroll | Focusable named `main`, or page scroll |
| N18 | Stylesheet drift: `.col-track` set 6 times, 3 `!important` | `ledger/style.css` | One rule per selector |
| N16, N17, N19 | Carried from run 9, not re-tested | run 9 report | As run 9 |

## Numbers checked against `contract/samples`

Re-derived from the JSON: Full repositories 5, checks 12, repository checks 56, leaks found 5 (key 3, file 2), open 2 (sample-api key, sample-site file); chart outcomes from `runs/full` (running, leaks found 2, clear 0, failed, stopped, clear 0); repository states from `repositories/full` (2 clear, 1 leak, 1 not checked, 1 unreadable) match the lede "2 clear · 1 with a leak · 1 not checked yet · 1 not readable". Leak open 2, 3, 12, 1, private address on sample-api. All clear 3, 9, 40, 0. Thin 1, 1, 1, 0. No mismatch on the page side. Sample fault behind F3: `status/full` versus `repositories/full` for sample-site (listed in `docs/look/README.md`).

## Run table

| Row | Result | Evidence |
|---|---|---|
| P0 intake | pass. Job: show at a glance whether a leak is open and the next step, what Spillproof watches and has checked, per repository and per rule. Source: the task brief and `docs/look/README.md` | this report |
| P1 capture | pass: 108 pages, 0 console errors, 0 blocked requests | `sweep.json`, 108 pictures |
| P2 lanes | pass (rows below) | |
| P3 judge | pass: level, probe and fix per finding; taste rows capped at medium | this report |
| P4 skeptic | pass: F1, F2, F3 re-run twice on fresh loads, all reproduced | `skeptic.json`, `skeptic-*.png` |
| P5 improve | not run (prototype): the brief forbids edits under `docs/look`; run 9 directions still apply (answer and act recommended) | run 9 report |
| P6 verify | pass for run 9 fixes (table above); no new fix made in a read-only review | `flows.json`, `sweep.json` |
| P7 report | pass | this file |
| Lane 1 taste and defaults | finding N8, N10 | `full-home-1280-light.png` |
| Lane 2 information, data truth | finding F1, F3, N6; numbers pass | `skeptic.json` |
| Lane 3 states | finding F2; 9 of 9 states reached at both widths and themes | `sweep.json` |
| Lane 4 interaction | finding N11, N13; Check, Stop, double click (stays Checking), Escape focus pass | `flows.json` |
| Lane 5 motion | pass: reduced motion leaves 0 running animations | `flow-reduced-running.png` |
| Lane 6 design-system drift | finding N18 | `ledger/style.css` |
| Lane 7 copy | finding N6, N7 | sweep text |
| Lane 8 landing narrative | does not fit: not a landing page | |
| Lane 9 3D and canvas | does not fit: none | |
| Lane 10 access and performance | finding N14, N15; contrast 0 faults, targets 0 under 24 px | `sweep.json` |
| Lane 11 workflow UX | finding F3; N3 fixed | `flow-repos-from-home-*.png` |
| Lane 12 responsive | pass at 390 and 320 (N5 fixed); N15 open | `w320-repos.png` |
| Lane 14 product, outcome | pass with F3: every open leak has a step one click away on Home and Repositories | `flow-menu-row-1280.png` |
| Native Mac window lane | not run: no lane exists and no native window is built; the drawn window checked by hand against Apple's guidelines and the native-mac-windows reference: N17 stands (no window title, view switcher not centred) | `full-home-1280-light.png` |
| A1 five-second test | pass | `full-home-1280-light.png` |
| A2 can I rest | pass | same |
| A3 is anything red | pass | same |
| A4 distant read, then click in | pass: the click in keeps the step (N3 fixed), with F3 | `flow-menu-row-1280.png` |
| A5 reconcile | pass on the page | samples |
| A6 lying signal | finding F2, F3 | `skeptic-N2-1.png`, `skeptic-R1-1.png` |
| A7 stranger explainer | pass, with N6 | |
| A8 trace the logic | pass | `full-home-1280-light.png` |
| A9 first-time visitor | pass: Empty and No record say what to do first | `empty-home-1280-light.png` |
| A10 expert in a hurry | pass, with N9 | `flows.json` tabOrder |
| A11 hostile network | pass, with N13 | `flow-failed-read-1280.png` |
| A12 10x and 0x | 0x pass (Empty); 10x not run this round (time box), run 9 result N16 carried | |
| A13 tab away and back | does not fit: no live clock | |
| A14 refresh | pass: state, view, repository stay in the address | `flows.json` menuRow |
| A15 double click, back, deep link | finding N11, N12; double click pass | `flows.json` |
| A16 wrong order | pass: Stop shows only while checking | |
| A17 pre-mortem | finding: the likely bad act is fixing a file in an unreadable repository (F3) | |
| A18 remove one | finding N8 | |
| A19 cheap or expensive | pass | |
| A20 error-looking layout | finding F1, N10 | `clear-home-1280-light.png` |
| A21 different concept | pass: run 9 directions | |
| A22 who calls whom | does not fit: no system diagram | |
| A23 code or AI | does not fit: no model output | |
| A24 self-diagnosis | pass | lane 11 |
| A25 honest to what is built | pass: actions show sample answers only | |
| A26 two layers | does not fit: no flat and 3D pair | |
| A27 adversarial text | not run this round (time box); run 9 passed | |
| A28 reduced everything | pass for reduced motion; forced colours and print not re-run (run 9 passed) | `flow-reduced-running.png` |
| A29 bar page test | does not fit: not that tool family | |
| A30 old way | finding N19 carried | `shared/shell.mjs` |

## Opinion

Round 10 closed the two biggest gaps: the step now follows a leak to its repository, and the empty Rules no longer claims a clean result. Three things remain: one scale for the chart, a Stop that the chart obeys, and the read-access step first on an unreadable row.

COUNTS {"blocker":0,"high":0,"medium":3,"unanswered":0}
