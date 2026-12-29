Gate: FAIL (1 high, 2 medium open)
Report: Grid direction of the Spillproof look (docs/look/grid), REVIEW, FULL run P0 to P7 by an independent reviewer after the round 10 changes, finished 4:45 PM ET, Dec 29, 2026. Process: the design runbook.

Done: every state (9, with Engine off) x view (3) x width (1280, 390) x theme (light, dark): 108 screens, 0 console errors, 0 page overflow. Flows: Check all now, Stop, double click, menu bar panel (4 states x 2 widths), Open Spillproof from the panel, Escape on the panel, keyboard walk, Escape on an open how-to, repository link focus, failed read and Try again, slow read, reduced motion, forced colours, reload, back, hostile name, 200 percent root text. Numbers re-derived from contract/samples. node --test test/look.test.mjs: 14 of 14 pass.
Result: of the 7 run 9 findings at medium or worse, 4 are fixed (F2, F3, F6, F7), 1 is fixed on Home only (F1, still cut in Repositories), 2 are not fixed (F4: the new counts row draws at the very bottom of Home; F5: history cards unchanged). No new high or blocker.
Needs you: nothing. Every finding is a builder fix.
Decision helper: 0 calls; every determination is the reviewer's own judgment. One session, one headless browser, one page at a time, closed at the end.
Pictures and logs: .review/grid-run10/ (not committed): sweep.json, sweep.log, flows.json, extra.log, skeptic.log, contrast.log, quick-full.log, look-test.log, 211 pictures named state-view-width-theme(.png, -tall.png), flow-*.png, counts-*.png.

## P0 intake card

1. Surface: dashboard or status page plus tool page (a drawn mock of a native Mac window and a menu bar panel). Lanes are the union of both.
2. Job (from the task brief and docs/look/README.md): show first whether a leak is open and what to do next; show what Spillproof watches, how many checks ran, how many found something, how many repositories, the state of each leak; a home with history, a repository view, a rules view. Grid's idea: coverage is the spine. Source named: CONFIRMED.
3. Who: the owner of the repositories, from the menu bar, then the window when something is open.
4. Can I rest (Full, 1280): yes in 5 s. "2 leaks are open" in red at top 166 px; To do with each next step in the first view.
5. System: shared tokens in docs/look/shared/base.css, one focus ring.
6. Pages: one page, three views, menu=1 panel, nine sample states.
7. Safety: local static server on 127.0.0.1:8700, every non-GET request blocked by the script, sample data only.
8. Round 10 diff read first: grid/style.css (+11 lines), grid/view.mjs (counts row, engine-off rules word), shared/shell.mjs (Escape focus, scroll on phone).

## Run table

### Phases

| Phase | Result | Evidence |
|---|---|---|
| P0 intake | pass | this card |
| P1 capture | pass: 108 screens reached, 0 console errors, scrollWidth equals width on all 108 | sweep.json, sweep.log |
| P2 lanes | pass (ran; findings below) | lane rows below |
| P3 judge | pass: 3 open findings at medium or worse, 9 low carried from run 9, 4 run 9 findings closed | this report |
| P4 skeptic | pass: N1 re-measured in light and in a second load (right edge 1264 both times); N2 re-measured on all 24 home screens with data in both themes (counts always below the history); N3 re-measured at 1280 and 390 (cards 251x107 and 346x107) | skeptic.log, flows.json, extra.log |
| P5 improve | three directions in text: done (below). Prototype: not run, edits under docs/look are not allowed in this review | this report |
| P6 verify | pass for the round 10 fixes: each run 9 finding re-probed on the served page (table "Run 9 findings") | flows.json, extra.log |
| P7 report | pass | this file |

### Quick battery

