Gate: FAIL (5 medium findings open)
Report: Spillproof Mac app look, direction Roster, FULL review read only, round 7, 11:23 AM EST 2026-12-29, [removed] runbook as installed. Fresh reviewer.

Shots: `.review/shots4/rost7-*` (46 files). Scripts and raw results: `.review/r7/` (shot.sh, phone.sh, cdp.mjs, cdp2.mjs, cdp3.mjs, ax.mjs, cdp-results.json, cdp2-results.json, cdp3-results.json, ax-full-home.txt, contrast.txt, hig/*.txt). No file outside `.review/` was changed.

Findings per level: VISUAL 5, UI 12, UX 3, WORKFLOW 1, PRODUCT 2 (23). Census: 35 controls found in the full state (3 tabs, Check all now, 9 state chips, 3 theme chips, menu bar item, 4 repository links on Home, 5 table row links, 3 leak steps, 3 Check again, 2 menu panel rows, the panel's Check all now), plus Stop and Try again, which take the place of Check all now; surfaces opened 6 (leak how-to on Home, how-to in the inspector, menu panel, running state after Check all now, stopped note after Stop, inspector for each row); not reachable 1 (File / View / Window / Help menus: drawn text, no control).

## The four rejection reasons, judged by name

| Reason | Verdict now | Why (evidence) |
|---|---|---|
| [removed] craft | Better, not done | Clean two columns, drawn chevrons, honest unknown marks, no layout jump. Still: history cells wrap to 2 or 3 lines (R7-04), focus falls to the page after Check all now (R7-05), dead CSS from three earlier layouts (R7-14). `rost7-full-light-home-900.png`, `cdp-results.json` T2 |
| Information design | Good, two faults | Coverage line, range said once, "None in the repositories read", unknown never 0. Faults: the chart and the table under it repeat the same checks (R7-03); "Last check" shows two ages for one check (R7-02). `rost7-full-light-home-1280.png`, `rost7-full-light-repos-1280.png` |
| Data visualization | Still the weakest part | One bar per check on a day axis with folded idle days and unknown marks is correct, but at sample volume it is mostly zero ticks, it covers a different window than the totals beside it, and at 20 checks it paints over the Open now column (R7-01). `rost7-cdp-stress20-home.png` |
| Actionability | Good | Each open leak has its step one click away, a how-to, and Check again; an unreadable repository has Give read access. Faults: Check again silently checks every repository (R7-09); focus lost after acting (R7-05). `rost7-cdp-home-step-open.png` |

## Round 3 high and medium findings, checked again

| Round 3 id | Now | Evidence |
|---|---|---|
| F6 no real time chart | Fixed: day axis, idle days folded, "not loaded" band, coverage line, no bars in table rows | `rost7-full-light-home-1280.png` |
| N11 step as collapsed section, typed arrows, 94 px jump, Check again hidden | Fixed: CSS-drawn chevron, how-to is a popover (next section moved 0 px), one open at a time, Escape and outside click close it. Check again sits in the how-to by design | `cdp-results.json` T1 (nextSectionMovedPx 0, openAfterEscape 0, openAfterOutsideClick 0) |
| N13 Rules said "None found" with a repository unread | Fixed: "None in the repositories read" | `rost7-unread-light-rules-1280.png` |

## Intake card (P0)

1. Surface: native Mac app mock (window + menu bar item), dashboard/status type. Lanes per 7.1 dash/status column.
2. Job (from the brief, owner words): show in one glance whether any watched repository leaks now and how watching went over time, then let the owner act on each leak. Confirmed by owner words in the brief.
3. Who: the owner, at his Mac, on return after pushes or when the menu bar icon turns.
4. Can I rest: the titlebar pill says "2 open" in rust with a triangle; covering all but the top third leaves the pill and the history strip. Answer readable, small.
5. System: `docs/look/shared/base.css` tokens, `parts.mjs` shared parts. One system.
6. Pages: Home, Repositories, Rules, menu panel; 9 sample states, 3 themes.
7. Safety: local mock on sample data; actions are mock only (Check all now changes UI state only), so the walk could click every control.
8. Budget: FULL, one reviewer, headless Chrome.

## Lane 3 state machine (drawn from the page)

```
  +-----------+  hook in a repo   +-------------+  Check all now  +----------+
  |  Empty    | ----------------> |  No record  | --------------> | Checking |
  | (Check    |                   | (one line)  |                 | 0 of N   |
  | disabled) |                   +-------------+                 +----------+
  +-----------+                                                    |   |   ^
                                  +--------------------+  ends     |   |   | Check all now /
  +-------------+  Try again      | Idle: clear |      | <---------+   |   | Check again
  | Engine off  | --------------> | partial | leak     | ------------------+
  | (Try again) |                 +--------------------+    Stop         |
  +-------------+                          ^                             v
                                           +------------- Stopped note (stays until next action)
```
Differs from the job: in the mock, a check started by the button never ends and adds no row to the history (the sample "Check runs" state does add a row); recorded as a mock limit, not a finding.

## RUN TABLE

| step | result | evidence file |
|---|---|---|
| P0 Intake | pass | this report, Intake card |
| P1 Capture | pass | `.review/shots4/rost7-*` (9 states light, 3 views, dark, menu, 900/1000/1100/1280/1500 px, phone 390), `.review/r7/cdp-results.json` |
| P2 Lanes | pass | lane rows below |
| P3 Judge | pass | Findings section |
| P4 Skeptic | pass | Skeptic section (5 mediums re-run, 1 demoted) |
| P5 Improve | pass (three directions in text; prototype not run: the brief forbids changing repository files) | Directions section |
| P6 Verify | pass (round 3 fixes re-checked on fresh loads; no new fix to verify) | Round 3 table, `cdp-results.json` T1 |
| P7 Report | pass | `.review/roster-report.md` |
| Lane 1 taste and defaults | fail:R7-04 | `rost7-full-light-home-1280.png`, `rost7-full-light-home-900.png` |
| Lane 2 information, data truth | fail:R7-02 | `rost7-full-light-home-1280.png`, `rost7-full-light-repos-1280.png`, five re-derived numbers in A5 |
| Lane 3 states, state machines | pass | state diagram above; `rost7-{empty,norecord,offline,running,unread,clear}-light-home-1280.png` |
| Lane 4 interaction, transitions | fail:R7-08 | `cdp-results.json` T5 (openAfterOutsideClick true) |
| Lane 5 motion and delight | pass (spinner only, stops under reduced motion; no routine motion over 300 ms) | `cdp2-results.json` A28.reduced (animation none) |
| Lane 6 design-system drift | fail:R7-14 | `docs/look/roster/style.css` lines 4-9, 15+67, 18, 20-26, 32, 38+58, 50+69, 59, 61-62, 64+69; `view.mjs` lines 1, 7, 11, 55 |
| Lane 7 copy, voice, brand | fail:R7-12 | `rost7-leak-light-home-1280-menu.png` ("1 open" pill, "1 leak is open" panel) |
| Lane 8 landing narrative | does not fit: an app window, not a landing page | n/a |
| Lane 9 3D and canvas | does not fit: no canvas or 3D scene | n/a |
| Lane 10 access and performance | fail:R7-05 | `cdp-results.json` T2, `cdp2-results.json` K1, `r7/contrast.txt` (all text pairs 5.1 to 8.2), `r7/ax-full-home.txt` (65 KB, first paint 36 ms). Accessibility-tree check run via CDP; limits: no live-region announcements, no VoiceOver speech |
| Lane 11 workflow UX | fail:R7-09 | `cdp-results.json` T1.titlebarAfterCheckAgain "Checking 0 of 5"; `contract/samples/actions/start-request.json` (no scope) |
| Lane 12 responsive (practice default) | fail:R7-07 | `rost7-phone-full-light-home.png`, `cdp-results.json` T7 (main 430 > 374 at 390; 81 elements past edge at 320) |
| Lane 13 attack battery | pass (merged into rows A1 to A30) | A rows below |
| Lane 14 product, outcome, workflow | fail:R7-03 | Lane 14 section; `rost7-full-light-home-1280.png` |
| Dark mode (page declares a dark theme) | pass | `rost7-full-dark-home-1280.png`, `rost7-leak-dark-repos-1280.png`, `r7/contrast.txt` dark rows |
| Native Mac window | not run: the mock is HTML, not a native window; checked by reading Apple HIG (the-menu-bar, popovers, segmented-controls, accessibility, windows, tab-views) instead, which gave R7-08 and R7-18 | `.review/r7/hig/*.txt` |
| Click test: leak step opens | pass | `rost7-cdp-home-step-open.png`, `cdp-results.json` T1 (openAfter 1), `cdp2-results.json` K1 (Enter and Space open) |
| Click test: Check all now starts | pass (and Stop stops) | `rost7-cdp-check-all-now.png`, `rost7-cdp-after-stop.png`, T2 |
| Click test: tab change | pass (aria-current moves, address keeps view and repository, deep link restores) | `rost7-cdp-repos-row.png`, T3, T3_deeplink |
| Click test: state chip | pass | `rost7-cdp-chip-leak-dark.png`, T4 |
| Click test: Escape closes the panel | pass (menu panel and how-to; focus stays on the menu item) | T5.openAfterEscape false, K3.afterEscape 0 |
| A1 Five-second test | pass | `rost7-full-light-home-1280.png` (tabs, "2 open", Checks chart in top third) |
| A2 Can I rest | pass | `rost7-clear-light-home-1280.png` ("No leaks open" pill), `rost7-unread-light-home-1280.png` ("Not every repository read") |
| A3 Is anything red | pass | `rost7-full-light-home-1280.png` (pill + Open now + Needs a look in one column) |
| A4 Distant read, then click in | fail:R7-22 | `rost7-full-light-home-1280.png` |
| A5 Reconcile (answered in lane 2) | fail:R7-02 | re-derived: pill 2 = open_now 2 = 2 rows; leaks found 5 = 3 + 2 by kind; repositories 5 = 5 table rows; Dec 20 bar 2 = runs[1].finds.total; Home age 1 h 27 min = 09:30 - 08:03 finish, inspector 1 h 30 min = 09:30 - 08:00 start (R7-02) |
| A6 Lying signal | fail:R7-02 | same check, two "Last check" ages |
| A7 Stranger explainer | pass | `rost7-full-light-home-1280.png` (Checks 14 vs Repository checks 56 is explainable with the scope column) |
| A8 Trace the logic | pass | Scope column and bar tooltips name each check's scope and outcome |
| A9 First-time visitor (read-only part) | pass | `rost7-cdp-home-step-open.png` (leak to step to how-to in 1 click) |
| A10 Expert in a hurry | fail:R7-05 | T6 tab walk (11 stops in the window, sensible order), T2/K1 focus to BODY |
| A11 Hostile network | pass (engine off: one sentence plus Try again, no stale numbers; partial failure of one part is not reachable: the mock loads all parts together) | `rost7-offline-light-home-1280.png` |
| A12 10x and 0x (read-only part) | fail:R7-01 | `rost7-cdp-stress20-home.png`, `rost7-cdp-stress-home.png`, `cdp3-results.json` (main 2015 px in 1080), `rost7-empty-light-home-1280.png` |
| A13 Tab away and back | not run: the samples are fixed and the mock does not poll, so the age on return cannot change; ages are measured from status.generated_at (code read, `parts.mjs` lastCheckAgo) | `docs/look/shared/parts.mjs` |
| A14 Refresh (read-only part) | pass (state, theme, view, repository kept in the address; open how-to and mock check reset, as expected) | T3.url, T3_deeplink |
| A15 Double click, back, deep link (read-only part) | pass (second click lands on the status text, no double start; deep link restores the repository) | T2, T3_deeplink |
| A16 Wrong order (read-only part) | pass (Check again disabled while a check runs; Stop only while running) | T2.stepCheckAgainDisabled [true,true,true] |
| A17 Pre-mortem | fail:R7-02 | a month on, he sees 1 h 27 min on Home and 1 h 30 min on the repository and trusts neither |
| A18 Remove one | fail:R7-03 | chart and table repeat; inspector kind bars add nothing (R7-15) |
| A19 Cheap or expensive | fail:R7-04 | `rost7-full-light-home-900.png` (three-line dates) |
| A20 Error-looking layout | pass | `rost7-leak-light-home-1280.png` (sparse but each region labelled) |
| A21 Different concept (answered in lane 14 d) | pass | Lane 14 section |
| A22 Who calls whom | does not fit: no system diagram on the page | n/a |
| A23 Code or AI | does not fit: no model output; the engine counts in code | n/a |
| A24 Self-diagnosis (answered in lane 11) | pass (the pre-push hook re-checks without the app; the unread repository is named with its fix) | `rost7-unread-light-home-1280.png` |
| A25 Honest to what is built | pass (every number from a contract field; how-to text is app copy keyed by next_step) | `docs/look/shared/data.mjs`, `contract/facts.json` |
| A26 Two layers, one language | does not fit: no 3D view | n/a |
| A27 Adversarial text (read-only part) | pass (every name goes through esc(); 200-character and accented names render as text) | `rost7-cdp-stress20-home.png`, `view.mjs` |
| A28 Reduced everything | fail:R7-11 | `rost7-cdp-a28-reduced.png` (pass), `rost7-cdp-a28-print.png` (pass), `rost7-cdp-a28-forced.png` (bars vanish). Scripts off: does not fit (the mock reads samples by script; a native app has no such mode) |
| A29 Bar page test | does not fit: not a [removed] tool page | n/a |
| A30 Old way | fail:R7-13 | `docs/look/shared/shell.mjs` lines 62-65, 78; `base.css` .howto-box |

## Findings (most severe first)

Each: id | severity | lane or A | evidence | observation | exact fix.

**R7-01 | medium | A12, lane 2 data viz, lane 12 | `rost7-cdp-stress20-home.png`, `rost7-cdp-stress-home.png`, `cdp3-results.json`** (UI)
With 20 checks (two a day; 20 is the page size the leak-open sample uses) the strip is 2015 px wide inside a 1080 px main and paints over the Open now column: bars cover "Replace the secret" and the second leak row. At 60 checks, 2743 px. Cause: `.ds{flex:1 0 64px}`, `.dbars li{width:34px}`, `.dbars{gap:14px}`, and `.colL` lets content overflow. Seen only with seeded data, so capped at medium.
Fix: `roster/style.css`: `.cols > *{min-width:0}`, `.colL{overflow:hidden}`, `.ds{flex:1 1 0;min-width:0}`, `.dbars{gap:clamp(2px,0.6vw,14px)}`, `.dbars li{width:auto;flex:1 1 0;max-width:34px;min-width:3px}`; in `view.mjs` strip(), drop the `.sv` number above a bar when the day holds more than 3 checks (the count stays in the tooltip).

**R7-02 | medium | lane 2, A5, A6, A17 | `rost7-full-light-home-1280.png` ("Last check 1 h 27 min ago"), `rost7-full-light-repos-1280.png` ("Last check 1 h 30 min ago")** (UX)
One check (started 08:00, finished 08:03 UTC) shows two ages under one name: Home reads `report.finished_at`, the repository table and inspector read `repositories[].last_check` (the start). The history row says 3:00 AM.
Fix: `parts.mjs` lastCheckAgo(): age from `r.started_at` (a check_now fact), with finish time and duration in the tooltip ("Finished 3:03 AM, took 3 min"). Then all three places read 1 h 30 min and 3:00 AM.

**R7-03 | medium | lane 14, A18 | `rost7-full-light-home-1280.png`, `rost7-running-light-home-1280.png`** (PRODUCT)
The chart and the table under it show the same checks with the same facts (day, result mark, leaks found); the table adds scope and repository count, which the bar tooltip already holds (scope). He asked for "a history of runs or graph": one form.
Fix: `view.mjs` history(): return `strip(d)` only on Home; add `repositories_checked` to the bar tooltip text; keep the full table on the Repositories tab or behind the coverage line as "All checks".

**R7-04 | medium | lane 1 (DN04, DN16), A19 | `rost7-full-light-home-1280.png`, `rost7-full-light-home-900.png`, `rost7-leak-light-home-1280.png`** (VISUAL)
History cells wrap: "Checked (EST)" header, "Dec 20 / 3:00 AM", "All / repositories", "Engine not / running"; at 900 px the date takes three lines and rows reach about 74 px.
Fix: `roster/style.css`: `.colL .tbl th, .colL .tbl td{white-space:nowrap}`; `data.mjs` SCOPE short words in this table ("All", "One", "Push"); time as "3 AM" when minutes are 00. (Moot if R7-03 removes the table.)

**R7-05 | medium | lane 10, A10 | `cdp-results.json` T2.focusAfterClick "BODY", `cdp2-results.json` K1.focusAfterCheckByKey "BODY", K1.focusAfterEscape "BODY"** (UI)
After Check all now (click or Enter) the button is replaced by Stop and focus falls to the page; after Escape from inside an open how-to, focus also falls to the page. Keyboard users lose their place.
Fix: `shell.mjs` draw(): when the saved selector finds nothing, map `[data-action="check"]` to `[data-action="stop"]` and back, then focus it; in the keydown handler, before closeSteps, if `document.activeElement.closest("details.step[open]")`, focus that details' `summary`.

**R7-06 | low | lane 1 (DN04, DN17, DN26) | `rost7-full-light-repos-1280.png`, `cdp-results.json` T9_truncated** (UI)
For sample-kit and sample-site the row says the state three times and clips the last: "Not checked yet / Not checked yet / Not che…", "Cannot read / Cannot read / Cannot r…".
Fix: `view.mjs` repoList(): Checked and Finds cells for `not_checked` and `unreadable` read "Unknown" (quiet); the reason stays in the State tag.

**R7-07 | low (practice default) | lane 12 | `rost7-phone-full-light-home.png`, `rost7-phone-leak-light-repos.png`, T7** (UI)
At 390 and 320 the one-column grid grows to the strip's width (430 px in 374), so the totals numbers sit off the right edge; on Repositories the Checked column clips "1 h 30 …".
Fix: `roster/style.css` in the 720 px query: `.cols{grid-template-columns:minmax(0,1fr)}`, `.strip{overflow-x:auto}`, and add `hide-s` to the Checked column.

**R7-08 | low | lane 4, native window (HIG popovers) | T5.openAfterOutsideClick true** (UI)
The menu panel stays open on a click outside it; HIG: "a popover generally closes when people click or tap outside its bounds".
Fix: `shell.mjs` click handler: if `ui.menu` and the target is not inside `.popover` or `.mb-item`, set `ui.menu=false` and draw.

**R7-09 | low | lane 11 | T1.titlebarAfterCheckAgain "Checking 0 of 5"; `contract/samples/actions/start-request.json`** (WORKFLOW)
"Check again" in a leak's how-to starts a check of every repository (the start action has no scope); the label suggests this leak only.
Fix: `parts.mjs` nextControl(): label "Check all again"; HOWTO texts end "Then check all again."

**R7-10 | low | lane 10 (DN20) | T6_chartFocusable 0, T6_chartBarsWithTip 5** (UI)
Bar facts (time, outcome, scope, finds, duration, a Home fact in facts.json) open only on mouse hover through `title`; no bar takes keyboard focus.
Fix: `view.mjs` strip(): `tabindex="0"` on each `.dbars li` and a focus style; show the same text in a small popover on hover and focus.

**R7-11 | low | A28 | `rost7-cdp-a28-forced.png`** (VISUAL)
In forced colours the bars (background fill) vanish; only the numbers above them stay.
Fix: `roster/style.css`: `@media (forced-colors: active){.sb{background:CanvasText;forced-color-adjust:none}.sb.leak{background:Mark}}`.

**R7-12 | low | lane 7 (MA04, PD7) | `rost7-leak-light-home-1280-menu.png`** (VISUAL)
The pill says "1 open", the panel "1 leak is open", the icon label "1 leak open": one fact, three wordings, and the pill's count has no noun.
Fix: `parts.mjs` statusPill(): `${n} ${n===1?"leak":"leaks"} open`; sayHeadline(): same words.

**R7-13 | low | A30 | `shell.mjs` lines 62-65 and 78, `base.css` .howto-box** (UI)
The how-to and menu panel are hand-built (details plus absolute box plus click and Escape listeners); the Popover API gives light dismiss, Escape, top layer and one-at-a-time.
Fix: `<button popovertarget="howto-N">` with `<div popover id="howto-N">`, positioned with CSS anchor positioning; same for the menu panel. This also removes R7-08 and R7-19.

**R7-14 | low | lane 6 | `roster/style.css` lines 4-9, 15+67, 18, 20-26, 32, 38+58, 50+69, 59, 61-62, 64+69; `view.mjs` lines 1, 7, 11, 55** (UI)
Dead rules from three earlier layouts (.side*, .cells/.cell, .leak-card, .facts, .strip-ends-unused, .sub, .lc-main), declarations overridden later in the same file (.t 26 then 22 px, .ds.idle flex three times, .dbars gap 6 then 14, .note margin twice), unused `inlineBar()` and `STATE_SHAPE`, an empty `<p class="quiet cover"></p>` under the table, and a header comment that still describes a sidebar.
Fix: delete them; keep one declaration per property.

**R7-15 | low | lane 1 (DN07), A18 | `rost7-full-light-repos-1280.png`** (VISUAL)
Inspector "By kind" draws a bar beside each count normalised to the largest; with counts 1 and 1 both bars are full and say nothing.
Fix: `view.mjs` inspector(): drop `.kb`; one line "Key or token 1, File to keep private 1" as on Home.

**R7-16 | low | lane 2 (DN11) | `rost7-full-light-home-1280.png` ("open 1 d" for 26 h)** (UI)
`fmtAge` floors to days from 24 h, so 26 h reads "1 d".
Fix: `data.mjs` fmtAge(): hours up to 72 h.

**R7-17 | low | lane 10 | `r7/ax-full-home.txt` ("application: Spillproof"; no h1 on Home)** (UI)
`.window` has `role="application"`, which turns off reading mode for its tables and lists; Home has no level-1 heading.
Fix: `shell.mjs`: `role="region"` (keep aria-label) on `.window`; `view.mjs` home(): a visually hidden `<h1>Home</h1>`.

**R7-18 | low | native window (HIG accessibility: macOS minimum 20x20 pt) | T9_smallTargets ("Replace the secret" 131x18)** (UI)
The step summary is 18 px tall.
Fix: `base.css`: `.step summary{min-height:24px}`.

**R7-19 | low | lane 4 | `rost7-cdp-home-step-open.png`, T1.coveredUnderHowto** (UX)
On Home the how-to opens leftward over the chart (hides the Dec 20 bar) and covers the next leak's step, so a second step needs two clicks.
Fix: `roster/style.css`: `.colR .act .howto-box{left:0;right:auto;max-width:100%}` (opens inside the right column, under its own row).

**R7-20 | low | lane 2 (DN24) | `rost7-full-light-home-1280.png`** (UI)
The coverage line names the total but not how many are drawn: "The latest checks of 12 on record are drawn."
Fix: `view.mjs` strip(): "5 of 12 checks on record. Older ones are not loaded." from `runs.length` and `page.total`.

**R7-21 | low | A12 | `rost7-cdp-stress20-home.png`** (VISUAL)
A 200-character repository name in Open now runs past the window edge.
Fix: `roster/style.css`: `.colR .link{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom}`, full name in `title`.

**R7-22 | low | A4 (EP11, UP7), demoted by the skeptic from medium | `rost7-full-light-home-1280.png`** (UX)
The first-read place (top left) holds the history; the "leaks now" answer is a 14 px pill and the right column. Demoted: he listed the history first, and the pill does answer in one glance.
Fix: when `leaking_now.state` is yes, render Open now first in the left column and the history second; keep the current order otherwise.

**R7-23 | low | menu-bar taste (MA10, MA17) | `rost7-leak-light-home-1280-menu.png`, `shell.mjs` STATES** (PRODUCT)
The specimen has no first-run setup state, no older OS look, and no minimal recap after an automatic check.
Fix: add specimen states "First run" and "After a push check" (a pill under the icon with the result, silent when nothing changed).

### Sample faults seen (contract samples, not design; not counted)

- S1 (known): status/leak-open names sample-lib, repositories/leak-open names sample-api; status/full vs repositories/full.
- S2: `status.totals.runs` exceeds `runs.page.total` (full 14 vs 12, leak-open 3 vs 1, all-clear 9 vs 2), so "Checks 14" sits beside "12 on record".
- S3: report/leak-open says 2 of 2 repositories and 2 leaks for the 08:00 check; runs/leak-open says 5 repositories and 1 leak for the same check.
- S4: report/full says 5 of 5 checked while repositories/full has sample-kit "Not checked yet".
Fix for S2 to S4: align the samples in `contract/samples/` (and let `scripts/contract.mjs` check status totals against runs and report against runs).

## Skeptic (P4)

| Finding | Re-run on a fresh load | Disprove attempts | Result |
|---|---|---|---|
| R7-01 | Reproduced at N=20 and N=60 (two runs) | Not a ruling; page size 20 is in the samples; seeded data only | medium (forced-state cap) |
| R7-02 | Seen in full and leak-open, Home and Repositories | Fields differ by design? Same label for one event; not the known sample fault (both samples agree: start 08:00, finish 08:03) | medium |
| R7-03 | Seen in full, running, all-clear | Owner asked "runs or graph"; table adds only scope and count, already in tooltip | medium (taste cap) |
| R7-04 | Seen at 1280 (full, leak) and 900 | DN04 is firm; not a ruling exception | medium (taste cap) |
| R7-05 | Click and keyboard runs both end on BODY | Not a load race (waited 450 ms); not a mock artefact (draw() restores focus by selector and misses) | medium |
| R7-22 | Seen | His words list history first; pill answers at a glance | demoted to low |

False positives logged: T1b Enter test without key text (fixed in K1, Enter opens); T8 wrap probe counted whole rows (evidence taken from shots instead).

## Lane 14 (product)

(a) Outcome: he knows if anything leaks now and fixes it; for him. (b) Success: open leaks reach 0, time open stays short; the page shows age per leak and the open count. (c) Per leak: 2 clicks (step, Check again), 1 decision, 1 wait (full check). (d) Outside ideas: re-check one repository (needs a scope in the start action); a copyable command for rewrite history or rotation; a recap after each check that names the leaks it closed; a trend of open leaks and their time to close; a ruling "accept this" with a reason, reversible. A21: a different concept would be "a ledger of leaks from found to closed" (each leak a line with its open time), not a list of checks. (e) The engine could re-check by itself after a push (the hook does); the app could open on its own only when a new leak appears (limit: never fixes anything). (f) Edge shapes: empty, no record, engine off, one unread, 10x (breaks, R7-01), 200-character name (R7-21). (g) State machine above; a closed leak should leave its row with a short fade and the count should step down. (h) Delight: none in the loop yet; the moment a leak closes is silent. (i) Every datum is his to act on or read.

## P5 directions (text only)

1. Keep him fast: Home is Open now first (each leak with its step and a one-repository re-check), then a compact chart; table moves to Repositories. Changes: gestures per leak stay 2, the history table goes (R7-03), R7-22 resolved.
2. Let the system decide: the app stays closed; after each check a pill under the icon says what closed and what opened; Home only explains. Changes: fewer opens, needs the recap (R7-23).
3. Make it calm: one chart of open leaks over time (a line that steps up at a find and down at a fix) replaces the per-check bars; totals sit under it. Changes: data visualization answers "how watching went"; needs found/closed times in the contract.
Recommended: 1, because it fixes the open mediums with the current contract.

## Kept (delighter inventory)

Kept: rust used only for leaks; shape plus words on every state mark; dashed cell for an unknown result; hatched "not loaded" band; the coverage line; Give read access beside an unreadable repository; the how-to popover with Check again. Qualities: honest unknowns, one glance verdict in the pill, each leak with its step. Last round settled: pill instead of a sentence, two columns, inspector rows; all kept.

COUNTS blocker=0 high=0 medium=5 low=18 unanswered=0
