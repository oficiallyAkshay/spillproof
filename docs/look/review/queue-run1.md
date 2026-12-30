Gate: FAIL (0 blocker, 0 high, 4 medium open; 12 low)

# Queue, design review run 1

Direction: Queue of the Spillproof look (`docs/look/queue` with `docs/look/shared`). FULL run of the design skill (P0 to P7) by one independent reviewer, December 29, 2026 (Eastern). I did not draw this page. Read only: the only file I wrote is this report. My scripts and pictures are in `/tmp/q1` (outside the repository).

Build under review: HEAD b5d8e1d (round 36). `git status` showed the untracked `.review/` at the start (a second untracked file, `docs/look/review/compare-run21.md`, appeared during the run; it is not mine). There is no earlier Queue run.

Skill: the design skill (SKILL.md, runbook.md, check-library.md, `references/native-mac-windows.md`, all read). Helpers: none started; every determination is my own judgment, logged here. Tools: Playwright with system Chrome for every picture and measure (1440 and 390 wide; Chrome headless cannot go below about 500 px, so 390 comes from a Playwright viewport). One browser at a time, GET only, closed at the end.

## P0 intake

- Surface: native Mac app mock in HTML (menu bar icon and panel, one window with Home, Repositories, Rules). Job in one sentence: show whether a leak is open and what to do about it, and what Spillproof watches, how often it ran and found something, so the owner can glance and rest. Source: the owner's words in the brief. Not UNCONFIRMED.
- Can I rest in five seconds: yes in Leak, All clear, One not read, Running. Not fully in Thin (a printed "No check" beside "Last check 1 h 27 min ago", M2) and not in No record (no list of what is watched, M4).
- Pages: 9 states x 3 views x 2 themes x 2 widths (1440, 390) = 108 pages; the menu panel (1440, 390); 320, 390, 600, 760, 761, 860, 1024, 1280, 1440 wide for the day strip; window heights 640, 700, 900.

## Evidence (P1)

| Check | Result | Evidence |
|---|---|---|
| 108 pages: console and page errors, sideways overflow of page and window, element past the window edge, text under 12 px, contrast (4.5, 3 for large text, computed per element), targets under 24 px, h1 count | 0 contrast failures; 0 text under 12 px; 0 page overflow; 0 past the edge; 1 h1 each; 1 console error in the whole sweep (`favicon.ico` 404, L10). Targets under 24 px: only the day marks at 390 (19 px tall, 238 to 246 px wide), which are focusable but not controls (L4) | `/tmp/q1/sweep.log` |
| Project tests `node --test test/look.test.mjs` | 14 of 14 pass (includes the two Queue tests) | run in the repo |
| Day strip width, 6 states x 9 widths, menu open and closed | Strip scrolls sideways at every width from 761 up in Full and Running (910 px of strip in 880 px at 1440, 1280, 1024; narrower below). Thin, Leak, All clear, One not read clip only from 761 down to about 860. At 390 and 600 the strip is a vertical list, no clip | `/tmp/q1/strip.log`, `s-full-home-1440-light.png` |
| Fold (window heights 640, 700, 900) | Headline, three figures, To do and the whole strip are inside the window at 1280x640, 1024x700, 1440x900 in Full, Leak, Thin; the Watched list is below the fold in Full at 640 and 700 (the body scrolls inside the window). At 390 the Leak strip begins at y 545 and ends at 894 of 844; in Full it ends at 1064 | `/tmp/q1/fold.mjs` output |
| Flow | Check all now becomes "Checking 0 of 5" with Stop, focus on Stop; Stop returns to "Stopped" with focus on Check all now; how-to "Check again" buttons are disabled while checking (2 of 2); a how-to opens in place and Escape closes it with focus back on its summary; a repository link opens Repositories with that card marked; a bad `repo=` marks no card and does not fail; Escape closes the menu panel; the Stop inside the panel keeps focus and respects the 500 ms double-click guard | `/tmp/q1/flows.log` |
| Keyboard | Tab order is chips, menu icon, Home, Repositories, Rules, Check all now, step, repository, step, repository. A focused day mark shows a 2 px ring that is cut by the strip at the right edge for the newest day (M3). The day marks are tab stops with no action (L4) | `/tmp/q1/focus.mjs`, `f-last.png` |
| Edge data (samples rewritten in the browser route, no file changed) | `<img onerror>` plus a 168 character name: 0 dialogs, 0 images, no overflow at 1440 and 390; 12 open leaks: groups by step, no overflow; 30 checks on one day: no overflow, the day column becomes 30 stacked marks (L6) | `/tmp/q1/edge.log`, `e-long-390.png`, `e-busy-1440.png` |
| Numbers re-derived from the samples | see the table below | by hand |

