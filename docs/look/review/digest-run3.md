Gate: FAIL
Counts: blocker 0, high 1, medium 10, unanswered 0

# Digest, review run 3

Run: FULL, read only, by a reviewer who did not draw this direction. Made with the design battery, phases P0 to P7, after commit c3a49d7 (the run 2 fixes). No file was changed except this report.

Evidence: the pictures in `.review/r10/digest-*.png` (52 files: 9 states, 3 views, menu panel, light and dark, desktop `d` and phone `m`), plus one scripted browser pass on the served page (http://localhost:8123/docs/look/digest/index.html). That pass wrote its files outside the repository, in `/tmp/rev3-digest/` (`measure.json`, `probe.log`, and shots of the states the picture set does not hold: `d-offline-light.png`, `d-norecord-light.png`, `menu-unread.png`, `menu-offline.png`, `m320-full.png`, `d-forced-colors.png`, `d-full-step-open.png`, `d-full-repo-click.png`, `d-after-check.png`, `d-after-stop.png`). The source of truth for numbers is `contract/samples`. `node --test test/look.test.mjs`: 26 pass, 0 fail (it does not catch finding H1).

Findings by level: VISUAL 3, UI 4, UX 2, WORKFLOW 0, PRODUCT 2.

## Job of the page (P0)

Tell the person at a glance whether a watched repository has an open leak, and what to do next. Source: `docs/look/README.md` and the contract fields the page reads (`status.leaking_now`, `status.open_leaks[].next_step`). The Digest idea ("the app reads like a log book") comes from a code comment in `digest/view.mjs` only, so it is unconfirmed. Both readings were tested: the work reading (act on a leak) and the progress reading (see what the checks did).

## Run table

| Step | Lane or question | Result | File that shows it |
|---|---|---|---|
| P0 | Intake: surface (status page plus tool window and menu bar panel), job, states, page list | pass | `docs/look/README.md`, `docs/look/digest/view.mjs` |
| P1 | Capture: 9 states x 3 views x 2 themes x 2 widths, plus offline, menu panel in 4 states, 320 px, keyboard, forced colours, print | pass | `.review/r10/digest-*.png`, `/tmp/rev3-digest/measure.json` |
| P2 | Lane 1, taste and defaults | finding M1, M6 | `digest-d-leak-home-light.png`, `digest-d-thin-home-light.png` |
| P2 | Lane 2, information and data truth (answers A5) | finding H1, M3 | `digest-d-clear-home-light.png`, `digest-d-full-repos-light.png` |
| P2 | Lane 3, states and state machines | finding M2; the other 8 states render, Check all now goes to "Checking 0 of 5" and Stop goes to "Stopped" | `digest-d-unread-home-light.png`, `/tmp/rev3-digest/d-after-stop.png` |
| P2 | Lane 4, interaction and transitions | pass: a repository name opens Repositories with that row marked; a next step opens its how-to in place | `/tmp/rev3-digest/d-full-repo-click.png`, `d-full-step-open.png` |
| P2 | Lane 5, motion and delight | pass: one motion (the running spinner); it stops under reduced motion (animation "none") | `digest-d-running-home-light.png`, `measure.json` key `reduced` |
| P2 | Lane 6, design-system drift | pass, one low: title bar is 48 px in Full and Check runs, 53 px in the other 7 states | `measure.json` key `titlebarH` |
| P2 | Lane 7, copy, voice, brand | finding M4, M7 | `digest-d-full-repos-light.png`, `digest-d-leak-repos-light.png`, `digest-d-full-home-light.png` |
| P2 | Lane 8, landing narrative | does not fit: an app window, not a landing page | - |
| P2 | Lane 9, 3D and canvas | does not fit: no canvas or 3D scene | - |
| P2 | Lane 10, access and performance | finding M8, M9. Pass: text contrast (no text in the window under 4.5:1 in any of 18 state and theme loads), keyboard (every control reached by Tab, 2 px focus outline), 200 percent text at 640 px (no side scroll). The screen reader part is the accessibility-tree check (headings and landmarks read from the DOM); it does not cover live-region announcements or how VoiceOver speaks a role | `measure.json` keys `low`, `tabs`, `h`, `targets`, `zoom` |
| P2 | Lane 11, workflow UX (answers A24) | pass: each open leak has one named next step and Check again; no queue to drain | `digest-d-full-home-light.png` |
| P2 | Lane 12, responsive (practice defaults) | finding M10; 390 px pass | `/tmp/rev3-digest/m320-full.png`, `digest-m-full-home-light.png` |
| P2 | Lane 14, product, outcome and workflow (answers A21) | finding M1, M5 | `digest-d-leak-home-light.png`, `docs/look/ledger/view.mjs` |
| P3 | Judge | pass: findings below, each with a rule, picture and measure | this file |
| P4 | Skeptic: fresh load, re-derive numbers by a second path | pass: H1 reproduced on a fresh load of each state and by reading the sample JSON directly; five numbers re-derived (12 checks, 5 leaks found, 5 repositories, 2 open, Rules 3 + 2 = 5 found); all match the samples | `measure.json`, `contract/samples/status/*.json`, `contract/samples/runs/*.json` |
| P5 | Improve | not run: the reviewer is read only | - |
| P6 | Verify | not run: no fix was made | - |
| P7 | Report | pass | this file |
| Lane | Native Mac window (Apple Human Interface Guidelines) | not run: the design battery has no runbook lane for it. Notes by eye only: segmented control for the three views and a menu bar extra with a popover are the platform way; a filled accent button and a coloured status pill inside the toolbar are not how Mac toolbars usually look; the window has no title; the menu bar mark is monochrome with a count, which fits | `digest-d-full-home-light.png`, `digest-d-menu-dark.png` |
| A1 | Five-second test | pass: "2 leaks are open now." and the leak rows say what the page is for | `digest-d-full-home-light.png` |
| A2 | Can I rest | finding M2: in One not read the biggest line says "No leak is open." | `digest-d-unread-home-light.png` |
| A3 | Is anything red | pass: open leaks sit in one list under the headline; the menu panel lists the same ones | `digest-d-menu-dark.png` |
| A4 | Distant read, then click in | pass: the headline reads from far; one click on a name reaches that repository | `/tmp/rev3-digest/d-full-repo-click.png` |
| A5 | Reconcile | finding H1, M3 (answered in lane 2) | `digest-d-clear-home-light.png`, `digest-d-full-repos-light.png` |
| A6 | Lying signal | finding M2: the headline and the pill disagree in One not read | `digest-d-unread-home-light.png` |
| A7 | Stranger explainer | pass: every figure has words under it; each log line is a sentence | `digest-d-full-home-light.png` |
| A8 | Trace the logic | does not fit: the page shows results, it makes no decision a person must follow | - |
| A9 | First-time visitor | pass for the read part (tabs, name link, how-to disclosure); write steps not run: write | `d-full-step-open.png` |
| A10 | Expert in a hurry | pass: Tab reaches every control; Check all now is the one bulk action and stays visible | `measure.json` key `tabs` |
| A11 | Hostile network | pass: Engine off shows one plain sentence and Try again | `/tmp/rev3-digest/d-offline-light.png` |
| A12 | 10x and 0x | 0x pass (Empty, No record); long text: finding M10 (nowrap rows overflow at 320 px); 10x not run: no sample has more than 12 checks | `digest-d-empty-home-dark.png`, `m320-full.png` |
| A13 | Tab away and back | not run: the samples have a fixed clock, so age on return cannot be shown | - |
| A14 | Refresh | pass for the read part: view, state and selected repository live in the address and come back on reload; write part not run: write | `measure.json` key `afterRepoClick` |
| A15 | Double click, back, deep link | pass for deep link (the address restores view and row); double fire not run: write | `measure.json` key `afterRepoClick` |
| A16 | Wrong order | not run: write | - |
| A17 | Pre-mortem | finding H1: a reader trusts "All 2 checks" as the whole history while 9 ran | `digest-d-clear-home-light.png` |
| A18 | Remove one | finding M5: the chart draws the same checks the log already says in words | `digest-d-leak-home-light.png` |
| A19 | Cheap or expensive | pass: edges, type and colours read as a native app in both themes | `digest-d-full-home-dark.png` |
| A20 | Error-looking layout | finding M6 | `digest-d-thin-home-light.png`, `digest-d-full-repos-light.png` |
| A21 | Different concept | finding M1 (answered in lane 14) | `digest-d-leak-home-light.png` |
| A22 | Who calls whom | does not fit: not a system diagram | - |
| A23 | Code or AI | does not fit: no model on this page | - |
| A24 | Self-diagnosis | pass (answered in lane 11): each leak carries its own next step from the engine | `digest-d-full-home-light.png` |
| A25 | Honest to what is built | pass: only sample fields are drawn; Check all now and Stop show the sample answers | `d-after-check.png`, `d-after-stop.png` |
| A26 | Two layers, one language | does not fit: no flat and 3D pair (the window and menu panel disagreement is M2) | - |
| A27 | Adversarial text | pass for the read part: every sample string goes through `esc()` in `digest/view.mjs`; write part not run: write | `docs/look/digest/view.mjs` |
| A28 | Reduced everything | reduced motion pass; forced colours: one low (names lose their link look, window edge disappears); scripts off: one low (the page says "Reading the contract samples..." forever); print not run: a PDF was made but no reader was at hand to check it | `/tmp/rev3-digest/d-forced-colors.png`, `docs/look/digest/index.html` |
| A29 | Bar page test | does not fit: not a tool page of the internal suite | - |
| A30 | Old way | pass: the how-to is a native disclosure, the views are a segmented control | `d-full-step-open.png` |

## Run 2 findings, checked

| Run 2 finding | Now | Target | Result |
|---|---|---|---|
| H1 layout is the Ledger concept again | Same spine: headline, open leaks, figures, log by day, chart. Only the order of chart and log changed | A structure a Ledger user would not know | not fixed, now M1 |
| H2 numbers do not reconcile on Home | Full: fixed ("The latest 5 of 12 checks. The figures above count all of them."). All clear, One not read, Leak open: the note says "All 2 checks." beside "9 checks run", and "All 1 checks." beside "3 checks run" | The note agrees with the figures in every state | partly fixed, now H1 |
| M1 duplicated sentences on Repositories | "Not checked yet" no longer repeats; "Cannot read. Cannot read." still does | One statement per row | partly fixed, now M4 |
| M2 empty space and a collapsed chart | Short chart is 90 px, still about 65 px empty above zero-height bars; right 320 px of the 1080 px window still empty in every state | No error-looking empty band | partly fixed, now M6 |
| M3 headline and figures nearly touch | 18 px gap in every state | Same rhythm in every state | fixed |
| M4 phone figures | Three columns at 390 px; "open 10 min" no longer breaks | Figures even at phone width | fixed at 390 px; the nowrap rule now overflows at 320 px, M10 |
| Low: title bar height shifts | 48 px in Full and Check runs, 53 px in the other states | One height | not fixed, low |
| Low: Full clips mid-row with no cue | "Times in EST." cut at the window bottom | A scroll cue | not fixed, low |

## Findings

### H1 high: the chart note says "All" while the figures count more checks
Rule: lane 2, every number reconciles (A5, A17). Level UI. Confidence measured.
Pictures: `digest-d-clear-home-light.png`, `digest-d-unread-home-light.png`, `digest-d-leak-home-light.png`, `digest-m-leak-home-dark.png`.
Observation: All clear and One not read show "9 checks run" and, under the chart, "All 2 checks."; Leak open shows "3 checks run" and "All 1 checks." The note is built from `runs.page.total` only and never compared with `status.totals.runs`. The samples disagree: `status/all-clear.json` runs 9 against `runs/all-clear.json` page.total 2; `status/leak-open.json` runs 3 against `runs/leak-open.json` page.total 1. That sample fault is not in the README list of known faults, and the look test passes over it.
Probe: load `?state=clear&view=home`, read `.rc-note` text; expect a sentence that does not say "All" when it differs from the first figure.
Fix: when the drawn count is below `status.totals.runs`, say "The latest 2 checks. The figures above count 9."; add the sample fault to the README; make the look test fail when the note and the figure disagree. Also fix "All 1 checks." (plural). Class A for the words, class B for the test.

### M1 medium: the layout is still the Ledger concept
Rule: A21 and lane 14 (d). Level PRODUCT. Confidence judged. Graded medium because the battery caps a concept finding at medium; run 2 called it high.
Pictures: `digest-d-leak-home-light.png` against `docs/look/ledger/view.mjs`.
Observation: one headline sentence, the open leaks, then a time record of the checks (log by day and a bar chart of finds per check). Ledger is the same spine. Run 3 only moved the chart under the log. The window header (tabs, pill, Check all now) is the same code in Digest, Ledger and Roster.
Fix: give Digest one idea of its own. Two options: (a) the day sentences are the page, each day one short paragraph with its finds inline, and no chart; (b) drop Digest and keep Ledger. Outside ideas a best-in-class tool of this kind has and this page does not: mark a leak as handled with an undo window, a notice when a new leak appears, the file and line behind each find, a filter by repository, a quiet weekly summary. Class C.

### M2 medium: One not read says "No leak is open." as its headline
Rule: A2 and A6, the "can I rest" answer must be true. Level UX. Confidence measured.
Pictures: `digest-d-unread-home-light.png`, `/tmp/rev3-digest/menu-unread.png`.
Observation: the pill says "Not every repository read" and the menu panel says "Nothing open, but not every repository was read", but the window headline, the largest text, says only "No leak is open." The words for this state exist (`sayHeadline`, tone partial) and Digest does not use them.
Fix: use the partial sentence as the headline in this state, with the unread repository named under it. Class A.

### M3 medium: two ages for the same last check
Rule: one source per number (lane 2, A5). Level UI. Confidence measured.
Pictures: `digest-d-full-repos-light.png` ("Last checked 1 h 30 min ago") against `digest-d-full-home-light.png` and `digest-d-menu-dark.png` ("Last check 1 h 27 min ago").
Observation: Repositories uses `repositories[].last_check.value` (start, 08:00 UTC); Home and the menu use `report.finished_at` (08:03 UTC). The shared code says the finish time is the one source.
Fix: use one anchor on every view, or word them apart ("started", "finished"). Class A.

### M4 medium: "Cannot read. Cannot read." on Repositories
Rule: a value never repeats its label (lane 1, F19). Level VISUAL. Confidence measured.
Pictures: `digest-d-full-repos-light.png`, `digest-m-full-repos-light.png`.
Observation: the tag says "Cannot read" and the text says it twice more. Run 2 M1 fixed only the "Not checked yet" row.
Fix: skip the last-check and finds clauses when the state is `unreadable`, as already done for `not_checked`. Class A.

### M5 medium: the chart repeats the log and sits below the fold
Rule: A18 remove one; answer first. Level UX. Confidence measured.
Pictures: `digest-d-full-home-light.png`, `digest-d-running-home-light.png`, `digest-d-leak-home-light.png`.
Observation: the same checks are drawn twice, once as sentences and once as bars. In Full and Check runs the chart top is at 862 px and the window bottom at 861 px, so the history chart is not seen without scrolling. In Leak open and All clear it is one or two columns in a 696 px plot.
Fix: keep one record of the checks. If the chart stays, show it only when there are more checks than the log shows, and put the finds count beside each day heading instead. Class C (it touches the owner's history-chart ask).

### M6 medium: empty areas read as a mistake
Rule: A20 error-looking layout. Level VISUAL. Confidence measured.
Pictures: `digest-d-thin-home-light.png`, `digest-d-clear-home-light.png`, `digest-d-full-repos-light.png`, `digest-d-full-rules-light.png`.
Observation: content stops at 760 px in a 1080 px window, so the right 320 px is blank in every state and view. The short chart is 90 px high with zero-height bars at its foot, about 65 px of nothing above them. Repositories and Rules leave about 300 px blank under a short list.
Fix: size the window to the content, or let the column use the width; in a chart with no finds, show one line of words instead of an empty plot. Class B.

### M7 medium: copy errors
Rule: lane 7, plain correct sentences. Level VISUAL. Confidence measured.
Pictures: `digest-d-full-home-light.png`, `digest-d-leak-repos-light.png`, `digest-d-leak-home-light.png`, `digest-d-thin-home-light.png`.
Observation: "The check of before a push failed" (scope word put into a sentence that does not fit it); "1 finds." on Repositories; "All 1 checks."; "took 3 min 0 s"; the pill says "No leaks open" and the headline says "No leak is open."; the figure label "leaks found in all checks" runs to two lines on a phone.
Fix: "The check before a push failed"; singular "find"; "took 3 min"; one wording for the clear state; a shorter label such as "leaks found". Class A.

### M8 medium: click targets under 24 px
Rule: lane 10, targets at least 24 px. Level UI. Confidence measured.
Pictures: `digest-d-full-home-light.png`; `measure.json` key `targets`.
Observation: the repository names in the open-leak rows are 18 px high; the next-step disclosures ("Replace the secret", "Remove it from the files") are 18 px high; the menu bar item is 22 px.
Fix: pad each to at least 24 px high (44 px at phone width). Class A.

### M9 medium: Home has no page heading
Rule: lane 10, headings in reading order. Level UI. Confidence measured.
Pictures: `digest-d-full-home-light.png`; `measure.json` key `h`.
Observation: the headline is a paragraph; the first heading on Home is an h3, "Dec 20". Repositories and Rules use h2. A screen reader user reaches the day log before the answer.
Fix: make the headline the h1 (or h2 to match the other views) and the days h3 under a "Checks" heading. Class A.

### M10 medium: at 320 px width, rows and the newest chart column pass the window edge
Rule: lane 12, nothing past the edge at 320 px. Practice default, not the owner's ruling. Level VISUAL. Confidence measured.
Pictures: `/tmp/rev3-digest/m320-full.png`; `measure.json` key `w320-home`.
Observation: the run 3 rule `.ol-w { white-space: nowrap }` makes "Key or token, open 1 d" push the open-leak row and its chevron past the right edge; the newest chart column (the 2 finds of Dec 20) is past the edge too. At 390 px it fits.
Fix: let the kind text wrap and keep only the age unbroken; let the chart scroll or shrink its columns. Class A.

### Low (not counted)
- Title bar is 48 px in Full and Check runs and 53 px in the other states, so the tabs move when the state changes (`measure.json` key `titlebarH`).
- Full clips "Times in EST." at the window bottom with no scroll cue (`digest-d-full-home-light.png`).
- Rules: "Your private list is in use." sits 18 px above item 1 while the items are 33 px apart (`digest-d-full-rules-light.png`).
- Phone figures: "checks run" sits lower than the two-line labels beside it (`digest-m-full-home-light.png`).
- Forced colours: the repository names lose their link look and the window edge and traffic lights disappear (`/tmp/rev3-digest/d-forced-colors.png`).
- Scripts off: the page shows "Reading the contract samples..." with no end (`docs/look/digest/index.html`).
- Sample faults, not faults of the look, not in the README list: `report/full` says 5 of 5 repositories checked while `repositories/full` says sample-kit is not checked yet; the run total disagreement under H1.

## What works, keep
- One plain sentence answers the question first, in large type, in every state.
- Each open leak has its own next step that opens a short how-to in place, and a Check again.
- Every figure has words under it; every log line is a full sentence with its time.
- Engine off, Empty and No record each say one thing and the one action to take.
- Light and dark both hold contrast; the menu bar mark changes shape, not only colour.
- The address keeps the view and the selected repository.

## Does Digest resemble the earlier rounds?
- Ledger: yes, strongly. Same spine (one sentence, the open leaks, a time record of the checks, then a chart of finds per check), same window header. Digest swaps outcome tags for sentences, adds the figures row and moves the chart under the log.
- Gauge: in part. The row of three big figures over their words is the Gauge totals row in another place.
- Roster: no. Digest has no sidebar and no page per repository; its Repositories tab is the plain list every direction shares.

## Notes on the run
- The cheap decision lane was not called; every class and severity call is the reviewer's own judgment.
- No helper was started; one reviewer ran all lanes in one session.
- Phone rules are practice defaults.

Counts: blocker 0, high 1, medium 10, unanswered 0