| Row | Result | Evidence |
|---|---|---|
| QB01 layout | pass by the sweep (0 overflow at 1280 and 390 on 108 screens); the battery probe itself crashed with a tool refusal: not run by the probe | sweep.json, quick-full.log |
| QB02 numbers equal source | pass by hand (table below); probe not run (no source flag) | this report |
| QB03 page hygiene | pass: 0 console errors on 108 loads | sweep.json |
| QB04 failed load never hangs | pass: "Spillproof could not read its data. It draws nothing it cannot read." with Try again; Try again recovers | flow-failed-read-1280.png, flows.json fail.* |
| QB05 links and tabs | pass: view buttons, repository links and Open Spillproof reach their view | flows.json link.todo.view, menu.openApp |
| QB06 phantom hover | not run: no pick hook, no empty tip, nothing could fail | quick-full.log |
| QB07 own character | pass | full-home-1280-light.png |
| QB08 glance answer | finding N2 | counts-full-1280.png |
| QB09 hero shows the thing | pass: unknown columns are now no wider than read columns | sweep.json ths |
| QB10 state named, loading | pass: "Reading the contract samples..." while slow | flow-slow-read-1280.png |
| QB11 status without colour | pass: shapes on every state, kept in forced colours | flow-forced-colors-1280.png |
| QB12 copy | low (F14 carried) | full-home-1280-light-tall.png |
| QB13 title visible | pass | quick-full.log |
| QB14 fact once | low (F15 carried: sample-site 4 times, sample-api 3) | quick-full.log |
| QB15 equal heights | pass after review: to-do rows and grid rows hold different text by design | quick-full.log |
| QB16 one left edge | pass after review: the hits are row insets and history columns | quick-full.log |
| QB17 design match | not run: no live exemplar for an app not yet built | quick-full.log |

### Lanes

| Lane | Result | Evidence |
|---|---|---|
| 1 taste and defaults | pass: words on controls, loop action visible, no gradient or glow, shared tag style | full-home-1280-light.png |
| 2 information, data truth | finding N2 (medium); numbers all match (below) | counts-full-1280.png, extra.log |
| 3 states | pass: nine states named; Engine off Rules now says "Unknown, the engine is not running" | offline-rules-1280-light.png, flows.json offline.rules |
| 4 interaction | finding N1 (high); To do how-to now opens in its row and does not cover the next step | flow-howto-full-repos-1280.png, flow-howto-full-home-1280.png |
| 5 motion | pass: spinner only, none under reduced motion | flows.json rm.anim, motion.anim |
| 6 design-system drift | finding N3 (a code comment says a rule exists that does not) | grid/style.css, extra.log beads |
| 7 copy, voice | low (F14) | sweep text |
| 8 landing narrative | does not fit: not a landing page | none |
| 9 3D and canvas | does not fit: no canvas | none |
| 10 access and performance | pass: lowest contrast 4.89 light, 5.36 dark; 0 targets under 24 px; keyboard walk has a ring on every stop; Escape on a how-to returns focus to its summary. Low F8, F12 carried | contrast.log, flows.json keys.walk, esc.after |
| 11 workflow UX | finding N1: the Repositories next step is unreadable | flow-howto-full-repos-1280.png |
| 12 responsive (practice defaults) | pass at 390 with no page scroll; low F11 carried (grid shows 2 of 5 repositories) | flows.json grid.390, full-home-390-light-tall.png |
| 13 attack battery | merged into A1 to A30 | none |
| 14 product, outcome | findings N2, N3 | this report |
| Native Mac window (NW01 to NW13) | not run: the design runbook has no lane for a native window and there is no native build. Checked by hand against Apple's guidelines and the native-mac-windows reference (below) | full-home-1280-light.png, flow-menu-full-1280.png |

### Attack battery

