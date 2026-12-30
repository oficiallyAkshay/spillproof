Gate: FAIL (0 blocker, 0 high, 1 medium open)

# Roster, design review run 21

Direction: Roster of the Spillproof look (`docs/look/roster` with `docs/look/shared`). FULL run of the the design skill skill (P0 to P7) by one independent reviewer, December 29, 2026 (Eastern). I did not draw this page. Read only: I changed no file except this report. My scripts and pictures are in `/tmp/r21` (outside the repository).

Build under review: HEAD 0a8bede (round 32) plus the uncommitted round 33 change in the working tree (`view.mjs` +11 -11 lines, `style.css` +3 lines; `git diff HEAD`). The served files equal the files on disk (checked by `diff` against `http://localhost:8765`). Run 20 (`roster-run20.md`, staged, not edited) was made on round 32.

Skill version: the pinned copy at `~/.claude/skills/design-skill` (SKILL.md, runbook.md, check-library.md, `references/native-mac-windows.md`). `jev decide` and `jev run`: not used; no helper was started, every determination is my own judgment, logged here. Tools: Chrome headless for the 1280 and 760 pictures; Playwright with system Chrome for 390 and for measures (Chrome headless cannot go below about 500 px).

## P0 intake

- Surface: native Mac app mock in HTML (menu bar icon and panel, one window with Home, Repositories, Rules). Job: show whether a leak is open, what to do about it, and what Spillproof watches, how often it ran and found something, so the owner can glance and rest. Not UNCONFIRMED: the owner's words name it.
- Can I rest in five seconds: yes in every state. Headline, pill and menu bar badge agree ("1 leak is open, 1 not confirmed", "1 open", "1").
- Pages: 9 states x 3 views x 2 widths (1280, 390) x 2 themes = 108 pages, plus the menu panel, 320, 600, 760, 1024, 1440 wide, window heights 640, 700, 800, 900.
- Safety: local static server, GET only, no write. Sign-in: none. Browser weight: light (no canvas), one browser at a time.

## Evidence run (P1)

| Check | Result | Evidence |
|---|---|---|
| 108 pages: console and page errors, sideways overflow, element past the edge, text under 12 px, target under 24 px, h1 count | 0 errors except one 404 for `favicon.ico` (L10); 0 overflow; 0 past the edge; 0 targets under 24 px; 1 h1 each. Text under 12 px: only the 11 px "Dec 13 to Dec 15 not loaded" label (5 states; L7) | `/tmp/r21/matrix.json`, `sweep.log` |
| Contrast 4.5 (3 for large text), 6 states x 3 views x 2 themes at 1280 | 0 failures; the probe reported a planted pale span (ratio 1.87), so it can fail | `/tmp/r21/sens.mjs` |
| Project tests `node --test test/look.test.mjs` | 14 of 14 pass | run in the repo, read only |
| Fold at four window heights, Full Home | chart ends at y 608 at 1280x640, 1024x700, 1440x900; it is inside the first view each time | `flows.mjs` output |
| Widths 320, 600, 760 | no page scrolls sideways with the samples | `flows.mjs` |
| Edge data (rewritten sample in the browser route, no file changed) | `<img onerror>` name: 0 dialogs, 0 images; long and accented names: no overflow at 1280; zero repositories: "Nothing is watched yet"; reduced motion and forced colours: loads; scripts off: "Reading the contract samples…" only; 30 checks on one day at 390: page scrolls sideways (main 534 px in a 374 px column; L6) | `edge.mjs` |
| Keyboard focus on a chart bar | the focus ring is cut off at the top by the chart wrapper (L3, new in round 33) | `/tmp/r21/focus.png` (4x crop) |
| State flow | Check all now: how-to buttons disabled while checking; Stop: returns to "Check all now" with focus kept; bad `repo=` falls back to the first repository; repository link opens the Repositories view | `order.mjs` |

## Run 20 findings F1 to F6: fixed or open

