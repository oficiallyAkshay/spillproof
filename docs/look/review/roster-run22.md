Gate: PASS (0 blocker, 0 high, 0 medium open; 19 low)

# Roster, design review run 22

Direction: Roster of the Spillproof look (`docs/look/roster` with `docs/look/shared`). FULL run of the the design skill skill (P0 to P7) by one independent reviewer, December 29, 2026 (Eastern). I did not draw this page. Read only: the only file I wrote is this report. My scripts and pictures are in `/tmp/r22` (outside the repository).

Build under review: HEAD 6044727 (round 34). `git status` shows only the untracked `.review/`. The only Roster change since run 21's build is round 34 (`view.mjs`, 6 lines: the "No checks ..." caption under the chart is cut). Run 21 (`roster-run21.md`) and run 20 are not edited.

Skill: `~/.claude/skills/design-skill` (SKILL.md, runbook.md, check-library.md, `references/native-mac-windows.md`). Helpers: none started, so no Jev call was needed; every determination is my own judgment, logged here. Tools: Chrome headless for the screenshots at 1280 (as ordered); Playwright with system Chrome for 390 and for measures (Chrome headless cannot go below about 500 px, so 390 pictures and measures come from Playwright at a 390 viewport; the CSS rules at 860 and 720 px were read as well).

Probe command `true`: ran, not refused.

## P0 intake

- Surface: native Mac app mock in HTML (menu bar icon and panel, one window with Home, Repositories, Rules). Job in one sentence: show whether a leak is open, what to do about it, and what Spillproof watches, how often it ran and found something, so the owner can glance and rest. Source: the owner's words in the brief. Not UNCONFIRMED.
- Can I rest in five seconds: yes in every state. Headline, pill and menu bar badge agree ("1 leak is open, 1 not confirmed", "1 open", "1").
- Pages: 9 states x 3 views x 2 widths (1280, 390) x 2 themes = 108 pages; the menu panel; 320, 600, 760, 1024, 1440 wide; window heights 640, 700, 900.
- Safety: local static server, GET only, no write, no sign-in, one browser at a time (light page).

## Evidence (P1)

| Check | Result | Evidence |
|---|---|---|
| 108 pages: console and page errors, sideways overflow, element past the edge, text under 12 px, targets under 24 px, h1 count | 0 errors except one 404 (`favicon.ico`, L10); 0 overflow; 0 past the edge; 0 targets under 24 px; 1 h1 each. Text under 12 px: only the 11 px "Dec 13 to Dec N not loaded" label, in 5 states (L7) | `/tmp/r22/matrix.json`, `sweep.log` |
| Contrast (4.5, 3 for large text), 6 states x 3 views x 2 themes at 1280 | 0 failures. The same probe flagged a planted pale span in run 21, so it can fail | `/tmp/r22/contrast.log` |
| Project tests `node --test test/look.test.mjs` | 14 of 14 pass | run in the repo |
| Fold, Full Home | chart ends at y 608 at 1280x640, 1024x700 and 1440x900; inside the first view each time | `flows.log` |
| Widths 320, 600, 760 | no sideways scroll with the samples | `flows.log` |
| Edge data (sample rewritten in the browser route, no file changed) | `<img onerror>` name: 0 dialogs, 0 images; accents and a 168 character name: no overflow at 1280; zero repositories: "Nothing is watched yet"; reduced motion and forced colours: loads; scripts off: "Reading the contract samples…"; 30 checks on one day at 390: page scrolls sideways (main 534 px in a 374 px column) | `edge.log` |
| Cause of the busy-day overflow | Confirmed: with `.cols2` at `minmax(0, 1fr)` (added in the page in memory, no file changed) the main width goes from 534 to 374 px | `l6.mjs` |
| Keyboard focus on a chart bar | the top of the focus ring is cut by `.strip-wrap` (`overflow: auto`) | `/tmp/r22/focus.png` |
| Flow | Check all now becomes "Checking 0 of 5" with Stop, focus kept; how-to buttons disabled while checking; Stop returns to "Check all now" with focus kept; a bad `repo=` falls back to the first repository; a repository link opens its view; a bar click changes nothing (tooltip only) | `flows.log`, `order.log` |

## Run 21 medium M1 and run 20 mediums F1 to F6

