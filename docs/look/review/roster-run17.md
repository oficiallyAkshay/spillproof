Gate: FAIL (0 blocker, 0 high, 1 medium open)

# Roster, design review run 17

Direction: Roster of the Spillproof look (`docs/look/roster` with `docs/look/shared`). FULL run of the design runbook (P0 to P7) by one independent reviewer, December 29, 2026. Build under review: HEAD da0485f (round 23; the brief said round 19, the checkout is four rounds later). The only change since the run 16 build is one CSS line in `docs/look/roster/style.css` (the table cell rule of round 23). Read only: no page file was changed. Pictures, probes and scripts: `.review/run17-roster/` (not committed). Served on port 8882 by a static server; one headless Chromium, one page at a time, closed at the end. The probe command `true` ran without refusal.

Method: 9 states (full, thin, empty, clear, leak, norecord, unread, offline, running) x 3 views x 1280 and 390 x light and dark = 108 pages, each with a DOM probe (sideways overflow, elements past the edge, text under 12 px, targets under 24 px, contrast at 4.5 or 3, console and page errors, h1 count) and its text saved (`matrix.json`, `texts.json`, `sweep.log`). Flows: Check all now, Stop, menu bar panel (5 states), tab walk, reduced motion, 320 wide at 200 percent font, repository click, how-to, long names (80 characters) on Repositories, Home and the panel (`flows.out`, `stop.out`, `z320.out`, `zoom.out`, `howto.out`, `long2.out`, `title.out`, `crop.out`). Ledger and Grid Full opened for the comparison. `node --test test/look.test.mjs`: 14 of 14 pass (`test.txt`). Sweep result: 0 console or page errors, 0 sideways overflow, 0 contrast failures, 0 targets under 24 px, h1 count 1 on all 108 pages, no "undefined", "NaN", "null" or "[object" in any of the 108 texts; the only probe hit is the 11 px label of the unloaded slot (8 renders, low, same as run 16).

Pictures I looked at: Full Home 1280 light and dark, Leak Home, Full menu panel, Rules Full, Repositories with the sample names (2x crop), Repositories with the 80 character name at 1280 (2x crop and full page) and at 390 (2x crop), Repositories at 390, Repositories at 320 wide and 200 percent font, Ledger Full, Grid Full. Other states and views were probed and read as text (`texts.json`), not looked at as pictures.

Job (P0): show whether a leak is open, what to do about it, and what was checked. Surface: native Mac app mock in HTML. Person: the owner glancing at the menu bar, then opening the window. Source: `docs/look/README.md` and the ticket idea.

## Run 16 findings, checked on the served page

