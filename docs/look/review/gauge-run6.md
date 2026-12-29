Gate: FAIL (no blocker, no high; 5 medium open)
Report: Spillproof Mac app look, direction `gauge` (docs/look/gauge), ROUND 6 (final), fresh reviewer, FULL review read only, HAND RUN (no capture harness: headless Chrome screenshots, a stress render, real mouse and key events over the DevTools protocol from node, no Playwright). Dec 29 2026, ET. Page commit e4fb9b7.
Files: shots `.review/shots4/g6/` (a parallel Roster reviewer reused the name `.review/r6-shot.sh`, so every Gauge file of this round is under `g6`); probes and results `.review/g6/` (cdp.mjs → cdp.json, key2.mjs → key2.json, skeptic.mjs → skeptic.json, stress.html, contrast.txt, hig/).
Counts by level: PRODUCT 0, WORKFLOW 3 (G10, N13, R5-02), UX 9, UI 14, VISUAL 9.
Jev hit rate: 0 of 0 (no x lane in this sandbox; all calls own judgment, logged in this file).
Census: menu bar item with count; menu panel; 3 view tabs; leak name links (Home, panel); leak step how-to (`details` popover with Check again) on Home, panel, Repositories; repository cells; "More in Repositories" (panel past 3 leaks or 6 cells; Home never); Check all now; Stop; Try again (engine off); chart points (hover title only); sample and theme chips (outside the product). Surfaces opened: 9 states x 3 views light, 5 states x 3 views dark, panel in 9 states light and 5 dark, how-to on Home, panel and Repositories, 1500, 1280, 900 px and 390 px phone, stress render (20 and 30 checks; 50 repositories, 12 leaks, a 120-character and an accented name). Not reachable: none. 27 of 27 state x view pairs reached in light.

## Intake card (P0)
1. Surface: native Mac app (menu bar item, menu panel, one window: Home, Repositories, Rules) drawn as a static web mock. Types: dashboard or status page + tool page; surface tag N (menu bar rows MA).
2. Job (source: the review brief, quoting the owner): show in one glance whether any watched repository leaks now and how watching went over time, then let the owner act on each leak. CONFIRMED.
3. Who: the owner, at a glance from the menu bar, then in the window.
4. Can I rest: the verdict sentence answers it in all 9 states by colour, shape and words; at 26 px it is still smaller than the 56 px history totals (R5-01).
5. System: one token file (shared/base.css), shared parts (shared/parts.mjs, data.mjs, shell.mjs).
6. Safety: local static server, sample data only; Check, Stop, Try again change page memory only.
7. Not counted (sample faults, per brief): status/repositories names differ in leak-open and full; also report/leak-open says "2 leaks found" against status leak-open `leaks_found` 1, and report/thin is a Dec 20 check while runs/thin has only Dec 19 (both sample against sample, not the page).

### Round 3 high and medium findings, re-checked on the current page
| R3 id | R3 sev | now | evidence |
|---|---|---|---|
| H01 leak step never opens | high | FIXED. A real mouse click opens it on Home, panel and Repositories (1 open each); Enter on the focused step opens it; Tab then reaches Check again | g6/cdp.json T1, T2, T3; g6/key2.json openAfterEnter 1; shots4/g6/cdp-home-step-open.png |
| F08r scope only in hover | medium | PARTLY FIXED. Full and one-repository checks now differ on the face (11 px against 7 px ring) and a legend sits under the chart. Still open: a check with no finds (failed, stopped, checking) draws only its outcome mark, so the one before-a-push check (Dec 18, failed) shows no diamond; the legend names a diamond that no state draws; checks 1 h apart are still pushed 0.14 of the width apart with no mark | g6/cdp.json T10 diamondsDrawn 0, smallRingsDrawn 1; g6/skeptic.json diamonds 0 in 6 states, pushChecks 1 in full and running; shots4/g6/running-light-home-1500.png |
| G04 engine off: green rule marks | medium | FIXED. Every rule and the private-list line carry the neutral ring | shots4/g6/offline-light-rules-1500.png |
| G06 panel leak rows wrap | medium | FIXED (with G06r of round 5): panel leak row is two lines, name and step, then "Key or token · open 1 d" | shots4/g6/full-light-home-1500-menu.png; leak-light-home-1500-menu.png |
| N02 how-to pushes the page | medium | FIXED. Cell row top 285 px before and after the how-to opens; drawn chevron | g6/cdp.json T1 cellsTopBefore 285, cellsTopAfter 285 |

