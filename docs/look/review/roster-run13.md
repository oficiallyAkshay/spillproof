Gate: FAIL (0 blocker, 1 high, 3 medium open)

# Roster, design review run 13

Direction: Roster of the Spillproof look (`docs/look/roster` with `docs/look/shared`). FULL run of the design runbook by one independent reviewer, December 29, 2026. Build under review: commit 3396abc (round 15). Read only: no page file was changed. Pictures, probes and scripts: `.review/run13-roster/` (not committed). Served on port 8842 by a static server; one headless Chromium, one page at a time, closed at the end.

Method: 9 states (full, thin, empty, clear, leak, norecord, unread, offline, running) x 3 views x 1280 and 390 x light and dark = 108 pages. Each page got a DOM probe (sideways overflow, elements past the edge, text under 12 px, targets under 24 px, text contrast against the first opaque background at 4.5 or 3 for large text, console and page errors, h1 count) and its full text was saved. Results: `matrix.json`, `texts.json`, `sweep.cjs`. Flows (Check all now, Stop, menu bar panel, tab walk, reduced motion, forced colours, 320 wide, repository click, how-to): `flows.json`, `flows.cjs`, `howto.cjs`. Other two directions opened for the copy check: `cmp-grid-full.png`, `cmp-ledger-full.png`. `node --test test/look.test.mjs`: 14 of 14 pass (see H1: the test passes while the page draws "undefined").

Pictures I looked at: Full Home 1280 light and dark, Full Home 390, Full Repositories 1280, sample-site detail, Thin, One not read, Check runs, Engine off, Full menu panel (1280), 320 wide Home, 1280 with root font set to 200 percent. Other states and the Rules view were probed and read as text only.

Job (P0): show whether a leak is open, what to do about it, and what was checked. Surface: native Mac app mock in HTML. Person: the owner glancing at the menu bar, then opening the window. Source: `docs/look/README.md` and the ticket idea. The job is confirmed by the ticket idea, not inferred from code.

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| H1 | high | Home, states Thin, All clear, One not read (12 renders: 3 states x 2 widths x 2 themes) | The fourth tile reads "undefined" with the label "open now". Source: `view.mjs` line 96 draws `headline(d).open`, and `headline()` returns `open` only when a leak is open; for the clear and partial tones it is undefined. The calm states, where the owner most needs a plain "0", show a code word as a number. `node --test test/look.test.mjs` still passes 14 of 14, so the "every number is in the samples" test does not look at tile text. Seen in the sweep text and in two separate pictures. | A5 reconcile, A6 lying signal, a wrong number (high by the runbook) | `texts.json` keys `thin-home-*`, `clear-home-*`, `unread-home-*`; `s/thin-home-1280-light.png`; `s/unread-home-1280-light.png` |
| M1 | medium | Repositories detail of sample-site (Full), and the menu panel (Full) | Round 15 says an open leak in a repository that could not be read is "counted apart, never as open". Home does it ("1 leak is open, 1 not confirmed", "Not confirmed: the last check could not read it", action Give read access). Two other places do not. (a) Repositories, sample-site: a warning says "Spillproof cannot read this repository", and under it a section "Open now" lists "File to keep private Open 2 h" with the action "Remove it from the files", while the same panel says Leaks found "Cannot read". No "not confirmed" word. (b) Menu panel: sample-site is listed in the leak list beside sample-api with "File to keep private · open 2 h" and the action "Remove it from the files", no "not confirmed" word, and a different action than Home gives for the same row. The panel also lists sample-api twice (leak list, then repository list). One fact, two stories, three screens. | A5 reconcile, A6 lying signal, A19 one layout idea per screen | `repos-site.png`, `menu-full-1280.png`, `flows.json` (`menu-full-1280`, `rowClick`) |
| M2 | medium | Home, state Engine off (4 renders: light and dark, 1280 and 390) | No h1 and no headline. Home shows a yellow box "The check engine does not answer" under a title-bar pill, and nothing else. Every other state, and the other two views of this state, have exactly one h1. This was open in run 10 (L8), run 11 (M1) and run 12 (M4) and is still open in round 15. The reader of the accessibility tree gets no page title on the first screen of the app. | A1 five-second test, heading structure | `matrix.json` (`offline-home-*`, h1 0), `s/offline-home-1280-light.png` |
| M3 | medium | Home, all states; `docs/look/README.md`; `view.mjs` | The README table says Roster has "A table of checks with an inline bar of the finds". The page has no bar and no chart: Home shows a table with a number in the Found column. The chart code (`strip()` and `history()`, about 45 lines, plus `.sb` and `.strip` CSS) is in `view.mjs` and `style.css` but nothing calls it. The ticket asks for "history of runs or graph"; the table is a history, so the ask is met in part, but there is no way to see the trend of how often a check found something (5 found in 12 checks) at a glance, and the README states a chart that is not there. | README maintenance, dead code (the two kinds in the rules), data visualization | `view.mjs` lines 30 to 70 (no caller), `s/full-home-1280-light.png` |
| L1 | low | Menu panel | A click outside the panel does not close it (still open after a click in the window). Escape closes it and returns focus to the menu bar button. Same as run 12 L1. | A10 | `flows.json` (`afterOutsideClick` 1, `afterEsc` 0) |
| L2 | low | All CSS | Every font size is in px (33 declarations, none in rem). A change of the root text size does not move any text (1280 at root 200 percent looks the same as 100 percent). Browser zoom and a 320 wide window do work with no sideways overflow. Run 12 M3 (clipping at 200 percent) is gone for that reason; the fix was no reflow, not a fit. | A28, text resize | `z200-1280.png`, `z200-full-home.png`, `flows.json` (`z200-*`) |
| L3 | low | Home tiles | "5 leaks found" has no window on the tile; the window "Dec 13 to Dec 20" is on the log heading, far from it, and the line under the list says "It found 2 leaks" for the last check. The three numbers are all right against the samples, but a reader must connect the scopes. | A5 | `s/full-home-1280-light.png` |
| L4 | low | Home after Check all now | The pill changes to "Checking 0 of 5" and Stop takes focus (pass), but the log gets no "Checking" row until the sample state "Check runs" is chosen; the page shows the old five rows while a check runs. | A15 | `flow-started.png`, `flows.json` (`afterStart`) |

