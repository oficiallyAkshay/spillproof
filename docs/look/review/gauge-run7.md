Gate: FAIL (no blocker, no high; 5 medium open)
Report: Spillproof Mac app look, direction `gauge` (docs/look/gauge), ROUND 7, fresh reviewer, FULL review read only, HAND RUN (headless Chrome screenshots, a stress render, real mouse and key events over the DevTools protocol from node, no Playwright). Dec 29 2026, ET. Page at commit 16b6f6f (last page change 9685ceb).
Files: shots `.review/shots4/r7g/` (79 PNG); probes and results `.review/r7g/` (shot.sh, phone.sh, cdp.mjs → cdp.json, key.mjs → key.json, skeptic.mjs → skeptic.json, media.mjs → media.json, contrast.mjs → contrast.txt, stress.html, dom-unknown-states.txt, hig/ with 8 Apple HIG pages fetched by curl this round).
Name note: the first rejection reason is written "design-skill craft" in this file, because the skill's own name matches a private-word pattern of this public repository (docs/look/design-review.json, "note").
Counts by level: PRODUCT 0, WORKFLOW 3 (G10, N13, R5-02), UX 10, UI 16, VISUAL 11.
Jev hit rate: 0 of 0 (no Jev lane in this sandbox; every call is own judgment, logged here).
Census: menu bar item with count; menu panel; 3 view tabs; leak name links (Home, panel); leak step how-to (`details` popover with Check again) on Home, panel, Repositories; repository cells (panel); "More in Repositories" (panel past 3 leaks or 6 cells; Home never); Check all now; Stop; Try again (engine off); chart points (hover title only); sample and theme chips (outside the product). Surfaces opened: 9 states x 3 views light, 5 states x 3 views dark, panel in 9 states light and 5 dark, how-to on Home, panel and Repositories, 1500, 1280, 900 px and 390 px phone (8 phone shots), stress render (20 and 30 checks; 50 repositories, 12 leaks, a 120-character and an accented name), forced colours, reduced motion. Not reachable: none. 27 of 27 state x view pairs reached in light.

## Intake card (P0)
1. Surface: native Mac app (menu bar item, menu panel, one window: Home, Repositories, Rules) drawn as a static web mock. Types: dashboard or status page + tool page; surface tag N (menu bar rows MA).
2. Job (source: the review brief, quoting the owner): show in one glance whether any watched repository leaks now and how watching went over time, then let the owner act on each leak. CONFIRMED.
3. Who: the owner, at a glance from the menu bar, then in the window.
4. Can I rest: yes in all 9 states. Leak: the first block is "Open now" with each leak, its step in the leak colour, and the pill "2 open"; other states: a sentence plus a pill. Covering all but the top third still leaves the answer (it is the first block).
5. System: one token file (shared/base.css), shared parts (shared/parts.mjs, data.mjs, shell.mjs).
6. Pages: index.html with `state`, `theme`, `view`, `menu`, `repo` keys; no other route.
7. Safety: local static server, sample data only; Check, Stop, Try again change page memory only. Not counted (sample against sample, per brief and the same class): names differ in status and repositories for leak-open and full; status/full `totals.runs` 14 in 7 days against runs/full `page.total` 12 on record; report/leak-open "2 leaks found" against status leak-open `leaks_found` 1.
8. Budget: one FULL hand run, one browser; finished 2:40 PM ET.

### Round 3 high and medium findings, re-checked on the current page
| R3 id | R3 sev | now | evidence |
|---|---|---|---|
| H01 leak step never opens | high | FIXED. A real mouse click opens it on Home, panel and Repositories (1 open each); one Enter key press on the focused step opens it; Tab then reaches Check again | r7g/cdp.json T1, T2_*, T3; r7g/key.json openAfterEnter 1, focusAfterTab "Check again"; shots4/r7g/cdp-home-step-open.png |
| F08r scope only in hover | medium | PARTLY FIXED, still medium (kept as F08r). Scope is now drawn on unknown checks too (the before-a-push check has its square box). Still: the stopped full check is drawn as a filled 8 px square (the stop glyph) with no visible large mark, so it reads as "Square mark: before a push" | r7g/skeptic.json G7_03; shots4/r7g/cdp-chart-zoom.png |
| G04 engine off: green rule marks | medium | FIXED. Every rule and the private-list line carry the neutral ring | shots4/r7g/offline-light-rules-1500.png |
| G06 panel leak rows wrap | medium | FIXED. Panel row: name and step, then "Key or token · open 1 d" | shots4/r7g/full-light-home-1500-menu.png |
| N02 how-to pushes the page | medium | FIXED. Report line top 285 px before and after the how-to opens | r7g/cdp.json T1 reportTopBefore 285, reportTopAfter 285 |