| # | Fault | Now | Evidence |
|---|---|---|---|
| M1 (run 21) | Thin: "No checks" caption against the report date | PARTLY FIXED. The printed caption is gone (round 34). The same claim is still on the page, unprinted: the break slot at Dec 20 carries the tooltip and screen reader label "No checks Dec 20", while "Last check 1 h 30 min ago" is the Dec 20 report. The sample disagrees with itself (`report/thin` and `runs/thin` share the id `run-00000001` and differ by a day). Round 34 named this in the README. Kept as low L17: the visible words no longer contradict; the claim in the README ("the page no longer states a gap its own report contradicts") is not quite true for the hover and screen reader text | `thin.mjs` output: `ds brk` labels "No checks Dec 13 to Dec 18" and "No checks Dec 20"; `view.mjs:65` |
| F1 | tally "1 Leaks found" counted checks beside tile "5 leaks found" counting leaks | FIXED. "5 of 12 checks: 1 found leaks, 2 Clear, 1 Stopped, 1 Failed". Left over: "1 found leaks" is not singular (L1) | `view.mjs:34-35`, `full-l.png` |
| F2 | tally had no denominator | FIXED. One count only, at the head of the tally, with the unit "checks" | same |
| F3 | heading "Checks, newest first" over an oldest-first chart | FIXED. Heading "Checks"; the log head says "Checked, newest first (EST)" | `view.mjs:106`, `:113` |
| F4 | "No checks Dec 13 to Dec 19" printed against larger totals | FIXED. Leak, Clear, One not read: the early days are the hatched "not loaded" slot, no caption; `cut` is decided from the larger total (`view.mjs:31`, `:43`) | matrix texts, pictures |
| F5 | the word "Checking" broke into three lines in a 28 px slot | FIXED. No word in the running slot (`view.mjs:62`); "Stopped" and "Failed" one line each (69 x 23 px) | `flows.log`, `run-l.png` |
| F6 | unconfirmed leak looked confirmed on its row | FIXED. "File to keep private, open 2 h (not confirmed)" in the warning colour, tag "Cannot read", action "Give read access" | `view.mjs:98`, `full-l.png` |

Did round 33 or round 34 break anything? Round 34 removed the caption and its `gaps` array; nothing else uses them. It left the dashed break slot with no visible explanation (L18). Nothing else broke. Contrast, overflow, errors and tests are as in run 21.

## The five faults the owner's earlier review named (Full state, Home)

| # | Fault | Now | Evidence |
|---|---|---|---|
| 1 | Checks chart caption and the log gave two counts of the same checks | FIXED. One count: "5 of 12 checks:" above the chart. The log has no count line. The tile "12 checks run" is the total, and the tally says how many of those are drawn | `full-l.png` |
| 2 | Stopped and Failed days were empty dashed boxes with no count, nothing tallied them | FIXED. Slots read "Stopped" and "Failed" with a shape, and the tally says "1 Stopped", "1 Failed". Their found count is "Unknown", never drawn as zero | `full-l.png`, `view.mjs:62` |
| 3 | History chart below the fold | FIXED. Chart bottom at y 608 at 1280x640; at 390x844 it ends before the repository list (it comes first) | `flows.log`, `s/full-home-390-light.png` |
| 4 | The sample-site leak and its not-confirmed state told three times; not-checked and cannot-read repeated | FIXED on Home. Told in the headline, in the tag "Cannot read" with "(not confirmed)" on the row, and in one action. "Not checked yet" is a tag only. The Repositories view still tells it five times (L11) | `view.mjs:98-101`, `order.log` |
| 5 | 390 wide, Leak state, dark: no history chart | FIXED. Drawn: "1 of 3 checks: 1 found leaks", one bar "1", the hatched "Dec 13 to Dec 19 not loaded" slot, the log | `s/leak-home-390-dark.png` |

## Does Home contradict itself? Yes, in three narrow places, all caused by samples that disagree with themselves

1. Thin: "Last check 1 h 30 min ago" is the Dec 20 report; the log's only check is Dec 19, and the tile says "1 check run". The tooltip and screen reader label of the Dec 20 slot says "No checks Dec 20". No printed sentence says it any more (L17).
2. Leak: "Private address, open 10 min" next to "Last check 1 h 30 min ago. It found 1 leak." A leak 10 minutes old was not found 90 minutes ago (L4).
3. Check runs: the tile "12 checks run" counts a check still running, and the tally says "6 of 12 checks ... 1 Checking" (L15).