| # | Run 20 fault | Now | Evidence |
|---|---|---|---|
| F1 | tally "1 Leaks found" counted checks beside tile "5 leaks found" counting leaks | FIXED. The tally reads "5 of 12 checks: 1 found leaks, 2 Clear, 1 Stopped, 1 Failed". The lead "N of 12 checks:" says the unit. Left over: "1 found leaks" is not grammatical in the singular, and the words "found leaks", "Leaks found" (log tag, tile, column) still sit near each other (L1, L2) | `view.mjs:34-35`, `/tmp/r21/full-l.png` |
| F2 | tally had no denominator, "5 of 12" sat under the log | FIXED. The count is in one place only, "5 of 12 checks:", at the head of the tally. The note under the log is gone. One count of the same checks on the page | `view.mjs:34-35` |
| F3 | heading "Checks, newest first" over an oldest-first chart | FIXED. Heading is "Checks"; the table head says "Checked, newest first (EST)"; the chart carries its own date labels | `view.mjs:108`, `:115` |
| F4 | "No checks Dec 13 to Dec 19" printed while totals say more | FIXED for Leak, Clear, One not read: the early days draw the hatched "not loaded" slot and the line "No checks ..." is gone; "cut" is decided from the larger total (`view.mjs:31`, `:43`). NOT fixed in Thin (M1): the sample itself disagrees, and the page prints both sides | `view.mjs:31`, `:43`; matrix texts |
| F5 | word "Checking" broke into three lines in a 28 px slot | FIXED. The running slot draws no word (`view.mjs:63`); only the spinner shape under a short mark, the tally "1 Checking" and the log row say it. Stopped and Failed words sit on one line at 69 x 23 px (`style.css:131`) | `/tmp/r21/run-l.png`, `flows.mjs` |
| F6 | unconfirmed leak looked like a confirmed one on the row | FIXED. The row reads "File to keep private, open 2 h (not confirmed)" in the warning colour, beside the tag "Cannot read" and the action "Give read access" | `view.mjs:100`, `/tmp/r21/full-l.png` |

What round 33 changed that I checked for breakage: the tally gets its own wording and denominator (ok, grammar low); the `Checking` word is skipped (ok); `.strip-wrap { overflow-x: auto }` now applies at every width and so also forces `overflow-y: auto`, which cuts the top of the keyboard focus ring (L3); at 390 the same rule is meant to keep a wide chart inside its column but does not (L6). Nothing else broke.

## The five faults the owner's earlier review named (Full state Home)

| # | Fault | Now | Evidence |
|---|---|---|---|
| 1 | Checks chart caption and the log gave two counts of the same checks | FIXED. One count, "5 of 12 checks:", above the chart. The log has no count line. The tile "12 checks run" is the total and the tally says how many of it are drawn | `/tmp/r21/full-l.png` |
| 2 | Stopped and Failed days were empty dashed boxes, nothing tallied | FIXED. Slot words "Stopped" and "Failed" (one line each), shapes under them, and the tally says "1 Stopped", "1 Failed". The leak count stays "Unknown" in the log because the sample has none; it is not drawn as zero | picture, `view.mjs:63` |
| 3 | History chart below the fold | FIXED. Chart bottom at y 608 at 1280x640; at 390x844 it ends at y 724 (Leak, dark: y 701) and comes before the repository list | `flows.mjs`, `/tmp/r21/s/full-home-390-light.png` |
| 4 | Sample-site leak and its not-confirmed state told three times; not-checked and cannot-read repeated | FIXED on Home. Told in the headline, the tag "Cannot read" with "(not confirmed)" on the line, and one action. No sentence repeats it; "Not checked yet" is a tag only. The Repositories view still tells it five times (L11), and the panel and inspector use two more phrasings (L14) | `view.mjs:100`, `:125-132` |
| 5 | 390 wide, Leak state, dark: no history chart | FIXED. Drawn at 124 px wide: "1 of 3 checks: 1 found leaks", the bar "1", the hatched "Dec 13 to Dec 19 not loaded" slot, and the log | `/tmp/r21/s/leak-home-390-dark.png` |

## Does Home contradict itself? Yes, in three places (all caused by the samples; the page draws both sides)