| Run 16 | Now | Evidence |
|---|---|---|
| M2 "Not checked yet" tag cut in the State cell, stray dots, "Unknown" flush against it (Full, 1280) | FIXED at 1280. The tag shows whole, with space before "Unknown" (State cell 342 to 489 px, tag inside it). At 390 the tag now wraps into three lines inside a tall pill; at 320 wide and 200 percent it breaks in a word ("checke d yet"). Kept as low L13 | `crop-short-1280.png`, `crop-long-390.png`, `z200-full-repos.png` |
| M1 long name in Repositories: no visible ellipsis, no gap to the tag | NOT fixed. Same fault as run 16, third run in a row. Round 23 says "a long name ends in an ellipsis inside its own cell". On the page the link is 299 px wide in a 208 px cell (probe `title.out`: sw 548, cw 299; `crop.out`: cell 134 to 342), so the name runs to the edge of the cell and touches the "Leak open" tag. No dots are seen, no gap. At 390 the name ends as "orm-internal-b" flush against the tag. Kept as M1 below | `crop-long-1280.png`, `longrepos-1280.png`, `crop-long-390.png`, `crop.out`, `title.out` |
| L11 empty left slot is plain text in Leak open and All clear, hatched in Full | still there (low): Leak Home shows "Dec 13 to Dec 19" as plain text beside a dashed line, Full shows a hatched slot | `s/leak-home-1280-light.png`, `s/full-home-1280-light.png` |
| L12 README query key list leaves out `offline` | still there (low): the README lists "full, thin, empty, clear, leak, norecord, unread, running" | `docs/look/README.md` |
| L14 "Last check" 1 h 30 min here, 1 h 27 min in Ledger and Grid | unchanged (low); the samples differ by three minutes | `s/full-home-1280-light.png`, `cmp-ledger-full.png` |
| L1 click outside does not close the panel | still open (low): `flows.out` afterOutsideClick 1 | `flows.out`, `zoom.out` |
| L2 font sizes in px | still open (low): at root 200 percent the h1 is 22 px and rows 13 px | `zoom.out` |
| L3 to L10 | unchanged (low) | `texts.json`, `sweep.log` |

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| M1 | medium | Repositories table, any long repository name (80 characters tested; GitHub allows 100) | The round 23 fix does not work on the served page. The table link is 299 px wide in a 208 px cell, so no ellipsis is drawn where the owner can see it and the name is cut by the next cell. At 1280 "acme-platform-internal-billing-" touches the "Leak open" tag with no gap; at 390 "orm-internal-b" touches it. Only the hover `title` and the detail h1 (which does show a visible ellipsis) give the name. Two repositories with the same long prefix look the same in the table; a keyboard or touch reader cannot tell which one leaks. The cause is in the CSS: the block link has `max-width: 100%` inside an auto width table cell, which does not bound it. Round 23 removed `max-width: 0` from the first cell and so removed the only thing that held the link in. Run 14 M1, run 15 M1, run 16 M1: this is the fourth round that claims the fix. If every owner repository name is short it falls to low; GitHub names can run to 100 characters. | A12 long names, one fact hidden by another | `crop-long-1280.png`, `longrepos-1280.png`, `crop-long-390.png`, `crop.out`, `title.out` |
| L13 | low | Repositories table, 390 and 320 wide at 200 percent font | "Not checked yet" and "Cannot read" wrap into 2 or 3 lines inside a tall pill at 390; at 320 and 200 percent a tag breaks in a word ("checke d yet") and "Unknown" in Finds is cut at the window edge ("Unkno"). No sideways scroll (probe: scrollWidth 320 on all three views). The words stay readable except the cut "Unknown". | A12, A28 | `crop-long-390.png`, `z200-full-repos.png`, `z320.out` |
| L15 | low | Home, Full, chart note | "6 of 12 checks on record. Older ones are not loaded." names the gap but offers no way to ask for the rest, while the contract has a page cursor (`runs.schema.json` next_cursor). Ledger now draws "Show older checks". No sample has a second page, so Roster cannot draw one; named in the README. | A25 | `s/full-home-1280-light.png`, `cmp-ledger-full.png` |
| L11, L12, L14, L1 to L10 | low | as in the table above | carried over, not counted | | |

Low items are not counted.

## Numbers checked against `contract/samples`

The texts of all 108 pages are the same as in run 16 (one CSS line changed; no text or data code changed). I re-read each against the samples.

| Number on the page | Sample | Result |
|---|---|---|
| Full: 5 repositories, 12 checks, 5 leaks found; "1 leak is open, 1 not confirmed", tile "1 leak open now" | `status/full` (open_now 2), `repositories/full` (sample-site unreadable) | match; the split of 2 into 1 and 1 is by design and the same on Home, Repositories and the panel |
| Full: "Last check 1 h 30 min ago. It found 2 leaks." | `report/full`, `status/full` generated_at | match to the repository times (L14 for the other directions) |
| Full log: Dec 20 2, Dec 19 0, Dec 18 Unknown, Dec 17 Unknown, Dec 16 0; "6 of 12 on record" | `runs/full` | match |
| Leak: 2 repositories, 3 checks, 1 found, 1 open; "1 of 3 checks shown" | `status/leak-open`, `runs/leak-open` holds 1 | match; sample fault named in README |
| All clear: 3 repositories, 9 checks, 0, 0; "2 of 9 shown" | `status/all-clear`, `runs/all-clear` holds 2 | match; named in README |
| Thin: 1 repository, 1 check, 0, 0 | `status/thin`, `runs/thin` | match |
| One not read: "Nothing open, but not every repository was read"; 2 repositories | `repositories/unread` | match |
| Rules (Full): Key or token 3, File to keep private 2, others "None in the repositories read" | `status/full` by_kind | match; 3 + 2 = 5 leaks found |
| Empty, No record, Engine off, Running: "Nothing is watched yet", "Nothing recorded yet", "Engine not running", "Checking 0 of 5" | `status/empty`, `actions` samples | match; no number drawn for an unknown value |

## Answers by name

Information design: Home opens on one sentence, four tiles, then the repository list (left) and the checks (right). One row shape for every repository: name, state, one sentence, action. The unconfirmed leak reads the same on three screens. The tile row is still a template row: "5 repositories watched" and "12 checks run" do not change what the owner does and "1 leak open now" repeats the headline (low, carried). The Repositories table is the one place where the layout breaks (M1).

Data visualization: one slot a day, bar height from the found count, a flat line for clear, a dashed box for failed or stopped, a hatched slot for checks not loaded; direct labels on every bar, colour never alone (icon and word), no axis that lies. It answers "how often did it find something". Weak: it repeats the table under it, the unloaded slot is drawn two ways (L11), its label is 11 px and turned sideways, and the chart cannot reach the older checks it says are missing (L15).

