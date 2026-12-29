Gate: FAIL (3 medium open)

# Roster, review run 8 (FULL, independent reviewer)

- Run: FULL, phases P0 to P7, one headless Chromium (Playwright 1.x, headless shell), one page at a time, closed at the end. Time zone of the browser: America/New_York (Eastern), locale en-US.
- Address: `http://127.0.0.1:8803/docs/look/roster/index.html` served by `python3 -m http.server 8803` from the repo root.
- Loads measured: 9 states (full, thin, empty, clear, leak, norecord, unread, running, offline) x 3 views (home, repos, rules) + menu=1 on home, at 1280 and 390, in light and dark = 144 loads, plus theme=auto under both system schemes. Then a walk (Check all now, Stop, menu panel, how-to, keyboard, back, deep link, failed read, slow read, reduced motion, forced colours, print, 320 px at 200 percent root font) and a skeptic pass on two fresh contexts.
- Evidence (not committed): `.review/roster-run8/` holds `capture.mjs`, `walk.mjs`, `skeptic.mjs`, `results.json` (every load), `walk.json`, `skeptic.json` and 121 screenshots named `<width>-<theme>-<state>-<view>[-menu].png` and `walk-*.png`, `skeptic-*.png`.
- I did not read `docs/look/review` or any earlier report. No file under `docs/look` or `test` was edited.

## P0 intake card

- Surface: a native Mac app drawn as a static page (menu bar item, popover, one window with three views). Types: dashboard or status page, with a work loop (open leak, then the next step).
- Job (from `docs/look/README.md`, the direction table): "The repositories are the spine: a sidebar and a page for each repository." The job of the app, read from the samples and controls: tell the owner whether anything is leaking now, which repository, and what to do next. Source: README only; no owner ruling read in this run, so the job is UNCONFIRMED and both readings were tested (work page: what is open and the next step; progress page: what the checks found over time). Both readings land on the same findings below.
- Can I rest: the titlebar pill and the menu bar icon answer it in every state (measured text: "2 open", "No leaks open", "Not every repository read", "Nothing recorded yet", "Nothing watched", "Engine not running").
- Note on the README: it says roster has "a sidebar" and "a table of checks with an inline bar of the finds". The live page has no sidebar: Repositories is a table with an inspector, and Home has a day-slot bar chart. The README describes an older draft (low, L5).

## Run table

