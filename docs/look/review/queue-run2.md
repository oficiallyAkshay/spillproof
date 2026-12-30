Gate: FAIL (0 blocker, 0 high, 3 medium open; 14 low)

# Queue, design review run 2

Direction: Queue of the Spillproof look (`docs/look/queue` with `docs/look/shared`). FULL run (P0 to P7) of the design skill by one independent reviewer, December 29, 2026 (Eastern). I did not draw this page and I did not use queue-run1 as a checklist; I read it afterwards to see what changed. Read only: the only file I wrote is this report. My scripts and pictures are in `/tmp/q2` (outside the repository).

Build under review: HEAD f6bad2c (round 37). `git status` at the start showed only the untracked `.review/`; during the run a second untracked file, `docs/look/review/compare-run22.md`, appeared. It is not mine and I did not read it.

Skill: the design skill (SKILL.md, runbook.md, check-library.md, `references/native-mac-windows.md`, read). Helpers: none started; every determination is my own judgment, logged here. Tools: Playwright with system Chrome for every picture and measure (Chrome headless cannot go below about 500 px, so 390 and 320 come from a Playwright viewport). One browser at a time, GET only, closed at the end.

Probe command `true`: ran, not refused.

## P0 intake

- Surface: native Mac app mock in HTML (menu bar icon and panel, one window with Home, Repositories, Rules). Job in one sentence: show whether a leak is open and what to do about it, what Spillproof watches, how often it ran and found something, so the owner can glance and rest. Source: the owner's words in the brief. Not UNCONFIRMED.
- Can I rest in five seconds: yes in Full, Leak, All clear, One not read, Running, Engine off, Empty, No record. Not in Thin (M1) and not quite in One not read (M2: a green "Clear" on the newest check).
- Pages: 9 states x 3 views x 2 themes x 4 widths (1440, 1100, 760, 390) = 216 pages; the menu bar panel in every direction of state at 1440, 1100 and 390; 320, 360, 720, 761, 800, 860, 1000, 1280 for overflow; window height 900 and 820.
- Safety: local static server, GET only, no write, no sign-in.

## Evidence (P1)

| Check | Result | Evidence |
|---|---|---|
| 216 pages: console and page errors, sideways overflow of page and window body, element past the window edge, text under 12 px, contrast per element (4.5, 3 for large text), targets under 24 px, h1 count | 215 clean. 1 console error in the whole sweep (`favicon.ico` 404 on the first load, L9). 0 contrast failures, 0 text under 12 px, 0 targets under 24 px, 0 overflow, 0 past the edge, 1 h1 each | `/tmp/q2/sweep.log` |
| The contrast probe can fail | A planted pale colour (`#bbb` on the check times) is flagged at 1.87; the real page shows 0 | `/tmp/q2/plant.mjs` output |
| Sideways overflow, 761 to 1440 (761, 800, 860, 1000, 1280, 1440; Full, Running, Leak, Thin, One not read, All clear; menu panel open and closed) | 0 pages with page, body or element overflow | `/tmp/q2/flows.log` |
| 360, 320, 720 (200 percent of 1440) | no sideways scroll in Full | `/tmp/q2/misc.log`, `m-320.png` |
| Project tests `node --test test/look.test.mjs` | 14 of 14 pass (includes the two Queue tests) | run in the repo |
| Flow | Check all now becomes "Checking 0 of 5" with Stop, focus moves to Stop; Stop returns "Stopped" and "Check all now" with focus on it; how-to "Check again" buttons are disabled while checking (2 of 2); Escape closes a how-to and puts focus back on its summary; a repository link opens Repositories with that row marked; a bad `repo=` marks nothing and does not fail; the panel's own Check and Stop keep focus; Escape closes the panel and returns focus to the menu icon | `/tmp/q2/flows.log` |
| Keyboard | Tab order: sample chips, menu icon, Home, Repositories, Rules, Check all now, step, repository, step, repository, repository, then the five check steps. Focus ring on a check step and on a repository link is whole (2 px, not cut) | `f-run.png`, `f-link.png`, `flows.log` |
| Edge data (samples rewritten in the browser route, no file changed) | 40 repositories with a 200 character name and `<img onerror>` plus an accent: 0 dialogs, 0 images, no overflow at 1440 and 390; 12 open leaks in three columns: grouped, no overflow; 30 checks with page total 300: wraps into rows of five, "Newest 30 of 300", no overflow; an unknown kind, step and outcome read "Unknown" and never "Clear" | `/tmp/q2/edge.log`, `e-many-1440.png`, `e-busy-1440.png`, `e-unknown-1440.png` |
| Reduced motion, forced colours, scripts off, one sample blocked | loads; forced colours: dots lose their fill (L8), shape and word stay; scripts off: "Reading the contract samples…" only; runs sample blocked: "Spillproof could not read its data" with Try again, nothing drawn as clear | `m-forced.png`, `misc.log`, `m-blocked.png` |
| Numbers re-derived from the samples | table below | by hand against `contract/samples` |

