Gate: FAIL (5 medium open)

# Ledger direction, design review run 9

Report: the Ledger direction of the Spillproof look (`docs/look/ledger/index.html` with `docs/look/shared`), REVIEW, FULL run P0 to P7, finished 4:24 PM EST on Dec 29, 2026. Reviewer did not draw the page. Method: the design runbook and its check library, by one session (no helper sessions; the judge and skeptic passes were separate passes of the same session with their own scripts).

Served from the repository root on port 8911 by a local static server. One headless Chromium, one page at a time, closed at the end. The read-only guard of the design runbook was on every browser context (0 blocked requests in all three scripts). Pictures and logs: `.review/ledger-run9/` (not committed).

Coverage: 9 states x 3 views x 2 widths (1280, 390) x 2 themes = 108 pages, all reached and pictured. Flows walked: Check all now, Stop (from Full and from the running sample), double click, keyboard Check and Stop, the menu bar panel (click, Tab, Escape, a row, its own Check all now) at 1280 and 390, every how-to at 1280 and 390, the full keyboard walk, Back, deep link, a bad address, failed read and Try again, slow read, reduced motion, forced colours, print, scripts off, 320 wide at 200 percent (root font and zoom), 10x data with long, accented and hostile names. The look test (`node --test test/look.test.mjs`) passes 14 of 14.

Findings per level: VISUAL 3, UI 6, UX 6, WORKFLOW 3, PRODUCT 1. Census: 23 controls on the Full Home (12 sample-bar chips outside the product, the menu bar icon, 3 view tabs, Check all now, 2 repository links, 2 how-to steps, 5 chart columns that take focus); surfaces opened: menu bar panel, both how-tos, the Check and Stop states, the failed-read frame, the Repositories row selection; surfaces not reachable: none. Not flagged shallow (WORKFLOW and PRODUCT findings exist).

## The owner's four reasons, judged by name

| Reason | Verdict | Evidence |
|---|---|---|
| Design for the person who reads it (the first thing read is clear) | Pass, with two lows | The answer is in the first view in all 108 pages (measured: heading above the fold 108 of 108). The title-bar mark ("2 leaks open") is the first text at the top left; the heading says the same thing in 20 px. Lows N8 (the mark and the heading repeat), N9 (focus order runs right column first, then the chart right to left) |
| Information design | Finding | Numbers all match the samples (below). But the Repositories view drops what Home promises (N3), Rules says "None found" for checks that did not run (N4), and two words have no meaning given (N6, N7) |
| Data visualization (marks sized by meaning, no near-empty plots, unknowns not sized like data) | Finding | Unknowns pass: a failed or stopped check is a dashed stub with the word "Unknown", never a bar of a height. Near-empty plots fail: in Leak open one check of 1 find is a 319 px slab that fills 7 percent of a 289,000 square px chart, with no axis; in Full a 2 is drawn just as tall (N1) |
| Actionability (each open leak shows its next step) | Finding | Home passes: each open leak has its step, a how-to and Check again. The Repositories view, where the leak link, the menu panel row and the "give read access" note all lead, shows no step at all (N3) |

What the app must show, as seen: what Spillproof watches (Rules view and "Repositories watched"), how many checks ran ("Checks 12"), how many found something ("Leaks found 5" and the chart), how many repositories ("5"), the state of each leak (Open now list, with kind, age and step); a home with history, a repository view and a rules view. All present.

## Findings

Severity scale of the design runbook. Phone findings are practice defaults. No blocker, no high.

### N1, medium: a single check fills the whole chart (near-empty plot, marks not sized by meaning)
- Current: Leak open, Home, 1280: one column, value 1, bar 319 px tall; the bar is 20,964 of 288,719 square px of the chart (7 percent); no axis or scale mark. Full: the 2 is 319 px and the four other columns hold a 3 px stub or a dashed stub. A 1 and a 2 look the same size across states. Evidence `leak-home-1280-light.png`, `skeptic-M1-leak-1.png`, `skeptic-M1-leak-2.png`, `skeptic.json` (M1).
- Result: the eye reads one huge red slab as "a lot", while it is one find; most of the hero is empty space.
- Expected: the owner's data visualization reason; check library F2 (data truth), A20.
- Probe: open `?state=leak&theme=light&view=home` at 1280; count `.col` (expect 1) and read the `.bar` height (expect 319). Re-run twice on fresh loads: reproduced twice.
- Fix: give the bar a fixed scale per find (for example 24 px a find with a cap, the value printed on the bar) or a light axis with whole-number ticks; when fewer than 3 checks are on record, draw a short strip of marks (about 80 px) instead of the full-height plot, and give the free height to the open list.