## Numbers on screen against the samples (A5)

| Number on Home | Source | Result |
|---|---|---|
| Full: 5 repositories, 12 checks, 5 leaks found, Dec 13 to Dec 20 | `repositories/full` totals, `status/full` totals and range | match |
| Full: "1 leak is open, 1 not confirmed" | `status/full` open_now 2, `sample-site` is unreadable in `repositories/full` | match |
| Full: "open 1 d", "open 2 h" | age_ms 93600000, 7200000 | match |
| Full: five marks (Clear 0, Stopped, Failed, Clear 0, Leaks found 2), "Newest 5 of 12" | `runs/full` six rows, the sixth is running and filtered; page total 12 | match; the empty days are not (M1) |
| Full: "Last check 1 h 27 min ago. It found 2 leaks." | `report/full` finished 08:03Z, status generated 09:30Z | match |
| Running: "Newest 6 of 12", "Checking 0 of 5" | the six rows; `report/no-record` live sample | match |
| Leak: 2 repositories, 3 checks, 1 leak found, "open 10 min", "Newest 1 of 3" | `status/leak-open`, `repositories/leak-open`, `runs/leak-open` | match; the status file and the runs file disagree (3 against 1) |
| All clear: 3 repositories, 9 checks, "Newest 2 of 9" | `status/all-clear`, `runs/all-clear` | match |
| Thin: 1 repository, 1 check, 0 leaks found; Dec 19 check; "Last check 1 h 27 min ago" | `runs/thin` (Dec 19), `report/thin` (Dec 20) | each source matches its line; the two sources disagree (M2) |
| Menu panel rows and "Last check" | `status/*`, `report/*` | match |

## The owner's four reasons for rejecting earlier looks

**The design skill.** Partly met. The job reads in the first view in the states that have data: a sentence with a shape and a word, three figures, what to do, then the history. No gradient, glow, decorative dot, italic serif, placeholder art or emoji. Words are plain and every state has shape plus word. Not met: two printed claims on the strip that the page's own data contradicts (M1, M2) and a newest day that is cut off (M3).

**Information design.** Mostly met. One sentence for the state, one line of three figures, then the work, then the history, then the list. The leak, its kind, its age and its step sit on one row. Weak: the three figures the owner named are 14 px quiet text (L8); "finds", "leaks found" and "found" are three words for related counts (L7); No record shows no list of what is watched (M4).

**Data visualization (the day strip).** Not met yet. Reads as a history of runs when the data is whole: one column for each day, one mark for each check, an outcome word and shape on every mark, Stopped and Failed named and never drawn as zero. It breaks in four ways.
- Full, Leak, All clear, One not read, Running: the idle days are printed "No check" although the page's own totals count more checks in that range than the strip draws (12 against 5, 3 against 1, 9 against 2). A thin week reads as thin because the empty days look empty (M1).
- Thin: "Dec 20, No check" is printed above "Last check 1 h 27 min ago" (M2).
- Full and Running at 761 and wider: the newest day, the one that matters, is clipped and has its outcome word cut ("Leaks foun"); the scroll bar is hidden on a Mac (M3).
- No mark has a graphic size: a check with 2 finds and a check with 0 finds differ only by a digit (L11).
Leak state, the one-check case: one tall card with "Leaks found, 1 find" after seven dashed cards. It reads as one check this week, which is what the data says in Thin and is wrong in Leak (the status counts 3).

