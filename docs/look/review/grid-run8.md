Gate: FAIL (2 medium open)

# Grid, review run 8

Report: Grid direction (docs/look/grid with docs/look/shared), REVIEW, FULL run done by one reviewer session, 2026-12-29 about 4:10 PM ET, design-review skill as installed in ~/.claude/skills/design-review.
Reviewer: independent; did not draw the page; did not read docs/look/review or any earlier report.
Served: repo root, `python3 -m http.server 8801 --bind ::1`. Port 8801 on 127.0.0.1 was already held by another session's server for a different folder (up 2 days), so the same port was used on the IPv6 loopback. Address: `http://[::1]:8801/docs/look/grid/index.html`.
Browser: one headless Chromium (Playwright), one page at a time, closed at the end. 104 page loads in the capture, 0 console errors, 0 page errors.
Pictures: `.review/grid-run8/` (not committed). Measurements: `.review/grid-run8/capture.json`, `.review/grid-run8/skeptic.json`.

Findings per level: VISUAL 0, UI 4, UX 3, WORKFLOW 1, PRODUCT 0. Not flagged shallow: the work loop (see what is open, open the how-to, Check all now, Stop, open a repository) was walked read only.

## Intake (P0)

- Surface: dashboard or status page, drawn as a Mac app window with a menu bar panel. Lanes from the dashboard column of runbook 7.1.
- Job: the owner sees in a glance whether a leak is open in any watched repository, and what to do next about each one. Source: the review brief (the four owner reasons, "can he see what is open and what to do next") and the header of `view.mjs`. No program doc was read for the job, so the job is UNCONFIRMED. Both readings were tested: work page (To do and next steps) and status page (verdict and grid).
- Who: the owner, at a glance from the menu bar, then in the window.
- Can I rest (full state, 1280 x 800): yes for the verdict ("2 leaks are open" in red at the top); no for the next step (see F1 below).
- System in force: tokens in `docs/look/shared/base.css` (light and dark sets), shared parts in `parts.mjs`.
- Pages: one page, query keys state (full, thin, empty, clear, leak, norecord, unread, running, offline), theme (auto, light, dark), view (home, repos, rules), menu=1.
- Safety: static samples, no writes. Check all now and Stop change only page memory.
- Themes declared: light and dark (`prefers-color-scheme` and `data-theme`); both run.

## Run table

### Phases

| Phase | Result | Evidence |
|---|---|---|
| P0 Intake | pass (job UNCONFIRMED, both readings tested) | this report, Intake |
| P1 Capture | pass: 2 widths x 2 themes x 9 states x home, plus repos and rules for 4 states, plus menu=1 for every state; flows, tab walk, width change, zoom, failed and slow reads, reduced motion, print, forced colours, scripts off | `.review/grid-run8/capture.json`, `/tmp/grid-run8-capture2.log` |
| P2 Lanes | pass (all lanes below have a row) | lane table |
| P3 Judge | pass: 8 findings with rule, evidence, probe | Findings |
| P4 Skeptic | pass: F1 and F2 re-run on fresh loads, 2 times each at 1280 and 390; both reproduced; Stop and menu checks re-run separately | `.review/grid-run8/skeptic.json`, `/tmp/grid-run8-skeptic.log`, `/tmp/grid-run8-stop.log` |
| P5 Improve | pass: fix per finding, three directions in text below; prototype not run: review only, no edits allowed under docs/look | Findings, Directions |
| P6 Verify | not run: no fix was made in this run (review only); each fix names its probe for the builder | Findings |
| P7 Report | pass | this file |

### Lanes

