Gate: FAIL
Report: Spillproof Mac app look, direction "Digest" (docs/look/digest), FULL review, read only, 1:44 PM EST, Dec 29 2026. Reviewer did not draw the page. Hand-driven FULL (headless Chrome via a DevTools script, `.review/digest-cdp.mjs`; no Playwright, no helpers, no Jev calls).
Findings per level: VISUAL 6, UI 8, UX 6, WORKFLOW 3, PRODUCT 3. Shallow flag: no (work loop walked read only).
Census: controls found 17 (9 sample-state chips and 3 theme chips outside the product; menu bar item; Home, Repositories, Rules; status pill (not a control); Check all now / Stop / Try again; per-leak repository link; per-leak next-step disclosure; Check again inside it; menu panel leak rows). Surfaces opened 7 (menu panel, how-to disclosure, Check all now running state, Stop result, Repositories with a selected row, Rules, Try again). Surfaces not reachable: none.
Phone rules are practice defaults.

## Answer to his four grounds

| Ground | Verdict | Why (finding ids) |
|---|---|---|
| [removed] | FAIL | The running state breaks the toolbar and the menu panel (B1); a stopped check still reads "is running" (H5); one fact is said two or three times in a row (M2, M8); bold used for emphasis (L2) |
| Information design | FAIL | Answer-first sentence is good, but its counts do not tally with the log under it (H2); unknown reads as clear in two states (H3, H4); two "last check" numbers (M1); views contradict each other (M4); facts in facts.json are not shown (M3) |
| Data visualization | FAIL | There is no chart at all; "how watching went over time" is a text log of 6 lines, empty days are not drawn, and the menu panel has no graph (H1) |
| Actionability | FAIL | A leak row and a menu row both open a Repositories row that shows no leak and no step; the only action, "Check again", re-checks every repository without saying so (H6); targets 18 px (M10) |

OPINION (5 lines)
1. Keep the one-sentence answer; it is the best part of Digest. Cut the day headings: one line per check, date in the line.
2. Put a 7-day strip (one cell per day, one mark per check, leaks in the leak colour, unknown hatched) between the sentence and the log; it replaces "In Dec 13 to Dec 20 it ran 12 checks" as the proof.
3. Make the open-leak row the whole work loop: kind, age, the step text open (not behind a chevron), and the full-check button named for what it does.
4. Merge the Repositories view's three repeated phrases into one state word per row, and open the leak in place.
5. Fix the running spinner and the stale "is running" row before any other look work: they are the two lies on screen.

## Run table

### Phases
| Phase | Result | Evidence |
|---|---|---|
| P0 Intake | pass. Surface: native Mac utility (menu bar item, panel, window) drawn as a dashboard or status page. Job (from the brief, his words): "show in one glance whether any watched repository leaks now and how watching went over time, then let the owner act on each leak". Persona: owner at a glance, then first-time visitor. Can I rest: in 5 s yes for leak or clear; no for "how watching went" (no picture). System in force: shared/base.css tokens. Pages: 3 views + menu panel, 9 states x 2 themes. | docs/look/README.md, this report |
| P1 Capture | pass (by hand). 31 shots at 1440x900 and 390x844, forced states via the sample bar, focus walk, computed colours, target sizes, reduced motion, forced colours, print, zoom | .review/shots/digest-* |
| P2 Lanes | pass (rows below) | below |
| P3 Judge | pass (findings below, each with rule, evidence, fix) | this file |
| P4 Skeptic | pass. Re-ran B1, H2 to H6, M1, M4, M5, M7 on a fresh load: each reproduced twice (B1 in state "running" and after a click on Check all now; H5 by DevTools text read after Stop; H3 by --dump-dom; counts re-derived from contract/samples by a separate Python read). Demoted: "toolbar too tall" (it is B1). Dropped: "menu bar clock missing in Engine off" kept only as low (mock artifact). Sample faults named in README kept as M4, not higher | .review/digest-cdp.mjs output, contract/samples |
| P5 Improve | not run: write (brief bars edits under docs/). Three directions in text below; no prototype | below |
| P6 Verify | not run: no fix was made (read only review) | none |
| P7 Report | pass | this file |

Jev hit rate: 0 calls answered of 0 made; 0 fallbacks (no helper was started; the whole run is own judgment).