Full, All clear, One not read, Empty, No record, Engine off: no contradiction found. In Full, "5 leaks found" (tile, all checks), "It found 2 leaks" (the last check) and the bar "2" are three different things and each is labelled; each matches its sample.

## Numbers re-derived from the samples (A5)

| Number on Home | Source | Result |
|---|---|---|
| Full: 5 repositories | `repositories/full` totals.repositories 5 | match |
| Full: 12 checks, 5 leaks found | `status/full` totals runs 12, leaks_found 5 | match |
| Full: "1 leak is open, 1 not confirmed" | `status/full` open_now 2, `sample-site` unreadable | match |
| Full: "5 of 12 checks: 1, 2, 1, 1" | `runs/full` five finished rows: leaks_found 1, clear 2, stopped 1, failed 1 (the sixth is running) | match |
| Full: "It found 2 leaks", 1 h 30 min | `report/full` total 2, started 08:00Z, status generated 09:30Z | match |
| Running: "6 of 12 checks ... 1 Checking" | the same six rows | match |
| Leak: "1 of 3 checks" | `status/leak-open` runs 3, `runs/leak-open` 1 row | match |
| Thin: "1 of 1", Last check 1 h 30 min | `runs/thin` 1 row (Dec 19); `report/thin` Dec 20 | each source matches its line; the two sources disagree (L17) |

## Findings, ranked

No blocker. No high. No medium. A finding seen only with a sample or a forced state cannot be high (skeptic rule 3).

### Low

| Id | Where | Observation | Evidence |
|---|---|---|---|
| L1 | Home tally | "1 found leaks" (no singular); "1 of 1 checks" in Thin; the tally wraps to a second row at 1280 in Full ("1 Failed" alone). Carried | `view.mjs:34-35`, `full-l.png` |
| L2 | Home words | "leaks found" in four forms (tile, tally "found leaks", log tag and column); the heading "Repositories · leaks found in the last check" sits over rows that list the leaks open now with their age. Carried | `view.mjs:94`, `:34`, `:105`, `:113` |
| L3 | Chart, keyboard focus | `.strip-wrap { overflow-x: auto }` forces `overflow-y: auto`; the top of a bar's focus ring is cut. Carried | `style.css:133`, `focus.png` |
| L4 | Home, Leak sample | "open 10 min" next to "Last check 1 h 30 min ago. It found 1 leak." Sample fault. Carried | `report/leak-open`, `view.mjs:25`, `:98` |
| L5 | Home at 860 px and narrower | The chart and log come before the repository list (`order: -1`). At 390, Leak, the step "Rewrite the history" is below the first 844 px. Carried | `style.css:130`, `s/leak-home-390-dark.png` |
| L6 | Home at 390, a busy day | 30 checks on one day: page scrolls sideways (main 534 px in 374 px). Cause now confirmed: `.cols2` is `1fr` at 860 px and narrower and must be `minmax(0, 1fr)`. Needs a rewritten sample to show; no sample has it | `edge.log`, `l6.mjs`, `style.css:106` |
| L7 | Hatched "not loaded" slot | 11 px sideways text, under the 12 px floor. Carried | `style.css:93` |
| L8 | Home row "Not checked yet" | Name and tag, no next step on the row. Carried | `view.mjs:98-101` |
| L9 | Menu panel, dark | `--panel` is not defined; the sticky action strip is a black slab behind "Check all now". Carried | `style.css:95`, `menu-d.png` |
| L10 | First load | `favicon.ico` 404, one console error. Carried | `index.html:3`, `sweep.log` |
| L11 | Repositories, `sample-site` | One state told five times (tag, note, "Not confirmed" line, "Last check: Cannot read", "Leaks found: Cannot read"); "Give read access" twice. Carried | `view.mjs:123-130` |
| L12 | Home chart and log | The same five checks drawn twice, bars and table. The owner asked for "a history of runs or graph"; the log carries the clock time and the unknown results. Carried | `view.mjs:106` |
| L13 | Home tile row | Three number cards are the stock dashboard template; the owner asked for these numbers. Taste, capped at low. Carried | `view.mjs:94`, `style.css:101` |
| L14 | Not confirmed | Three phrasings: "(not confirmed)" on Home, "Not confirmed: not read" in the panel, "Not confirmed: the last check could not read it" in the inspector. Carried | `view.mjs:98`, `:123`, `:169` |
| L15 | Home, Check runs | "12 checks run" includes the check still running ("6 of 12 ... 1 Checking"). The mock's Check all now draws no running slot (only the sample state does). Carried | `view.mjs:31`, `:35` |
| L16 | Record and README | `design-review.json` line 2 still names Roster run 19 as the last run; runs 20, 21 and this one came after. The README says the count sits "under the log" (round 32 line; it is above the chart) and that Roster says "1 of 3 checks shown" (the page says "1 of 3 checks:"); its query keys leave out `offline`. Update with this run | `docs/look/design-review.json:2`, `docs/look/README.md:11`, `:23`, `:27` |
| L17 | Home, Thin (was medium M1 in run 21) | The printed caption is cut. Still said without print: the slot for Dec 20 has the tooltip and label "No checks Dec 20" while "Last check 1 h 30 min ago" is the Dec 20 report; the log's newest check is Dec 19 and the tile says "1 check run". Sample fault (shared run id, dates a day apart); the README now names it, but its claim that the page no longer states the gap is true only for printed words | `view.mjs:65`, `contract/samples/report/thin.json`, `runs/thin.json` |
| L18 | Home chart, break slot (new this round) | With the caption cut, the narrow dashed break (Thin: before and after Dec 19) has no printed meaning; its dates live in a tooltip on a 22 px element that cannot be focused, and `role="img"` sits inside a list. A reader sees a dashed line and does not know it means "no checks" | `view.mjs:65`, `style.css:43`, `thin-l.png` |
| L19 | Repositories, `sample-api` (sample) | "Leaks found 2" and the chips "Key or token 1" and "File to keep private 1", but "Open now" lists only the key. The file leak is open on `sample-site` in `status/full`. A fault of the samples; the README names a close one but not this | `view.mjs:125-130`, `repos-l.png`, `repositories/full.json` |

