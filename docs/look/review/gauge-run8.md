Gate: FAIL (4 medium open)

# Gauge, review run 8

Report: Gauge direction (docs/look/gauge with docs/look/shared), REVIEW, FULL run read only, finished about 4:08 PM EST on Dec 29, 2026. Reviewer did not draw the page and did not read earlier reports. Skill: design-review (SKILL.md and runbook.md P0 to P7, check-library section 23).

Served: `python3 -m http.server 8804` at the repository root. One headless Chromium (Playwright 1.58), one page at a time, three short passes, closed at the end. Clock: America/New_York. Screenshots and raw captures: `.review/gauge-run8/` (not committed). Logs: `/tmp/gauge-run8-pass1.log`, `-pass2.log`, `-pass3.log`, `-nums.log`.

Coverage: 112 sweeps (2 widths x 2 themes x 9 states, views home, repos and rules on 5 states, menu panel on every home). 9 of 9 states reached (full, thin, empty, clear, leak, norecord, unread, running, and offline as extra). Check all now and Stop walked by keyboard and mouse in the window and the panel, at 1280 and 390, on two fresh loads each.

Findings by level: VISUAL 1, UI 2, UX 3, WORKFLOW 1, PRODUCT 0. Helpers: none spawned (the run was small enough for one session; no the helper runner call). Jev hit rate: 0 calls made, 0 answered; all class and severity calls are own judgment. Judge and skeptic ran in the same session, not as separate prompts: a deviation from runbook 9 and 10, stated here.

## Owner's four reasons

| Reason | Answer | Evidence |
|---|---|---|
| design-review (look and taste) | Pass with one note. Calm, Mac-native frame, one accent per meaning, shape plus colour on every state mark (triangle leak, diamond cannot read, ring unknown, tick clear), no gradient text, no glow, no pill-badge clutter, no decorative glyphs. Text floor met (smallest product text 12 px). Contrast passed 4.5 to 1 on every text node in both themes. Weak spot: the chart keeps 150 px of blank plot when the series is all zero (G8-04, low). | `1280-light-full-home.png`, `1280-dark-full-home-menu.png`, `capture.json` sweeps |
| Information design | Pass. Answer first: the open leaks sit at the top of the window and of the panel; the verdict ends 279 px from the top at 1280. Unknown is said in words ("Nothing recorded yet", "Engine not running", "Nothing open, but not every repository was read", "None in the repositories read"). The zone is said once ("Times in EST"). One break: the full samples disagree about sample-site, and the page shows both stories (G8-03). | `capture2.json` texts, `p3-mismatch-1280-menu-repos.png` |
| Data visualization | Partial. The lollipop line puts each check in time order, draws stopped, failed and running checks off the zero floor as words, never as zero, and names only the marks it draws in the legend. But the detail of each point (outcome, scope, duration, unknown reason) is only in a hover tooltip on a span that a keyboard, a touch or a screen reader cannot reach (G8-02). | `chart-1280.png`, `chart-390.png`, `capture3.json` chart1, chart2 |
| Actionability (what is open, what to do next) | Pass with two breaks. Each open leak carries its next step as a button that opens a short how-to and a "Check again" button; an unread repository carries "Give read access"; "Check all now" sits bottom right; a leak name opens Repositories with that row selected, and a reload keeps the view. Breaks: keyboard focus falls to the page body after Check all now or Stop (G8-01), and a double click on Check all now starts and then stops the check (G8-05). | `capture2.json` flow rows, `capture3.json` dbl1, dbl2 |

## Findings

| id | severity | lane | class | one line |
|---|---|---|---|---|
| G8-01 | medium | 10 access (A10) | A | Focus goes to the page body after Check all now or Stop |
| G8-02 | medium | 10 access, 12 responsive (A9, A30) | B | Chart point details are hover only |
| G8-03 | medium | 2 data truth (A5, A6, A17) | B | sample-site shows an open leak and "Cannot read" at once |
| G8-05 | medium | 4 interaction (A15) | A | One double click starts and stops a check |
| G8-04 | low | 1 taste (A20) | A | Blank chart plot when every check found 0 |
| G8-06 | low | 12 responsive, practice default | A | Phone tap targets 24 to 35 px |
| G8-07 | low | 12 responsive, practice default | A | Panel covers the window top at 390 |
| G8-08 | low | A28 | A | Scripts off: "Reading the contract samples…" forever |