| Q | Result | Evidence |
|---|---|---|
| A1 five-second test | pass: "2 leaks are open" and To do | full-home-1280-light.png |
| A2 can I rest | pass: red only with an open leak; All clear reads "No leaks open" | clear-home-1280-light.png |
| A3 one place for every fault | pass | full-home-1280-light-tall.png |
| A4 distant read, click to proof | pass: 28 px verdict, red cell opens its repository | flows.json link.todo.view |
| A5 reconcile | finding N2: "Leaks found 5" and "2 leaks found" with no window said | counts-full-1280.png |
| A6 lying signal | pass: Engine off Rules fixed | flows.json offline.rules |
| A7 stranger explainer | pass: grid caption says what a cell counts | full-home-1280-light-tall.png |
| A8 trace the logic | finding N2: the counts are read last, after the history | extra.log |
| A9 first-time visitor | pass on the read part; writes: none exist | flows.json |
| A10 expert in a hurry | pass: full keyboard path, no trap | flows.json keys.walk |
| A11 hostile network | pass: failed, slow, Engine off each say so | flow-failed-read-1280.png, flow-slow-read-1280.png |
| A12 10x, 0x, long name | pass: Empty and No record states; 100-plus character accented name keeps 0 overflow | flow-hostile-name-1280.png, flows.json adv |
| A13 tab away and back | not run: samples have a fixed generated time, age text cannot change | none |
| A14 refresh | pass: state, view, theme and open repository survive reload | flows.json reload |
| A15 double click, back, deep link | double click pass, deep link pass, back low (F9 carried) | flows.json dblclick, back |
| A16 wrong order | pass: how-to Check again disabled while a check runs | flows.json check.howtoDisabled |
| A17 pre-mortem | finding N1 (a person in Repositories cannot read the step) | flow-howto-full-repos-1280.png |
| A18 remove one | low (F15 carried) | quick-full.log |
| A19 cheap or expensive | pass | full-home-1280-light.png |
| A20 error-looking layout | pass: unknown columns no longer the widest | sweep.json ths |
| A21 different concept | pass: the grid is its own idea | this report |
| A22 who calls whom | does not fit: not a system diagram | none |
| A23 code or AI | does not fit: no model output | none |
| A24 self-diagnosis | pass: conflict notes name the cause and the action | full-home-1280-light.png |
| A25 honest to what is built | pass for the page (specimen bar and README); finding N3 for the code comment | grid/style.css |
| A26 two views, one language | does not fit: no flat and 3D pair | none |
| A27 adversarial text | pass: an img tag in a name stays text, handler never runs | flows.json adv |
| A28 reduced everything | pass: reduced motion, forced colours | flow-reduced-motion-1280.png, flow-forced-colors-1280.png |
| A29 bar page | does not fit: rule is for internal tool pages | none |
| A30 old way | pass: details/summary, native table, no library | view.mjs |

### The owner's four reasons, by name

| Reason | Result | Evidence |
|---|---|---|
| Taste and craft (the design runbook) | pass with N3: calm, one accent per state, words on controls; the history cards still read as a card wall | full-home-1280-light-tall.png |
| Information design | finding N2: the three counts the app must show are now on the page but drawn last, under the history, with no window | counts-full-1280.png |
| Data visualization | F3 fixed (unknowns no longer widest); N3: history marks still not sized by meaning | sweep.json ths, extra.log beads |
| Actionability | Home fixed (how-to in the row, nothing covered, Escape keeps focus); N1: Repositories how-to cut by the window edge | flow-howto-full-home-1280.png, flow-howto-full-repos-1280.png |

### What the app must show

| Item | Result |
|---|---|
| What Spillproof watches | pass: grid columns, Repositories view, Rules view lists 7 checks |
| How many checks ran | N2: "Checks 12" exists but sits at the bottom, below the fold in 10 of 12 home screens at 1280 (all but Thin) |
| How many found something | N2: "Leaks found 5" same place, no window |
| How many repositories | pass: report line and "Repositories 5" |
| State of each leak | pass: To do row with age and next step |
| Home with history, repository view, rules view | pass |

## Run 9 findings, re-checked