Not re-tested, carried from run 20 and 21 (not counted): the panel does not close on an outside click; px font sizes at 200 percent; tag break at 320; address keeps `repo=` after a state switch; break slot role inside a list (partly L18); a chart bar is not a link.

## The owner's four reasons, answered by name

**the design skill.** Met. The job reads at a glance and all nine states draw (none blank, none drawn as zero or clear). Every figure matches its sample. The seven findings of runs 20 and 21 that were medium are fixed or lowered (F1 to F6 fixed; M1 now low). Nothing is above low. No gradient, glow, decorative dot, italic serif or placeholder art; no emoji; every state has shape plus word. Open: wording (L1, L2, L14) and the stock tile row (L13).

**Information design.** Met, with wording left. One sentence says the state; three numbers say what was asked; the left column says what is watched and what to do; the right column says how often it ran. The count of checks is stated once, with its unit and denominator. The unconfirmed leak is marked on its own row. The page no longer prints a gap its own report denies. Left: "leaks found" in four forms (L2), "not confirmed" in three (L14), the repeated cannot-read in the Repositories view (L11).

**Data visualization.** Met. A slot a day, a bar a check, a number over each bar, shape plus word for clear, stopped, failed, checking; one tally above. Stopped and Failed are named and counted. Unknown is never zero. It sits in the first view at 640, 700 and 900 px window height and at 390. Weak points: the top of the focus ring (L3), the 11 px label (L7), the busy-day overflow at 390 (L6), the unexplained break (L18), the log repeating the bars (L12).

**Actionability.** Met for the leak. One primary action, "Check all now", top right; it becomes "Checking 0 of 5" with "Stop", focus kept. Each open leak has its step on its row ("Replace the secret", "Rewrite the history", "Give read access"), which opens a short how-to and "Check again". Gaps: "Not checked yet" has no step on its row (L8); at 390 the leak's step is below the chart (L5); a bar leads nowhere; no check for one repository.

## The owner's words