### N2, medium: after Stop, the chart still says "Checking" with a spinning mark
- Current: Check runs state, Home, 1280. Press Stop. The title bar reads "Stopped" and "Check all now"; the menu icon label drops "checking now"; the chart's 4:00 AM column still reads "Checking" with its spinning ring. The stop answer names the same run (`run-00000006`) the chart draws. Evidence `flow-running-stopped-1280.png`, `skeptic-M2-1.png`, `skeptic-M2-2.png`.
- Result: two signals on one screen disagree about whether a check runs (A6 lying signal).
- Expected: check library F3 (states), A6.
- Probe: open `?state=running&theme=light&view=home`, click `.titlebar [data-action="stop"]`; count `.col` whose text holds "Checking" (expect 1) and read the animation of `.hero .spin` (expect "spin"). Reproduced twice.
- Fix: when the stop answer arrives, draw its run as Stopped in the chart (the stop answer carries the run id), and stop the spin.

### N3, medium: the Repositories view shows no next step, though every route to it promises one
- Current: Full and Leak open: the leak link in Open now and the menu panel row both open Repositories with the row marked; the row shows "Leak open" and the finds, and no step, how-to or Check again. One not read: Home says "Open Repositories to see which and to give read access"; the row reads "Cannot read" and nothing else. Measured: 0 step controls in the view in all three states. Evidence `flow-repos-from-home-full.png`, `flow-repos-from-home-leak.png`, `flow-repos-from-home-unread.png`, `flow-menu-row-1280.png`, `skeptic-M3-full-1.png`, `skeptic-M3-unread-2.png`.
- Result: the person who follows a leak to its repository loses the step; the read-access promise leads to a dead end.
- Expected: the owner's actionability reason; check library F12 (workflow UX), F18 (product), A9.
- Probe: open `?state=unread&view=home`, click `.rail [data-go="repos"]`; count `main details.step, main [data-action]` (expect 0); search the view text for "read access" (expect none). Reproduced twice in Full and One not read.
- Fix: put the same step control (`nextControl`) on each leak row and a "Give read access" step on each row that cannot be read; or keep the leak link on Home and open its how-to in place instead of switching views.

### N4, medium: Rules says "None found" for checks that did not run
- Current: Empty state, Rules: 0 repositories, 0 checks, and every rule reads "None found". The lede says "Private words and names are not checked", and the row "Private repository name" beside it still reads "None found". Evidence `empty-rules-1280-light.png`, `skeptic-M4-1.png`, `skeptic-M4-2.png`.
- Result: an unknown is drawn as a measured zero; a check the page itself calls off is shown as a clean result.
- Expected: the owner's data visualization reason (unknowns not sized like data); check library F2, A6.
- Probe: open `?state=empty&view=rules`; read each `.rule` text (expect "None found" six times) and `.lede` (expect "not checked"). Reproduced twice.
- Fix: with zero checks or zero repositories, print "Not checked yet" in place of the count; with no private list, print "Not checked: no private list" on the private-word and private-repository-name rows.

### N5, medium (practice default, phone): the Repositories table runs past the window at 390
- Current: Full and Check runs, Repositories, 390 wide, both themes: the table ends 109 px past the window; the Finds cell "2 Key or token 1, File to keep private 1" shows 124 of its 233 px. At 320 wide and 200 percent zoom the same. Evidence `full-repos-390-light.png`, `zoom-320-200pct-repos.png`, `skeptic-M5-1.png`, `skeptic-M5-2.png`.
- Result: the kind of the second find is cut, with no cue that the area scrolls sideways.
- Expected: design runbook section 8 (no cut content at 320), check library F13.
- Probe: open `?state=full&view=repos` at 390; read `.tbl` right minus `.window` right (expect 109). Reproduced twice.
- Fix: at 720 and below, let the Finds cell wrap (drop `white-space: nowrap` on `.finds-c`) or stack each row as name, state and finds on two lines.

