# Board direction: full design review (HAND RUN of FULL, read only)

Verdict: FAIL. One blocker (a check that runs breaks the window), four high. The board answers "which repository needs me" well, but the history does not show what the owner asked for, numbers disagree side by side, and the Repositories view is an unstyled table with no action.

Run kind: HAND RUN (headless Chrome screenshots, a same-origin probe page for DOM measures, source read). No Playwright, no `capture-p1.mjs`, no axe-core. Shots in `.review/shots/board-*`. Probe page `.review/probe-board.html`, phone wrapper `.review/phone-board.html`. `node --test test/look.test.mjs`: 26 of 26 pass (it does not catch any finding below).

## The four grounds he turned the earlier look down on

| Ground | Result | Why |
|---|---|---|
| [removed] | Fail | Running state breaks the title bar (B1). Facts said two or three times (M2). Card wall for clear repositories (M6). State by colour only in the history (H1). Board CSS is missing rules for the table, the spinner and the panel head. |
| Information design | Fail | "Leaking now 1" beside "2 open"; "5 of 5 checked" beside "Not checked yet"; "Last 2 checks" beside "9 checks" (H2, M1, H6). The columns by state are a good spine. |
| Data visualization | Fail | The only chart is a row of 5 to 6 coloured dots: no time axis, no finds count, no scope, facts only in a hover `title` that keyboard cannot reach (H1). "How many times it found something" is not drawn. |
| Actionability | Partial | Each leak card has its next step and a how-to. A repository that cannot be read or is not checked has no action; the menu panel has no leak action; the Repositories view has no action; "Check again" checks every repository (H4). |

## Intake card (P0)

1. Surface: dashboard or status page (Mac app window) plus menu bar item and panel. Lanes per 7.1 dash column.
2. Job (from the brief, his words): show in one glance whether any watched repository leaks now and how watching went over time, then let the owner act on each leak. CONFIRMED (brief).
3. Who: the owner, at a glance from the menu bar; then the window when something is open.
4. Can I rest: in full, yes in 5 s from pill "2 open" and the red column. Cover all but top third: pill and first row of cards still answer.
5. System: shared tokens in `docs/look/shared/base.css`; board adds `docs/look/board/style.css` with hard-coded `#b7791f`.
6. Pages: one page, 9 states x 3 themes x 3 views + menu panel. All 9 states shot.
7. Safety: static local page, read only. Native window: "not run: native UI" (HIG lane below).
8. Budget: one page, one browser at a time.

## Run table