| Row | Result | Evidence |
|---|---|---|
| P0 Intake | pass (job UNCONFIRMED, both readings tested) | this file, P0 card |
| P1 Capture | pass: 144 loads + 2 auto loads, DOM, styles, contrast, targets, numbers | `results.json`, `/tmp/roster-run8-capture.log` |
| P2 Lanes | pass, lanes below | `results.json`, `walk.json` |
| P3 Judge | pass: 3 medium, 5 low after merge | this file, Findings |
| P4 Skeptic | pass: M1, M2, M3 re-run on two fresh contexts, reproduced twice each | `skeptic.json`, `skeptic-390-full-repos.png`, `skeptic-390-unread-repos.png` |
| P5 Improve | pass: fix per finding; three directions not drawn (reviewer brief: report only, no edits) | Findings |
| P6 Verify | pass: every finding seen on the served page, not in source | `skeptic.json` |
| P7 Report | pass | this file |
| Lane 1 taste and defaults | pass with L3 | `1280-light-full-home.png`, `walk-1280-menu-checking-dark.png` |
| Lane 2 information, data truth | finding M3, L4 | `results.json` (strayNums), `skeptic.json` p1-reconcile |
| Lane 3 states | pass | `results.json`, `walk.json` failedRead, slowFirst |
| Lane 4 interaction | finding L2 | `walk.json` afterBack, repoClick |
| Lane 5 motion and delight | pass (cites A28) | `walk.json` spin, reducedSpin |
| Lane 6 design-system drift | finding M1 (shared `base.css` rule) | `walk-390-howto-unread.png` |
| Lane 7 copy | finding L4 | `results.json` 1280-light-thin-home, `walk.json` running.strip |
| Lane 8 landing narrative | does not fit: not a landing page | n/a |
| Lane 9 3D and canvas | does not fit: no canvas or 3D scene | n/a |
| Lane 10 access and performance | finding L1; rest pass | `walk.json` tabStops, zoom; `results.json` lowC=0 on all 144 loads |
| Lane 11 workflow UX | finding M1 (next step cut off) | `walk-390-howto-unread.png` |
| Lane 12 responsive | finding M1, M2, L1 | `skeptic.json`, `390-light-unread-repos.png` |
| Lane 14 product, outcome, workflow | pass with M1 | `walk.json`, `1280-light-full-home.png` |
| Native Mac window lane | not run: no runbook lane for a native Mac window drawn as a page; checked against Apple's Human Interface Guidelines by eye only (notes below) | `1280-light-full-home.png`, `walk-1280-menu-checking-dark.png` |
| A1 Five-second test | pass: pill "2 open" and "Open now" in the top third | `1280-light-full-home.png` |
| A2 Can I rest | pass: one pill and one menu bar mark in every state | `results.json` head field |
| A3 Is anything red | pass: "Open now" and "Needs a look" hold every fault; engine off is the whole pane | `1280-light-offline-home.png` |
| A4 Distant read, then click in | pass: repo name opens its inspector in one click | `walk.json` repoClick |
| A5 Reconcile | finding M3 | `skeptic.json` p1-reconcile |
| A6 Lying signal | pass: running ring on the menu icon only while checking; Stop clears it | `walk.json` afterCheck, afterStop |
| A7 Stranger explainer | pass: plain words, how-to per next step | `walk-390-howto-full.png` |
| A8 Trace the logic | pass: strip shows each check with outcome shape, tooltip names scope, repos, finds, time taken | `walk.json` running.strip |
| A9 First-time visitor | pass (read only); write steps "not run: write" (Check all now only shows sample answers) | `walk.json` |
| A10 Expert in a hurry | pass: full tab path, Escape closes menu and how-to; no shortcut keys (not needed in a mock) | `walk.json` tabStops, menuAfterEsc |
| A11 Hostile network | pass: 3 s delay shows "Reading the contract samples…"; aborted read shows "could not read its data" with Try again, nothing drawn as clear | `walk.json` slowFirst, failedRead; `walk-1280-failed-read.png` |
| A12 10x and 0x | pass for 0x (empty, norecord, thin); 10x not run: no sample has more than 5 repositories or 6 checks | `results.json` |
| A13 Tab away and back | does not fit: static samples, generated_at is fixed; the age is said ("1 h 30 min ago") | `1280-light-full-home.png` |
| A14 Refresh | pass: state, theme, view, menu, repo kept in the address | `walk.json` repoClick url |
| A15 Double click, back, deep link | finding L2 (back); deep link pass; double click pass (button turns into Stop) | `walk.json` afterBack |
| A16 Wrong order | pass: Stop before Check is not offered; Check all now disabled when nothing is watched | `parts.mjs` checkControl seen as `disabled` in empty state, `1280-light-empty-home.png` |
| A17 Pre-mortem | finding M3: the owner trusts "5 of 5 repositories checked" while a repository was never checked | `skeptic.json` |
| A18 Remove one | pass with L3 note: every element carries a fact; the File, View, Window, Help menu words are decor of the mock | `1280-light-full-home.png` |
| A19 Cheap or expensive | pass: one accent, system type, quiet borders, shapes plus words on every tag | `1280-light-full-home.png` |
| A20 Error-looking layout | finding L3 | `walk.json` cols |
| A21 Different concept | pass, answered in lane 14: roster is a repository-first concept, distinct from a time-first or grid concept | `docs/look/README.md` table |
| A22 Who calls whom | does not fit: no system diagram | n/a |
| A23 Code or AI | does not fit: no model output on the page | n/a |
| A24 Self-diagnosis | pass, answered in lane 11: each open leak carries its next step; unreadable says "Give read access" | `1280-light-full-home.png` |
| A25 Honest to what is built | pass: Check all now and Stop show only the sample action answers | `walk.json` afterStop "Stopped" |
| A26 Two layers, one language | does not fit: no 3D view | n/a |
| A27 Adversarial text | pass: every sample string goes through `esc` before it is drawn (title, aria-label, text) | `docs/look/shared/data.mjs` esc, `view.mjs` |
| A28 Reduced everything | pass: reduced motion stops the spinner (animation none); forced colours and print render readable; JS off not run (page is a module script by design) | `walk.json` reducedSpin; `walk-1280-forced-colors.png`, `walk-1280-print.png` |
| A29 Bar page test | does not fit: not a the owner tools tool page | n/a |
| A30 Old way | pass: native `details` for how-to and All checks, `title` for tips, CSS for theme | `view.mjs` |

## Findings

Fix rule ids follow `check-library.md` families. Each medium finding was re-run by the skeptic on two fresh contexts and reproduced both times.

### M1. medium. On a phone the how-to of the inspector opens off the left edge of the screen

