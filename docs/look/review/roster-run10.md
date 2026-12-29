Gate: FAIL (3 medium open)

# Roster, design review run 10

Report: Roster direction of the Spillproof look (`docs/look/roster/index.html` with `docs/look/shared`), FULL run P0 to P7 by one independent reviewer, after the round 10 changes (commit 002b86f). Finished 4:40 PM ET, December 29, 2026. Read only: no file under `docs/look` or `test` was changed except this report. Pictures and probe output are in `.review/roster-run10/` (not committed).

Method: one headless Chromium through the design runbook's guarded opener in lab mode (local static server on port 8702, local address only), one page at a time, closed at the end. Matrix: 9 states (the 8 of the brief plus Engine off) x 3 views + menu panel x 1280 and 390 wide x light and dark = 144 pictures, each with a DOM probe (page overflow, elements past the edge, text contrast, text under 12 px, targets under 24 px, h1). Flows, edge cases and the skeptic re-runs are separate scripts. `node --test test/look.test.mjs`: 14 of 14 pass.

Deviations, said once: the lanes, the judge and the skeptic ran in this one session, not as separate helpers; the cheap decision lane was not called (0 calls, every determination is own judgment); axe-core is not installed here, so contrast and target size come from this run's own DOM probe; no after prototype was built because the brief allows one written file.

## Job (P0)

Job of the page: tell the owner of the repositories, at a glance, whether a leak is open now and what to do next for each open leak, and what Spillproof watched and checked. Source: `docs/look/README.md` (Roster: "the repositories are the spine") and the brief's list of what the app must show. Surface: dashboard or status page and tool page (a Mac app window and its menu bar panel). Who: the developer who owns the repositories, between pushes.

## Opinion (at most 5 lines)

1. Round 10 fixed the action faults: the phone how-to, Escape in the panel, the long panel and the long phone list all work now.
2. The chart is still the weak part. The legend now says what the bars count, but a one-check chart is still drawn, and the "not loaded" slot became a tall strip of sideways 11 px text that is still bigger than any data bar.
3. A new count fault: Full says "6 of 12 checks on record" next to 5 drawn checks.
4. Below three checks, say one sentence and draw no chart; drop the hatched slot; count what is drawn.

## Run 9 findings: status after round 10

| Run 9 finding | Status | Evidence |
|---|---|---|
| M1 phone how-to off the screen (inspector) | fixed: box 148 to 368 (Full), 169 to 368 (Leak open), 148 to 368 (Check runs) in a 390 window | `flows.json` M1-insp-*, `flow-howto-390-full-repos.png` |
| M2 Escape in the menu panel loses focus | fixed for Escape: focus goes to the menu bar item in Home, Rules and Repositories. A click outside the panel still does not close it (new N4) | `flows.json` M2-esc-*, M2-click-outside-closes |
| M3 the chart does not say what it counts | fixed in part: a legend says height and number are leaks found. It names 3 of the 5 end marks; the triangle (leaks found) and the running ring are not named (new N2) | `full-home-1280-light.png`, `flows.json` chart-full |
| M4 near-empty chart for one or two checks | not fixed: the strip is narrower (360 x 133 px, was 554 x 133) but one bar of 0 (68 px squared) is still a chart in Thin; Leak open and All clear the same. Open as R1 | `skeptic.json`, `skeptic-thin-1280-p1.png` |
| M5 the "not loaded" slot is the biggest mark | not fixed, changed shape: now 28 x 208 px (5,835 px squared), 2.9 times the biggest data bar (2,006), and its sideways label makes the chart 208 px tall for a 112 px bar zone. Open as R2 | `skeptic.json`, `full-home-1280-light.png`, `full-home-390-dark.png` |
| M6 menu panel taller than the screen with many repositories | fixed: panel 560 px tall, Check all now at y 589 to 619 (1280) and 675 to 705 (390). The pinned band has its own colour (new N3) | `flows.json` M6-menu51-*, `flow-menu51-390.png` |
| M7 phone: choosing in a long list shows no change | fixed: inspector heading at y 487 in an 844 window after a click and after Enter; focus stays on the chosen name | `flows.json` M7-select-390, M7-select-390-keyboard |
| L1 idle day label wider than its slot | open: 100 px label in a 96 px slot, runs into the divider (Thin, Leak open, All clear) | `flows.json` chart-thin idle, `leak-home-390-light.png` |
| L2 Home how-to squeezed to its button | open: 157 px wide at 1280 and at 390 | `flows.json` L2-home-1280, M1-home-390 |
| L3 phone Tab order against the seen order | open: Tab goes Home, Repositories, Rules, Check all now; on a phone Check all now is drawn above the views | `flows.json` tab-390, `full-home-390-dark.png` |
| L4 chart bars under 24 px | fixed: bars 34 px (1280), 34 and 27 px (390) | `flows.json` L4-bars-* |
| L5 "None in the repositories read" on 5 rows | open | `flows.json` rules-full |
| L6 empty Rules says "None found" | open | `flows.json` rules-empty |
| L7 type in px | open: legend stays 13 px with the root font at 200 percent | `flows.json` rootfont200 |
| L8 Home with no h1 in Empty, No record, Engine off | open | `matrix.json` noH1 |
| L9 stopped and failed drawn as a 12 px box in the bar channel | open | `full-home-1280-light.png` Dec 17, Dec 18 |
| L10 number of checks that found something is no figure | open (needs a contract field) | `full-home-1280-light.png` |
| L11 blank block under the chart at 1280 | open, smaller (the taller chart fills part of it) | `full-home-1280-light.png` |
| L12 forced colours: names lose the link look, the window frame goes | open | `a28-forced-colors.png` |
| L13 toolbar: filled button plus tinted pill, no window title | open | `full-home-1280-light.png` |
| L14 README says "a sidebar and a page for each repository" | open | `docs/look/README.md` |
| L15 Engine off, Repositories: "Engine not running" twice | open | `matrix.json` offline-repos-1280-light |