| Row | Result | Evidence |
|---|---|---|
| P0 Intake | pass | card above |
| P1 Capture | pass (hand capture: 9 states light, 4 dark, 3 views, 8 panel shots, 5 phone shots, DOM probe) | `.review/shots/board-*`, `.review/probe-board.html` |
| P2 Lanes | run, rows below | |
| P3 Judge | pass | findings below, each with rule and evidence |
| P4 Skeptic | pass: every HIGH and BLOCKER reproduced twice (screenshot and DOM probe); numbers re-derived from samples (below) | `board-running-*`, probe output |
| P5 Improve | not run: the brief forbids edits under docs/; fixes are written per finding | |
| P6 Verify | not run: no fix was made | |
| P7 Report | pass | this file |
| Lane 1 taste and defaults | finding: B1, H1, M2, M6, L2, L4 | `board-full-light-home-1440.png`, `board-thin-light-home-1440.png` |
| Lane 2 information, data truth (A5 home) | finding: H2, M1, H6, M5, M7 | `board-full-light-home-1440.png`, `board-clear-light-home-1440-menu.png` |
| Lane 3 states | finding: B1, M4, M10, M12; empty, no record, engine off, one not read all draw a state | `board-*-home-1440*.png` |
| Lane 4 interaction | finding: H3 (card click lands on invisible selection), H4 | `board-full-light-repos-1440.png`, probe "selected row bg rgba(0,0,0,0)" |
| Lane 5 motion | pass: spinner only, reduced motion stops it (`base.css` line with `prefers-reduced-motion`); A28 holds the rest | `shared/base.css` |
| Lane 6 design-system drift | finding: L3 (hard-coded warn colour), B1/H3 (board CSS lacks `.check-live svg`, `.spacer`, `.tbl`, `.mp-head` that sibling directions define) | `board/style.css`, `ledger/style.css` |
| Lane 7 copy | finding: L1 ("1 checks"), L5 ("repository checks"); sentence case and no em dashes pass | `board-thin-light-home-1440.png` |
| Lane 8 landing narrative | does not fit: not a landing page | |
| Lane 9 3D and canvas | does not fit: no canvas | |
| Lane 10 access and performance | finding: M8 (targets 18 to 22 px), H1 (dots not focusable, facts in `title` only); landmarks main and nav present; text contrast of visible text passes in probe (only off-screen `.sr` spans flagged) | probe output |
| Lane 11 workflow UX (A24 home) | finding: H4 | `board-unread-light-home-1440-menu.png` |
| Lane 12 responsive (390 px, practice default) | finding: L6; no page scroll at 390 (scrollW 375 = clientW 375) | `board-phone-full-home.png`, `board-phone-repos.png` |
| Lane 13 | merged into A1 to A30 | |
| Lane 14 product, outcome (A21 home) | finding: H1, H3, H4 | see four grounds |
| Native Mac window (Apple HIG) | not run: no lane for native UI; judged notes only: toolbar uses a filled blue "Check all now" (HIG toolbar items are borderless), no Liquid Glass or vibrancy on the panel (MA11), window has no title. File a ticket for a native-UI lane. | `board-full-light-home-1440.png` |
| Dark mode | pass with findings shared with light; page declares dark | `board-full-dark-*.png` |
| Menu bar item and panel | finding: H2 (panel tags leaking repo "Cannot read"), H4, L4 | `board-full-dark-home-1440-menu.png` |
| Check all now | finding: B1 | `board-running-light-home-1440.png` |
| Numbers from samples | pass: every number traced (below) | |
| Unknown never 0 or clear | pass for 0 and clear; finding M4 (unknown drawn as blank) | `rules` view, no record and engine off |
| A1 Five-second test | pass: pill and red column say "2 open, sample-api" | `board-full-light-home-1440.png` |
| A2 Can I rest | pass (light): pill and menu icon | same |
| A3 Is anything red | finding: the failed check of Dec 18 is one amber dot with no text; `skipped_lines: 1` never shown (part of M7) | `board-full-light-home-1440.png` |
| A4 Distant read, click in | finding: H3 (click on a card does not reach proof) | `board-full-light-repos-1440.png` |
| A5 Reconcile | finding: H2, M1, H6 (answered in lane 2) | |
| A6 Lying signal | finding: M3 (clock), M12 (running dot = stopped dot) | probe dots |
| A7 Stranger explainer | finding: "56 repository checks" unexplained (L5) | |
| A8 Trace the logic | finding: history shows no order of what a check did (H1) | |
| A9 First-time visitor (read only) | pass: empty and no-record states say the next step | `board-empty-light-home-1440.png` |
| A10 Expert in a hurry | finding: L7 (no keyboard command for Check all now, dots not focusable) | |
| A11 Hostile network | finding: M10 | `shared/data.mjs` `loadState` |
| A12 10x and 0x | finding: L8 (long name overflows card: no `overflow-wrap`); 0x passes (empty state); 10x: columns of 50 cards become a wall (M6) | `board/style.css` |
| A13 Tab away and back | finding: ages are fixed to `generated_at` and the page never says its age (part of M3) | |
| A14 Refresh | pass: state, view, menu, repo kept in URL | `shared/shell.mjs` |
| A15 Double click, back, deep link | pass: deep link restores view; replaceState keeps back clean | |
| A16 Wrong order (read only) | pass: Stop only offered while running; write step not run: write | |
| A17 Pre-mortem | finding: the owner trusts "Leaking now 1" and misses the second open leak filed under "Needs a look" (H2) | |
| A18 Remove one | finding: column heading counts repeat card counts; "Rules" heading repeats the tab; pill repeats the big line (M2) | |
| A19 Cheap or expensive | finding: unstyled tables in Repositories and Rules read as cheap (H3) | `board-full-dark-rules-1440.png` |
| A20 Error-looking layout | finding: M6 (one card stretched to 1000 px) | `board-thin-light-home-1440.png` |
| A21 Different concept | pass: kanban by repository state is a new concept against ledger, roster, gauge; but DG25 says borrow a board only where data has its shape: repositories do not move through work stages, so the board form is borrowed (noted in M6) | |
| A22 Who calls whom | does not fit: no system diagram | |
| A23 Code or AI | does not fit: no model output | |
| A24 Self-diagnosis | finding: H4 (answered in lane 11) | |
| A25 Honest to what is built | finding: M3 (fake Mac clock fed by `generated_at`) | |
| A26 Two layers | does not fit: no 3D view | |
| A27 Adversarial text | pass: names and texts pass through `esc` | `shared/data.mjs` |
| A28 Reduced everything | finding: L9 (forced colours erase dot backgrounds; no script shows "Reading the contract samples…" forever); reduced motion passes | `board/style.css` |
| A29 Bar page | does not fit: not a [removed] tool page | |
| A30 Old way | finding: hover `title` used as the only data channel for the history; the platform popover or a labelled chart does this | `board/view.mjs` history() |

