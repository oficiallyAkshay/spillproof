# Ring: full design review (independent reviewer)

Gate: FAIL
Report: Spillproof Mac app look, direction "ring" (`docs/look/ring/`), FULL review run by hand (no capture harness, no helper lanes), 2026-12-29, served at http://localhost:8765.

Mode note: the capture (P1), the judge (P3) and the skeptic (P4) ran in this one session by hand. No helper was launched, so the judge is not a separate prompt (runbook 9) and the skeptic is not a separate helper (runbook 10). The skeptic steps that were run: a fresh load of each finding, every number re-derived from `contract/samples`, and DOM measurements for each layout finding (`.review/ring-wrap/measure.html`).

Findings by level: VISUAL 4, UI 9, UX 6, WORKFLOW 3, PRODUCT 3 (25 in total).
Census: controls found 14 (3 view tabs, Check all now, Stop, Try again, 1 repository link and 1 how-to disclosure per open leak, Check again or Run the check again inside each how-to, the menu bar item, 9 sample chips and 3 theme chips outside the product). Surfaces opened: the menu panel, the how-to of each open leak, the Repositories view, the Rules view, the result of a repository link, the running state after Check all now, the stopped state after Stop. Surfaces not reachable: none in the product. Writes: none. Check all now and Stop only change page state (`shared/shell.mjs`).
Phone rules are practice defaults.

## The four grounds of the earlier refusal

| Ground | Verdict | Why (finding ids) |
|---|---|---|
| [removed] | FAIL | The removal test fails: take away the ring and its legend still says everything (F6). One fact is drawn from two sources, and the two sources disagree on screen (F2, F3). The open count shows in 4 places at once (F14). In the running state the spinner breaks the window (F1). |
| Information design | FAIL | The largest figure on Home is "N watched", not the answer to "does anything leak now" (F7). The numbers he asked for (how many checks, how many found, how many repositories checked) sit only in one grey footnote line (F5). The log shows 5 of 12 checks and does not say so (F4). |
| Data visualization | FAIL | No chart shows anything over time. He asked for "a home page with a history of runs or graph". The only chart is a donut of at most 5 repositories, and the legend under it repeats it in full (F6). The arcs differ by colour only, and leak orange and unreadable amber are close in dark (F12). |
| Actionability | FAIL | The how-to of a leak is cut off by the window edge (F8). The repository link opens a card with less information than the strip the owner left (F9). An unreadable repository has no action anywhere (F10). The menu panel has no per-leak action and no way to open the window (F11). "Check again" in a how-to runs a full check of every repository (F17). |

## Findings

Severity is the scale this brief asked for: blocker, high, medium, low. Each finding has: lane, rule, evidence, probe, and fix.

### F1. BLOCKER. The spinner of a running check fills the title bar and the menu panel
- Lane 3 (states), lane 1. Rule: TP23 (stability: nothing moves or resizes while it changes), LV8 (one steady live indicator).
- Current: after Check all now, or in the "Check runs" state, the `.check-live svg` has no size in `ring/style.css`. It draws at 159 x 159 px in the title bar, so the title bar grows from 53 to 214 px. In the menu panel it draws at 292 x 292 px and pushes Stop below the fold of the panel. Seen twice: `.review/shots/ring-running-light-home-1500-menu.png` and `.review/shots/ring-click-check-full.png`. Measured with `.review/ring-wrap/measure.html?state=running` (titlebar [210,91,1080,214], spin [657,101,159,159]) and `?state=running&menu=1` (mpspin 292 x 292).
- Result: the one action the owner asked for (Check all now) breaks the window layout every time it is pressed.
- Probe: measure.html?state=running. Expect: spin height ≤ 16 and titlebar height 53.
- Fix: add `.check-live { display:inline-flex; align-items:center; gap:6px } .check-live svg { width:12px; height:12px }` in `ring/style.css`, or better, move that rule into `shared/base.css` so no direction can lose it.