## The four reasons for turning down earlier looks

| Reason | Verdict | Evidence |
|---|---|---|
| Taste and craft (the design runbook) | Partly met. Calm type, one accent, shapes plus words for state, no overflow at 390 or 1280 in 144 pictures. Against it: sideways 11 px text in the chart (R2), a pinned band of another colour in the dark menu panel (N3), labels that run into dividers (L1) | `full-home-1280-light.png`, `full-menu-1280-dark.png` |
| Information design | Partly met. Every number matches its sample and the legend now names the measure. Against it: "6 of 12 checks on record" beside 5 drawn checks (R3), the legend misses two marks (N2), one caveat said five times on Rules (L5) | `skeptic.json`, `flows.json` chart-full |
| Data visualization | Not met. A one-check plot is still drawn (R1); the unknown slot is still the largest mark and stretches the chart (R2); unknown checks still sit in the bar channel (L9) | `skeptic-thin-1280-p1.png`, `full-home-390-dark.png` |
| Actionability | Met. Each open leak names its step on Home, in the inspector and in the menu panel, with a how-to and Check again; the how-to now stays on a phone screen; Check all now stays reachable with 51 repositories; Escape keeps the keyboard place | `flow-howto-390-full-repos.png`, `flow-menu51-390.png`, `flows.json` |

## What the app must show

| Must show | Where | Result |
|---|---|---|
| Whether a leak is open, first | toolbar pill "2 open" and "Open now" in the first screen at 1280 and 390 (first step ends at y 782 of 844) | pass |
| What to do next | step button per open leak, how-to, Check again | pass |
| What Spillproof watches | Rules (7 checks, private list state); Repositories watched on Home | pass |
| How many checks ran | Home "Checks 12" for Dec 13 to Dec 20 | pass, with R3 |
| How many found something | "Leaks found 5" and by kind; checks with finds only as red bars | partly (L10) |
| How many repositories | "Repositories watched 5"; list header count | pass |
| State of each leak | Open now, inspector, menu panel | pass |
| Home with history | chart plus All checks | pass, with R1, R2, R3 |
| Repository view | list, State, Checked, Finds, inspector | pass |
| Rules view | checks and Found | pass, with L5, L6 |

## Data truth (lane 2 and A5), re-derived from `contract/samples`