| Run 9 | Now | Evidence |
|---|---|---|
| F1 high, how-to cut at 1280 | fixed on Home (box right 1138, window right 1180, in Full, Leak open, One not read); NOT fixed in Repositories (box right 1264): N1 | flows.json howto.* |
| F2 medium, how-to covers next step | fixed: the point at the second step's centre is that step | flows.json howto.full.home.hitSecond |
| F3 medium, unknown columns widest | fixed: Full columns 165, 165, 152 (not checked), 129 (cannot read), 165; One not read 358 vs 129 | sweep.json ths |
| F4 medium, counts missing | not fixed: counts drawn last (N2) | extra.log, counts-full-1280.png |
| F5 medium, history marks | not fixed (N3) | extra.log beads |
| F6 medium, Engine off Rules | fixed | flows.json offline.rules |
| F7 medium, Escape drops focus | fixed: focus returns to "Replace the secret" | flows.json esc.after |
| F8 low, focus after repository link | open: focus on body | flows.json link.todo.focus |
| F9 low, back leaves the app | open: back goes to about:blank | flows.json back |
| F10 low, two clocks | open: "Last check 1 h 27 min ago" vs "Check began 1 h 30 min ago" | extra.log reposText |
| F11 low, 390 grid shows 2 of 5 | open | flows.json grid.390 |
| F12 low, root text size | open: verdict 24 px before and after 200 percent | flows.json font200 |
| F13 low, No record hides what is watched | open | extra.log norecord |
| F14 low, heading runs together | open: "Checks, newest first 5 shown of 12" | counts-full-1280.png |
| F15 low, sample-site 4 times | open | quick-full.log |
| F16 low, native view switch at leading edge | open | full-home-1280-light.png |

## Findings

### N1 high: the Repositories how-to is still cut by the window edge (run 9 F1, not fixed in this view)
- Current: Full, Repositories, open sample-api, open "Replace the secret": the how-to box runs from x 994 to 1264; the window ends at 1180. The text reads "Make the old secret invalid a... new one: removing it from th... not enough. Then check aga". The round 10 rule only reaches `.todo .howto-box`; the `.mine .howto-box` in Repositories still floats with `left: 0`.
- Evidence: flow-howto-full-repos-1280.png, flows.json howto.full.repos. Re-measured on a second load: same.
- Result: the step a person must take is unreadable in one of the three views. Rule F6.02 (no clipped text), level UI, measured.
- Fix: give `.mine .howto-box` the same in-row rule as To do (static, full width under the row), or `left: auto; right: 0`. Class A.

### N2 medium: the new counts row is drawn last, under the history, with no window
- Current: Home puts `dl.counts` second in the source, but `.homepad > *` sets order 5 for every child not named, and only verdict, report, conflict, To do, grid and history get a lower order. So "Repositories watched 5, Checks 12, Leaks found 5" draws at top 1354 px in Full at 1280 (fold 781), after the history (1095). Same on all 24 home screens with data, both themes (thin is the only one above the fold). The status sample's `range` (the window of the 12 checks) is not shown, so "Leaks found 5" reads against "2 leaks found" in the report line two lines under the verdict with nothing to say which is which. The design-review note says "counts above the grid": the page does not match.
- Evidence: counts-full-1280.png, counts-full-390.png, extra.log (order and top of each child), skeptic.log.
- Result: two of the five things the app must show (checks run, how many found something) are still not in the first read; the owner's information-design reason is not met. Rule F2.19, F20; level PRODUCT, measured.
- Fix: give `.counts` order 1 (it then sits under the verdict), and say the window once from `status.range` ("Dec 13 to Dec 20: 12 checks, 5 leaks found, 5 repositories watched"). Class A for the order, class B for the window words.

### N3 medium: history marks are still same-size cards, and a code comment says otherwise
- Current: each check is a 251 x 107 px card at 1280 (346 x 107 at 390); a check with 2 finds, a failed check and a stopped check are the same mark; 5 cards in a 4-wide grid leave one card alone on a second row. grid/style.css says "Unknown beads are small and hatched; known beads carry their number (F5)" but the only rule under it sets the tag font size. README still calls these "a row of beads".
- Evidence: extra.log beads, counts-full-1280.png, grid/style.css last lines.
- Result: the history cannot be read at a glance (which checks found something), and the code claims a fix that is not there. Owner's data-visualization reason; level PRODUCT, taste-capped at medium.
- Fix: one row of small marks sized by finds, hollow or hatched for failed, stopped or unknown, the word in text for screen readers; or remove the comment and the "beads" wording until it is built. Class B.