**Actionability.** Met for confirmed leaks. Each open leak is under the step that clears it ("Replace the secret", "Rewrite the history"), the step opens a short how-to in place, and "Check again" is inside it. Leaks that need the same step share one button. The unconfirmed leak is routed to "Give read access", which is the right first step. Gaps: the open how-to covers the rows below it (L9); sample-kit ("Not checked yet") is put under "Give read access" with no source for that step, while Repositories gives it none (L1); the menu panel lists the unconfirmed leak as a plain leak (L3).

## Does Home answer the owner's five questions at a glance?

| He asked | Where on Home | Verdict |
|---|---|---|
| What is Spillproof watching | "5 repositories watched" in the figures line; the Watched list at the bottom | yes with data; the list is below the fold in Full at 640 and 700 high and at 390; No record has neither (M4) |
| How many times invoked | "12 checks" | yes (figures line, 14 px) |
| How many times it found something | "5 leaks found" counts leaks, not checks; the marks show finds per check for the checks drawn | yes for leaks; no count of checks that found something (the contract has no field for it) |
| How many repositories | "5 repositories watched" | yes |
| Current state of any spillage | headline, menu bar badge, To do, repository tags | yes |
So the answer is yes in Full, Leak, All clear, One not read, Running; partial in Thin (M2) and No record (M4).

## Findings, ranked

No blocker. No high (the strip lie of M1 is a wrong printed claim, but a caption under the strip says "Newest 5 of 12 checks", which names the limit; so it stays medium, as the same fault did in an earlier direction).

### Medium

| Id | Screen, state, width | Observation | Wanted | Evidence |
|---|---|---|---|---|
| M1 | Home, Full, Running, Leak, All clear, One not read; 1440 and 390; light and dark | The strip prints "No check" on the early days of the range while the page's own totals count more checks than the strip draws. Full: Dec 13, 14, 15 say "No check" against "12 checks" with 5 drawn ("Newest 5 of 12 checks."); the 7 older checks are in a range that begins Dec 13 and ends before the oldest drawn check, so the cells cannot all be true. Leak: Dec 13 to Dec 19 all say "No check" against 3 checks with 1 drawn. All clear and One not read: Dec 13 to Dec 18 against 9 and 2 drawn. The caption sits under the strip, not in the cells | A day with no loaded check must not say "No check". Say "Not loaded" (or draw the early days as one hatched block with the count), as a reader cannot tell a quiet day from a page limit | `view.mjs:66-71` (`by` starts empty for every day of the range; the idle cell prints "No check"), `s-leak-home-1440-light.png`, `s-full-home-390-light.png`, `queue-run1` numbers table |
| M2 | Home, Thin; every width; light and dark | "Dec 20, No check" is printed in the strip, and two lines below it "Last check 1 h 27 min ago. It found nothing." is the Dec 20 report. Cause: `report/thin` (Dec 20) and `runs/thin` (Dec 19) share a run id and differ by a day. The page draws each sample as it is, and now two printed claims contradict each other on one screen | When the report's start is on a day the strip calls empty, do not print "No check" for that day (or draw the last check from the report as a mark) | `view.mjs:66-71`, `view.mjs:79-84`, `s-thin-home-1440-light.png`, `contract/samples/report/thin.json`, `runs/thin.json` |
| M3 | Home, Full and Running; 761 to 1440 wide; light and dark; also with the menu panel open | The strip is 910 px in an 880 px column (the page column is capped at 880 in a 1080 px window with 200 px empty at the right). The newest day, the one with "Leaks found, 2 finds" (and in Running the "Checking" mark), is cut: "Leaks foun". The sideways scroll bar is a hidden overlay bar on a Mac. A keyboard focus on the newest mark does not scroll it in, and the ring is cut at the right | Fit the strip in the window (collapse the idle early days into one narrow block, or let the page column use the window) so the newest day shows whole | `style.css:3` (`.q-page` max-width 880), `style.css:20-21` (`.q-days` overflow-x auto, `.q-day` flex 128 px minimum), `strip.log`, `f-last.png`, `b-running-home-light.png` |
| M4 | Home, No record; every width; light and dark | `repositories/no-record` lists two repositories ("not checked yet"), but Home draws only "Nothing recorded yet" and "Check all now writes the first record." No list of what is watched, no count. One of the owner's five questions has no answer in this state, although the data to answer it is loaded. Repositories view shows them | Draw "2 repositories watched" and the Watched list, with "Not checked yet" tags, under the sentence | `view.mjs:88-92` (the early return for an unknown status skips `watched`), `b-norecord-home-light.png`, `contract/samples/repositories/no-record.json` |

