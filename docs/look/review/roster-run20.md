Gate: FAIL (0 blocker, 0 high, 6 medium open)

# Roster, design review run 20

Direction: Roster of the Spillproof look (`docs/look/roster` with `docs/look/shared`). FULL run of the the design skill skill (P0 to P7) by one independent reviewer, December 29, 2026 (Eastern). I did not draw this page. Read only: I changed no file except this report. My scripts and pictures are in `/tmp/r20` (outside the repository).

Build under review: commit 0a8bede, "round 32" (made by another session while this run was going; at the start the same content was uncommitted changes in the working tree, and the served files equalled the files on disk, checked by `diff`; the lines below are unchanged by the commit). Run 19 was made on a2243a5, before it. Round 32 (called "Round 32" in a comment in `style.css:121`) holds: tally line above the chart, a word inside a slot with no count, the "4th tile" (leaks open now) removed, the row sentences for not-read and not-checked repositories removed, the "6 of 12 on record" caption removed. The served files equal the files on disk (checked by `diff`). Run 19 does not cover them, and `docs/look/design-review.json` (line 2, "no Roster or shared file changed since") is no longer true (finding L14).

The commit also changed `docs/look/README.md` (2 lines); I read it for the sample faults but did not review those lines as design.

Skill version: the pinned copy at `~/.claude/skills/design-skill` (SKILL.md, runbook.md 3.1 to 10, check-library.md 0.4 and 23). Jev (`jev decide`): not used. No helper was started; every determination was my own judgment, logged here. Jev hit rate: 0 of 0.

## P0 intake

- Surface: native Mac app mock in HTML: a dashboard and tool page in one (menu bar icon and panel, one window with Home, Repositories, Rules). Source of the job: `docs/look/README.md` and the owner's words in the brief. Job (one sentence): show whether a leak is open, what to do about it, and what Spillproof watched and found, so the owner can glance and rest. Not UNCONFIRMED: the owner's words name it.
- Person and moment: the owner, a glance at the menu bar, then Home.
- Can I rest (5 seconds): yes in every state. A red sentence says the count open; the pill, the menu bar badge and the headline agree ("1 open", "1", "1 leak is open, 1 not confirmed").
- System in force: `docs/look/shared/base.css` tokens, `parts.mjs` components.
- Pages: 9 states x 3 views x 2 widths (1280, 390) x 2 themes = 108 pages, plus the menu panel, 320, 600, 760 wide, three window heights.
- Safety: local static server, GET only, no write. Sign-in: none.
- Browser weight: LIGHT (no canvas). One browser at a time.

Widths: Chrome from the command line cannot go below about 500 px, so 390 and 320 were taken through Playwright with system Chrome (viewport set, same engine) and the CSS rules were read (`style.css:79` 720 px, `:97` 760 px, `:106` and `:130` 860 px). I looked at pictures at 390 (Full light, Leak dark); the other 390 pages were measured, not looked at.

## Evidence run (P1)

| Check | Result | Evidence |
|---|---|---|
| 108 pages: console and page errors, sideways overflow, element past the edge, text under 12 px, target under 24 px, h1 count | 0 errors (one 404 for `favicon.ico`, L7), 0 overflow, 0 past the edge, 0 targets under 24 px, 1 h1 each. 8 pages have one text under 12 px: the 11 px "Dec 13 to Dec 15 not loaded" label (Full and Check runs) | `/tmp/r20/matrix.json`, `sweep.log` |
| Contrast 4.5 (3 for large text) on every text, 6 states x 3 views x 2 themes at 1280 | 0 failures. Probe checked on a planted fault (pale 10 px text, ratio 1.87): it reported it | `contrast.log`, `sens.mjs` |
| Project tests `node --test test/look.test.mjs` | 14 of 14 pass | run in the repo, read only |
| Skill probes `quick.mjs` on Full Home (QB01, QB06, QB13 to QB16) | QB01 one finding (the 11 px label, see L1); QB13 pass; QB14 3 "numbers shown more than once" (dates and times; see L11); QB15 1 low; QB16 13 low, all from the two-column layout, dropped as probe noise (a two-column Home has two left edges by design); QB06 not run (no pick hook, no empty-tip profile) | `quick-full.log` |
| Edge data by rewriting the sample in the browser route (no file changed) | an `<img onerror>` repository name: 0 dialogs, 0 images, name escaped; accented name and a 168 character name: no overflow at 1280; zero repositories: draws "Nothing is watched yet"; 30 checks on one day at 1280: strip stays 394 px and bars shrink; at 390 the strip is 520 px in a 374 px column (L4) | `edge.log` |
| Fold at four window heights (Full Home) | chart fully inside the first view at 1280x640 (376 to 584), 1280x800, 1440x900 and 1024x700 (400 to 608) | `flows.log` |