### Lanes (runbook 7.1 to 7.4)
| Lane | Result | Evidence |
|---|---|---|
| 1 Taste and defaults | finding (B1, L2, L4, M12) | digest-full-light-after-check.png, measure output (weights 600/700, sizes 12 to 28 px) |
| 2 Information, data truth (and A5) | finding (H2, H3, H4, M1, M3, M4). Five numbers re-derived: watches 5 (repositories/full totals.repositories=5) ok; 2 open (status/full open_now=2) ok; 12 checks (status/full totals.runs=12) ok vs log 6 (runs/full page.size 6, total 12) does not tally; 5 leaks (leaks_found=5) ok; "Last check 1 h 27 min ago" (09:30 minus report finished 08:03 = 87 min) ok | digest-full-light-home-1440.png, contract/samples |
| 3 States, state machines | finding (B1, H5, M8, M16) | digest-running-light-after-stop.png, digest-offline-light-home-1440-menu.png |
| 4 Interaction, transitions | finding (H6, M6, L5) | digest-full-light-click-site.png, digest-full-light-howto.png |
| 5 Motion and delight | pass (one motion: spinner, has a cause; reduced motion turns it off, measured animationName=none). Delight note below | measure output |
| 6 Design-system drift | finding (M7: a typed colour #8a5a10 outside the tokens; .spacer, .lead-icon, .check-live svg have no rule) | docs/look/digest/style.css, shared/parts.mjs |
| 7 Copy, voice, brand | finding (L1, L8) | digest-full-light-home-1440.png, digest-thin-light-home-1440.png |
| 8 Landing narrative | not applicable (not a public site) | |
| 9 3D and canvas | not applicable (no canvas) | |
| 10 Access and performance | finding (M7, M10). Keyboard: every control reached by Tab in visual order, no trap; focus ring visible. Accessibility-tree check: no h1 on any view (L6); live-region speech and VoiceOver role speech not covered (limits of the check) | measure output: tab order, targets |
| 11 Workflow UX (and A24) | finding (H6). Decisions on the main path per leak: 2 (open the step, press Check again); the step itself happens outside the app with no link | digest-full-light-howto.png |
| 12 Responsive (practice default) | pass with M10 targets. 390 px: no side scroll (scrollWidth 390/390), panel fits, sentence wraps well | digest-full-light-home-390.png, digest-leak-dark-home-390-iframe-menu.png |
| 13 | merged into A rows | |
| 14 Product, outcome, workflow | finding (H1, H6, M3). (a) outcome: owner knows if anything leaks and closes it; (b) success = open leaks to 0, time open; page shows age, not trend; (c) 2 gestures + an outside task per leak; (d) outside ideas: per-day strip, a "fixed" mark when a leak closes, open-in-editor or copy-path for the leak, a notification on a new leak, snooze of a known test key; (e) self-diagnosis: the engine could re-check the one repository after a push instead of asking for a full check; (f) edge cases: empty, one, unread, offline checked, 10x not reachable (needs seeded data); (g) state machine below; (h) delight note below; (i) every datum is the owner's to act on | below |
| Native Mac window (Apple Human Interface Guidelines) | not run: no lane for a native app (runbook 7.4); notes only, no finding counted from them: a filled blue button in a window toolbar is not the macOS toolbar style; the menu bar extra with a count follows HIG; a popover from a menu bar extra usually holds the main action at the bottom, which Digest does | digest-full-light-home-1440-menu.png |

State machine (drawn from the page; X marks where it differs):

    [no record] --Check all now--> [running] --finish--> [clear | leak | partial]
    [running] --Stop--> [stopped]  X history row still says "is running" (H5)
    [running] X spinner 216 px wide in toolbar, 250 px in panel (B1)
    [engine off] --Try again--> reload   X last good data dropped (M8)
    [empty] X rules read "None found" with nothing checked (H3)

### Attack battery A1 to A30
| # | Result | Evidence |
|---|---|---|
| A1 Five-second test | pass: "Spillproof watches 5 repositories. 2 leaks are open now." | digest-full-light-home-1440.png |
| A2 Can I rest | finding: in "One not read" the body says "No leak is open" (H4) | digest-unread-light-home-1440-menu.png |
| A3 Is anything red | pass: open leaks in one list on Home and in the panel | digest-full-light-home-1440.png |
| A4 Distant read, then click in | finding: click on a leak reaches no proof (H6) | digest-full-light-click-site.png |
| A5 Reconcile | finding, answered in lane 2 (H2, M1, M4) | lane 2 row |
| A6 Lying signal | finding (H5 stale running row; H3 "None found") | digest-running-light-after-stop.png |
| A7 Stranger explainer | pass: plain sentences, no invented nouns | digest-full-light-home-1440.png |
| A8 Trace the logic | finding: "Check again" in a leak's how-to starts a full check of all repositories, not of this one; nothing says so (H6) | shared/parts.mjs nextControl, contract/actions.schema.json |
| A9 First-time visitor | finding (H6); write steps not run: write | digest-full-light-howto.png |
| A10 Expert in a hurry | pass with note: all controls on Tab; no keyboard shortcut for Check all now (L-level, not filed) | measure output |
| A11 Hostile network | finding (M8); slow load shows "Reading the contract samples…" text (pass) | digest-offline-light-home-1440.png |
| A12 10x and 0x | 0x: finding (H3). 10x, 200-char and accented names: not run: needs seeded data (samples may not be edited) | digest-empty-light-rules.png |
| A13 Tab away and back | not run: no clock source; ages are fixed from generated_at in the samples (fake clock needs a hook) | |
| A14 Refresh | pass: view, state, theme, repo kept in the address (replaceState); Stop result is lost on reload (expected for a mock) | shared/shell.mjs |
| A15 Double click, back, deep link | pass: deep link restores view and selected repo; double click on Check all now only sets the same flag; write part not run: write | digest-full-light-click-site.png |
| A16 Wrong order | pass: Stop then Check all now, and Check again from the how-to, both hold (buttons disabled while running) | flow output "check-again disabled: true,true" |
| A17 Pre-mortem | finding: owner sees "No leak is open" with one repository unread and rests (H4) | digest-unread-light-home-1440.png |
| A18 Remove one | finding: day headings (M12), "Times in EST." can stay; repeated unknown phrases (M2) | digest-full-light-repos-1440.png |
| A19 Cheap or expensive | finding: spinner (B1); stray spaces in leak rows (M5) | digest-full-light-home-1440.png |
| A20 Error-looking layout | finding: 320 px empty band right of a 760 px column in a 1080 px window (M6) | measure "pad 760 of window 1080" |
| A21 Different concept | finding, answered in lane 14 (d): Digest is "the log as the product"; it drops the chart instead of offering a different picture (H1) | lane 14 row |
| A22 Who calls whom | does not fit (no system diagram) | |
| A23 Code or AI | does not fit (no model output on the page; all text is code from samples) | |
| A24 Self-diagnosis | finding, answered in lane 11 (H6 fix: engine re-checks the one repository after a push) | lane 11 row |
| A25 Honest to what is built | pass: every number traced to a sample field; look test passes 26 of 26 | node --test test/look.test.mjs |
| A26 Two layers | not applicable (no 3D view) | |
| A27 Adversarial text | pass: all sample text goes through esc(); probe `<img onerror>` escaped | measure output "esc probe" |
| A28 Reduced everything | pass: reduced motion stops the spin; forced colours readable (L7 note); print readable; scripts off shows only "Reading the contract samples…" (expected for a module page) | digest-full-forced-colors.png, digest-full-print.png |
| A29 Bar page test | not applicable (not a [removed] tool page) | |
| A30 Old way | pass: details/summary for the disclosure, CSS media for theme, :has() used; no library | shared/*.mjs |

## Findings

Severity: blocker, high, medium, low. Each: Current / Result / Expected (rule) / Fix. Lane, evidence.

### B1 blocker. Running state: spinner draws at 216 to 250 px
- Current: in state "Check runs" and after any click on Check all now, the run icon in `.check-live` has no size; it renders 216x216 px in the toolbar (measured) and about 250 px in the menu panel. The toolbar grows to about 190 px and pushes Stop under it.
- Result: the main action's result looks broken in every running case, light and dark, desktop and phone.
- Expected: LV8 (one steady live indicator the size of its mark); CS37 measure layout.
- Fix: give `.check-live` `display:inline-flex; align-items:center; gap:6px` and `.check-live svg {width:12px;height:12px}` (shared/base.css, so every direction gets it).
- Lane 3, 1. Evidence: digest-running-light-home-1440-menu.png, digest-full-light-after-check.png. Probe: `getBoundingClientRect` of `.check-live svg` width, expect at most 14.

### H1 high. No data visualization of watching over time
- Current: Home is a sentence and a text log of 6 lines; no chart in the window or the panel. The range Dec 13 to Dec 20 is named, but Dec 13 to 15 are not drawn at all.
- Result: his ask "a history of runs or graph or something" and his "data visualization" ground are unanswered; how often it ran and when it found something cannot be seen in a glance.
- Expected: MA12 (a panel that reports over time shows a small graph of the key figure, events marked); CS16 (a chart has labelled days; a gap is a hatched band); DG24.
- Fix: one row of 7 day cells for the range (from status.range); in each cell one mark per check from runs (outcome by shape: filled = clear, triangle = leaks found, cross = failed, hollow = stopped/unknown); empty days drawn empty. Same strip at small size in the menu panel. The log stays under it as the detail.
- Lane 14, 2. Evidence: digest-full-light-home-1440.png, digest-full-light-home-1440-menu.png.

### H2 high. The sentence's check count does not tally with the log
- Current: "it ran 12 checks" over 6 log lines (full); "9 checks" over 2 lines (All clear, One not read); "3 checks" over 1 line (Leak open). No "6 of 12" and no way to older checks, though facts.json lists `runs.page.total` and `runs.page.next_cursor` for Home.
- Result: the owner counts the lines and trusts neither number.
- Expected: TP17 counts tally; DN24 a view states its coverage; EP14.
- Fix: under the log, "6 of 12 checks shown" and an "Older checks" button when next_cursor is set; when status.totals.runs differs from runs.page.total, show the log's own total and name the range of each.
- Lane 2. Evidence: digest-full-light-home-1440.png, digest-clear-light-home-1440.png, digest-leak-light-home-1440-menu.png; samples status/*.json, runs/*.json.

### H3 high. Unknown shown as clear: Rules in the empty state
- Current: with 0 repositories watched and 0 checks, every rule reads "None found."
- Result: "None found" claims a check that never ran; the brief bars unknown shown as clear.
- Expected: TP6, EP7 ("Not checked" is not "no"); TR04.
- Fix: in `noneWord`, return "Not checked yet" when status.totals.runs is 0 or repositories.totals.repositories is 0.
- Lane 2, 3. Evidence: digest-empty-light-rules.png (text via --dump-dom). Probe: dump `state=empty&view=rules`, expect no "None found".

### H4 high. "One not read": the body says "No leak is open"
- Current: Home reads "No leak is open. ... found 0 leaks." while sample-site cannot be read; the qualifier sits only in the pill and the small footer.
- Result: the answer sentence, the thing he reads first, says clear for a repository nobody read.
- Expected: TP6, B6, MA08; check-library A2, A17.
- Fix: when any repository is unreadable or not checked, the sentence reads "No leak is open in the 1 repository read. sample-site cannot be read." and that repository gets a row in the open list with its step (grant_read_access, "Give read access").
- Lane 2, 14. Evidence: digest-unread-light-home-1440-menu.png.

### H5 high. Stopped check still reads "is running"
- Current: in state "Check runs", press Stop: the toolbar says "Stopped", the log still says "4:00 AM The check of all repositories is running."
- Result: a lying signal after the one action he can take.
- Expected: TP6; LV5 (state derived); A6.
- Fix: when ui.stopped, drop or rewrite the running row ("was stopped") in the same draw that updates the toolbar.
- Lane 3. Evidence: digest-running-light-after-stop.png; flow output "running after stop".

### H6 high. A leak cannot be acted on from where it is opened
- Current: the repository name in a leak row and every leak row of the menu panel open the Repositories view; the row there shows no kind, no age, no step (sample-site shows "Cannot read. Cannot read."). The menu rows show no step. The how-to's "Check again" starts a full check of every repository (the contract has start for a full check only) but its label and place say "this one".
- Result: the "actionability" ground fails: the owner reaches a dead end, and the one button has an unnamed side effect.
- Expected: TP9, TP16 (evidence beside the action), EP9, PD4; lane 11 "side effects are named before the click".
- Fix: the Repositories row of a leaking repository opens in place with each open leak, its kind, age, the step text shown (not behind a chevron) and the button; label the button "Check all again"; the menu row shows the step as subtext.
- Lane 11, 14. Evidence: digest-full-light-click-site.png, digest-full-light-menu-row-click.png, digest-full-light-howto.png.

### M1 medium. Two "last check" numbers
- Current: Home and panel: "Last check 1 h 27 min ago" (report finish). Repositories: "Last checked 1 h 30 min ago" (repository last_check, the start).
- Result: the same idea gets two values one click apart.
- Expected: TP5, PP11.
- Fix: one source; either name the second "started" or use report.finished_at for both.
- Lane 2. Evidence: digest-full-light-home-1440.png, digest-full-light-repos-1440.png.

### M2 medium. A row says its state three times
- Current: "sample-site [Cannot read] Cannot read. Cannot read."; "sample-kit [Not checked yet] Not checked yet. Not checked yet."; No record: "[Not checked yet] Nothing recorded yet. Nothing recorded yet."
- Result: noise, and the reason (why it cannot be read) is never given.
- Expected: MA03, DN17, DN30.
- Fix: one state tag per row; when last_check and finds share one unknown reason, print nothing more; print the next step instead.
- Lane 7, 2. Evidence: digest-full-light-repos-1440.png, digest-norecord-light-repos.png.

### M3 medium. Facts in facts.json not shown; Repositories view is a bare list
- Current: not shown anywhere in Digest: repositories.totals.by_state counts, repositories[].finds.by_kind, status.totals.repositories_checked, runs[].repositories_checked, runs.page.total, runs.page.next_cursor, check_now.report.results.
- Result: "how many repositories it watches" is shown but not their split by state; per-repository finds by kind and history are missing from the "repository view" he asked for.
- Expected: DN24, EP14; his words "then a repository view".
- Fix: header line "5 repositories: 2 clear, 1 leak open, 1 not checked, 1 cannot read" (counts from by_state); per row the kinds of its finds.
- Lane 14, 2. Evidence: contract/facts.json; digest-full-light-repos-1440.png.

### M4 medium. Views contradict each other and the page shows both
- Current: Full: Home "5 of 5 repositories checked" while Repositories says sample-kit "Not checked yet"; Home lists an open leak in sample-site while Repositories says it cannot be read. Thin: "Last check 1 h 27 min ago" (Dec 20) while the newest log line is Dec 19.
- Result: two truths a click apart. README names two of these as sample faults; the page has no rule for them.
- Expected: CS38 reconcile before drawing; A5.
- Fix: fix the samples (contract owner); on the page, a repository whose sources disagree reads "unknown" with both reasons in the tooltip.
- Lane 2. Evidence: digest-full-light-home-1440.png, digest-full-light-repos-1440.png, digest-thin-light-home-1440.png.

### M5 medium. Stray spaces in the open-leak row
- Current: "sample-api : key or token, open 1 d . Replace the secret" with a gap before the colon, around "1 d" and before the period: the row is `display:flex` with `gap:4px 6px`, so each text piece is a flex item.
- Result: reads as broken text in the most important row.
- Expected: CS37.
- Fix: wrap the sentence in one span (or make the row a block with the disclosure inline).
- Lane 1. Evidence: digest-full-light-home-1440.png; measure "openlist flex gap 4px 6px children 5".

### M6 medium. Toolbar actions float mid-bar; empty band right of content
- Current: `.spacer` has no rule (flex-grow 0), so the status pill and Check all now sit in the middle of the toolbar; the content column is 760 px in a 1080 px window, leaving a 320 px empty band.
- Result: primary action not at the trailing edge; the window looks half-filled.
- Expected: lane 4 primary action on the right; A20; HIG toolbar placement (note only).
- Fix: `.spacer{flex:1}`; use the right band for the H1 strip or narrow the window.
- Lane 4. Evidence: digest-full-light-home-1440.png; measure "spacer flexGrow 0", "pad 760 of window 1080".

### M7 medium. Failed-check line unreadable in dark
- Current: `.ev.failed { color:#8a5a10 }` typed in digest/style.css, not a token; on the dark window #1f1f23 the ratio is 2.78:1.
- Result: the one failure line in the log is the hardest to read.
- Expected: contrast 4.5:1 (lane 10); token use (lane 6).
- Fix: `color: var(--warn)` (dark #f0c35a).
- Lane 10, 6. Evidence: digest-full-dark-home-1440.png; computed colours in measure output.

### M8 medium. Engine off drops the last good data and says it twice
- Current: Home and Repositories show only "The check engine does not answer. Try again in a minute."; the pill says "Engine not running"; the panel head says "Engine not running" above the same banner.
- Result: the owner loses what he last knew; the fault is stated twice per surface.
- Expected: EP7 (last good data stays), MA03.
- Fix: keep the last known sentence and log greyed with "as of" age; one statement of the fault (head line), the banner text as its detail.
- Lane 3. Evidence: digest-offline-light-home-1440-menu.png.

### M10 medium. Targets below 24 px
- Current: repository link in a leak row 18 px high; next-step disclosure 18 px high (measured). At 390 px also: tabs 26 px, Check all now 30 px (practice default 44).
- Result: the two leak actions are the smallest targets on the page.
- Expected: WCAG 2.5.8 (24 px), CS7, runbook 8 (practice default for phone).
- Fix: pad both to at least 28 px desktop, 44 px under 720 px.
- Lane 10, 12. Evidence: measure "targets", phone output.

### M12 medium. One heading per day for one line
- Current: each day is a 15 px bold heading plus one line; a check costs about 77 px; 6 checks fill the window.
- Result: low density; the log cannot show a week in one view.
- Expected: EP12, DN16 (rows 40 to 52 px, 10 or more per screen).
- Fix: one row per check: "Dec 20, 3:00 AM  All repositories  2 leaks  3 min 4 s"; group headings only when a day has 3 or more checks.
- Lane 1. Evidence: digest-full-light-home-1440.png.

### M16 medium. No record hides how many repositories are watched
- Current: Home in "No record" says only "Nothing recorded yet."; repositories/no-record says 2 are watched.
- Result: one of his five questions ("how many repositories is it watching") has a known answer that is not shown.
- Expected: his words; UP9 (absence as absence, known as known).
- Fix: "Spillproof watches 2 repositories. Nothing recorded yet."
- Lane 14. Evidence: digest-norecord-light-home-1440-menu.png.

### L1 low. Copy errors
- "The check of before a push failed"; "ran 1 checks"; "took 3 min 0 s"; "The check of one repository" does not name it; the pill and the big line both say "Nothing recorded yet" (DN17). Fix: "A pre-push check failed", plural rule, drop "0 s", name the repository when the contract has it. Lane 7. Evidence: digest-full-light-home-1440.png, digest-thin-light-home-1440.png, digest-norecord-light-home-1440-menu.png.

### L2 low. Bold for emphasis
- Weights 600 and 700 on day headings, names, numbers, section titles; sizes 12 to 28 px (2.3:1). Expected CS1, CS4 (taste row, capped). Fix: 400/500, size for rank. Lane 1. Evidence: measure "font sizes".

### L3 low. Rules counts have no window
- "3 found" is over Dec 13 to Dec 20; "None in the repositories read" mixes that range with now. Expected R16 window said once. Fix: "3 found since Dec 13". Lane 2. Evidence: digest-full-dark-rules-1440.png.

### L4 low. Panel head icon touches its text
- `.lead-icon` has no rule; the icon sits flush on "2 leaks are open". Fix: gap 6 px. Lane 1. Evidence: digest-full-dark-home-1440-menu.png.

### L5 low. Selected repository looks focused
- The selected row has the 2 px focus-blue outline, the same as the keyboard focus ring. Fix: a background tint for selection. Lane 4. Evidence: digest-full-light-click-site.png.

### L6 low. No h1 on any view
- Accessibility tree: headings start at h2/h3; the answer sentence is a p. Fix: make the big line the h1. Lane 10. Evidence: measure "headings".

### L7 low. Forced colours: repository links lose their link cue
- In forced colours the repository names read as plain bold text. Fix: underline in forced-colors media. Lane 10. Evidence: digest-full-forced-colors.png.

### L8 low. No-list text contradicts the list
- "Private words and names are not checked" while "Private repository name" stays listed. Fix: "Private words are not checked." Lane 7. Evidence: digest-empty-light-rules.png.

Not filed (mock artifact): the menu bar clock disappears in Engine off because it reads status.generated_at.

## P5 directions (text only, no prototype: write barred)
1. Keep him fast: the open-leak row is the work loop, step text visible, one named button; log rows one line each. Moves H6, M12; gestures per leak 2 to 1.
2. Let the system decide: after a push the engine re-checks that repository; the app shows only what changed since he last looked. Moves A24; needs a contract field (one-repository start).
3. Make it calm: the window opens on a 7-day strip plus the sentence; log and repositories one click down. Moves H1, H2.
Recommended: 1 plus the strip of 3 (H1 is a ground he named; 1 closes the actionability ground).

Delight note (one per run): when an open leak closes, its row folds into the day strip as a filled mark for that day (motion with a cause). Yes or no?

KEPT: the one-sentence answer with numbers inside it (kept); plain-word log (kept, made denser); shape plus word status tags (kept).

## Coverage
| Finding | Outcome | Reason |
|---|---|---|
| B1, H1 to H6, M1 to M8, M10, M12, M16, L1 to L8 | NEEDS OWNER | read-only review; fixes belong to the direction's author |

COUNTS blocker=1 high=6 medium=11 low=8 unanswered=0