Round 6 mediums: G6-01 NOT FIXED (panel how-to 56 px past the screen, r7g/skeptic.json G6_01). R5-03 NOT FIXED (19 of 20 tick labels overlap, skeptic.json R5_03). R5-01 PARTLY FIXED, now low (R5-01r): the leak list is first and the totals fell from 56 to 30 px, but 30 px bold totals are still the largest type on Home. N06r FIXED: the Repositories column is now "Checked", so the two ages no longer share the words "Last check" (shots4/r7g/full-light-repos-1500.png). Round 6 low N10 FIXED (outcome words sit clear of their marks, cdp-chart-zoom.png).

### Owner's four rejection reasons, judged by name
| Reason | Verdict | Why |
|---|---|---|
| design-skill craft | FAIL (partial) | Better: the page opens on what is open, the how-to opens by click and key and closes on Escape and outside click, one at a time, calm empty and engine-off. Still: in the menu panel the how-to runs 56 px past the screen edge and its text is cut (G6-01); the window states the headline twice, as a pill and as a sentence (G7-02); 5 overrides of one height in the CSS (F21) |
| Information design | FAIL (partial) | Answer first in every state, true counts, report line true, zone said once. But the same fact is said two or three times (pill, sentence, engine-off banner: G7-02); in the empty state Rules shows a green tick and "None found" on every rule when nothing was checked (G7-04); the totals are still the largest type (R5-01r) |
| Data visualization | FAIL (partial) | Stems with values, outcome icons and words for unknown checks, a legend built from the scopes on the chart. But the stop glyph is a square and the legend says a square means "before a push" (F08r); at 20 checks, the contract page size, 19 of 20 time labels overlap (R5-03); checks 1 h apart are spread like a day apart (G7-08) |
| Actionability | PASS (with lows) | Each leak names its step; the how-to opens by click and Enter; Check again, Check all now, Stop, tabs, state chips and Escape all work in the real click test. Lows: Check again re-runs every repository (G10); the partial state names no repository and no step on Home (N13); focus drops to the page body after Check all now, Stop, a leak name, and Escape (G11); the panel how-to is cut at the screen edge (G6-01, counted above) |