### Low findings

| Id | Level | Finding | Evidence | Fix |
|---|---|---|---|---|
| N6 | UI | "Repository checks 56" is not explained; Rules shows "3 found" with no window (the range is said only on Home) | `full-home-1280-light.png`, `full-rules-1280-light.png` | Name it "Repositories checked, all checks added up" or drop it; say "Dec 13 to Dec 20" once on Rules |
| N7 | UI | Thin, Rules: the lede reads only "Nothing recorded yet" (it means the private list state) beside two "None found" rows | `thin-rules-1280-dark.png` | Say "Private list: nothing recorded yet" |
| N8 | VISUAL | On Home the title-bar mark and the heading say the same fact ("2 leaks open", "2 leaks are open") | `full-home-1280-light.png` | Keep the mark for Repositories and Rules; on Home let the heading carry it |
| N9 | UX | Focus order at 1280 runs the right column first, then the chart right to left, while the eye reads the chart first at the left | `flows.json` tab_order_full_home_1280 | Put the answer column at the left at wide widths, or keep DOM and visual order the same |
| N10 | VISUAL | All clear and Thin: about 270 px of empty window under the content (A20) | `clear-home-1280-light.png` | Let the window take its content height down to a smaller minimum |
| N11 | UX | Back after Home, Repositories, Rules leaves the app (views use replace, history length 2) | `flows.json` back | Push a history entry per view, or accept it as a native-window mock and say so |
| N12 | UI | An unknown view in the address draws Home with no tab marked | `flow-bad-query.png` | Fall back to `view=home` in the state, so the Home tab is marked |
| N13 | UX | Failed read: focus stays on the page body; after Try again the focus is lost again | `flows.json` failed_read, failed_retry | Move focus to Try again on failure, to the heading after a good retry |
| N14 | UI | Root font at 200 percent does not grow any text (all sizes in px); zoom works | `flows.json` root_font_200, `zoom-320-rootfont200.png` | Use rem for type sizes |
| N15 | UI | At 390 the window's inner scroll area does not scroll by keyboard: Rules hides 112 px of the list, Repositories 109 px sideways; the accessibility engine flags it on 14 pages | `kbd-scroll-rules-390.png`, `sweep.json` | Make `main` focusable with a name, or let the page scroll instead of the window at phone width |
| N16 | UX | With 20 open leaks (10x data) the totals fall below the fold of the right column | `a12-10x-home-1280.png` | Cap the open list at 5 with "and 15 more" |
| N17 | VISUAL | Drawn window, checked by hand against Apple's guidelines: no window title; the view switcher sits at the leading edge, not the centre; the primary button is tinted in the toolbar | `full-home-1280-light.png` | Give the window a title; centre the view control; consider a plain toolbar button |
| N18 | UI | Stylesheet drift: `.col-track` set 5 times, `.lead` 3 times, `.slot.older` 3 times, 5 `!important` | `docs/look/ledger/style.css` | Fold the round fixes into one rule per selector |
| N19 | UI | The popover and the one-open-at-a-time how-to are built by hand where the platform does it (A30) | source `shared/shell.mjs` | Use the popover attribute and `details name` |

Sample faults seen, not page faults (the page draws each sample as it is): the known ones in `docs/look/README.md`, plus three that the README does not list: `status/leak-open` counts 3 checks while `runs/leak-open` has 1 on record (total 1); `status/all-clear` counts 9 checks while `runs/all-clear` has 2 (total 2); in Thin, `report/thin` finished on Dec 20 while the one run in `runs/thin` started on Dec 19. The page shows "Checks 3" beside a chart of one check with no "shown of" note, because the runs sample says that one is all.

## Numbers checked against `contract/samples`