Low items are not counted in the gate.

## Numbers checked against `contract/samples`

| Number on the page | Sample | Result |
|---|---|---|
| Full: 5 repositories, 12 checks, 5 leaks found | `status/full` totals runs 12, leaks_found 5; `repositories/full` totals 5 | match |
| Full: "1 open now" and "1 leak is open, 1 not confirmed" | `status/full` open_now 2 (sample-api, sample-site); `repositories/full` says sample-site is unreadable | page splits 2 into 1 and 1; by design of round 15 and named in the README as a sample fault |
| Full: "Last check 1 h 30 min ago. It found 2 leaks." | `report/full` started 08:00Z, totals.total 2, generated 09:30Z | match |
| Full log rows (Dec 20 to Dec 16, found 2, 0, Unknown, Unknown, 0), "5 of 12" | `runs/full` size 6, total 12; the 09:00 "running" row is left out of Full | match for 5 rows; Check runs shows 6 of 12 |
| Full Repositories: sample-api Finds 2, By kind key 1 and file 1 | `repositories/full` | match |
| Leak: 2 repositories, 3 checks, 1 leak found, 1 open now | `status/leak-open`, `repositories/leak-open` | match |
| Rules found: Key or token 3, File to keep private 2, others "None in the repositories read" | `status/full` by_kind | match |
| Thin, All clear, One not read: "open now" | `status/*` open_now 0 | FAIL, page draws "undefined" (H1) |

## Question answers (named)

Information design: the page opens on one sentence (headline), then four tiles, then a repository list on the left and a log on the right. The left list answers "what is the state of each thing" in one line per repository and puts the leaking one first, with its action at the right; this part works and reads fast at 1280 and at 390. The four tiles are a hero-metric template (large number above a small label, four equal cards) and two of them (5 repositories, 12 checks) never change a decision. Wrong number in three states (H1). Known sample faults are shown as the samples say them, and the README names them.

Data visualization: there is none on Home. The only chart code is unused (M3). The log table puts the result as a coloured tag and the count as a right-aligned number, which is readable, but the owner's "how often it found something" has to be counted by eye. No chart is a defect only because the README says there is one; otherwise it is a missed chance. Colour is never the only signal (every tag has an icon and a word).

Actionability: the next step sits on the row, beside the leak, as a native disclosure with a plain how-to and a "Check again" button (opened and read: "Make the old secret invalid and issue a new one ... Then check again."). One primary action per window, Check all now, which becomes Stop and keeps focus. Gaps: Home and Repositories have no "check this repository only" although the contract has that scope; the unreadable row says Give read access but offers no step to take (the how-to text sits behind the disclosure, not opened here for that row). Where an unconfirmed leak shows a different action in different places (M1) the owner cannot tell which one to do.

The owner's words (README and ticket idea): watched, how often invoked, how often found something, how many repositories, current state per repository, Home with history or graph, a repository view, a rules view.