### Low

| Id | Where | Observation | Evidence |
|---|---|---|---|
| L1 | Home, Full, To do | `sample-kit` ("Not checked yet") is listed under "Give read access". No sample or contract field gives that step for a repository not yet checked; the page invents it. Repositories gives sample-kit no step. The two views disagree | `view.mjs:30-31`, `b-running-home-light.png`, `s-full-repos-1440-light.png` |
| L2 | Repositories, Full, `sample-api` | Two unlabeled phrases side by side: "Key or token, open 1 d" and "Key or token 1, File to keep private 1". The second lists a file leak that is open on `sample-site` in `status/full` (a fault of the samples, the same as in earlier directions) | `view.mjs:105-113`, `s-full-repos-1440-light.png` |
| L3 | Menu panel, Full | The panel lists `sample-site` ("File to keep private, 2 h") in the same list as the confirmed leak, with no "not confirmed", while its own headline says "1 leak is open, 1 not confirmed" | `view.mjs:141`, `b-full-home-light-menu.png` |
| L4 | Home, day marks | Every mark is a tab stop (`tabindex="0"`) with no action, an `aria-label` on a list item, and at 390 it is 19 px tall. A person tabbing to Check all now passes up to 10 stops that do nothing; their text is in a hover title that a keyboard or touch person cannot get except through the label | `view.mjs:64`, `sweep.log` |
| L5 | Home, Leak (sample fault) | "open 10 min" next to "Last check 1 h 27 min ago. It found 1 leak." and a Dec 20 3:00 AM check that found 1. A leak 10 minutes old was not found 90 minutes ago. Samples disagree | `status/leak-open`, `report/leak-open`, `s-leak-home-1440-light.png` |
| L6 | Home, a busy day (rewritten sample) | 30 checks on one day: the day column has 30 stacked marks; the strip is as tall as the window and scrolls inside it; there is no count for the day. No sample has this | `e-busy-1440.png` |
| L7 | Words | "finds" (marks), "leaks found" (figures, report line), "found" (Rules); "Stopped, Not checked yet" for a stopped check; "0 finds" plural of a zero. Plain but not one word | `view.mjs:63`, `:84`, `:119` |
| L8 | Home, figures line | The three figures the owner named are 14 px quiet text with the number in bold at the same size, under a 22 px sentence. They answer at a glance only by reading. The Watched list is below the fold in Full at 640 and 700 window heights | `style.css:8`, `fold.mjs` output |
| L9 | Home, an open how-to | The how-to box is absolute: it covers the repository names of the next group while it is open (sample-site and sample-kit are half hidden under "Replace the secret") | `f-step.png`, `shared/base.css:96` |
| L10 | First load | `favicon.ico` 404, one console error, in every direction | `sweep.log` |
| L11 | Day strip | No graphic encoding of a count: a check with 2 finds and one with 0 finds differ by a digit; each card is 120 px wide for one outcome tag and one number. It reads as a calendar of labels, not as a graph. The owner asked for "a history of runs or graph"; this is a history of runs and so meets the words | `view.mjs:60-68` |
| L12 | README and record | `docs/look/README.md` says Queue draws "a day with no check as an idle day, so a thin week reads as thin": false for a paged range (M1). Its query keys leave out `offline`. `design-review.json` still names Roster run 19 as the last run of a direction that is removed. Update with this run | `docs/look/README.md:9`, `:13`, `docs/look/design-review.json:2` |

Not re-tested, carried from earlier runs (not counted): the panel does not close on an outside click; px font sizes at 200 percent; address keeps `repo=` after a state switch.

## Native Mac window lane: not run