All re-derived from the JSON, not from the page:
- Full: repositories 5, checks 12, repository checks 56, leaks found 5, key 3, file 2, open 2 (sample-api key 26 h = "1 d", sample-site file 2 h); last check 09:30 minus 08:03 = "1 h 27 min ago"; "5 of 5 checked, 1 not readable, 2 leaks found" from `report/full`; chart values 2, 0, Unknown, Unknown, 0 and scopes All 5, 1 repo, Push, All 2, All 5 from `runs/full`; "5 of 12 checks on record are shown" = 6 runs less the stale running row. Times 08:00Z = 3:00 AM EST, zone said once.
- Thin 1, 1, 1, 0; Empty: nothing; All clear 3, 9, 40, 0; Leak open 2, 3, 12, 1, private address 10 min, Rewrite the history; No record: unknown, no zero drawn; One not read 2, 9, 40, 0, 1 not readable; Engine off: "Try again in a minute." from `error/engine_unavailable`; Check runs "Checking 0 of 5" from `report/no-record`; Stop shows "Stopped" from `actions/stop-response`.
- Repositories and Rules counts match `repositories/*` and `status/*.totals.by_kind` in every state. No mismatch on the page side.

## Run table

Results: pass, finding (ids), not run (reason), does not fit (reason).

| Row | Result | Evidence |
|---|---|---|
| P0 intake | pass. Surface: dashboard and tool window (union of lanes). Job: tell the person at a glance whether any leak is open in their repositories, what Spillproof watches and has checked over time, and the next step for each open leak. Source: the task owner's brief and `docs/look/README.md`. Who: a developer glancing from the menu bar. Can I rest: yes in 5 s from the mark and heading | this report |
| P1 capture | pass: 108 pages, flows, DOM, styles, accessibility engine, console (0 errors), network (0 blocked) | `sweep.json`, `flows.json`, 294 pictures and data files |
| P2 lanes | pass (rows below) | |
| P3 judge | pass: severity, level, probe and fix per finding; taste rows capped at medium | this report |
| P4 skeptic | pass: N1 to N5 re-run twice each on fresh loads, all reproduced; numbers re-derived from the JSON | `skeptic.json`, `skeptic-*.png` |
| P5 improve | three directions in text (below); prototype not run: the brief forbids edits under `docs/look` | this report |
| P6 verify | not run: no fix was made in a read-only review | |
| P7 report | pass | this file |
| Lane 1 taste and defaults | finding N8, N10 | `full-home-1280-light.png` |
| Lane 2 information, data truth | finding N1, N4, N6; numbers pass | `skeptic.json`, samples |
| Lane 3 states | finding N2; 9 of 9 states reached at both widths and themes | `flow-running-stopped-1280.png` |
| Lane 4 interaction, transitions | finding N11, N13; Check, Stop, double click, focus after a check action pass | `flows.json` |
| Lane 5 motion and delight | pass: the only motion is the checking ring, stopped by reduced motion (cites A28) | `flows.json` reduced_motion |
| Lane 6 design-system drift | finding N18; run on the base page, the menu panel and the how-tos | `style.css` |
| Lane 7 copy, voice | finding N6, N7; sentence case, no em dashes, 12-hour times, zone said once pass | sweep text |
| Lane 8 landing narrative | does not fit: not a landing page | |
| Lane 9 3D and canvas | does not fit: no canvas or 3D | |
| Lane 10 access and performance | finding N14, N15; contrast and other engine rules pass on 108 pages, targets 24 px or more pass, no console errors | `sweep.json` |
| Lane 11 workflow UX | finding N3; A24 answered here: pass, the page offers the only steps a person must take (replace, remove, rewrite, give access) and Check again | `flow-repos-from-home-unread.png` |
| Lane 12 responsive (practice defaults) | finding N5, N15; no page-level sideways scroll on 108 pages; 320 at 200 percent walked | `zoom-320-200pct-*.png` |
| Lane 13 attack battery | answered as A1 to A30 below | |
| Lane 14 product, outcome, workflow | finding N3 (cite); outcome: no leak goes public unnoticed, measure: every open leak has a step one click away; writes: none, Check all now and Stop only show sample answers | `flows.json` |
| Native Mac window lane | not run: the design runbook has no lane for it and no native window exists yet; the drawn window was checked by hand against Apple's guidelines (window, toolbar, menu bar extra): finding N17; the menu bar icon is a one-colour symbol whose shape tells the state, a pass | `full-home-1280-light.png`, `flow-menu-1280.png` |
| A1 five-second test | pass | `full-home-1280-light.png` |
| A2 can I rest | pass | same |
| A3 is anything red | pass: one Open now list and one mark | same |
| A4 distant read, then click in | finding N3 (the click in loses the step) | `flow-menu-row-1280.png` |
| A5 reconcile | pass on the page; sample faults listed above | samples |
| A6 lying signal | finding N2, N4 | `skeptic-M2-1.png`, `skeptic-M4-1.png` |
| A7 stranger explainer | pass, with N6 | |
| A8 trace the logic | pass: each check names its scope and outcome | `full-home-1280-light.png` |
| A9 first-time visitor | pass: Empty and No record say what to do first | `empty-home-1280-light.png` |
| A10 expert in a hurry | pass: every control reachable by keyboard, ring on each | `flows.json` tab order |
| A11 hostile network | pass, with N13: failed read draws nothing it cannot read and offers Try again; slow read names its wait | `flow-failed-read-1280.png`, `flow-slow-read-1s.png` |
| A12 10x and 0x | pass, with N16: 60 checks, 600 on record, 50 repositories, 200-character, accented and hostile names, no page sideways scroll | `a12-10x-*.png` |
| A13 tab away and back | does not fit: ages are fixed to the sample's own time; the page has no live clock | |
| A14 refresh | pass: state, view, theme and repository stay in the address | `flow-deeplink-repo.png` |
| A15 double click, back, deep link | finding N11, N12; double click and deep link pass | `flows.json` |
| A16 wrong order | pass: Stop shows only while a check runs | |
| A17 pre-mortem | finding: the likely bad decision is trusting "None found" for a check that never ran (N4), or losing the step after following a leak (N3) | |
| A18 remove one | finding N8 | |
| A19 cheap or expensive | pass | |
| A20 error-looking layout | finding N10 | `clear-home-1280-light.png` |
| A21 different concept | pass: answered in lane 14 and the directions below | |
| A22 who calls whom | does not fit: no system diagram | |
| A23 code or AI | does not fit: no model output on the page | |
| A24 self-diagnosis | pass (answered in lane 11) | |
| A25 honest to what is built | pass: Check all now and Stop show only the sample answers, and the sample bar says it is outside the product | |
| A26 two layers, one language | does not fit: no flat and 3D pair | |
| A27 adversarial text | pass: names with markup render as text, 0 images made, no script ran | `a12-10x-repos-1280.png` |
| A28 reduced everything | pass: reduced motion stops the ring; forced colours keep bar fills; print draws the window; scripts off shows only the loading line (an app needs scripts) | `a28-*.png` |
| A29 bar page test | does not fit: not a page of that tool family | |
| A30 old way | finding N19 | `shared/shell.mjs` |

