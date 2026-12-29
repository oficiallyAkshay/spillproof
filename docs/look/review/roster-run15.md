Gate: FAIL (0 blocker, 0 high, 1 medium open)

# Roster, design review run 15

Direction: Roster of the Spillproof look (`docs/look/roster` with `docs/look/shared`). FULL run of the design runbook (P0 to P7) by one independent reviewer, December 29, 2026. Build under review: commit b4b3871 (round 19). Read only: no page file was changed. Pictures, probes and scripts: `.review/run15-roster/` (not committed). Served on port 8862 by a static server; one headless Chromium, one page at a time, closed at the end. The probe command `true` ran without refusal.

Method: 9 states (full, thin, empty, clear, leak, norecord, unread, offline, running) x 3 views x 1280 and 390 x light and dark = 108 pages, each with a DOM probe (sideways overflow, elements past the edge, text under 12 px, targets under 24 px, contrast at 4.5 or 3, console and page errors, h1 count) and its text saved (`matrix.json`, `texts.json`, `sweep.cjs`). Flows: Check all now, Stop, menu bar panel (5 states), tab walk, reduced motion, forced colours, 320 wide at 200 percent font, repository click, how-to, long names on Home, Repositories and the panel (`flows.out`, `stop.out`, `zoom.out`, `long.cjs`, `long2.cjs`, `title.cjs`). Ledger and Grid Full opened for the copy check (`cmp-ledger-full.png`, `cmp-grid-full.png`). `node --test test/look.test.mjs`: 14 of 14 pass (`test.txt`). Sweep result: 0 console or page errors, 0 sideways overflow, 0 contrast failures, 0 targets under 24 px, h1 count 1 on all 108 pages; the only probe hit is the 11 px label of the unloaded slot (L8, 8 renders).

Pictures I looked at: Full Home 1280 light, Full Home 390 dark, Leak Home, All clear Home, long-name Home at 1280 and 390, long-name Repositories at 1280 and 390, long-name menu panel, Ledger and Grid Full. Other states were probed and read as text (`texts.json`).

Job (P0): show whether a leak is open, what to do about it, and what was checked. Surface: native Mac app mock in HTML. Person: the owner glancing at the menu bar, then opening the window. Source: `docs/look/README.md` and the ticket idea (not inferred from code).

## Run 14 findings, checked on the served page

| Run 14 | Now | Evidence |
|---|---|---|
| M1 long name hides the state tag, runs off the edge at 390 (Home) | fixed on Home: the name ends in an ellipsis at 1280 and 390, the tag and the action stay visible, no overflow. NOT fixed on Repositories (see M1 below) | `long-1280.png`, `long-390.png`, `longrepos-1280.png`, `longrepos-390.png` |
| M2 "3 checks run" with 1 row and no line that says so | partly fixed: Leak open now says "1 of 3 checks shown. The totals count all of them." and All clear says "2 of 9"; the empty left slot of the chart still has no word and no hatch (now L11) | `s/leak-home-1280-light.png`, `s/clear-home-1280-light.png` |
| M3 README Roster row describes a sidebar and an inline bar | fixed: the row now says list beside log, table with detail pane, strip of day slots above the table; it matches the served pages | `docs/look/README.md` line 8 |
| L1 click outside does not close the panel | still open (low) | `flows.out` afterOutsideClick 1, `zoom.out` |
| L2 all font sizes in px | still open (low): at root 200 percent h1 22 px, rows 13 px, buttons 12 px | `zoom.out` |
| L3 "5 leaks found" has no window on the tile | still open (low) | `s/full-home-1280-light.png` |
| L4 no Checking row in the log after Check all now | still open (low) | `flows.out` afterStart |
| L5 "6 of 12 on record" against "5 of 12 shown" | still there (low) | `texts.json` `full-home-1280-light` |
| L6 chart and table draw the same five checks | still there (low) | `s/full-home-1280-light.png` |
| L7 Repositories order differs from Home | still there (low) | `longrepos-1280.png` (lib first) |
| L8 11 px label of the unloaded slot | still there (low) | `sweep.log`, matrix |
| L9 Stop ignored in the first half second | same (low); Stop works after that: "Stopped", Check all now returns | `stop.out` |
| L10 blank Found column in Engine off Rules | not re-checked in a picture; text unchanged (low) | `texts.json` |

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| M1 | medium | Repositories view, table and detail pane, any long repository name (tested with an 80 character name; GitHub allows 100) | Round 19 fixed Home only. In the Repositories table the name is cut by the cell edge with no ellipsis (probe: the link is wider than its cell, scrollWidth 548 against 299 in the shared link style, the cell shows "acme-platform-internal-billing" and touches the state tag "Leak open" with no gap at 1280). At 390 it reads "acme-platform-internal-b" flush against the tag. The detail pane title ends in an ellipsis, but nowhere on the page is the full name readable: no title attribute, no aria-label on any name (Home link, table link, detail title all have an empty title), and the name does not wrap. Two repositories that share a long prefix show the same clipped text, so the owner cannot tell which one leaks. No sideways scroll, so the overflow probe stays green. Sample names are short; a real organisation name is not. | A12 long names, F13 phone text, one fact hidden by another | `longrepos-1280.png`, `longrepos-390.png`, `title.cjs` output, `long2.cjs` |
| L11 | low | Home chart, states Leak open, All clear (and Thin when it has older checks) | The empty left slot reads "Dec 13 to Dec 19" or "Dec 13 to Dec 18" in plain horizontal text with no hatch and no "not loaded", while Full draws the same slot hatched with "not loaded". In All clear the label touches the divider line. The line "2 of 9 checks shown" under the table is the only explanation. The two states draw the same fact two ways. | A5 reconcile, A19 | `s/clear-home-1280-light.png`, `s/leak-home-1280-light.png` |
| L12 | low | `docs/look/README.md` query key list | The sentence lists the state keys "full, thin, empty, clear, leak, norecord, unread, running" and leaves out `offline`, which the pages accept and the switch bar shows ("Engine off"). | README maintenance | `docs/look/README.md` line 10 |