## The five faults the owner's earlier review named (Full state Home)

| # | Fault | Now | Evidence |
|---|---|---|---|
| 1 | Chart caption and the log under it gave two counts of the same checks | FIXED as named. The caption "6 of 12 on record" is gone (`view.mjs` `cov` removed); one line is left under the log, "5 of 12 checks shown", and 5 checks are drawn. But the new tally line adds a number 5 with no denominator beside the tile "12 checks run" (finding F2) | `/tmp/r20/full-1280-l.png`, `view.mjs:114` |
| 2 | Stopped and Failed days were empty dashed boxes, nothing tallied | FIXED. Each slot says its word ("Stopped", "Failed", 12 px, `view.mjs:61`, `style.css:123`), and the line above the chart counts "1 Stopped", "1 Failed" (`view.mjs:31` to `35`). Still no leak count for those two, because the sample says Unknown; the log says "Unknown", not zero | picture `/tmp/r20/full-1280-l.png` |
| 3 | History chart below the fold | FIXED. At 1280x640 the chart ends at y 584; at 390x844 it ends at y 724. At 390 the chart now comes before the repository list (`style.css:130`), which moves the leak's action down (L3) | `flows.log`, `matrix.json` |
| 4 | Sample-site leak and its not-confirmed state told three times; not-checked and cannot-read repeated | FIXED as named. On Home the not-confirmed state is now told in the headline, the tag "Cannot read" and the action "Give read access"; the row sentences "Not confirmed: the last check could not read it", "Cannot be read, so nothing is known" and "Check all now includes it" are gone. But the fix went too far on the row (F6), and the Repositories view still tells it five times (L10) | `view.mjs:98` to `101`, `/tmp/r20/order.mjs` output |
| 5 | At 390, Leak state, dark: no history chart | FIXED. The chart is drawn (118 px wide, y 492 to 625) with the count "1 Leaks found", the bar "1", "No checks Dec 13 to Dec 19" and the log | picture `/tmp/r20/s/leak-home-390-dark.png`, `matrix.json` |

## Does Home contradict itself? Yes, in these places

1. Leak, Clear, One not read, Thin: "No checks Dec 13 to Dec 19." (or "...Dec 18") next to "3 checks run" / "9 checks run" and "1 of 3 / 2 of 9 checks shown". The totals say checks exist in that range, so the page says both "none" and "some". Thin is worse: "1 check run", the log holds one check on Dec 19, "No checks ... Dec 20", and under the repository list "Last check 1 h 30 min ago" (Dec 20, 3 AM). See F4.
2. Full: the heading says "Checks, newest first" and the chart under it runs oldest to newest (left to right: Dec 16 ... Dec 20), while the log under the chart runs newest first. See F3.
3. Full: "1 Leaks found" (a count of checks) beside the tile "5 leaks found" (a count of leaks), and "5 checks" in the tally beside "12 checks run". See F1, F2.
4. Full: headline says one leak is open, but two rows show a red leak line in the same style (F6).
5. Leak state: the leak is "open 10 min" while "Last check 1 h 30 min ago. It found 1 leak." A leak that is 10 minutes old cannot have been found 90 minutes ago. The sample says so (`status/leak-open` open age 600000 ms, `report/leak-open` finished 08:03Z, generated 09:30Z); the page shows both. See L2.
6. Empty, No record, Engine off: no contradiction found. Running: no contradiction other than the broken word (F5).

## Numbers re-derived from the samples (A5, lane 2)

