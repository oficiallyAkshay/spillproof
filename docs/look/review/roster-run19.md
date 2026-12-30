Gate: PASS (0 blocker, 0 high, 0 medium open)

# Roster, design review run 19

Direction: Roster of the Spillproof look (`docs/look/roster` with `docs/look/shared`). FULL run of the design runbook (P0 to P7) by one independent reviewer, December 29, 2026. Build under review: HEAD 5e0f0be (round 31). Changes since the run 18 build (210123a): round 31 only, in `docs/look/roster/style.css` and `docs/look/roster/view.mjs` (the idle-day label leaves the chart plot; the chart is as wide as its content). Read only: no file under `docs/look/roster`, `docs/look/shared`, `test` or `contract` was changed. Pictures, probes and scripts: `.review/run19-roster/` (not committed). Served on port 8931 by a static server (stopped at the end); one headless Chromium at a time, closed after each script. The probe command `true` ran without refusal. No helper agent was used: the judge and the skeptic passes were done in this session by the same reviewer (they are separate passes with re-runs, not a separate model).

Note on the brief: it names a runbook file in the skill's `lane` folder as the source of phases P0 to P7. That file holds the open-source lane (take, leave, kind, steps) and has no phases. The phases, lanes and the skeptic rules were taken from the main design runbook, and the attack questions from its check library. Said once here so the run table is not read as a run of the lane file.

Method: 9 states (full, thin, empty, clear, leak, norecord, unread, offline, running) x 3 views x 1280 and 390 x light and dark = 108 pages, each with a DOM probe (sideways overflow, elements past the edge, text under 12 px, targets under 24 px, contrast at 4.5 or 3, console and page errors, h1 count) and its text saved (`matrix.json`, `texts.json`, `sweep.log`). The probe was checked on a planted fault (pale 10 px text, a 2000 px box, a 10 px button): it reported all four (`sens.log`), so a zero is a real zero. Flows (`flows.json`, `flows.log`): chart measures and crops in 13 state, width and theme cases, Check all now and Stop (also a double click), the menu bar panel in 7 states plus Escape, outside click and Check all now in the panel, tab walk of 40 stops, how-to open and Escape, reduced motion, 320 wide at 200 percent font in 6 screens (and at 320 without zoom), long names (77 characters) on Repositories, Home, the detail pane and the panel, repository click, refresh, state switch. Edge cases (`edge.json`, `tenx.json`, `aria.log`): 9 checks a day (10x), a script tag style name (`<img onerror>`), a 28 day spread, forced colours, print, scripts off, 400 percent text, the accessibility tree. Ledger Full and Grid Full opened for the comparison (`cmp.log`). `node --test test/look.test.mjs`: 14 of 14 pass (`test.txt`). Sweep result: 0 console or page errors, 0 sideways overflow, 0 elements past the edge, 0 contrast failures, 0 targets under 24 px, h1 count 1 on all 108 pages. The only probe hit is the 11 px vertical label of the unloaded slot (8 pages, Full and Check runs, low, carried).

Pictures I looked at: Home Full 1280 light and dark, Full 390, Leak open, Thin, All clear (1280), Full menu bar panel, chart crops of Full 390, Thin 390, All clear 390 dark, Full at 320, Repositories at 390 with the long name, Home at 1280 with the long name, Repositories at 320 and 200 percent font, Ledger and Grid Full (as text, `cmp.log`; their pictures are saved, not looked at). Other states and views were probed and read as text (`texts.json`), not looked at as pictures. The crop `s/tenx-390.png` of the 10x case is broken by the page scrolling sideways when the crop was taken; the numbers for it are in `tenx.json`.

Job (P0): show whether a leak is open, what to do about it, and what was checked. Surface: native Mac app mock in HTML (a tool page and dashboard in one). Person: the owner glancing at the menu bar, then opening the window. Source: `docs/look/README.md` and the ticket idea. Same job as run 18; the round 31 change does not touch it.

## Round 31 change, checked on the served page