Round 5 mediums: N05 (how-to covers, no Escape or outside close) PARTLY FIXED: Escape, outside click and one-at-a-time all work (g6/cdp.json T1 openAfterEscape 0, openAfterOutsideClick 0, openWhich [true,false]); it still covers the next leak's step, now low (N05r). N06 (one check, two ages) PARTLY FIXED: the rounding now agrees, but Home says "1 h 27 min ago" and Repositories "1 h 30 min ago" under the same words "Last check" (N06r, medium). R5-01, R5-03 NOT FIXED. G06r FIXED.

### Owner's four rejection reasons, judged by name
| Reason | Verdict | Why |
|---|---|---|
| design-skill craft | FAIL (partial) | Better: how-to closes on Escape and outside click, one open at a time, no layout jump, panel rows two lines, calm empty and engine-off. Still: in the menu panel the how-to runs 47 to 52 px past the right edge of the screen, so its text is cut (G6-01); piled CSS overrides (F21) |
| Information design | FAIL (partial) | Answer first and true in every state; report line and range true. But the verdict (26 px) is half the size of the history totals (56 px), so "5 leaks found" outshouts "2 leaks are open" (R5-01); "Last check" reads two different ages on two views (N06r) |
| Data visualization | FAIL (partial) | Stems with values, outcome shapes, true order, and a scope mark for known checks. But scope is lost on failed or stopped checks and the legend names a mark never drawn; close checks are pushed apart with no mark (F08r); at 20 checks, the contract page size, the time labels overprint into one band (R5-03) |
| Actionability | PASS (with lows) | Each leak names its step; the how-to opens by click and key and closes as a popover should; Check again, Check all now, Stop, tabs, chips, Escape all work in the real click test. Lows: Check again re-runs every repository (G10); the partial state has no step (N13); focus drops to the page body after Check all now, Stop, a leak name, and Escape from inside the how-to (G11) |

