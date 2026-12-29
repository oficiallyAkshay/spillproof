Gate: FAIL (7 medium open)

# Roster, design review run 9

Report: Roster direction of the Spillproof look (`docs/look/roster/index.html` with `docs/look/shared`), FULL run P0 to P7 by one independent reviewer, finished 4:30 PM ET, December 29, 2026. Read only: no file under `docs/look` or `test` was changed. Pictures and probe output are in `.review/roster-run9/` (not committed).

Method: one headless Chromium through the design runbook's guarded opener in lab mode (local static server, local address only), one page at a time, closed at the end. Matrix: 9 states x 3 views + menu panel x 1280 and 390 wide x light and dark = 144 pictures, each with a DOM probe (page overflow, elements past the edge, text contrast, text under 12 px, targets under 24 px). Flows, edge cases and the skeptic re-runs are separate scripts. `node --test test/look.test.mjs`: 14 of 14 pass.

Deviations from the runbook, said once: the lanes, the judge and the skeptic ran in this one session, not as separate helpers with separate prompts; the cheap decision lane was not called (0 calls, every determination is own judgment); the accessibility engine (axe-core) is not installed here, so contrast and target size come from this run's own DOM probe; no after prototype was built because the brief allows exactly one written file.

## Job (P0)

Job of the page: tell the owner of the repositories, at a glance, whether anything leaks now, what the next step is for each open leak, and what Spillproof watched and checked. Source: `docs/look/README.md` (Roster: "the repositories are the spine") and the brief's list of what the app must show. Surface: dashboard or status page and tool page (a Mac app window, its menu bar panel). Who: the developer who owns the repositories, between pushes.

## Opinion (at most 5 lines)

1. The words, numbers and next steps are right; the chart is the weak part. Name what the bars count, and draw no chart when there are fewer than three checks.
2. Say "older checks not loaded" once. Today it is a sentence and also the biggest shape on the chart.
3. Put a limit on the menu panel and on the phone list, so a person with 50 repositories still reaches Check all now and the inspector.
4. Two keyboard and phone faults stop a person from acting: the how-to runs off the phone screen, and Escape in the menu panel loses the focus.

## The four reasons for turning down earlier looks

| Reason | Verdict | Evidence |
|---|---|---|
| Design for the person who reads it (the first thing read is clear) | Partly met. The answer is in the toolbar ("2 open" with a triangle) and in "Open now" within the first screen at both widths. But the first block in reading order (top left on a desktop, the top on a phone) is the history chart, and its numbers do not say what they count (M3). | `full-home-1280-light.png`, `full-home-390-dark.png` |
| Information design | Partly met. One source per number, the range is said once, and every number matches its sample. Against it: the chart has no visible measure or legend (M3), one phrase is repeated on five Rules rows (L5), and the count of checks that found something is not a figure (L10). | `matrix.json`, `skeptic.json` S3 |
| Data visualization (marks sized by meaning, no near-empty plots, unknowns not sized like data) | Not met. A chart of one check fills 554 px in Thin and Leak open (M4). The "not loaded" slot is about 11 times the area of the biggest data bar (M5). Stopped and failed checks are a 12 px box in the bar channel (L9). | `skeptic.json` S4, S5; `thin-home-1280-light.png`, `leak-home-1280-dark.png` |
| Actionability (each open leak shows its next step) | Met at 1280 and in the menu panel: each open leak names its step on Home, in the inspector and in the panel, with a how-to and Check again. Not met on a phone in the Repositories inspector, where the how-to text runs off the screen (M1). | `flow-howto-1280.png`, `flow-howto-390-full-repos.png` |

## What the app must show

| Must show | Where | Result |
|---|---|---|
| What Spillproof watches | Rules view (7 checks in plain words, private list in use or not); Repositories watched on Home | pass |
| How many checks ran | Home "Checks 12" for Dec 13 to Dec 20; "6 of 12 checks on record" | pass |
| How many found something | Home "Leaks found 5" and by kind; the checks with finds show only as red bars of the 6 loaded checks | partly (L10) |
| How many repositories | Home "Repositories watched 5"; Repositories header count | pass |
| State of each leak | Open now: repository, kind, age, next step; inspector; menu panel | pass |
| Home with history | Chart of checks by day plus the All checks table | pass, with M3, M4, M5 |
| Repository view | List with State, Checked, Finds and an inspector | pass, with M1, M7 |
| Rules view | Table of checks and Found counts | pass, with L5, L6 |

