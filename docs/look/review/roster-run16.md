Gate: FAIL (0 blocker, 0 high, 2 medium open)

# Roster, design review run 16

Direction: Roster of the Spillproof look (`docs/look/roster` with `docs/look/shared`). FULL run of the design runbook (P0 to P7) by one independent reviewer, December 29, 2026. Build under review: HEAD 13b3c92 (round 21; the brief said round 19, the checkout is two rounds later and holds the Roster fix for run 15 M1). Read only: no page file was changed. Pictures, probes and scripts: `.review/run16-roster/` (not committed). Served on port 8872 by a static server; one headless Chromium, one page at a time, closed at the end. The probe command `true` ran without refusal.

Method: 9 states (full, thin, empty, clear, leak, norecord, unread, offline, running) x 3 views x 1280 and 390 x light and dark = 108 pages, each with a DOM probe (sideways overflow, elements past the edge, text under 12 px, targets under 24 px, contrast at 4.5 or 3, console and page errors, h1 count) and its text saved (`matrix.json`, `texts.json`, `sweep.log`). Flows: Check all now, Stop, menu bar panel (5 states), tab walk, reduced motion, 320 wide at 200 percent font, repository click, how-to, long names on Repositories, Home and the panel (`flows.out`, `stop.out`, `z320.out`, `zoom.out`, `howto.out`, `long2.out`, `title.out`, `crop.out`). Ledger and Grid Full opened for the comparison. `node --test test/look.test.mjs`: 14 of 14 pass (`test.txt`). Sweep result: 0 console or page errors, 0 sideways overflow, 0 contrast failures, 0 targets under 24 px, h1 count 1 on all 108 pages; the only probe hit is the 11 px label of the unloaded slot (8 renders, low).

Pictures I looked at: Full Home 1280 light, Leak Home, All clear Home, Full menu panel, Repositories with the 80 character name at 1280, 390 and as 2x crops, Repositories with the sample names (2x crop), Repositories at 320 wide and 200 percent font, Ledger Full, Grid Full. Other states and the dark theme were probed and read as text (`texts.json`), not looked at as pictures.

Job (P0): show whether a leak is open, what to do about it, and what was checked. Surface: native Mac app mock in HTML. Person: the owner glancing at the menu bar, then opening the window. Source: `docs/look/README.md` and the ticket idea.

## Run 15 findings, checked on the served page

| Run 15 | Now | Evidence |
|---|---|---|
| M1 long name in Repositories: cut by the cell, no ellipsis, no gap to the tag, full name nowhere | PARTLY fixed. The full name is now in a `title` on the table link and on the detail h1 (probe `title.out`), and Home and the panel are fine. But the ellipsis of the table link is not seen: the link is 299 px wide in a 208 px cell, so its ellipsis is drawn under the state tag and the name shows cut at "billing-" flush against "Leak open", no gap, no dots (picture). Kept as M1 below | `crop-long-1280.png`, `longrepos-1280.png`, `longrepos-390.png`, `crop.out`, `title.out` |
| L11 empty left slot is plain text in Leak open and All clear, hatched in Full | still there (low) | `s/leak-home-1280-light.png`, `s/clear-home-1280-light.png` |
| L12 README query key list leaves out `offline` | still there (low): line 10 lists "full, thin, empty, clear, leak, norecord, unread, running" | `docs/look/README.md` |
| L1 click outside does not close the panel | still open (low) | `flows.out` afterOutsideClick 1, `zoom.out` |
| L2 font sizes in px | still open (low): at root 200 percent h1 22 px, rows 13 px | `zoom.out` |
| L3 to L10 | unchanged (low) | `texts.json`, `sweep.log` |

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| M1 | medium | Repositories table, any long repository name (80 characters tested; GitHub allows 100) | The round 21 claim "ends in an ellipsis" is not true on the page. The link is wider than its cell (299 against 208 px) so the dots are painted under the State tag. At 1280 the name shows "acme-platform-internal-billing-" and touches "Leak open" with no gap; at 390 "acme-platform-internal-b" touches the tag. Only the hover title (`title` attribute) gives the full name; the detail h1 does end in a visible ellipsis. Two repositories with a long shared prefix look the same in the table, and a keyboard or touch reader has no way to tell them apart. Same fault family as run 14 M1 and run 15 M1, fixed on Home, half fixed here. | A12 long names, one fact hidden by another | `crop-long-1280.png`, `longrepos-390.png`, `crop.out`, `title.out` |
| M2 | medium | Repositories table, Full state, default sample names, 1280 | New with round 21 and seen without any long name. The "Not checked yet" tag of `sample-kit` is wider than the 147 px State cell (the cell is cut at 489 px). Result: the tag is cut at its right end, two stray dots ("..") show beside it and "Unknown" of the next column starts flush against them. It is the first thing the eye meets in a Full table of five rows, and it looks like a rendering error. At 390 and at 320 wide the same tags break inside words ("Cann ot read", "Not chec ked yet") and "Unknown" ends as "Unkno…". The cause is in the same CSS commit (`td:first-child { max-width: 0 }` with a fixed-layout table that now gives the first column all the slack). | A19 cheap or expensive, A20 error-looking layout, F13 phone text | `crop-short-1280.png`, `z320-repos.png`, `longrepos-390.png` |
| L13 | low | Repositories table, 320 wide at 200 percent font | See M2: tags break in words and the Finds cell shows "Unkno…". No sideways scroll (probe: scrollWidth 320 on all three views). | A12, A28 | `z320-repos.png`, `z320.out` |
| L14 | low | Home, Full, last-check line | Roster says "Last check 1 h 30 min ago", Ledger and Grid say "1 h 27 min" for the same sample. Roster takes the age from `status.generated_at` and the repository time, the others from the report; the samples differ by three minutes. Page shows what each sample says. | A5 reconcile | `s/full-home-1280-light.png`, `cmp-ledger-full.png` |
| L11, L12, L1 to L10 | low | as in the table above | carried over, not counted | | |

