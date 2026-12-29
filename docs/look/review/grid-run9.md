Gate: FAIL (6 medium open)
Report: Grid direction of the Spillproof look (docs/look/grid), REVIEW, FULL run P0 to P7 by an independent reviewer, finished 4:25 PM ET, Dec 29, 2026. Process: the design runbook.

Done: every state x view at 1280 and 390, light and dark (108 screens), the flows (Check all now, Stop, double click, menu bar panel, how-to, keyboard walk, back, reload, failed read, slow read, reduced motion, forced colours, print, scripts off, 320 wide at 200 percent), five-plus numbers re-derived from contract/samples, the skeptic re-runs on fresh loads.
Pending: nothing in this run. The one high and six medium findings wait for the builder.
Needs you: nothing. Every finding is a builder fix (class A or B); none changes what a number or status means.
Next ETA: none set by this review.

Counts by level: VISUAL 3, UI 6, UX 4, WORKFLOW 1, PRODUCT 2. Not flagged shallow (two PRODUCT and one WORKFLOW finding; the read-only loop was walked).
Decision helper: 0 calls made, every determination is the reviewer's own judgment. No helper agents were spawned; one session ran every lane.
Pictures: .review/grid-run9/ (not committed). Each script wrote its log there too (sweep, flows, extra, skeptic, quick-full and the look test).

## P0 intake card

1. Surface: dashboard or status page plus tool page (a mock of a native Mac window and a menu bar panel, drawn in a web page). Lanes are the union of both columns.
2. Job (from the task brief and docs/look/README.md, not from code): show the person who reads it, first, whether a leak is open and what to do next; and show what Spillproof watches, how many checks ran, how many found something, how many repositories, and the state of each leak, with a home with history, a repository view and a rules view. Grid's own idea (README): coverage is the spine, a grid of checks by repository. Source named, so the job is CONFIRMED.
3. Who: the owner of the repositories, at a glance from the menu bar, then in the window when something is open.
4. Can I rest (full sample, 1280): yes in 5 s. "2 leaks are open" in red at top 166 px, the To do with each next step in the first view. Covering all but the top third still leaves the verdict and the report line.
5. System: shared tokens in docs/look/shared/base.css (colour, focus, button, tag, pill). One focus ring.
6. Pages: one page, three views (home, repos, rules), menu=1 panel, nine sample states. No new page found.
7. Safety: local static server, read only, no sign-in, sample data only. Writes: none exist (Check all now and Stop only switch sample answers inside the page).
8. Budget: one page set, one headless Chromium, one page at a time.

## Run table

Evidence names are files in .review/grid-run9/. "sweep" means sweep.json plus the 108 screens named state-view-width-theme(.png and -tall.png). "flows" means flows.json and the flow-*.png pictures.

### Phases

| Phase | Result | Evidence |
|---|---|---|
| P0 intake | pass | this card |
| P1 capture | pass: 9 states x 3 views x 2 widths x 2 themes reached, all 108 loaded with 0 console errors; forced states: failed read, slow read, reduced motion, forced colours, print, scripts off, 200 percent zoom, long and hostile name | sweep, flows |
| P2 lanes | pass (ran; findings below) | lane rows below |
| P3 judge | pass: 17 raw findings, 1 dropped as a sample fault (status lists sample-site as leaking while repositories says it cannot be read: README known fault, the page says so), 16 kept, severities capped by the runbook rules | this report |
| P4 skeptic | pass: every medium or worse finding re-run twice on a fresh load, all 7 reproduced, none demoted; numbers re-derived by a second path | skeptic.log (F1 to F7, two runs each, same values) |
| P5 improve | three directions in text: done (below). Prototype: not run, the brief forbids edits under docs/look | this report |
| P6 verify | not run: no fix was made in this review (edits not allowed), so there is nothing to verify | none |
| P7 report | pass | this file |

### Quick battery (run as part of P1)