| Asked | Where it is on the page | Verdict |
|---|---|---|
| What is watched | Repository list, "5 repositories watched" | yes |
| How often invoked | "12 checks run" and the log | yes, as a count and a list |
| How often found something | "5 leaks found" and a Found column | yes, but no graph (M3) and a wrong "open now" in calm states (H1) |
| How many repositories | tile and list | yes |
| Current state of any leak per repository | tag and sentence on each row | yes on Home; inconsistent in Repositories detail and the menu panel (M1) |
| Home with history or graph | log table | history yes, graph no |
| A repository view | Repositories, table plus detail | yes |
| A rules view | Rules, table of what each check looks for and how many it found | yes |

## Same layout in other directions or an earlier round

I opened Grid and Ledger Full at 1280 (`cmp-grid-full.png`, `cmp-ledger-full.png`) and compared.
- Chart-left and totals-right: not found in Roster. Roster has list-left and log-right; Ledger is one column; Grid is a matrix. Not copied.
- Open-leak rows: Roster's rows (name and tag, one sentence, action at the right) and Ledger's "Open now" rows (name, sentence, action at the right, yellow "Not confirmed" line) have the same bones. They differ in that Roster draws every repository, with clear ones, in the same rows. The yellow "Not confirmed: the last check could not read it" line, and the chip tags, come from one shared file (`shared/parts.mjs`) in all three; that sharing is the design system, not a copied layout. A reader who only sees the Ledger and Roster leak rows side by side would call them close cousins. I mark this "no copy found, close in the leak rows".
- Repository chips: the same tag component in all three; Roster uses them for state in a list, Grid in a column head. Not copied.
- Older round: round 13 introduced the list-and-log Home and round 15 changed the rows to name, state, one sentence, actions; the four-tile stat row survives from round 13 (README row of run 11). The unused chart code is a leftover of a round before 15 (M3). No older layout is shown that a person looks at.

## Skeptic (P4)