| Claim of round 31 | Result | Evidence |
|---|---|---|
| The idle-day label is not inside the chart plot | Confirmed. Idle days are a 22 px break slot with no text (`brkInsidePlotText` empty in all 13 cases); the dates are said once in a line under the chart ("No checks Dec 13 to Dec 19.", "No checks Dec 13 to Dec 18; Dec 20.") | `flows.json` `chart-*`, `s/leak-home-1280-light.png`, `s/chart-thin-390-light.png` |
| No label is wider than its slot or over a divider (run 18 L17) | Fixed. Every day label is narrower than its slot in all 13 cases (`over` false); the hatched "not loaded" slot keeps its own label inside its own slot | `flows.json` `chart-*` |
| The chart fits its content | Confirmed. With fewer than 3 checks the strip is 118 px (Leak open), 140 px (Thin), 214 px (All clear, One not read) inside a 346 to 394 px column; with 5 checks it fills the column (394 px, 346 px at 390, 276 px at 320). No sideways overflow at 1280, 390, 320 | `flows.json`, `s/w320-chart.png` |
| The idle-day note stays true | Confirmed on all states with an idle day; the note is absent when there are none (Full, Check runs) | `texts.json` |
| No regression in the other 9 states, 3 views | 108 pages: 0 errors, 0 overflow, 0 contrast failures | `matrix.json` |

## Run 18 open findings, checked on the served page

| Run 18 | Now | Evidence |
|---|---|---|
| L17 idle label wider than its slot, over the divider | FIXED by round 31 (see above) | `flows.json` |
| L11 empty left slot drawn two ways | CHANGED, no longer a finding: an idle break is a narrow dashed rule with the dates in a line below; unloaded checks are the hatched slot with its own label. Two different facts, two different drawings (see N6 for a small taste point) | `s/leak-home-1280-light.png`, `s/full-home-1280-light.png` |
| L16 "Checks, newest first" over a chart that runs oldest to newest | still there (low). The chart says "oldest first" in its accessibility name; the visible heading says newest first for both | `aria.log`, `s/full-home-1280-light.png` |
| L13 tag wraps at 390, breaks in a word at 320 and 200 percent | still there (low). "Not checked yet" in 3 lines at 390; "Not checke d yet" and "Unkno" at 320 and 200 percent | `s/long-full-repos-390.png`, `s/z200-full-repos.png` |
| L15 older checks named, not reachable | still there (low); no sample has a second page (README says so) | `s/full-home-1280-light.png` |
| L12 README query keys leave out `offline` | still there (low): README lists "full, thin, empty, clear, leak, norecord, unread, running" | `docs/look/README.md` |
| L14 "Last check" 1 h 30 min here, 1 h 27 min in Ledger and Grid | unchanged (low); samples differ by three minutes | `sens.log` |
| L1 click outside does not close the panel | still open (low): panel stays after a click on the window; Escape closes it and returns focus to the button | `flows.json` `panel` |
| L2 px font sizes | still open (low): at root 200 percent the h1 is 22 px and rows 13 px | `flows.json` `z320-*` |
| 11 px unloaded-slot label | still there (low); the label is vertical and 11 px | `flows.json` `chart-full-1280-light` |

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| (none open at medium or above) | | | | | |
| L5 | low | Home, Full, chart caption and log note | "6 of 12 checks on record. Older ones are not loaded." sits above the chart; "5 of 12 checks shown. The totals count all of them." sits under the log, 15 lines lower on the same screen. The page drops a stale "running" row (`loadState` in shared data) but the caption still counts the sample's page size of 6. Ledger and Grid on the same data say 5 of 12 only. In Check runs the row stays and both lines say 6. Raised as L5 in run 14 and kept low in run 15; it fell off the carry lists in runs 16 to 18 (the number "matched the sample") and is listed again here. See the skeptic section for why it stays low | A5, WP8 one source per number | `texts.json` `full-home-1280-light`, `cmp.log`, `s/full-home-1280-light.png` |
| N1 | low (practice default) | Home, one-column layout (window under 761 px) | The chart grows with the bars of one day: with 5 checks on one day at 390, and 9 checks on one day at 600 to 761, the strip is wider than the column (453 px and 779 px at 390; 830 and 869 px at 600 and 761) and the Home page scrolls sideways inside the window, cutting "Leaks found" and the repository rows. At 900 and wider, and with 3 checks a day, it fits. Made with a rewritten sample (browser route only); no sample has this | A12 (10x), F6 | `tenx.json`, `edge.json` |
| N2 | low | Home, repository name in a row | A long name ends in an ellipsis (314 px link, 77 characters) but the Home row link has no `title`; the full name shows only after a click (Repositories rows and the detail heading do have it) | A12 | `flows.json` `long-full-home-1280`, `s/long-full-home-1280.png` |
| N3 | low | Chart, break slots | The break slot is an `li` with `role="img"` inside the `ol`; the accessibility tree shows an `img` as a direct child of the list. The count of list items is then wrong for a screen reader | lane 10, accessibility-tree check | `aria.log` (Thin) |
| N4 | low | Repositories, after a state switch | The address keeps `repo=sample-site` after switching to Leak open (which has no such repository); the page falls back to the first repository but the address names another | A14 | `flows.json` `chipSwitch` |
| N5 | low | tooltip and name of a failed check | "Before a push, Engine not running. Engine not running." says the same reason twice (scope and repositories, then finds) | F8 copy | `aria.log` (Full, Dec 18) |
| N6 | low (taste) | Leak open, All clear, One not read | One lone dashed rule at the left of the first bar, none at the right, reads as a stray line until the sentence under the chart explains it. Thin has one at each side | A20 | `s/leak-home-1280-light.png`, `s/clear-home-1280-light.png` |
| L13, L15, L12, L14, L1, L2, L16, 11 px label | low | as in the table above | carried over, not counted | | |