## Numbers on screen against the samples (A5)

| Number on Home | Source | Result |
|---|---|---|
| Full: 5 repositories, 12 checks, 5 leaks found, Dec 13 to Dec 20 | `repositories/full` totals 5; `status/full` totals runs 12, leaks_found 5, range | match |
| Full: "1 leak is open, 1 not confirmed" | `status/full` open_now 2; `repositories/full` says `sample-site` is unreadable | match |
| Full: "open 1 d", "open 2 h" | age_ms 93600000 (26 h), 7200000 | match |
| Full: five checks, "Newest 5 of 12" | `runs/full` six rows, the sixth is running and is held back; `page.total` 12 | match |
| Full: "Last check 1 h 27 min ago. It found 2 leaks." | `report/full` finished 08:03Z, status generated 09:30Z, total 2 | match |
| Full, Rules: Key or token 3, File to keep private 2 | `status/full` by_kind (3 and 2; sums to 5) | match |
| Running: "Newest 6 of 12", "Checking 0 of 5" | the six rows; `report/no-record` is a running report of 5 repositories | match |
| Leak: 2 repositories, 3 checks, 1 leak found, "open 10 min", "Newest 1 of 3" | `status/leak-open`, `repositories/leak-open`, `runs/leak-open` | match; `runs/leak-open` says total 1 with no next page, the status says 3 (L1) |
| All clear: 3 repositories, 9 checks, 0, "Newest 2 of 9" | `status/all-clear`, `runs/all-clear` | match |
| One not read: 2 repositories, 9 checks, "Newest 2 of 9", Dec 20 check "Clear, 0 finds" | `runs/all-clear` outcome clear; `report/unreadable-repo` says 1 of 2 repositories unreadable | each source matches its line; together they do not (M2) |
| Thin: 1 repository, 1 check, 0, "All 1 check", Dec 19; "Last check 1 h 27 min ago" | `runs/thin` (Dec 19); `report/thin` and `repositories/thin` (Dec 20) | each source matches its line; the sources disagree (M1) |
| No record: two repositories "Not checked yet", no counts | `repositories/no-record`; `status/no-record` totals null | match (no number invented) |

No claim contradicts a sample except where the samples contradict each other (M1, M2) and M3 (an instruction no sample gives).

## The owner's four reasons for rejecting earlier looks

**The design skill.** Mostly met. The job reads in the first view: one sentence with a shape and a word, one line of figures, the work grouped by what clears it, then the checks, then the last check. No gradient, glow, decorative dot, italic serif, placeholder art or emoji; no stock three-card tile row (the figures are a sentence line); sentence case; every state has shape plus word. Not met: two printed claims in two states that the page's own sources contradict (M1, M2) and one invented instruction (M3).

**Information design.** Mostly met. One sentence says the state, one line says what was asked, the board says what to do for each repository, the sequence says how often it ran. The count of checks is stated once with its unit and denominator ("Newest 5 of 12 checks, oldest first"). Weak: the three figures the owner named are 13 px text, the same size as every caption (L2); "finds", "leaks found" and "Leaks found" are three words for related counts (L2); the check sequence says nothing about the checks it does not hold except their number (L1).