### F2. HIGH. "Which repository leaks" comes from two sources, and they disagree on one screen
- Lane 2 (data truth), A5, A6, A17. Rule: TP5 (say it once), TP6 (the screen never lies), PP11 (one source per fact), CS20.
- Current (full state): the strip lists 2 leaking repositories (sample-api, sample-site, from `status.open_leaks`). The ring and its legend say "1 with a leak" and "1 not readable" (from `repositories.totals.by_state`), and the menu panel says "1 with a leak" right above "2 leaks are open". sample-site is a leak in the strip and "Cannot read" on its card. Evidence: `.review/shots/ring-full-light-home-1500-menu.png`, `ring-click-repo-full.png`.
- Result: pre-mortem (A17). The owner trusts the ring, reads "1 with a leak", and misses the leak in sample-site. The README calls this a fault of the samples. But the design draws the same fact from two contracts and puts both on screen, so any lag between the two endpoints in the real app shows two answers. The test suite passes (`node --test test/look.test.mjs`, 26 of 26), because each number exists in some sample. The test does not check that the numbers agree.
- Probe: dump-dom of `?state=full&view=home`. Expect: the number of `.alert` items equals the leak_open count of the legend. Now: 2 against 1.
- Fix: derive every "leaks now" mark (strip, ring segment, card state, panel sentence, badge) from one source: `status.open_leaks`, grouped by repository. When `repositories` disagrees, mark the repository "states disagree, check again" and do not draw two answers. Add a test: the number of open-leak repositories is equal on every screen.

### F3. HIGH. "Last check" says two contradictory things beside the ring
- Lane 2, A5. Rule: TP6, CS20 (counts that can all be true together).
- Current (full): "Last check 1 h 27 min ago: 5 of 5 repositories checked, 1 of them not readable" sits next to the legend "1 not checked yet". Five checked and one not checked cannot both be true. The repository cards say "Checked 1 h 30 min ago" (from `last_check`, the start time), while Home says 1 h 27 min (from `report.finished_at`), so one event has two ages. In the thin state, the only row in the log is Dec 19, while "Last check 1 h 27 min ago" points to Dec 20. Evidence: `ring-full-light-home-1500.png`, `ring-full-light-repos-1500.png`, `ring-thin-light-home-1500.png`.
- Probe: dump-dom full home and repos. Expect: one age for the last check. Now: "1 h 27 min" and "1 h 30 min".
- Fix: one "last check" fact, from `report.finished_at`, shown once on Home. The repository cards show the age only when it differs from the last full check. Say "5 of 5 read, 1 could not be read" as "4 read, 1 could not be read" from `repositories_checked − repositories_unreadable`, and test that the read count and the not-checked count add up to the total.

### F4. HIGH. The log shows 5 of 12 checks and does not say so
- Lane 2, A5, A12. Rule: DN24 (a view states its own coverage), TP17 (counts tally), CS26.
- Current (full): "Checks, newest first" has 5 rows, and the footer below says "12 checks". `runs.page.total` (12) and `page.next_cursor` are home facts in `contract/facts.json`, but ring draws neither. There is no older-page control. In leak-open the footer says "3 checks" over 1 row. In all-clear it says "9 checks" over 2 rows. In full the footer counts 5 leaks found, and the visible rows add up to 2. Evidence: `ring-full-light-home-1500.png`, `ring-leak-dark-home-1500.png`, `ring-clear-light-home-1500-menu.png`.
- Probe: count `.tape tbody tr` (5) against the footer number (12).
- Fix: title the log with its coverage, "5 of 12 checks, Dec 16 to Dec 20", plus a "Show older" control on `next_cursor`. When `status.totals.runs` and `page.total` disagree, show the page total and flag the mismatch.

### F5. HIGH. The numbers he asked for are in a grey footnote
- Lane 2, lane 14 (b), A1, A4. Rule: TP2 (a page settles one question), UP7 (hierarchy is a claim), CS25, LV3.
- Current: "how many times it has been invoked" (12 checks), "how many times it has found something" (5 leaks found), and the repository checks (56) appear only in one 13 px `--ink2` sentence under the log: "Dec 13 to Dec 20: 12 checks, 56 repository checks, 5 leaks found." The kinds of leaks found (`status.totals.by_kind`, a home fact) are not on Home at all. Evidence: `ring-full-light-home-1500.png`.
- Fix: make these three his headline figures, each as a centred number over its label (CS11), with the window said once: checks, leaks found, repositories watched. Put the kinds of leaks found on hover over "leaks found".