Low items are not counted.

## Numbers checked against `contract/samples`

| Number on the page | Sample | Result |
|---|---|---|
| Full: 5 repositories, 12 checks, 5 leaks found; "1 leak is open, 1 not confirmed", tile "1 leak open now" | `status/full` (open_now 2), `repositories/full` (sample-site unreadable) | match; the split of 2 into 1 and 1 is by design and the same on Home, Repositories and the panel |
| Full: "Last check 1 h 30 min ago. It found 2 leaks." | `report/full`, `status/full` generated_at | match to the repository times (L14 for the other directions) |
| Full log: Dec 20 2, Dec 19 0, Dec 18 Unknown, Dec 17 Unknown, Dec 16 0; "6 of 12 on record" | `runs/full` | match |
| Leak: 2 repositories, 3 checks, 1 found, 1 open; "1 of 3 checks shown" | `status/leak-open`, `runs/leak-open` holds 1 | match; sample fault named in README |
| All clear: 3 repositories, 9 checks, 0, 0; "2 of 9 shown" | `status/all-clear`, `runs/all-clear` holds 2 | match; named in README |
| Thin: 1 repository, 1 check, 0, 0; log Dec 19 | `status/thin`, `runs/thin` | match |
| One not read: "Nothing open, but not every repository was read"; 2 repositories, 9 checks | `repositories/unread` | match |
| Rules: Key or token 3, others "None in the repositories read" | `status/full` by_kind | match |
| Text of all 108 pages: "undefined", "NaN", "null", "[object" | none found | pass |

## Answers by name

Information design: Home opens on one sentence, four tiles, then the repository list (left) and the checks (right). One row shape for every repository: name, state, one sentence, action. The unconfirmed leak reads the same on three screens. The tile row is still a template row: "5 repositories watched" and "12 checks run" do not change what the owner does and "1 leak open now" repeats the headline (low, carried). The Repositories table is where the layout now breaks (M1, M2).

Data visualization: one slot a day, bar height from the found count, flat line for clear, dashed box for failed or stopped, hatched slot for checks not loaded; direct labels, colour never alone, no axis that lies. It answers "how often did it find something". Weak: it repeats the table beside it, the unloaded slot is drawn two ways (L11), its label is 11 px.

Actionability: the next step sits on the row beside the leak and opens its how-to in place with a Check again button (`howto.out`). One primary action, Check all now, becomes Stop (focus kept, "Stopped" after the click, Check all now returns: `stop.out`). Gaps: no check for one repository though the contract has that scope; the panel does not close on an outside click (L1).

The owner's words:

| Asked | Where on the page | Verdict |
|---|---|---|
| What is watched | repository list, "5 repositories watched" | yes |
| How often invoked | "12 checks run", chart, log | yes |
| How often found something | "5 leaks found", Found column, chart | yes |
| How many repositories | tile, list, "Repository 5" | yes |
| Current state of any leak per repository | tag and sentence on each row, same on Home, Repositories and the panel | yes; with a long name the table hides which repository (M1), and the Not checked yet tag is cut (M2) |
| Home with history or graph | chart and log table | yes, both |
| A repository view | Repositories, table plus detail pane | yes |
| A rules view | Rules, what each check looks for, how many found | yes |

## Same layout in other directions or an earlier round

Ledger and Grid Full opened at 1280.
- Chart-left and totals-right: not in Roster. Roster has list left and chart plus log right under a tile row. Ledger is one column with a bar inside each check line; Grid is a check-by-repository matrix under a To do band. Not copied.
- Open-leak rows: Roster draws every repository in one row shape. Ledger's "Open now" box and Grid's "To do" cards list only what is open and share the yellow "Not confirmed" line. The tags, buttons and window shell come from `docs/look/shared`: the design system, not a copied layout. Ledger's open rows are the nearest cousin of Roster's leak rows, but the shapes differ (box of rows against one list of all).
- Repository chips: one shared tag component in list rows (Roster), column heads (Grid) and the log (Ledger). Not copied.
- Earlier round: the four-tile row is the template shape from round 13 and still there (low). No older layout is drawn otherwise.

## Skeptic (P4)