## Data truth (lane 2 and A5): numbers re-derived from `contract/samples`

| Number on the page | Page | Sample | Result |
|---|---|---|---|
| Repositories watched (Full) | 5 | repositories/full totals.repositories 5 | match |
| Checks, Repository checks, Leaks found (Full) | 12, 56, 5 | status/full totals 12, 56, 5 | match |
| By kind (Full) | Key or token 3, File to keep private 2 | status/full by_kind 3, 2 | match |
| Coverage note (Full) | 6 of 12 checks on record | runs/full page size 6, total 12 | match |
| Open leak ages (Full) | 1 d, 2 h | age_ms 93,600,000 and 7,200,000 | match |
| Last check (Full) | 1 h 30 min ago, 5 of 5 checked, 1 not readable, 2 found | generated 09:30Z, started 08:00Z; report/full 5, 5, 1, 2 | match |
| Toolbar pill and menu badge (Full) | 2 open, 2 | totals.open_now 2 | match |
| Running progress (Check runs) | Checking 0 of 5 | report/no-record 0 of 5 | match |
| Rules Found (Full) | 3 and 2, others "None in the repositories read" | status/full by_kind | match |

Sample notes, not faults of the page (the page draws each sample as it is): the two faults the README lists were seen as described (sample-site open and unreadable; sample-kit counted as checked). Three more disagreements are not in the README list: status/all-clear counts 9 checks while runs/all-clear holds 2 (page.total 2); status/leak-open counts 3 checks while runs/leak-open holds 1; report/no-record (the running check, run-00000006) starts at 08:00Z while the same run in runs/full starts at 09:00Z. So Home in All clear shows "Checks 9" beside a chart of 2 checks with no coverage note.

## Findings

Severity scale: blocker, high, medium, low. No finding is high: none is a wrong number, a lost state or an answer below the fold. Phone findings are practice defaults. Each medium finding was re-run twice on a fresh browser (P4) and reproduced both times.

### Medium

**M1. On a phone the how-to of the inspector runs off the screen.** Lane 12, 14, rule F6 and F13 (no content past the edge), actionability. Repositories view, 390 wide, Full, Leak open and Check runs, both themes. Current: the how-to box opens at x 211 to 481 in a 390 px window (Leak open: 213 to 483); the end of each line and the right side of the box are cut, so the next step cannot be read. The 760 px rule aligns the box to the left of its button, but the button sits at the right of its row. Probe: open `?state=full&view=repos` at 390, click `.insp details.step summary`, read `getBoundingClientRect().right` of `details.step[open] .howto-box`; expect 481 against 390. Evidence: `flow-howto-390-full-repos.png`, `skeptic-S1-full.png`, `skeptic.json` S1. Fix: on a narrow window put the how-to under its row at full row width (or use the anchor position with a fallback that flips into view), and test both the Home and the inspector placement.

**M2. Escape in the menu panel loses the keyboard place.** Lane 4 and 10, rule F4 (focus goes back to the control that opened a panel), WCAG 2.4.3. 1280 wide, any state. Current: with the focus on a row of the panel, Escape closes the panel and the redraw looks for the same `data-repo` in the page: for sample-api the focus lands on the sample-api link in the window, for sample-lib (not on Home) and on the Rules view it falls to the page body. Probe: focus the menu bar item, Enter, focus `.popover .mp-row[data-repo="sample-lib"]`, Escape, read `document.activeElement`; expect BODY. Evidence: `flows.json` menu.afterEsc, `skeptic.json` S2 (3 cases, twice each). Fix: when the panel closes by Escape, or by a click outside it, put the focus on the menu bar item `[data-menu]`.

**M3. The chart does not say what its bars and numbers count.** Lane 2, rule WP8 (a number on the page names what it counts), information design. Home, every state with checks. Current: the visible text of the Checks column is "Checks, 6 of 12 checks on record, 0, Dec 16, ..., 2, Dec 20, All checks": no word says the height and the number are leaks found, and the four marks under the bars (check, square, cross, triangle) have no legend. Only the tooltip and the screen reader label say it. Probe: `document.querySelector('.colL').innerText` before "All checks" contains no "leak", "found" or "finds"; expect false. Evidence: `skeptic.json` S3, `full-home-1280-light.png`. Fix: title the chart "Leaks found in each check" and add a one-line key for the four end marks (Clear, Stopped, Failed, Leaks found), or put the outcome word under each bar.