**Data visualization (the check sequence).** Partly met. It reads as a history of runs in every state that has runs: time, outcome (shape plus word, never colour alone), then the count of finds, joined by a line, oldest to newest, with the page limit printed. Full: five checks, "Newest 5 of 12 checks". Running: six, the sixth "Checking now". Leak: one dot "Leaks found, 1 find" and "Newest 1 of 3 checks, oldest first": honest about the count, a history of one point, with no word for where the other two are and no mark for "older, not loaded". Thin: one dot and "All 1 check", which the report line two lines below contradicts (M1). Stopped and Failed are named, never drawn as zero; an unknown count reads its reason, never 0. What it does not show: the older checks (said by count only), the scope and duration of each check (hover only, L4), the number of lines the engine skipped (L13). It is a labelled timeline, not a graph: a check with 2 finds and one with 0 differ by a digit (L1). The owner asked for "a history of runs or graph", so the words are met.

**Actionability.** Met for a confirmed leak. Each open leak sits in a column headed by the step that clears it ("Replace the secret", "Rewrite the history", "Remove it from the files"); the step opens a short how-to in place with "Check again"; leaks that need the same step share one column. The unconfirmed leak is routed to "Give read access", which is the right first step. Gaps: `sample-kit` ("Not checked yet") is put under "Give read access" with no source for that step, while Repositories gives it nothing (M3); the Repositories row of an unreadable repository carries the instruction as plain grey text, not a control (L5); the menu bar panel has no step in One not read (L6).

## Does Home answer the owner's five questions at a glance?

| He asked | Where on Home | Verdict |
|---|---|---|
| What is Spillproof watching | "5 repositories watched" in the figures line; every repository is a card in the board | yes, in the first view at 1440 by 900; at 390 the board comes first and is the first thing below the figures |
| How many times invoked | "12 checks" | yes (figures line, 13 px) |
| How many times it found something | "5 leaks found" counts leaks; the sequence shows finds per check for the checks drawn | yes for leaks; no count of checks that found something (the contract has no field), only among the five drawn (L2) |
| How many repositories | "5 repositories watched" | yes; in No record the count is not printed (two repositories listed, no number; the status says unknown) |
| Current state of any spillage | headline, menu bar badge, board columns, "(not confirmed)" on its own card | yes |

## Findings, ranked

No blocker. No high: each medium below is a wrong or unsupported printed claim that a caption or a neighbouring line partly limits, and M1 and M2 come from samples that disagree with themselves (skeptic rule 3 caps a sample-state fault below high).

### Medium

| Id | Screen, state, width | Observation | Wanted | Evidence |
|---|---|---|---|---|
| M1 | Home, Thin; 390, 760, 1100, 1440; light and dark. Repositories, Thin, the same | The check sequence prints one check, "Dec 19, 3:00 AM, Clear", and the caption "All 1 check, oldest first" (a completeness claim). Two lines below, "Last check 1 h 27 min ago" is the Dec 20 report, and on Repositories `sample-lib` says "In the last check" for a check on Dec 20. At 4:30 AM Dec 20 the reader sees a newest check of Dec 19 and a last check from 3:03 AM today. Cause: `report/thin` and `repositories/thin` (Dec 20) disagree with `runs/thin` (Dec 19), which shares the run id `run-00000001`. The page draws each sample as it is, and prints two times that cannot both be the newest check | When the report's start is later than the newest check drawn, do not print "All"; either draw the report as a mark or say "Newest check drawn: Dec 19" and leave the other line out | `view.mjs:59-60`, `view.mjs:69-74`, `s-thin-home-1440-light.png`, `contract/samples/report/thin.json`, `runs/thin.json`, `repositories/thin.json` |
| M2 | Home, One not read; 390, 760, 1100, 1440; light and dark | The newest check (Dec 20, 3:00 AM) is drawn with a green dot, the tag "Clear" and "0 finds". The same screen says "Nothing open, but not every repository was read" and the board lists `sample-site` as "Cannot read". `report/unreadable-repo` is the report of that same check (start 08:00Z) and counts 1 of 2 repositories unreadable. A check that missed a repository is shown as a plain clear check, the class of fault the owner's earlier reviews rejected (an unknown drawn as clear). The headline limits it; the sequence, the part that is the "history", does not | Mark the check that missed a repository: "Clear, 1 not read" in the warning colour with its shape, as the shared chart does (`parts.mjs`, `runChart`) | `view.mjs:51-58`, `x-unread-home-dark-1440-menu.png`, `s-unread-home-1440-light.png`, `report/unreadable-repo.json`, `runs/all-clear.json` |
| M3 | Home, Full and Running; every width; light and dark. Repositories, Full | `sample-kit` ("Not checked yet") is put in the column "Give read access", and opening the step tells the owner to give read access to a repository that has never been checked. No sample or contract field gives that step for a not-checked repository; the page invents it (`said(x)` treats not checked like unreadable). Repositories gives `sample-kit` a bare name with no sentence and no action, so the two views disagree about the one repository the owner cannot act on. The real next move is a check | Put a not-checked repository in its own column ("Check all now" or "Not checked yet") or in Clear's neighbour with the word; do not borrow the read-access step; give its Repositories row one sentence | `view.mjs:9`, `:41`, `:99`, `s-full-home-1440-light.png`, `s-full-repos-1440-light.png` |

