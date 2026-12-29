Gate: FAIL (0 blocker, 0 high, 4 medium open)

# Roster, design review run 12

Report: Roster direction of the Spillproof look (`docs/look/roster` with `docs/look/shared`), FULL run of the design runbook by one independent reviewer, December 29, 2026, 12 minute box. Read only: no page file was changed. Pictures, probe output and scripts: `.review/run12-roster/` (not committed). Round 14 (commit 2579802) is the build under review.

Method: one headless Chromium, one page at a time, closed at the end. Matrix: 9 states (full, thin, empty, clear, leak, norecord, unread, offline = Engine off, running = Check runs) x 3 views x 1280 and 390 x light and dark = 108 pages. Each page got a DOM probe: page overflow, elements past the edge, text under 12 px, targets under 24 px, text contrast (computed colour against first opaque background, 4.5, or 3 for large text), console and page errors, h1 count. Results: `matrix.json` (96 pages) and `matrix-offline.json` (12 pages). Pictures looked at: Full Home, Repositories (1280 light), menu panel (1280 and 390), Check runs, 200 percent text (1280 and 390 Home); Rules, Engine off, One not read, dark, Empty and Leak open pictures were taken but only probed and read as text.

## Run 11 findings, verified

| Run 11 | Result | Evidence |
|---|---|---|
| M1 Home opens with no headline | Fixed for 7 of 8 sample states: Home has one h1 ("2 leaks are open", "No leaks open", "Nothing is watched yet", ...). Not fixed for Engine off: 0 h1 (see M4). | `matrix.json`, `matrix-offline.json` |
| M2 "5 of 5 checked" beside "Not checked yet" | Fixed. Footer now reads "every repository is counted, but 1 still reads Not checked yet, 1 of them not readable, 2 leaks found". | `texts.txt` |
| M3 unreadable repository with an open leak | Partly fixed. The row says "The last check could not read it, so this find is not confirmed", but the headline, toolbar pill, tile and menu bar count it as open (see M1). | `full-home-1280-light.png` |

## Findings

| ID | Severity | Rule | Finding | Evidence |
|---|---|---|---|---|
| M1 | medium | A5 reconcile, A6 lying signal | Full: sample-site is "Cannot read" and its leak "is not confirmed", yet "2 leaks are open" (headline), "2 open" (pill), "2 open now" (tile), the menu bar badge and the menu panel ("2 leaks are open", sample-site listed with "Remove it from the files") all count it as a confirmed open leak. The menu panel carries no "not confirmed" note at all. The headline states as fact what the row says is unknown. | `full-home-1280-light.png`, `full-menu-390-light.png`, `menu-open-1280.png`, `texts.txt` |
| M2 | medium | A5 reconcile | Home shows "5 leaks found" in a tile and "2 leaks found" in the sentence under the list, both with the same words and no scope on the tile. Repositories (Full) shows sample-api "Finds 2" and "Leaks found 2" while Open now lists one leak and "By kind" lists a file-to-keep-private leak that Home puts under sample-site. A reader cannot tell which number is the count. | `full-home-1280-light.png`, `full-repos-1280-light.png`, `texts.txt` |
| M3 | medium | A28 reduced everything, 200 percent text (access) | With text at 200 percent (root font size) the window clips instead of reflowing. At 390 wide the title bar shows "2 open" and a cut "Check all now"; the Repositories and Rules tabs run off the edge; the window scrolls nothing sideways (the content is 762 px in a 374 px window, `overflow: hidden`). At 1280 the "2 open" pill is cut and in the sample-api row the text "Key or token open 1 d" lands on top of the repository name and "Leak open" tag. Repositories table cells clip (418 px of content in 115 px). The primary action is unreachable by sight. Emulated by setting the font size, not by a browser setting. | `text200-390-home.png`, `text200-1280-home.png`, `attacks.json` (`t200-*`) |
| M4 | medium | run 10 L8 and run 11 M1 still open | Engine off Home has no h1 in any of 4 renders (light and dark, 1280 and 390). The h1 count is 1 on every other state, view and theme. | `matrix-offline.json` |
| L1 | low | A15, A10 | Menu panel: Escape closes it and returns focus to the menu bar button (pass), but a click outside the panel does not close it (still open after a click inside the window). | `attacks.json` (`afterOutside` true) |
| L2 | low | A19, A20 | Full Home at 1280: the sample-site row puts its leak line ("File to keep private open 2 h") beside the repository name, with the "Cannot read" tag pushed below it; the sample-api row keeps name and tag together. The two rows do not share one layout at that width (at 1280 with the menu open they do). | `full-home-1280-light.png`, `full-menu-390-light.png` |

Not a finding, not confirmed: at 390 the how-to box in Full and Check runs Home has its right edge at 439 px. It sits inside the window that clips its content, so it is not visible past the edge; same note as run 11.

