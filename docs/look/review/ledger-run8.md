Gate: FAIL (3 medium open)

# Ledger, review run 8

Report: Ledger direction of the Spillproof look (`docs/look/ledger`, shared parts `docs/look/shared`), REVIEW, FULL run as a single-session pass, 4:05 PM EST, 2026-12-29. Reviewer did not build the page. Judged from the live page only; no earlier report was read.

How it ran: static server on port 8802 at the repository root, one headless Chromium (Playwright 1.x from the global install), one page at a time, closed at the end. Time zone of the browser: America/New_York. 89 captures in `.review/ledger-run8/` (not committed) plus the skeptic shots. Raw measures: `.review/ledger-run8/results.json`, logs `/tmp/lr8/pass2.log`, `/tmp/lr8/skeptic.log`.

Scope note: this run had no the helper runner, Jev or helper agents. The lanes, judge and skeptic ran in one session as separate passes; the judge is therefore not a separate prompt (runbook 12.3 question 4 reads "no"). Jev hit rate: 0 of 0 calls, all decisions own judgment.

Findings per level: VISUAL 0, UI 2, UX 2, WORKFLOW 1, PRODUCT 0. Census: 31 controls found on Home (12 sample chips and themes, menu bar item, 3 tabs, Check all now, 5 chart columns, 2 repository links, 2 how-to disclosures, 2 Check again buttons inside them, Close in the menu panel); surfaces opened 6 (menu panel, how-to of each open leak, Repositories with a selected row, Rules, running state after Check all now, stopped note after Stop); surfaces not reachable 0.

## Run table

### Phases

| Phase | Result | Evidence |
|---|---|---|
| P0 intake | pass. Surface: status page of a Mac menu bar app (tool page plus status page). Job (from `docs/look/README.md`): "Time is the spine: one sentence, a chart of the checks, then what is open". Persona: the owner at a glance, then the owner fixing a leak | `docs/look/README.md` |
| P1 capture | pass. 8 states x 2 themes x 2 widths on Home; Repositories and Rules in 4 states x 2 themes x 2 widths; menu panel in 5 states x 2 themes x 2 widths; auto theme with system dark; Check all now and Stop at both widths; failed read; reduced motion; forced colours; print; 320 wide at 200 percent root text | `.review/ledger-run8/results.json`, `/tmp/lr8/pass2.log` |
| P2 lanes | pass (rows below) | this table |
| P3 judge | pass, same session, separate pass (see scope note) | this report |
| P4 skeptic | pass. Each medium re-run twice on a fresh load: LR8-1, LR8-2, LR8-3 reproduced both times. Five numbers re-derived from the samples (below) | `/tmp/lr8/skeptic.log`, `skeptic-F1-390.png` |
| P5 improve | pass in text: three directions below; no prototype built (not run: no lab copy and no builder in a single-session review) | this report |
| P6 verify | not run: this review changes no file, so there is no fix to verify. The probes for each finding are written so the builder can re-run them | `/tmp/lr8/skeptic.mjs` |
| P7 report | pass | this file |

### Lanes