1. Thin: "Last check 1 h 30 min ago. It found nothing." (report: Dec 20, 3 AM) against the chart line "No checks Dec 13 to Dec 18; Dec 20." and a log whose newest row is Dec 19 (`runs/thin` has one check, on Dec 19). See M1.
2. Leak: "Private address, open 10 min" beside "Last check 1 h 30 min ago. It found 1 leak." A leak 10 minutes old cannot have been found 90 minutes ago. See L4.
3. Check runs: the tile says "12 checks run" and the tally "6 of 12 checks" counts one check that is still running ("1 Checking"). See L15.

Full, Clear, One not read, Empty, No record, Engine off: no contradiction found. In Full, "5 leaks found" (tile, all checks), "It found 2 leaks" (last check) and the bar "2" are three different things, each labelled; they agree with the sample.

## Numbers re-derived from the samples (A5)

| Number on Full Home | Source | Result |
|---|---|---|
| 5 repositories watched | `repositories/full` totals.repositories | match |
| 12 checks run | `status/full` totals.runs | match |
| 5 leaks found | `status/full` totals.leaks_found | match |
| "1 leak is open, 1 not confirmed" | open_now 2; `sample-site` unreadable | match |
| "5 of 12 checks": 1, 2, 1, 1 | `runs/full` has 5 non-running rows: leaks_found 1, clear 2, stopped 1, failed 1 | match |
| "Last check 1 h 30 min ago. It found 2 leaks." | `report/full` started 08:00Z, `status/full` generated 09:30Z, totals.total 2 | match |
| Leak: "1 of 3 checks" | `status/leak-open` runs 3, `runs/leak-open` 1 row | match |
| Thin: "1 of 1", "last check 1 h 30 min ago" | `runs/thin` 1 row (Dec 19); `report/thin` Dec 20 | page agrees with each source; the two sources disagree (M1) |

## Findings, ranked

No blocker. No high. A finding seen only with a sample or a forced state cannot be high (skeptic rule 3).

### Medium

| Id | Where | Observation | Wanted | Evidence |
|---|---|---|---|---|
| M1 | Home, Thin | The line under the repository list says the last check was 1 h 30 min ago (Dec 20, 3 AM). The chart column says "No checks Dec 13 to Dec 18; Dec 20." and its only check is Dec 19. Same screen, two answers to "when did it last run". Cause: `report/thin` is dated Dec 20, `runs/thin` lists Dec 19 only. The page already knows both and prints both | Draw the day of the report's check in the chart or take the gap line from the same record as "Last check"; or fix the sample. If the sample is wrong, say so in the README sample faults | `view.mjs:25`, `:69`; `contract/samples/report/thin.json`, `runs/thin.json`; `/tmp/r21/thin-l.png` |

### Low

