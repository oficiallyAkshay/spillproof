Gate: PASS (0 blocker, 0 high, 0 medium open)

# Roster, design review run 18

Direction: Roster of the Spillproof look (`docs/look/roster` with `docs/look/shared`). FULL run of the design runbook (P0 to P7) by one independent reviewer, December 29, 2026. Build under review: HEAD 210123a (round 25; the brief said round 19, the checkout is later). Changes since the run 17 build (da0485f): one CSS line in `docs/look/roster/style.css` (round 25, the table name link). Read only: no page file was changed. Pictures, probes and scripts: `.review/run18-roster/` (not committed). Served on port 8892 by a static server; one headless Chromium, one page at a time, closed after each script. The probe command `true` ran without refusal.

Method: 9 states (full, thin, empty, clear, leak, norecord, unread, offline, running) x 3 views x 1280 and 390 x light and dark = 108 pages, each with a DOM probe (sideways overflow, elements past the edge, text under 12 px, targets under 24 px, contrast at 4.5 or 3, console and page errors, h1 count) and its text saved (`matrix.json`, `texts.json`, `sweep.log`). Flows: Check all now, Stop, menu bar panel (5 states), tab walk, reduced motion, 320 wide at 200 percent font, repository click, how-to, long names (80 characters) on Repositories, Home and the panel (`flows.out`, `stop.out`, `howto.out`, `z320.out`, `zoom.out`, `long2.out`, `title.out`, `crop.out`). Ledger and Grid Full opened for the comparison. `node --test test/look.test.mjs`: 14 of 14 pass (`test.txt`). Sweep result: 0 console or page errors, 0 sideways overflow, 0 contrast failures, 0 targets under 24 px, h1 count 1 on all 108 pages; the only probe hit is the 11 px label of the unloaded slot (8 renders, low, same as run 17).

Pictures I looked at: Full Home 1280 light and dark, Full Home 390, Leak Home, All clear Home, Full menu panel, Rules Full, Repositories 390 dark, Repositories with the 80 character name at 1280 (2x crop) and 390 (full and 2x crop), Repositories at 320 wide and 200 percent font, Ledger Full, Grid Full. Other states and views were probed and read as text (`texts.json`), not looked at as pictures.

Job (P0): show whether a leak is open, what to do about it, and what was checked. Surface: native Mac app mock in HTML. Person: the owner glancing at the menu bar, then opening the window. Source: `docs/look/README.md` and the ticket idea.

## Run 17 findings, checked on the served page

| Run 17 | Now | Evidence |
|---|---|---|
| M1 long name in Repositories: no visible ellipsis, no gap to the tag | FIXED. The 80 character name now ends in a visible ellipsis inside its own cell at 1280 ("acme-platform-internal-bil...", link 196 px in a 208 px cell; run 17 was 299 px) and at 390 ("acme-platform-intern..."), with space before the "Leak open" tag. The full name stays in the title and in the detail h1 | `crop-long-1280.png`, `longrepos-390.png`, `title.out`, `crop.out` |
| L13 tag wraps at 390; breaks in a word at 320 and 200 percent; "Unknown" cut | still there (low). At 390 "Not checked yet" wraps into 3 lines in a tall pill; at 320 and 200 percent "Not checke d yet" and "Unkno" | `longrepos-390.png`, `z200-full-repos.png` |
| L15 older checks named, not reachable | still there (low). Ledger draws "Show older checks"; Roster cannot, no sample has a second page (README says so) | `s/full-home-1280-light.png`, `cmp-ledger-full.png` |
| L11 empty left slot drawn two ways | still there (low): plain text in Leak open and All clear, hatched strip in Full | `s/leak-home-1280-light.png`, `s/clear-home-1280-light.png` |
| L12 README query keys leave out `offline` | still there (low): README lists "full, thin, empty, clear, leak, norecord, unread, running" | `docs/look/README.md` |
| L14 "Last check" 1 h 30 min here, 1 h 27 min in Ledger and Grid | unchanged (low, samples differ by three minutes) | `cmp-grid-full.png` |
| L1 click outside does not close the panel | still open (low): `flows.out` afterOutsideClick 1 | `flows.out`, `zoom.out` |
| L2 px font sizes | still open (low): at root 200 percent the h1 is 22 px and rows 13 px | `zoom.out` |

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| (none open at medium or above) | | | | | |
| L16 | low | Home, Full and every state with a chart: heading "Checks, newest first" | The heading sits over the chart and the log. The log is newest first (Dec 20 at the top), but the chart runs oldest to newest from left to right (Dec 16 at the left, Dec 20 at the right). One heading says two opposite things | A8 trace the logic | `s/full-home-1280-light.png` |
| L17 | low | Home, All clear and Leak open, left slot | The plain label "Dec 13 to Dec 18" is wider than its slot and ends on the dashed divider (a few pixels over it) | A20 | `s/clear-home-1280-light.png` |
| L13, L15, L11, L12, L14, L1, L2, L3 to L10 | low | as in the table above | carried over, not counted | | |