Actionability: the next step sits on the row beside the leak and opens its how-to in place with a Check again button (`howto.out`). One primary action, Check all now, becomes Stop (focus kept, "Stopped" after the click, Check all now returns: `stop.out`). Gaps: no check for one repository though the contract has that scope; the panel does not close on an outside click (L1); older checks cannot be asked for (L15).

The owner's words (README and ticket idea):

| Asked | Where on the page | Verdict |
|---|---|---|
| What is watched | repository list, "5 repositories watched" | yes |
| How often invoked | "12 checks run", chart, log | yes |
| How often found something | "5 leaks found", Finds column, chart | yes |
| How many repositories | tile, list, "Repository 5" | yes |
| Current state of any leak per repository | tag and sentence on each row, same on Home, Repositories and the panel | yes; with a long name the table hides which repository (M1) |
| Home with history of runs or graph | chart and log table | yes, both |
| A repository view | Repositories, table plus detail pane | yes |
| A rules view | Rules, what each check looks for, how many found | yes |

## Same layout in other directions or an earlier round

Ledger and Grid Full opened at 1280 and compared with Roster Full.
- Chart-left and totals-right: not in Roster. Roster has list left and chart plus log right under a tile row. Ledger is one column with a bar inside each check line; Grid is a check-by-repository matrix under a To do band. Not copied.
- Open-leak rows: Roster draws every repository in one row shape. Ledger's "Open now" box and Grid's "To do" cards list only what is open and share the yellow "Not confirmed" line. Tags, buttons and the window shell come from `docs/look/shared`: the design system, not a copied layout. Not copied.
- Repository chips: one shared tag component in list rows (Roster), column heads (Grid) and the log (Ledger). Not copied.
- Earlier round: the four-tile row is the template shape from round 13 and is still there (low). No older layout is drawn otherwise.

## Skeptic (P4)