### Low

| Id | Where | Observation | Evidence |
|---|---|---|---|
| L1 | Home, check sequence, all states | A labelled timeline, not a graph: a check with 2 finds and one with 0 differ by a digit. The connector runs about 150 px past the newest dot (Full, Leak, Thin), as if more were to come. Leak: one dot, "Newest 1 of 3 checks"; the page says how many it holds but not that the other two are not loaded; `runs/leak-open` itself says total 1 with no next page while `status/leak-open` says 3, and the page takes the larger | `style.css:71`, `view.mjs:59-60`, `s-leak-home-1440-light.png` |
| L2 | Home, figures line | The three figures the owner named ("5 repositories watched", "12 checks", "5 leaks found") are 13 px, the size of a caption, under a 22 px sentence. "5 leaks found" counts leaks; how many checks found something is told only for the five drawn. Three words for related counts: "finds" under a check, "Leaks found" on its tag, "leaks found" in the figures | `style.css:9`, `view.mjs:64-67`, `s-full-home-1440-light.png` |
| L3 | Home, Full and Leak, an open step | The how-to box (270 px, absolute) opens over the card it explains: "Replace the secret" covers `sample-api` (name and age) while the person reads how to fix it. In "Give read access" it would cover `sample-site`. Closes with Escape or a second click | `shared/base.css:96`, `f-howto.png` |
| L4 | Home, check steps | Each step is a tab stop (`tabindex="0"`) with no action (five stops in Full before the end of the page). The scope of each check ("One repository", "Before a push") and its duration sit only in the hover title and the label, so five checks that differ in scope look alike | `view.mjs:55-57`, `flows.log` |
| L5 | Repositories | An unreadable repository carries "Give Spillproof read access, then check again." as grey text, not a control (Home gives the same step as a button with a how-to); a not-checked repository has a bare name; Full `sample-api`: "Key or token, open 1 d", "Key or token 1, File to keep private 1" side by side unlabelled, and the file leak is open on `sample-site` in `status/full` (sample fault) | `view.mjs:93-103`, `s-full-repos-1440-light.png`, `x-unread-repos-light-1100.png` |
| L6 | Menu bar panel | One not read: "Nothing open, but not every repository was read" with no step and no repository named. Full: `sample-site`, which is not confirmed, is a plain bullet under "Do next" with no "not confirmed". "Do next" takes the first open leak whatever its kind: with the sample order reversed it says "Give read access" ahead of a confirmed key leak (forced test, no sample hits it) | `view.mjs:135-139`, `x-full-home-light-1440-menu.png`, `x-unread-home-dark-1440-menu.png`, `order.mjs` |
| L7 | Home, after Check all now | The toolbar shows "Checking 0 of 5" and Stop, but the check sequence and the board do not change (the Running sample state does draw a "Checking now" step). A mock answer; the two ways to be "running" look different on one page | `flows.log`, `s-running-home-1440-light.png` |
| L8 | Forced colours | The dots take no fill (background is forced), so the line is a bare rule; shape and word remain on the tags | `m-forced.png` |
| L9 | First load | `favicon.ico` 404, one console error | `index.html`, `sweep.log` |
| L10 | README and record | `docs/look/README.md` row for Queue still describes the day strip ("one column for each day ... a day with no check is drawn as an idle day") and "then what is watched"; round 37 replaced both. It says `status/leak-open` names `sample-lib`; it now names `sample-api`. Its line "No FULL run of Queue is on record" and `design-review.json` ("NOT RUN", and its note) ignore queue-run1 and this run. Update with this run | `docs/look/README.md:8`, `:33`, `docs/look/design-review.json` |
| L11 | Home, Full, a stopped check | "Stopped" is followed by "Not checked yet" (the contract's reason for the unknown count). A stopped check was started; the words say the opposite | `view.mjs:56`, `s-full-home-1440-light.png` |
| L12 | Home, Leak (sample fault) | "open 10 min" next to "Last check 1 h 27 min ago. It found 1 leak." A leak 10 minutes old was not found 87 minutes ago | `status/leak-open`, `report/leak-open` |
| L13 | Home, Full | `status/full` and `runs/full` say `skipped_lines: 1` (a line of the record the engine could not read). The figures "12 checks, 5 leaks found" may undercount, and the page does not say so | `contract/samples/status/full.json`, `view.mjs:64` |
| L14 | Home, layout | The page column is capped at 880 px in a 1080 px window: about 200 px of empty window at the right at 1100 to 1440, the board left-heavy. At 390 in Full the check sequence starts about 1010 px down (the board comes first), so "how often it ran" is below the fold on a phone width | `style.css:3`, `s-full-home-390-light.png` |

Not re-tested, not counted: the panel does not close on an outside click (a mock; Escape does); px font sizes at 200 percent (720 px wide measured, no overflow); address keeps `repo=` after a state switch; a real screen reader (not run).

## What changed since run 1 (found by reading, then checked in the browser)

Run 1 listed four mediums. The day strip is gone (round 37), so M1 (idle days printed "No check"), M3 (newest day clipped) and L11 are fixed by removal. M4 (No record without a list of what is watched) is fixed: "Watched" lists both repositories with a "Not checked yet" tag; the count is not printed, which is right because the status holds no count. Run 1's M2 (Thin) is now M1 in a new shape. Run 1's L1 (read access for a not-checked repository) came back as M3 with more weight, since the board puts it in a column of its own. Run 1's L3 (panel and not confirmed) is L6; L9 (how-to covers the next group) is L3, now covering its own cards. Did round 37 break anything? The overflow of the old strip is gone: 0 overflow at every width from 320 to 1440.

## Native Mac window lane: not run

The runbook has no lane for a native Mac window. I checked the window and the menu bar panel by hand against the standard in the design skill's `references/native-mac-windows.md` (rows from Apple's Human Interface Guidelines for windows, toolbars and sidebars). I did not re-fetch Apple's pages in this run, so what follows is the reference's reading of them.
- NW01, NW02: the mock draws its own title bar and traffic lights. Fair in an HTML mock; a built window must use the system frame. Not a pass.
- NW03: the page never says "scene" and says "window" nowhere to the person.
- NW05, NW11: one segmented switcher (Home, Repositories, Rules) at the leading side and one primary button at the trailing edge; few items, in the right homes. No overflow case exists in the mock; at 390 the button drops under the switcher.
- NW07, NW12: no sidebar. Three areas as a segmented control in the title bar is a choice to settle when the window is built (Apple names a tab bar or sidebar for areas).
- NW04: nothing sits in a bottom bar.
- Menu bar panel: arrow, headline, one next step, last check, one primary action, "Open Spillproof". It has no Close button; Escape closes it. A real panel of a menu bar item closes on an outside click (carried, not counted). See L6 for its content.
- NW08, NW09, NW10, NW13: need a built window.
Every row NW01 to NW13: not run, reason: no built native window and no runbook lane. This is not a pass.