Passes: no page overflows sideways at 1280 or 390 in any state, view or theme; no text under 12 px; no target under 24 px; zero contrast failures at 4.5 (3 for large text) on all 108 pages; zero console or page errors. Keyboard: every control takes a visible 2 px outline; the tab walk is chips, menu bar button, Home, Repositories, Rules, Check all now, then the rows in reading order, then the walk leaves the document and starts over. Check all now becomes Stop and keeps focus on it. The menu panel is the next focus stop after its button in document order (8 controls) and has a dialog role and label.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake and job | pass. Job: show whether a leak is open, what to do, and what was checked. Surface: native app mock (HTML). Persona: owner glancing at the menu bar. | this file |
| P1 capture, 9 states x 3 views x 2 widths x 2 themes | pass, 108 pages probed | `matrix.json`, `matrix-offline.json`, `*.png` |
| P2 layout and responsive | pass at 1280 and 390 | `matrix.json` |
| P2 contrast and dark theme | pass by probe, dark Full seen as a probe only, not a picture | `matrix.json` |
| P2 targets and text size | pass | `matrix.json` |
| P2 states | pass, one gap (M4) | `matrix-offline.json` |
| P2 interaction and access (keyboard, focus, menu panel, 200 percent text) | fail (M3), L1 | `attacks.json` |
| P2 copy and counts | fail (M1, M2) | `texts.txt` |
| P2 product and outcome (read only) | fail (M1) | `full-home-1280-light.png` |
| P2 native Mac window lane (NW rows) | not run: HTML mock, no Swift app. Pass by hand: NW10 reuse of owner controls (one shared stylesheet, one button style), NW11 state coverage (9 states drawn), NW13 filters (none in this direction). NW09 key state and NW12 bulk rulings: not run, need a person or do not exist here. | `matrix.json` |
| A1 five-second test | pass: headline answers it on 7 of 8 states; Engine off has none (M4) | `full-home-1280-light.png` |
| A2 can I rest | pass: red headline, red pill and one row per repository | `full-home-1280-light.png` |
| A3 is anything red | pass: pill, menu bar badge and rows | `full-menu-390-light.png` |
| A4 distant read, then click in | pass: headline 22 px red; row action opens the how-to | `full-home-1280-light.png` |
| A5 reconcile | fail (M1, M2) | `texts.txt` |
| A6 lying signal | fail (M1) | `texts.txt` |
| A7 stranger explainer | pass: plain words, "not confirmed" explained | `texts.txt` |
| A8 trace the logic | pass: "Last check ... every repository is counted" sentence | `texts.txt` |
| A9 first-time visitor | pass: Check all now is the one primary action | `full-home-1280-light.png` |
| A10 expert in a hurry | pass: tab walk reaches every control; no shortcut keys exist (not a fault in a mock) | `attacks.json` |
| A11 hostile network | does not fit: pages read local samples; Engine off state covers the engine being down (4 renders, no errors) | `matrix-offline.json` |
| A12 10x and 0x | pass for 0x (Empty, No record, Thin); 10x and 200 character name: does not fit, data comes from fixed samples | `matrix.json` |
| A13 tab away and back | does not fit: no clock, ages are fixed in the samples | none |
| A14 refresh | pass: state, theme and view live in the query string; reload keeps them | `attacks.json` |
| A15 double click, back, deep link | pass for deep link (all 108 loaded by URL) and Check all now to Stop; back button not run | `matrix.json` |
| A16 wrong order | does not fit: no multi-step flow with order | none |
| A17 pre-mortem | done: wrong decision comes from the headline counting an unconfirmed find (M1) | this file |
| A18 remove one | pass: no element found that adds nothing, tiles overlap the headline only in part | `full-home-1280-light.png` |
| A19 cheap or expensive | one low (L2) | `full-home-1280-light.png` |
| A20 error-looking layout | pass: Repositories right pane leaves empty space under the detail, normal for a list and detail page | `full-repos-1280-light.png` |
| A21 different concept | pass: repository list and detail, distinct from the coverage grid and the time ledger | `docs/look/README.md` |
| A22 who calls whom | does not fit: no system diagram | none |
| A23 code or AI | does not fit: no model output on the page | none |
| A24 self-diagnosis | does not fit: the Give read access action is the page's answer | none |
| A25 honest to what is built | pass: README names the sample faults; Check all now shows sample answers only | `docs/look/README.md` |
| A26 two layers, one language | does not fit: no 3D layer | none |
| A27 adversarial text | not run: all text is fixed sample text; the render path escapes through `esc()` (read in `shell.mjs`), not exercised with hostile input | none |
| A28 reduced everything | forced colours and reduced motion picture taken, not studied; no script gives only "Reading the contract samples..." (expected for a script page); print not run (time box); 200 percent text fails (M3) | `forced-colors.png`, `attacks.json` |
| A29 bar page test | does not fit: not a tool page | none |
| A30 old way | pass: details and summary and native buttons used; no custom widgets found | `attacks.json` |
| P3 judge | done: 4 medium, 2 low | this table |
| P4 skeptic | done: each finding re-read on a fresh load; M3 kept with the emulation caveat; one candidate dropped (the 390 how-to box, off screen); a menu panel tab-order candidate dropped (my test toggled the panel closed itself, document order read instead) | this table |
| P5 improve | not run: report only | none |
| P6 verify, P7 report | pass: run 11 findings rechecked above | this file |

COUNTS {"blocker":0,"high":0,"medium":4,"unanswered":0}