### G8-01 Focus goes to the page body after Check all now or Stop (medium)
- Current: keyboard Enter on "Check all now" in the window (1280), in the panel (1280) and in the panel (390) leaves `document.activeElement` = BODY. The same after Stop, by keyboard in the running state and by mouse in all three places. Reproduced on two fresh loads each (skeptic). Evidence: `.review/gauge-run8/capture2.json` keys `flow1-*`, `flow2-*`, `runningStop`; `/tmp/gauge-run8-pass2.log`.
- Result: a keyboard user loses their place after the main action and must tab from the top of the page again, past the 12 sample-bar chips.
- Expected: focus stays on the control now in its place (lane 10, access: no lost focus after a rebuild; runbook 6.1 rebuild frames).
- Cause, read from source: in `docs/look/shared/shell.mjs` `draw()`, the saved selector `[data-action="check"]` and the fallback `[data-action="check"]:not([disabled])` both match the small "Check again" buttons inside the closed how-to boxes first. They are disabled while a check runs, or hidden inside a closed `details`, so `focus()` does nothing.
- Fix: give the how-to button its own key (for example `data-action="check" data-from="howto"`) or limit the restore and the fallback to `.actionbar` and `.mp-actions`, and pick only a visible, enabled button. Probe: Enter on `.actionbar [data-action=check]`, expect activeElement `[data-action=stop]`.

### G8-02 Chart point details are hover only (medium)
- Current: each check on the line is a `span` with a `title`; 0 focusable elements in `.line` (two fresh loads). The group label says "Hover a point for its details." Scope, duration and the unknown reason of a check are on no other part of Home. Evidence: `capture3.json` chart1 and chart2, `chart-1280.png`, `chart-390.png`.
- Result: on a phone, with a keyboard, or with a screen reader, the detail of a failed or stopped check cannot be read.
- Expected: hover is never the only way to a fact (runbook 8, lane 10 keyboard reach). The tooltip by `title` is the old way (A30).
- Fix: make each point a button with the tip as its name and show the same text in a small panel on focus and tap; or add a visually hidden list of the checks. Probe: count `.line button, .line [tabindex]`, expect 5 in full.

### G8-03 sample-site shows an open leak and "Cannot read" at once (medium)
- Current (state full): Home and the panel list "sample-site, Remove it from the files, File to keep private, open 2 h". The panel cell of sample-site reads "sample-site: Cannot read" with the warning diamond, no leak mark. The Repositories row says "sample-site, Cannot read" and "sample-api, 2, Key or token 1, File to keep private 1". The last-check line says "5 of 5 repositories checked" while sample-kit reads "Not checked yet". Reproduced on two fresh loads. Evidence: `capture3.json` mismatch1 and mismatch2, `p3-mismatch-1280-menu-repos.png`, `390-dark-full-home-menu.png`.
- Result: the parts do not add up (A5). The cell under-signals a repository with an open leak (A6). Pre-mortem (A17): he trusts the yellow cell, reads "cannot read" as an access chore, and the file leak stays open.
- Source: the samples disagree with each other: `contract/samples/status/full.json` puts the file leak in sample-site; `repositories/full.json` counts it in sample-api and marks sample-site unreadable; `report/full.json` marks sample-kit clear. The page draws each field faithfully: every number on the page is in the samples.
- Fix: make the three full samples agree (contract owner). In the page, a repository with an open leak in `status.open_leaks` takes the leak mark in its cell, so leak outranks cannot read. Probe: title of `.popover .c[data-repo=sample-site]`, expect a leak word.