L1 to L10 of run 14 (table above) and L11, L12 are low and are not counted.

## Numbers checked against `contract/samples`

| Number on the page | Sample | Result |
|---|---|---|
| Full: 5 repositories, 12 checks, 5 leaks found | `status/full`, `repositories/full` | match |
| Full: "1 leak is open, 1 not confirmed", tile "1 leak open now" | `status/full` open_now 2; `repositories/full` says sample-site is unreadable | page splits 2 into 1 and 1, by design; same on Home, Repositories and the panel |
| Full: "Last check 1 h 30 min ago. It found 2 leaks." | `report/full` | match |
| Full log: Dec 20 2, Dec 19 0, Dec 18 Unknown, Dec 17 Unknown, Dec 16 0; "6 of 12 on record" | `runs/full` | match |
| Leak: 2 repositories, 3 checks, 1 found, 1 open now; "1 of 3 checks shown" | `status/leak-open`; `runs/leak-open` holds 1 | match to `status`; the sample disagreement is named in the README |
| All clear: 3 repositories, 9 checks, 0, 0; "2 of 9 shown" | `status/all-clear`; `runs/all-clear` holds 2 | match; named in the README |
| Thin: 1 repository, 1 check, 0 found, 0 open | `status/thin` | match |
| One not read: 0 open, "Nothing open, but not every repository was read" | `repositories/unread` | match |
| Rules: Key or token 3, File to keep private 2, others none | `status/full` by_kind | match |
| Page text of all 108 pages: "undefined", "NaN", "null", "[object" | none found | pass |

## Answers by name

Information design: Home opens on one sentence, four tiles, then the repository list (left) and the checks (right). Each repository is one row: name, state, one sentence, action. The unconfirmed leak reads the same on Home, Repositories and the panel. The four tiles are still a template row; "5 repositories watched" and "12 checks run" never change what the owner does, and "1 leak open now" repeats the headline. The sample faults that cause a count without rows are now said on the page.

Data visualization: one slot a day, bar height from the found count, a flat line for clear, a dashed box with an icon for failed or stopped, a hatched slot for checks not loaded; direct labels, colour never alone. It answers "how often did it find something". Weak points: it repeats the table (L6), the unloaded slot is drawn two ways (L11), and its label is 11 px (L8). No axis lies.

Actionability: the next step is on the row beside the leak; the how-to opens in place ("Make the old secret invalid and issue a new one: removing it from the code is not enough. Then check again.") with a Check again button. One primary action, Check all now, which becomes Stop and keeps focus. Gaps: no check for one repository only although the contract has that scope; the panel does not close on a click outside (L1).

