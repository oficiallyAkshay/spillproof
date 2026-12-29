Gate: FAIL (0 blocker, 0 high, 3 medium open)

# Roster, design review run 14

Direction: Roster of the Spillproof look (`docs/look/roster` with `docs/look/shared`). FULL run of the design runbook by one independent reviewer, December 29, 2026. Build under review: commit 04d2005 (round 17). Read only: no page file was changed. Pictures, probes and scripts: `.review/run14-roster/` (not committed). Served on port 8852 by a static server; one headless Chromium, one page at a time, closed at the end. The probe command `true` ran without refusal.

Method: 9 states (full, thin, empty, clear, leak, norecord, unread, offline, running) x 3 views x 1280 and 390 x light and dark = 108 pages. Each page got a DOM probe (sideways overflow, elements past the edge, text under 12 px, targets under 24 px, text contrast at 4.5 or 3 for large text, console and page errors, h1 count) and its full text was saved (`matrix.json`, `texts.json`, `sweep.cjs`, `sweep.log`). Flows: Check all now, Stop, menu bar panel for 5 states, tab walk, reduced motion, forced colours, 320 wide at 200 percent font, repository click, how-to, long names (`flows.json`, `flows.cjs`, `stop.cjs`, `long.cjs`, `zoom.cjs`, `howto.cjs`). Other two directions opened for the copy check (`cmp-grid-full.png`, `cmp-ledger-full.png`). `node --test test/look.test.mjs`: 14 of 14 pass (`test.txt`). I also scanned the text of all 108 pages for "undefined", "NaN", "null" and "[object": none.

Pictures I looked at: Full Home 1280 light and dark, Full Home 390 dark and 390 scrolled to the chart, Leak Home, Full Repositories, Full Rules, Full menu panel, long-name Home at 1280, 390 and 320 at 200 percent, Ledger and Grid Full. Other states were probed and read as text.

Job (P0): show whether a leak is open, what to do about it, and what was checked. Surface: native Mac app mock in HTML. Person: the owner glancing at the menu bar, then opening the window. Source: `docs/look/README.md` and the ticket idea (not inferred from code).

## Run 13 findings, checked on the served page