### G8-05 One double click starts and stops a check (medium)
- Current: a mouse double click on "Check all now" in the window leaves the footer at "Stopped | Check all now". The first click turns the button into "Stop" in the same place; the second click lands on Stop. Reproduced on two fresh loads. Evidence: `capture3.json` dbl1, dbl2, `/tmp/gauge-run8-pass3.log`.
- Result: with a live engine, one habit gesture sends a start and a stop; the check he asked for never runs.
- Expected: a second click does not double-fire (A15).
- Fix: do not put Stop under the pointer that just pressed Check all now (keep Stop beside the progress text), or ignore a click on Stop within about 500 ms of the start. Probe: dblclick `.actionbar [data-action=check]`, expect the footer to read "Checking 0 of 5 | Stop".

### G8-04 Blank chart plot when every check found 0 (low)
- Current: in the states unread and clear the plot stays 150 px tall with every point on the floor; about 110 px is blank (`390-light-unread-home.png`). A20 error-looking space. Taste row, cap medium, judged low.
- Fix: shorten the plot when the largest count is 0 or 1, as the shared bar chart already does with its short class.

### G8-06 Phone tap targets 24 to 35 px (low, practice default)
- Current at 390: tabs 26 px, "Check again" 24 px, cells 32 px, "Check all now" 30 px, menu bar item 24 px. None under 24. Evidence: `capture2.json` targets390.
- Fix: 44 px targets on touch widths. Phone rules are practice defaults.

### G8-07 Panel covers the window top at 390 (low, practice default)
- Current: panel top 159, height 364, bottom 523; window top 397: 126 px of overlap over the title bar, tabs and pill. The style pushes the window down 230 px, less than the panel height. Evidence: `capture.json` sweep 390 full home menu, `390-dark-full-home-menu.png`.
- Fix: either let the panel overlay the window like a real popover and drop the 230 px push, or push by the panel's real height.

### G8-08 Scripts off shows a loading line forever (low)
- Current: with JavaScript off the page reads "Reading the contract samples…" and never changes. Evidence: `capture.json` forced.jsOff.
- Fix: a `noscript` line that says the page needs scripts.

## Native Mac window lane

Not run: the page is HTML that draws a Mac menu bar item and window; there is no native window to capture (runbook 5 item 7, "not run: native UI"). Checked against Apple's Human Interface Guidelines from the drawing only, no finding filed:
- Menu bar extra: one-colour template glyph whose shape tells the state, with a count beside it; matches the HIG for menu bar extras.
- Popover from the menu bar: arrow toward its item, closes on Escape (measured: `escCloses` true); matches.
- Window: traffic lights, segmented control centred in the toolbar, primary button bottom right; matches. The window has no title text; the HIG allows a toolbar with no title when the app has one window.
- Dark and light follow the system setting (measured: theme auto gives window background rgb(31,31,35) in dark and rgb(252,252,253) in light).

## Run table

