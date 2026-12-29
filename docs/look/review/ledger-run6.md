# Ledger, design review round 6 (final, fresh agent)

Gate: FAIL. 1 medium open, no blocker or high. The how-to now closes on Escape and on an outside click, and only one opens at a time. But it still lies over the second leak's step, and three clicks on that step did nothing on three fresh loads (N17).

Page: `docs/look/ledger/` at commit e4fb9b7, Spillproof Mac app look, direction Ledger. FULL review, run by hand: headless Chrome shots, a CDP click test in node with real mouse and key events, CDP media emulation, and a node render probe on the samples and on altered copies in memory. No Playwright. Date 2026-12-29, independent reviewer. No repository file was changed; every file written is under `.review/`.

Shots: `.review/shots4/r6-*` (the `r6-` prefix keeps them apart from older rounds in the same folder):
- the 9 Home states, light, at 1280
- dark with the menu open: full, leak, unread, offline, running
- menu open: empty, no record, thin, clear
- Repositories and Rules for full, unread, empty, offline, leak
- full at 768 and 1500; full dark Repositories and Rules
- the deep link `repo=sample-api`
- phone 390 in an iframe: full Home, full Repositories, leak dark with the menu
- click frames `r6-click-*.png` and media frames `r6-media-*.png`

Scripts and their output:

| Script | Output |
|---|---|
| `.review/shot6.sh`, `.review/phone6.sh` | shots |
| `.review/ledger-click6.mjs` | `.review/ledger-click6.out` |
| `.review/ledger-key6.mjs` | `.review/ledger-key6.out` |
| `.review/ledger-probe6.mjs` | `.review/ledger-probe6.out` |
| `.review/r6skeptic.mjs` | `.review/ledger-skeptic6.out` |
| `.review/r6-contrast.mjs` | `.review/ledger-contrast6.txt` |

HIG was read today by curl: `.review/hig6/` (popovers, the menu bar, charts, keyboards, disclosure controls, focus and selection).

Excluded on purpose: these are sample faults, not design faults. The page prints each contract field as given and derives no total.
- The two faults the brief names: status and repositories disagree for leak-open and for full.
- The same class of fault, seen again:
  - status `totals.runs` is above runs `page.total`: full 14 against 12, all-clear 9 against 2, leak-open 3 against 1.
  - report/leak-open finds 2 leaks, while status/leak-open has `leaks_found` 1.
  - The marked sample-api row lists "File to keep private 1", which status puts on sample-site.
- Source: `.review/ledger-probe6.out`, lines EXCLUDED.

Levels of the open findings: PRODUCT 4, WORKFLOW 2, UX 8, UI 16, VISUAL 0.

## Round 3 to 5 high and medium findings, re-checked

| id | sev then | Now | Evidence |
|---|---|---|---|
| N11: the chevron was a text glyph, and the how-to pushed the page down (round 3) | medium | FIXED, still fixed. The chevron is drawn, and the chart moved 0 px when the how-to opened | `.review/ledger-click6.out` (T1_chartMoved 0), `.review/shots4/r6-click-howto-open.png` |
| N12: unloaded days were drawn as days with no check (round 3) | medium | FIXED, still fixed. One hatched slot, plus "12 checks on record, the latest are shown." Small parts are left as low N21 and R2-F4 | `.review/shots4/r6-ledger-full-light-home-1280.png`, `.review/ledger-click6.out` (M_slotWidths, M_coverLine) |
| N17: the how-to does not close on Escape or an outside click, and covers the next step (rounds 4 and 5) | medium | PARTLY FIXED. Escape closes it (mouse and keyboard). An outside click closes it. Only one is open at a time. STILL OPEN: the box covers the second leak's step, and a click there lands on the box and does nothing. It stays medium, now only for the cover | `.review/ledger-click6.out` (T1_afterEscape_open 0, T1_afterOutsideClick_open 0, T1_oneAtATime [true,false], T1_row2Hit "covered by the open how-to", T1_afterRow2Click [true,false]), `.review/ledger-skeptic6.out` |
| N19: two ages for "last check" (rounds 4 and 5) | medium | MOSTLY FIXED, lowered to low (N19r). Each age is now exact to the minute and true to its own stamp. Two "Last check" values still show for one check: Home says "1 h 27 min ago" (check finished 08:03), Repositories says "1 h 30 min ago" (repository checked 08:00) | `.review/ledger-probe6.out` (LASTCHECK), `.review/shots4/r6-ledger-full-light-repos-1280.png` |

## Click test (real CDP mouse and key events, fresh load each)