## (1) RUN TABLE
| step | result | evidence file |
|---|---|---|
| P0 Intake | pass (job CONFIRMED from the brief; surface typed; sample faults listed) | .review/gauge-report.md (Intake card) |
| P1 Capture | pass (79 shots: 9 states x 3 views light, 5 states x 3 views dark, 14 panels, 1280, 900, 8 phone, 4 stress, forced colours, 5 CDP shots) | .review/shots4/r7g/ ; .review/r7g/shot.sh, phone.sh, stress.html |
| P2 Lanes | pass (every lane below has a row) | .review/gauge-report.md (this table) |
| P3 Judge | pass (findings merged by same fix; severities on the scale; taste rows capped at medium; levels counted) | .review/gauge-report.md (2) |
| P4 Skeptic | pass (each medium re-run on fresh loads, two widths or several states; log below; one probe false positive logged) | .review/r7g/skeptic.json |
| P5 Improve | pass for three directions in text; prototype not run: write (read-only review) | .review/gauge-report.md (Directions) |
| P6 Verify | pass (round 3 and round 6 high and medium rows re-checked on the served page) | .review/r7g/cdp.json; .review/r7g/skeptic.json |
| P7 Report | pass | .review/gauge-report.md |
| Lane 1 taste and defaults | fail:G7-02, G6-01, R5-01r, N09, G07 | .review/r7g/skeptic.json G7_02; .review/shots4/r7g/cdp-panel-step-open.png; .review/r7g/cdp.json T9_measure_full |
| Lane 2 information, data truth | fail:G7-04, N04, N07, R5-07, F16, G7-09 (five numbers re-derived from the samples: 14 checks, 56 repository checks, 5 leaks found, 2 open, 1 h 27 min = 09:30 − 08:03; all match) | .review/r7g/skeptic.json G7_04; contract/samples/status/full.json; contract/samples/report/full.json |
| Lane 3 states, state machines | fail:G7-04, F28, R5-08, N03 (9 states reached; machine idle → checking → stopped/idle; engine off → Try again) | .review/r7g/cdp.json T4, T6; .review/shots4/r7g/empty-light-rules-1500.png |
| Lane 4 interaction, transitions | fail:G6-01, N05r, N12, G11, G7-07 | .review/r7g/cdp.json T1, T2_1500, T7, T8; .review/r7g/key.json |
| Lane 5 motion and delight | pass (one spinner while checking; the reduced-motion rule sets its animation to none; no other motion) | .review/r7g/media.json reducedMotionSpinAnimation |
| Lane 6 design-system drift | fail:F21, N09 | docs/look/gauge/style.css:18,60,62,63,69; .review/r7g/cdp.json T1/T2/T3 fontPx 15/14/13 |
| Lane 7 copy, voice, brand | fail:F18, R5-06, F16, G7-09 | .review/shots4/r7g/unread-light-home-1500-menu.png; docs/look/README.md:9 |
| Lane 8 landing narrative | does not fit: not a landing page | .review/gauge-report.md (Intake card) |
| Lane 9 3D and canvas | does not fit: no canvas or 3D scene | docs/look/gauge/view.mjs |
| Lane 10 access and performance | fail:G08, F25, F26, G11, G7-05, G7-06 (text contrast passes: quiet 6.66:1, link 5.49:1, step 5.77:1 light; pills 5.14 to 6.09:1). Accessibility-tree check run (limits: no live-region speech, no VoiceOver role speech). Zoom to 400 percent: not run (no zoom ability in this hand run) | .review/r7g/contrast.txt; .review/r7g/cdp.json T10_ax_full_home |
| Lane 11 workflow UX | fail:G10, N13 (A24 answered here) | .review/r7g/cdp.json T1 barAfterCheckAgain; .review/shots4/r7g/unread-light-home-1500-menu.png |
| Lane 12 responsive (practice default) | fail:R5-05 | .review/shots4/r7g/phone-full-light-repos.png |
| Lane 13 | merged into A1 to A30 below | .review/gauge-report.md (A rows) |
| Lane 14 product, outcome, workflow | fail:R5-02 (answers below) | .review/shots4/r7g/full-light-home-1500-menu.png |
| Dark theme | pass (page declares dark; quiet text 7.13:1, step 7.43:1, pills 6.70 and 7.02:1; same faults as light) | .review/shots4/r7g/full-dark-home-1500-menu.png; .review/r7g/contrast.txt |
| Native Mac window | not run: a real Mac window needs a native build; the mock was checked against Apple HIG pages read this round instead: fail:F22 (menu bar extra opens a popover), N12 and G7-07 (popovers), F26 (charts keyboard), F23 (keyboard) | .review/r7g/hig/the-menu-bar.json, popovers.json, charts.json, keyboards.json |
| A1 Five-second test | pass ("Open now" with two named leaks and their steps in the leak colour is the first block; the pill "2 open" top right) | .review/shots4/r7g/full-light-home-1500.png |
| A2 Can I rest | pass (one answer in all 9 states; partial and unknown never read clear on Home) | .review/shots4/r7g/clear-light-home-1500.png; unread-light-home-1500-menu.png; norecord-light-home-1500-menu.png |
| A3 Is anything red | fail:N08 (one place, Open now; but "Give read access" uses the leak colour) | .review/shots4/r7g/unread-light-repos-1500.png |
| A4 Distant read, then click in | fail:R5-01r (from a metre the 30 px bold totals out-weigh the 18 px leak rows); one click to proof passes (leak name → its selected row) | .review/r7g/cdp.json T8, T9_measure_full |
| A5 Reconcile | pass (answered in lane 2: five numbers re-derived; the one mismatch, 14 checks against 12 on record, is sample against sample) | .review/gauge-report.md (Intake card item 7) |
| A6 Lying signal | fail:F08r, G7-04, F17, N07 | .review/r7g/skeptic.json G7_03, G7_04; .review/shots4/r7g/full-light-rules-1500.png |
| A7 Stranger explainer | fail:R5-07 (the chart never says how many checks it draws) | .review/shots4/r7g/clear-light-home-1500.png ("9 checks", 2 points, no note) |
| A8 Trace the logic | fail:F08r (scope of a stopped full check not readable) | .review/shots4/r7g/cdp-chart-zoom.png |
| A9 First-time visitor | pass (read-only walk: Open now → step → how-to → Check again → Checking 0 of 5 → Stop) | .review/r7g/cdp.json T1, T4 |
| A10 Expert in a hurry | fail:F23 | docs/look/shared/shell.mjs:78 (Escape only) |
| A11 Hostile network | pass (engine off: one sentence and Try again; reads retried 3 times) | .review/shots4/r7g/offline-light-home-1500-menu.png; docs/look/shared/data.mjs:33-43 |
| A12 10x and 0x | fail:R5-03, R5-04 (0x passes: empty and no record are calm) | .review/shots4/r7g/stress-n_20.png, stress-n_30.png, stress-n_6-many_1.png; empty-light-home-1500-menu.png |
| A13 Tab away and back | pass (ages are relative to the engine's `generated_at`; the report line says its age) | .review/shots4/r7g/full-light-home-1500.png |
| A14 Refresh | pass (view, state, repo kept in the address; a started check is page memory in a mock) | .review/r7g/cdp.json T5 url, T8 url |
| A15 Double click, back, deep link | pass (two Check/Stop cycles leave one control; deep link `view=repos&repo=sample-api` restores the selected row) | .review/r7g/cdp.json T4 barAfterSecondCycle, T8 selected |
| A16 Wrong order | pass (Stop with no check is not offered; Check again disabled while checking) | .review/r7g/cdp.json T4 stepCheckAgainDisabled |
| A17 Pre-mortem | fail:F08r (the stopped nightly check reads as a before-a-push check, so the owner believes the nightly check ran and only a push check stopped) | .review/shots4/r7g/cdp-chart-zoom.png |
| A18 Remove one | fail:G7-02, N04, G07, F18 | .review/r7g/skeptic.json G7_02; .review/shots4/r7g/thin-light-home-1500.png; full-light-repos-1500.png |
| A19 Cheap or expensive | fail:F21 | docs/look/gauge/style.css:50-75 |
| A20 Error-looking layout | fail:G09 | .review/shots4/r7g/thin-light-home-1500.png; leak-light-home-1500-menu.png |
| A21 Different concept | pass (answered in lane 14 (d)) | .review/gauge-report.md (Lane 14) |
| A22 Who calls whom | does not fit: no system diagram on the page | docs/look/gauge/view.mjs |
| A23 Code or AI | does not fit: no model output on the page | docs/look/gauge/view.mjs |
| A24 Self-diagnosis | fail:G10 (answered in lane 11) | .review/r7g/cdp.json T1 |
| A25 Honest to what is built | fail:R5-06 | docs/look/README.md:9 |
| A26 Two layers, one language | does not fit: one flat view, no 3D twin | docs/look/gauge/view.mjs |
| A27 Adversarial text | pass (names and how-to pass `esc`; the accented name renders) | docs/look/shared/data.mjs:102; .review/shots4/r7g/stress-n_6-many_1.png |
| A28 Reduced everything | fail:G7-06 (reduced motion passes; forced colours drop the stems and the leak fill); print does not fit (a Mac app); scripts off does not fit (the mock reads samples by script) | .review/r7g/media.json; .review/shots4/r7g/forced-colors-running-home.png |
| A29 Bar page test | does not fit: not a [removed] tool page | .review/gauge-report.md (Intake card) |
| A30 Old way | fail:F26 (point detail only in `title`); the how-to uses the platform `details`: pass for that part | docs/look/gauge/view.mjs:60 |

## (2) Findings
Severity: blocker, high, medium, low. Taste rows cap at medium. Phone rows are practice defaults.

| id | sev | lane / A | evidence | finding | exact fix |
|---|---|---|---|---|---|
| G6-01 | medium | Lane 4, 1; HIG popovers (UX) | r7g/skeptic.json G6_01: first leak's how-to 56 px past the screen at 1500 and at 1280 (two fresh loads each); r7g/cdp.json T2_1500 pxPastPanel 68; shots4/r7g/cdp-panel-step-open.png ("Make the old secret invalid and" cut) | In the menu panel the how-to opens to the right of its step and runs off the screen; the instruction text is cut. The panel sits at the right screen edge on a real Mac too. | In docs/look/shared/base.css line 98 add `.mp .howto-box` to the selector list (`left: auto; right: 0;`) and cap it: `.mp .howto-box { max-width: calc(320px - 28px); }`. |
| F08r | medium | Data viz, A6, A8, A17 (DN06, TP6) (UI) | r7g/skeptic.json G7_03: stopped full check = `rect` glyph 8x8 px in an 18 px box with no border; failed push check = 18 px box with 1 px border, radius 3 px; legend "Square mark: before a push" (4 fresh loads, full and running, 1500 and 1280); shots4/r7g/cdp-chart-zoom.png | The scope of an unknown full check has no visible mark (its "large mark" is a window-coloured circle with no edge), and its stop glyph is a filled square, so the Dec 17 stopped nightly check reads as "before a push" by the legend. | In gauge/style.css give every unknown scope box a visible edge: `.pt.s-full_check .oi { border: 1.5px solid var(--ink2); }` (round, 18 px), keep `.s-one_repository` 12 px round and `.s-push_screen` square; and draw the stop glyph as two bars (pause) or the word only, so no outcome glyph is a square. |
| R5-03 | medium | Data viz, A12 (DN04) (UI) | r7g/skeptic.json R5_03: 19 of 20 tick labels overlap at 20 checks, 29 of 30 at 30; shots4/r7g/stress-n_20.png ("Dec 153:00 PM9:00 PMDec 169:00 AM…"); runs/leak-open.json `page.size` 20 | At 20 checks, the contract page size, the time labels overprint into one unreadable band. Seen only on the stress render, so not high. | In view.mjs line 62: put the date only on the first check of each day, and drop a clock label when it starts less than 8 px after the previous label ends (measure with the 12 px label width, about 56 px); the clock stays in the point detail. |
| G7-02 | medium (taste cap; MA03, TP5, DN17) | Lane 1, A18 (UI) | r7g/skeptic.json G7_02: h1 = pill text in clear ("No leaks open" twice), thin, no record ("Nothing recorded yet" twice), engine off ("Engine not running" twice plus the banner "The check engine does not answer"); near-copies in unread and empty; shots4/r7g/clear-light-home-1500.png | Round 7 made the headline a pill, but Home still prints the same headline as a 24 px sentence under it, so the window says one fact two or three times. | In view.mjs `verdict()` (line 22): in the window drop the `<h1>` text and keep only the sub line (range, partial counts, empty or error words); keep the sentence in `menuPanel` only, where no pill is drawn. Engine off: keep the pill and the banner, no h1. |
| G7-04 | medium | Lane 2, 3, A6 (TP6, EP7) (UI) | r7g/skeptic.json G7_04: empty state, Rules view: 6 of 6 rules carry the green tick and "None found" while the pill says "Nothing watched" (two fresh loads, 1500 and 1280); shots4/r7g/empty-light-rules-1500.png | With no repository watched, nothing was checked, but every rule shows the "checked, clean" mark and "None found". "Not checked" is shown as "no". | In view.mjs `rules()` line 102: set `partial` also when `headline(d).tone === "empty"`, so the rules take the neutral ring, and show "Not checked yet" (`unknownText("not_checked")`) in place of `noneWord(d)` for that tone. |
| R5-01r | low (was medium) | Lane 1, A4 (TP2, UP7) (VISUAL) | r7g/cdp.json T9_measure_full: totals 30 px 700, leak rows 18 px 400, eyebrow 15 px; clear: h1 24 px, totals 30 px | The leak list is now first, but the 7-day totals are still the largest and heaviest type on Home. | `.bigstats b { font-size: 22px; font-weight: 600 }` in gauge/style.css line 69. |
| N05r | low | Lane 4, HIG popovers (UX) | r7g/cdp.json T1 secondLeakStep "covered by howto-box", T3 secondStep covered | The open how-to covers the next leak's step (closable by Escape or a click outside). | Open the how-to above its step when another step is below it, or pin it in the free space to the right of the row on Home. |
| G10 | low | Lane 11, A24 (WORKFLOW) | r7g/cdp.json T1 barAfterCheckAgain "Checking 0 of 5 Stop" | "Check again" in one leak's how-to starts the check of all repositories. | Scope it to that repository (`one_repository`), or label it "Check all again". |
| N13 | low | Lane 11, 14 (WORKFLOW) | shots4/r7g/unread-light-home-1500-menu.png ("1 could not be read.") | The partial state on Home names no repository and no step. | Name the repository as a link and add `nextControl("grant_read_access")` in view.mjs line 18. |
| R5-02 | low | Lane 14, MA12 (WORKFLOW) | shots4/r7g/full-light-home-1500-menu.png | The panel, called the product, shows nothing of watching over time. | Add a one-line strip of the last checks (same marks, no labels) under the cells. |
| R5-04 | low | A12 (DN04, DN17) | shots4/r7g/stress-n_6-many_1.png (12 leaks listed on Home; a 120-character name runs past the window and the panel) | Home lists every leak unbounded; leak names are not truncated (cells are). | Home: at most 5 leaks, then "More in Repositories"; `.leaks .link { max-width: 28ch; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }`. |
| N03 | low | Lane 3, A16 | r7g/cdp.json T4 stepCheckAgainDisabled "true\|" (no title); shots4/r7g/empty-light-home-1500-menu.png | A disabled Check again or Check all now gives no reason. | `title` and `aria-describedby`: "A check is running" or "No repository is watched". |
| F28 | low | Lane 3 | r7g/cdp.json T4 barAfterStop and barAfterSecondCycle "StoppedCheck all now" | The "Stopped" note stays until the next check. | Clear it on the next status answer. |
| R5-08 | low | Lane 3 | r7g/cdp.json T4 chartRunningMark 0 | A check started from the window shows no "Checking" mark on the chart; the running sample does. | Add the live report's mark while `isRunning`. |
| N04 | low | Lane 2, A18 (DN17) | shots4/r7g/thin-light-home-1500.png, clear-light-home-1500.png ("Dec 13 to Dec 20" twice) | Range said twice in the clear tone. | Drop the range under the headline (view.mjs:21). |
| N07 | low | Lane 2, A6 | shots4/r7g/unread-light-home-1500-menu.png ("0 leaks found") | With one repository unread, "0 leaks found" has no qualifier. | When `hasUnread(d)`, label it "leaks found in the repositories read". |
| R5-07 | low | Lane 2, A7 (DN24) | shots4/r7g/clear-light-home-1500.png ("9 checks", 2 points, no note); full-light-home-1500.png ("12 checks on record, the latest are shown") | The chart never says how many checks it draws. | Always "5 of 12 checks on record shown". |
| F16 | low | Lane 2, 7 | shots4/r7g/thin-light-home-1500.png ("1 of 1 repositories checked"; "repositories watched" under 1) | Plural not matched to count. | Singular when the count is 1. |
| G7-09 | low | Lane 2, 7 (TP4, PD7) | shots4/r7g/full-light-home-1500.png ("Finds in each check", "leaks found"); full-light-repos-1500.png ("Finds") | One thing has two names: "finds" and "leaks found". | Use "Leaks found" in the chart title and the table head. |
| F18 | low | Lane 7, A18 | shots4/r7g/unread-light-home-1500-menu.png | "Spillproof will not call this clear." talks about the design. | Cut it (view.mjs:18). |
| R5-06 | low | Lane 7, A25 | docs/look/README.md:9 | README says "A line of finds that breaks at an unknown check"; the page draws stems with unknown checks under the floor. | "Stems, one for each check, with its finds; unknown checks under the floor". |
| N08 | low | A3 (TP21) | shots4/r7g/unread-light-repos-1500.png | "Give read access" uses the leak colour. | `--warn` for `grant_read_access`. |
| N09 | low | Lane 1, 6 | r7g/cdp.json T1/T2/T3 fontPx 15, 14, 13 | One how-to, three text sizes. | `.howto { font-size: 13px }` in base.css. |
| G07 | low | Lane 1, A18 (DN17, MA03) | shots4/r7g/full-light-repos-1500.png ("Cannot read" x3, "Not checked yet" x3 in one row) | One fact three times per row. | State tag once; leave Checked and Finds blank (DN25). |
| G11 | low | Lane 4, 10 | r7g/cdp.json T4 focusAfter, focusAfterStop BODY; T8 focus BODY; T7 focusAfterEscape BODY; r7g/key.json focusAfterEscape BODY (from Check again in the how-to) | Focus drops to the page body after Check all now, Stop, a leak name, and Escape. | Focus the new Stop or Check all now after a toggle; the selected row name (`tabindex="-1"`) after a leak name; the step `summary` after Escape; the menu item after the panel closes. |
| N12 | low | Lane 4, HIG popovers | r7g/cdp.json T7 panelAfterOutsideClick true; r7g/hig/popovers.json ("generally closes when people click or tap outside its bounds") | The menu panel stays open after a click outside it. | Close it on pointer down outside `.popover` and `.mb-item`. |
| G7-07 | low | Lane 4, HIG popovers | r7g/cdp.json T2_1500 afterOneEscape {open 0, panel false} | One Escape closes the how-to and the panel together. | In shell.mjs:78, when a step is open, close only the step and stop there. |
| G08 | low | Lane 10 | r7g/contrast.txt: stem 2.45:1 light, floor 1.51:1 light, 1.87:1 dark | Chart floor and stems under 3:1. | Stems `--ink2` at full opacity; a 3:1 token for the floor. |
| G7-05 | low | Lane 10 | r7g/cdp.json T10_headings: only "Finds in each check" on Home in the leak state; T5 homeHasH1 false | Home in the leak state has no h1; the answer has no heading for a screen reader. | Make "Open now" an `h1` (same style). |
| G7-06 | low | A28, Lane 10 | r7g/media.json; shots4/r7g/forced-colors-running-home.png (no stems; the 2-leak point is a hollow ring like a zero) | With forced colours the stems vanish and the leak fill is lost. | Draw stems as SVG lines with `stroke: currentColor`, or `forced-color-adjust: none` on `.stem` and `.pt i`. |
| G09 | low | A20 | shots4/r7g/thin-light-home-1500.png; leak-light-home-1500-menu.png | One check floats in about 1000 px of empty plot, with an empty unknown band under it. | Under 3 checks draw a one-line strip. |
| G7-08 | low | Data viz, A6 | r7g/cdp.json T9_measure_running pts x 1070 (Dec 20 3:00 AM) and 1176 (4:00 AM) against a 186 px day pitch | Checks 1 h apart are pushed to more than half a day apart with no mark. | Where `minGap` moved a point, draw a short break mark on the floor. |
| F17 | low | A6 | shots4/r7g/full-light-rules-1500.png (ring on "Key or token, 3 found") | The "not checked" ring marks every rule, also rules with finds. | Drop the per-rule mark. |
| F21 | low | Lane 6, A19 | docs/look/gauge/style.css: `.line` height set at lines 18, 60, 62, 63, 69; `.ticks` margin at 24, 50, 62, 69, 74; unused `.trace`, `.rcs`, `.rc`, `.next-row`, `.foot` | Piled overrides and dead classes. | Fold lines 50 to 75 into their first rules; delete unused classes. |
| F22 | low | Native Mac window | r7g/hig/the-menu-bar.json ("Display a menu — not a popover — when people click your menu bar extra") | The item opens a popover; owner rows MA10 to MA16 approve panels, so low. | Keep the panel for leak rows; otherwise a native menu. |
| F23 | low | A10 | docs/look/shared/shell.mjs:78 | No shortcuts for views or Check. | ⌘1 to ⌘3, ⌘R Check all now, ⌘. Stop. |
| F25 | low | Lane 10 | docs/look/shared/shell.mjs:39 (`role="menubar"`, no items), :48 (`role="application"`) | Wrong ARIA roles. | Drop both roles. |
| F26 | low | A30, Lane 10 (DN20; HIG charts) | r7g/key.json chartFocusable -1 x5; r7g/hig/charts.json ("keyboard commands (including full keyboard access)") | Point detail only on mouse hover. | One popover on hover and focus; points one focusable group with arrow keys. |
| F29 | low | A12 (EP11) | shots4/r7g/full-light-home-1500-menu.png (leak, not checked, cannot read) | Panel cells keep engine order. | Leak open, cannot read, not checked. |
| R5-05 | low (practice default) | Lane 12 | shots4/r7g/phone-full-light-repos.png (Finds and Next step cut at 390 px) | The table hides its action column at 390 px. | Below 720 px table rows become two lines. |

### Skeptic log (P4)
- G6-01: 4 fresh loads (1500, 1280; first and second leak): first leak 56 px past the screen each time; the second fits (−48 px). Not a mock artefact: the panel is pinned 12 px from the right edge, as a real menu bar panel is. Medium (cut text, not a wrong number), not high.
- F08r: 4 fresh loads (full, running; 1500, 1280): identical glyph and box values. Disproof tried: the word "Stopped" sits over the mark, so the outcome is clear; but the scope is not, and the legend names the shape the stop glyph has. Medium.
- R5-03: 2 stress renders (20, 30). Seen only in a forced state, so not high; the page size 20 is in the contract samples. Medium.
- G7-02: 6 fresh loads, one per state; text equality read from the DOM. Disproof tried: is the sentence intended by the round-7 change? The brief says the headlines are now a pill; no ruling asks for both. Taste row, medium (firm MA03).
- G7-04: 2 fresh loads. Disproof tried: the engine sends `leaks_found` 0 with `runs` 0, so "0" is the engine's number; but the green tick and "None found" are the page's claim that each rule was checked. The pill on the same screen says "Nothing watched", which keeps it from high. Medium.
- R5-01 demoted to low: the answer is now first and the gap shrank to 30 against 18 px.
- False positive of my own probe: the first keyboard probe (cdp.json T1k_keyboard) sent Enter as `rawKeyDown` with no text and reported the step does not open; one real key press with text (key.json) opens it. Logged, no finding.
- Dropped: sample faults in Intake card item 7.

### Lane 14 answers
(a) Outcome: the owner knows at a glance whether anything leaks now and acts on each leak. (b) Success: no open leak missed, each acted on; read from the Open now list, the pill and the menu bar count. (c) Per leak: 1 click to open the how-to, 1 to Check again; 0 decisions beyond the step; the wait is a full check (G10). (d) Outside ideas (A21): re-check one repository; a notification when a leak opens; snooze a known leak with a reason; copy the exact command for the step; a weekly digest; keyboard shortcuts. A different concept: a timeline of each leak's life (opened, acted, closed) in place of a finds-per-check chart. (e) The system could re-check a repository after each push and ask for read access itself (owner limit: it never writes to a repository). (f) Edge shapes: empty, no record, engine off, partial, running all calm; 20 checks overprint (R5-03); long names overflow (R5-04); empty Rules reads clean (G7-04). (g) Machine: idle → checking → idle or stopped; engine off → Try again. A count change and a leak leaving the list should fade; nothing moves today. (h) Delight: the menu icon changes shape with the state (shield, triangle, question mark, dashed shield). (i) Every datum has its actor: the owner for leaks and access, the engine for checks.

### Directions (P5, text only; prototype not run: write)
1. Keep him fast: the panel is the whole loop; each leak row's step copies the command and re-checks that one repository.
2. Let the system decide: re-check after every push, ask for read access itself, show only what needs him; the window keeps the history.
3. Make it calm (recommended): one headline (the pill), totals one size down, every chart mark carries a visible scope edge and no outcome glyph is a square, labels thin out, the panel how-to stays inside the panel, empty Rules reads "Not checked yet". Closes G6-01, F08r, R5-03, G7-02, G7-04 at the lowest cost.

OPINION:
- Say the headline once: the pill in the window, the sentence only in the panel (G7-02).
- Keep the panel how-to inside the panel; it is the product surface (G6-01).
- Give each scope a visible edge and take the square away from the stop glyph (F08r).
- Nothing checked is never "None found" with a green tick (G7-04).
- Thin the time labels before the page size of 20 arrives (R5-03).

COVERAGE: every finding above is NEEDS OWNER for a fix round (this review changes no file outside .review/).

KEPT: Open now first with each leak's step; shaped state marks (colour never alone); stems with values; outcome icons and words for unknown checks under the floor; legend built from the scopes on the chart; bounded panel with two-line leak rows; how-to that opens by click and key and closes on Escape and outside click, one at a time; calm empty, no record and engine-off; report line with its counts; zone said once.

## (3) Counts
COUNTS blocker=0 high=0 medium=5 low=35 unanswered=0