| Number on Full Home | Source | Result |
|---|---|---|
| 5 repositories watched | `repositories/full` totals.repositories 5 | match |
| 12 checks run | `status/full` totals.runs 12 | match |
| 5 leaks found | `status/full` totals.leaks_found 5 | match |
| "1 leak is open, 1 not confirmed" | `status/full` open_now 2; `sample-site` is unreadable in `repositories/full` | match; split by design |
| "Last check 1 h 30 min ago" | `report/full` started 08:00Z, `status/full` generated 09:30Z | match |
| "5 of 12 checks shown" | `runs/full` has 6 rows; 1 is a stale "running" row the page drops | match |
| Tally 1 / 2 / 1 / 1 | `runs/full` outcomes: leaks_found 1, clear 2, stopped 1, failed 1 | match |
| Log times "Dec 20 3 AM" | 08:00Z at UTC minus 5 | match, zone named once in the table head "(EST)" |

All numbers match their sources. The faults are in what the words claim (F1 to F4), not in a figure.

## Findings, ranked

No blocker. No high. A finding seen only with a sample or a forced state cannot be high (skeptic rule 3).

### Medium

| Id | Where | Observation | Wanted | Rule | Evidence |
|---|---|---|---|---|---|
| F1 | Home, tally line above the chart | The word "Leaks found" counts checks here ("1 Leaks found" means one check found something; the bars count leaks). The tile beside it says "5 leaks found" (leaks), the log result says "Leaks found" (a check result). Three meanings of one phrase on one screen. The count also reads "1 Leaks" (no singular) | Say what is counted: "1 check found leaks", or drop the leak line from the tally and keep the shapes | F2 one number one meaning; A5; copy glossary | `view.mjs:33`, `view.mjs:94`, `/tmp/r20/full-1280-l.png` |
| F2 | Home, tally line and "5 of 12" note | The tally adds to 5 (1+2+1+1) under a heading that spans "Dec 13 to Dec 20" and under a tile that says 12 checks. Nothing next to it says "5 shown". The sentence that reconciles it, "5 of 12 checks shown", is under the log; at a 1280x800 window it is at y 828 and is out of view. This is the owner's fault 1 again, in a new place: two counts of the same checks, one unexplained | Put the denominator where the tally is ("5 of 12 checks"), once; then the note under the log can go | A5, F2.16 one source, fault 1 | `view.mjs:34`, `view.mjs:114`, `/tmp/r20/full-1280-l.png` |
| F3 | Home, heading of the history column | "Checks, newest first" heads a chart that runs oldest first (the chart's own accessible name says "oldest first") and a log that runs newest first. The heading is wrong for the first thing under it. Run 19 kept this low (L16); raised, because the owner asked whether Home contradicts itself | Name the two parts apart: "Leaks found by each check" for the chart and "Checks, newest first" for the log; or run the chart newest first | F2 labels, lane 7 | `view.mjs:106`, `view.mjs:68` |
| F4 | Home, line under the chart, in Leak, Clear, One not read, Thin | "No checks Dec 13 to Dec 19." is printed as a fact while the page also says "3 checks run" and "1 of 3 shown". The page knows the list is cut (the log uses `Math.max(page.total, status.totals.runs)`, `view.mjs:113`) but the chart decides "cut" only from `page.total > page.size` (`view.mjs:41`), so the days are called empty instead of "not loaded". In Thin the same line also contradicts "Last check 1 h 30 min ago" (report: Dec 20, 3 AM; runs: Dec 19) | Decide "cut" from the larger of the two totals, as the log does; show the hatched "not loaded" slot instead of "No checks" | A5, A6 lying signal | `view.mjs:41`, `view.mjs:64`, `view.mjs:67`, `view.mjs:113`, `matrix.json` texts; `contract/samples/runs/thin.json`, `report/thin.json` |
| F5 | Home, Check runs state, chart | A check with no count says its result in a word (round 32). In the "Checking" slot the box is 28 px wide, so the word breaks inside itself over three lines: "Che / ckin / g" (box 28 x 56 px). `overflow-wrap: anywhere` allows the break. The running state is the one the owner sees each time he presses Check all now | Give the slot a width that holds the word, or write the word under the bar, or use a shorter word or the spinner shape only | F3 states, A19 | `style.css:123`, `style.css:124`, `view.mjs:61`, `/tmp/r20/s/running-crop.png` (measured `flows.log`: "Checking:28x56") |
| F6 | Home, Full, row of the unconfirmed leak | The headline says "1 leak is open, 1 not confirmed". Two rows show a red leak line in one style ("Key or token, open 1 d" and "File to keep private, open 2 h"). Round 32 removed the sentence "Not confirmed: the last check could not read it". Now nothing on the row says which leak is the not-confirmed one; the reader must match the tag "Cannot read" to the word "not confirmed" in the headline | Keep the row short but mark the leak line itself: a muted style or "(not confirmed)" after the age. One word, not the old sentence | A8, A17 pre-mortem, fault 4 over-corrected | `view.mjs:98` to `101` (git diff), `/tmp/r20/full-1280-l.png` |

### Low

| Id | Where | Observation | Evidence |
|---|---|---|---|
| L1 | Home chart, hatched slot | "Dec 13 to Dec 15 not loaded" is 11 px and turned sideways (vertical text). The label floor in SKILL.md is 11 px, so it passes that floor, but sideways text is hard to read and the skill's QB01 probe reports it at medium. Carried from run 19 | `style.css:93`, `quick-full.log` |
| L2 | Home, Leak state | "open 10 min" beside "Last check 1 h 30 min ago. It found 1 leak." (cannot both be true). Sample fault, not named in the README; the page draws both | `status/leak-open`, `report/leak-open`, `view.mjs:98`, `:25` |
| L3 | Home, 860 px and narrower (practice default) | The chart and log come before the repository list (`order: -1`). At 390 in Leak state the leak's action "Rewrite the history" starts at y about 890, below the first screen of 844. The leak is named in the headline, the action is two screens down | `style.css:130`, `/tmp/r20/s/leak-home-390-dark.png` |
| L4 | Home, 760 px and narrower, a busy day | 30 checks on one day: strip 520 px in a 374 px column at 390; the page scrolls sideways inside the window. No sample has this; made by rewriting the sample. Run 19 N1, still open | `edge.log`, `style.css:82` |
| L5 | Home row of a repository "Not checked yet" | The row has a name and a tag and nothing else; it has no next step (the sentence "Check all now includes it" was removed) and the only action is the button at the top right | `view.mjs:98` to `100` |
| L6 | Menu panel, dark | The sticky action strip uses `var(--panel, Canvas)`; `--panel` is not defined in `base.css`, so the strip is the system colour: a black slab behind "Check all now" in dark, a faint white one in light | `style.css:95`, `/tmp/r20/menu-light.png`, `full-menu.png` |
| L7 | Every first load | `favicon.ico` returns 404, so one console error on every first load | `sweep.log`, `curl` 404, `index.html:3` to `8` |
| L8 | Home log, Repositories table, inspector, tile | The same count is "Found", "Finds" and "Leaks found" on three screens | `view.mjs:115`, `:144`, `:132`, `:94` |
| L9 | Home chart | A bar is a focus stop with a tooltip, not a link: nothing opens on click (A4: one click to proof). The log under it is the proof. Also, Check all now draws no running slot in the chart in this mock; only the sample "Check runs" state does | `view.mjs:61`, `order.mjs` |
| L10 | Repositories, `sample-site` | One repository, the same state five times: tag "Cannot read", note "Spillproof cannot read this repository...", "Not confirmed: the last check could not read it", "Last check: Cannot read", "Leaks found: Cannot read"; "Give read access" is twice | `view.mjs:125`, `:127`, `:131`, `:132` |
| L11 | Home, chart and log | The same five checks are drawn twice (a bar chart and a table under it). The owner's words are "a history of runs or graph"; one would meet the words. The log has the clock time and the proof, so it is kept low | `quick-full.log` QB14, `view.mjs:106` |
| L12 | Home, tile row | Three number cards are the stock dashboard template; the owner asked for these numbers, so they stay. Taste, capped at low | `view.mjs:94`, `style.css:100` to `101` |
| L13 | Menu panel, Home, Repositories | One state, three phrases: "Not confirmed: not read" (panel), "Cannot read" (Home, table), "not confirmed" (headline) | `view.mjs:171`, `shared/data.mjs:56` |
| L14 | Record | `docs/look/design-review.json` line 2 says no Roster file changed since run 19; commit 0a8bede changed Roster after run 19. This run is the first made after it. Update the record with this run | `docs/look/design-review.json:2`, `git diff --stat` |

Run 19 lows not re-tested this run (carried, not counted): panel does not close on outside click, px font sizes at 200 percent, tag break at 320 and 200 percent, README query keys without `offline`, "Last check" 3 minutes apart between directions, address keeps `repo=` after a state switch, break slot `role="img"` inside a list.

## The owner's four reasons, answered by name

**the design skill.** Partly met. The job is clear in a glance and every state shows (nine states, none blank, none drawn as zero or clear; unknown reads "Unknown"). Every number reconciles with its sample. The page fails the "every number has one source, no contradiction" bar in six places, all small: F1 to F6. None hides a leak. Round 32 fixed the five named faults but added F1, F2, F5, F6 itself. Verdict: not ready to call turned-down-proof; six medium findings open.

**Information design.** Better than run 19: Home reads as one sentence, three numbers, the repositories (left), the checks (right), with less repeating. What is left is wording that claims more than the page knows: "No checks" for a range where checks exist (F4), "newest first" over an oldest-first chart (F3), one phrase "Leaks found" with three meanings (F1), a tally with no denominator (F2), and an unconfirmed leak that looks like a confirmed one (F6). Each is a one-line wording fix in `view.mjs`.

**Data visualization.** The chart now answers "how often did it run and find something": one slot a day, a bar per check, the count over each bar, a shape and a word for clear, stopped, failed, running (colour is never the only sign; forced-colours rule exists, `style.css:58`), and a one-line tally of results. Stopped and Failed are counted and named (fault 2 fixed). It is in the first view at every window height tested. Weak points: the word "Checking" breaks in a narrow slot (F5), the heading orders it wrongly (F3), the sideways 11 px label (L1), unequal slot widths (the no-count slots are 76 px, the others about 30 to 70, so days are not equal in width), and it repeats the log under it (L11). A chart for "found something" has no way to show a check that found nothing and was unreadable apart from "0" and "Unknown"; that part is correct.

**Actionability.** One primary action, "Check all now", top right, which becomes "Checking 0 of 5" with Stop and returns with focus kept. Each open leak has its next step on its row ("Replace the secret", "Rewrite the history", "Give read access") that opens a short how-to with "Check again"; Escape closes it and returns focus. Tab order is title bar, then rows, then chart stops. Gaps: a repository that is "Not checked yet" has no action on its row (L5); on a phone the leak's action sits below the chart (L3); no check for one repository (the contract has that scope; carried from run 19); bars lead nowhere (L9).

## The owner's words

| He asked | Where on Home | Verdict |
|---|---|---|
| What Spillproof watches | repository list, tile "5 repositories watched" | yes (empty and No record states draw no list: they have nothing recorded) |
| How many times it ran | tile "12 checks run", chart, log | yes |
| How many times it found something | tile "5 leaks found" counts leaks; the tally "1 Leaks found" counts checks among the 5 drawn | partly: the number of checks, of all 12, that found something is not on the page, and the sample has no field for it (see unanswered note below) |
| How many repositories | tile, list | yes |
| State of any spillage | headline, pill, menu bar badge, row tag and sentence, next step | yes, with F6 |
| A home with a history of runs or graph | chart and log | yes, both (L11) |

## P2 lanes

| Lane | Result |
|---|---|
| 1 Taste and defaults | pass with low: three-card tile row is the template (L12); no gradient, glow, decorative dot, italic serif or placeholder art found; no emoji; controls follow F19 (words on buttons, shape plus word on tags, segmented tabs for 3 views, big visible loop button) |
| 2 Information and data truth | fail: F1, F2, F3, F4 (numbers match their sources; the claims around them do not) |
| 3 States and state machines | fail on F5 only. Nine states forced (full, thin, empty, clear, leak, norecord, unread, running, offline); machine: Idle to Checking (Stop or done) to Stopped, back to Idle; how-to buttons disabled while checking (tested); Stop does not fire in the first 500 ms (read in `shell.mjs`) |
| 4 Interaction and transitions | pass with low L9. Repository link opens the Repositories view with that repository; deep link with an unknown repository falls back to the first |
| 5 Motion and delight | pass. One spinner; `prefers-reduced-motion` turns animation off (`base.css:88`). Delight note: none proposed |
| 6 Design-system drift | pass with low L6 (undefined `--panel` token), L8. Components come from `parts.mjs` |
| 7 Copy, voice, brand | pass with low L8, L13; F1 for "Leaks found". Sentence case, no em dash, no first person, times Eastern, 12-hour, zone named once |
| 8 Landing narrative | does not fit (not a landing page) |
| 9 3D and canvas | does not fit (no canvas) |
| 10 Access and performance | pass. 0 contrast failures, 0 targets under 24 px, tab order checked, focus stays after Check all now and Stop; chart stops have names. Not run: real screen reader, 400 percent zoom by eye (320 and 600 measured) |
| 11 Workflow UX | pass. Main path: see headline, read the row, open the step, act, Check again: 3 clicks. Write steps not run: write (the mock changes no data) |
| 12 Responsive (practice default) | pass with L3, L4. 320, 390, 600, 760, 1024, 1280, 1440 measured; no page scrolls sideways at 320 or 390 with the samples |
| 13 | merged into A rows |
| 14 Product, outcome, workflow | pass with F6. (a) for the owner, at a glance; (b) success = nothing missed: the page lets him read it; (c) 0 gestures to see state, 2 to act; (d) outside ideas: per-repository check, snooze a leak, a notification when a check fails, a keyboard shortcut for Check all now, a trend line over weeks; (e) the system could run the "Not checked yet" repository by itself (A24); (f) edge shapes done (A12); (g) item machine: open, step opened, checked again, clear; (h) delight: none |
| Native Mac window | not run (see below) |

### Native Mac window lane: not run

The runbook has no lane for it (`runbook.md` 5, item 7: "Native UI has no capture: not run: native UI"; 7.4: "a native app is checked outside the design review"). The skill folder does hold a reference, `references/native-mac-windows.md` (rows NW01 to NW13, taken from Apple's Human Interface Guidelines pages on windows, toolbars and sidebars, read by the skill's author on 2026-12-25). I did not re-read Apple's pages in this run, so this is a check against the skill's copy of the guidelines, not against the live pages. By hand against those rows, this HTML mock draws its own traffic lights (`.lights`) and a tab bar in the title bar; that is allowed in a mock and would fail NW01 and NW02 in a real window. The real app (`app/Sources/SpillproofApp/App.swift`, 63 lines) uses `WindowGroup`, which gives the system frame. `scan-native-window.mjs` on `app/Sources` exited 0 with no output; the scan never says pass, so this is not a pass. NW08 to NW13 need a built window; the pictures are not taken. Every NW row: not run.

## Attack questions A1 to A30

| # | Result | Note |
|---|---|---|
| A1 five-second | pass | "1 leak is open, 1 not confirmed", then three numbers |
| A2 can I rest | pass | red sentence, pill and badge agree; nothing red in All clear and Thin |
| A3 anything red | pass | one place: headline, mirrored by pill and badge |
| A4 distant read, click in | pass with L9 | headline reads at a metre; the row opens a step in one click; a bar opens nothing |
| A5 reconcile | fail | F1, F2, F4; figures match their sources |
| A6 lying signal | fail | F4 "No checks" |
| A7 stranger explainer | pass | |
| A8 trace the logic | pass with F6 | the confirmed/not-confirmed split is told, not shown on the row |
| A9 first-time visitor | pass | write step (Check all now) is a mock answer; "not run: write" for any real effect |
| A10 expert in a hurry | pass with L5 | keyboard path complete; no bulk or shortcut |
| A11 hostile network | pass for offline and engine off; not run for slow and partial | offline state is clear ("Engine not running", "Try again"); a failed sample read draws a note (`shell.mjs` `drawFailed`), not forced |
| A12 10x and 0x | pass with L4 | zero repositories, 168 character name, accent, `<img onerror>`, 30 checks a day |
| A13 tab away and back | does not fit | the mock has a fixed clock (ages come from the sample's `generated_at`) |
| A14 refresh | pass | state, theme, view, repository and panel are in the address; the open step and a running check are lost (mock) |
| A15 double click, back, deep link | pass | double click does not stop its own check; no history entries (replaceState), so back leaves the page; deep links restore the view |
| A16 wrong order | pass | tested: how-to Check again is disabled while checking; Stop then Check all now |
| A17 pre-mortem | finding | a month later he read "No checks Dec 13 to Dec 19" and "0 leaks found" (One not read) as "nothing ran, nothing found": F4; the tile "0 leaks found" in One not read has no "in the repositories read" (the Rules page has it) |
| A18 remove one | finding | the log or the chart (L11); nothing else can go |
| A19 cheap or expensive | pass | |
| A20 error-looking layout | pass with note | with 1 to 2 checks the chart is 118 to 214 px in a 394 px column; run 19 judged it fits its content |
| A21 different concept | pass | not the idea of Ledger (one line per check) or Grid (coverage matrix); it is the usual stat cards, list and chart (L12) |
| A22 who calls whom | does not fit | not a system diagram |
| A23 code or AI | does not fit | no model on the page |
| A24 self-diagnosis | pass | "Not checked yet" could be run by the app itself (L5) |
| A25 honest to what is built | pass | README names the sample faults; Check all now shows the sample answer |
| A26 two layers | does not fit | one view |
| A27 adversarial text | pass | `<img onerror>` as a name: no dialog, no image |
| A28 reduced everything | partly run | reduced motion: rule read and page loaded with it set; forced colours: loaded with it set, rule read (`style.css:58`), picture taken not looked at; scripts off: the mock draws "Reading the contract samples…" only (does not fit a native-app mock); print: not run |
| A29 bar page | does not fit | internal tool page only |
| A30 old way | pass | the how-to uses `details`; no library |

## Quick battery rows (QB)

| Row | Result |
|---|---|
| QB01 layout 390, 768, 1500 | one finding (L1) |
| QB02 numbers equal source | done by hand, not by probe (no `--source`): pass |
| QB03, QB04, QB05 | not run: no script exists (skill says so); QB04 and QB05 partly covered by A11 and the repository link click |
| QB06 phantom hover | not run: no pick hook, nothing here could fail |
| QB07 to QB12 taste | judged from pictures: QB07 pass, QB08 pass, QB09 pass (F5 in the running state), QB10 pass (state is named in all nine), QB11 pass (shape and word on every state), QB12 finding F1 and F3 |
| QB13 title visible | pass |
| QB14 fact once | low (L11); the number hits are dates and times |
| QB15 equal heights | low, expected (rows with and without a sentence) |
| QB16 one left edge | dropped: two-column layout, probe noise |
| QB17 design match | not run: no exemplar given |

## P4 Skeptic

- F4 reproduced on fresh loads in four states (Leak, Clear, One not read, Thin), light and dark, 1280 and 390. Tried to disprove: (a) a sample fault? Yes in part: in production the runs list and the status count come from one engine, so the counts should agree. But the page already treats the two counts as separate sources in `log()` (`view.mjs:113`) and not in `strip()` (`view.mjs:41`), so it is a code gap that the samples expose. Kept medium, not high (forced and sample state; cap).
- F5 reproduced twice (sweep picture, a fresh load with measured box 28 x 56). Tried: other states have no running slot, so it shows only in Check runs; it appears each time a real check runs. Kept medium.
- F1, F2, F3, F6 are readings of the words on the page, measured by text; their cap is medium (taste-heavy, DECISIONS: taste rows cap at medium). F3 was low in run 19; raised on the owner's contradiction question and flagged so.
- Dropped: QB16 (probe noise); QB14 numbers (dates and times); "0 leaks found" under One not read as a data error (it is true for the repositories read; kept only as an A17 note); `Checking` slot also in the tooltip (fine).
- Dropped: the 404 as a finding above low (a mock page, a missing icon).
- Re-derived 8 numbers (table above): all match.
- One browser at a time, GET only, 0 blocked writes (`quick.mjs`: "blocked non-GET requests: 0").

## What works, keep

Headline sentence with the confirmed and not-confirmed split, mirrored in pill, badge, panel; three numbers the owner named; one row shape for every repository with name, state tag, one sentence, next step; shape plus word on every state; unknown never drawn as zero; chart in the first view at every window height; one primary action with focus kept; a short how-to opened in place; the "5 of 12" honesty about cut lists; escaping of every name.

## Same layout in another direction or an earlier round

Not re-compared this run (the three directions were compared in `compare-run20.md` on the earlier build). Round 32 adds a tally line and removes one tile and some sentences; it copies no layout from Ledger or Grid or from an earlier Roster round. Not run: a new three-way comparison.

## Run table

| Phase / lane | Result |
|---|---|
| P0 intake and job | pass; job written first from the owner's words |
| P1 capture (108 pages, menu panel, 7 widths, 4 window heights) | pass; 0 console or page errors except the favicon 404 |
| P2 lanes 1 to 14 | see lane table; lanes 8, 9 do not fit |
| P2 native Mac window | not run |
| P3 judge | 6 medium, 14 low, 0 blocker, 0 high; counts per level: VISUAL 3 (F5, L1, L6), UI 4, UX 7 (F1, F2, F3, F4, F6, L3, L5), WORKFLOW 1 (L9), PRODUCT 5 |
| P4 skeptic | done, above |
| P5 improve | not run: an audit files, it does not fix (SKILL.md step 8 and 9); no redesign drawn |
| P6 verify | does not fit (no build in this run) |
| P7 report | this file |

Coverage table: F1 to F6 NEEDS OWNER or FILED (audit fixes none); L1 to L14 FILED or carried. Opinion: the five named faults are fixed, but round 32 turned each fix into a wording that says more or less than the page knows. Fix the six mediums in `view.mjs` (about six lines) and run again.

Unanswered: 0 lane rows and 0 attack rows left blank. Not answerable from this page: "how many of the 12 checks found something" (no sample field for it; the page shows the leaks total and the shown-checks tally only). Not run, with reason: native Mac window lane; QB03 to QB06 and QB17; A11 slow and partial network; A28 print; A13.

## Summary table

| Severity | Count |
|---|---|
| Blocker | 0 |
| High | 0 |
| Medium | 6 |
| Low | 14 |
| Unanswered | 0 |

| Id | Severity | File and line | One line |
|---|---|---|---|
| F1 | medium | docs/look/roster/view.mjs:33 | tally "1 Leaks found" counts checks, beside tile "5 leaks found" that counts leaks |
| F2 | medium | docs/look/roster/view.mjs:34, :114 | tally adds to 5 with no denominator beside "12 checks run"; "5 of 12" is under the log, out of view at 800 px high |
| F3 | medium | docs/look/roster/view.mjs:106, :68 | "Checks, newest first" heads a chart that runs oldest first |
| F4 | medium | docs/look/roster/view.mjs:41, :64, :67 | "No checks Dec 13 to Dec 19" printed while totals say more checks exist (Leak, Clear, One not read, Thin) |
| F5 | medium | docs/look/roster/style.css:123 | "Checking" breaks as "Che / ckin / g" in a 28 px slot |
| F6 | medium | docs/look/roster/view.mjs:98 | row of the unconfirmed leak looks like a confirmed one; headline says "1 not confirmed" |
| L1 | low | docs/look/roster/style.css:93 | 11 px sideways "not loaded" label |
| L2 | low | docs/look/roster/view.mjs:98 | leak "open 10 min" beside "last check 1 h 30 min ago" (sample) |
| L3 | low | docs/look/roster/style.css:130 | at 860 px and narrower the leak's action sits below the chart |
| L4 | low | docs/look/roster/style.css:82 | busy day outgrows the column at 390 |
| L5 | low | docs/look/roster/view.mjs:98 | "Not checked yet" row has no next step |
| L6 | low | docs/look/roster/style.css:95 | undefined `--panel` token, black strip in the dark panel |
| L7 | low | docs/look/roster/index.html:3 | no icon link, favicon 404 on every first load |
| L8 | low | docs/look/roster/view.mjs:144 | "Found", "Finds", "Leaks found" for one count |
| L9 | low | docs/look/roster/view.mjs:61 | bars are not links; Check all now draws no running slot |
| L10 | low | docs/look/roster/view.mjs:127 | Repositories inspector tells "cannot read" five times, "Give read access" twice |
| L11 | low | docs/look/roster/view.mjs:106 | the same five checks drawn as chart and as log |
| L12 | low | docs/look/roster/view.mjs:94 | three-card tile row is the stock template |
| L13 | low | docs/look/roster/view.mjs:171 | "Not confirmed: not read" vs "Cannot read" vs "not confirmed" |
| L14 | low | docs/look/design-review.json:2 | record says no Roster file changed since run 19; commit 0a8bede changed Roster after run 19 |

Does the page contradict itself anywhere on Home in any state? Yes: Leak, Clear, One not read and Thin ("No checks" against the totals; Thin also against "Last check"), Full (newest first over an oldest-first chart; "1 Leaks found" against "5 leaks found"; "5" against "12"), and Leak ("open 10 min" against "found 1 h 30 min ago"). Empty, No record, Engine off: no.