**M4. A near-empty chart is drawn when there are one or two checks.** Lane 1 and 2, the owner's data visualization reason (no near-empty plots), rule F2. Home, Thin, Leak open, All clear. Current: one check (Thin: one bar of 0; Leak open: one bar of 1) or two checks of 0 (All clear) fill a 554 x 133 px strip; most of it is an idle slot and blank day slots. Probe: on `?state=thin`, count `.dbars li` and read the `.strip` width; expect 1 and 554. Evidence: `skeptic.json` S4, `thin-home-1280-light.png`, `leak-home-1280-dark.png`, `clear-home-390-light.png`. Fix: below three checks, show one sentence or the table row ("One check, Dec 19, nothing found") in place of the chart.

**M5. The "not loaded" slot is the biggest mark on the chart.** Lane 1 and 2, the owner's reason (unknowns not sized like data), A18 (said twice). Home, Full and Check runs. Current: the hatched "Dec 13 to Dec 15 not loaded" slot is 27 percent of the chart width at 1280 and 43 percent at 390, about 21,700 px squared against 2,006 for the tallest data bar. The sentence above the chart already says "6 of 12 checks on record. Older ones are not loaded." Probe: area of `.ds.older` against the largest `.sb`; expect 21,717 and 2,006 at 1280. Evidence: `skeptic.json` S5, `full-home-1280-light.png`, `full-home-390-dark.png`. Fix: drop the hatched slot and keep the sentence, or make it a narrow edge mark with "6 older" as text, never wider than one day slot.

**M6. With many repositories the menu panel grows past the screen.** Lane 12 and A12 (10x data), rule F6 (a panel keeps its action reachable). Menu panel, Full with 51 repositories (forced by a local route, read only). Current: the panel lists every repository and has no height limit: it is 2,018 px tall and Check all now sits at y 2,046 at 1280 (2,133 at 390) in an 860 px window. A real menu bar panel cannot be taller than the screen. Probe: route `repositories/full.json` to 51 repositories, open `?state=full&menu=1`, read the `.popover` height and the top of its Check all now; expect 2,018 and 2,046. Evidence: `skeptic-S6-1280.png`, `skeptic.json` S6. Fix: in the panel show only repositories that need a look (leak open, cannot read, not checked) plus a count of the clear ones, or give the list a height limit with its own scroll, and keep Check all now pinned.

**M7. On a phone, choosing a repository in a long list shows no change.** Lane 12 and 4, rule F13 (a list-with-detail pane becomes a full screen or moves into view on a phone). Repositories view, 390 wide, 51 repositories (forced). Current: choosing repo-3 moves the selection, but the inspector heading is at y 2,567 in an 844 px window and the page does not scroll to it. With the 5 sample repositories it is at y 589 and visible. Probe: route 51 repositories, click `[data-repo="repo-3"]` at 390, read `.insp h1` top; expect 2,567. Evidence: `skeptic-S7.png`, `skeptic.json` S7. Fix: on a narrow window, scroll the inspector into view after a choice (or open it as a full screen with a way back).

### Low