| Row | Result | Evidence |
|---|---|---|
| QB01 layout | pass after review: 0 page overflow at 390, 768, 1280; the 4 "label wraps" hits are the repository name above its state tag by design | quick-full.log, sweep scrollW = width on all 108 |
| QB02 numbers equal source | pass after review: the 7 "not in source" hits are formatted dates and durations (Dec 19, 800 ms, 1 h 27 min) | quick-full.log; re-derivation below |
| QB03 page hygiene | pass: 0 console errors on 108 normal loads; the 3 errors in flows are the requests the test itself aborted | sweep errors = 0, flows console.errors |
| QB04 failed load never hangs | pass: a failed sample read shows "Spillproof could not read its data" and Try again within 1 s; Try again recovers | flow-failed-read.png |
| QB05 links and tabs | pass: every view button and repository link resolves to a view; no external link | flows link.todo, link.cell, menu.openApp |
| QB06 phantom hover | not run: no pick hook and no empty-tip profile, so no check could fail | quick-full.log |
| QB07 own character, five-second test | pass | full-home-1280-light.png |
| QB08 glance answer, attention order | finding: F4 (totals missing) | full-home-1280-light.png |
| QB09 hero shows the thing, no bug-looking spots | finding: F3 (unknown columns widest) | full-home-1280-light-tall.png |
| QB10 state named, loading matches loaded | pass: every state has its own sentence; loading reads "Reading the contract samples..." | sweep, flow-slow-load.png |
| QB11 status without colour | pass: shapes (triangle, check, diamond, ring) carry every state; forced colours keeps them | flow-forced-colors.png |
| QB12 copy | finding: F14 (low) | full-home-1280-light-tall.png |
| QB13 title visible | pass | quick-full.log |
| QB14 fact once | finding: F15 (low) | quick-full.log |
| QB15 equal heights | pass after review: the two hits are list rows that hold different text by design | quick-full.log |
| QB16 one left edge | pass after review: hits are the to-do inset and the history grid columns, by design | quick-full.log |
| QB17 design match | not run: no live exemplar exists for an app not yet built | quick-full.log |

### Lanes (surface: dashboard plus tool page)

| Lane | Result | Evidence |
|---|---|---|
| 1 taste and defaults (F1, F16, F19, F23) | pass: words on every control, loop actions visible, no gradient text, no glow, no hero metric template; pills are the shared tag; F23 not applicable (one view at a time) | full-home-1280-light.png |
| 2 information, data truth (F2, F17, F20) | finding: F4 (medium), F10, F15 (low). Numbers: all re-derived correct (see below) | sweep text, samples |
| 3 states, state machines (F3) | finding: F6 (medium), F13 (low). State machine below | sweep, offline-rules-1280-light.png |
| 4 interaction, transitions (F4) | finding: F2 (medium), F8, F9 (low) | flow-howto-1280.png, flows |
| 5 motion and delight (F5) | pass: one spinner, stopped under reduced motion (animation none); no other motion | flows rm.spin, motion.spin |
| 6 design-system drift (F7) | pass with a note: one token file, one focus ring; three chip styles (tag, pill, grid cell) each with one role. The grid's style.css carries stacked override layers, not visible on the page | style.css, base.css |
| 7 copy, voice, brand | finding: F14 (low). Sentence case, no em dashes, no narration | sweep text |
| 8 landing narrative | does not fit: not a landing page | none |
| 9 3D and canvas | does not fit: no canvas or 3D scene | none |
| 10 access and performance (F10) | finding: F1 (high), F7 (medium), F12 (low). Contrast lowest 4.89 light, 5.36 dark (probe sees real values); targets all 24 px or more; keyboard walk 18 stops in a sane order with a visible ring; accessibility-tree check run (limits: no live-region speech, no VoiceOver role speech); performance: static page, no measure beyond 0 errors | sweep lowC/small = 0 on 108, aria-full-home.txt, flows keys.walk |
| 11 workflow UX (F12) | finding: F2 (medium). Decisions per open leak: 1 (open the how-to), then 1 action (Check again) | flows |
| 12 responsive (F6, F13), practice defaults | finding: F11 (low). 390 and 320 at 200 percent zoom reflow with no page scroll | full-home-390-dark-tall.png, flow-320-zoom200.png |
| 13 attack battery | merged into A1 to A30 below | none |
| 14 product, outcome, workflow (F18) | finding: F4, F5 (medium, PRODUCT). Answers below | this report |
| Native Mac window (rows NW01 to NW13) | not run as a lane: the design runbook has no lane for a native window and there is no native build to scan or picture. Checked by hand against Apple's Human Interface Guidelines on the drawn mock: see "Native window by hand"; one low note (F16) | full-home-1280-light.png, flow-menu-full-1280.png |