| He asked | Where on Home | Verdict |
|---|---|---|
| What Spillproof watches | repository list, tile "5 repositories watched" | yes |
| How many times it ran | tile "12 checks run", tally, chart, log | yes |
| How many times it found something | tile "5 leaks found" (leaks); tally "1 found leaks" (checks, of the 5 drawn); bars and log per check | yes for leaks; for checks that found something, only among those drawn (no sample field counts all 12) |
| How many repositories | tile, list | yes |
| State of any spillage | headline, pill, badge, row tag, "(not confirmed)", next step | yes |
| A home with a history of runs or graph | chart and log | yes, both (L12) |

## Native Mac window lane: not run

The runbook has no lane for a native Mac window. I read three Apple Human Interface Guidelines pages live in this run (the data files behind developer.apple.com/design/human-interface-guidelines: Windows, Toolbars, Sidebars; run 21 did not). What they say, and what follows for this page:
- Windows: "Avoid creating custom window UI"; windows include system frames and window controls. The mock draws its own traffic lights and puts the view switcher in its title bar. That is fair in an HTML mock; a built window must use the system frame (rows NW01, NW02 of `references/native-mac-windows.md`).
- Windows: use "window" in text, not "scene". The page says "window" nowhere to the person and never "scene" (NW03: no hit).
- Toolbars: define what moves to the overflow menu as the toolbar narrows (NW05, NW10). The mock has one pill and one button; it was not built, so nothing to measure.
- Sidebars: "Consider letting people hide the sidebar" (reference row NW07 says "do not hide by default"; the live text is weaker, so the row is stricter than Apple). The mock has no sidebar.
- Tab bar versus toolbar: Apple's text names a tab bar as navigation between areas; Home, Repositories and Rules as a segmented control in the title bar is a choice to settle when the window is built.

No built window exists, so no picture of a native window was taken. Every row NW01 to NW13: not run, reason: no built native window, no runbook lane. This is not a pass.

## P2 lanes

| Lane | Result |
|---|---|
| 1 Taste and defaults | pass, low L13 |
| 2 Information and data truth | pass, lows L1, L2, L15, L17, L19; every figure matches its source |
| 3 States and state machines | pass. Nine states forced; Idle to Checking to Stopped, back to Idle; how-to buttons disabled while checking |
| 4 Interaction and transitions | pass, low L3. Repository link opens its view; unknown repository falls back to the first |
| 5 Motion and delight | pass. One spinner; reduced motion loads. Delight: none proposed |
| 6 Design-system drift | pass, low L9 (undefined `--panel`) |
| 7 Copy, voice, brand | pass, lows L1, L2, L14. Sentence case, no em dash, no first person, zone named once in the log head |
| 8 Landing narrative | does not fit (not a landing page) |
| 9 3D and canvas | does not fit (no canvas) |
| 10 Access and performance | pass, lows L3, L7, L18. 0 contrast failures, 0 targets under 24 px, focus kept after Check all now and Stop. Not run: real screen reader; 400 percent zoom by eye (320 and 600 measured) |
| 11 Workflow UX | pass. See headline, read the row, open the step, act, Check again: 3 clicks. Write steps: not run (the mock changes no data) |
| 12 Responsive (practice default) | pass, lows L5, L6. 320, 390, 600, 760, 1024, 1280, 1440 measured; 390 looked at in Full light, Thin light, Leak dark |
| 13 | merged into the attack rows |
| 14 Product, outcome, workflow | pass. For the owner at a glance; 0 gestures to see state, 2 to act. Ideas outside the brief: a check for one repository, snooze a leak, a notice when a check fails, a shortcut for Check all now, a trend over weeks |
| Native Mac window | not run (above) |

## Attack questions A1 to A30