## P2 lanes

| Lane | Result |
|---|---|
| 1 Taste and defaults | pass, lows L1, L14. No tile row, no gradient, no decorative dot. The board of columns is a card grid, but each column is a step and each card a repository |
| 2 Information and data truth | findings M1, M2, M3; lows L2, L11, L12, L13. Every other figure matches its sample |
| 3 States and state machines | pass. Nine states forced; Idle to Checking to Stopped, back to Idle; how-to buttons disabled while checking; low L7 |
| 4 Interaction and transitions | pass, lows L3, L4. Repository link, Escape, panel focus all work |
| 5 Motion and delight | pass. One spinner; reduced motion loads. Delight: none proposed |
| 6 Design-system drift | pass. Tokens come from `shared/base.css`; no stray colour. Run 22's undefined `--panel` is not used here |
| 7 Copy, voice, brand | pass, lows L2, L11. Sentence case, no em dash, no first person; "Check all now" and "Give read access" are the same words everywhere |
| 8 Landing narrative | does not fit (not a landing page) |
| 9 3D and canvas | does not fit (no canvas) |
| 10 Access and performance | pass, lows L4, L8. 0 contrast failures (probe proven able to fail), 0 targets under 24 px, focus kept after Check all now and Stop. Not run: real screen reader, 400 percent zoom by eye (360 and 320 measured) |
| 11 Workflow UX | pass. See headline, read the card, open the step, act, Check again: 3 clicks. Write steps: not run (the mock changes no data) |
| 12 Responsive (practice default) | pass, low L14. 320, 360, 390, 720, 760, 761, 800, 860, 1000, 1100, 1280, 1440 measured; 390 looked at in Full, Leak, Running |
| 13 | merged into the attack rows |
| 14 Product, outcome, workflow | pass. For the owner at a glance; 0 gestures to see state, 2 to act. Ideas outside the brief: a check for one repository, snooze a leak, a notice when a check fails, a shortcut for Check all now |
| Native Mac window | not run (above) |