| Id | Where | Observation | Evidence |
|---|---|---|---|
| L1 | Home tally | "1 found leaks" (no singular); "1 of 1 checks" in Thin; the line wraps to a second row at 1280 in Full ("1 Failed" alone on row two) | `view.mjs:34-35`, `/tmp/r21/full-l.png` |
| L2 | Home words | One idea, four phrasings: tile "leaks found", tally "found leaks", log tag and column "Leaks found" / "Found", and the column heading "Repositories · leaks found in the last check" over rows that list leaks open now with their age ("open 1 d"), not what the last check found. Round 33 made the units clear; the heading over the rows is still loose | `view.mjs:34`, `:96`, `:107`, `:115` |
| L3 | Chart, keyboard focus | Round 33 put `overflow-x: auto` on `.strip-wrap` at every width; that makes `overflow-y: auto` too, so the focus ring of a bar is cut off along its top edge (sides and bottom show). New this round | `style.css:133`, `/tmp/r21/focus.png` |
| L4 | Home, Leak (sample) | "open 10 min" beside "Last check 1 h 30 min ago. It found 1 leak." Sample fault; the page draws both. Carried | `status/leak-open`, `report/leak-open`, `view.mjs:25`, `:100` |
| L5 | Home at 860 px and narrower | The chart and log come before the repository list (`order: -1`). At 390 in Leak the leak's action "Rewrite the history" starts below the first screen of 844 px. The headline and pill say the leak; the step is two screens down. Carried | `style.css:130`, `/tmp/r21/s/leak-home-390-dark.png` |
| L6 | Home at 390, a busy day | 30 checks on one day: the page scrolls sideways (main 534 px in 374 px). The round 33 `overflow-x: auto` was meant to contain it; it does not, most likely because `.cols2` is `1fr` (not `minmax(0, 1fr)`) at 860 px and narrower, so the column grows to the chart. Not run: a fix. No sample has this; made by rewriting the sample. Carried | `edge.mjs`, `style.css:106`, `:130`, `:133` |
| L7 | Home chart, hatched slot | "Dec 13 to Dec 15 not loaded" is 11 px and sideways. Carried | `style.css:93` |
| L8 | Home row "Not checked yet" | A name and a tag, no next step on the row. Carried | `view.mjs:100-103` |
| L9 | Menu panel, dark | `--panel` is not defined in `base.css`; the sticky action strip is a black slab behind "Check all now". Carried | `style.css:95`, `/tmp/r21/menu-d.png` |
| L10 | Every first load | `favicon.ico` 404, one console error. Carried | `index.html:3`, `sweep.log` |
| L11 | Repositories, `sample-site` | One state told five times (tag, note, "Not confirmed" line, "Last check: Cannot read", "Leaks found: Cannot read"); "Give read access" twice. Carried | `view.mjs:125-132` |
| L12 | Home chart and log | The same five checks drawn twice, as bars and as a table. The owner asked for "a history of runs or graph"; the log carries the clock time and the unknown results. Carried | `view.mjs:108` |
| L13 | Home tile row | Three number cards are the stock dashboard template; the owner asked for these numbers. Taste, capped at low. Carried | `view.mjs:96`, `style.css:100-101` |
| L14 | Not confirmed | Three phrasings: "(not confirmed)" on the Home row, "Not confirmed: not read" in the panel, "Not confirmed: the last check could not read it" in the inspector. Carried, now with one more | `view.mjs:100`, `:125`, `:171` |
| L15 | Home, Check runs | The tile says "12 checks run" and the tally "6 of 12 checks ... 1 Checking", so the 12 includes a check not yet done. Also the mock's Check all now draws no running slot (only this sample state does) | `view.mjs:31`, `:35`; `order.mjs` |
| L16 | Record | `docs/look/design-review.json` line 2 still names Roster run 19 as the last run; round 32 and round 33 changed Roster after it. This run is the first made after round 33; update the record with it | `docs/look/design-review.json:2` |

Run 20 lows not re-tested this run (carried, not counted): panel does not close on outside click, px font sizes at 200 percent, tag break at 320 and 200 percent, README query keys without `offline`, address keeps `repo=` after a state switch, break slot `role="img"` inside a list, chart bar is not a link.

## The owner's four reasons, answered by name

**the design skill.** Mostly met. The job reads in a glance and all nine states draw (none blank, none shown as zero or clear). Every number matches its sample. The six run 20 mediums are fixed. One medium is left (M1, Thin, a sample that disagrees with itself and a page that shows both). Verdict: one medium open; the Full state, which the owner named, has none.

**Information design.** Better again. Home is one sentence, three numbers, the repositories (left), the checks (right). The count of checks is stated once and with its denominator; the heading is true; the unconfirmed leak is marked on its own row; no "No checks" claim is made for a range that holds checks except in Thin. What is left is wording: "1 found leaks" (L1), "leaks found" in four forms (L2), "not confirmed" in three (L14).

**Data visualization.** The chart answers "how often did it run and find something": a slot a day, a bar a check, the count over each bar, shape plus word for clear, stopped, failed and running, and one tally of results above it. Stopped and Failed are named and counted. It is inside the first view at every window height tested and at 390. Weak points: keyboard focus ring cut at the top (L3, new), 11 px sideways label (L7), the busy-day overflow at 390 (L6), and the log repeats it (L12). Chart honesty is kept: a check with no count is "Unknown", never zero.