- Lane: 12 responsive (also 11 workflow, 6 design system). Rule: F6 (element past the edge).
- Measured: at 390 px, Repositories view, open "Give read access" in the inspector of `sample-site` (states unread and full): the box spans left -102 to right 168 on a 390 px window. The first words of the only next step are cut ("ead access to this ... check again"). At 1280 the same box spans 614 to 884 (fine). The leak state at 390 is fine (98 to 368) because there the summary sits at the right.
- Evidence: `walk-390-howto-unread.png`, `skeptic.json` p1 and p2 `390-unread-repos`, `390-full-repos`.
- Cause: `docs/look/shared/base.css` line 98 sets `.insp .howto-box { right: 0 }`; inside the note the summary sits at the left, so the 270 px box grows left past the screen.
- Fix: in the inspector, anchor the how-to on the left and cap its width, as roster already does for `.colR .act` (`left: 0; right: auto; max-width: min(270px, calc(100vw - 32px))`), or anchor it by the side with more room.

### M2. medium. On a phone the State tag runs into the Finds cell in the Repositories table

- Lane: 12 responsive. Rule: F13 (clipped or colliding text).
- Measured: at 390 px, state full, row `sample-kit`: the tag "Not checked yet" ends at x 323 while the Finds text starts at x 306 (overlap 17 px); the cell holds 151 px of content in 111 px. "Cannot read" (127 in 111) is cut to touch "..Unknown" in the unread state.
- Evidence: `skeptic.json` p1 and p2 `390-full-repos` (overlap=true), `results.json` clipped rows, `390-light-unread-repos.png`.
- Fix: let the tag wrap or shrink at phone width (short words "Not checked", "No read" in the table, the full word in the inspector), or drop the Finds cell to "?" with the reason in the tag only.

### M3. medium. Home says "5 of 5 repositories checked" beside "sample-kit, Not checked yet"

- Lane: 2 data truth (A5 reconcile, A17 pre-mortem). Rule: F2 (two views disagree).
- Measured: state full, Home: the report line reads "Last check 1 h 30 min ago: 5 of 5 repositories checked, 1 of them not readable, 2 leaks found." and "Needs a look" lists "sample-kit Not checked yet". Source: `contract/samples/report/full.json` has `sample-kit` as checked and clear; `contract/samples/repositories/full.json` has it `not_checked`.
- Evidence: `skeptic.json` p1-reconcile and p2-reconcile, `1280-light-full-home.png`.
- Class: a sample fault, not drawn wrong by the page. The two faults the README names (`status/leak-open` vs `repositories/leak-open`, `sample-site` in `status/full`) do not include this one.
- Fix: make `repositories/full` and `report/full` agree on `sample-kit`, and add the case to the README list until then. A later page may flag a disagreement between the report and the repository list instead of drawing both as true.

### L1. low. While a check runs, the bars of the busiest day are 15 px wide on a phone and 23 px on desktop

- Lane: 10 and 12. Rule: F6 tap target (under 24 px). Practice default.
- Measured: state running, Home, Dec 20 slot holds two focusable bars: 15 x 112 px at 390, 23 x 112 px at 1280 with menu open.
- Evidence: `results.json` small rows of `390-light-running-home`, `walk-390-running.png`.
- Fix: a minimum bar target of 24 px (the slot widens), or one focus target per day slot with both checks in its tip.

### L2. low. Back after a repository click leaves the app instead of going back to Home

- Lane: 4 (A15). Rule: F4.
- Measured: Home, click `sample-site`: address becomes `view=repos&repo=sample-site`; Back goes to the address loaded before (a different state), because the shell uses `history.replaceState` for every change.
- Evidence: `walk.json` repoClick, afterBack.
- Fix: push a history entry when the view or repository changes (keep replace for theme and state chips).

### L3. low (taste, capped). Desktop Home leaves the left column blank under the chart

- Lane: 1 (A20). Rule: F23 balance.
- Measured: 1280, state full: left column content ends at y 634 (with the closed All checks), right column at y 715; on screen the chart ends near y 370 and the left half stays empty below it.
- Evidence: `walk.json` cols, `1280-light-full-home.png`.
- Fix: open All checks by default on desktop, or move the period facts under the chart so the open work owns the right column alone.

### L4. low. Copy slips in counts and tips

- Lane: 7 copy. Rule: F8.
- Measured: thin state: "1 of 1 repositories checked" (plural with 1). Running and full tips: "Failed. Before a push, Engine not running. Engine not running." (same reason twice); "Stopped ... Not checked yet" for the finds of a stopped check.
- Evidence: `results.json` `1280-light-thin-home` text, `walk.json` running.strip.
- Fix: singular word for a total of 1; say the reason once in a tip; "Stopped before it finished" for finds of a stopped check.