| Number on the page | Page | Sample | Result |
|---|---|---|---|
| Repositories watched (Full) | 5 | repositories/full totals.repositories 5 | match |
| Checks, Repository checks, Leaks found (Full) | 12, 56, 5 | status/full totals 12, 56, 5 | match |
| By kind (Full) | Key or token 3, File to keep private 2 | status/full by_kind | match |
| Open leak ages | 1 d, 2 h | age_ms 93,600,000 and 7,200,000 | match |
| Last check | 1 h 30 min ago: 5 of 5, 1 not readable, 2 found | status 09:30Z, report 08:00Z, 5, 5, 1, 2 | match |
| Coverage note (Full) | "6 of 12 checks on record" | runs/full page size 6, total 12; 1 of the 6 is a stale running row the page drops | number matches the sample; does not match the 5 checks drawn (R3) |
| Bars and table rows (Full) | 5 and 5 | runs/full: 6 rows, the 09:00Z running row dropped because report/full is finished | by design, see R3 |
| Running progress | Checking 0 of 5 | report/no-record 0 of 5 | match |

Sample notes from run 9 still hold (status/all-clear 9 checks against 2 runs; status/leak-open 3 checks against 1 run). The pages draw each sample as it is.

## Findings

Each medium finding was re-run twice on a fresh browser at 1280 and 390 (P4) and reproduced both times (`skeptic.json`). Phone findings are practice defaults. No finding is blocker or high.

### Medium

**R1. A one-check or two-check chart is still drawn (run 9 M4, not fixed).** Lane 1 and 2, the owner's data visualization reason (no near-empty plots), rule F2. Home in Thin, Leak open, All clear, both widths. Current: Thin draws one bar of 0 (68 px squared) in a 360 x 133 strip (346 x 133 at 390), with two idle day slots and a legend for marks that are not on it. Probe: `?state=thin`, count `.dbars li` and read `.strip` size; expect 1 and 360 x 133. Evidence: `skeptic.json`, `skeptic-thin-1280-p1.png`, `leak-home-390-light.png`. Fix: below three checks, show one sentence ("One check, Dec 19, nothing found") or the All checks rows, and no strip and no legend.

**R2. The "not loaded" slot is still the biggest mark and now stretches the chart (run 9 M5, changed, not fixed).** Lane 1 and 2, the owner's reason (unknowns not sized like data), text floor 12 px. Home in Full and Check runs, both widths. Current: the slot is 28 x 208 px, 5,835 px squared against 2,006 for the tallest data bar; its label is set sideways at 11 px, and that label sets the chart height: the strip is 208 px tall for a 112 px bar zone (run 9: 133 px), so about 75 px of blank sits under every bar. The sentence above already says "Older ones are not loaded". Probe: area of `.ds.older` against the largest `.sb`, `.strip` height against `.dbars` height, computed `writing-mode` and font size of `.ds.older .dl`. Evidence: `skeptic.json`, `full-home-1280-light.png`, `full-home-390-dark.png`. Fix: drop the slot and keep the sentence, or put "Dec 13 to 15 not loaded" as one horizontal line of 12 px under the chart; never set text sideways.

**R3. The coverage line counts a check the chart does not draw (new).** Lane 2, rule WP8 (one source per number, the number matches what is drawn), information design. Home in Full. Current: "6 of 12 checks on record. Older ones are not loaded." sits above 5 bars, and All checks has 5 rows. The page drops the stale running row of runs/full (because report/full is finished) but takes the 6 from `runs.page.size`. Probe: `?state=full`, read `.cover`, count `.dbars li` and `.all-checks tbody tr`; expect "6 of 12", 5, 5. Evidence: `skeptic.json` (4 runs), `full-home-1280-light.png`. Fix: count the rows drawn ("5 of 12 checks shown"), or say the dropped one ("1 check had no end"); in the samples, end the 09:00Z run of runs/full or drop it.

### Low

| Id | Finding | Probe and evidence | Fix |
|---|---|---|---|
| N2 | The legend names a tick, a cross and a square; the triangle (leaks found, the only red bar) and the running ring are not named. A7 | `.legend` text; `full-home-1280-light.png`, `running-home-1280-light.png` | Name all five, or put the outcome word under each bar |
| N3 | The pinned Check all now band of the menu panel uses the system canvas colour, not the panel colour: rgb(18,18,18) on rgb(31,31,35) in dark (255 on 252 in light); with 51 repositories the next row shows under the band | `flows.json` mp-actions-bg-dark, M6-menu51-390; `flow-menu51-390.png` | Use the panel colour token for the band and cover the bottom padding |
| N4 | A click outside the menu panel does not close it (window or desktop). A menu bar extra closes on a click elsewhere (Apple guidelines, menu bar extras) | `flows.json` M2-click-outside-closes false | Close on a pointer down outside the panel, focus back on the menu bar item |
| L1 to L3, L5 to L15 | Open from run 9, unchanged (table above) | as cited above | as in `roster-run9.md` |