**Actionability.** One primary action, "Check all now", top right; it becomes "Checking 0 of 5" with "Stop", and focus stays. Each open leak has its step on its row ("Replace the secret", "Rewrite the history", "Give read access") that opens a short how-to with "Check again". Gaps: "Not checked yet" has no step on its row (L8); at 390 the leak's step is below the chart (L5); the bars lead nowhere; no check for one repository.

## The owner's words

| He asked | Where on Home | Verdict |
|---|---|---|
| What Spillproof watches | repository list, tile "5 repositories watched" | yes |
| How many times it ran | tile "12 checks run", tally, chart, log | yes |
| How many times it found something | tile "5 leaks found" (leaks); tally "1 found leaks" (checks, of the 5 drawn); bars and log per check | yes for leaks; for checks that found something only among those drawn (the sample has no field for all 12) |
| How many repositories | tile, list | yes |
| State of any spillage | headline, pill, badge, row tag, "(not confirmed)", next step | yes |
| A home with a history of runs or graph | chart and log | yes, both (L12) |

## P2 lanes

| Lane | Result |
|---|---|
| 1 Taste and defaults | pass with low L13. No gradient, glow, decorative dot, italic serif or placeholder art; no emoji; controls with words; state tags with shape plus word |
| 2 Information and data truth | pass with M1 (Thin) and lows L1, L2, L15; every figure matches its source |
| 3 States and state machines | pass. Nine states forced; Idle to Checking (Stop or done) to Stopped, back to Idle; how-to buttons disabled while checking |
| 4 Interaction and transitions | pass with low L3. Repository link opens its view; unknown repository falls back to the first |
| 5 Motion and delight | pass. One spinner; reduced motion respected (page loaded with it set, rule read). Delight: none proposed |
| 6 Design-system drift | pass with low L9 (undefined `--panel`) |
| 7 Copy, voice, brand | pass with lows L1, L2, L14. Sentence case, no em dash, no first person, times Eastern, zone named once in the table head |
| 8 Landing narrative | does not fit (not a landing page) |
| 9 3D and canvas | does not fit (no canvas) |
| 10 Access and performance | pass with low L3. 0 contrast failures, 0 targets under 24 px, tab order and focus after Check all now and Stop checked. Not run: real screen reader; 400 percent zoom by eye (320 and 600 measured) |
| 11 Workflow UX | pass. See headline, read the row, open the step, act, Check again: 3 clicks. Write steps: not run (the mock changes no data) |
| 12 Responsive (practice default) | pass with L5, L6. 320, 390, 600, 760, 1024, 1280, 1440 measured; 390 looked at in Full light and Leak dark |
| 13 | merged into the attack rows |
| 14 Product, outcome, workflow | pass. For the owner at a glance; success = nothing missed and he can read it; 0 gestures to see state, 2 to act. Ideas outside the brief: a check for one repository, snooze a leak, a notification when a check fails, a keyboard shortcut for Check all now, a trend over weeks |
| Native Mac window | **not run**, see below |

### Native Mac window lane: not run

The runbook has no lane for a native Mac window (it says "native UI has no capture: not run: native UI" and that a native app is checked outside the design review). The skill folder holds a reference, `references/native-mac-windows.md`, taken from Apple's Human Interface Guidelines pages on windows, toolbars and sidebars (read by its author on 2026-12-25). I did not open Apple's pages in this run, so I cannot say this was checked against the live Human Interface Guidelines. By hand against the reference, the mock draws its own traffic lights and a tab bar in the title bar; that is fair in a mock and would not pass in a real window; the real app uses the system window frame. No built window was captured. Every row of that lane: not run, with this reason.

## Attack questions A1 to A30