## Attack questions A1 to A30

| # | Result | Note |
|---|---|---|
| A1 five-second | pass | "1 leak is open, 1 not confirmed", then the figures, then the columns |
| A2 can I rest | finding M2 | One not read: headline is amber, newest check is green |
| A3 anything red | pass | red only on the open leak, its step and the badge |
| A4 distant read, click in | pass | a step opens its how-to in place; a repository name opens its row |
| A5 reconcile | findings M1, M2 | all figures match their sources; the sources disagree in Thin and One not read |
| A6 lying signal | finding M2 | a green "Clear" for a check that missed a repository |
| A7 stranger explainer | pass | |
| A8 trace the logic | finding M3 | "Give read access" for a not-checked repository has no source |
| A9 first-time visitor | pass | write step is a mock answer; not run: real write |
| A10 expert in a hurry | pass, low L4 | keyboard path complete; no bulk action or shortcut |
| A11 hostile network | pass for engine off and one blocked sample; not run for slow and partial | |
| A12 10x and 0x | pass | zero repositories ("Nothing is watched yet"), 40 repositories, 12 leaks, 30 checks, 168 and 200 character names, accents |
| A13 tab away and back | does not fit | fixed mock clock |
| A14 refresh | pass | state, theme, view, repository, panel in the address; an open how-to and a running check are lost (mock) |
| A15 double click, back, deep link | pass | a double click on Check all now does not stop its own check (500 ms guard); deep links restore the view |
| A16 wrong order | pass | how-to Check again disabled while checking |
| A17 pre-mortem | findings M1, L13 | a month on, "Last check" and the newest drawn check disagree; a skipped line goes unsaid |
| A18 remove one | pass | the "Last check" line repeats the newest step of the sequence (it adds the age); keep |
| A19 cheap or expensive | pass | |
| A20 error-looking layout | low L1, L14 | a one-dot sequence with a line past it; 200 px empty at the right |
| A21 different concept | pass | a board of columns by step and a timeline: not the stat-card dashboard of earlier looks |
| A22 who calls whom | does not fit | not a system diagram |
| A23 code or AI | does not fit | no model on the page |
| A24 self-diagnosis | finding M3 | "Not checked yet" is fixed by a check, which the app runs itself |
| A25 honest to what is built | low L10 | README describes a strip that no longer exists |
| A26 two layers | does not fit | one view |
| A27 adversarial text | pass | `<img onerror>` as a name: no dialog, no image |
| A28 reduced everything | partly run | reduced motion and forced colours loaded and looked at (L8); scripts off: loading line only; print: emulated, picture not judged |
| A29 bar page | does not fit | internal tool page only |
| A30 old way | pass | how-to uses `details`; no library |