| Lane | Result | Evidence |
|---|---|---|
| 1 Taste and defaults | pass, with F6 (low) | `d-light-full-home.png`, `d-dark-full-home.png` |
| 2 Information and data truth | pass: every number reconciled (below) | `capture.json` text per state |
| 3 States | pass: 9 states, failed read, slow read, scripts off all reached and honest | `d-light-*-home.png`, `d-flow-failed-read.png` |
| 4 Interaction | finding F1 (medium), F4 (low), F5 (low) | `skeptic.json`, `/tmp/grid-run8-stop.log` |
| 5 Motion | pass: spin only while running; reduced motion stops it (animation none) | `capture.json` flows.reducedMotion |
| 6 Design-system drift | pass: one token set, one tag shape set (ok, leak, warn, mute), one focus ring (2 px #0a62d6) on every stop of the tab walk | `capture.json` flows.d.tabwalk |
| 7 Copy | finding F7 (low) | `d-light-clear-home.png` |
| 8 Landing narrative | does not fit: not a landing page | n/a |
| 9 3D and canvas | does not fit: no canvas | n/a |
| 10 Access and performance | finding F1 (medium); contrast pass (0 text under 4.5:1 or 3:1 large, all 104 loads, both themes); text floor pass (no text under 12 px); targets pass at 24 px; accessibility-tree check: landmarks, labelled grid region, row and column headers, sr text per cell present (limits: no live-region speech, no VoiceOver role speech) | `capture.json` low, small, smallTargets |
| 11 Workflow UX | pass with A24 note | `d-flow-howto.png` |
| 12 Responsive (practice defaults) | findings F3 (low), F8 (low); no page scroll sideways at 390 or at 320 with root font 200 percent | `p-light-full-home.png`, `zoom-320.png` |
| 14 Product, outcome, workflow | finding F2 (medium) | `skeptic-d-fold.png` |
| Native Mac window | not run: no runbook lane for a native window and this direction is an HTML drawing, not a native window. Checked by hand against Apple's Human Interface Guidelines: menu bar extra with a shape that changes by state and a count (fits HIG); a panel that does not close on a click outside (HIG: menu bar extras close when the user clicks elsewhere, F5); a filled blue "Check all now" in the window toolbar (HIG prefers plain toolbar items; low, not filed); view switch as a segmented control in the toolbar (fits HIG) | `p-dark-full-menu.png`, `d-light-full-menu.png` |

### Attack questions

| # | Result | Evidence |
|---|---|---|
| A1 Five-second test | pass: "2 leaks are open" at 28 px in the top third at both widths | `d-light-full-home.png` |
| A2 Can I rest | pass: verdict, pill and menu bar count agree in every state | `capture.json` verdict, pill, mbar |
| A3 Is anything red | pass: one red verdict; To do and "Cannot read" list every fault | `p-dark-full-menu.png` |
| A4 Distant read, click in | pass: a leak cell opens the repository with its finds (one click) | `d-flow-cell-to-repos.png` |
| A5 Reconcile | pass (answered in lane 2): see Numbers | `capture.json` |
| A6 Lying signal | pass: running ring only while checking; Stop returns "Stopped" and Check all now | `d-flow-stop-click.png` |
| A7 Stranger explainer | pass: each next step opens a how-to in words | `d-flow-howto.png` |
| A8 Trace the logic | pass: the two sample conflicts are stated in words with how to settle them | `d-light-full-home.png` |
| A9 First-time visitor | pass (read-only part) | `d-flow-howto.png` |
| A10 Expert in a hurry | finding F1 | `skeptic.json` |
| A11 Hostile network | pass: failed read says so and Try again works; slow read shows "Reading the contract samples"; Engine off state shows its banner | `d-flow-failed-read.png`, `d-light-offline-home.png` |
| A12 10x and 0x | 0x pass (empty, no record); 10x and 200-character name: not run, needs seeded data | `d-light-empty-home.png` |
| A13 Tab away and back | does not fit: static samples, ages are computed from the sample's own time, no live clock | n/a |
| A14 Refresh | pass: view and repository survive a reload (state in the address) | `capture.json` flows.d.reload |
| A15 Double click, back, deep link | finding F4 (back); deep link pass | `capture.json` flows.d.back |
| A16 Wrong order | pass: Stop shows only while a check runs; step "Check again" buttons are disabled while running | `capture.json` flows.d.afterCheck |
| A17 Pre-mortem | finding F2: on a 1280 x 800 window the next steps sit below the window's fold, so the grid of green ticks is what he reads | `skeptic-d-fold.png` |
| A18 Remove one | finding F6 | `d-light-full-home.png` |
| A19 Cheap or expensive | pass: one radius family, hatch for unknown, no glow or gradient text | `d-light-full-home.png` |
| A20 Error-looking layout | pass: the grid fills the window width (1026 px of 1026) | `capture.json` grid |
| A21 Different concept | answered in lane 14 (d): see Directions | Directions |
| A22 Who calls whom | does not fit: no system diagram | n/a |
| A23 Code or AI | does not fit: no model output on the page | n/a |
| A24 Self-diagnosis | pass (answered in lane 11): the page names each conflict; the engine could settle them by a re-check on its own after read access is given (note, not filed) | `d-light-full-home.png` |
| A25 Honest to what is built | pass: only contract fields are drawn; unknown reads as words | Numbers |
| A26 Two layers | does not fit: no 3D view | n/a |
| A27 Adversarial text | pass: every sample string goes through esc(); a script in the state key falls back to Full and is not drawn | `capture.json` flows.badQuery |
| A28 Reduced everything | pass: reduced motion stops the spin; forced colours keep every shape and word; print shot clean; scripts off shows one sentence | `forced-colors.png`, `print.png`, `noscript.png` |
| A29 Bar page | does not fit: not a the owner tools tool page | n/a |
| A30 Old way | finding F5 (the panel is a re-drawn div; the platform popover gives click-outside close and top layer by itself) | `/tmp/grid-run8-stop.log` |

## Numbers (every number on the page is in contract/samples)

Every number token in the window, the menu panel and the menu bar was read from the DOM for each state at 1280 in light and compared with the number values of that state's sample files. Each token not found as a raw value was traced: day numbers of `started_at` dates (Dec 16 to 20), the menu bar clock 4:30 AM (`generated_at` 09:30Z in ET), ages from `age_ms` or `generated_at` minus `finished_at` (1 d, 2 h, 10 min, 1 h 27 min, 1 h 30 min), durations from `duration_ms` (2 min 56 s, 2 min 50 s, 3 min 0 s, 800 ms, 2 s), and "5 shown of 12" / "6 shown of 12" (rows in `runs/full.json`, with the stale running row left out when the report is finished, of `status.totals.runs` 12). No number is made up. Five re-derived: open leaks 2 = `status.open_now` = 2 To do rows = 1 + 1 leak cells; "5 of 5 repositories checked, 1 of them not readable, 2 leaks found" = `report/full.json`; "9" checks in All clear = `status/all-clear.json totals.runs`; "1 leak is open" in Leak open = `status/leak-open.json`; "Checking 0 of 5" = `report/no-record.json` as the live report.

Unknown is never drawn as zero or clear: a not-checked or unreadable repository is one merged hatched cell with words ("Not checked yet", "Cannot read this repository") across all seven checks, never a tick; a run with no total reads its reason ("Engine not running", "Not checked"); "None found" turns into "None in the repositories read" when a repository was not read; No record and Engine off draw no grid and no numbers. Checked in every state, both widths.

## The four owner reasons

| Reason | Answer |
|---|---|
| design-review (look and taste) | Pass with one note. Calm window, one red for leaks, shape plus word on every status (triangle, tick, diamond, ring), hatch for unknown, both themes measured with no contrast fault. F6 (the verdict is said twice on Home) is the one taste row. |
| Information design | Pass with F2. Answer first (verdict sentence, then the last-check line, then conflicts in words), every fact from one contract field. The order inside the window puts the grid before the next steps on a wide window, which hides the work (F2). |
| Data visualization | Pass. A 7 checks x N repositories matrix with counts only where a check found something; unknown columns are merged and hatched so they cannot be read as clear; the sticky first column keeps the check names in view when the grid scrolls sideways on a phone. History is a list of cards, not a chart: fine for 1 to 6 checks. |
| Actionability (can he see what is open and what to do next) | Partly. What is open: yes, at once, in every state and in the menu bar panel. What to do next: each leak has a named step ("Replace the secret", "Remove it from the files", "Give read access") with a how-to and Check again; on a phone the To do comes first. On a 1280 x 800 desktop the next steps start below the window's fold (F2), and a keyboard user who presses Check all now loses focus (F1). |

## Findings

| id | page, state, width | severity | class | lane | one line |
|---|---|---|---|---|---|
| F1 | home, full and running, 1280 and 390 | medium | A | 10 access, 4 interaction | Focus drops to the page body after Check all now |
| F2 | home, full, 1280 x 800 | medium | B | 14 product | The next steps start below the window's fold on a desktop |
| F3 | home, every state, 390 | low (practice default) | B | 12 responsive | A scroll pane inside a scrolling page on a phone |
| F4 | repos after a cell click | low | B | 4 interaction (A15) | Back leaves the app instead of returning Home |
| F5 | menu=1, every state | low | A | native window, A30 | The menu bar panel does not close on a click outside |
| F6 | home, every state | low | B | 1 taste (A18) | The verdict is said twice in one view |
| F7 | home history, clear and unread | low | A | 7 copy | "3 min 0 s" |
| F8 | every view, 390 | low (practice default) | B | 12 responsive | 33 of 34 targets under 44 px tall on a phone |

### F1 Focus drops to the page body after Check all now (medium)
- Current: focus Check all now in the title bar and press Enter (or click it). The page redraws and `document.activeElement` is BODY. Measured 4 of 4 fresh loads, 1280 and 390, keyboard and mouse. Pressing Enter again does nothing, so the keyboard path to Stop is lost. Evidence: `.review/grid-run8/skeptic.json` (f1.tag BODY, f1b BODY), `capture.json` flows.d.afterCheck and afterStop.
- Cause (read from `shell.mjs`): the redraw looks for the first `[data-action="check"]` to focus again; in the running state that is the disabled "Check again" button inside a To do how-to, so focus() does nothing and the fallback to Stop never runs.
- Result: a keyboard or screen-reader user loses their place on the main action of the page.
- Expected: lane 10 (keyboard reach, no lost focus), F4 rows (focus kept across a rebuild).
- Fix: when restoring focus, skip disabled controls, or look for the replacement (Stop) first when the old key was a check or stop action. Probe: focus `.titlebar [data-action=check]`, press Enter, expect `document.activeElement` to be the Stop button.
- Skeptic: reproduced 2 of 2 fresh loads at each width; not a load race (150 ms after draw, same result on the second load); not a fixture (same code path on every state with a To do). Stop by click returns focus to Check all now correctly (`/tmp/grid-run8-stop.log`).

### F2 The next steps start below the window's fold on a desktop (medium, layout cap)
- Current: full state at 1280 x 800. The window's scroll pane ends at y 781; the grid runs y 293 to 657; the first To do row starts at y 743 and ends at 811, so no next step is fully visible and the second and third rows (743, 819, 980 tops) are below. Evidence: `.review/grid-run8/skeptic-d-fold.png`, `skeptic.json` d-1 and d-2.
- Result: on the desktop the owner sees what is open (verdict, grid) but must scroll inside the window to see what to do next. The phone order (To do first) does answer this.
- Expected: answer-first and actionability (lane 14 (b), A17): the next step for an open leak sits in the first view.
- Fix: put To do before the grid on a wide window too when a leak is open, or place To do beside the grid (two columns at 1280), or cut the grid height (the seven all-tick rows of the clear repositories could fold to one line). Probe: at 1280 x 800, full state, expect the bottom of the last `.o-todo li` at or above the bottom of `main.body`.
- Skeptic: reproduced 2 of 2 fresh loads; the numbers are layout, not data, so no live movement; a ruling may set grid first on a desktop (the commit log says so), so this is class B with the measured cost for the owner to weigh, not a fix to make without his word.

### F3 A scroll pane inside a scrolling page on a phone (low, practice default)
- Current: at 390 x 844 the window body scrolls on its own (client 654 px, content 1807 px) inside a page that also scrolls (930 of 844). The grid starts at y 920 inside the pane. Evidence: `skeptic.json` p-1, `p-light-full-home.png` (full-page shot ends at the window, the grid is hidden inside it).
- Fix: below 760 px let the window grow to its content and drop the inner scroll. Probe: at 390, expect `main.body` scrollHeight equal to clientHeight.

### F4 Back leaves the app instead of returning Home (low)
- Current: a leak cell opens Repositories, but the address is changed with replaceState, so Back goes to the page before the app (about:blank in the test). Evidence: `capture.json` flows.d.back.
- Fix: pushState on a view change, popstate redraws. Probe: open home, click a leak cell, go back, expect view=home.

### F5 The menu bar panel does not close on a click outside (low)
- Current: with menu=1, a click in the window body leaves the panel open (count 1). Escape and the icon close it. Evidence: `/tmp/grid-run8-stop.log`.
- Expected: HIG menu bar extra behaviour; A30 (the platform popover gives light dismiss and top layer by itself).
- Fix: use the popover attribute (or close on a pointer down outside). Probe: open menu, click `main.body`, expect no `.popover`.

### F6 The verdict is said twice in one view (low, taste)
- Current: on Home the title bar pill ("2 open") sits 60 px above the heading "2 leaks are open"; the menu bar count says it a third time. Evidence: `d-light-full-home.png`.
- Fix: hide the pill on Home, keep it on Repositories and Rules. Probe: Home, expect one element that states the open count in the window.

### F7 "3 min 0 s" (low, copy)
- Current: a duration of exactly 180000 ms reads "3 min 0 s" in the history. Evidence: `d-light-clear-home.png`.
- Fix: drop a zero seconds part ("3 min"). Probe: All clear state, history text has no " 0 s".

### F8 33 of 34 targets under 44 px tall on a phone (low, practice default)
- Current: at 390, every target is at least 24 px (pass) but 33 of 34 are under 44 px. Evidence: `capture.json` p-light-full-home targets44.
- Fix: 44 px minimum height for buttons and links below 760 px. Probe: at 390, count targets under 44 px, expect 0.

## Directions (P5, text only)

1. Keep him fast: To do on top at every width when a leak is open, the grid below as proof; one key to Check all now. Moves F1, F2.
2. Let the system decide: after read access is given or a file is removed, the engine re-checks that one repository by itself and the conflict lines disappear; the page shows only what still needs him.
3. Make it calm: when nothing is open the window shows only the verdict and a one-line history; the grid opens on demand.
Recommended: 1, because it closes both medium findings with no new parts. Prototype not run: review only.

## Coverage

| finding | outcome | reason | next step |
|---|---|---|---|
| F1 | NEEDS OWNER (builder) | review only, no edits | fix in shell.mjs focus restore |
| F2 | NEEDS OWNER | may touch an earlier ruling on desktop order | owner picks To do first or side by side |
| F3 | NEEDS OWNER (builder) | practice default | window grows on phone |
| F4 | NEEDS OWNER (builder) | review only | pushState on view change |
| F5 | NEEDS OWNER (builder) | review only | popover light dismiss |
| F6 | NEEDS OWNER (builder) | review only | hide pill on Home |
| F7 | NEEDS OWNER (builder) | review only | duration format |
| F8 | NEEDS OWNER (builder) | practice default | 44 px targets on phone |

Census: controls found on Home, full: 34 (12 specimen chips, menu bar icon, 3 view tabs, Check all now, grid region, 5 repository links, 2 leak cells, 3 To do repository links, 3 next-step disclosures, plus history). Surfaces opened: menu bar panel, 3 how-to disclosures, Repositories with a repository open, Rules, failed-read alert, Stopped state. Surfaces not reachable: none. Not run: 10x data and a 200-character name (needs seeded data); P6 verify (no fix made); a real screen reader; Jev calls (no the helper runner helper was used; every determination is this reviewer's own judgment, Jev hit rate 0 of 0).

Phone rules are practice defaults.

COUNTS blocker=0 high=0 medium=2 low=6 unanswered=0