### L5. low. README describes a roster that is not the live one

- Lane: 6 (doc gap). Rule: F7.
- Measured: `docs/look/README.md` says roster has "a sidebar" and "a table of checks with an inline bar of the finds"; the live page has no sidebar and draws a day-slot bar chart with the table behind "All checks".
- Fix: update the README row.

## Checks asked in the brief

- Every number is in `contract/samples`: pass with one kind of derived label. On 144 loads every digit in visible text, `title` and `aria-label` was matched against the sample numbers of that state, the day and clock parts of every sample time (Eastern), and the ages and durations of the sample milliseconds and time pairs. The only unmatched digits are day labels of empty calendar slots ("Dec 13 to Dec 15", "to Dec 18", "to Dec 19"), which name days between the sample range ends, not data. Evidence: `results.json` strayNums.
- Unknown is never drawn as zero or clear: pass. A check with unknown finds draws a dashed empty slot with its outcome shape and no number (`1280-light-full-home.png`, Dec 17 and 18); repositories not checked or unreadable read "Unknown" in Finds and "Cannot read" or "Nothing recorded yet" in the inspector; the Rules found column is blank with "Found counts: nothing recorded yet" when the record is missing; "None in the repositories read" replaces "None found" when a repository was not read; engine off draws no counts. Evidence: `results.json` text of `1280-light-norecord-rules`, `1280-light-norecord-repos`, `1280-light-unread-rules`, `1280-light-offline-home`.
- Light and dark: contrast measured on every visible text node of all 144 loads: 0 below 4.5 (3 for large text). Auto follows the system: window `rgb(252,252,253)` light, `rgb(31,31,35)` dark. Text floor: 0 nodes under 11.5 px.
- Phone: no page scroll past 390 in any load (scrollWidth 390); 320 px at 200 percent root font: scrollWidth 320.
- Keyboard: 30 stops, every one with a 2 px focus ring; after Check all now focus lands on Stop, after Stop on Check all now; Escape closes the menu panel.
- Menu bar panel, Check all now and Stop: walked in the window and in the panel, light and dark; both read "Checking 0 of 5", then "Stopped"; the next-step buttons are disabled while a check runs. Evidence: `walk.json`, `walk-1280-checking.png`, `walk-1280-stopped.png`, `walk-1280-menu-checking-dark.png`.

## The four owner reasons

- design-review (look and taste): pass with L3. Calm Mac window, one accent per tone, shape and word on every tag, no decorative tells measured (no gradient text, no glow, no pill-badge grid). The blank left half of desktop Home is the one taste miss.
- Information design: pass with M3 and L4. Home reads in order: checks over time, what is open, what needs a look, the period facts. Every number has one place. The report line and the repository list disagree because the samples disagree.
- Data visualization: pass with L1. One bar per check, one slot per day, oldest left; height is finds; failed, stopped and running checks are their own shape, never a zero bar; days not loaded are hatched and said in words; the axis says the zone once in the table.
- Actionability (can he see what is open and what to do next): pass on desktop, fails on a phone through M1. "Open now" names the repository, the kind, the age and the next step as a button with a how-to and Check again; "Needs a look" names the unread and unchecked repositories with their step. On a phone the how-to of the inspector for an unreadable repository is cut off the left edge, so its next step cannot be read there.

## Native Mac window, Human Interface Guidelines notes (lane not run)

- Toolbar: a segmented control for the three views and the primary action at the trailing end match the HIG toolbar pattern.
- Menu bar extra: a template-style glyph whose shape changes with the state plus a count, and a popover under it; HIG asks menu bar extras to stay small and to open a menu or popover: met.
- Popover: holds the state, the open items and the main action; it closes on Escape. HIG prefers a popover close on a click outside: not checked (no outside click was walked).
- Traffic lights and the File, View, Window, Help menu words are decor of the mock and do nothing; a real build gets them from AppKit.

## Coverage

| Finding | Outcome |
|---|---|
| M1 | NEEDS FIX (class A, shared CSS) |
| M2 | NEEDS FIX (class A) |
| M3 | NEEDS FIX (class B, samples) |
| L1 | NEEDS FIX (class A, practice default) |
| L2 | NEEDS FIX (class A) |
| L3 | NEEDS OWNER (taste) |
| L4 | NEEDS FIX (class A) |
| L5 | NEEDS FIX (doc) |

Opinion: roster is honest about unknowns in every state and reads well on desktop. The open faults are two phone layout slips in the Repositories view and one sample disagreement that the page shows as fact.

COUNTS blocker=0 high=0 medium=3 low=5 unanswered=0