| Lane | Result | Evidence |
|---|---|---|
| 1 taste and defaults | LR8-5 (low); else pass: one accent, no gradient text, no glow, shape plus word on every state mark | `home-full-light-1280.png` |
| 2 information, data truth | LR8-4 (low); five numbers re-derived, all match; every number on every capture is in the samples or a format of them | `results.json` (numOff), this report |
| 3 states | pass: all 8 states drawn; unknown is never 0 or clear (failed and stopped checks read "Unknown" with a dashed stub; no-record hides Rules counts and says "Found counts: nothing recorded yet") | `home-*-light-1280.png`, `rules-norecord-light-1280.png` |
| 4 interaction | LR8-2 (medium); else pass: repository link opens Repositories with the row selected, how-to opens beside its row, Escape closes the menu panel | `repo-link-1280.png`, `howto-open-1280.png` |
| 5 motion and delight | pass: the only motion is the check ring; it stops under reduced motion (animation none) | `results.json` (spinAnim) |
| 6 design-system drift | pass: one shared stylesheet, tags and buttons from `parts.mjs` on every surface opened | `docs/look/shared/parts.mjs` |
| 7 copy | LR8-6 (low); else pass: sentence case, times 12-hour with the zone said once ("Times in EST") | `home-unread-light-1280.png` |
| 8 landing narrative | does not fit: not a landing page | n/a |
| 9 3D and canvas | does not fit: no canvas | n/a |
| 10 access and performance | LR8-2 (medium); else pass: 0 text under 4.5 to 1 in 89 captures (light and dark), 0 targets under 24 px, every control has a 2 px focus ring, no page scroll at 320 wide and 200 percent text. Accessibility-tree check: headings and names read from the DOM; live-region speech not covered | `results.json` (low, small, zoom, order) |
| 11 workflow | LR8-1 (medium); A24 answered here | `skeptic-F1-390.png` |
| 12 responsive (practice default) | LR8-1, LR8-3 (medium, capped) and LR8-7 (low) | `menu-full-dark-390.png`, `phone-first-view-390.png` |
| 13 | merged into the A rows | n/a |
| 14 product, outcome, workflow | pass, read only. (a) outcome: the owner knows if a private thing leaked and what to do; (b) success: every open leak seen with its next step in one look; (c) desktop: 1 look, 1 click to the how-to, 1 click to check again; (d) five outside ideas: re-check by itself after a fix lands, snooze a leak with a reason, copy the exact file and line, a notice when a leak opens, open the repository in the browser; (e) the system could start the re-check itself after a push; limit: never rewrite history without his yes; (f) edges seen: empty, no record, unread, running; 10x and long names not seeded; (g) machine: idle to checking to stopped or done, each with its control; (h) delight: none needed; (i) every datum has an actor (him) | walk captures `check-stop-*.png` |
| Native Mac window | not run: the page is a web mock of a Mac window, not a native window, so the native capture and the NW rows have nothing to read. Read against Apple's Human Interface Guidelines from the mock: the menu bar extra uses a monochrome glyph plus a count (fits HIG for menu bar extras), the panel opens under it and closes on Escape and on Close, the toolbar holds a segmented control and one primary button (fits HIG toolbars). Not checked: template image behaviour in a real menu bar, vibrancy, window resizing | `menu-full-light-1280.png` |

### Attack questions

| Row | Result | Evidence |
|---|---|---|
| A1 five-second test | pass on desktop (answer at 168 px from the top); phone fails as LR8-3 | `home-full-light-1280.png` |
| A2 can I rest | pass on desktop: pill, red heading and open list in the first view | `home-full-light-1280.png` |
| A3 is anything red | pass: "Open now" is the one list of open leaks; menu bar badge repeats the count | `home-full-light-1280.png` |
| A4 distant read, click in | pass: bar values labelled; repository link reaches its row | `repo-link-1280.png` |
| A5 reconcile | LR8-4 (low), answered in lane 2 | `home-clear-light-1280.png` |
| A6 lying signal | pass: unknown checks are a dashed stub with "Unknown", never a zero bar; running shows a ring and "Checking 0 of 5" | `home-running-light-1280.png` |
| A7 stranger explainer | pass: each column says outcome, time and scope ("All 5", "1 repo", "Push") | `home-full-light-1280.png` |
| A8 trace the logic | pass: scope under each check, a narrow bar for a one-repository check | `home-full-light-1280.png` |
| A9 first-time visitor | pass on desktop; phone LR8-1 | `skeptic-F1-390.png` |
| A10 expert in a hurry | LR8-2 | `/tmp/lr8/skeptic.log` |
| A11 hostile network | pass: a failed sample read shows "Spillproof could not read its data" and Try again, nothing drawn as clear | `failed-read-1280.png` |
| A12 10x and 0x | 0x pass (empty, no record); 10x and 200-character names: not run, needs seeded data (source cuts names at 22ch and 28ch) | `home-empty-light-1280.png` |
| A13 tab away and back | does not fit: ages come from the sample's generated time, not the clock, so a static mock cannot age | `docs/look/shared/parts.mjs` |
| A14 refresh | pass: state, theme, view, menu and repo stay in the address | `results.json` (afterRepo) |
| A15 double click, back, deep link | deep link pass (repo=sample-api restores the selected row); double-click onto Stop: not run, not measured | `repo-link-1280.png` |
| A16 wrong order | not run: write (Check all now and Stop only switch sample answers) | n/a |
| A17 pre-mortem | finding, cites LR8-1 and LR8-3: on a phone with a leak open, the first view is the chart and the toolbar button cannot be tapped | `phone-first-view-390.png` |
| A18 remove one | LR8-5 (low) | `home-full-light-1280.png` |
| A19 cheap or expensive | pass (judged): one radius family, quiet greys, bars flat | `home-full-dark-1280.png` |
| A20 error-looking layout | pass at 1280: chart fills its height; no empty hole | `home-full-light-1280.png` |
| A21 different concept | pass, answered in lane 14 (d): time as the spine is a different idea from the roster, gauge and grid directions | lane 14 row |
| A22 who calls whom | does not fit: no system diagram | n/a |
| A23 code or AI | does not fit: no model output on the page | n/a |
| A24 self-diagnosis | pass, answered in lane 11: the re-check after a fix could start by itself (an idea, not a finding) | lane 14 row |
| A25 honest to what is built | pass: the switcher bar is marked as not part of the app; Check all now and Stop show sample answers only | `docs/look/README.md` |
| A26 two views | does not fit: no 3D view | n/a |
| A27 adversarial text | pass, read only: every sample string goes through the escape helper before it is drawn | `docs/look/shared/data.mjs` (esc) |
| A28 reduced everything | reduced motion pass, forced colours pass (bars keep a fill); print captured, not judged; scripts off: not run (the page is drawn by script and shows "Reading the contract samples…") | `forced-colors-1280.png`, `print-1280.png` |
| A29 bar page | does not fit: not a the owner tools tool page | n/a |
| A30 old way | pass: native buttons, details and summary for the how-to | `docs/look/ledger/view.mjs` |