## Numbers re-derived (skeptic)

Full: pill 2 = `status.totals.open_now`; columns 1/1/1/2 = `repositories.totals.by_state`, sum 5 = `totals.repositories`; footer 12/56/5 = `status.totals`; report line 5 of 5, 1 unreadable, 2 found = `report/full`; "open 1 d" = 93 600 000 ms floored; "open 2 h" = 7 200 000 ms; "Checked 1 h 30 min ago" = 09:30 minus 08:00; "Last check 1 h 27 min ago" = 09:30 minus 08:03; rules 3 and 2 = `status.totals.by_kind`. No number is typed in the page. The faults are numbers that each have a source but disagree on one screen.

## Findings

### B1 Blocker. A running check breaks the window
- Lane 3, 6; rule TP23 (stability), lane 10.
- Evidence: `board-running-light-home-1440.png`, `board-running-dark-home-1440-menu.png`. Probe: spinner 158.5 x 158.5 px, title bar 214 px tall (53 px otherwise). The panel shows a 240 px spinner. The same markup draws after the owner presses Check all now in any state.
- Cause: `board/style.css` has no `.check-live svg { width; height }` and no `.check`, `.spacer`; ledger, roster and gauge define them.
- Fix: add `.check { display:flex; align-items:center; gap:10px } .check-live { display:inline-flex; gap:6px; color:var(--ink2) } .check-live svg { width:14px; height:14px } .spacer { flex:1 }` to the board, or move them to `shared/base.css` so no direction can miss them. Add a test that the title bar height does not change between `full` and `running`.