### Attack battery

| Q | Result | Evidence |
|---|---|---|
| A1 five-second test | pass: "2 leaks are open" and the To do are what a stranger names | full-home-1280-light.png |
| A2 can I rest | pass: verdict colour plus shape, red only when a leak is open; All clear reads "No leaks open" | clear-home-1280-light.png |
| A3 one place for every fault | pass: home holds open leaks, unreadable repositories and the report conflict | full-home-1280-light-tall.png |
| A4 distant read, click to proof | pass: 28 px verdict; a red grid cell opens that repository | flows link.cell |
| A5 reconcile | answered in lane 2: pass on numbers; sample faults shown as notes on the page | lane 2 row |
| A6 lying signal | finding: F6 (Engine off rules say "Not checked yet") | offline-rules-1280-light.png |
| A7 stranger explainer | pass: the grid caption says what a cell counts; rules view says what each check looks for | full-rules-1280-dark.png |
| A8 trace the logic | pass: report line, then To do, then the grid, then history, each said once | full-home-1280-light-tall.png |
| A9 first-time visitor (read only) | pass on the read part; write steps not run: write (there are none) | flows |
| A10 expert in a hurry | pass: full keyboard path, no trap; no keyboard shortcut for Check all now (a native app would get one from its menu) | flows keys.walk |
| A11 hostile network | pass: failed read, slow read (text "Reading the contract samples..."), Engine off all say so | flow-failed-read.png, flow-slow-load.png |
| A12 10x, 0x, long and accented name | pass: Empty and No record states; a 120-character name with accents and CJK stays escaped, no page scroll at 1280 or 390 | flow-long-name-1280.png, flow-long-name-repos-390.png |
| A13 tab away and back | not run: the samples are fixed files with a fixed generated time; age text cannot change | none |
| A14 refresh | pass: view, state, theme and open repository survive reload | flows reload |
| A15 double click, back, deep link | double click: pass (Check all now stays on). Deep link: pass. Back: finding F9 (low) | flows dblclick, enterTwice, back |
| A16 wrong order | pass: Stop then Check all now, how-to Check again while running is disabled | flows check.howtoButtonsDisabled |
| A17 pre-mortem | finding: F2 (a click meant for the second leak's step starts a check) | flow-howto-1280.png |
| A18 remove one | finding: F15 (Cannot read block repeats the grid's merged cell) | full-home-1280-light-tall.png |
| A19 cheap or expensive | pass | full-home-1280-light.png |
| A20 error-looking layout | finding: F3 (wide hatched columns) | full-home-1280-light-tall.png |
| A21 different concept | answered in lane 14 (d): pass, the grid is a real coverage idea, not a reflow of the other two | lane 14 |
| A22 who calls whom | does not fit: not a system diagram | none |
| A23 code or AI | does not fit: no model output on the page | none |
| A24 self-diagnosis | answered in lane 11: pass, the conflict notes name the cause and "Check again to settle it" | full-home-1280-light.png |
| A25 honest to what is built | pass: README and the specimen bar say the actions only switch samples | README, specimen bar |
| A26 two views, one language | does not fit: no flat and 3D pair | none |
| A27 adversarial text | pass: an img tag in a repository name renders as text, the handler never runs | flows adv.escaped |
| A28 reduced everything | pass: reduced motion stops the spinner; forced colours keep shapes; print renders; scripts off shows one sentence | flow-forced-colors.png, flow-print.png, flow-js-off.png |
| A29 bar page | does not fit: rule is only for the owner's internal tool pages | none |
| A30 old way | pass: details/summary for the how-to, native table with sticky headers, no library | view.mjs |

### The task owner's four reasons, by name

| Reason | Result | Evidence |
|---|---|---|
| Design for the person who reads it | pass: the verdict is the first thing read in every state, in words and shape | sweep verdict top 166 px at 1280 |
| Information design | finding: F4 (totals of checks and finds missing from the first read; the 12 is a quiet suffix below the fold) | full-home-1280-light-tall.png |
| Data visualization | finding: F3 (unknown columns drawn wider than data) and F5 (history marks not sized by meaning). No near-empty plot: pass (no plot is drawn) | skeptic.log F3, F5 |
| Actionability | finding: F1 (the next-step text is cut at 1280) and F2 (open how-to covers the next leak's step). Each open leak does show its next step: pass on presence | flow-howto-1280.png |

### What the app must visualize

| Item | Result |
|---|---|
| What Spillproof watches | pass: grid columns and Repositories view; rules view lists the 7 checks |
| How many checks ran | finding F4: only "5 shown of 12" in the history heading, below the fold |
| How many found something | finding F4: the week's 5 leaks found is not on the page; each check card says its finds |
| How many repositories | pass: "5 of 5 repositories checked" and "Repositories 5" |
| State of each leak | pass: To do row with age and next step; grid cell per check |
| Home with history | pass: history cards under the grid |
| Repository view | pass |
| Rules view | pass |

## Findings

Severity: blocker, high, medium, low. Every probe is read only and runs on the served page.

### F1 high: the how-to of each next step is cut off by the window edge at 1280
- Current: opening "Replace the secret" draws the how-to box from x 981 to 1251 while the window ends at 1180; the text reads "Make the old secret invalid and ... new one: removing it from the c". Same in the Cannot read block (right 1262), the Leak open state (1249) and the Repositories view (1264). Evidence: flow-howto-1280.png, repos-howto-1280-light.png, flow-howto-unread-1280.png, flow-howto-leak-1280-dark.png.
- Result: the step a person must take is unreadable on the desktop width, on every open leak. Rule F6.02 (no clipped text), level UI, measured.
- Probe: full home at 1280, click the first `.todo details.step summary`, compare the right edge of `.howto-box` with the right edge of `.window`. Expect box right 1251 > 1180.
- Fix: open the box to the left of its summary inside to-do rows and the repository row (`.todo .howto-box, .mine .howto-box { left: auto; right: 0 }`, the rule the shared file already has for other blocks), or put the how-to in the flow under the row (fixes F2 too). Class A.

### F2 medium: an open how-to covers the next leak's step, and a click there starts a check
- Current: with the first how-to open, the point at the centre of the second leak's "Remove it from the files" is the how-to's "Check again" button. Evidence: flow-howto-1280.png, flows howto.hitUnderSecondStep.
- Result: a person who reaches for the second step starts a check instead, and the second step is hidden while the first is open. Rules F6.03, F4; level UX.
- Probe: open the first how-to, `document.elementFromPoint` at the centre of the second summary. Expect `button [check] Check again`.
- Fix: draw the how-to in the flow of the row (it pushes the next row down) instead of floating. Class A.

### F3 medium: unknown columns are the widest marks on the grid
- Current: read repositories get 133 px columns; "Not checked yet" gets 177 px and "Cannot read" gets 248 px, hatched over all 7 rows. In One not read the unknown column is 436 px against 235 px. Evidence: full-home-1280-light-tall.png, unread-home-1280-light-tall.png, skeptic.log F3.
- Result: what is not known takes the most paint, against the owner's "unknowns not sized like data". Level VISUAL, taste-capped at medium, measured.
- Probe: widths of `.gridt thead th`. Expect sample-site 248, read columns 133.
- Fix: `table-layout: fixed` with equal repository columns and the note text wrapped, or one narrow unknown column with a short word. Class A.

### F4 medium: the counts the app must show are not in the first read
- Current: home shows the last check ("5 of 5 repositories checked, 2 leaks found"). The week's totals from the status sample (12 checks run, 5 leaks found, Dec 13 to Dec 20) never appear; "12" sits only as a quiet suffix of the history heading ("5 shown of 12") at top 1095 px, below the 781 px fold. The shared `figures()` part that draws these three numbers exists but Grid does not call it. Evidence: full-home-1280-light-tall.png, skeptic.log F4, extra.log fold.1280.
- Result: two of the five things the app must show (checks run, how many found something) are missing or buried. Rules F2.19, F20; level PRODUCT, judged and probe-checked.
- Probe: window text in Full state. Expect no "5 leaks" and no "Dec 13"; "12" only in "5 shown of 12".
- Fix: one line or a figure row under the verdict: checks run, leaks found, repositories watched, with the window said once. Class B.

### F5 medium: history marks are not sized by meaning
- Current: each check is a 251 x 107 px card; a failed check, a stopped check and a check with 2 finds are the same mark, and the finds are text only. At 390 the five cards take about 640 px. Evidence: full-home-1280-light-tall.png, full-home-390-dark-tall.png, skeptic.log F5.
- Result: the history cannot be read at a glance (which checks found something), and unknowns are drawn the same size as data. Rule F2 data viz, owner's data-visualization reason; level PRODUCT, taste-capped at medium.
- Probe: sizes of `.beads li`. Expect all 251x107.
- Fix: true beads in one row, a filled mark scaled by finds for a check that found something, a hollow or hatched mark of its own shape for failed, stopped or unknown, the word on hover and in text for screen readers. Class B.

### F6 medium: with the engine off, the Rules view says every check is "Not checked yet"
- Current: state Engine off, view Rules: all 7 rows read "Not checked yet". The engine did not answer, so the page does not know. Evidence: offline-rules-1280-light.png, skeptic.log F6.
- Result: a lying state word (A6): it says no check ever ran. Rule F3.14 family, level UX. Seen only in a sample state, so capped at medium.
- Probe: `.rules .where` text with state=offline&view=rules. Expect 7 x "Not checked yet".
- Fix: when the repositories cannot be read because of an error, use the unknown word of that error ("Engine not running"). Class A.

### F7 medium: Escape on an open how-to drops keyboard focus to the page
- Current: Tab to "Replace the secret", Enter, Tab to "Check again", Escape: the box closes and focus is on the body. Evidence: flows keys.howtoEsc, skeptic.log F7.
- Result: a keyboard user loses their place and must Tab again from the top. Rule F10 keyboard, level UI, measured.
- Probe: the key sequence above, then `document.activeElement`. Expect body.
- Fix: on Escape, move focus to the summary of the step that closed. Class A.

### F8 low: after a repository link, focus falls to the page body
- Current: Enter on a repository link in To do or a red grid cell opens the Repositories view with the row open, but focus is on the body. Evidence: flows link.todo.
- Fix: focus the opened row's summary. Class A. Probe: click `.todo [data-repo]`, read `document.activeElement`; expect body.

### F9 low: the browser back button leaves the app
- Current: Home, then Repositories, then Rules, then back: the page before the app opens. Views replace the address, never push. Evidence: flows back.
- Note: a native window has no back button and reload keeps the view, so this is low. Fix if kept as a web page: push a history entry per view. Probe: as above; expect about:blank.

### F10 low: one check, two clocks
- Current: home says "Last check 1 h 27 min ago" (finish time), the Repositories view says "Check began 1 h 30 min ago" (start time) for the same check. Evidence: full-repos-1280-light.png. Rule F2.17.
- Fix: use the finish time in both, or say "finished" in both. Probe: compare the two strings; expect 27 and 30.

### F11 low (practice default): at 390 the grid shows 2 of 5 repositories
- Current: the grid scrolls sideways inside its box (687 px content in 344 px); the unknown columns and sample-docs are off screen with only a cut edge as a cue. Evidence: full-home-390-dark-tall.png, flows grid.390.
- Fix: on a phone, flip the grid (repositories as rows) or show a count "2 of 5 shown, scroll". Probe: visible header cells in `.gridwrap`; expect 2 of 5.

### F12 low: text does not follow a larger root text size
- Current: setting the root font size to 200 percent at 320 wide changes no text size (all sizes in px). Page zoom to 200 percent reflows well. Evidence: flows font200.sizes, flow-320-font200.png, flow-320-zoom200.png.
- Fix: rem-based sizes. Probe: font sizes before and after; expect equal.

### F13 low: No record home hides what is watched
- Current: home says only "Nothing recorded yet." while the Repositories view lists 2 watched repositories; the status pill repeats the same words. Evidence: norecord-home-1280-light.png, norecord-repos-1280-light.png.
- Fix: show the grid with its "Not checked yet" columns under the sentence. Probe: home text in state=norecord; expect no repository name.

### F14 low: history heading runs two phrases together
- Current: "Checks, newest first 5 shown of 12". Evidence: full-home-1280-light-tall.png.
- Fix: "Checks, newest first. 5 of 12 shown" or put the count on its own line.

### F15 low: sample-site is said four times on home
- Current: To do (with the conflict note), the Cannot read block, the grid header and the merged grid cell. Part of this comes from the known sample fault. Evidence: quick-full.log (QB14), full-home-1280-light-tall.png. Rule F2.16.
- Fix: keep the Cannot read block and let the grid cell point to it, or drop the block when the grid is in the first view.

### F16 low (native window, by hand): the view switch sits at the leading edge of the toolbar
- Current: the segmented Home, Repositories, Rules control sits beside the window controls. Apple's toolbar guidance puts the title at the leading edge and common controls in the centre; the trailing status and Check all now follow the guidance. Evidence: full-home-1280-light.png. Row NW11.
- Fix: centre the view switch in the native build.

## Numbers re-derived from contract/samples

| Shown | Source | Match |
|---|---|---|
| 2 leaks are open, menu badge 2 | status/full totals.open_now 2, open_leaks length 2 | yes |
| 5 of 5 repositories checked, 1 not readable, 2 leaks found | report/full repositories_checked 5, total 5, unreadable 1, totals.total 2 | yes |
| Last check 1 h 27 min ago | status generated 09:30, report finished 08:03 | yes |
| sample-api: Key or token 1, File to keep private 1 | repositories/full sample-api by_kind | yes |
| key open 1 d, file open 2 h | age_ms 93,600,000 (26 h, floored to days) and 7,200,000 | yes |
| 5 shown of 12 | runs/full 6 rows minus the stale running row; status totals.runs 12 | yes |
| Durations 3 min 4 s, 1 s, 800 ms, 1 min 30 s, 2 min 50 s | runs/full duration_ms 184000, 1200, 800, 90000, 170000 | yes |
| Checking 0 of 5 | report/no-record repositories_checked 0, total 5 | yes |
| Leak open: 1 leak, 2 of 2 checked; One not read: 2 of 2, 1 not readable | report/leak-open, report/unreadable-repo | yes |
| No unknown drawn as zero | repositories not_checked and unreadable show words, never 0; the repository test agrees (14 of 14 pass) | yes |

Sample faults seen and not counted against the page: status/full names sample-site as leaking while repositories/full says it cannot be read (the page says so); report/full counts sample-kit as checked (the page says so); All clear and Leak open show "2 shown of 9" and "1 shown of 3" because status totals and the runs pages disagree. One note for the README: its line that status/leak-open names sample-lib no longer matches the sample, which now names sample-api.

## States (lane 3)

    [reading samples] --ok--> [verdict state] --fail--> [could not read] --Try again--> [reading samples]
    verdict state: Empty | No record | All clear | One not read | Leak open | Full
         |  Check all now                          ^
         v                                         |  Stop (after 500 ms)
    [check runs: "Checking n of m", Stop, how-to Check again disabled] --+
    [Engine off: banner, Try again]   <-- differs: Rules view says "Not checked yet" (F6)

All nine states reached by the sample switch. Not reachable here: a check that finishes by itself (samples are fixed).

## Lane 14 answers

- (a) Outcome: no secret or private file stays public; for the owner of the repositories.
- (b) Success measure: open leaks go to zero, and every watched repository was read in the last check. The page shows open leaks and unread repositories; it does not show the trend of either (F4, F5).
- (c) Per open leak: 1 click to the how-to, 1 click to Check again, 0 waits shown (a check runs in samples only).
- (d) Outside ideas: a per-leak "copy the command" for rotate or rewrite; a snooze with a reason for a known test key; a notification when a new leak opens; the grid collapsed to exceptions only when all is clear; a keyboard shortcut for Check all now from the menu bar. Grid is its own concept (A21 pass).
- (e) The system could decide itself: re-check a repository after read access is given (limit: never writes to a repository); settle the status and repository disagreement by re-reading the one repository (limit: read only).
- (f) Edge cases: empty, one, many, long name, unreadable, not checked, engine off, running all handled; 10x repositories not tried with real data (the grid would scroll sideways at every width).
- (g) State machine above. Transitions that could animate: a leak leaving the To do after a clear check; the count in the verdict changing.
- (h) Delight in the loop: none yet; see the note below.
- (i) Every datum has a person who acts on it: the To do, the unread repositories, the rules. No datum is fixed by a bot.

## P5: three directions in text (prototype not built: edits not allowed in this review)

1. Keep him fast: the how-to lives in the row, open by default for the newest leak, with the command and Check again side by side. Moves F1, F2, F7; 1 click less per leak.
2. Let the grid say the week: one figure row (checks run, leaks found, repositories watched, with the window) and the history as real beads sized by finds under the grid. Moves F4, F5; no new data.
3. Make it calm: when nothing is open, the grid collapses to one line per state ("3 repositories, every check clear") and only unknown or red cells draw. Moves F3, F15.
Recommended: 2 first, because it answers two of the owner's four reasons with data the samples already hold; then 1 for the actionability fixes.

## Native window by hand (Apple Human Interface Guidelines)

Not run as a lane (no native build exists; the design runbook has no native lane). Hand notes on the drawn mock: the frame and traffic lights are drawn by the page, which is right for a mock and must be the system frame in the build (NW01, NW02); no bottom bar (NW04 pass); no sidebar, a three-way view switch instead (NW07, NW12 not applicable); text says "window", never "scene" (NW03 pass); toolbar trailing items are the status and the main action (NW11 pass for trailing, F16 for the view switch); the menu bar item uses a monochrome shape that changes with state plus a count, and opens a panel with its own Open Spillproof (fits the menu bar extra guidance). NW09 key and inactive looks, NW10 fluid widths and NW13 Liquid Glass: not run, need the running window.

## Coverage

| Finding | Outcome | Reason or where seen | Next step |
|---|---|---|---|
| F1 | OPEN, builder fix (class A) | flow-howto-1280.png | right-align or inline the how-to |
| F2 | OPEN, builder fix (class A) | flow-howto-1280.png | inline the how-to |
| F3 | OPEN, builder fix (class A) | full-home-1280-light-tall.png | fixed equal columns |
| F4 | OPEN, builder fix (class B) | full-home-1280-light-tall.png | figure row from status totals |
| F5 | OPEN, builder fix (class B) | full-home-1280-light-tall.png | beads sized by finds |
| F6 | OPEN, builder fix (class A) | offline-rules-1280-light.png | unknown word of the error |
| F7 | OPEN, builder fix (class A) | flows keys.howtoEsc | focus the summary on Escape |
| F8 to F16 | OPEN, low, umbrella list | per finding | per finding |
| Dropped: sample-site leaking and unreadable | REJECTED | README known sample fault, page states it | none |

## What works, keep

- The verdict sentence first, in words and shape, true in all nine states.
- Each open leak in To do with its age and one named next step, above the grid at every width.
- The grid caption that says what a cell counts, and the merged "Cannot read" or "Not checked yet" cells that never draw a zero for an unknown.
- Conflict notes that name a sample disagreement and the action that settles it.
- Check all now turning into "Checking n of m" and Stop with focus kept; a double click does not stop it.

## Opinion

Grid reads right and is honest about what it does not know. Its two misses are on the owner's own list: the next step text is cut at the desktop width, and the week (checks run, leaks found) is not drawn. Inline the how-to, add one figure row from the status totals, and turn the history cards into beads sized by finds. Make the grid columns equal so the unknown stops being the loudest mark.

Delight note: when the last open leak clears, its To do row could fold away into the newest bead, so the fix and the history meet. One yes or no: try it?

Phone rules are practice defaults.

COUNTS blocker=0 high=1 medium=6 low=9 unanswered=0