Low items are not counted.

## Numbers checked against `contract/samples`

All 108 page texts were read against the samples. Texts and numbers are the same as in run 17 (the round 25 change is one CSS line).

| Number on the page | Sample | Result |
|---|---|---|
| Full: 5 repositories, 12 checks, 5 leaks found; "1 leak is open, 1 not confirmed"; tile "1 leak open now" | `status/full` (open_now 2), `repositories/full` (sample-site unreadable) | match; the split of 2 into 1 and 1 is by design and is the same on Home, Repositories and the panel |
| Full: "Last check 1 h 30 min ago. It found 2 leaks." | `report/full`, `status/full` | match (L14 for the other directions) |
| Full log: Dec 20 2, Dec 19 0, Dec 18 Unknown, Dec 17 Unknown, Dec 16 0; "6 of 12 on record" | `runs/full` | match |
| Leak: 2 repositories, 3 checks, 1 found, 1 open; "1 of 3 checks shown" | `status/leak-open`, `runs/leak-open` holds 1 | match; sample fault named in README |
| All clear: 3 repositories, 9 checks, 0, 0; "2 of 9 shown" | `status/all-clear`, `runs/all-clear` holds 2 | match; named in README |
| Thin: 1 repository, 1 check, 0, 0 | `status/thin`, `runs/thin` | match |
| One not read: "Nothing open, but not every repository was read"; 2 repositories | `repositories/unread` | match |
| Rules (Full): Key or token 3, File to keep private 2, others "None in the repositories read"; 3 + 2 = 5 leaks found | `status/full` by_kind | match |
| Empty, No record, Engine off, Running: "Nothing is watched yet", "Nothing recorded yet", "Engine not running", "Checking 0 of 5" | `status/empty`, `actions` samples | match; no number drawn for an unknown value |

## Answers by name

Information design: Home opens on one sentence, four tiles, then the repository list (left) and the checks (right). One row shape for every repository: name, state, one sentence, action. The unconfirmed leak reads the same on three screens. Weak: the tile row is a template row; "5 repositories watched" and "12 checks run" do not change what the owner does, and "1 leak open now" repeats the headline (low, carried). The Repositories table is now clean with a long name.

Data visualization: one slot a day, bar height from the found count, a flat line for clear, a dashed box for failed or stopped, a hatched slot for checks not loaded; labels on every bar, colour never alone (icon and word), no axis that lies. It answers "how often did it find something". Weak: it repeats the log under it, the unloaded slot is drawn two ways (L11), the chart runs oldest to newest under a heading that says newest first (L16), the unloaded label is 11 px and turned sideways, and it cannot reach the older checks it says are missing (L15).

Actionability: the next step sits on the row beside the leak and opens its how-to in place with a Check again button (`howto.out`). One primary action, Check all now, becomes Stop (focus kept, "Stopped" after the click, Check all now returns: `stop.out`). Gaps: no check for one repository though the contract has that scope; the panel does not close on an outside click (L1); older checks cannot be asked for (L15).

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