The owner's words:

| Asked | Where it is on the page | Verdict |
|---|---|---|
| What is watched | repository list, "5 repositories watched" | yes |
| How often invoked | "12 checks run", chart, log | yes |
| How often found something | "5 leaks found", Found column, chart | yes |
| How many repositories | tile and list | yes |
| Current state of any leak per repository | tag and sentence on each row, same on three screens | yes; for long names the Repositories table hides part of the name (M1) |
| Home with history or graph | chart and log table | yes, both |
| A repository view | Repositories, table plus detail | yes |
| A rules view | Rules, what each check looks for and how many it found | yes |

## Same layout in other directions or an earlier round

Ledger and Grid Full opened at 1280 and compared.
- Chart-left and totals-right: not found in Roster. Roster has the list left and chart plus log right under a tile row; Ledger is one column with a bar inside each check line; Grid is a check-by-repository matrix under a To do band. Not copied.
- Open-leak rows: Roster draws every repository in one row shape (name, tag, sentence, action at the right). Ledger's "Open now" box and Grid's "To do" cards list only what is open and share the yellow "Not confirmed" line. The shared tags, buttons and window shell come from `docs/look/shared`: the design system, not a copied layout. Ledger's open rows are the nearest cousin of Roster's leak rows.
- Repository chips: one shared tag component, used in list rows (Roster), column heads (Grid) and the log (Ledger). Not copied.
- Earlier round: the four-tile row is the one shape that comes from round 13 and is still the template look (low, information answer). No older layout is drawn otherwise.

## Skeptic (P4)