Low items are not counted.

## Numbers checked against `contract/samples`

All 108 page texts were read against the samples; the test file checks every number on every screen against them (14 of 14 pass).

| Number on the page | Sample | Result |
|---|---|---|
| Full: 5 repositories, 12 checks, 5 leaks found; "1 leak is open, 1 not confirmed"; tile "1 leak open now" | `status/full` (open_now 2), `repositories/full` (sample-site unreadable) | match; the split of 2 into 1 and 1 is by design and is the same on Home, Repositories and the panel |
| Full: "Last check 1 h 30 min ago. It found 2 leaks." | `report/full`, `status/full` | match (L14 for the other directions) |
| Full log: Dec 20 2, Dec 19 0, Dec 18 Unknown, Dec 17 Unknown, Dec 16 0; "5 of 12 checks shown" | `runs/full` holds 6 rows, 1 of them a stale running row the page drops | log and "5 of 12" match; "6 of 12 on record" matches only the sample's page size, not the 5 drawn (L5) |
| Check runs: "6 of 12 on record" and "6 of 12 shown"; first log row "Checking Unknown" | `runs/full`, `report/no-record` | match |
| Leak: 2 repositories, 3 checks, 1 found, 1 open; "1 of 3 checks shown"; "No checks Dec 13 to Dec 19" | `status/leak-open`, `runs/leak-open` holds 1 | match; sample fault named in README |
| All clear: 3 repositories, 9 checks, 0, 0; "2 of 9 shown"; "No checks Dec 13 to Dec 18" | `status/all-clear`, `runs/all-clear` holds 2 | match; named in README |
| Thin: 1 repository, 1 check, 0, 0; "No checks Dec 13 to Dec 18; Dec 20" | `status/thin`, `runs/thin` | match; Dec 19 is the one check and 13 to 20 is the status range |
| One not read: "Nothing open, but not every repository was read"; 2 repositories | `repositories/unreadable-repo` | match |
| Rules (Full): Key or token 3, File to keep private 2, others "None in the repositories read"; 3 + 2 = 5 leaks found | `status/full` by_kind | match |
| Empty, No record, Engine off: "Nothing is watched yet", "Nothing recorded yet", "Engine not running"; Running: "Checking 0 of 5" | `status/empty`, `actions` samples | match; no number drawn for an unknown value |

## Answers by name

Information design: unchanged from run 18 and, after round 31, cleaner at the chart: the idle days are said once in a sentence, not as text between bars. Home opens on one sentence, four tiles, then the repository list (left) and the checks (right). One row shape for every repository; the unconfirmed leak reads the same on three screens. Weak: the tile row is a template row ("5 repositories watched" and "12 checks run" do not change what the owner does), and two different counts in the Full chart column (L5).