| Id | Finding | Probe and evidence | Fix |
|---|---|---|---|
| L1 | The idle day label ("Dec 13 to Dec 18") is 100 px wide in a 96 px slot and runs into the dashed divider (Thin, Leak open, All clear). Rule F6. | `.ds.idle .dl` scrollWidth 100 against 96; `skeptic.json` S4, `thin-home-1280-light.png` | Let the label wrap, or let the idle slot grow to its label |
| L2 | On Home at 1280 the how-to box is squeezed to the width of its button (157 px) and covers the next leak row. Rule F4. | open the first `.colR details.step`; box 720 to 877; `flow-howto-1280.png` | Give the box its own width (about 270 px) with a right-edge limit |
| L3 | On a phone the Tab order (Home, Repositories, Rules, then Check all now) is the reverse of what is seen (Check all now above the views). WCAG 2.4.3, practice default. | `flows.json` tab-390 | Keep the DOM order the same as the visual order on a phone |
| L4 | In Check runs, a day with two checks makes the focusable bars 15 px wide at 390 and 23 px at 1280. Target size 24 px, practice default. | `matrix.json` running-home-390-light taps | Give each bar a minimum 24 px hit area |
| L5 | Rules repeats "None in the repositories read" on 5 of 7 rows, and the Found column does not say its window (Dec 13 to Dec 20). A18, rule F2.16. | `full-rules-1280-dark.png` | Say the caveat and the range once above the table; cells say "None" |
| L6 | Empty state: Rules says "None found" on every check while nothing is watched and no check ran. A6. | `empty-rules-1280-light.png` | With 0 checks in the range, leave Found blank and say "No checks yet" once |
| L7 | Type is set in px: with the root font at 200 percent, text stays 13 px (320 wide). Rule F10, practice default. Browser zoom still works. | `flows.json` zoom-home, `zoom-320-200-home.png` | Set type in rem |
| L8 | Home in Empty, No record and Engine off has no page heading (no h1), while the other views have one. Rule F10. | `matrix.json` h1 of empty-home, norecord-home, offline-home | Keep the hidden "Home" h1 in every Home state |
| L9 | Stopped and failed checks are a 12 px dashed box in the bar channel, at the height of a small value (a 1 is 30 px). The owner's reason: unknowns not sized like data. | `full-home-1280-light.png` Dec 17, Dec 18 | Put the end mark on the baseline with no box, or a word ("Stopped") |
| L10 | The number of checks that found something is not a figure; only the red bars of the 6 loaded checks show it. The contract has no field for the whole range. | `full-home-1280-light.png` | Ask for the field in the contract, or say "1 of the 6 loaded checks found leaks" |
| L11 | Home at 1280: the left column ends at about y 400 while the right column runs to about y 715, a blank block under the chart. A20. | `full-home-1280-light.png` | Fixed with M4 and M5, or move the facts under the chart |
| L12 | Forced colours: the repository names (buttons) lose any control look and the window frame disappears. A28. | `a28-forced-colors.png` | Underline the name links in forced colours; give the window a 1 px CanvasText border |
| L13 | Hand check against Apple's guidelines: the toolbar holds a filled blue button and a tinted pill (guidance: reduce tinted controls in toolbars), and the title bar has no window title. | `full-home-1280-light.png` | Use a plain toolbar button for Check all now or keep one tint only; show the view title |
| L14 | The README says Roster has "a sidebar and a page for each repository"; the page has a segmented control and a list with an inspector. A25. | `docs/look/README.md`, `full-repos-1280-dark.png` | Make the README say what is drawn |
| L15 | Engine off, Repositories: "Engine not running" twice (toolbar pill and heading) above the banner. A18. | `offline-repos-1280-light.png` | Drop the heading or the pill words in this state |

Demoted by the skeptic: a 200-character name with no break makes the menu panel 1,307 px wide on a phone, but a 100-character name (the longest a code host allows) fits (`skeptic.json` S6 sw 390). Not filed.

What works, keep: every open leak names its next step in plain words with a short how-to and Check again; unknown values read "Unknown" or the reason, never zero (test passes); the state is said by shape and word, not by colour alone (triangle, check, diamond, ring); Check all now and Stop keep the focus in place, and a double click does not stop the check; a failed read says so in one sentence with Try again and draws nothing it cannot read; reduced motion stops the only motion; markup in a repository name is shown as text.

## Run table

Evidence files are in `.review/roster-run9/`.

### Phases

| Phase | Result | Evidence |
|---|---|---|
| P0 Intake | pass: surface, job with source, who, can I rest (yes: pill and Open now in the first view), page list (3 views, menu panel, 9 states) | this report, Job |
| P1 Capture | pass: 144 pictures, DOM probe per picture, flows, edge cases, accessibility tree | `matrix.json`, `flows.json`, 144 `<state>-<view>-<width>-<theme>.png` |
| P2 Lanes | pass (ran; results per lane below) | below |
| P3 Judge | pass, with deviation: same session, not a separate prompt; findings counted per level: VISUAL 5, UI 11, UX 4, WORKFLOW 0, PRODUCT 2 (L10, L14) | this report |
| P4 Skeptic | pass: 7 medium findings re-run twice each on a fresh browser, all reproduced; 1 demoted | `skeptic.json`, `skeptic-*.png` |
| P5 Improve | three directions below; prototype not run: the brief allows one written file and no edit under docs/look | this report |
| P6 Verify | not applicable: no fix was made in this run | none |
| P7 Report | pass | this file |