### H1 High. The history does not show what he asked for
- Lane 1, 2, 10, 14; rules MA08, DN20, DN21, CS16, MA12, TP6.
- Observation: "Last 5 checks, oldest first" and five 16 px dots. No dates, no time axis, no finds per check, no scope, no duration. Finds and date sit only in a `title` attribute; dots have tabindex -1 (probe), so keyboard and touch cannot reach them. Failed (amber #b7791f) and leaks (red #b13d17) differ by hue only; stopped and running are the same grey at opacity .55.
- Wanted: his words "how many times it has been invoked, how many times it has found something ... a history of runs or graph".
- Fix: replace the dots with a dated strip or bar chart of checks over the range: one bar per check on a day axis, bar height = `runs[].finds.total`, unknown drawn as a hatched slot with the word, outcome by shape (triangle, check, cross, square) and a label on the last bar; each bar focusable with a popover of date, scope, repositories checked, duration. Show `page.total` and a link to older checks when `next_cursor` is set.

### H2 High. "Leaking now 1" beside "2 open"; an open leak sits in "Needs a look"
- Lane 2 (A5, A17); rules TP6, CS20, TP5.
- Observation (full, running): pill "2 open", menu badge 2, panel "2 leaks are open"; column "Leaking now 1"; the second leak (sample-site, file, 2 h, "Remove it from the files") is a card in "Needs a look"; the panel tags sample-site "Cannot read" with no leak mark.
- The samples disagree (README names this), but the design picks the column from `repositories[].state` and the action from `status.open_leaks`, so it puts a leak in a non-leak column and two counts side by side that do not agree.
- Fix: one source for "leaking": draw the first column from `status.open_leaks` (one card per open leak) and place a repository once, in the most urgent column; when a repository has an open leak but another state, show both marks on the one card (TP20 overlay) and let the column count equal `open_now`. In the panel, list open leaks first with their step.

### H3 High. The Repositories view is an unstyled table with no detail and no action
- Lane 4, 14 (A4, A19); rules DN04, DN17, TP16, CS21.
- Observation: `.tbl` has no styles in board (probe: td padding 1 px); cells collide ("Not checked yet Not checked yet", "you have now.None" in Rules); headers centred over left values; at 390 px names wrap ("sample- / lib"). Clicking a card on Home opens this view and marks the row with `data-sel`, which has no style (probe: transparent): the click lands nowhere visible. No per-repository finds by kind (`repositories[].finds.by_kind` is a contract fact and is not drawn), no history per repository, no next step.
- Fix: style the table (row 40 to 52 px, 12 to 16 px cell padding, left-aligned headers, numbers right-aligned, `white-space:nowrap` on names), style the selected row, and open a detail pane beside it: finds by kind, open leak with next step and how-to, last check time, "Check this repository".

### H4 High. No action for a repository that cannot be read or was not checked; "Check again" checks everything
- Lane 11, 14 (A24); rules CS21, TP9, TP17.
- Observation: unread state card "sample-site / Cannot read" and full state "sample-kit / Not checked yet" have no control; the contract has `grant_read_access` and a one-repository scope. "Check again" inside a leak's how-to is the full check button. The menu panel lists repositories but no step for any leak.
- Fix: put "Give read access" (with its how-to) on the unread card and "Check now" on the not-checked card; label the how-to button "Check all again" or make it a one-repository check; add the next step to the panel's leak rows.

### H6 Medium. History count disagrees with the range count
- Lane 2 (A5). All clear: "Last 2 checks" beside "9 checks"; leak open: "Last 1 checks" beside "3 checks"; full: "Last 5 checks" beside "12 checks" with no way to older ones.
- Fix: say "5 of 12 checks" from `page.total`, and show the older-page link from `next_cursor`.

### M1 Medium. "5 of 5 repositories checked" beside a card "Not checked yet"
- Lane 2. Full: report says 5 of 5, board shows sample-kit "Not checked yet". Fix: when report and repository state disagree, name the gap on the card ("not in the last check") or drop the report line from Home.

### M2 Medium. Facts said twice
- Lane 1 (A18); rules MA03, TP5, DN17, CS18.
- No record: pill "Nothing recorded yet" and big "Nothing recorded yet."; empty: "Nothing watched" and "Nothing is watched yet."; engine off: pill "Engine not running" and banner "The check engine does not answer"; repositories row: "Not checked yet" three times; rules: "None in the repositories read" five times; "Rules" heading under the "Rules" tab; "Checked 1 h 30 min ago" on cards and "Last check 1 h 27 min ago" below (two times for one check).
- Fix: hide the pill when the body states the same thing; in the table show the unknown once and leave the other cells empty with one muted dash rule; one quiet line "none found in 4 of 5 repositories" above the rules; one "last check" time.

### M3 Medium. The menu bar clock is `status.generated_at`, not the time
- Lane 2 (A6, A13, A25). "4:30 AM" is the data time drawn where the Mac clock sits; it vanishes in engine off. Fix: show the real clock (or none) and put "as of 4:30 AM ET" once in the window footer.

### M4 Medium. Unknown drawn as blank in Rules
- Lane 3; rules TR04, UP9. No record and engine off: the found column is empty for every rule. Fix: "Unknown: nothing recorded yet" / "Unknown: engine not running" once above the table.

### M5 Medium. "3 found" in Rules has no window
- Lane 2. It is the range total (7 days), while Home shows 1 key leak open. Fix: header "Found Dec 13 to Dec 20".

### M6 Medium. Card wall and stretched single card
- Lane 1 (A20, A21); rules DN01, DG25. Thin: one card 1000 px wide; all clear: three full-width cards for three clear repositories; at 50 repositories the Clear column is a wall. Fix: clear repositories as a compact list or one line "3 clear: sample-lib, sample-api, sample-kit"; cap column width.

### M7 Medium. Contract facts of Home are not drawn
- Lane 2 (A3). `runs[].id`, `runs[].duration_ms`, `runs[].repositories_checked`, `runs[].finds.total` (hover only), `page.total`, `page.next_cursor`, `repositories[].finds.by_kind`, and the failed check's cause. Fix: as H1 and H3.

### M8 Medium. Targets under 24 px
- Lane 10. Probe: step summaries 126 x 18 and 156 x 18; card links 22 px tall; menu item 43 x 22. Fix: min-height 28 px on summaries and card links.

### M10 Medium. One failed sample read blanks the page
- Lane 3 (A11). `loadState` uses `Promise.all`; one failed part replaces the page with "Could not read the contract samples: ...". Fix: `Promise.allSettled`, draw what arrived and mark the missing part unknown.

### M12 Medium. Running and stopped checks look the same
- Lane 3 (A6). Probe: both dots grey #4a4a52 at .55. Fix: covered by H1 (shape per outcome).

### L1 Low. "1 checks", "1 repository checks"
- Lane 7. Fix: plural by count.

### L2 Low. Panel head icon touches its text
- Lane 1. `.mp-head` unstyled in board ("⚠2 leaks are open"). Fix: gap 6 px.

### L3 Low. Warn colour hard-coded
- Lane 6. `#b7791f` in `board/style.css` for `.bcol.warn` and `.dot.failed`, same in both themes. Fix: use `var(--warn)`.

### L4 Low. Native look not met (judged, HIG not run)
- Filled blue toolbar button, no window title, panel without vibrancy (MA11). Fix: borderless toolbar item with SF symbol plus label; panel material.

### L5 Low. "repository checks" is a made-up noun
- Lane 7; TP4. Fix: "56 repositories read over 12 checks".

### L6 Low (practice default). Phone: history hidden under an inner scroll
- Lane 12. At 390 px the window clips at its max height and the history peeks half-cut at the bottom (`board-phone-full-home.png`); table names wrap (`board-phone-repos.png`). Fix: let the window grow to content at phone width; nowrap names.

### L7 Low. No keyboard path for the main action
- A10. Fix: Command-R for Check all now, dots focusable (H1).

### L8 Low. Long names overflow cards (judged from CSS)
- A12. No `overflow-wrap` on `.bcard .link`. Fix: `overflow-wrap:anywhere` or ellipsis with full name on hover.

### L9 Low. Forced colours and no script
- A28. Dots are background colour only, so forced colours draws them all alike; with no script the page stays on "Reading the contract samples…". Fix: shapes per outcome (H1); a noscript line.

## What works, keep
- Columns by state answer "which repository needs me" in one glance; the leak card carries kind, age and the next step with a short how-to.
- Every number comes from a sample field; unknown is never 0 or clear on Home.
- Empty, no record, engine off and one-not-read each have their own true sentence; Check all now is disabled when nothing is watched.
- Menu icon changes shape by state (triangle, check, question, dashed).

COUNTS blocker=1 high=4 medium=11 low=9 unanswered=0