| # | Result | Note |
|---|---|---|
| A1 five-second | pass | "1 leak is open, 1 not confirmed", then three numbers |
| A2 can I rest | pass | red sentence, pill, badge agree; nothing red in All clear and Thin |
| A3 anything red | pass | one place: headline, mirrored by pill and badge |
| A4 distant read, click in | pass | row opens its step in one click; a bar opens nothing (tooltip only) |
| A5 reconcile | pass with M1 | every figure matches; Thin shows two answers for "last check" |
| A6 lying signal | pass with M1 | the false "No checks" in cut ranges is gone; Thin remains |
| A7 stranger explainer | pass | |
| A8 trace the logic | pass | confirmed and not confirmed told on the headline and on the row |
| A9 first-time visitor | pass | write step is a mock answer; not run: real write |
| A10 expert in a hurry | pass with L8 | keyboard path complete; no bulk or shortcut |
| A11 hostile network | pass for engine off; not run for slow and partial | |
| A12 10x and 0x | pass with L6 | zero repositories, 168 character name, accents, `<img onerror>`, 30 checks a day |
| A13 tab away and back | does not fit | fixed mock clock |
| A14 refresh | pass | state, theme, view, repository, panel in the address; open step and running check are lost (mock) |
| A15 double click, back, deep link | pass | double click does not stop its own check; deep links restore the view |
| A16 wrong order | pass | how-to Check again disabled while checking |
| A17 pre-mortem | finding M1, L15 | a month on he reads "Last check 1 h 30 min ago" against "No checks ... Dec 20" |
| A18 remove one | finding L12 | the log or the chart |
| A19 cheap or expensive | pass | |
| A20 error-looking layout | pass | the one-check chart is 124 to 220 px in a 394 px column and fits its content |
| A21 different concept | pass | stat cards, list, chart (L13) |
| A22 who calls whom | does not fit | not a system diagram |
| A23 code or AI | does not fit | no model on the page |
| A24 self-diagnosis | pass | "Not checked yet" could be run by the app itself (L8) |
| A25 honest to what is built | pass | README names the sample faults; M1 is not listed there |
| A26 two layers | does not fit | one view |
| A27 adversarial text | pass | `<img onerror>` as a name: no dialog, no image |
| A28 reduced everything | partly run | reduced motion and forced colours: loaded, rules read, forced-colours picture not looked at; scripts off: only "Reading the contract samples…"; print: loaded, picture not looked at |
| A29 bar page | does not fit | internal tool page only |
| A30 old way | pass | how-to uses `details`; no library |

## Quick battery rows (check-library QB)

| Row | Result |
|---|---|
| QB01 layout 390, 768, 1500 | one finding (L7); 390 and 1280 measured on 108 pages, 760 and 1440 by hand |
| QB02 numbers equal source | done by hand (table above): pass |
| QB03 to QB06 | not run: no script or no pick hook; nothing here could fail |
| QB07 to QB12 taste | judged from pictures: pass |
| QB13 title visible | pass |
| QB14 fact once | pass for numbers; the same five checks drawn twice (L12) |
| QB15, QB16 | not run this run (carried: low, probe noise from the two-column layout) |
| QB17 design match | not run: no exemplar given |

## P4 Skeptic

- M1 reproduced on a fresh load in Thin (light, 1280), measured text read from the page. Tried to disprove: sample fault, yes (`report/thin` is Dec 20, `runs/thin` has only Dec 19), but the page prints both claims side by side and the README does not name it. Kept medium, not high (sample state cap).
- L3 reproduced with a 4x crop of the focused last bar; sides and bottom of the ring show, the top does not. Cause read in CSS: `overflow-x: auto` computes `overflow-y: auto`. Kept low (the ring is partly visible).
- L6: measured 534 px against 374 px; I did not test the cause, so "most likely" stands in the finding. Kept low (rewritten sample).
- Dropped: the tally wrapping onto two lines at 1280 as a finding by itself (folded in L1); "Dec 16" labels wrapping to "Dec / 16" with the menu panel open (taste; window is narrow then).
- All run 20 mediums were re-checked on pictures and by measure, not by reading the diff alone.
- One browser at a time, GET only.

## What works, keep

Headline with the confirmed and not-confirmed split mirrored in pill, badge and panel; three numbers the owner named; one row shape per repository with tag, one sentence and next step, with "(not confirmed)" on its own leak; shape plus word on every state; unknown never drawn as zero; one count of the checks ("5 of 12 checks:") that names the unit; the chart in the first view at every window height tested and at 390; hatched "not loaded" instead of a false "No checks"; one primary action with focus kept; a short how-to opened in place; escaping of every name.