## Quick battery rows (check-library QB)

| Row | Result |
|---|---|
| QB01 layout 390, 768, 1500 | pass; 390 and 1440 on 108 pages each, 760 and 1100 on 108 each |
| QB02 numbers equal source | pass with M1, M2 (table above, by hand) |
| QB03 to QB06 | not run: no script or no pick hook for this page |
| QB07 to QB12 taste | judged from pictures: pass |
| QB13 title visible | pass |
| QB14 fact once | pass; the last check is said in the sequence and in one line below it (A18) |
| QB15, QB16 | not run (no probe for this layout) |
| QB17 design match | not run: no exemplar given |

## P3 Judge

0 blocker, 0 high, 3 medium, 14 low. The three mediums are each a printed claim a source on the same screen contradicts (M1, M2) or no source supports (M3). The judge kept M2 at medium, not low, because the fault is in the one part the owner asked to read as a history, and it draws a missed repository as clear.

## P4 Skeptic

- M1: tried to drop it to low as a sample fault (the printed words are each true to their sample, as Roster run 22 ruled for a hover-only claim). Kept at medium: here the contradiction is printed on screen (a completeness word "All" and a "Last check" time), not hidden in hover text, and a reader at 4:30 AM Dec 20 cannot reconcile it.
- M2: tried to read it as honest to the contract (the run's outcome is `clear`). Kept at medium: the headline of the same screen, the board and the report all say a repository was not read; the sequence is the only place that says clear without a limit. If the owner reads "Clear" as the engine's own word, it goes to low.
- M3: tried to read "Give read access" as a fair first step for any repository the engine has not read. Kept at medium: the contract gives it only for an unreadable one; a never-checked repository needs a check, and Repositories (the other view) gives it nothing, so the app tells two stories.
- Dropped as not findings: the tally of "finds" against "leaks found" counting different things (each is labelled; folded into L2); the window moving below the panel at 1100 with the menu open (taste in the mock); the five-column wrap of the sequence in Running (it still reads as one sequence; the second row has its own connector, taste).
- L3 reproduced by measure (box 223 to 493 by 319 to 431 over the card at 223 to 485 by 327 to 390); L6 reproduced by reversing the order of `open_leaks` in the browser only; L1's connector length read from `style.css:71` and the picture.

## What works, keep

Headline with the confirmed and not-confirmed split mirrored in the board, the menu bar badge and the panel; one column for each step that clears a leak, with the leak's kind and age on its card; shape plus word on every outcome; unknown never drawn as zero or clear; one count of the checks with its unit and denominator; the page limit printed under the sequence; one primary action with focus kept; a short how-to opened in place with Escape returning focus; every name escaped; no overflow from 320 to 1440 with 40 repositories, 30 checks or 12 leaks.

## Same layout in another direction or an earlier round

Not run: no three-way comparison in this run. Queue shares only `shared/` and the contract; its board and timeline copy nothing from Ledger or Grid on sight.

## Run table

| Phase / lane | Result | Shown by |
|---|---|---|
| P0 intake and job | pass; job written first from the owner's words | above |
| P1 capture (216 pages, menu panel, 12 widths) | pass; 0 errors except the favicon 404 | `/tmp/q2/sweep.log`, `flows.log` |
| P2 lane 1 Taste | pass, L1, L14 | `s-full-home-1440-light.png` |
| P2 lane 2 Information and data truth | finding M1, M2, M3 | `s-thin-home-1440-light.png`, `s-unread-home-1440-light.png`, `s-full-repos-1440-light.png` |
| P2 lane 3 States | pass, L7 | `flows.log` |
| P2 lane 4 Interaction | pass, L3, L4 | `f-howto.png` |
| P2 lane 5 Motion | pass | `misc.log` |
| P2 lane 6 Design-system drift | pass | `style.css`, `base.css` |
| P2 lane 7 Copy | pass, L2, L11 | pictures |
| P2 lane 8, 9 | does not fit | |
| P2 lane 10 Access and performance | pass, L4, L8 | `sweep.log`, `plant.mjs`, `m-forced.png` |
| P2 lane 11 Workflow UX | pass | `flows.log` |
| P2 lane 12 Responsive | pass, L14 | `flows.log`, `m-320.png`, `s-*-390-*.png` |
| P2 lane 14 Product | pass | |
| P2 native Mac window | not run: no built window, no runbook lane | above |
| P3 judge | 0 blocker, 0 high, 3 medium, 14 low | above |
| P4 skeptic | done | above |
| P5 improve | not run: an audit files, it does not fix | |
| P6 verify | does not fit (no build in this run) | |
| P7 report | this file | |
| A1 to A30 | see the attack table; 7 do not fit | above |

Unanswered: 0 lane rows and 0 attack rows left blank. Not answerable from this page: how many of all 12 checks found something (no sample field). Not run, with reason: native Mac window lane (no built window, no runbook lane); QB03 to QB06, QB15, QB16, QB17; A11 slow and partial network; A13; real screen reader; 400 percent zoom by eye; print picture judged by eye.

## Summary table

| Severity | Count |
|---|---|
| Blocker | 0 |
| High | 0 |
| Medium | 3 |
| Low | 14 |
| Unanswered | 0 |

| Id | Severity | File and line | One line |
|---|---|---|---|
| M1 | medium | docs/look/queue/view.mjs:59-60, :69-74 | Thin: "All 1 check" (Dec 19) against "Last check 1 h 27 min ago" (Dec 20 report) |
| M2 | medium | docs/look/queue/view.mjs:51-58 | One not read: newest check drawn green "Clear, 0 finds" though its report missed a repository |
| M3 | medium | docs/look/queue/view.mjs:9, :41, :99 | Not-checked repository put under "Give read access"; Repositories gives it nothing |
| L1 | low | docs/look/queue/style.css:71; view.mjs:59-60 | labelled timeline not a graph; connector past the newest dot; Leak: one dot of 3, runs sample says 1 |
| L2 | low | docs/look/queue/style.css:9; view.mjs:64-67 | the three named figures are 13 px; "finds" and "leaks found" in three forms |
| L3 | low | docs/look/shared/base.css:96 | how-to box covers the card it explains |
| L4 | low | docs/look/queue/view.mjs:55-57 | check steps are tab stops with no action; scope only in hover |
| L5 | low | docs/look/queue/view.mjs:93-103 | Repositories: read-access sentence not a control; not-checked row bare; api row unlabelled |
| L6 | low | docs/look/queue/view.mjs:135-139 | panel: no step in One not read; unconfirmed leak a plain bullet; "Do next" takes the first open leak |
| L7 | low | docs/look/queue/view.mjs:50 | Check all now draws no step in the sequence |
| L8 | low | docs/look/queue/style.css:72 | forced colours: dots lose their fill |
| L9 | low | docs/look/queue/index.html | favicon 404 |
| L10 | low | docs/look/README.md:8, :33; docs/look/design-review.json | README row describes the removed strip; record says no run |
| L11 | low | docs/look/queue/view.mjs:56 | stopped check reads "Not checked yet" |
| L12 | low | contract/samples/status/leak-open.json | "open 10 min" beside "found 87 min ago" (sample fault) |
| L13 | low | contract/samples/status/full.json | `skipped_lines: 1` not told |
| L14 | low | docs/look/queue/style.css:3 | 880 px column in a 1080 px window; at 390 the sequence is below the fold |

Does the page show a claim its samples contradict? Yes, in two states, each caused by samples that disagree with themselves or with the run's outcome: Thin (M1) and One not read (M2); and one instruction no sample supports in Full and Running (M3). Leak, All clear, Empty, No record, Engine off, Full otherwise: no.

Gate: FAIL (0 blocker, 0 high, 3 medium open; 14 low)