Each finding was loaded again from the address and re-read.
- M1: the long name is my input (the sample answer was rewritten in the browser route; no file changed). Kept at medium because run 14 named the same fault as medium on Home, round 19 fixed only one of three places, the state tag is crowded and the full name cannot be read anywhere, and GitHub allows 100 characters. If the owner's repositories are all short this falls to low. Seen in two pictures (1280 and 390) and by probe. I first read the missing gap against the tag as a medium of its own; the skeptic merged it into M1.
- L11 was a medium (the run 14 M2 remainder). Dropped to low: the line "1 of 3 checks shown. The totals count all of them." now says what the empty slot means, so no number is left without a reason. The inconsistency with Full (hatch and "not loaded") stays as a low.
- Dropped: the Stop click that does nothing inside the first 300 ms (my script; after 800 ms it works). Low L9.
- Dropped: "nextStep none" in `flows.out`; my script went back to about:blank first. The separate `howto.cjs` run shows the how-to opens in place.
- Dropped: back leaves the app after a row click; the window is a mock with replaceState.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake and job | pass; job named above | this file |
| P1 capture, 9 states x 3 views x 2 widths x 2 themes | pass, 108 pages probed, 0 console or page errors | `matrix.json`, `texts.json`, `s/*.png` |
| P2 lane 1 taste and defaults | finding: low only (tile row template); no gradient, glow or decorative dots | `s/full-home-1280-light.png` |
| P2 lane 2 information and data truth | pass for numbers; low L5, L11 | `texts.json` |
| P2 lane 3 states | pass: 9 states, no code word, h1 on all; Check all now to Stop and back works | `flows.out`, `stop.out` |
| P2 lane 4 interaction | pass for tab walk and focus (2 px solid outline on every control, reading order); L1, L9 open | `flows.out` |
| P2 lane 5 motion and delight | pass: reduced motion leaves no running animation | `flows.out` (`reduced` empty) |
| P2 lane 6 design-system drift | pass: one stylesheet, one button and one tag style | `menu-full-1280.png` |
| P2 lane 7 copy and brand | pass: plain words, sentence case | `texts.json` |
| P2 lane 8 landing narrative | does not fit: not a landing page | none |
| P2 lane 9 3D and canvas | does not fit: no canvas | none |
| P2 lane 10 access and performance | pass for contrast, targets, console, h1; L8 (11 px label); L2 open | `matrix.json` |
| P2 lane 11 workflow UX | pass: next step on the row, how-to in place | `howto-open.png` |
| P2 lane 12 responsive | finding: M1 (Repositories long names); no sideways overflow at 1280, 390 or 320 wide at 200 percent | `long*.png`, `z200-*.png`, `flows.out` |
| P2 lane 14 product and outcome | finding via M1; questions answered above | this file |
| P2 native Mac window (menu bar extra and window against Apple's Human Interface Guidelines) | not run: the design runbook has no lane for a native Mac window and this is an HTML mock, not a Swift app. Hand notes only: the panel opens from a menu bar button whose name states the state ("Spillproof, 1 leak open, 1 not confirmed"), closes on Escape and returns focus to the button; a click outside does not close it (L1, open); the window has traffic lights and a segmented view switch; the full name of a repository cannot be read in a native window either way (M1) | `flows.out`, `menu-full-1280.png`, `longmenu-1280.png` |
| A1 five-second test | pass on all 9 states | `s/*.png` |
| A2 can I rest | pass: Thin, All clear, One not read read "No leaks open" or "Nothing open, but not every repository was read" | `texts.json` |
| A3 is anything red | pass | `s/full-home-1280-light.png` |
| A4 distant read, then click in | pass: headline 22 px, row action opens the how-to | `howto-open.png` |
| A5 reconcile | pass for numbers (the sample faults are said on the page); low L5, L11 | `texts.json` |
| A6 lying signal | pass: unconfirmed leak never counted as open or clear on three screens | `flows.out` |
| A7 stranger explainer | pass | `texts.json` |
| A8 trace the logic | pass: the line under the list says what was checked and when | `texts.json` |
| A9 first-time visitor | pass: one primary action | `s/full-home-1280-light.png` |
| A10 expert in a hurry | pass for tab walk; no shortcut keys | `flows.out` |
| A11 hostile network | does not fit: local samples; Engine off covers the engine being down | `s/offline-home-1280-light.png` |
| A12 10x and 0x, long names | finding: M1; pass for Home and the panel with a long name; 0x pass (Empty, No record, Thin); 10x not run (fixed samples, only one name rewritten) | `long*.png`, `texts.json` |
| A13 tab away and back | does not fit: no clock; ages are fixed in the samples | none |
| A14 refresh | pass: state, theme, view and repository live in the query string (`view=repos&repo=sample-site`) | `flows.out` rowClick |
| A15 double click, back, deep link | pass for deep link (108 loaded by address) and Check all now to Stop; L9; back after a row click leaves the app (not counted) | `stop.out` |
| A16 wrong order | does not fit: no multi-step flow with an order | none |
| A17 pre-mortem | done: the wrong decision comes from a long name that hides which repository leaks (M1) | this file |
| A18 remove one | finding: low (L6, tiles repeat list and log) | `s/full-home-1280-light.png` |
| A19 cheap or expensive | finding: low (L7 order, L11 slot drawn two ways) | `s/clear-home-1280-light.png` |
| A20 error-looking layout | pass: the empty lower part of Repositories and Rules is normal for a list | `longrepos-1280.png` |
| A21 different concept | pass: list plus chart and log, apart from Ledger's one column and Grid's matrix | `cmp-ledger-full.png`, `cmp-grid-full.png` |
| A22 who calls whom | does not fit: no system diagram | none |
| A23 code or AI | does not fit: no model output on the page | none |
| A24 self-diagnosis | pass: Engine off says the engine does not answer and offers Try again | `menu-offline-1280.png` |
| A25 honest to what is built | pass: README rows now match the pages; low L12 (offline key missing) | `docs/look/README.md` |
| A26 two layers, one language | does not fit: no 3D layer | none |
| A27 adversarial text | not run: all text is fixed sample text, no hostile input fed; escaping goes through `esc()`, read but not exercised | `docs/look/shared/data.mjs` |
| A28 reduced everything | reduced motion pass; forced colours picture taken (`forced.png`), not studied; text resize low (L2); print and scripts off not run (time box) | `flows.out`, `zoom.out` |
| A29 bar page test | does not fit: not a tool page | none |
| A30 old way | pass: details and summary and native buttons | `docs/look/roster/view.mjs` |
| P3 judge | done: 0 blocker, 0 high, 1 medium, 12 low listed | this file |
| P4 skeptic | done, see above | this file |
| P5 improve | not run: report only | none |
| P6 verify, P7 report | done: run 14 M1 fixed on Home but not Repositories, M2 partly (now L11), M3 fixed | table at the top |

COUNTS {"blocker":0,"high":0,"medium":1,"unanswered":0}

Gate: FAIL (0 blocker, 0 high, 1 medium open)