### Lanes

| Lane | Result | Evidence |
|---|---|---|
| 1 Taste and defaults | finding: M4, M5, L11 | `full-home-1280-light.png` |
| 2 Information and data truth | finding: M3, L5, L10; every number re-derived matches its sample (table above) | `matrix.json`, look test 14 of 14 |
| 3 States | pass: 9 of 9 states reached in 3 views, plus check running, stopped, failed read, slow read; tab-away not reachable (fixed samples); L6, L8 are small | `matrix.json`, `flow-failed-read.png`, `flow-slow-read.png` |
| 4 Interaction | finding: M2, M7, L2 | `flows.json`, `skeptic.json` |
| 5 Motion and delight | pass: one motion (the running ring), stops under reduced motion (animation none) | `flows.json` motionOff |
| 6 Design-system drift | pass: no colour outside the shared tokens in Roster; note: 9 radius values (3 to 12 px and 999) across the shared and Roster sheets | source census |
| 7 Copy | pass: sentence case, plain words, 12-hour times, zone said once in the All checks table; L15 | `matrix.json` text |
| 8 Landing narrative | does not fit: not a landing page | none |
| 9 3D and canvas | does not fit: no canvas or 3D | none |
| 10 Access and performance | finding: M2, L3, L4, L7, L8, L12. Contrast probe (own script): 0 text under 4.5 to 1 in 144 pictures; text under 12 px: 0; console errors: 0 outside the forced failures. Accessibility engine: not run (axe-core not installed). Accessibility-tree check: run (headings, landmarks, names in order); limits: no live-region announcements, no VoiceOver speech | `matrix.json`, `flows.json` aria |
| 11 Workflow UX | pass: next step per leak, one click from a repository name to its inspector, Check again inside each how-to; A24 answered here | `flow-howto-1280.png` |
| 12 Responsive (practice defaults) | finding: M1, M6, M7, L3; no page overflow at 390 or at 320 with 200 percent root font | `matrix.json`, `zoom-320-200-*.png` |
| 14 Product walk (read only) | pass, with M1 and M7: answers below | below |
| Native Mac window | not run: the design runbook has no lane for a native Mac window; checked by hand against Apple's Human Interface Guidelines (windows, toolbars, sidebars, menu bar extras): no bottom bar, no custom overflow menu, the menu bar item is a one-colour shape with a count; L13 from that check | `full-home-1280-light.png`, `flow-menu-390.png` |

Lane 14 answers: (a) outcome: no secret or private file stays public; for the repository owner. (b) success: time from a leak to its step done; the page shows the age of each open leak, so it can be read. (c) walk per open leak at 1280: 1 click to the how-to, 1 click on Check again, 0 waits on the sample; 2 decisions (which leak, which step). (d) outside ideas: copy the fix command, snooze a leak with a reason, a notification when a new leak opens, a confirmation when Check again clears it, open the file at the found line. (e) the system could decide itself: run Check again after the push that fixes a leak (limit: never rewrite history or replace a secret by itself). (f) edge cases: empty, one, many (M6, M7), very long names (demoted), failures and slow reads (pass). (g) state machine: idle, running, stopped, failed read; Stop takes the place of Check all now and back, without animation (fine). (h) delight: none, and none needed. (i) every datum has an actor: the owner; nothing on the page is fixed by a bot.

### Attack questions