| Path | Result | Evidence |
|---|---|---|
| Leak step opens | PASS. A click on "Replace the secret" opens the how-to with its reason and "Check again". Nothing below moves (0 px). Enter and Space on the focused step open it too | `.review/ledger-click6.out` (T1_open 1, T1_text, T1_chartMoved 0); `.review/ledger-key6.out` (enter_opens 1, space_opens 1); `.review/shots4/r6-click-howto-open.png` |
| Leak step closes | PASS for Escape, an outside click and one at a time (T1_afterEscape_open 0, T1_afterOutsideClick_open 0, T1_oneAtATime [true,false]). FAIL for N17: with row 1 open, a click on row 2's step hits row 1's box, and row 2 does not open (three fresh loads, at 1280 and 1500). Escape from inside the box sends focus to `<body>` (R6-1) | `.review/ledger-click6.out`, `.review/ledger-skeptic6.out`; `.review/ledger-key6.out` (enter_focusAfterEscape BODY, space_focusAfterEscape BODY) |
| Check all now starts | PASS. The title bar shows "Checking 0 of 5" and Stop. The icon label reads "Spillproof, 2 leaks open, checking now". Both "Check again" buttons are turned off. Stop gives "Stopped" and "Check all now" again | `.review/ledger-click6.out` (T2_*), `.review/shots4/r6-click-checking.png` |
| Tab change | PASS. Repositories, then Rules: `aria-current` moves, the URL `view=` follows, and focus stays on the tab. ⌘2 does nothing (F22) | `.review/ledger-click6.out` (T3_view1, T3_url1, T3_focus1, T3_view2, T3_cmd2_view) |
| State chip | PASS. The "Leak open" chip redraws the page to "1 leak is open", the URL says `state=leak`, and the chip is pressed. The theme chip sets `data-theme=dark`. A click on blank space changes nothing | `.review/ledger-click6.out` (T4_*), `.review/shots4/r6-click-chip-leak-dark.png` |
| Escape closes the panel | PASS. The menu icon opens the panel, Escape closes it, and focus returns to the icon. A panel row opens Repositories and closes the panel. Focus does not move into the panel when it opens (N23). A click outside does not close it (R5-2) | `.review/ledger-click6.out` (T5_*), `.review/shots4/r6-click-menu-open.png` |

## Verdict on the four reasons he rejected earlier looks

| Reason | Ledger, round 6 | Why (finding ids) |
|---|---|---|
| design-skill craft | Good, one interaction fault | One accent colour. A shape and a word on every state. Quiet tags. A drawn chevron, and nothing moves when the how-to opens. The how-to now dismisses like a popover. Open: it lies over the next leak's step (N17). Escape loses keyboard focus (R6-1). The Home answer (22 px) is smaller than the Repositories and Rules titles (24 px) (R5-1). Too many text sizes and radii (F24) |
| Information design | Good | The answer comes first in every state. Empty, no record and engine off are each one headline and one line. Ages are exact under 3 h. Small repeats are left (N4, N5, N22, F16), two "last check" values 3 min apart (N19r), and days rounded down (R6-2) |
| Data visualization | Good | A day axis of the range. Unknown never gets a height. Each column has its outcome tag and time. Unloaded days are hatched and idle days folded. Lows left: six idle days fold into a 70 px gutter (N20). The hatch explains itself only on hover (N21). The scope of each check shows only on hover (F6b). Bars disappear in forced colours (N24). At 390 the chart opens on the oldest day (N13) |
| Actionability | Good, one blocking popover | Each leak has its step, a how-to with the reason, and "Check again", turned off while a check runs. Engine off has one "Try again". Menu rows open the repository. Open: an open how-to blocks the next leak's step for the mouse (N17). "Check again" checks every repository (N14). The marked repository row has no step (N10) |

OPINION: Ledger answers the job in one glance, and its chart is honest about what it holds. Round 6 fixed the dismiss rules and the ages. Anchor the how-to beside its step, so it no longer covers the row below, and the look is ready to show.

## RUN TABLE