| Phase / lane / row | Result | Evidence |
|---|---|---|
| P0 Intake | pass. Surface: status page plus a menu bar tool (dashboard/status column of runbook 7.1). Job, from the brief's four owner reasons: see at a glance what is open and what to do next, and that unknown is never shown as clear. Source: the review brief; no program doc read (UNCONFIRMED against program docs). Can I rest: the pill and the panel answer in one glance. Light page, cap 6 browsers, 1 used | this file |
| P1 Capture | pass: one scripted browser, 3 passes, 112 sweeps, flows, forced states (failed read, slow, 10x, 200-character accented name, unsafe text, reduced motion, forced colours, print, scripts off, zoom 320 at 200 percent) | `capture.json`, `capture2.json`, `capture3.json` |
| P2 Lanes | pass: the lanes below | below |
| P3 Judge | pass, same session (deviation stated above); 8 findings with probe and expected value | Findings above |
| P4 Skeptic | pass: every medium re-run on a fresh load, twice: G8-01 (2 x 3 places), G8-02, G8-03, G8-05; all reproduced, none demoted. Numbers re-derived by a second path (node, samples, the page's own formatters) | `capture2.json`, `capture3.json`, `/tmp/gauge-run8-nums.log` |
| P5 Improve | partial. Three directions in text below; prototype not run: the brief forbids edits under docs/look | Directions below |
| P6 Verify | not run: no fix was made (read-only review) | |
| P7 Report | pass | this file |
| Lane 1 taste and defaults | pass with G8-04 | `1280-light-full-home.png` |
| Lane 2 information, data truth | finding G8-03. Every number on the page traced to a sample: 33 view and state pages, 0 numbers outside the samples | `/tmp/gauge-run8-nums.log`, `capture2.json` texts |
| Lane 3 states | pass: 9 states reached; unknown never drawn as zero or clear (norecord, offline, running, unread, empty read in words); failed read keeps the switcher and offers Try again | `capture2.json` texts, `forced-failRuns.png` |
| Lane 4 interaction | finding G8-05. Leak name opens its row; reload keeps view and row; Escape closes the panel; one how-to open at a time | `capture.json` flows |
| Lane 5 motion and delight (light) | pass: only the running ring spins; reduced motion stops it (animation none) | `capture.json` forced.reducedMotion |
| Lane 6 design-system drift | pass: one token set in base.css for both themes; one tag, pill and button system | source read, sweeps |
| Lane 7 copy, voice (light) | pass: plain sentence case words, no em dashes, zone named once | sweeps |
| Lane 8 landing narrative | does not fit: not a landing page | |
| Lane 9 3D and canvas | does not fit: no canvas or 3D scene | |
| Lane 10 access and performance | findings G8-01, G8-02. Contrast passed on every text node, both themes; no overflow at 390 or at 320 with 200 percent zoom; text floor 12 px; focus ring visible on every stop (solid outline); no console error except the 3 failed-load errors from the forced failed read | `capture.json` sweeps, focus, forced.zoom |
| Lane 11 workflow UX (light) | pass: one decision per leak (its next step), named before the click in the how-to. A24 self-diagnosis answered here: the page already names the fix per leak; the engine could re-run after "Give read access" by itself | sweeps |
| Lane 12 responsive (practice defaults) | findings G8-06, G8-07; no horizontal scroll at 390 in any of 56 phone sweeps | `capture.json` |
| Lane 14 product, outcome, workflow | pass. (a) serves the owner: is any secret leaking now. (b) success: no open leak unseen; the page shows it. (c) 1 click from Home to a leak's how-to, 2 to its row. (d) outside ideas: a notification on a new leak, snooze a leak with a reason, open the commit, copy a rotate command, auto re-check after a fix. A21 answered here. (e) self-decide: auto re-check after a push. (f) to (i) covered by lanes 2 and 3 | sweeps, flows |
| Native Mac window | not run: HTML drawing, no native window to capture; HIG notes above | above |
| A1 Five-second test | pass: open leaks at the top, pill in the title bar | `1280-light-full-home.png` |
| A2 Can I rest | pass: pill and panel say it in one glance, including "not every repository read" | `390-light-unread-home.png` |
| A3 Is anything red | pass: menu bar icon shape and count, pill, panel | sweeps |
| A4 Distant read, then click in | pass: leak name opens its row | `leak-to-repo-1280.png` |
| A5 Reconcile | finding G8-03 (answered in lane 2) | `capture3.json` |
| A6 Lying signal | finding G8-03 (sample-site cell) | `p3-mismatch-1280-menu-repos.png` |
| A7 Stranger explainer | pass: plain words, how-to per step | `howto-1280.png` |
| A8 Trace the logic | pass: headline order (leak, empty, partial, clear, unknown) is visible in words | sweeps |
| A9 First-time visitor | finding G8-02 (chart detail out of reach); walk otherwise passes; write steps not run: write (Check and Stop are sample toggles only) | flows |
| A10 Expert in a hurry | finding G8-01 | `capture2.json` |
| A11 Hostile network | pass: failed read says so and offers Try again; slow load shows "Reading the contract samples…"; engine off has its own words | `forced-failRuns.png`, `capture.json` forced.slowAt1s |
| A12 10x and 0x | pass: 20 open leaks show 5 in the window and 3 in the panel plus "More in Repositories", badge 20; 200-character accented name cut with an ellipsis; empty state has its own words | `p3-tenx-1280-menu.png`, `forced-longName.png` |
| A13 Tab away and back | does not fit: static samples, the clock is the sample's generated_at; no live time to go stale | |
| A14 Refresh | pass: view, row and panel survive reload (in the address); a started sample check does not, which is right for a sample toggle | `capture.json` flows.reloadKeeps |
| A15 Double click, back, deep link | finding G8-05; deep link restores state, view, row and panel | `capture3.json` |
| A16 Wrong order | pass, read-only part: Stop is shown only while a check runs; "Check again" is disabled while a check runs | `capture.json` flows againDisabled |
| A17 Pre-mortem | finding G8-03 (cited) | |
| A18 Remove one | pass: no element he would not miss; candidate noted, not filed: "repository checks" (56) next to "checks" (12) needs a word on what it counts | `1280-light-full-home.png` |
| A19 Cheap or expensive | pass: native frame, measured contrast, no cheap edges | shots |
| A20 Error-looking layout | finding G8-04 | `390-light-unread-home.png` |
| A21 Different concept | answered in lane 14 (d) | |
| A22 Who calls whom | does not fit: no system diagram | |
| A23 Code or AI | does not fit: no model output on the page | |
| A24 Self-diagnosis | answered in lane 11 | |
| A25 Honest to what is built | pass: draws only contract fields; the sample bar is outside the product | source, sweeps |
| A26 Two layers, one language | does not fit: no 3D view | |
| A27 Adversarial text | pass: a repository name with an image tag drew as text; the handler never ran | `capture.json` forced.xss (undefined) |
| A28 Reduced everything | pass for reduced motion, forced colours and print; finding G8-08 for scripts off | `forced-colors-1280.png`, `print-1280.png` |
| A29 Bar page test | does not fit: not a the owner tools tool page | |
| A30 Old way | finding G8-02 (title tooltip; the platform popover and focusable buttons do it) | |

## Directions (P5, text only)

1. Keep him fast: points become buttons, focus stays on the check control, Stop moves beside the progress text. Moves G8-01, G8-02, G8-05. Small cost.
2. Let the system decide: after "Give read access" or a fix, the engine re-checks by itself; the panel only shows what needs him. Needs an engine change.
3. Make it calm: the chart shrinks to one line when nothing was found, so a clear week is one sentence and a short line. Moves G8-04.
Recommended: 1, because it fixes three of four medium findings without changing what a number means.

## Opinion
- Keep the frame, the shapes and the honest unknown words: they work in every state.
- Fix the focus and the double click before any more look work: they break the main action.
- Make the full samples agree, then give a leak the strongest mark in every cell.
- Turn chart points into buttons; drop "Hover a point" from the label.

## Coverage

| finding | outcome | reason or where seen | next step |
|---|---|---|---|
| G8-01 | NEEDS OWNER | open, read-only review | fix in shared/shell.mjs focus restore |
| G8-02 | NEEDS OWNER | open | focusable chart points in gauge/view.mjs |
| G8-03 | NEEDS OWNER | open; samples disagree | align contract/samples full set; leak mark wins in cells |
| G8-05 | NEEDS OWNER | open | move Stop or ignore a fast second click |
| G8-04 | NEEDS OWNER | open, low | short plot when max is 0 or 1 |
| G8-06 | NEEDS OWNER | open, low, practice default | 44 px touch targets |
| G8-07 | NEEDS OWNER | open, low, practice default | panel overlay rule at phone |
| G8-08 | NEEDS OWNER | open, low | noscript line |

Census: controls found 26 in the full state (12 sample-bar chips, menu bar item, 3 tabs, 2 leak links, 2 step disclosures, 2 Check again, 3 panel cells, Check all now; Stop and Try again in their states). Surfaces opened: menu panel, both how-to boxes (window and panel), Repositories, Rules, failed-read frame. Surfaces not reachable: none. Probe check: the size and contrast probes found 0 faults in 112 sweeps; a positive control (a 10 px, 12 x 12 px button) measured under both thresholds, but the full probe was not re-run on it.

COUNTS blocker=0 high=0 medium=4 low=4 unanswered=0