| Question | Result | Evidence |
|---|---|---|
| A1 Five-second test | pass: top third shows the views, "2 open" and Check all now | `full-home-1280-light.png` |
| A2 Can I rest | pass: pill and Open now in the first view at both widths | `full-home-390-dark.png` |
| A3 Is anything red | pass: Open now and Needs a look in one column | `full-home-1280-light.png` |
| A4 Distant read, then click in | pass: pill readable; repository name opens its inspector in one click (chart bars open nothing; noted in M3) | `flows.json` enterRepo |
| A5 Reconcile | pass for the page (answered in lane 2); sample disagreements noted | data truth table |
| A6 Lying signal | finding: L6 | `empty-rules-1280-light.png` |
| A7 Stranger explainer | finding: M3 | `skeptic.json` S3 |
| A8 Trace the logic | pass: Last check line and "Checking 0 of 5" | `flow-check-1280.png` |
| A9 First-time visitor | finding: M1 on a phone; pass at 1280 | `flow-howto-390-full-repos.png` |
| A10 Expert in a hurry | finding: M2, L3; every control reachable by Tab | `flows.json` tab-1280, tab-390 |
| A11 Hostile network | pass: failed read says so with Try again and recovers; slow read says "Reading the contract samples"; Engine off has its own sentence | `flow-failed-read.png`, `flow-slow-read.png` |
| A12 10x and 0x | finding: M6, M7; 0x (Empty) pass | `skeptic-S6-1280.png`, `skeptic-S7.png` |
| A13 Tab away and back | not run: the samples are fixed and every age counts from the sample time, so a clock jump changes nothing | none |
| A14 Refresh | pass: state, theme, view and repository are in the address and come back on reload; a check started by the button ends on reload, as a sample-only action should | `flows.json` deep |
| A15 Double click, back, deep link | pass: double click keeps the check running; back leaves the window (views replace the address, no dead state); a deep link restores view, repository and theme | `flows.json` dbl, back, deep |
| A16 Wrong order | pass: Stop shows only while a check runs; Check again in a how-to is disabled while a check runs | `flows.json` check-stop |
| A17 Pre-mortem | finding: L6 (an empty install reads "None found" on every rule) | `empty-rules-1280-light.png` |
| A18 Remove one | finding: M5, L5, L15 | as cited |
| A19 Cheap or expensive | pass: no cheap edge or type seen | `full-repos-1280-dark.png` |
| A20 Error-looking layout | finding: L1, L11 | `thin-home-1280-light.png` |
| A21 Different concept | pass (answered in lane 14 (d)): the list-and-inspector idea differs from a time-first or grid-first page | lane 14 |
| A22 Who calls whom | does not fit: no system diagram on the page | none |
| A23 Code or AI | does not fit: no model in the product; every number comes from the engine's samples | none |
| A24 Self-diagnosis | pass (answered in lane 11): "Check all now includes it" for a repository not checked; read access needs a person | `full-home-1280-light.png` |
| A25 Honest to what is built | finding: L14; Check all now and Stop show only sample answers, which the README says | README |
| A26 Two layers, one language | does not fit: no 3D view | none |
| A27 Adversarial text | pass: markup in a repository name shows as text, no element made, no script ran | `flows.json` a12 pwned false |
| A28 Reduced everything | finding: L12 (forced colours); reduced motion pass; print captured (`a28-print.png`), not judged: an app window has no print use; scripts off does not fit: an app, not a static page | `a28-forced-colors.png` |
| A29 Bar page test | does not fit: not a tool page of the owner's internal suite | none |
| A30 Old way | finding: the how-to boxes are placed by hand with absolute offsets per container, the cause of M1 and L2; CSS anchor positioning with a fallback does this alone | M1, L2 |

## P5: three directions in text

1. Keep him fast: Home opens on "Open now" as a list of steps, each with its how-to inline; history goes behind "All checks". Moves: 0 scrolls to the first step on a phone, M3 to M5 go away with the chart. Cost: history is one click away.
2. Let the system decide: after a push that removes a leak, the app runs the check by itself and marks the leak closed; the menu panel shows only what needs a person. Moves: one click less per leak, M6 solved by design. Cost: an engine change, out of this look.
3. Make it calm: one sentence on top ("2 leaks open in 1 repository, 1 repository cannot be read"), the chart only from three checks up, titled and keyed. Moves: M3, M4, M5 fixed, nothing new to learn. Cost: smallest.

Recommended: 3, because it fixes the three chart findings with the least change and keeps the list and inspector idea. Not built here.

## Coverage

| Finding | Outcome | Reason or next step |
|---|---|---|
| M1 to M7 | NEEDS OWNER | open; a builder fixes them in a new change; this review edits nothing |
| L1 to L15 | NEEDS OWNER | open, low; L10 needs a contract field and L14 is a README line |

Census: controls found 30 by Tab at 1280 on Home (12 sample switches, the menu bar item, 3 views, Check all now, 5 chart bars, All checks, 4 repository links and 3 step buttons in the right column); surfaces opened: menu panel, every how-to on Home and in the inspector, All checks table, Stop, Try again; surfaces not reachable: none.

COUNTS blocker=0 high=0 medium=7 low=15 unanswered=0