## Same layout in another direction or an earlier round

Not re-compared this run. Round 33 changes words, a slot width and one wrapper rule; it copies no layout from Ledger, Grid or an earlier Roster round. Not run: a new three-way comparison.

## Run table

| Phase / lane | Result |
|---|---|
| P0 intake and job | pass; job written first from the owner's words |
| P1 capture (108 pages, menu panel, 7 widths, 4 window heights) | pass; 0 errors except the favicon 404 |
| P2 lanes 1 to 14 | see lane table; lanes 8, 9 do not fit |
| P2 native Mac window | not run |
| P3 judge | 1 medium, 16 low, 0 blocker, 0 high. VISUAL 3 (L3, L7, L9), UI 4, UX 6 (M1, L1, L2, L5, L8, L14), WORKFLOW 1, PRODUCT 3 |
| P4 skeptic | done, above |
| P5 improve | not run: an audit files, it does not fix |
| P6 verify | does not fit (no build in this run) |
| P7 report | this file |

Unanswered: 0 lane rows and 0 attack rows left blank. Not answerable from this page: how many of all 12 checks found something (no sample field). Not run, with reason: native Mac window lane; QB03 to QB06, QB15, QB16, QB17; A11 slow and partial network; A13; real screen reader; the Human Interface Guidelines read live.

## Summary table

| Severity | Count |
|---|---|
| Blocker | 0 |
| High | 0 |
| Medium | 1 |
| Low | 16 |
| Unanswered | 0 |

| Id | Severity | File and line | One line |
|---|---|---|---|
| M1 | medium | docs/look/roster/view.mjs:25, :69 | Thin: "Last check 1 h 30 min ago" (Dec 20) against "No checks ... Dec 20" and a log that ends Dec 19 |
| L1 | low | docs/look/roster/view.mjs:34-35 | "1 found leaks", "1 of 1 checks", tally wraps to two rows |
| L2 | low | docs/look/roster/view.mjs:96, :107, :115 | "leaks found" in four forms; heading over the rows does not match what the rows list |
| L3 | low | docs/look/roster/style.css:133 | `overflow-x: auto` cuts the top of the bar focus ring (new in round 33) |
| L4 | low | docs/look/roster/view.mjs:25, :100 | Leak sample: "open 10 min" beside "found 1 h 30 min ago" |
| L5 | low | docs/look/roster/style.css:130 | at 860 px and narrower the leak's action sits below the chart |
| L6 | low | docs/look/roster/style.css:106, :130, :133 | busy day: page scrolls sideways at 390; the new wrapper does not contain it |
| L7 | low | docs/look/roster/style.css:93 | 11 px sideways "not loaded" label |
| L8 | low | docs/look/roster/view.mjs:100-103 | "Not checked yet" row has no next step |
| L9 | low | docs/look/roster/style.css:95 | undefined `--panel`, black strip in the dark panel |
| L10 | low | docs/look/roster/index.html:3 | favicon 404 on every first load |
| L11 | low | docs/look/roster/view.mjs:125-132 | Repositories inspector tells "cannot read" five times |
| L12 | low | docs/look/roster/view.mjs:108 | same five checks as chart and as log |
| L13 | low | docs/look/roster/view.mjs:96 | three-card tile row is the stock template |
| L14 | low | docs/look/roster/view.mjs:100, :125, :171 | "not confirmed" in three phrasings |
| L15 | low | docs/look/roster/view.mjs:31, :35 | Check runs: "12 checks run" includes the check still running |
| L16 | low | docs/look/design-review.json:2 | record names run 19 as latest; Roster changed in rounds 32 and 33 |

Does the page contradict itself anywhere on Home in any state? Yes, in three states, all from samples that disagree with themselves: Thin ("Last check 1 h 30 min ago" against "No checks Dec 20" and a log ending Dec 19), Leak ("open 10 min" against "found 1 h 30 min ago"), and Check runs ("12 checks run" counts a check still running). Full, All clear, One not read, Empty, No record, Engine off: no.