Each finding was reloaded from the address and measured again.
- M1: my long name is a rewritten sample answer in the browser route; no file changed. The title attribute exists, so it is not "name nowhere", which is why this is a medium and not higher. It stays medium because the visible result (clipped name flush against the tag, no dots) differs from what the commit says, the shared-prefix case is not readable without hover, and it is the third run to name this family. If every owner repository is short, it falls to low.
- M2: re-measured with the default sample and no rewriting: State cell 342 to 489 px, tag wider than the cell, ".." drawn beside the tag (`crop-short-1280.png`). Reproduces in the Full state, the first state anyone opens. I first thought the dots were part of the tag; the cell edge cut proves they are the cell's overflow. Medium because it is visible on the first screen of the Repositories view and reads as a bug; the words stay readable, so not higher.
- Dropped: 11 px unloaded-slot label (low, carried). Stop ignored in the first half second (low). Back after a row click leaves the app (mock uses replaceState; not counted). "nextStep none" in `flows.out` (script went to about:blank; `howto.out` shows the how-to opens).
- Not a finding: Roster and Ledger differ by 3 minutes in "last check" (L14, the samples differ).

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake and job | pass; job named above | this file |
| P1 capture, 9 states x 3 views x 2 widths x 2 themes | pass, 108 pages probed, 0 console or page errors | `matrix.json`, `texts.json`, `sweep.log`, `s/*.png` |
| P2 lane 1 taste and defaults | finding: low only (tile row template); no gradient, glow or decorative dots | `s/full-home-1280-light.png` |
| P2 lane 2 information and data truth | pass for numbers; low L14, L11 | `texts.json` |
| P2 lane 3 states | pass: 9 states, no code word, h1 on all, Check all now to Stop and back | `stop.out`, `flows.out` |
| P2 lane 4 interaction | pass for tab walk and focus (2 px solid outline on every control); L1 open | `flows.out` |
| P2 lane 5 motion and delight | pass: reduced motion leaves 0 running animations (`z320.out` anim 0; `flows.out` reduced empty) | `z320.out` |
| P2 lane 6 design-system drift | finding: M2 (Repositories table does not fit the shared tag); one stylesheet, one button style | `crop-short-1280.png` |
| P2 lane 7 copy and brand | pass: plain words, sentence case | `texts.json` |
| P2 lane 8 landing narrative | does not fit: not a landing page | none |
| P2 lane 9 3D and canvas | does not fit: no canvas | none |
| P2 lane 10 access and performance | pass for contrast, targets, console, h1; low 11 px label, px font sizes | `matrix.json`, `zoom.out` |
| P2 lane 11 workflow UX | pass: next step on the row, how-to in place | `howto.out` |
| P2 lane 12 responsive | finding: M1, M2, L13; no sideways overflow at 1280, 390, 320 at 200 percent | `z320.out`, `long2.out` |
| P2 lane 14 product and outcome | finding via M1, M2; owner's words answered above | this file |
| P2 native Mac window (menu bar extra and window against Apple's Human Interface Guidelines) | not run: the design runbook has no lane for a native Mac window and this is an HTML mock, not a Swift app. Hand notes: the panel opens from a menu bar button named with the state ("Spillproof, 1 leak open, 1 not confirmed"), closes on Escape and returns focus to the button; an outside click does not close it (L1); the window has traffic lights and a segmented view switch | `flows.out`, `menu-full-1280.png` |
| A1 five-second test | pass on Home in all 9 states | `s/*.png` |
| A2 can I rest | pass: Thin, All clear, One not read say "No leaks open" or "Nothing open, but not every repository was read" | `texts.json` |
| A3 is anything red | pass | `s/full-home-1280-light.png` |
| A4 distant read, then click in | pass: 22 px headline, row action opens the how-to | `howto.out` |
| A5 reconcile | pass for numbers; low L14, L11 | `texts.json` |
| A6 lying signal | pass: unconfirmed leak never counted as open or clear on three screens | `texts.json`, `menu-full-1280.png` |
| A7 stranger explainer | pass | `texts.json` |
| A8 trace the logic | pass: line under the list says what was checked and when | `texts.json` |
| A9 first-time visitor | pass: one primary action | `s/full-home-1280-light.png` |
| A10 expert in a hurry | pass for tab walk; no shortcut keys | `flows.out` |
| A11 hostile network | does not fit: local samples; Engine off covers the engine being down | `s/offline-home-1280-light.png` |
| A12 10x and 0x, long names | finding: M1, L13; 0x pass (Empty, No record, Thin); 10x not run (fixed samples) | `crop-long-1280.png`, `texts.json` |
| A13 tab away and back | does not fit: no clock; ages fixed in the samples | none |
| A14 refresh | pass: state, theme, view and repository live in the query string | `flows.out` rowClick |
| A15 double click, back, deep link | pass for deep link (108 loaded by address) and Check all now to Stop | `stop.out` |
| A16 wrong order | does not fit: no multi-step flow with an order | none |
| A17 pre-mortem | done: the wrong decision comes from a clipped name that hides which repository leaks (M1) | this file |
| A18 remove one | finding: low (tiles repeat list and log) | `s/full-home-1280-light.png` |
| A19 cheap or expensive | finding: M2 (clipped tag looks like a bug), L11 | `crop-short-1280.png` |
| A20 error-looking layout | finding: M2 (stray dots beside a tag); the empty lower part of Repositories and Rules is normal for a list | `crop-short-1280.png` |
| A21 different concept | pass: list plus chart and log, apart from Ledger's one column and Grid's matrix | `cmp-ledger-full.png`, `cmp-grid-full.png` |
| A22 who calls whom | does not fit: no system diagram | none |
| A23 code or AI | does not fit: no model output on the page | none |
| A24 self-diagnosis | pass: Engine off says the engine does not answer and offers Try again | `menu-offline-1280.png`, `texts.json` |
| A25 honest to what is built | finding: low L12 (offline key missing from README); the round 21 note "ends in an ellipsis" is not seen on the page (M1) | `docs/look/README.md` |
| A26 two layers, one language | does not fit: no 3D layer | none |
| A27 adversarial text | not run: all text is fixed sample text; escaping goes through `esc()`, read but not exercised | `docs/look/shared/data.mjs` |
| A28 reduced everything | reduced motion pass; text resize finding low (L13, L2); forced colours, print and scripts off not run (time box) | `z320.out`, `zoom.out` |
| A29 bar page test | does not fit: not a tool page | none |
| A30 old way | pass: native buttons, details and summary | `docs/look/roster/view.mjs` |
| P3 judge | done: 0 blocker, 0 high, 2 medium, low items listed | this file |
| P4 skeptic | done, see above | this file |
| P5 improve | not run: report only | none |
| P6 verify, P7 report | done: run 15 M1 half fixed (title yes, visible ellipsis and gap no), L11 and L12 open; new M2 | table at the top |

COUNTS {"blocker":0,"high":0,"medium":2,"unanswered":0}

Gate: FAIL (0 blocker, 0 high, 2 medium open)