| step | result | evidence file |
|---|---|---|
| P0 Intake | pass. Surface: a native Mac app look (menu bar and window; dashboard and status profile) drawn as a static page. Job, from the brief in his words: show in one glance whether any watched repository leaks now and how watching went, then act on each leak. Persona: the owner, from the menu bar, then the window. "Can I rest": the headline plus the menu icon. System in force: the tokens in `shared/base.css`. One page, 9 states × 3 views. Static local server, read only | `.review/brief6-ledger.md` |
| P1 Capture | pass (run by hand). 40 state shots, 5 click frames, 2 media frames. CDP click test and measures at 320, 390, 1280 and 1500. Media emulation. Node probe on the samples and on altered copies | `.review/shots4/` (r6-*), `.review/ledger-click6.out`, `.review/ledger-probe6.out` |
| P2 Lanes | pass: every lane below has a row | `.review/ledger-report.md` |
| P3 Judge | pass. 2 round-3 mediums re-checked (both still fixed). 2 round-4/5 mediums re-checked (N17 partly fixed and still medium; N19 lowered to low). 30 open findings, each with lane, evidence and fix. Severity per runbook 9.4 and DECISIONS 3 (taste capped at medium; overlap capped at medium). Levels: PRODUCT 4, WORKFLOW 2, UX 8, UI 16, VISUAL 0 | `.review/ledger-report.md` |
| P4 Skeptic | pass. N17 reproduced 3 times on fresh loads (1280, 1500, 1280). Each time `elementFromPoint` at row 2's step returns row 1's box, and two clicks there leave row 2 closed. It is not a fixture. No ruling makes it intended: HIG says "Ideally, a popover doesn't cover the element that revealed it or any essential content people may need to see while using it." It stays medium, the overlap cap. N19 re-derived from the raw stamps (report `finished_at` 08:03Z, repository `last_check` 08:00Z, `generated_at` 09:30Z → 87 and 90 min): two true values of two different stamps, lowered to low. R6-1 seen on two key paths (Enter and Space) | `.review/ledger-skeptic6.out`, `.review/ledger-probe6.out`, `.review/hig6/popovers.json` |
| P5 Improve | pass in text (three directions below). Prototype not run: write (the brief forbids changing repository files) | `.review/ledger-report.md` |
| P6 Verify | not run: write (a review-only run applies no fix) | `.review/ledger-report.md` |
| P7 Report | pass | `.review/ledger-report.md` |
| Lane 1 taste and defaults | fail:N17, R5-1, N4, N5, N22 | `.review/shots4/r6-click-howto-open.png`, `.review/shots4/r6-ledger-full-light-repos-1280.png`, `.review/shots4/r6-ledger-offline-dark-home-1280-menu.png` |
| Lane 2 information, data truth | fail:N19r, R6-2, R2-F4. Five numbers re-derived from the samples, and all match the page: 5 watched (`repositories/full totals.repositories`); 14 checks, 56 repository checks and 5 leaks found (`status/full totals`); "5 of 5 repositories checked, 1 of them not readable, 2 leaks found" (`report/full`). The chart faces 0, Unknown, Unknown, 0, 2 match `runs/full finds.total`. The app derives no total. The UI shows no found text (kinds and counts only) | `.review/ledger-probe6.out` (NUMBERS, CHART), `.review/shots4/r6-ledger-full-light-home-1280.png` |
| Lane 3 states, state machines | fail:N9, N16, N18. The machine: no record → (Check all now) → running → finished {clear, leak, partial}. Any state → engine off → (Try again) → reload. Running → (Stop) → "Stopped" note. A stale "running" row is dropped when the report says the check is over (`data.mjs:29`); full is idle. Breaks: an unknown leaking state says "Check all now writes the first record." (N9). Try again shows no sign that it asked (N16). The empty panel says "Last check 1 h 27 min ago" (N18) | `.review/ledger-probe6.out` (NEW_LEAK_STATE, EMPTY), `.review/ledger-click6.out` (T2b_same), `.review/shots4/r6-ledger-empty-light-home-1280-menu.png` |
| Lane 4 interaction, transitions | fail:N17, R6-1, R5-2, N10, N15. Tabs, chips, menu rows, the deep-link mark, Escape on the panel and on the how-to, outside click on the how-to, and Stop all work | `.review/ledger-click6.out`, `.review/ledger-skeptic6.out`, `.review/shots4/r6-click-repo-link.png` |
| Lane 5 motion and delight | pass. One spinner in the title bar and a ring on the menu icon while a check runs. Reduced motion stops the spinner (cited from A28). Delight note: a leak row that leaves "Open now" with a short fade after a clean recheck | `.review/ledger-click6.out` (A28_reducedAnim none) |
| Lane 6 design-system drift | fail:F24 (text sizes 11, 12, 13, 14, 16, 20, 22 px; radii 5, 6, 7, 8, 10 px, 50%, 999 px), R5-1 (two headline sizes, decided by rule order) | `.review/ledger-click6.out` (M_fontSizes, M_radii, M_leadPx, M_repos_h1Px) |
| Lane 7 copy, voice, brand | fail:N7, N14, F20. The empty words are plain and in his voice: pass | `.review/ledger-probe6.out` (THIN), `.review/ledger-click6.out` (T1_againTitle), `.review/shots4/r6-ledger-empty-light-home-1280-menu.png` |
| Lane 8 landing narrative | does not fit: an app window, not a landing page | `docs/look/ledger/index.html` |
| Lane 9 3D and canvas | does not fit: no canvas or 3D scene | `docs/look/ledger/view.mjs` |
| Lane 10 access and performance | fail:R6-1, N8, N23, N21. Text contrast passes: light ink2 on the window 6.66, leak text 5.77; dark ink2 7.13, leak 7.43. Non-text: the light clear bar is 3.68. Every control has a focus ring, and the chart columns are focusable with full labels. The how-to opens on Enter and Space and closes on Escape, but focus falls to `<body>`. Four targets are 18 px tall. Accessibility-tree check: not run (this hand run has no `browser_snapshot` tool). Live regions and VoiceOver are not covered | `.review/ledger-contrast6.txt`, `.review/ledger-click6.out` (M_under24); `.review/ledger-key6.out` (*_focusAfterEscape BODY) |
| Lane 11 workflow UX | fail:N17, N14, N10. Loop: see the leak → open the how-to → act outside the app → Check again → the leak leaves the list on a clean answer. That is 1 decision and 2 clicks. A second leak takes 3 clicks: the first click on its step is dead (N17). A24 is answered here: the engine could re-run failed and stopped checks by itself and close a leak on a clean recheck, so he only reads the result | `.review/ledger-skeptic6.out`, `.review/shots4/r6-click-howto-open.png` |
| Lane 12 responsive | fail:N13, F23 (practice defaults). At 320 and 390 the page does not scroll sideways (overflow 0). At 390 the chart opens on its oldest day (scrollLeft 0 of 522, view 346) | `.review/ledger-click6.out` (P390_*, P320_*), `.review/shots4/r6-ledger-phone-full-light-home.png` |
| Lane 13 | merged into rows A1 to A30 (runbook 7.1) | `.review/ledger-report.md` |
| Lane 14 product, outcome, workflow | fail:N20, F6b, N10, N19r. (a) The outcome: he knows no watched repository leaks, and closes any that does. (b) Success is zero open and a short time to close. The age of each leak shows; the close time does not. (c) Per leak: read the step, open the how-to, act outside the app, then 1 click on Check again. (d) Ideas from outside: check one repository from its leak row; a notification on a new leak; a timeline per repository in Repositories; ⌘1 to ⌘3 for the views; "what changed since you last looked". (e) The engine could re-run failed or stopped checks and close leaks on a clean recheck. Limit: it never rewrites history or replaces a secret for him. (f) Edge cases: in A12. (g) States: in lane 3. (h) Delight: in lane 5. (i) Every datum is his to act on | `.review/shots4/r6-ledger-full-light-home-1280.png`, `.review/ledger-probe6.out` |
| Native Mac window | not run: the look is a web page, not a native window. It was checked instead against Apple HIG text read by curl (popovers, the menu bar, charts, keyboards, disclosure controls, focus and selection). Results: N17 (popovers: "Ideally, a popover doesn't cover … essential content"; "Show one popover at a time" is now met; closing "when people click or tap outside its bounds" is now met on the how-to); R5-2 (the menu panel does not close on an outside click); F22 (menu bar: "Support the keyboard shortcuts defined for the standard menu items"). Charts: met | `.review/hig6/popovers.json`, `.review/hig6/the-menu-bar.json`, `.review/hig6/charts.json`, `.review/hig6/keyboards.json`, `.review/hig6/disclosure-controls.json`, `.review/hig6/focus-and-selection.json` |
| A1 Five-second test | pass: "2 leaks are open" in the leak colour with a triangle, in the top third, and the only coloured line there | `.review/shots4/r6-ledger-full-light-home-1280.png` |
| A2 Can I rest | pass: one headline per state, and the menu icon keeps the leak triangle and count while a check runs | `.review/shots4/r6-ledger-running-dark-home-1280-menu.png` |
| A3 Is anything red | pass: the menu bar icon with its count is the one place. Engine off has its own "?" shield | `.review/shots4/r6-ledger-offline-dark-home-1280-menu.png` |
| A4 Distant read, then click in | fail:N10 (one click from a leak's repository reaches a row with no step and no action) | `.review/shots4/r6-click-repo-link.png` |
| A5 Reconcile | fail:N19r, answered in lane 2 (five numbers match; "last check" reads 1 h 27 min and 1 h 30 min for one check) | `.review/ledger-probe6.out` (LASTCHECK) |
| A6 Lying signal | fail:N21 (the hatched slot reads as an idle day unless hovered, and takes no focus) | `.review/ledger-click6.out` (M_olderFocusable null) |
| A7 Stranger explainer | pass: each column shows its count or Unknown, its outcome tag and its time. Hover and focus add scope, kinds and duration | `docs/look/ledger/view.mjs`, `.review/shots4/r6-ledger-full-light-home-1280.png` |
| A8 Trace the logic | pass: outcome tag, day and time for each check, in order. The time zone is named once | `.review/shots4/r6-ledger-full-light-home-1500.png` |
| A9 First-time visitor | pass (read-only walk): headline → Open now → how-to → repository link → marked row. "Check again" was pressed on the mock only (no engine) | `.review/ledger-click6.out` |
| A10 Expert in a hurry | fail:F22 (⌘2 does nothing; the File and View menus do nothing). Escape now closes the how-to | `.review/ledger-click6.out` (T3_cmd2_view) |
| A11 Hostile network | fail:N16 (Try again redraws the same text and shows no status). Otherwise engine off is right: one headline, the engine's sentence, one button | `.review/ledger-click6.out` (T2b_same true) |
| A12 10x and 0x | fail:F21 (a 100-character name is not cut). 0x passes (empty is one line). 10x passes (50 columns scroll) | `.review/ledger-probe6.out` (ESC/LONG, 10x), `.review/shots4/r6-ledger-empty-light-home-1280.png` |
| A13 Tab away and back | not run: static samples with a fixed clock, so nothing ages | `docs/look/shared/shell.mjs` |
| A14 Refresh | pass: state, view, menu and repo are kept in the address. An open how-to is lost (N15) | `docs/look/shared/shell.mjs` |
| A15 Double click, back, deep link | pass: `repo=` restores the marked row, and a second Check press sets the same flag | `.review/shots4/r6-ledger-full-light-repos-1280-x.png` |
| A16 Wrong order | pass: Check again is turned off during a check. Engine off has no check control. Check all now with no repository is turned off | `.review/ledger-click6.out` (T2_stepAgainDisabled), `.review/shots4/r6-ledger-offline-dark-home-1280-menu.png` |
| A17 Pre-mortem | fail:N20 (a month on, six days with no check sit in a 70 px slot beside an 876 px day, and he reads steady watching when watching had stopped) | `.review/ledger-click6.out` (M_thinSlots), `.review/shots4/r6-ledger-thin-light-home-1280-menu.png` |
| A18 Remove one | fail:N22, N5 (Rules says "None in the repositories read" five times; "Not clear yet." restates the headline) | `.review/shots4/r6-ledger-full-light-rules-1280.png`, `.review/shots4/r6-ledger-unread-light-home-1280.png` |
| A19 Cheap or expensive | pass: hairlines, the system font, one accent, quiet tags, a shadowed how-to box | `.review/shots4/r6-ledger-full-dark-home-1280-menu.png` |
| A20 Error-looking layout | pass: slots fill the chart row in thin, clear and leak | `.review/shots4/r6-ledger-clear-light-home-1280.png` |
| A21 Different concept | pass, answered in lane 14 (d) | `.review/ledger-report.md` |
| A22 Who calls whom | does not fit: the page has no system diagram | `docs/look/ledger/view.mjs` |
| A23 Code or AI | does not fit: the product has no model; every value is engine code | `docs/contract.md` |
| A24 Self-diagnosis | pass, answered in lane 11 | `.review/ledger-report.md` |
| A25 Honest to what is built | pass: every number comes from a sample through a contract field, and actions show sample answers | `docs/look/shared/data.mjs` |
| A26 Two layers, one language | does not fit: no 3D view | `docs/look/ledger/view.mjs` |
| A27 Adversarial text | pass: a planted `<img onerror>` repository name renders escaped | `.review/ledger-probe6.out` (ESC: true) |
| A28 Reduced everything | fail:N24 (in forced colours the chart bars vanish; values and tags stay). Reduced motion passes (spinner off). Print passes. With scripts off the page shows "Reading the contract samples…" (a static mock; pass) | `.review/ledger-click6.out` (A28_*), `.review/shots4/r6-media-forced.png`, `.review/shots4/r6-media-print.png`, `docs/look/ledger/index.html` |
| A29 Bar page test | does not fit: not a x tool page | `docs/look/ledger/index.html` |
| A30 Old way | fail:N17. A hand-made `details` box with hand-made dismiss rules and fixed offsets. The platform `popover="auto"` with CSS anchor positioning, or a native NSPopover, gives light dismiss, focus return and placement that avoids neighbours | `docs/look/shared/base.css` (`.howto-box`, the `td:last-child .howto-box` rule), `docs/look/shared/shell.mjs` (closeSteps) |

## Findings

Severity: blocker 0, high 0, medium 1, low 29. Lows are not skeptic-checked (runbook 10). Each low was re-measured this round.

**N17 — medium — lane 1, lane 4, lane 11, A30, TP9, TP23, HIG popovers — UX.** The leak how-to now closes on Escape and on an outside click, and only one opens at a time. But it opens below its step, anchored right (x 620 to 890, y 457 to 570 at 1280), and lies over the step of the next leak. A click on "Remove it from the files" while the first how-to is open lands inside the first box. That click is inside a `.step`, so nothing closes and row 2 does not open. A second click does nothing too. The mouse needs a dead click, a click elsewhere, then the step.
Evidence: `.review/shots4/r6-click-howto-open.png`; `.review/ledger-click6.out` (T1_box [620,457,270,113], T1_row2Hit "covered by the open how-to", T1_afterRow2Click [true,false]); `.review/ledger-skeptic6.out` (3 fresh loads, 1280 and 1500: afterFirstClickOnRow2 and afterSecondClickOnRow2 both [true,false]); source: `docs/look/shared/base.css` (`.howto-box { top: calc(100% + 4px) }` and `td:last-child .howto-box { left: auto; right: 0 }`), `docs/look/shared/shell.mjs` (`if (!e.target.closest(".step")) closeSteps(null)`). HIG: "Ideally, a popover doesn't cover the element that revealed it or any essential content people may need to see while using it." (`.review/hig6/popovers.json`).
Fix: open the box to the leading side of its step, level with its own row: `td:last-child .howto-box { top: -10px; right: calc(100% + 12px); left: auto; }`. It then covers only the Found and Age text of its own row, never another step. Also close an open step on a pointerdown on any other `.step summary`, and let that click through. In the native build: an NSPopover with `.transient` behaviour and `preferredEdge: .minX`.
Skeptic: reproduced 3 of 3 on fresh loads at two widths, with real mouse events. Not a fixture, and not a forced state (the full sample has 2 open leaks). No ruling makes it intended: TP9 puts the popover at the action, not over the next one. Overlap is a layout check, capped at medium. Medium.

**N19r — low (was medium N19) — lane 2, A5, TP5 — PRODUCT.** One check has two "Last check" ages: Home and the panel say "1 h 27 min ago" (report `finished_at` 08:03Z), and Repositories says "1 h 30 min ago" (`last_check` 08:00Z). Each is now exact and true to its own stamp, so it is no longer a wrong-looking number. It is still two values under one label.
Evidence: `.review/ledger-probe6.out` (LASTCHECK home and repos); `.review/shots4/r6-ledger-full-light-home-1280.png`, `.review/shots4/r6-ledger-full-light-repos-1280.png`.
Fix: in Repositories, print "In the last check" for a row whose `last_check` falls inside the last report's run, with the clock time on hover. Print an age only for rows checked earlier.

**R6-1 — low (new) — lane 10, lane 4 — UX.** Escape pressed while focus is inside the how-to (on its "Check again") closes the box, and focus falls to `<body>`. A keyboard user loses their place and has to Tab again from the top.
Evidence: `.review/ledger-key6.out` (enter_focusInBox "Check again" → enter_focusAfterEscape "BODY", and the same for Space); `docs/look/shared/shell.mjs` (keydown sets `open = false` and moves no focus).
Fix: in the Escape handler, if `document.activeElement` is inside the details being closed, focus its `summary` after closing. `popover="auto"` does this by itself.

**R6-2 — low (new) — lane 2, DN11 — UI.** `fmtAge` now rounds down to whole days at 24 h and more, so a leak open 47 h 54 min reads "Open 1 d", nearly a day short. DN11 asks for both units ("1 d 23 h") and hours over days.
Evidence: `.review/ledger-probe6.out` (AGES 2874min=>"1 d", 1434min=>"23 h"); `docs/look/shared/data.mjs` (`fmtAge`, `Math.floor(ms / DAY)`).
Fix: under 7 days show "<d> d <h> h" (drop "0 h"). From 7 days, whole days.

**R5-1 — low — lane 1, lane 6, TP22 — UI.** The Home answer headline is 22 px, but the Repositories and Rules titles are 24 px. `.lead.plain { font-size: 24px }` outranks the later `.lead { font-size: 22px }` by selector weight.
Evidence: `.review/ledger-click6.out` (M_leadPx 22px, M_repos_h1Px 24px, M_rules_h1Px 24px, M_statPx 20px); `docs/look/ledger/style.css` (lines 7 and 60).
Fix: one size for all three views (drop the size on `.lead.plain`), and stat numbers at most 18 px.

**R5-2 — low — lane 4, HIG popovers — UX.** The menu bar panel stays open when the window behind it is clicked.
Evidence: `.review/ledger-click6.out` (T5_outsideClickCloses false); `docs/look/shared/shell.mjs` (no outside-click rule for `ui.menu`).
Fix: close the panel on a pointerdown outside `.popover` and `.mb-item`.

**N20 — low — lane 14, A17, DN24 — PRODUCT.** Idle days fold into one slot of 70 px, beside check days of 178 to 876 px.
Evidence: `.review/ledger-click6.out` (M_thinSlots "Dec 13 to Dec 18:70", "Dec 19:876"); `.review/shots4/r6-ledger-thin-light-home-1280-menu.png`.
Fix: make a folded slot as wide as its day count (24 px per day, capped at one check slot) and print "6 days, no check" in it.

**N21 — low — A6, DN20, lane 10 — UI.** The hatched slot says "Older checks are not loaded" only in a hover title, and it has no tabindex.
Evidence: `.review/ledger-click6.out` (M_olderFocusable null); `docs/look/ledger/view.mjs` (slot markup).
Fix: print "not loaded" under the dates in the slot, and add `tabindex="0"`.

**F6b — low — lane 14, DN20 — PRODUCT.** The scope of each check (all repositories, one repository, before a push) shows only on hover.
Evidence: `.review/ledger-probe6.out` (CHART: one_repository, push_screen); `.review/shots4/r6-ledger-full-light-home-1280.png`.
Fix: a short line under the time ("all", "1 repo", "push") from `runs[].scope`.

**R2-F4 — low — DN24 — UI.** The coverage line shows only when the page is cut, and then says "the latest are shown" without how many.
Evidence: `.review/ledger-click6.out` (M_coverLine, M_clearCover false).
Fix: always print "<n> of <total> checks on record are shown".

**N13 — low (practice default) — lane 12 — UI.** At 390 the chart opens on its oldest day, and the Dec 20 leak bar is off the edge.
Evidence: `.review/ledger-click6.out` (P390_barsScroll left 0, width 522, view 346); `.review/shots4/r6-ledger-phone-full-light-home.png`.
Fix: set `.bars` scrollLeft to its end after each draw.

**N14 — low — lane 7, lane 11 — WORKFLOW.** "Check again" in one leak's how-to starts a check of every repository.
Evidence: `.review/ledger-click6.out` (T1_againTitle "Checking 0 of 5 Stop").
Fix: label it "Check all again" until the engine can start `one_repository`.

**N15 — low — lane 4, TP23 — UX.** Any redraw (Check again, theme, menu) closes an open how-to.
Evidence: `.review/ledger-click6.out` (T1_afterAgain_open 0); `docs/look/shared/shell.mjs` (`root.innerHTML = …`).
Fix: keep the open step in `ui`, and draw it open again.

**N16 — low — lane 3, A11 — UX.** "Try again" in engine off redraws the same text, with no sign that it asked.
Evidence: `.review/ledger-click6.out` (T2b_same true).
Fix: show "Asking the engine…" with `role=status` in place of the button while the reload runs.

**N18 — low — lane 3, lane 2 — UX.** With no repository watched, the menu panel says "Last check 1 h 27 min ago" and shows a turned-off "Check all now" with no reason.
Evidence: `.review/shots4/r6-ledger-empty-light-home-1280-menu.png`; `.review/ledger-probe6.out` (EMPTY panel; report total 0).
Fix: apply the `repositories_total === 0` rule in `lastCheckAgo`, and show "Put the pre-push hook in a repository" in place of the turned-off button.

**N22 — low — MA03, DN17, A18 — UI.** Rules prints "None in the repositories read" on 5 of 7 rows.
Evidence: `.review/shots4/r6-ledger-full-light-rules-1280.png`; `.review/ledger-click6.out` (M_noneCount 5).
Fix: say once in the lede "Counts are for the repositories read", and leave the count of a rule with nothing found empty.

**N23 — low — lane 10 — UX.** The menu panel (`role=dialog`) opens without moving focus into it.
Evidence: `.review/ledger-click6.out` (T5_focusInPanel false).
Fix: focus the panel's first control when it opens.

**N24 — low — A28 — UI.** In forced colours the chart bars vanish; values and tags stay.
Evidence: `.review/shots4/r6-media-forced.png`; `.review/ledger-click6.out` (A28_forcedBar rgb(0, 0, 0)).
Fix: `@media (forced-colors: active) { .bar { forced-color-adjust: none; background: CanvasText; } }`.

**N4 — low — lane 1, MA03 — UI.** Engine off says the fact twice: "Engine not running" and "The check engine does not answer."
Evidence: `.review/shots4/r6-ledger-offline-dark-home-1280-menu.png`.
Fix: keep the headline and print only "Try again in a minute." under it.

**N5 — low — MA03 — UI.** In "One not read", "Not clear yet." restates the headline.
Evidence: `.review/shots4/r6-ledger-unread-light-home-1280.png`; `docs/look/ledger/view.mjs` (`partialNote`).
Fix: drop "Not clear yet."

**N10 — low — lane 4, A4 — WORKFLOW.** The marked repository row shows its finds, but no step, age or "Check again".
Evidence: `.review/shots4/r6-click-repo-link.png`; `.review/ledger-click6.out` (T3_selHasAction false).
Fix: under the marked row, list its open leaks with their step and "Check again" (`openLeaksOf`).

**F16 — low — DN17 — UI.** A repository that was not checked, or cannot be read, says its state three times (tag, Last check, Finds).
Evidence: `.review/shots4/r6-ledger-full-light-repos-1280.png`.
Fix: leave Last check and Finds empty for those rows.

**F20 — low — DN24 — UI.** Rules ("3 found") and Repositories ("Finds") name no period.
Evidence: `.review/shots4/r6-ledger-full-light-rules-1280.png`.
Fix: "In Dec 13 to Dec 20" under each title.

**F21 — low — A12 — UI.** A 100-character repository name is not cut.
Evidence: `.review/ledger-probe6.out` (LONG name rendered in full: true).
Fix: a max-width with an ellipsis on `.link` and on the name cell, with the full name on hover and focus.

**F22 — low — HIG — UI.** HIG gives menu commands their shortcuts. Only Escape is bound, and ⌘2 does nothing.
Evidence: `.review/ledger-click6.out` (T3_cmd2_view "Rules"); `.review/hig6/the-menu-bar.json`.
Fix: View > Home, Repositories, Rules on ⌘1 to ⌘3, and Check All Now on ⌘R.

**F23 — low (practice default) — lane 12 — UI.** At 390 the Age column of Open now is hidden.
Evidence: `.review/ledger-click6.out` (P390_ageHidden none); `.review/shots4/r6-ledger-phone-full-light-home.png`.
Fix: keep Age, hide Found.

**F24 — low — lane 6 — UI.** Text sizes are 11, 12, 13, 14, 16, 20 and 22 px; radii are 5, 6, 7, 8 and 10 px, 50% and 999 px.
Evidence: `.review/ledger-click6.out` (M_fontSizes, M_radii).
Fix: 4 sizes (22, 15, 13, 11) and 2 radii (6, 12).

**N7 — low — lane 7 — UI.** The thin state reads "1 repositories watched", "1 checks in this range", "1 of 1 repositories checked".
Evidence: `.review/ledger-probe6.out` (THIN); `.review/shots4/r6-ledger-thin-light-home-1280-menu.png`.
Fix: use the singular word when the value is 1.

**N8 — low — lane 10 — UI.** Repository links and step summaries are 18 px tall, under the 24 px floor.
Evidence: `.review/ledger-click6.out` (M_under24: 4 controls at 18 px).
Fix: `min-height: 24px; display: inline-flex; align-items: center` on `.link` and `.step summary`.

**N9 — low (forced data) — lane 3 — UX.** A `leaking_now.state` the app does not know shows "Checking now" and then "Check all now writes the first record.", which is true only for `no_record`.
Evidence: `.review/ledger-probe6.out` (NEW_LEAK_STATE); `docs/look/ledger/view.mjs` (`home`).
Fix: print that line only when the reason is `no_record`.

## Directions (P5, text only)

1. **Inbox first** (recommended): Open now on top. Each leak's how-to is a light-dismiss popover beside its step, never over the row below. A leak leaves the list on a clean recheck. History sits below as the day strip, with folded gaps sized by their day count and labelled.
2. **Time spine done right**: keep the day axis. Put the scope of each check under its mark, label unloaded days on their face, open the chart scrolled to today, and show one "last check" everywhere.
3. **Let the engine decide**: the engine re-runs failed and stopped checks and closes leaks on a clean recheck. The menu bar panel is the page; the window is for history.

KEEP:
- answer-first order
- full state idle
- the leak triangle and count in the menu bar during a check
- honest Unknown, with the outcome tag on the face
- one "Try again" in engine off
- "Check again" turned off while a check runs
- a drawn chevron, and a how-to that moves nothing
- the how-to's new Escape and outside-click dismiss, one at a time
- exact ages under 3 h
- kinds as one quiet tag line
- hatched unloaded days
- tags with a shape and a word
- menu panel rows that open the repository
- the plain empty-state words

COUNTS blocker=0 high=0 medium=1 low=29 unanswered=0