## The four owner reasons

| Reason | Answer |
|---|---|
| design-review (look and taste) | Calm and clean on desktop in light and dark; one accent, shape plus word on every state. Weak spot: the count is said three times at the top (LR8-5) |
| Information design | Desktop puts the answer and the open list in the first view, with the chart beside it. Phone and screen-reader order put the chart first and the answer last (LR8-3) |
| Data visualization | Strong: one slot per day, empty days folded, unknown drawn as a dashed stub with its word, scope under each check, values on the bars. Every number checked is in the samples |
| Actionability | On desktop yes: each open leak names its next step and a how-to with Check again. On a phone in any leak state the toolbar's Check all now or Stop cannot be tapped (LR8-1), and after Check all now the keyboard user is dropped to the top of the page (LR8-2) |

## Five numbers re-derived

| Number on page | From the samples | Match |
|---|---|---|
| Last check 1 h 27 min ago | status generated 09:30Z minus report finished 08:03Z | yes |
| Checks at 3:00 AM, "Times in EST" | runs started 08:00Z | yes |
| 5 of 12 checks shown | runs page total 12; 6 rows less 1 stale running row | yes |
| sample-api open 1 d | age_ms 93,600,000 = 26 h | yes |
| Bar Dec 20 = 2 (key 1, file 1) | runs/full 08:00Z finds total 2 | yes |

`node --test test/look.test.mjs`: 18 of 18 pass (`/tmp/lr8/looktest.log`).

## Findings

| Id | Severity | Lane | Level | Class | One line |
|---|---|---|---|---|---|
| LR8-1 | medium (mobile cap) | 12, 11 | UX | A | Toolbar Check all now or Stop cannot be tapped at 390 in the full, leak and running states |
| LR8-2 | medium | 10, 4 | UI | A | After Check all now, focus drops to the page body |
| LR8-3 | medium (mobile cap) | 12, 2 | WORKFLOW | A | On a phone the answer and the open list sit below the first view; the chart comes first in page order |
| LR8-4 | low | 2 | UX | B | All clear and One not read: "Repositories watched 3" (or 2) beside checks of "All 5" |
| LR8-5 | low | 1 | VISUAL | A | The open count is said three times at the top of Home |
| LR8-6 | low | 7 | UI | A | "2 of 2 repositories checked, 1 of them not readable" |
| LR8-7 | low (practice default) | 12 | UI | A | Phone chart strip clips the oldest column's word at the left edge |

### LR8-1 Toolbar action covered on a phone
- Current: at 390 wide, in states full, leak and running, the toolbar is shorter than its wrapped content (bottom at 250 to 257 px, button bottom at 280 px). The scroll area below covers the button: a tap at the centre of Check all now or Stop hits the scroll area. In thin and unread the toolbar is 124 px tall and the tap works. Seen twice on fresh loads. Evidence: `skeptic-F1-390.png`, `menu-full-dark-390.png`, `/tmp/lr8/skeptic.log`.
- Result: on a phone, when a leak is open, the main action cannot be used, and the button overlaps the chart heading.
- Expected: rule 8 (practice default, targets reachable), F19 loop actions visible and usable.
- Fix: the window is a column with a capped height, and the toolbar shrinks when the body is tall. Give `.titlebar` `flex-shrink: 0` (in `docs/look/shared/base.css`, so every direction gets it). Probe: at 390, `elementFromPoint` at the centre of `.titlebar [data-action]` is inside the button in every state.