Each finding was loaded again from the address and re-read.
- H1: seen in the sweep text (12 pages), in `thin-home-1280-light.png` and `unread-home-1280-light.png` (two separate loads), and in the code. Kept at high: it is a wrong number on a calm state, a state a person reaches every week. Not a forced state: Thin, All clear and One not read are each a sample of the contract. The tone "partial" and "clear" are the real states of the app.
- M1: loaded twice (flows run and `repos-site.png`). The Repositories case is plain text on the page. Kept at medium: the contract samples themselves contradict each other for sample-site (the README says so), but the rule of round 15 is on the page's side and it is broken in two of three places.
- M2: four renders, same result. Kept at medium; open for three rounds.
- M3: confirmed by search: nothing calls `history()` or `strip()`. Kept at medium for the false README row; if the README is corrected and the dead code removed, the chart gap alone would be low because the ticket says "history or graph".
- Dropped: "5 of 12 on Full but 6 of 12 on Check runs" (the 09:00 running row is in the sample and is shown only in the running state; arithmetic is right). Dropped: different counts in the tile and the line under the list (different scopes, only L3). Dropped: the sample faults in the README (named by the README; the page draws each sample as it is).
- No finding rests on a fixture alone except M1(b), which uses the Full sample; it is the same sample Home uses, so the page can follow one rule across screens.

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake and job | pass; job named above, from the ticket idea and README | this file |
| P1 capture, 9 states x 3 views x 2 widths x 2 themes | pass, 108 pages probed | `matrix.json`, `texts.json`, `s/*.png` |
| P2 lane 1 taste and defaults | finding: four-tile hero-metric row (low, part of H1 and L3 discussion); no gradients, glow or decorative dots found | `s/full-home-1280-light.png` |
| P2 lane 2 information and data truth | finding (H1, M1, L3); numbers table above | `texts.json` |
| P2 lane 3 states | finding (H1, M2); Check all now to Stop and back passes | `flows.json` |
| P2 lane 4 interaction | pass for tab walk and focus (every control has a 2 px solid outline; order: chips, menu bar button, Home, Repositories, Rules, Check all now, rows in reading order); L1, L4 | `flows.json` |
| P2 lane 5 motion and delight | pass: reduced motion leaves no running animation; no motion library | `flows.json` (`reduced` empty) |
| P2 lane 6 design-system drift | finding: M1 (one fact drawn three ways), M3 (unused chart style); one stylesheet and one button style otherwise | `view.mjs`, `style.css` |
| P2 lane 7 copy and brand | pass: plain words, sentence case, no em dashes seen; "Not confirmed" explained on the row | `texts.json` |
| P2 lane 8 landing narrative | does not fit: not a landing page | none |
| P2 lane 9 3D and canvas | does not fit: no canvas | none |
| P2 lane 10 access and performance | pass for contrast (0 failures at 4.5 or 3), targets (none under 24 px), text (none under 12 px), no console or page errors; finding M2 (no h1); L2 | `matrix.json` |
| P2 lane 11 workflow UX | pass: next step on the row, side effect named by the how-to; gap noted under Actionability | `howto-open.png` |
| P2 lane 12 responsive | pass at 1280, 390 and 320: no sideways overflow in any of 108 pages | `matrix.json`, `z200-*.png` |
| P2 lane 14 product and outcome | finding (M3, M1); questions answered above | this file |
| P2 native Mac window (menu bar extra and window against Apple's Human Interface Guidelines) | not run: the runbook has no lane for a native Mac window, and this is an HTML mock, not a Swift app. Hand notes only: the panel opens from the menu bar button, has a dialog role and takes Escape; a click outside does not close it (L1). | `flows.json` |
| A1 five-second test | finding on Engine off (M2); pass on the other 8 states | `s/*.png` |
| A2 can I rest | pass on Full and Leak (red headline, red pill, menu bar badge); but Thin, All clear and One not read draw "undefined" (H1) | `s/thin-home-1280-light.png` |
| A3 is anything red | pass | `s/full-home-1280-light.png` |
| A4 distant read, then click in | pass: headline 22 px, row action opens the how-to | `howto-open.png` |
| A5 reconcile | finding (H1, M1, L3) | `texts.json` |
| A6 lying signal | finding (H1, M1) | `repos-site.png` |
| A7 stranger explainer | pass | `texts.json` |
| A8 trace the logic | pass: the line under the list says what was checked | `texts.json` |
| A9 first-time visitor | pass: one primary action | `s/full-home-1280-light.png` |
| A10 expert in a hurry | pass for the tab walk; L1; no shortcut keys exist | `flows.json` |
| A11 hostile network | does not fit: the page reads local samples; Engine off covers the engine being down | `s/offline-home-1280-light.png` |
| A12 10x and 0x, long names | pass for 0x (Empty, No record, Thin); 10x and long names: not run, data comes from fixed samples and I did not edit them | `texts.json` |
| A13 tab away and back | does not fit: no clock, ages are fixed in the samples | none |
| A14 refresh | pass: state, theme, view and repository live in the query string (the row click wrote `view=repos&repo=sample-site`) | `flows.json` (`rowClick`) |
| A15 double click, back, deep link | pass for deep link (108 loaded by address) and Check all now to Stop; L4; the back button after a row click was not checked (the test sequence left the page blank, my script, not the page) | `flows.json` |
| A16 wrong order | does not fit: no multi-step flow with an order | none |
| A17 pre-mortem | done: the wrong decision comes from "undefined" or from the unconfirmed leak shown with a confirmed action | this file |
| A18 remove one | finding: the 5 repositories and 12 checks tiles repeat the list and the log; low, folded into the information design answer | `s/full-home-1280-light.png` |
| A19 cheap or expensive | finding: M1 (one fact, three layouts) | `menu-full-1280.png` |
| A20 error-looking layout | pass: empty lower half of Repositories is normal for a list and detail | `s/full-repos-1280-light.png` |
| A21 different concept | pass: repository list and detail, distinct from the time ledger and the coverage grid; leak rows close to Ledger's (see the comparison) | `cmp-ledger-full.png` |
| A22 who calls whom | does not fit: no system diagram | none |
| A23 code or AI | does not fit: no model output on the page | none |
| A24 self-diagnosis | pass: the page tells what it could not read and offers Give read access (see M1 for the mixed action) | `s/unread-home-1280-light.png` |
| A25 honest to what is built | finding: M3 (README names a chart that is not there); the sample faults are named correctly | `docs/look/README.md` |
| A26 two layers, one language | does not fit: no 3D layer | none |
| A27 adversarial text | not run: all text is fixed sample text and I did not feed hostile input; escaping goes through `esc()`, read but not exercised | `data.mjs` |
| A28 reduced everything | reduced motion pass; forced colours picture taken (`forced.png`), not studied; text resize L2; print and scripts off not run (time box) | `flows.json`, `forced.png` |
| A29 bar page test | does not fit: not a tool page | none |
| A30 old way | pass: details and summary and native buttons are used | `view.mjs` |
| P3 judge | done: 1 high, 3 medium, 4 low | this file |
| P4 skeptic | done, see above | this file |
| P5 improve | not run: report only | none |
| P6 verify, P7 report | done: run 12 findings rechecked: M1 (unconfirmed counted as open on Home) fixed on Home, broken in two other places (now M1); M2 (5 leaks vs 2 leaks) now only L3; M3 (200 percent clip) gone, now L2; M4 (no h1 on Engine off) still open (M2); L1 still open | this file |

COUNTS {"blocker":0,"high":1,"medium":3,"unanswered":0}

Gate: FAIL (0 blocker, 1 high, 3 medium open)