| Run 13 | Now | Evidence |
|---|---|---|
| H1 "undefined" in the fourth tile (Thin, All clear, One not read) | fixed: the tile reads "0 leaks open now" in all 12 renders; no code word on any of 108 pages | `texts.json`, `s/thin-home-1280-light.png` text |
| M1 unconfirmed leak shown as confirmed in Repositories detail and menu panel | fixed: Repositories detail says "Not confirmed: the last check could not read it" with Give read access; the menu panel lists sample-api once and sample-site with "Not confirmed: not read" and Give read access, same action as Home | `flows.json` (`rowClick`, `menu-full-1280`), `menu-full-1280.png` |
| M2 no h1 in Engine off | fixed: h1 count is 1 on all 108 pages | `matrix.json` |
| M3 README names a chart that is not there | partly fixed: a chart is now drawn (see M3 below); the README row still describes the old layout (see M3 below) | `s/full-home-1280-light.png`, `docs/look/README.md` line 8 |
| L1 click outside does not close the panel | still open (low) | `zoom.cjs` output, `flows.json` |
| L2 all font sizes in px | still open (low): root 200 percent leaves h1 22 px, rows 13 px, buttons 12 px | `zoom.cjs` output |
| L3 "5 leaks found" has no window on the tile | still open (low) | `s/full-home-1280-light.png` |
| L4 no Checking row in the log after Check all now | still open (low): the log keeps five rows while the pill says "Checking 0 of 5" | `flows.json` (`afterStart`) |

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| M1 | medium | Home, repository list, any repository whose name is long (tested with an 80 character name, GitHub allows 100) | At 1280 the name runs under the state tag and the action button: "Leak open" is covered by "Replace the secret" and only a sliver of the tag shows, so the state of the leaking repository is hidden. At 390 the name does not wrap and does not end in an ellipsis; it runs off the right edge of the window. No sideways page scroll, so the probe stays green. Sample names are short, so only a changed name shows it (I rewrote `sample-api` in the answer with a request filter; no file changed). | A12 long names, F13 phone text, one fact hidden by another | `long-1280.png`, `long-390.png`, `long.cjs` |
| M2 | medium | Home, states Leak open and All clear (and Thin when more checks exist) | The first tile says "3 checks run" (Leak open) and "9 checks run" (All clear), but the log has 1 and 2 rows and no line says "1 of 3 on record" or "2 of 9". Full and Check runs do have the line. In Leak open the chart also shows an empty left slot "Dec 13 to Dec 19" with no word that says why it is empty. The samples disagree with themselves here (`status/leak-open` runs 3, `runs/leak-open` page total 1; `status/all-clear` runs 9, `runs/all-clear` total 2); the README names other sample faults but not this one. The page draws one number it cannot back with rows and does not say so. | A5 reconcile, A25 honest to what is built | `texts.json` keys `leak-home-1280-light`, `clear-home-1280-light`, `leak-home-1280-light.png` |
| M3 | medium | `docs/look/README.md` line 8 (Roster row) | The row says Roster is "a sidebar and a page for each repository" with "a table of checks with an inline bar of the finds". The served page has no sidebar (Home is a list left and a log right; Repositories is a table with a detail pane) and the bar is a separate strip of day slots above the table, not inline in it. The round 15 note in the README does not fix the row. | README maintenance (stale README), A25 | `docs/look/README.md`, `s/full-home-1280-light.png`, `s/full-repos-1280-light.png` |
| L5 | low | Home, Full | One panel says "6 of 12 checks on record. Older ones are not loaded." and ends with "5 of 12 checks shown." Both are true (the sample's running row is left out in Full) but a reader asks which check is missing. The running row shows in the Check runs state. | A5 | `texts.json` `full-home-1280-light`, `running-home-1280-light` |
| L6 | low | Home, Full | The chart and the table draw the same five checks twice: day slots with the found count, then rows with the found count. The chart adds the trend and the empty shapes for stopped and failed; the table adds time and word. One of the two could go. | A18 remove one | `s/full-home-1280-light.png` |
| L7 | low | Repositories | The list order is lib, api, kit, site, docs (sample order). Home puts the leaking repository first. A leak sits second, and the detail pane opens on it, but the order differs from Home. | A19 | `s/full-repos-1280-light.png` |
| L8 | low | Home chart | The rotated label "Dec 13 to Dec 15 not loaded" is 11 px (the only text under 12 px in 108 pages; 8 renders). It carries the only explanation of the hatched slot. | F13.11 phone floor (library rows F19.10 allow 11 px for a label) | `sweep.log` |
| L9 | low | Stop | A click on Stop in the first half second after Check all now does nothing and says nothing (a guard against a double click). After that moment Stop works: "Stopped" and Check all now return, focus stays in place. | A15 | `stop.cjs` |
| L10 | low | Offline Rules | The Found column is blank for all seven rows; the note above explains it. | A24 | `texts.json` `offline-rules-1280-light` |

Low items are not counted in the gate. L1 to L4 of run 13 stay open and are listed in the table above.

## Numbers checked against `contract/samples`

| Number on the page | Sample | Result |
|---|---|---|
| Full: 5 repositories, 12 checks, 5 leaks found | `status/full` totals, `repositories/full` totals | match |
| Full: "1 leak is open, 1 not confirmed", tile "1 leak open now" | `status/full` open_now 2 (sample-api, sample-site); `repositories/full` says sample-site is unreadable | page splits 2 into 1 and 1; by design of round 15; the same split on Home, Repositories and the menu panel |
| Full: "Last check 1 h 30 min ago. It found 2 leaks." | `report/full` | match |
| Full log: Dec 20 2, Dec 19 0, Dec 18 Unknown, Dec 17 Unknown, Dec 16 0 | `runs/full` rows | match; the running row is left out in Full (L5) |
| Full chart: slots Dec 16 to Dec 20 with 0, stopped, failed, 0, 2; Dec 13 to Dec 15 not loaded | `runs/full` | match |
| Leak: 2 repositories, 3 checks, 1 leak found, 1 open now | `status/leak-open`, `repositories/leak-open` | match to `status`; `runs/leak-open` has 1 check (M2) |
| Thin: 1 repository, 1 check, 0 found, 0 open now | `status/thin` | match |
| All clear: 3 repositories, 9 checks, 0, 0 | `status/all-clear` | match to `status`; 2 rows (M2) |
| One not read: 2 repositories, 9 checks, 0 open, "Nothing open, but not every repository was read" | `status/*`, `repositories/unread` | match |
| Rules: Key or token 3, File to keep private 2, others "None in the repositories read" | `status/full` by_kind | match |

## Answers by name

Information design: Home opens on one sentence, then four tiles, then a repository list on the left and the checks on the right. The repository list answers "what is the state of each thing" with one row each and an action at the right; it works at 1280 and 390. The unconfirmed leak is now told the same way on Home, Repositories and the panel. The four equal tiles are still a hero-metric template; "5 repositories watched" and "12 checks run" never change what the owner does, and "1 leak open now" repeats the headline. The one wrong-number fault of run 13 is gone; the remaining number faults are the unexplained "3 of 1" and "9 of 2" (M2).

Data visualization: Home now has a chart: one slot a day, a bar for the found count, a flat line for a clear check, a dashed box with an icon for a failed or stopped check, a hatched slot for checks not loaded. It answers "how often it found something" without counting rows. Direct labels, no legend needed, colour never alone (every slot has an icon or a number). Weak points: it repeats the table (L6), the hatched slot label is 11 px (L8), and in Leak open and All clear the empty slots have no explanation (M2). No axis lies: bar height is drawn from the found count.

Actionability: the next step sits on the row beside the leak, with a how-to that opens in place ("Make the old secret invalid and issue a new one: removing it from the code is not enough. Then check again.") and a Check again button. One primary action in the window, Check all now, which turns into Stop and keeps focus. Gaps: no "check this repository only" although the contract has that scope; the panel's click-outside does not close it (L1 of run 13).

The owner's words (README and ticket idea):

| Asked | Where it is on the page | Verdict |
|---|---|---|
| What is watched | Repository list, "5 repositories watched" | yes |
| How often invoked | "12 checks run", chart, log | yes |
| How often found something | "5 leaks found", Found column, bar chart | yes; the chart now shows it (run 13 said no); M2 for the states where tile and rows differ |
| How many repositories | tile and list | yes |
| Current state of any leak per repository | tag and sentence on each row, same on three screens | yes |
| Home with history or graph | chart and log table | yes, both |
| A repository view | Repositories, table plus detail | yes |
| A rules view | Rules, what each check looks for and how many it found | yes |

## Same layout in other directions or an earlier round

I opened Ledger and Grid Full at 1280 and compared.
- Chart-left and totals-right: not found in Roster. Roster has list left, chart and log right; Ledger is one column with a bar in each row; Grid is a check-by-repository matrix with a To do band. Not copied.
- Open-leak rows: Roster draws every repository in the same row shape (name, tag, one sentence, action at the right). Ledger's "Open now" box and Grid's "To do" cards show only what is open, with the same yellow "Not confirmed: the last check could not read ..." line. The three share the headline sentence, the tags, the action button and the window shell from `docs/look/shared`; that is the design system, not a copied layout. Ledger's "Open now" rows and Roster's leak rows are close cousins; the difference is that Roster lists clear repositories too.
- Repository chips: one shared tag component; Roster uses it in list rows, Grid in column heads, Ledger in the log. Not copied.
- Older round: the four-tile row comes from round 13 and is still the template look (L6 and the information design answer). The unused chart code of round 15 is now in use. No older layout is shown that a person looks at, apart from the tiles.

## Skeptic (P4)

Each finding was loaded again from the address and re-read.
- M1: the long name is my input; I rewrote the name in the answer of the sample request and changed no file. Kept at medium because the check of long names is a named question, the tag that is hidden is the state of the leaking repository, and GitHub allows names to 100 characters. If the owner's repositories are all short, this would be low. Seen in two pictures (1280 and 390).
- M2: loaded twice (sweep and the picture of Leak open). The sample disagreement is real (status vs runs page total), so the number on the tile is right to `status`; the fault is that the page does not say that the log holds fewer. Kept at medium: it is the same kind of line Full already draws, so the fix is small and the missing line looks like lost data.
- M3: read the README and the pages again; no sidebar anywhere (`s/full-repos-1280-light.png`). Kept at medium, as run 13 did for the same kind of stale row.
- Dropped: "6 of 12 on record" against "5 of 12 shown" was first a medium; the skeptic read the sample (the running row is in `runs/full` and is left out on purpose), both statements are true, and the reader still can recover the meaning. Now L5.
- Dropped: Stop doing nothing at 300 ms; it was my script clicking inside the guard. After 800 ms Stop works. Now L9 only as a silent guard.
- Dropped: the lighter strip behind Check all now in the menu panel (a 1 px tone difference); not a finding.
- Dropped: back button leaves the app after a row click (`back` is about:blank); it is a mock window with replaceState; not checked further.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake and job | pass; job named above, from the ticket idea and README | this file |
| P1 capture, 9 states x 3 views x 2 widths x 2 themes | pass, 108 pages probed, 0 console or page errors | `matrix.json`, `texts.json`, `s/*.png` |
| P2 lane 1 taste and defaults | finding: four-tile row is a hero-metric template (low, in L6 and the information answer); no gradient, glow or decorative dots | `s/full-home-1280-light.png` |
| P2 lane 2 information and data truth | finding (M2, L5); numbers table above | `texts.json` |
| P2 lane 3 states | pass: 9 states, no code word, h1 on all; Check all now to Stop and back passes | `flows.json`, `stop.cjs` |
| P2 lane 4 interaction | pass for the tab walk and focus (every control has a 2 px solid outline; order: chips, menu bar button, Home, Repositories, Rules, Check all now, rows in reading order); L1 open; L9 | `flows.json` |
| P2 lane 5 motion and delight | pass: reduced motion leaves no running animation | `flows.json` (`reduced` empty) |
| P2 lane 6 design-system drift | pass: one stylesheet, one button and one tag style; the unconfirmed leak is drawn one way on three screens | `menu-full-1280.png` |
| P2 lane 7 copy and brand | pass: plain words, sentence case, no em dashes seen | `texts.json` |
| P2 lane 8 landing narrative | does not fit: not a landing page | none |
| P2 lane 9 3D and canvas | does not fit: no canvas | none |
| P2 lane 10 access and performance | pass for contrast (0 failures at 4.5 or 3), targets (none under 24 px), no console errors, h1 on every page; L8 (one 11 px label); L2 of run 13 open | `matrix.json`, `sweep.log` |
| P2 lane 11 workflow UX | pass: next step on the row, how-to opens in place | `howto-open.png` |
| P2 lane 12 responsive | finding: M1 (long names); no sideways overflow in 108 pages, nor at 320 wide at 200 percent | `matrix.json`, `long-390.png`, `z200-*.png` |
| P2 lane 14 product and outcome | finding (M2, M3); questions answered above | this file |
| P2 native Mac window (menu bar extra and window against Apple's Human Interface Guidelines) | not run: the runbook has no lane for a native Mac window, and this is an HTML mock, not a Swift app. Hand notes only: the panel opens from a menu bar button with a name that says the state ("Spillproof, 1 leak open, 1 not confirmed"), takes Escape and returns focus; a click outside does not close it (L1 of run 13, open); the window has traffic lights and a segmented view switch. | `flows.json`, `menu-full-1280.png` |
| A1 five-second test | pass on all 9 states (headline in the first line, red for a leak) | `s/*.png`, `texts.json` |
| A2 can I rest | pass: Thin, All clear and One not read now read "No leaks open" or "Nothing open, but not every repository was read" with a 0 | `texts.json` |
| A3 is anything red | pass | `s/full-home-1280-light.png` |
| A4 distant read, then click in | pass: headline 22 px, row action opens the how-to | `howto-open.png` |
| A5 reconcile | finding (M2, L5) | `texts.json` |
| A6 lying signal | pass: unconfirmed leak never counted as open or clear on any of three screens | `flows.json` |
| A7 stranger explainer | pass | `texts.json` |
| A8 trace the logic | pass: the line under the list says what was checked and when | `texts.json` |
| A9 first-time visitor | pass: one primary action | `s/full-home-1280-light.png` |
| A10 expert in a hurry | pass for the tab walk; no shortcut keys exist | `flows.json` |
| A11 hostile network | does not fit: the page reads local samples; Engine off covers the engine being down | `s/offline-home-1280-light.png` |
| A12 10x and 0x, long names | finding: M1 for long names; pass for 0x (Empty, No record, Thin); 10x not run (the data is fixed samples; one name was rewritten, no count was raised) | `long-1280.png`, `texts.json` |
| A13 tab away and back | does not fit: no clock; ages are fixed in the samples | none |
| A14 refresh | pass: state, theme, view and repository live in the query string (the row click wrote `view=repos&repo=sample-site`) | `flows.json` (`rowClick`) |
| A15 double click, back, deep link | pass for deep link (108 loaded by address) and for Check all now to Stop; L9; back after a row click leaves the app (not counted) | `flows.json`, `stop.cjs` |
| A16 wrong order | does not fit: no multi-step flow with an order | none |
| A17 pre-mortem | done: the wrong decision would come from a long name hiding the state (M1) or from a count the log does not back (M2) | this file |
| A18 remove one | finding: low (L6, and two tiles that repeat the list and the log) | `s/full-home-1280-light.png` |
| A19 cheap or expensive | finding: low (L7, order differs from Home); the unconfirmed leak is one design on three screens | `s/full-repos-1280-light.png` |
| A20 error-looking layout | pass: the empty lower part of Repositories and Rules is normal for a list | `s/full-repos-1280-light.png` |
| A21 different concept | pass: repository list with chart and log, apart from Ledger's one column and Grid's matrix; leak rows close to Ledger's (see the comparison) | `cmp-ledger-full.png`, `cmp-grid-full.png` |
| A22 who calls whom | does not fit: no system diagram | none |
| A23 code or AI | does not fit: no model output on the page | none |
| A24 self-diagnosis | pass on the states; low L10 (blank Found column in Engine off Rules) | `s/offline-home-1280-light.png` |
| A25 honest to what is built | finding: M3 (README row); M2 (unnamed sample fault) | `docs/look/README.md` |
| A26 two layers, one language | does not fit: no 3D layer | none |
| A27 adversarial text | not run: all text is fixed sample text, no hostile input fed; escaping goes through `esc()`, read but not exercised | `docs/look/shared/data.mjs` |
| A28 reduced everything | reduced motion pass; forced colours picture taken (`forced.png`), not studied; text resize low (L2 of run 13, open); print and scripts off not run (time box) | `flows.json`, `forced.png`, `zoom.cjs` |
| A29 bar page test | does not fit: not a tool page | none |
| A30 old way | pass: details and summary and native buttons are used | `docs/look/roster/view.mjs` |
| P3 judge | done: 0 blocker, 0 high, 3 medium, 7 low listed (L1 to L4 of run 13 plus L5 to L10) | this file |
| P4 skeptic | done, see above | this file |
| P5 improve | not run: report only | none |
| P6 verify, P7 report | done: run 13 H1, M1, M2 fixed on the served page, M3 partly (a new README fault), L1 to L4 still open | table at the top |

COUNTS {"blocker":0,"high":0,"medium":3,"unanswered":0}

Gate: FAIL (0 blocker, 0 high, 3 medium open)