### LR8-2 Focus lost after Check all now
- Current: focus on Check all now, press Enter: the button becomes Stop and focus goes to BODY; the next Tab lands on the first sample chip. The focus fix looks for the first `[data-action="check"]`, which is now a disabled Check again inside a closed how-to, so the focus call fails. Seen twice. Evidence: `/tmp/lr8/skeptic.log` (F2-1, F2-2).
- Result: a keyboard user loses their place at the main action and must tab through the whole page to reach Stop.
- Expected: lane 10, focus kept on redraw (focus not lost).
- Fix: in `docs/look/shared/shell.mjs`, when the focused control was a check or stop action, search the same region first (`.titlebar`) and skip disabled controls; better, keep a stable id on the toolbar action (`data-slot="primary"`) and refocus by that. Probe: after Enter on Check all now, `document.activeElement.dataset.action === "stop"`.

### LR8-3 Phone order hides the answer
- Current: at 390 x 844 in the full state, the chart starts at 296 px, the answer "2 leaks are open" at 817 px and the first open leak at 897 px, below the first view. The page order puts the chart before the answer at every width, so a screen reader and the Tab order also reach the five chart columns before the open leaks. Seen twice. Evidence: `phone-first-view-390.png`, `results.json` (phoneOrder, order).
- Result: on a phone the page's own idea, "one sentence, ... then what is open", reads backwards; what is open and what to do next is not in the first view.
- Expected: rule 8 (practice default: the "can I rest" answer fits the first screen); lane 2 answer first.
- Fix: in `docs/look/ledger/view.mjs` put the rail's sentence (and the open list) before the hero in the page order, and place the hero first on desktop with grid placement (`.hero { grid-column: 1; grid-row: 1 }`, `.rail { grid-column: 2 }`). Probe: at 390 x 844 the top of `.lead.answer` is under 300 px and the first `.orow` is inside the view.

### LR8-4 Watched against checked (low)
- Current: All clear shows "Repositories watched 3" beside two checks of "All 5"; One not read shows "Repositories watched 2" beside "All 5". The samples say so (`repositories/all-clear` 3, `runs/all-clear` 5 checked). Evidence: `home-clear-light-1280.png`. Skeptic: can occur if repositories were removed, so low.
- Fix: class B, align `contract/samples/runs/all-clear.json` with the watched count, or add this mismatch to the known sample faults in `docs/look/README.md`.

### LR8-5 Count said three times (low)
- Current: menu bar "2", toolbar pill "2 leaks open", heading "2 leaks are open", all in the top 180 px. Evidence: `home-full-light-1280.png`.
- Fix: drop the toolbar pill on Home, where the heading says it; keep it on Repositories and Rules.

### LR8-6 Checked and not readable (low)
- Current: "2 of 2 repositories checked, 1 of them not readable" counts a repository that could not be read as checked. Evidence: `home-unread-light-1280.png`.
- Fix: "1 of 2 repositories read, 1 could not be read".

### LR8-7 Chart edge clip on a phone (low, practice default)
- Current: the chart strip opens on today and the oldest loaded column's word is cut at the left ("nknown"). Evidence: `menu-full-dark-390.png`.
- Fix: fade the strip's leading edge or pad it by one column width so a cut word is not shown.

## P5: three directions (text only)

1. Keep him fast: on every width the order is sentence, open list with its next step, then the chart. Moves gestures to see the next step on a phone from a scroll of about 600 px to 0.
2. Let the system decide: after a fix is pushed the engine re-checks that repository by itself; Check again stays as a manual path. Removes one click per leak.
3. Make it calm: when nothing is open the chart shrinks to a one-line strip under "No leaks open"; it grows only when a check found something or could not run.

Recommended: 1, because it fixes LR8-3 and keeps the chart he can read on desktop.

## Polish line
Phone rules are practice defaults. LR8-4 to LR8-7 are low and do not block.

## Coverage

| Finding | Outcome | Reason or next step |
|---|---|---|
| LR8-1 | NEEDS OWNER (builder) | fix in shared base.css, re-run the tap probe |
| LR8-2 | NEEDS OWNER (builder) | fix refocus in shell.mjs, re-run the focus probe |
| LR8-3 | NEEDS OWNER (builder) | reorder in view.mjs, re-run the first-view probe |
| LR8-4 | NEEDS OWNER (builder) | sample fix or README note |
| LR8-5 | NEEDS OWNER (builder) | taste, low |
| LR8-6 | NEEDS OWNER (builder) | copy, low |
| LR8-7 | NEEDS OWNER (builder) | practice default, low |

COUNTS blocker=0 high=0 medium=3 low=4 unanswered=0