Data visualization: one slot a day, bar height from the found count, a flat line for clear, a dashed box for failed or stopped, a hatched slot for checks not loaded; labels on every bar, colour never alone. Round 31 makes the chart as wide as what it draws, so a quiet week is a small chart and a sentence, not a wide empty plot. It answers "how often did it find something". Weak: it repeats the log under it, it runs oldest to newest under "newest first" (L16), a crowded day outgrows the column in a narrow window (N1), and it cannot reach the older checks it says are missing (L15).

Actionability: the next step sits on the row beside the leak and opens its how-to in place with a Check again button (the summary opens, Escape closes it and puts focus back on the summary). One primary action: Check all now becomes "Checking 0 of 5" with Stop (focus moves to Stop), then "Stopped" with Check all now back (focus moves back); a double click does not stop the check it started. The panel does the same. Gaps: no check for one repository though the contract has that scope; the panel does not close on an outside click (L1); older checks cannot be asked for (L15).

The owner's words (README and ticket idea):

| Asked | Where on the page | Verdict |
|---|---|---|
| What is watched | repository list, "5 repositories watched" | yes |
| How often invoked | "12 checks run", chart, log | yes |
| How often found something | "5 leaks found", Finds column, chart | yes |
| How many repositories | tile, list, "Repository 5" | yes |
| Current state of any leak per repository | tag and sentence on each row, same on Home, Repositories and the panel | yes, also with a long name |
| Home with history of runs or graph | chart and log table | yes, both |
| A repository view | Repositories, table plus detail pane | yes |
| A rules view | Rules, what each check looks for, how many found | yes |

What the page can and cannot do about the README sample faults: it names the gaps in words ("6 of 12 checks on record", "1 of 3 checks shown. The totals count all of them.") and never draws an unknown as zero. It cannot draw older checks, because no sample has a second page.

## Same layout in other directions or an earlier round

Ledger Full and Grid Full opened at 1280 and compared with Roster Full (`cmp.log`, `s/cmp-ledger-full-1280.png`, `s/cmp-grid-full-1280.png`; the text read, the pictures not looked at this run; the three directions were compared in `compare-run20.md`).
- Chart-left and totals-right: not in Roster. Roster has the repository list left and the chart plus log right, under a tile row. Ledger is one column with a bar inside each check line; Grid is a coverage matrix. Not copied.
- Open-leak rows: Roster draws every repository in one row shape; Ledger's "Open now" box and Grid's "To do" cards list only what is open. Tags, buttons and window shell come from `docs/look/shared`, the design system. Not copied.
- Earlier round: round 31 changes only the chart slots; the four-tile row dates from round 13 and is still there (low). No older layout is drawn.

## Skeptic (P4)