### F6. HIGH. No history over time, and the only chart is a donut that its legend repeats
- Lane 1 (taste), lane 2, data visualization, A18, A21. Rule: B1 and PD10 (removal test), TP11 (detail, not decoration), CS13 (show the thing, not a count of it), MA12 (a panel shows a small graph of the key figure for the period), EP17 (a chart is a filter or it goes), DN21.
- Current: he asked for "a home page with a history of runs or graph or something". The ring direction answers with a table and no chart. The donut encodes at most 5 items in at most 4 states. The legend under it gives the same counts as text, and the centre number repeats the total. Remove the ring, and nothing is lost. In leak-open the chart is two halves (1 against 1). In thin it is a single full circle. The menu panel has no graph over time either. Evidence: `ring-leak-dark-home-1500.png`, `ring-thin-light-home-1500.png`.
- Fix: replace the donut with the repositories themselves, one cell per repository in its state shape, with the name on hover (show the thing, CS13). For the history, draw one mark per check on a day axis (finds as height, failed or stopped as a hatched or empty mark that shows the gap as a gap), with the leak marks clickable to their run. Use the same small strip in the menu panel (MA12).

### F7. HIGH. The biggest figure answers the wrong question
- Lane 1, A1, A2, A4. Rule: TP2 ("can I rest", "is anything red"), UP7, PD1.
- Current: the largest text on Home and in the menu panel is the 40 px "5 watched". The verdict "No leaks open" in all-clear is a 13 px pill in the title bar. In the menu panel, "2 leaks are open" is a 13 px line under the donut and its legend. Evidence: `ring-clear-light-home-1500-menu.png`, `ring-full-light-home-1500-menu.png`.
- Fix: the first and largest line, in both the window and the panel, is the verdict with its count ("2 leaks open", "No leaks open, 1 repository could not be read"). "5 watched" becomes a secondary figure.

### F8. HIGH. The how-to of a leak is cut off by the window edge
- Lane 4 (interaction), actionability, A30. Rule: TP9 (everything about an action happens at the action), F19 (panels open ready).
- Current: opening "Replace the secret" puts `.howto-box` at x 1122 to 1392. The window ends at x 1290, so 102 px of the text and part of the box are clipped ("Make the old secret invali…"). `.alert .howto-box` is missing from the right-anchor rule in `shared/base.css` (it covers `td:last-child`, `.insp`, `.act`, `.mp`, not `.alert`). At 390 px the box runs from x 195 to 465 in a 367 px window. Evidence: `.review/shots/ring-open-step-full.png`. Measured with measure.html?state=full (howto [1122,213,270,113], window right edge 1290).
- Fix: anchor `.alert .howto-box` right (`left:auto; right:0`), or put it in the top layer with the Popover API and anchor positioning so that no `overflow:hidden` parent can clip it (A30: the platform does this alone).

### F9. HIGH. The repository link is a dead end
- Lane 4, lane 11, lane 14, actionability. Rule: EP3 (evidence open at the moment of ruling), EP9, TP16 (queue, evidence, action).
- Current: clicking "sample-api" in the strip opens the Repositories view with that card outlined. The card shows less than the strip did: no leak kind, no age, no next step, no how-to. Clicking "sample-site" outlines a card that says "Cannot read", with no leak. The card has no action and no history of its checks. Evidence: `.review/shots/ring-click-repo-full.png`.
- Fix: the repository view is a page for each repository: its open leaks with kind, age and next step; its checks over time (`repositories[].finds.by_kind` is a contract fact the cards leave out); and the one action its state needs.

### F10. HIGH. An unreadable repository has no action anywhere
- Lane 11, lane 14 (e), actionability, A24. Rule: TP15 and PP10 (the system diagnoses itself and says so), PD4.
- Current (one not read): Home names no repository and offers no action. The only signs are a pill, "Not every repository read", and a legend line, "1 not readable". The Repositories card says "Cannot read" three times. The contract has the step `grant_read_access` ("Give read access") and its how-to, but ring offers them only for an open leak. Evidence: `ring-unread-light-home-1500-menu.png`.
- Fix: put an unreadable or never-checked repository in the same action strip as a leak, in its own shape, named, with "Give read access" and "Check again".