Each finding was reloaded from the address and measured again.
- M1: rewrote the sample name in the browser route only (no file changed) to 80 characters. Re-measured after reload: link 299 px, cell 208 px, tag starts at the cell edge. The first guess that dots were hidden under the tag was not checked by moving the tag; the picture shows no dots and no gap either way, and that is the fault. It is a medium and not higher because the name is in the title attribute and the detail pane h1 shows it with an ellipsis; it stays medium because it is the fourth round that says fixed, and a shared-prefix pair reads the same in the table. With the five sample names the table is clean (`crop-short-1280.png`), so the owner sees the fault only with a real long name.
- Run 16 M2: reproduced the old fault first (it is gone at 1280), so I count it fixed, not "claimed fixed".
- Dropped: 11 px unloaded-slot label (low, carried). Stop ignored in the first half second (low). Back after a row click leaves the app (the mock uses replaceState; not counted). "nextStep none" in `flows.out` (the script went to about:blank; `howto.out` shows the how-to opens). The 3 line wrap of the tag at 390 (low L13: the phone width is a practice default for a Mac app).
- Not a finding: Roster and Ledger differ by 3 minutes in "last check" (L14, the samples differ). "Found" in Rules counts all time while the headline counts open leaks (the header says Found; fine).

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake and job | pass; job named above | this file |
| P1 capture, 9 states x 3 views x 2 widths x 2 themes | pass, 108 pages probed, 0 console or page errors | `matrix.json`, `texts.json`, `sweep.log`, `s/*.png` |
| P2 lane 1 taste and defaults | finding: low only (tile row template); no gradient, glow or decorative dots | `s/full-home-1280-light.png` |
| P2 lane 2 information and data truth | pass for numbers; low L14, L11 | `texts.json` |
| P2 lane 3 states | pass: 9 states, no code word, h1 on all, Check all now to Stop and back | `stop.out`, `flows.out` |
| P2 lane 4 interaction | pass for tab walk and focus (2 px solid outline on every control); L1 open | `flows.out` |
| P2 lane 5 motion and delight | pass: reduced motion leaves 0 running animations (`z320.out` anim 0) | `z320.out` |
| P2 lane 6 design-system drift | finding: M1 (the table link does not follow the cell width the tag rule expects); one stylesheet, one button style | `crop-long-1280.png` |
| P2 lane 7 copy and brand | pass: plain words, sentence case | `texts.json` |
| P2 lane 8 landing narrative | does not fit: not a landing page | none |
| P2 lane 9 3D and canvas | does not fit: no canvas | none |
| P2 lane 10 access and performance | pass for contrast, targets, console, h1; low 11 px label, px font sizes | `matrix.json`, `zoom.out` |
| P2 lane 11 workflow UX | pass: next step on the row, how-to in place | `howto.out` |
| P2 lane 12 responsive | finding: M1, L13; no sideways overflow at 1280, 390, 320 at 200 percent | `z320.out`, `long2.out` |
| P2 lane 14 product and outcome | finding via M1; owner's words answered above | this file |
| P2 native Mac window (menu bar extra and window against Apple's Human Interface Guidelines) | not run: the design runbook has no lane for a native Mac window that a headless browser can run, and this is an HTML mock, not a Swift app. Hand notes: the panel opens from a menu bar button named with the state, closes on Escape and returns focus to the button; an outside click does not close it (L1); the window has traffic lights and a segmented view switch; the panel has no way to open the window | `flows.out`, `menu-full-1280.png` |
| A1 five-second test | pass on Home in all 9 states | `s/*.png` |
| A2 can I rest | pass: Thin, All clear, One not read say "No leaks open" or "Nothing open, but not every repository was read" | `texts.json` |
| A3 is anything red | pass | `s/full-home-1280-light.png` |
| A4 distant read, then click in | pass: 22 px headline, row action opens the how-to | `howto.out` |
| A5 reconcile | pass for numbers; low L14, L11 | `texts.json` |
| A6 lying signal | pass: unconfirmed leak never counted as open or clear on three screens; unknown values read Unknown | `texts.json`, `menu-full-1280.png` |
| A7 stranger explainer | pass | `texts.json` |
| A8 trace the logic | pass: line under the list says what was checked and when | `texts.json` |
| A9 first-time visitor | pass: one primary action | `s/full-home-1280-light.png` |
| A10 expert in a hurry | pass for tab walk; no shortcut keys | `flows.out` |
| A11 hostile network | does not fit: local samples; Engine off covers the engine being down | `texts.json` |
| A12 10x and 0x, long names | finding: M1, L13; 0x pass (Empty, No record, Thin); 10x not run (fixed samples) | `crop-long-1280.png`, `texts.json` |
| A13 tab away and back | does not fit: no clock; ages fixed in the samples | none |
| A14 refresh | pass: state, theme, view and repository live in the query string | `flows.out` rowClick |
| A15 double click, back, deep link | pass for deep link (108 loaded by address) and Check all now to Stop | `stop.out` |
| A16 wrong order | does not fit: no multi-step flow with an order | none |
| A17 pre-mortem | done: the wrong decision comes from a clipped name that hides which repository leaks (M1) | this file |
| A18 remove one | finding: low (tiles repeat list and log) | `s/full-home-1280-light.png` |
| A19 cheap or expensive | pass at 1280 (run 16 M2 gone); low L13 at 390 | `crop-short-1280.png` |
| A20 error-looking layout | finding: M1 (a name cut flush against a tag reads as a rendering error); the empty lower part of Repositories and Rules is normal for a list | `crop-long-1280.png` |
| A21 different concept | pass: list plus chart and log, apart from Ledger's one column and Grid's matrix | `cmp-ledger-full.png`, `cmp-grid-full.png` |
| A22 who calls whom | does not fit: no system diagram | none |
| A23 code or AI | does not fit: no model output on the page | none |
| A24 self-diagnosis | pass: Engine off says the engine does not answer and offers Try again | `menu-offline-1280.png`, `texts.json` |
| A25 honest to what is built | finding: low L12 (offline key missing from README), L15 (older checks named, not reachable); the round 23 note "ends in an ellipsis inside its own cell" is not what the page shows (M1) | `docs/look/README.md`, `crop-long-1280.png` |
| A26 two layers, one language | does not fit: no 3D layer | none |
| A27 adversarial text | not run: all text is fixed sample text; escaping goes through `esc()`, read but not exercised | `docs/look/shared/data.mjs` |
| A28 reduced everything | reduced motion pass; text resize finding low (L13, L2); forced colours, print and scripts off not run (time box) | `z320.out`, `zoom.out` |
| A29 bar page test | does not fit: not a tool page | none |
| A30 old way | pass: native buttons, details and summary | `docs/look/roster/view.mjs` |
| P3 judge | done: 0 blocker, 0 high, 1 medium, low items listed | this file |
| P4 skeptic | done, see above | this file |
| P5 improve | not run: report only | none |
| P6 verify, P7 report | done: run 16 M2 fixed, run 16 M1 not fixed; L11, L12, L14, L1 open | table at the top |

COUNTS {"blocker":0,"high":0,"medium":1,"unanswered":0}

Gate: FAIL (0 blocker, 0 high, 1 medium open)