- L5 (6 against 5): re-run on fresh loads (the sweep, the chart script, the comparison script); it reproduces in Full only, in light and dark, at 1280, 390 and 320. I tried to disprove it: (a) a sample fault? Partly: `runs/full` holds a stale running row, but the page already knows it is stale and drops it from the log, so the caption's 6 is the page's own choice, and Ledger and Grid read the same sample and print 5; (b) intended? No ruling found; run 14 recorded both lines as true (a page of 6 with one row left out on purpose) and kept it low; (c) can the reader recover? The log under the caption has 5 rows and says "5 of 12 shown". I kept it low, as run 14 and 15 did, because no tile, row or headline number is wrong and the 6 is a true count of the sample's page. It is a close call: a reviewer who counts "two numbers for one thing on one screen" as a failed reconcile would rate it medium. If the owner rules medium, the gate is FAIL (0 blocker, 0 high, 1 medium open) and the fix is one number, the count of drawn rows.
- N1 (wide chart): reproduced with a rewritten sample (route only, no file changed); the layouts at 900, 1024 and 1280 hold with 9 checks a day (strip 309 to 394 px, bars down to 3 px). Single column below 761 px is the phone layout, so this is a practice default capped at low; I did not look at a picture of it (the crop failed), so I claim only the measured widths.
- Round 31: tried to break it with 6 checks on one day, a 28 day spread and a long gap. The 28 day spread (`days30`) gives 11 slots, 346 px, no overflow. Nothing found.
- `<img onerror>` as a repository name: 0 dialogs, 0 injected images; the name is escaped.
- Considered medium and dropped: outside click not closing the panel (third run low; the mock has Escape and the button); 320 wide at 200 percent cutting "Unknown" (phone width is a practice default for a Mac app, no sideways scroll); N1 (above); the 11 px vertical label (low, carried).
- Dropped: "Checking 0 of 5" shown with no progress change (sample answer); chart bars are focus stops with a tooltip, not controls, so their width is not counted as a target size; list semantics (N3) kept low because the focus stops and the labels are correct.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake and job | pass; job named above | this file |
| P1 capture, 9 states x 3 views x 2 widths x 2 themes | pass, 108 pages probed, 0 console or page errors | `matrix.json`, `texts.json`, `sweep.log`, `s/*.png` |
| Tests `node --test test/look.test.mjs` | pass, 14 of 14 | `test.txt` |
| P2 lane 1 taste and defaults | pass; low: tile row template, N6 lone dashed rule; no gradient, glow or decorative dots | `s/full-home-1280-light.png`, `s/leak-home-1280-light.png` |
| P2 lane 2 information and data truth | pass for numbers and tiles; low L5, L14, L16 | `texts.json`, `cmp.log` |
| P2 lane 3 states | pass: 9 states, no code word in any of 108 texts, h1 on all, Check all now to Stop and back, Stopped note | `flows.json`, `texts.json` |
| P2 lane 4 interaction | pass for tab walk (40 stops, 2 px solid outline on every control, no trap, chart bars reachable with a tooltip text), how-to open and Escape; L1 open, N4 low | `flows.json` |
| P2 lane 5 motion and delight | pass: reduced motion leaves 0 running animations and 0 transitions over 50 ms; the spinner turns once every 1.6 s without it | `flows.json` `reduced`, `motion` |
| P2 lane 6 design-system drift | pass: one stylesheet, one button style, one tag component; round 31 adds break and fit rules in the Roster file only | `docs/look/roster/style.css` |
| P2 lane 7 copy and brand | pass: plain words, sentence case, no long dash in any of 108 texts; low N5 | `texts.json`, `aria.log` |
| P2 lane 8 landing narrative | does not fit: not a landing page | none |
| P2 lane 9 3D and canvas | does not fit: no canvas | none |
| P2 lane 10 access and performance | pass for contrast, targets, console, h1, accessibility tree, 400 percent text (no sideways scroll); low 11 px label, px font sizes, N3 | `matrix.json`, `aria.log`, `edge.json` |
| P2 lane 11 workflow UX | pass: next step on the row, how-to in place, Check all now and Stop | `flows.json` |
| P2 lane 12 responsive | pass at 1280, 390, 320 (page and at 200 percent); low L13; low N1 for a crowded day in one column | `flows.json`, `tenx.json` |
| P2 lane 14 product and outcome | pass; owner's words answered above | this file |
| P2 native Mac window (menu bar extra and window against Apple's Human Interface Guidelines) | not run: the design runbook has no lane for a native Mac window that a headless browser can run, and this is an HTML mock, not a Swift app. Hand notes from memory of Apple's guidelines (the guidelines were not fetched this run): the panel opens from a menu bar button named with the state, closes on Escape and returns focus to the button; an outside click does not close it, which a native menu bar window would do (L1); the window has traffic lights and a segmented view switch in the title bar; the primary action sits at the right of the title bar; the panel has no way to open the window | `flows.json`, `s/menu-full-1280.png` |
| A1 five-second test | pass on Home in all 9 states (headline first, one action) | `s/*.png`, `texts.json` |
| A2 can I rest | pass: Thin, All clear, One not read say "No leaks open" or "Nothing open, but not every repository was read" | `texts.json` |
| A3 is anything red | pass: red only for an open leak, amber for not read or failed | `s/full-home-1280-light.png` |
| A4 distant read, then click in | pass: 22 px headline, row action opens the how-to | `flows.json` |
| A5 reconcile | finding: low L5 (6 against 5 in Full); L14; the 5 re-derived numbers (5 repositories, 12 checks, 5 leaks, 3 + 2 by kind, 2 leaks in the last check) match | `texts.json`, `cmp.log` |
| A6 lying signal | pass: an unconfirmed leak is never counted as open or clear on three screens; unknown values read Unknown; a gap in the chart says "No checks", never a zero bar | `texts.json`, `s/menu-full-1280.png` |
| A7 stranger explainer | pass | `texts.json` |
| A8 trace the logic | finding: low L16 (heading order); the line under the list says what was checked and when | `s/full-home-1280-light.png` |
| A9 first-time visitor | pass: one primary action | `s/full-home-1280-light.png` |
| A10 expert in a hurry | pass for tab walk; no shortcut keys | `flows.json` |
| A11 hostile network | does not fit: local samples; Engine off covers the engine being down | `texts.json` |
| A12 10x and 0x, long names | pass for long names on Repositories, the detail pane and the panel; low N2 (no title on Home rows); 0x pass (Empty, No record, Thin); 10x finding: low N1 in one column, pass at 900 and wider | `flows.json`, `tenx.json`, `s/long-full-repos-390.png` |
| A13 tab away and back | does not fit: no clock; ages fixed in the samples | none |
| A14 refresh | pass: state, theme, view and repository live in the query string and survive a reload; low N4 (stale `repo` after a state switch) | `flows.json` |
| A15 double click, back, deep link | pass: deep link (108 loaded by address), double click on Check all now stays on Checking | `flows.json` `checkStop` |
| A16 wrong order | does not fit: no multi-step flow with an order | none |
| A17 pre-mortem | done: the wrong decision would come from a hidden repository name, a leak read as clear, or the owner reading "No checks" as "no leaks"; the first is only the ellipsis on Home (N2), the other two were not seen | this file |
| A18 remove one | finding: low (tiles repeat list and log) | `s/full-home-1280-light.png` |
| A19 cheap or expensive | pass at 1280; low L13 at 390 and 320 | `s/long-full-repos-390.png` |
| A20 error-looking layout | finding: low N6 (lone dashed rule); the label over a divider (run 18 L17) is gone; the empty lower part of Repositories and Rules is normal for a list | `s/leak-home-1280-light.png` |
| A21 different concept | pass: list plus chart and log, apart from Ledger's one column and Grid's matrix | `cmp.log` |
| A22 who calls whom | does not fit: no system diagram | none |
| A23 code or AI | does not fit: no model output on the page | none |
| A24 self-diagnosis | pass: Engine off says the engine does not answer and offers Try again | `s/menu-offline-1280.png`, `texts.json` |
| A25 honest to what is built | finding: low L12 (offline key missing from README), L15; the README closing paragraph still says "Rounds 16 to 30" and names Roster run 18 as the last run, so it does not mention round 31 or this run (the owner's record `design-review.json` does mention round 31) | `docs/look/README.md`, `docs/look/design-review.json` |
| A26 two layers, one language | does not fit: no 3D layer | none |
| A27 adversarial text | pass for one case: a repository name of `<img src=x onerror=alert(1)>` produced 0 dialogs and 0 images; other fields not tried | `edge.json` |
| A28 reduced everything | reduced motion pass; forced colours pass (bars take Mark and CanvasText); text at 400 percent no sideways scroll; text resize low (L13, L2); print not run as a pass: the page has no print rule (body keeps the screen background), a mock, low and not counted; scripts off: the page says only "Reading the contract samples…" (the mock needs scripts; does not fit a mock) | `flows.json`, `edge.json` |
| A29 bar page test | does not fit: not a tool page | none |
| A30 old way | pass: native buttons, details and summary, one ordered list for the chart | `docs/look/roster/view.mjs` |
| P3 judge | done: 0 blocker, 0 high, 0 medium, low items listed; counts per level (new and re-listed lows): VISUAL 1 (N6), UI 3 (N1, N2, N3), UX 2 (L5, N4), WORKFLOW 0, PRODUCT 0; N5 is copy | this file |
| P4 skeptic | done, see above | this file |
| P5 improve | not run: report only | none |
| P6 verify, P7 report | done: round 31 change verified; run 18 L17 fixed, L11 changed; L5 re-listed (low), N1 to N6 new (low) | tables at the top |

COUNTS {"blocker":0,"high":0,"medium":0,"unanswered":0}

Gate: PASS (0 blocker, 0 high, 0 medium open)

Summary: 0 blocker, 0 high, 0 medium open; 7 new or re-listed low findings (L5, N1 to N6) and 8 carried low; 108 pages swept, 14 of 14 tests pass, 11 lanes pass, 2 lanes do not fit (8, 9), 1 lane not run (native Mac window), A1 to A30 all marked (L5 is the one close call, see the skeptic section).