### Low (carried from run 9, umbrella list)
F8 focus after a repository link, F9 back leaves the app, F10 one check with two clocks, F11 390 grid shows 2 of 5 repositories (practice default), F12 text ignores the root size, F13 No record hides what is watched, F14 history heading, F15 sample-site said four times, F16 view switch at the leading toolbar edge. Evidence and fixes as in run 9; each re-probed above.

## Numbers re-derived from contract/samples

| Shown | Source | Match |
|---|---|---|
| 2 leaks are open, menu badge 2, panel "2 open" | status/full totals.open_now 2, open_leaks 2 | yes |
| Repositories watched 5 | repositories/full totals.repositories 5 | yes |
| Checks 12, Leaks found 5 | status/full totals.runs 12, leaks_found 5 | yes |
| All clear and One not read: Checks 9, Leaks found 0 | status/all-clear runs 9, leaks_found 0 | yes |
| Leak open: Checks 3, Leaks found 1; Thin: 1 and 0 | status/leak-open, status/thin | yes |
| 5 of 5 repositories checked, 1 not readable, 2 leaks found | report/full | yes |
| sample-api Key or token 1, open 1 d; sample-site file open 2 h | status/full open_leaks age_ms | yes |
| Checking 0 of 5 | report/no-record, running | yes |
| Durations 3 min 4 s, 1 s, 800 ms, 1 min 30 s, 2 min 50 s | runs/full duration_ms | yes |
| No unknown drawn as zero | look test 14 of 14 | yes |

Sample faults (README) seen and not counted: sample-site leaking in status but unreadable in repositories; report/full counts sample-kit as checked.

## States

    [reading samples] --ok--> [verdict state] --fail--> [could not read] --Try again--> [reading samples]
    verdict state: Empty | No record | Thin | All clear | One not read | Leak open | Full
         | Check all now                               ^
         v                                             | Stop (after 500 ms)
    [Checking n of m, Stop, how-to Check again disabled] --+
    [Engine off: banner, Try again; Rules: "Unknown, the engine is not running"]

## P5: three directions in text

1. Answer first, then the week: verdict, then one sentence of counts with the window, then To do, grid, history. Moves N2 with one order rule and the range words.
2. Beads that mean something: a row of marks under the grid, filled and sized by finds, hollow for failed or stopped. Moves N3 and run 9 F5.
3. One how-to pattern: the in-row how-to used in To do, in Repositories and in the menu panel. Moves N1 and removes the last floating box.
Recommended: 1 and 3 first (both class A, a few lines); 2 next.

## Native window by hand (Apple guidelines, native-mac-windows reference)

Not run as a lane. Hand notes on the drawn mock: drawn frame and traffic lights are right for a mock and must be the system frame in the build (NW01, NW02); no bottom bar (NW04 pass); no toolbar overflow (NW05 pass); toolbar uses no tinted background (NW06 pass); text says "window" (NW03 pass); no sidebar (NW07, NW12 not applicable); NW11 trailing items pass, view switch at the leading edge (F16, low); menu bar item is a monochrome shape plus count and opens a panel with Open Spillproof, which fits the menu bar extra guidance; panel fits at 390 (left 22, right 368). NW08, NW09, NW10, NW13: not run, they need the running window.

## Coverage

| Finding | Outcome | Next step |
|---|---|---|
| N1 | OPEN, builder fix (class A) | in-row how-to in Repositories |
| N2 | OPEN, builder fix (class A and B) | counts order 1, window from status.range |
| N3 | OPEN, builder fix (class B) | beads sized by finds, or drop the false comment |
| Run 9 F2, F3, F6, F7 | FIXED | none |
| Run 9 F8 to F16 | OPEN, low, umbrella list | per run 9 |

## Opinion

Round 10 fixed the Home actions well: the how-to now opens in its row, nothing covers the next step, Escape keeps focus, and unknown columns stopped being the loudest mark. Two fixes did not land on the page: the counts row exists but a flex order rule sends it to the bottom, and the history is still cards. One order rule and one in-row how-to rule close the high and one medium.

COUNTS {"blocker":0,"high":1,"medium":2,"unanswered":0}