### F11. MEDIUM. The menu panel cannot act on a leak or open the app
- Lane 1 (menu bar rows), lane 14, actionability. Rule: MA03, TP9. HIG (menu bar extras): not run as a lane, see the run table.
- Current: the panel shows a donut, a legend, one sentence and Check all now. It does not name which repositories leak, and it has no per-leak step, no "Open Spillproof", no settings and no quit. Evidence: `ring-full-light-home-1500-menu.png`.
- Fix: the panel lists each open leak (repository, kind, age, next step) under the verdict and ends with Open Spillproof and Quit.

### F12. MEDIUM. Ring arcs differ by colour only; the leak and unreadable hues are close
- Lane 1, lane 10. Rule: MA08 (status marks differ by shape and text, not red against amber), TP21.
- Current: the arcs and the legend swatches are plain colour (dots). In dark, leak `#ff9166` sits next to unreadable `#b7791f`. The shape vocabulary (triangle, diamond, ring) used in tags is not used in the chart. `#b7791f` is hard coded four times in `ring/style.css` instead of `var(--warn)`, so it does not change for dark. Evidence: `ring-full-dark-home-1500-menu.png`.
- Fix: use the state shapes in the legend and the chart (or cells with shapes, see F6), and the `--warn` token in place of `#b7791f`.

### F13. MEDIUM. The empty menu panel draws "0watched" as unstyled text
- Lane 3, lane 6. Rule: DN33 (an empty section is a designed state), DN31 (text floor 11 px).
- Current: `ring()` returns `<div class="ring empty">` when no repository is watched. No CSS styles `.ring.empty`, so the panel shows "0watched" run together, with "watched" at 10.8 px. The panel also says "Last check 1 h 27 min ago" for a check over zero repositories. Evidence: `ring-empty-light-home-1500-menu.png`. Measured: smallFonts ["watched:10.8333px"].
- Fix: drop the ring when nothing is watched. Show the one line "Nothing is watched yet" and the hook step, and hide "Last check" when `repositories_total` is 0.

### F14. MEDIUM. The open count is said in four places
- Lane 1, A18. Rule: TP5, MA03, CS19, TP19.
- Current (full): the menu bar badge "2", the title-bar pill "2 open", two strip rows, and the panel line "2 leaks are open", next to the legend's "1 with a leak". The clear state says "clear" by donut, legend, pill and icon. Evidence: `ring-full-light-home-1500-menu.png`.
- Fix: keep the badge (menu bar) and the strip (window). Drop the title-bar pill when the strip is on screen.

### F15. MEDIUM. Repository cards say an unknown three times
- Lane 1, lane 2. Rule: MA03, DN17, DN30.
- Current: sample-kit reads "Not checked yet" (tag), "Not checked yet" (last check) and "Not checked yet" (finds). sample-site reads "Cannot read" three times. In no-record, "Nothing recorded yet" appears twice under "Not checked yet". The tag stretches to the full card width and reads as a bar. Evidence: `ring-full-light-repos-1500.png`, `ring-norecord-light-repos-1500.png`.
- Fix: one state line per card, and leave out the last-check and finds lines when they are unknown for the same reason (DN25). Use `justify-self:start` on `.card .tag`.

### F16. MEDIUM. Rules counts have no time window and no action
- Lane 2, lane 11. Rule: CS25, R16 (window said once), MA07 (every limit the engine uses is editable in view).
- Current: "Key or token, 3 found" counts the last 7 days (`status.totals.by_kind`), but the Rules view does not say over what time. Home says 2 open, so 3 and 2 read as a conflict. The private list says "in use", with no way to see its size or edit it. In no-record the found slot is blank, not "unknown" (DN25: a missing metric reads unknown). Evidence: `ring-full-light-rules-1500.png`, `ring-norecord-light-rules-1500.png`.
- Fix: title the column "Found Dec 13 to Dec 20". Make each count open the runs that found it. Add "Edit private list". Show "Not known yet" when the totals are unknown.