What works, keep: every open leak names its next step with a how-to and Check again; Check all now and Stop keep the focus in place, and a double click does not stop the check; a failed read says so with Try again and recovers; reduced motion stops the only motion; markup in a repository name is text; unknown values read "Unknown" or a reason, never zero; deep links restore state, view, repository and theme.

## Run table

Evidence files are in `.review/roster-run10/`.

### Phases

| Phase | Result | Evidence |
|---|---|---|
| P0 Intake | pass: job with source, surface, who, page list (3 views, menu panel, 9 states) | this report, Job |
| P1 Capture | pass: 144 pictures with a DOM probe each, flows, edge cases | `matrix.json`, `flows.json`, `<state>-<view>-<width>-<theme>.png` |
| P2 Lanes | pass (ran; results per lane below) | below |
| P3 Judge | pass, with deviation (same session); VISUAL 4, UI 7, UX 3, WORKFLOW 0, PRODUCT 2 | this report |
| P4 Skeptic | pass: R1, R2, R3 re-run twice each on a fresh browser at both widths, all reproduced; none demoted | `skeptic.json`, `skeptic-thin-*.png` |
| P5 Improve | pass, text only: three directions below; prototype not run (one written file allowed) | this report |
| P6 Verify | pass: each run 9 finding re-checked on the served page (status table) | `flows.json`, `matrix.json` |
| P7 Report | pass | this file |

### Lanes

| Lane | Result | Evidence |
|---|---|---|
| 1 Taste and defaults | finding: R1, R2, N3, L11 | `full-home-1280-light.png`, `full-menu-1280-dark.png` |
| 2 Information and data truth | finding: R3, N2, L5, L10; every other number matches its sample | data truth table, look test 14 of 14 |
| 3 States | pass: 9 states x 3 views + panel reached; running, stopped, failed read reached; L6, L8 open | `matrix.json`, `flow-failed-read.png` |
| 4 Interaction | finding: N4, L2; M2 and M7 fixed | `flows.json` |
| 5 Motion and delight | pass: one motion (running ring), animation none under reduced motion | `flows.json` reduced-motion |
| 6 Design-system drift | finding: N3 (a colour outside the panel token); else no new colour | `flows.json` mp-actions-bg-* |
| 7 Copy | pass: sentence case, plain words; L15 open | `matrix.json` text |
| 8 Landing narrative | does not fit: not a landing page | none |
| 9 3D and canvas | does not fit: no canvas or 3D | none |
| 10 Access and performance | finding: L3, L7, L8, L12; contrast probe 0 text under 4.5 to 1 in 144 pictures; text under 12 px: only the sideways chart label (R2); targets under 24 px: 0; console errors 0 outside the forced failure; axe-core not run (not installed) | `matrix.json` |
| 11 Workflow UX | pass: next step per leak, how-to, Check again; one click from a name to its inspector | `flow-howto-1280.png` |
| 12 Responsive (practice defaults) | pass for M1, M6, M7 (fixed); finding L3; no page overflow at 390 or at 320 with 200 percent root font | `matrix.json`, `flows.json` |
| 14 Product walk (read only) | pass: (a) outcome: no secret stays public; (b) success: time from leak to step done, age shown; (c) 1 click to the how-to, 1 to Check again; (d) outside ideas: copy the fix command, a note when Check again clears a leak; (e) the system could re-check after the fixing push; (f) edge cases 0, 1, 51 repositories, failure, slow read; (g) idle, running, stopped, failed read; (h) no delight needed; (i) every datum has the owner as actor | `flows.json` |
| Native Mac window | not run: the design runbook has no lane for a native Mac window. Hand check against Apple's guidelines and the native-mac-windows reference: NW02 (traffic lights drawn) does not fit a web mock, but the real app must use the system frame; NW06 open (filled button plus tinted pill in the toolbar, L13); NW11 open (no title at the leading edge, L13); NW04 pass (no bottom bar); menu bar extra: N4 | `full-home-1280-light.png`, `flow-menu51-1280.png` |