The runbook has no lane for a native Mac window. I checked the window and the menu bar panel by hand against the standard in `references/native-mac-windows.md` (its rows come from Apple's Human Interface Guidelines on windows, toolbars and sidebars); I did not re-fetch Apple's pages in this run.
- NW01, NW02: the mock draws its own traffic lights and its own title bar. Fair in an HTML mock; a built window must use the system frame.
- NW03: "window" is never said to the person; "scene" is not used.
- NW05, NW11: one segmented switcher at the leading side and one primary button at the trailing edge; few items, in the right homes. No overflow case exists in the mock.
- NW07, NW12: no sidebar.
- NW04: nothing sits in a bottom bar.
- Menu bar panel: arrow, one headline, the open leaks, last check, one primary action. It has a "Close" button; a real panel of a menu bar item closes on an outside click and Escape.
- NW09, NW10, NW13: need a built window.
Every row NW01 to NW13: not run, reason: no built native window and no runbook lane. This is not a pass.

## P2 lanes

| Lane | Result |
|---|---|
| 1 Taste and defaults | pass, lows L8, L11. No stock tile row; a sentence, a line, a list |
| 2 Information and data truth | finding M1, M2, M4; lows L2, L5, L7. Every figure matches its sample |
| 3 States and state machines | pass for 9 states loaded and drawn; finding M4 for No record. Check all now, Stop, Stopped, how-to disabled while checking: pass |
| 4 Interaction and transitions | pass; finding M3 for the cut focus ring; low L4, L9 |
| 5 Motion and delight | pass. One spinner; no other motion. Delight: none proposed |
| 6 Design-system drift | pass. Tokens from `shared/base.css`; no undefined variable found in Queue |
| 7 Copy, voice, brand | pass, low L7. Sentence case, no em dash, no first person, zone named once |
| 8 Landing narrative | does not fit (not a landing page) |
| 9 3D and canvas | does not fit (no canvas) |
| 10 Access and performance | pass, findings M3 (ring), lows L4, L10. 0 contrast failures, 0 text under 12 px, targets under 24 px only on non-controls. Not run: a real screen reader; 400 percent zoom by eye |
| 11 Workflow UX | pass. See headline, open the step, act, Check again: 3 clicks. Write steps: not run (the mock changes no data) |
| 12 Responsive (practice default) | pass, M3 at 761 to 1440. 320, 390, 600, 760, 761, 860, 1024, 1280, 1440 measured; 390 looked at in Full light, Full dark with the menu, Leak dark, Thin dark |
| 13 | merged into the attack rows |
| 14 Product, outcome, workflow | pass. 0 gestures to see state, 2 to act. Ideas outside the brief: a check for one repository, a notice when a check fails, a shortcut for Check all now, a count for each day, a per-leak "check again" |
| Native Mac window | not run (above) |

## Attack questions A1 to A30

| # | Result | Note |
|---|---|---|
| A1 five-second | pass for Full, Leak, All clear, One not read; finding M4 (No record) | |
| A2 can I rest | pass, finding M2 | red sentence, badge and strip agree except in Thin |
| A3 anything red | pass | one red sentence, mirrored by the menu badge and the step buttons |
| A4 distant read, click in | pass | the step is one click; a mark opens nothing |
| A5 reconcile | findings M1, M2 | all figures match; two printed claims do not |
| A6 lying signal | finding M1, M2 | "No check" is the lie |
| A7 stranger explainer | pass | |
| A8 trace the logic | pass | confirmed and not confirmed told on the headline and the row |
| A9 first-time visitor | pass | write step is a mock answer; not run: real write |
| A10 expert in a hurry | pass, low L4 | no bulk or shortcut |
| A11 hostile network | pass for engine off ("Engine not running", Try again); not run for slow and partial | |
| A12 10x and 0x | pass, low L6 | 12 leaks, 30 checks a day, long and accented names, `<img onerror>`; zero repositories not run as a clean case |
| A13 tab away and back | does not fit | fixed mock clock |
| A14 refresh | pass | state, theme, view, repository, panel are in the address; an open step and a running check are lost (mock) |
| A15 double click, back, deep link | pass | double click does not stop its own check; deep links restore the view |
| A16 wrong order | pass | how-to Check again disabled while checking |
| A17 pre-mortem | findings M1, M3 | a month on, the strip is all dashed cards with "No check" and the newest day cut |
| A18 remove one | pass | the Watched list at the bottom repeats the tags of Repositories; keep, it answers a question |
| A19 cheap or expensive | pass | |
| A20 error-looking layout | finding M1, low L11 | seven dashed "No check" cards after one real check read as a broken or empty page |
| A21 different concept | pass | queue by step, then a day grid; not copied from Ledger or Grid by layout |
| A22 who calls whom | does not fit | not a system diagram |
| A23 code or AI | does not fit | no model on the page |
| A24 self-diagnosis | pass, low L1 | the page could run the first check of a not-checked repository itself |
| A25 honest to what is built | finding L12 | README claim about the thin week is not true |
| A26 two layers | does not fit | one view |
| A27 adversarial text | pass | `<img onerror>` as a name: no dialog, no image |
| A28 reduced everything | not run | reduced motion, forced colours, print and scripts-off not run in this pass |
| A29 bar page | does not fit | internal tool page only |
| A30 old way | pass | how-to uses `details`; no library |

## Quick battery rows (check-library QB)

| Row | Result |
|---|---|
| QB01 layout 390, 768, 1500 | pass at 390 and 1440; finding M3 for 761 to 1440 |
| QB02 numbers equal source | pass (table above, by hand) |
| QB03 to QB06 | not run: no script or no pick hook for this page |
| QB07 to QB12 taste | judged from pictures: pass, low L11 |
| QB13 title visible | pass |
| QB14 fact once | pass: the check count is told once on Home; the leak once on its row |
| QB15, QB16 | not run |
| QB17 design match | not run: no exemplar given |

## P3 Judge

Counts: 0 blocker, 0 high, 4 medium, 12 low. By level: UX 2 (M1, M2), UI 1 (M3), WORKFLOW 1 (M4). Rule 5 of the judge: no high, because no finding is a lost state or a wrong figure; the claims in M1 and M2 are printed words about a gap, not a wrong figure, and a caption names the page limit. M2 and the sample part of M1 come from samples that disagree with themselves; they stay medium and not low because the page prints the claim on the strip the owner asked to be judged, and because an earlier direction's same fault was medium while the claim was printed.

## P4 Skeptic

- M1: tried to disprove. The caption "Newest 5 of 12 checks." is on the page, under the strip; that names the limit but does not change the cell text. I cannot prove every one of the three cells (Dec 13 to Dec 15) is false: the 7 older checks could all have run on Dec 16 before 3:00 AM. I can prove that the page prints no-check on days its own totals say may hold checks, and that a reader cannot tell which. In Leak, 2 checks are not drawn and 7 days say "No check": at least one of them is wrong. Kept medium. Reproduced on a fresh load twice.
- M2: reproduced twice; the two sources disagree by a day, the page prints both. Kept medium (see judge).
- M3: measured with `scrollWidth` against `clientWidth` (910 against 880 at 1440, 1280 and 1024). Reproduced twice. Tried to disprove with the idea that the idle early days are in the way only in Full: confirmed, it needs 5 non-idle days plus 3 idle days. A real week will have more. Kept medium.
- M4: loaded the sample and read the early return at `view.mjs:88-92`. Confirmed. Offline is not the same fault: no repositories file exists there.
- Dropped: sample-kit shown as a "Watched" tag and as a To do row (kept as L1 only); the menu panel not closing on an outside click (not re-tested); the 11 px label of earlier directions (Queue has none).
- Re-derived every number in the table above by a separate path (the sample files by hand).

## What works, keep

The headline with the confirmed and not-confirmed split, mirrored in the menu bar badge and panel. To do: each open leak under the step that clears it, with a short how-to in place and Check again inside it; leaks with the same step share one button. Shape plus word on every outcome; Stopped and Failed named and never drawn as zero. One primary action, top right, with focus kept through Check all now and Stop. The strip becomes a plain list at 390 with no clip. Every name is escaped. 0 contrast failures in 108 pages.

## Same layout in another direction or an earlier round

Not run: no three-way comparison this run. Queue draws on an empty page and shares only `shared/`; by eye it does not copy Ledger (a line for each check), Grid (a grid of checks by repository) or the dropped Roster (a window with a chart and a list).

## Run table

| Phase / lane | Result | Shows it |
|---|---|---|
| P0 intake and job | pass; job written first from the owner's words | above |
| P1 capture (108 pages, menu panel, 9 widths, 3 window heights) | pass; 1 console error (favicon) | `/tmp/q1/sweep.log`, `strip.log`, `fold.mjs` output |
| P2 lanes 1 to 14 | see lane table; lanes 8 and 9 do not fit | lane table |
| P2 native Mac window | not run: no built window, no runbook lane | above |
| P3 judge | 0 blocker, 0 high, 4 medium, 12 low | findings |
| P4 skeptic | done, above | above |
| P5 improve | not run: an audit files, it does not fix | |
| P6 verify | does not fit (no build in this run) | |
| P7 report | this file | |

Unanswered: 0 lane rows and 0 attack rows left blank. Not run, with reason: native Mac window lane (no built window, no runbook lane); QB03 to QB06, QB15 to QB17; A11 slow and partial network; A13; A28 (reduced motion, forced colours, print, scripts off); a real screen reader; 400 percent zoom by eye; the panel closing on an outside click.

## Summary table

| Severity | Count |
|---|---|
| Blocker | 0 |
| High | 0 |
| Medium | 4 |
| Low | 12 |
| Unanswered | 0 |

| Id | Severity | File and line | One line |
|---|---|---|---|
| M1 | medium | docs/look/queue/view.mjs:66-71 | idle days print "No check" while the totals count more checks than the strip draws |
| M2 | medium | docs/look/queue/view.mjs:66-71, :79-84 | Thin: "Dec 20, No check" above "Last check 1 h 27 min ago" |
| M3 | medium | docs/look/queue/style.css:3, :20-21 | strip 910 px in an 880 px column; the newest day is cut and its focus ring too |
| M4 | medium | docs/look/queue/view.mjs:88-92 | No record: Home shows no list or count of what is watched |
| L1 | low | docs/look/queue/view.mjs:30-31 | sample-kit given a "Give read access" step no source names |
| L2 | low | docs/look/queue/view.mjs:105-113 | Repositories, sample-api: two unlabeled phrases, one with a leak of another repository |
| L3 | low | docs/look/queue/view.mjs:141 | menu panel lists the unconfirmed leak as a plain one |
| L4 | low | docs/look/queue/view.mjs:64 | day marks are tab stops with no action, 19 px tall at 390 |
| L5 | low | status/leak-open, report/leak-open | "open 10 min" beside "found 1 h 27 min ago" (sample) |
| L6 | low | docs/look/queue/style.css:25-26 | 30 checks on one day: a 30 mark column, no day count |
| L7 | low | docs/look/queue/view.mjs:63, :84, :119 | finds, leaks found, found; "Stopped, Not checked yet" |
| L8 | low | docs/look/queue/style.css:8 | the three figures are small quiet text; the Watched list is below the fold at 640 and 700 |
| L9 | low | docs/look/shared/base.css:96 | an open how-to covers the rows below it |
| L10 | low | docs/look/queue/index.html | favicon 404 on first load |
| L11 | low | docs/look/queue/view.mjs:60-68 | no graphic size for a count; reads as a calendar of labels |
| L12 | low | docs/look/README.md:9, :13; docs/look/design-review.json:2 | README claim about the thin week is false; keys omit offline; record names Roster |

Does the page contradict itself anywhere on Home in any state? Yes. Thin: "Dec 20, No check" against "Last check 1 h 27 min ago" (M2). Full, Leak, All clear, One not read, Running: "No check" cells against the totals that count more checks (M1). Leak: "open 10 min" against "found 1 h 27 min ago" (L5, sample). Empty, Engine off: no.

Gate: FAIL (0 blocker, 0 high, 4 medium open; 12 low)