| # | Result | Note |
|---|---|---|
| A1 five-second | pass | "1 leak is open, 1 not confirmed", then three numbers |
| A2 can I rest | pass | red sentence, pill, badge agree; nothing red in All clear and Thin |
| A3 anything red | pass | one place, mirrored by pill and badge |
| A4 distant read, click in | pass | the row opens its step in one click; a bar opens nothing |
| A5 reconcile | pass, low L17 | all figures match; Thin's two sources disagree |
| A6 lying signal | pass, low L17 | no printed false "No checks"; the hover text says it for Dec 20 in Thin |
| A7 stranger explainer | pass | |
| A8 trace the logic | pass | confirmed and not confirmed told on the headline and on the row |
| A9 first-time visitor | pass | write step is a mock answer; not run: real write |
| A10 expert in a hurry | pass, low L8 | keyboard path complete; no bulk or shortcut |
| A11 hostile network | pass for engine off; not run for slow and partial | |
| A12 10x and 0x | pass, low L6 | zero repositories, long and accented names, `<img onerror>`, 30 checks a day |
| A13 tab away and back | does not fit | fixed mock clock |
| A14 refresh | pass | state, theme, view, repository, panel in the address; the open step and a running check are lost (mock) |
| A15 double click, back, deep link | pass | double click does not stop its own check; deep links restore the view |
| A16 wrong order | pass | how-to Check again disabled while checking |
| A17 pre-mortem | findings L15, L17 | a month on he reads "Last check 1 h 30 min ago" and a log that ends a day earlier |
| A18 remove one | finding L12 | the log or the chart |
| A19 cheap or expensive | pass | |
| A20 error-looking layout | pass, low L18 | the one-check chart is 140 px in a 394 px column with a dashed line on each side, unexplained |
| A21 different concept | pass, low L13 | stat cards, list, chart |
| A22 who calls whom | does not fit | not a system diagram |
| A23 code or AI | does not fit | no model on the page |
| A24 self-diagnosis | pass, low L8 | "Not checked yet" could be run by the app itself |
| A25 honest to what is built | pass, low L16 | README names the sample faults; two lines are stale |
| A26 two layers | does not fit | one view |
| A27 adversarial text | pass | `<img onerror>` as a name: no dialog, no image |
| A28 reduced everything | partly run | reduced motion and forced colours: loaded, forced-colour picture taken but only read for load, not judged colour by colour; scripts off: "Reading the contract samples…" only; print: loaded, picture not looked at |
| A29 bar page | does not fit | internal tool page only |
| A30 old way | pass | how-to uses `details`; no library |

## Quick battery rows (check-library QB)

| Row | Result |
|---|---|
| QB01 layout 390, 768, 1500 | pass with L6, L7; 390 and 1280 measured on 108 pages, 760 and 1440 by hand |
| QB02 numbers equal source | pass (table above, by hand) |
| QB03 to QB06 | not run: no script or no pick hook for this page |
| QB07 to QB12 taste | judged from pictures: pass |
| QB13 title visible | pass |
| QB14 fact once | pass for numbers; the same five checks twice (L12) |
| QB15, QB16 | not run (carried: probe noise from the two-column layout) |
| QB17 design match | not run: no exemplar given |

## P4 Skeptic

- L17 (was M1): tried to keep it medium. Printed words no longer contradict; the remaining claims are hover and screen reader text and a sample that disagrees with itself. Rule 3 caps a sample-state fault below high; weight is now low. If the owner reads screen reader labels as printed words, it goes back to medium.
- L6 cause tested in the browser (in memory only): confirmed. Kept low (needs a rewritten sample).
- L3 reproduced with a 4x crop; the sides and bottom of the ring show, the top does not. Kept low.
- L18 reproduced on Thin: dashed lines at 22 px, no printed meaning, label only in `title` and `aria-label`.
- L19 re-derived from `repositories/full` (api finds 2: key 1, file 1) and `status/full` (the file leak is on `sample-site`). Kept low (sample).
- Dropped: the tally wrapping onto two lines at 1280 as its own finding (folded in L1); "Dec / 16" label wrapping with the menu panel open (taste, narrow window); the 30-check edge tally "30 found leaks" with a zero-count check (my rewritten sample, not the page).
- Run 20's F1 to F6 were re-checked on pictures and by measure, not by the diff alone. One browser at a time, GET only.

## What works, keep

Headline with the confirmed and not-confirmed split mirrored in pill, badge and panel; the three numbers the owner named; one row shape per repository with tag, one sentence and next step, with "(not confirmed)" on its own leak; shape plus word on every state; unknown never drawn as zero; one count of the checks that names its unit; a chart in the first view at every window height tested and at 390; hatched "not loaded" instead of a false "No checks"; one primary action with focus kept; a short how-to opened in place; every name escaped.