Ledger Full and Grid Full opened at 1280 and compared with Roster Full (`cmp-ledger-full.png`, `cmp-grid-full.png`).
- Chart-left and totals-right: not in Roster. Roster has the repository list left and the chart plus log right, under a tile row. Ledger is one column with a bar inside each check line; Grid is a coverage matrix under a To do band. Not copied.
- Open-leak rows: Roster draws every repository in one row shape. Ledger's "Open now" box and Grid's "To do" cards list only what is open and share the yellow "Not confirmed" line. The tags, buttons and window shell come from `docs/look/shared` (the design system), not a copied layout. Not copied.
- Repository chips: one shared tag component in list rows (Roster), column heads (Grid) and the log (Ledger). Not copied.
- Earlier round: the four-tile row dates from round 13 and is still there (low). No older layout is drawn otherwise.

## Skeptic (P4)

- Run 17 M1: first reproduced on the page with the 80 character name (browser route rewrite only, no file changed). Link 196 px in a 208 px cell, `text-overflow: ellipsis` computed, the picture shows the dots at 1280 and at 390. I looked for a way it still fails: the same long name on Home rows and in the panel gave 0 sideways overflow (`long2.out`); I did not look at those two pictures, so I claim no more than the overflow probe. Counted fixed.
- The 390 crop `crop-long-390.png` starts at x 100 and cuts the left of the name; that is my crop, not the page. The full 390 picture is `longrepos-390.png`.
- L16 re-read from the picture: the chart bars are left to right Dec 16 to Dec 20; the log is top to bottom Dec 20 to Dec 16. The heading applies to both. Kept low: nothing is wrong in the numbers.
- Considered medium and dropped: outside click not closing the panel (a native menu bar window does close; this is a mock and the page has Escape and the button; third run low); 320 wide at 200 percent cutting "Unknown" (phone width is a practice default for a Mac app, no sideways scroll).
- Dropped: 11 px unloaded-slot label (low, carried). "Checking 0 of 5" shown with no progress change (sample answer).

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake and job | pass; job named above | this file |
| P1 capture, 9 states x 3 views x 2 widths x 2 themes | pass, 108 pages probed, 0 console or page errors | `matrix.json`, `texts.json`, `sweep.log`, `s/*.png` |
| P2 lane 1 taste and defaults | pass; low: tile row template; no gradient, glow or decorative dots | `s/full-home-1280-light.png` |
| P2 lane 2 information and data truth | pass for numbers; low L11, L14, L16 | `texts.json` |
| P2 lane 3 states | pass: 9 states, no code word, h1 on all, Check all now to Stop and back | `stop.out`, `flows.out` |
| P2 lane 4 interaction | pass for tab walk and focus (2 px solid outline on every control); L1 open | `flows.out` |
| P2 lane 5 motion and delight | pass: reduced motion leaves 0 running animations | `z320.out` |
| P2 lane 6 design-system drift | pass: one stylesheet, one button style; run 17 M1 fixed | `crop-long-1280.png` |
| P2 lane 7 copy and brand | pass: plain words, sentence case | `texts.json` |
| P2 lane 8 landing narrative | does not fit: not a landing page | none |
| P2 lane 9 3D and canvas | does not fit: no canvas | none |
| P2 lane 10 access and performance | pass for contrast, targets, console, h1; low 11 px label, px font sizes | `matrix.json`, `zoom.out` |
| P2 lane 11 workflow UX | pass: next step on the row, how-to in place | `howto.out` |
| P2 lane 12 responsive | pass at 1280, 390; 320 at 200 percent has no sideways scroll; low L13 | `z320.out`, `long2.out`, `z200-full-repos.png` |
| P2 lane 14 product and outcome | pass; owner's words answered above | this file |
| P2 native Mac window (menu bar extra and window against Apple's Human Interface Guidelines) | not run: the design runbook has no lane for a native Mac window that a headless browser can run, and this is an HTML mock, not a Swift app. Hand notes: the panel opens from a menu bar button named with the state, closes on Escape and returns focus to the button; an outside click does not close it (L1); the window has traffic lights and a segmented view switch; the panel has no way to open the window | `flows.out`, `menu-full-1280.png` |
| A1 five-second test | pass on Home in all 9 states | `s/*.png` |
| A2 can I rest | pass: Thin, All clear, One not read say "No leaks open" or "Nothing open, but not every repository was read" | `texts.json` |
| A3 is anything red | pass | `s/full-home-1280-light.png` |
| A4 distant read, then click in | pass: 22 px headline, row action opens the how-to | `howto.out` |
| A5 reconcile | pass for numbers; low L14, L11 | `texts.json` |
| A6 lying signal | pass: unconfirmed leak never counted as open or clear on three screens; unknown values read Unknown | `texts.json`, `menu-full-1280.png` |
| A7 stranger explainer | pass | `texts.json` |
| A8 trace the logic | finding: low L16 (heading order); the line under the list says what was checked and when | `s/full-home-1280-light.png` |
| A9 first-time visitor | pass: one primary action | `s/full-home-1280-light.png` |
| A10 expert in a hurry | pass for tab walk; no shortcut keys | `flows.out` |
| A11 hostile network | does not fit: local samples; Engine off covers the engine being down | `texts.json` |
| A12 10x and 0x, long names | pass for long names (run 17 M1 fixed); 0x pass (Empty, No record, Thin); 10x not run (fixed samples) | `crop-long-1280.png`, `longrepos-390.png`, `texts.json` |
| A13 tab away and back | does not fit: no clock; ages fixed in the samples | none |
| A14 refresh | pass: state, theme, view and repository live in the query string | `flows.out` |
| A15 double click, back, deep link | pass for deep link (108 loaded by address) and Check all now to Stop | `stop.out` |
| A16 wrong order | does not fit: no multi-step flow with an order | none |
| A17 pre-mortem | done: the wrong decision would come from a hidden repository name or a leak read as clear; neither seen | this file |
| A18 remove one | finding: low (tiles repeat list and log) | `s/full-home-1280-light.png` |
| A19 cheap or expensive | pass at 1280; low L13 at 390 and 320 | `longrepos-390.png` |
| A20 error-looking layout | finding: low L17 (label over a divider); the empty lower part of Repositories and Rules is normal for a list | `s/clear-home-1280-light.png` |
| A21 different concept | pass: list plus chart and log, apart from Ledger's one column and Grid's matrix | `cmp-ledger-full.png`, `cmp-grid-full.png` |
| A22 who calls whom | does not fit: no system diagram | none |
| A23 code or AI | does not fit: no model output on the page | none |
| A24 self-diagnosis | pass: Engine off says the engine does not answer and offers Try again | `menu-offline-1280.png`, `texts.json` |
| A25 honest to what is built | finding: low L12 (offline key missing from README), L15; the round 25 note matches the page | `docs/look/README.md`, `crop-long-1280.png` |
| A26 two layers, one language | does not fit: no 3D layer | none |
| A27 adversarial text | not run: all text is fixed sample text; escaping goes through `esc()`, read but not exercised | `docs/look/shared/data.mjs` |
| A28 reduced everything | reduced motion pass; text resize finding low (L13, L2); forced colours, print and scripts off not run (time box) | `z320.out`, `zoom.out` |
| A29 bar page test | does not fit: not a tool page | none |
| A30 old way | pass: native buttons, details and summary | `docs/look/roster/view.mjs` |
| P3 judge | done: 0 blocker, 0 high, 0 medium, low items listed | this file |
| P4 skeptic | done, see above | this file |
| P5 improve | not run: report only | none |
| P6 verify, P7 report | done: run 17 M1 fixed; L13, L11, L12, L14, L15, L1 open (low) | table at the top |

COUNTS {"blocker":0,"high":0,"medium":0,"unanswered":0}

Gate: PASS (0 blocker, 0 high, 0 medium open)