### Attack questions

| Question | Result | Evidence |
|---|---|---|
| A1 Five-second test | pass: views, "2 open", Check all now in the top band | `full-home-1280-light.png` |
| A2 Can I rest | pass: pill and Open now in the first screen at both widths | `full-home-390-dark.png` |
| A3 Is anything red | pass: Open now and Needs a look in one column | `full-home-1280-light.png` |
| A4 Distant read, then click in | pass: name opens its inspector in one click | `flows.json` M7-select-390 |
| A5 Reconcile | finding: R3; other numbers match | data truth table |
| A6 Lying signal | finding: L6 | `flows.json` rules-empty |
| A7 Stranger explainer | finding: N2 (M3 fixed in part) | `.legend` text |
| A8 Trace the logic | pass: Last check line, "Checking 0 of 5" | `flow-check-1280.png` |
| A9 First-time visitor | pass: how-to readable at 390 and 1280 | `flow-howto-390-full-repos.png` |
| A10 Expert in a hurry | finding: L3; Escape keeps place (fixed); Tab passes 5 chart bars before the first step, noted | `flows.json` tab-1280, tab-390 |
| A11 Hostile network | pass: failed read says so, Try again recovers | `flow-failed-read.png`, `flows.json` retry-recovers |
| A12 10x and 0x | pass: 51 repositories keep Check all now and the inspector reachable; 0x Empty says what to do | `flow-menu51-1280.png`, `flow-select-390-51.png` |
| A13 Tab away and back | not run: fixed samples; every age counts from the sample time, so a clock jump changes nothing | none |
| A14 Refresh | pass: state, theme, view, repository come back on reload | `flows.json` deep |
| A15 Double click, back, deep link | pass: double click keeps the check running; deep link restores | `flows.json` dbl-still-running, deep |
| A16 Wrong order | pass: Stop only while a check runs; focus moves to Stop and back | `flows.json` check-focus, stop-focus |
| A17 Pre-mortem | finding: L6 | `flows.json` rules-empty |
| A18 Remove one | finding: R2 (slot and sentence say the same), L5, L15 | as cited |
| A19 Cheap or expensive | finding: R2 (sideways text), N3 (band colour) | `full-home-1280-light.png`, `full-menu-1280-dark.png` |
| A20 Error-looking layout | finding: L1, L11 | `leak-home-390-light.png` |
| A21 Different concept | pass (lane 14 (d)) | lane 14 |
| A22 Who calls whom | does not fit: no system diagram | none |
| A23 Code or AI | does not fit: no model in the product | none |
| A24 Self-diagnosis | pass: "Check all now includes it", Give read access | `full-home-1280-light.png` |
| A25 Honest to what is built | finding: L14 | `docs/look/README.md` |
| A26 Two layers, one language | does not fit: no 3D view | none |
| A27 Adversarial text | pass: markup in a name is text, no script ran | `flows.json` a27 |
| A28 Reduced everything | finding: L12 (forced colours); reduced motion pass; scripts off does not fit (an app) | `a28-forced-colors.png` |
| A29 Bar page test | does not fit: not a page of the owner's internal tool suite | none |
| A30 Old way | pass: round 10 puts the phone how-to in the flow (static) instead of absolute offsets; the Home how-to is still placed by offset (L2) | `flows.json` M1-* |

## P5: three directions in text

1. Calm chart: draw the strip only from three checks up, drop the hatched slot, count what is drawn. Fixes R1, R2, R3. Cost: smallest.
2. Steps first: Home opens on Open now as a list of steps; history behind All checks. Fixes R1 to R3 by removing the chart from Home. Cost: history one click away.
3. System decides: re-check by itself after the push that fixes a leak; the panel lists only what needs a person. Cost: an engine change.

Recommended: 1.

## Coverage

| Finding | Outcome | Reason or next step |
|---|---|---|
| M1, M2, M6, M7, L4 | FIXED | verified on the served page |
| M3 | FIXED in part | rest is N2 |
| R1 (M4), R2 (M5), R3 | NEEDS OWNER | open medium; a builder fixes them in a new change |
| N2, N3, N4, L1 to L3, L5 to L15 | NEEDS OWNER | open low |

COUNTS {"blocker":0,"high":0,"medium":3,"unanswered":0}