## Same layout in another direction or an earlier round

Not run: no three-way comparison this run. Round 34 only removes a caption and copies no layout from Ledger, Grid or an earlier round.

## Run table

| Phase / lane | Result |
|---|---|
| P0 intake and job | pass; job written first from the owner's words |
| P1 capture (108 pages, menu panel, 7 widths, 3 window heights) | pass; 0 errors except the favicon 404 |
| P2 lanes 1 to 14 | see lane table; lanes 8 and 9 do not fit |
| P2 native Mac window | not run |
| P3 judge | 0 blocker, 0 high, 0 medium, 19 low |
| P4 skeptic | done, above |
| P5 improve | not run: an audit files, it does not fix |
| P6 verify | does not fit (no build in this run) |
| P7 report | this file |

Unanswered: 0 lane rows and 0 attack rows left blank. Not answerable from this page: how many of all 12 checks found something (no sample field). Not run, with reason: native Mac window lane (no built window, no runbook lane); QB03 to QB06, QB15, QB16, QB17; A11 slow and partial network; A13; real screen reader; the printed forced-colour and print pictures judged by eye.

## Summary table

| Severity | Count |
|---|---|
| Blocker | 0 |
| High | 0 |
| Medium | 0 |
| Low | 19 |
| Unanswered | 0 |

| Id | Severity | File and line | One line |
|---|---|---|---|
| L1 | low | docs/look/roster/view.mjs:34-35 | "1 found leaks", "1 of 1 checks"; tally wraps to two rows |
| L2 | low | docs/look/roster/view.mjs:34, :94, :105, :113 | "leaks found" in four forms; heading does not match the rows |
| L3 | low | docs/look/roster/style.css:133 | `overflow-x: auto` cuts the top of the bar focus ring |
| L4 | low | docs/look/roster/view.mjs:25, :98 | Leak sample: "open 10 min" beside "found 1 h 30 min ago" |
| L5 | low | docs/look/roster/style.css:130 | at 860 px and narrower the leak's action sits below the chart |
| L6 | low | docs/look/roster/style.css:106 | busy day at 390: page scrolls sideways; `.cols2` needs `minmax(0, 1fr)` |
| L7 | low | docs/look/roster/style.css:93 | 11 px sideways "not loaded" label |
| L8 | low | docs/look/roster/view.mjs:98-101 | "Not checked yet" row has no next step |
| L9 | low | docs/look/roster/style.css:95 | undefined `--panel`, black strip in the dark panel |
| L10 | low | docs/look/roster/index.html:3 | favicon 404 on every first load |
| L11 | low | docs/look/roster/view.mjs:123-130 | Repositories inspector tells "cannot read" five times |
| L12 | low | docs/look/roster/view.mjs:106 | same checks as chart and as log |
| L13 | low | docs/look/roster/view.mjs:94 | three-card tile row is the stock template |
| L14 | low | docs/look/roster/view.mjs:98, :123, :169 | "not confirmed" in three phrasings |
| L15 | low | docs/look/roster/view.mjs:31, :35 | Check runs: "12 checks run" includes the running check |
| L16 | low | docs/look/design-review.json:2; docs/look/README.md:11, :23, :27 | record names run 19 as latest; README lines stale |
| L17 | low | docs/look/roster/view.mjs:65 | Thin: "No checks Dec 20" in hover and screen reader text against the Dec 20 report; log ends Dec 19 (was medium M1) |
| L18 | low | docs/look/roster/view.mjs:65; docs/look/roster/style.css:43 | the dashed break has no printed meaning since the caption was cut |
| L19 | low | docs/look/roster/view.mjs:125-130 | Repositories, `sample-api`: "Finds 2" with a file chip, "Open now" shows only the key (sample fault) |

Does the page contradict itself anywhere on Home in any state? Yes, in three states, each caused by a sample that disagrees with itself and each narrow: Thin (hover and screen reader text "No checks Dec 20", and the Dec 19 log, against "Last check 1 h 30 min ago" from the Dec 20 report; no printed sentence says it now), Leak ("open 10 min" beside "found 1 h 30 min ago"), and Check runs ("12 checks run" counts a check still running). Full, All clear, One not read, Empty, No record, Engine off: no.