## (1) RUN TABLE
| step | result | evidence file |
|---|---|---|
| P0 Intake | pass (job CONFIRMED from the brief; surface typed) | .review/gauge-report.md (Intake card) |
| P1 Capture | pass (66 shots: 9 states x 3 views light, 5 states x 3 views dark, panels, 1280, 900, phone; stress render) | .review/shots4/g6/ ; .review/g6/shot.sh, phone.sh, stress.html |
| P2 Lanes | pass (every lane below has a row) | this table |
| P3 Judge | pass (findings merged by same fix; severities on the scale; taste rows capped at medium) | .review/gauge-report.md (2) |
| P4 Skeptic | pass (each medium re-run on fresh loads, two widths; log below) | .review/g6/skeptic.json |
| P5 Improve | pass for three directions in text; prototype not run: write (read-only review) | .review/gauge-report.md (Directions) |
| P6 Verify | pass (round 3 and round 5 high and medium rows re-checked on the served page) | .review/g6/cdp.json; .review/g6/skeptic.json |
| P7 Report | pass | .review/gauge-report.md |
| Lane 1 taste and defaults | fail:R5-01, G6-01, N09, N10, G07 | shots4/g6/full-light-home-1500.png; cdp-panel-step-open.png; g6/cdp.json T10 sizes |
| Lane 2 information, data truth | fail:N06r, N04, N07, R5-07, F16 (five numbers re-derived: 14 checks, 56 repository checks, 5 leaks found, 2 open, 1 h 27 min = 09:30 − 08:03 all match the samples) | g6/skeptic.json; contract/samples/status/full.json, report/full.json |
| Lane 3 states, state machines | fail:F28, R5-08, N03 (9 states reached; machine idle → checking → stopped/idle; engine off → Try again) | g6/cdp.json T4, T6; shots4/g6/offline-light-home-1500-menu.png |
| Lane 4 interaction, transitions | fail:G6-01, N05r, N12, G11 | g6/cdp.json T1, T2, T7, T8; g6/key2.json |
| Lane 5 motion and delight | pass (one spinner while checking; reduced-motion rule turns it off; no other motion) | docs/look/shared/base.css:88 |
| Lane 6 design-system drift | fail:F21, N09 | docs/look/gauge/style.css:50-66; g6/cdp.json T1/T2/T3 fontPx 15/14/13 |
| Lane 7 copy, voice, brand | fail:F18, R5-06, F16 | shots4/g6/unread-light-home-1500-menu.png; docs/look/README.md:9 |
| Lane 8 landing narrative | does not fit: not a landing page | .review/gauge-report.md (Intake card) |
| Lane 9 3D and canvas | does not fit: no canvas or 3D scene | docs/look/gauge/view.mjs |
| Lane 10 access and performance | fail:G08, F25, F26, G11 (text contrast passes: quiet 6.66:1, link 5.49:1, leak step 5.77:1 light; targets 24 px and up). Zoom to 400 percent and a real screen reader: not run (no zoom or axe ability in this hand run) | g6/contrast.txt; g6/cdp.json T9 |
| Lane 11 workflow UX | fail:G10, N13 (A24 answered here) | g6/cdp.json T1 barAfterCheckAgain; shots4/g6/unread-light-home-1500-menu.png |
| Lane 12 responsive (practice default) | fail:R5-05 | shots4/g6/phone-running-light-home.png; phone-full-light-repos.png |
| Lane 13 | merged into A1 to A30 below | — |
| Lane 14 product, outcome, workflow | fail:R5-02 (answers below) | shots4/g6/full-light-home-1500-menu.png |
| Dark theme | pass (page declares dark; contrast holds 7.13:1 quiet text, 7.43:1 leak; same faults as light) | shots4/g6/full-dark-home-1500-menu.png; g6/contrast.txt |
| Native Mac window | not run: a real Mac window needs a native build; the mock was checked against Apple HIG pages read this round instead: fail:F22 (menu bar extra opens a popover), N05r and N12 (popovers), F26 (charts keyboard), F23 (keyboard) | .review/g6/hig/the-menu-bar.json, popovers.json, charts.json, keyboards.json |
| A1 Five-second test | pass ("2 leaks are open" in red, first line; the app's purpose readable from the top third) | shots4/g6/full-light-home-1500.png |
| A2 Can I rest | pass (verdict in all 9 states; partial and unknown never read clear) | shots4/g6/*-light-home-1500.png |
| A3 Is anything red | fail:N08 (one place, the verdict; but "Give read access" uses the leak red) | shots4/g6/unread-light-repos-1500.png |
| A4 Distant read, then click in | fail:R5-01 (from a metre the 56 px totals read first); one click to proof passes (leak name → its row) | g6/cdp.json T8, T10 |
| A5 Reconcile | fail:N06r (answered in lane 2) | g6/skeptic.json |
| A6 Lying signal | fail:F08r (legend diamond never drawn), F17, N07 | g6/skeptic.json diamonds 0; shots4/g6/full-light-rules-1500.png |
| A7 Stranger explainer | fail:R5-07 (the chart does not say how many checks it draws) | shots4/g6/leak-light-home-1500-menu.png ("3 checks", one point, no note) |
| A8 Trace the logic | fail:F08r (scope of a failed check not shown) | shots4/g6/full-light-home-1500.png |
| A9 First-time visitor | pass (read-only walk: verdict → leak → how-to → Check again → Checking 0 of 5 → Stop) | g6/cdp.json T1, T4 |
| A10 Expert in a hurry | fail:F23 | docs/look/shared/shell.mjs:75 (Escape only) |
| A11 Hostile network | pass (engine off: one sentence and Try again; reads retried 3 times) | shots4/g6/offline-light-home-1500-menu.png; docs/look/shared/data.mjs:40-50 |
| A12 10x and 0x | fail:R5-03, R5-04 (0x passes: empty and no record are calm) | shots4/g6/stress-n_20.png, stress-n_30.png, stress-n_6_many_1.png; empty-light-home-1500-menu.png |
| A13 Tab away and back | pass (ages are relative to the engine's `generated_at`; the report line says its age) | shots4/g6/full-light-home-1500.png |
| A14 Refresh | pass (view, state, repo kept in the address; a started check is page memory in a mock, the engine reports it in the app) | g6/cdp.json T5 url |
| A15 Double click, back, deep link | pass (two Check/Stop cycles leave one control; deep link `view=repos&repo=sample-api` restores the selected row) | g6/cdp.json T4 barAfterSecondCycle, T8 |
| A16 Wrong order | pass (Stop with no check is not offered; Check again disabled while checking) | g6/cdp.json T4 stepCheckAgainDisabled |
| A17 Pre-mortem | fail:F08r (a failed before-a-push check reads like a failed full check; owner believes the nightly check broke) | shots4/g6/full-light-home-1500.png |
| A18 Remove one | fail:N04, G07, F18 | shots4/g6/thin-light-home-1500.png; full-light-repos-1500.png |
| A19 Cheap or expensive | fail:F21, N10 | docs/look/gauge/style.css:50-66; shots4/g6/full-light-home-1500.png |
| A20 Error-looking layout | fail:G09 | shots4/g6/thin-light-home-1500.png; leak-light-home-1500-menu.png |
| A21 Different concept | pass (answered in lane 14 (d)) | .review/gauge-report.md (Lane 14) |
| A22 Who calls whom | does not fit: no system diagram on the page | docs/look/gauge/view.mjs |
| A23 Code or AI | does not fit: no model output on the page | docs/look/gauge/view.mjs |
| A24 Self-diagnosis | fail:G10 (answered in lane 11) | g6/cdp.json T1 |
| A25 Honest to what is built | fail:R5-06 | docs/look/README.md:9 |
| A26 Two layers, one language | does not fit: one view, no 3D twin | docs/look/gauge/view.mjs |
| A27 Adversarial text | pass (names and how-to pass `esc`; the accented name renders) | docs/look/shared/data.mjs (esc); shots4/g6/stress-n_6_many_1.png |
| A28 Reduced everything | pass for reduced motion and forced colours (shapes use currentColor); print does not fit (a Mac app); scripts off does not fit (the mock reads samples by script) | docs/look/shared/base.css:88 |
| A29 Bar page test | does not fit: not a x tool page | .review/gauge-report.md (Intake card) |
| A30 Old way | fail:F26 (point detail only in `title`); how-to uses the platform `details`: pass for that part | docs/look/gauge/view.mjs:52 |

## (2) Findings
Severity: blocker, high, medium, low. Taste rows cap at medium. Phone rows are practice defaults.

| id | sev | lane / A | evidence | finding | exact fix |
|---|---|---|---|---|---|
| G6-01 | medium | Lane 4, 1; HIG popovers (UX) | g6/skeptic.json: how-to right edge 47 px (first leak) and 52 px (second) past the screen at 1500 and at 1280; g6/cdp.json T2 insideWindowX false; shots4/g6/cdp-panel-step-open.png ("Make the old secret invalid and is…" cut) | In the menu panel the how-to opens to the right of its step and runs off the screen; the instruction text is cut. The panel sits at the right screen edge on a real Mac too. | In docs/look/shared/base.css add `.mp .howto-box { left: auto; right: 0; }` and cap it to the panel: `max-width: calc(320px - 28px)`; or open the panel how-to inline under the row (the panel is narrow). |
| F08r | medium | Data viz, A6, A8, A17 (DN24, TP6, DN06) (UI) | g6/skeptic.json diamonds 0 in 6 states, pushChecks 1 in full and running; g6/cdp.json T10 (Dec 18 `pt unk o-failed s-push_screen`, 16x16 cross); shots4/g6/full-light-home-1500.png; running-light-home-1500.png (3:00 and 4:00 AM drawn 0.14 of the width apart) | Scope is drawn only on checks with finds; the one before-a-push check failed, so it shows a cross like a full check, and the legend's "Diamond: before a push" names a mark no state draws. The legend shows all three items when only one kind is on the chart. Checks 1 h apart still sit about a day apart with no mark. | In view.mjs `line()`: draw the scope on every point (diamond, small or large outline behind the outcome icon, or the scope word under the outcome word for unknown checks); build the legend only from scopes on the chart and hide it when all are full checks; where `minGap` moved a point, draw a short break mark on the floor. |
| R5-03 | medium | Data viz, A12 (DN04) (UI) | shots4/g6/stress-n_20.png ("Dec 153:00 PM9:00 PMDec 169:00 AM…"); stress-n_30.png; contract page size 20 (runs/leak-open.json `page.size` 20) | At 20 checks, the contract page size, the time labels overprint into one unreadable band. | In view.mjs ticks: show the date only on the first check of each day, and drop the clock when two labels are under 72 px apart; the clock stays in the point detail. |
| R5-01 | medium (taste cap; TP2, TP5) | Lane 1, A1, A4 (UI) | g6/cdp.json T10 sizes h1 26 px, totals 56 px; g6/skeptic.json same in 6 states; shots4/g6/full-light-home-1500.png | The answer to the page's one question is the smallest heading on Home; the 7-day totals are twice its size, so "5 leaks found" in black reads before "2 leaks are open". No ruling in the repository asks for a small headline. | In gauge/style.css line 63 set `.bigstats b` to 28 px (or raise `.verdict h1` to 40 px) so the verdict is the largest type on Home. |
| N06r | medium | Lane 2, A5 (TP5, TP6) (UI) | g6/skeptic.json: Home "Last check 1 h 27 min ago" against Repositories "1 h 30 min ago" in full, leak, clear, unread, thin; report/full.json finished_at 08:03Z, repositories/full.json last_check 08:00Z | One check, two ages, both under the words "Last check". | In view.mjs `repos()`: when a repository was read in the last report, show the report's age (`lastCheckAgo(d)`), else its own `last_check`; or rename the column "Checked". |
| N05r | low (was medium) | Lane 4, HIG popovers (UX) | g6/cdp.json T1 secondLeakStep "covered by howto-box", T2 secondStep covered, T3 secondStep covered | The open how-to still covers the next leak's step (now closable by Escape or a click outside). | Open the how-to beside or above its step when another step is below it, or under the row on Home with the rows below it moving into a fixed slot. |
| G10 | low | Lane 11, A24 (WORKFLOW) | g6/cdp.json T1 barAfterCheckAgain "Checking 0 of 5 Stop" | "Check again" in one leak's how-to starts the check of all repositories. | Scope it to that repository (`one_repository`), or label it "Check all again". |
| N13 | low | Lane 11, 14 (WORKFLOW) | shots4/g6/unread-light-home-1500-menu.png | Partial tone says "1 could not be read" with no name and no step. | Name the repository as a link and add `nextControl("grant_read_access")`. |
| R5-02 | low | Lane 14, MA12 (WORKFLOW) | shots4/g6/full-light-home-1500-menu.png | The panel, called the product, shows nothing of watching over time. | Add a one-line strip of the last checks (same marks, no labels) under the cells. |
| R5-04 | low | A12 (DN04, DN17) | shots4/g6/stress-n_6_many_1.png (12 leaks listed on Home; a 120-character name runs past the window and the panel) | Home lists every leak unbounded; leak names are not truncated (cells are). | Home: at most 5 leaks, then "More in Repositories"; `.leaks .link { max-width: 28ch; overflow: hidden; text-overflow: ellipsis; white-space: nowrap }`. |
| N03 | low | Lane 3, A16 | g6/cdp.json T4 stepCheckAgainDisabled "true\|" (no title); shots4/g6/empty-light-home-1500-menu.png | A disabled Check again or Check all now gives no reason. | `title` and `aria-describedby`: "A check is running" or "No repository is watched". |
| F28 | low | Lane 3 | g6/cdp.json T4 barAfterStop, barAfterSecondCycle "StoppedCheck all now" | The "Stopped" note stays until the next check. | Clear it on the next status answer. |
| R5-08 | low | Lane 3 | g6/cdp.json T4 chartRunningMark 0 | A check started from the window shows no "Checking" mark on the chart; the running sample does. | Add the live report's mark while `isRunning`. |
| N04 | low | Lane 2, A18 (DN17) | shots4/g6/thin-light-home-1500.png ("Dec 13 to Dec 20" twice) | Range said twice in the clear tone. | Drop the range under the headline (view.mjs:21). |
| N07 | low | Lane 2, A6 | shots4/g6/unread-light-home-1500-menu.png ("0 leaks found") | With one repository unread, "0 leaks found" has no qualifier. | When `hasUnread(d)`, label it "leaks found in the repositories read". |
| R5-07 | low | Lane 2, A7 (DN24) | shots4/g6/leak-light-home-1500-menu.png ("3 checks", one point, no note); full-light-home-1500.png ("12 checks on record, the latest are shown") | The chart never says how many checks it draws. | Always "5 of 12 checks on record shown". |
| F16 | low | Lane 2, 7 | shots4/g6/thin-light-home-1500.png ("1 of 1 repositories checked"; "repositories watched" under 1) | Plural not matched to count. | Singular when the count is 1. |
| F18 | low | Lane 7, A18 | shots4/g6/unread-light-home-1500-menu.png | "Spillproof will not call this clear." talks about the design. | Cut it. |
| R5-06 | low | Lane 7, A25 | docs/look/README.md:9 | README says "A line of finds"; the page draws stems. | "Stems, one for each check, with its finds". |
| N08 | low | A3 (TP21) | shots4/g6/unread-light-repos-1500.png | "Give read access" uses the leak red. | `--warn` for `grant_read_access` (style.css:9). |
| N09 | low | Lane 1, 6 | g6/cdp.json fontPx 15 (Home), 14 (panel), 13 (Repositories) | One how-to, three text sizes. | `.howto { font-size: 13px }` in base.css. |
| N10 | low | Lane 1, A19 | shots4/g6/full-light-home-1500.png ("Stopped", "Failed" touch their marks) | Outcome words sit about 3 px above their marks. | 6 px gap (`.pv { bottom: 27px }` for `.unk`). |
| G07 | low | Lane 1, A18 (DN17, MA03) | shots4/g6/full-light-repos-1500.png ("Cannot read" x3, "Not checked yet" x3 in one row) | One fact three times per row. | State tag once; leave Last check and Finds blank (DN25). |
| G11 | low | Lane 4, 10 | g6/cdp.json T4 focusAfter, focusAfterStop BODY; T8 focus BODY; g6/key2.json focusAfterEscape BODY (from Check again inside the how-to) | Focus drops to the page body after Check all now, Stop, a leak name, and Escape from inside the how-to. | Focus the new Stop or Check all now after a toggle; the selected row name (`tabindex="-1"`) after a leak name; the step `summary` after Escape. |
| N12 | low | Lane 4, HIG popovers | g6/cdp.json T7 panelAfterOutsideClick true | The menu panel stays open after a click outside it. | Close it on pointer down outside `.popover` and `.mb-item`. |
| G08 | low | Lane 10 | g6/contrast.txt: stem 2.45:1 light, floor 1.51:1 light, 1.87:1 dark | Chart floor and stems under 3:1. | Stems `--ink2` at full opacity; a 3:1 token for the floor. |
| G09 | low | A20 | shots4/g6/thin-light-home-1500.png; leak-light-home-1500-menu.png | One check floats in about 1000 px of empty plot. | Under 3 checks draw a one-line strip. |
| F17 | low | A6 | shots4/g6/full-light-rules-1500.png (ring on "Key or token, 3 found") | The "not checked" ring marks every rule, also rules with finds. | Drop the per-rule mark. |
| F21 | low | Lane 6, A19 | docs/look/gauge/style.css:50-66 (`.line` height set 4 times; `.report`, `.ticks`, `.sec` twice; unused `.trace`, `.rcs`, `.rc`, `.next-row`, `.foot`); radii 6, 7, 8, 10, 12 | Piled overrides, dead classes, off-scale radii. | Fold lines 50 to 66 into their first rules; delete unused classes; radii 6 and 12. |
| F22 | low | Native Mac window | g6/hig/the-menu-bar.json ("Display a menu — not a popover — when people click your menu bar extra") | The item opens a popover; owner rows MA10 to MA16 approve panels, so low. | Keep the panel for leak rows; otherwise a native menu. |
| F23 | low | A10 | docs/look/shared/shell.mjs:75 | No shortcuts for views or Check. | ⌘1 to ⌘3, ⌘R Check all now, ⌘. Stop. |
| F25 | low | Lane 10 | docs/look/shared/shell.mjs:39 (`role="menubar"`, no items), :48 (`role="application"`) | Wrong ARIA roles. | Drop both roles. |
| F26 | low | A30, Lane 10 (DN20; HIG charts) | g6/cdp.json T9 chartPointsFocusable -1 x5; g6/hig/charts.json ("keyboard commands (including full keyboard access)") | Point detail only on mouse hover. | One popover on hover and focus; points one focusable group with arrow keys. |
| F29 | low | A12 (EP11) | shots4/g6/full-light-home-1500.png (clear, leak, not checked, cannot read, clear) | Cells keep engine order. | Leak open, cannot read, not checked, clear. |
| R5-05 | low (practice default) | Lane 12 | shots4/g6/phone-running-light-home.png ("Dec 20" and "4:00 AM" overprint); phone-full-light-repos.png (Finds and Next step cut at 390 px) | Ticks collide and the table hides its action column at 390 px. | Below 720 px: one tick per day; table rows become two lines. |

### Skeptic log (P4)
- G6-01: reproduced on 4 fresh loads (two widths, both leaks): 47 and 52 px past the screen each time. Not a mock artefact: the popover is pinned 12 px from the right edge as a real menu bar panel is. Medium (clipped text, not a wrong number or lost state, so not high).
- F08r: re-read runs/full.json (Dec 18 `push_screen` `failed`); diamonds drawn 0 in 6 states on fresh loads. Medium.
- R5-03: seen only on the stress render (forced state), so it cannot be high; page size 20 is in the contract samples. Medium.
- R5-01: sizes read from computed style on 6 fresh loads (26 px, 56 px). No ruling found in docs/ (grep "small headline"). Taste row, medium.
- N06r: re-derived: 09:30 − 08:03 = 87 min → "1 h 27 min"; 09:30 − 08:00 = 90 min → "1 h 30 min". Both fields true; the page labels two events with one name. Disprove tried (a 3-minute gap is harmless): it breaks TP5 firm (one fact, one copy) on the label the round-5 fix targeted. Medium.
- N05r: demoted to low: Escape and outside click now close it (T1), so the covered step is one key away.
- My first keyboard probe reported Enter does not open the step; cause: my probe sent the key twice (keyDown with text plus a char event). Re-run with one key press: opens. Logged as a false positive of the probe (g6/key2.json).
- Dropped: sample faults in Intake card item 7.

### Lane 14 answers
(a) Outcome: the owner knows at a glance whether anything leaks now and acts on each leak. (b) Success: no open leak missed, each acted on; read from the verdict, leak list and badge. (c) Per leak: 1 click to open the how-to, 1 to Check again; 0 decisions beyond the step; the wait is a full check (G10). (d) Outside ideas (A21): re-check one repository; a notification when a leak opens; snooze a known leak with a reason; copy the exact command for the step; a weekly digest; keyboard shortcuts. A different concept: a timeline of each leak's life (opened, acted, closed) instead of a finds-per-check chart. (e) The system could re-check a repository after each push and ask for read access itself (owner limit: it never writes to a repository). (f) Edge shapes: empty, no record, engine off, partial, running all calm; 10x labels collide (R5-03); long names overflow the leak list (R5-04). (g) Machine: idle → checking → idle or stopped; engine off → Try again. A count change and a leak leaving the list should fade; nothing moves today. (h) Delight: the menu icon changes shape with the state (shield, triangle, question mark, dashed shield). (i) Every datum has its actor: the owner for leaks and access, the engine for checks.

### Directions (P5, text only; prototype not run: write)
1. Keep him fast: the panel is the whole loop; each leak row's step copies the command and re-checks that one repository.
2. Let the system decide: re-check after every push, ask for read access itself, show only what needs him; the window keeps the history.
3. Make it calm (recommended): verdict the largest type, totals one size down, every chart mark carries its scope and the labels thin out; the panel how-to stays inside the panel. Closes G6-01, R5-01, F08r, R5-03 at the lowest cost.

OPINION:
- Make the verdict the largest thing on Home; the totals are history, not the answer (R5-01).
- Keep the panel how-to inside the panel; it is the product surface (G6-01).
- Draw scope on every check and build the legend from what is drawn (F08r).
- One age for "Last check" across views (N06r).
- Thin the time labels before the page size of 20 arrives (R5-03).

COVERAGE: every finding above is NEEDS OWNER for a fix round (this review changes no file).

KEPT: verdict sentence true in every state; shaped state marks (colour never alone); stems with values; outcome icons and words for unknown checks; bounded panel with two-line leak rows; how-to that closes on Escape and outside click, one at a time; calm empty and engine-off; report line with its counts.

## (3) Counts
COUNTS blocker=0 high=0 medium=5 low=30 unanswered=0