### F17. MEDIUM. "Check again" in a leak's how-to runs a full check
- Lane 11, A25. Rule: PD4 (the control names the action it takes), TP17.
- Current: the button inside "Replace the secret" says "Check again" next to one repository, but it sends `data-action="check"`, the same full check as Check all now (`shared/parts.mjs` `nextControl`). Seen in `ring-open-step-full.png`.
- Fix: label it "Check sample-api again" and start a one-repository check (`scope: one_repository` exists in the runs contract). Until the engine has that, label it "Check all now".

### F18. MEDIUM. Engine off drops all last-known data and says the fault three times
- Lane 3, A11. Rule: EP7 (last good data stays), MA03.
- Current: with the engine off, both the window and the panel lose the repositories, the open leaks and the history. Only "Engine not running" is left (pill or panel heading), then "The check engine does not answer.", then "Try again in a minute.". A leak open an hour ago is no longer shown. Evidence: `ring-offline-light-home-1500-menu.png`.
- Fix: keep the last answer on screen, marked with its age ("as of 4:30 AM"), and show the engine fault once as a banner with Try again.

### F19. MEDIUM. `role="application"` on the window
- Lane 10. Rule: WAI-ARIA practice (application role turns off the screen reader's reading mode). `role="menubar"` holds no menu items.
- Current: `shared/shell.mjs` sets `role="application"` on `.window` and `role="menubar"` on the mock menu bar.
- Fix: remove `role="application"`, make the window a `main` landmark with a heading, and drop `role="menubar"` from the mock bar.

### F20. MEDIUM. The how-to disclosures are 18 px tall
- Lane 10, F19. Rule: targets at least 24 px (runbook 7.3 lane 10); CS7 asks 44.
- Current: both `summary` controls ("Replace the secret", "Remove it from the files") measure 18 px tall (measure.html, targets [18,18]). They are the main action on each leak.
- Fix: make the next step a button of at least 28 px, styled like the other actions.

### F21. LOW. Phone width (practice default): the log is cut off, and the panel covers the tabs
- Lane 12. Rule: section 8 (no clipped data at phone width).
- Current: at 390 px the log is 426 px wide in a 344 px scroller, so "Finds" is cut and "Took" is off screen. The open menu panel covers the view tabs. Evidence: `ring-phone-full-home.png`, `ring-phone-full-menu.png`.
- Fix: below 520 px, put each check on two lines (time and result, then finds), and drop the Scope and Took columns.

### F22. LOW. Plurals are wrong
- Lane 7. Current (thin): "1 checks, 1 repository checks". Evidence: `ring-thin-light-home-1500.png`.
- Fix: pluralise "check" and "repository check" as `leaks_found` already is.

### F23. LOW. A running row says "Checking now" twice, and Last check disappears while a check runs
- Lane 3, MA03. Current: the running row shows "Checking now" under Finds and under Took, and the "Last check" line is hidden while the report runs (`reportLine`). Evidence: `ring-running-light-home-1500-menu.png`.
- Fix: leave Finds and Took empty on a running row (the result tag already says Checking), and keep the last finished check's line.

### F24. LOW. Columns and text that serve no question
- Lane 1, A18. Rule: B1, CS21.
- Current: "Took" (duration) and "Scope" are in every row of the log. He asked for neither. The log also leaves out `runs[].repositories_checked`, a home fact that answers "how many repositories". The repository names in the strip are underlined, bold blue web links, not the look of a Mac app (A19).
- Fix: drop Took. Show the repositories each check read ("5 of 5"). Style the repository name as the row's title and let the row open the repository.

### F25. LOW. Native window details (HIG, lane not run)
- Lane: native Mac window (HIG), not run as a lane, see the table. These are notes from reading against the HIG.
- Current: the window has no title. The toolbar puts a filled blue primary button beside the view switcher (HIG toolbars use plain toolbar items). The popover is a solid fill, not the system material (MA11 asks for Liquid Glass). The app has no keyboard shortcut for Check all now (A10).
- Fix: title "Spillproof", Check all now as a toolbar item with ⌘R, and the popover on the system material.

Retired: none. Not a finding, sample faults to fix in `contract/samples` (pre-existing, the README knows two of them): the "unread" state mixes `status/all-clear` (3 repositories, 40 repository checks) with `repositories/unreadable-repo` (2 repositories). `runs/leak-open` has 1 check while `status/leak-open` says 3. `runs/all-clear` has 2 while `status/all-clear` says 9. `report/full` counts 5 checked with 1 unreadable, while `repositories/full` has sample-kit not checked. F2, F3 and F4 stand anyway, because the design shows both sides of each disagreement with no mark.

## What works, keep
- Unknown is never drawn as 0 or clear: "Not checked yet", "Cannot read" and "Engine not running" appear in place of numbers in the log, the cards and the rules (test 10 and test 21 pass, and every screen was checked by eye).
- Every number on screen is in the samples (test 9 passes; 12, 56, 5, 2, 5, 1 h 27 min, 1 d and 2 h were re-derived by hand from `status/full`, `report/full` and `runs/full`).
- An open leak is an action strip at the top, with kind, age and a named next step. That is the right primitive; it needs F8, F9 and F10.
- The menu bar icon changes shape by state (triangle for a leak, a dashed shield when empty, a question mark when unknown), and its badge holds the count.
- The view state lives in the address (`view`, `repo`, `menu`), so a link restores the view (A15).

## OPINION
1. Cut the donut. Draw the repositories as cells and the checks as marks on a time axis: that one change answers the data visualization ground and "history of runs or graph".
2. Make one source the owner of "leaks now" (`status.open_leaks`) and derive every mark from it, or the screen will contradict itself whenever the endpoints lag.
3. Put an unreadable repository in the action strip. The strip then becomes the whole "act" surface, and the Repositories view becomes evidence.
4. The verdict is the first, largest line in the window and the panel. "N watched" is a secondary figure.
5. Fix the spinner and the how-to clipping before any other review, because both break the one action he asked for.

## Run table

### Phases
| Phase | Result | Evidence |
|---|---|---|
| P0 intake | pass. Surface: dashboard and status page, plus a native menu bar app (mock). Job from the brief (his words, not from code). Can I rest: answered only by the pill or strip, not by the largest element (F7). | this file |
| P1 capture | pass, by hand: 36 shots, 9 states, light and dark, 3 views, menu panel, 390 px, 3 clicked flows, DOM measurements. The capture script is to be built. | `.review/shots/ring-*`, `.review/ring-wrap/measure.html` |
| P2 lanes | run; see the lane table | this file |
| P3 judge | run in this session, not a separate prompt (no helper launched) | this file |
| P4 skeptic | run: each layout finding measured by DOM on a fresh load, F1 seen twice (running state and click), numbers re-derived from the samples, the sample faults separated from the design faults | `.review/ring-wrap/measure.html` |
| P5 improve | run in text: the fixes per finding and the OPINION block. Not run: the interactive prototype (the brief forbids edits under docs/) | this file |
| P6 verify | not run: no fix was made (review only) | none |
| P7 report | pass | this file |

### Lanes (runbook 7.1, dashboard/status column, plus the native window)
| Lane | Result | Evidence |
|---|---|---|
| 1 taste and defaults | finding: F6, F7, F12, F14, F24 | ring-full-light-home-1500.png |
| 2 information, data truth | finding: F2, F3, F4, F5, F16 | ring-full-light-home-1500-menu.png |
| 3 states | finding: F1, F13, F18, F23; all 9 states reached | ring-running-light-home-1500-menu.png |
| 4 interaction | finding: F8, F9 | ring-open-step-full.png, ring-click-repo-full.png |
| 5 motion and delight | pass: only the spinner moves, and it stops under reduced motion (`base.css`). Delight note: none worth filing, since the page has no moment of relief. A clear state could fill the repository cells one by one as a check reads them (motion with cause). | base.css |
| 6 design-system drift | finding: F12 (hard-coded `#b7791f`), F13 (`.ring.empty` unstyled), F1 (part with no style) | ring/style.css |
| 7 copy | finding: F22 | ring-thin-light-home-1500.png |
| 8 landing narrative | does not fit (not a landing page) | |
| 9 3D and canvas | does not fit (no canvas) | |
| 10 access and performance | finding: F19, F20. Contrast of text passes by reading the tokens (ink2 #4a4a52 on #fcfcfd). Not run: zoom 400 percent and a real screen reader (no ability) | measure.html |
| 11 workflow UX | finding: F10, F17 | ring-unread-light-home-1500-menu.png |
| 12 responsive | finding: F21 (practice default) | ring-phone-full-home.png |
| 13 | merged into A1 to A30 | |
| 14 product, outcome, workflow | finding: F5, F9, F10, F11. (a) Outcome: no leak stays open unseen. (b) Success measure: hours a leak stays open; the page shows each age but no trend. (c) Per leak: 1 click to see the step, 1 to start a check, 0 to see where in the code (not in the contract). (d) Outside ideas: a leak inbox with snooze; a check for one repository from its row; notify on a new leak; a time-to-fix trend; a link that opens the file or commit at the find. (e) The system could re-check a repository by itself after a push that removes the find (his limit: no write to his repositories). (f) Edge cases: see A12. (g) Machine: watched → checking → clear / leak open / unreadable → fixed → checking. | this file |
| Native Mac window (HIG) | not run: the runbook has no lane for a native window. HIG notes are in F25 and F11. | ring-full-light-home-1500-menu.png |

### Attack battery A1 to A30
| # | Result | Evidence |
|---|---|---|
| A1 five-second test | finding F7 | ring-clear-light-home-1500-menu.png |
| A2 can I rest | finding F7 | same |
| A3 is anything red | finding F10 (unreadable has no place in the strip) | ring-unread-light-home-1500-menu.png |
| A4 distant read, click in | finding F7, F9 | ring-click-repo-full.png |
| A5 reconcile | finding F2, F3, F4 (answered in lane 2) | ring-full-light-home-1500-menu.png |
| A6 lying signal | finding F2 (the ring says 1 leak, the strip says 2) | same |
| A7 stranger explainer | finding: "56 repository checks" means nothing to a stranger, part of F5 | ring-full-light-home-1500.png |
| A8 trace the logic | pass: each check shows its scope and its result in order | same |
| A9 first-time visitor | finding F9, F8 (read-only walk: strip → how-to → repository) | ring-open-step-full.png |
| A10 expert in a hurry | finding F25 (no shortcut). Tab order reaches every control. | shell.mjs |
| A11 hostile network | finding F18. One missing sample fails the whole page (`Promise.all` in `data.mjs`), so a partial failure is not handled. | data.mjs |
| A12 10x and 0x | 0x: finding F13. 10x: not run: needs seeded data (5 repositories at most in the samples; a donut of 50 repositories would be unreadable, which is part of F6) | |
| A13 tab away and back | not run: the samples carry a fixed `generated_at`, and no clock ability ran | |
| A14 refresh | pass: view, repo and menu are kept in the address (read-only part) | shell.mjs |
| A15 double click, back, deep link | pass on deep link. The back button steps through nothing (`replaceState`): note, no finding. | shell.mjs |
| A16 wrong order | pass: Stop shows only while a check runs | parts.mjs |
| A17 pre-mortem | finding F2 | |
| A18 remove one | finding F6, F14, F24 | |
| A19 cheap or expensive | finding F24 (web links in a Mac window) | ring-full-light-home-1500.png |
| A20 error-looking layout | finding F13. The short window in the empty states reads as unfinished. | ring-empty-light-home-1500-menu.png |
| A21 different concept | finding: a donut plus a table is the stock dashboard of the earlier directions in a new layout (lane 14 (d) names others) | |
| A22 who calls whom | does not fit (no system diagram) | |
| A23 code or AI | does not fit (no model on the page) | |
| A24 self-diagnosis | finding F10 (answered in lane 11) | |
| A25 honest to what is built | finding F17 | parts.mjs |
| A26 two layers | does not fit (no 3D view) | |
| A27 adversarial text | pass: `esc()` escapes every sample string in text and in double-quoted attributes | data.mjs |
| A28 reduced everything | reduced motion: pass (`base.css`). Scripts off: the page stays on "Reading the contract samples…", which is acceptable for a mock. Not run: forced colours and print (no ability run) | base.css |
| A29 bar page | does not fit (not a [removed] tool page) | |
| A30 old way | finding F8 (an absolute box clipped by `overflow:hidden` where the Popover API and anchor positioning avoid it) | base.css |

COUNTS blocker=1 high=9 medium=10 low=5 unanswered=0