## Opinion

Keep the answer column and the Open now list; they are the page. Merge the title-bar mark and the heading on Home. Shrink the chart until there are enough checks to make a shape, and spend the height on the open list. Carry the step control to every place a leak appears, so the person never has to go back to Home to act.

## Three directions (P5, text only)

1. Answer and act (recommended): Home is the open list with its steps; the history becomes an 80 px strip of fixed-size marks with the value on each; Repositories rows carry the same step. Fixes N1, N3; fewer elements than now.
2. Let the engine decide: after a step, the engine re-checks that one repository by itself on the next push; the page shows only leaks and unread repositories, and the chart only when 3 or more checks are on record. Fixes N1, N3, N4; needs engine work.
3. Calm ledger: the sentence, the list, and the history as a short table (date, scope, outcome, finds) with no chart. Fixes N1; loses the at-a-glance shape.

## Kept (what works)

The answer heading with a shape and a word for each state; unknown checks drawn as a dashed stub with "Unknown", never as a height; a narrow bar and a scope word for a check of one repository; the how-to that opens beside its step and closes on Escape; focus that follows Check all now to Stop and back; the failed-read frame that draws nothing it cannot read; the menu bar icon whose shape changes with the state.

## Coverage

| Finding | Outcome | Reason |
|---|---|---|
| N1 to N5 | open, for the builder | review only, no edit under `docs/look` |
| N6 to N19 | open, for the builder | same |

COUNTS blocker=0 high=0 medium=5 low=14 unanswered=0
