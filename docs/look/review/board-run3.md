Gate: FAIL
Report: Board direction of the Spillproof app look, REVIEW, FULL run of the design battery done by one independent reviewer, 2:25 PM EST, Dec 29, 2026. Read only: no file changed except this report.

Counts by level: VISUAL 3, UI 7, UX 4, WORKFLOW 0, PRODUCT 1 (blocker, high and medium only). Not flagged shallow: the read-only work loop was walked (6 controls kinds, 4 surfaces opened).

## Intake (P0)

- Surface: dashboard or status page with a small workflow (open leak, how to fix it, check again). A native Mac window drawn in HTML.
- Job, one sentence: let the owner of the watched repositories see in a glance whether any of them leaks private data now, and act on each open leak. Source: `docs/look/README.md` (direction table) and the head comment of `board/view.mjs`. No program document states the job in one sentence, so the job is UNCONFIRMED; both readings were tested (work page: fix the open leak; progress page: can I rest).
- Who: the owner of the repositories, from the menu bar item or the window, a few times a day.
- Can I rest: yes in the top third on desktop (verdict, pill, menu bar mark agree in every state); on the phone the answer is in the first view but the header overlaps it (M4).
- System in force: `shared/base.css` tokens, shared parts in `shared/parts.mjs`; Board adds `board/style.css`.
- Pages: one page, views Home, Repositories, Rules, menu bar panel; 9 states; light and dark both declared.
- Truth for numbers: `contract/samples`. Pictures: `.review/r10/board-*.png` (52 pictures, desktop d and phone m, light and dark). Extra captures made by this run with the headless browser (offline state, forced colours, print, scripts off, open how-to, 10x data, two leaks in one repository, 60 checks, card click) are named below as "run capture"; they are not kept in the repository.

## Run table

| Step | Lane or question | Result | File that shows it |
|---|---|---|---|
| P0 | Intake | pass, job UNCONFIRMED (no program document gives it) | this report, Intake |
| P1 | Capture | pass: 52 given pictures plus a scripted headless run at 1280, 1024, 1440, 768, 390 and 320 wide; DOM boxes, contrast, focus walk, forced states | `.review/r10/board-*.png`, run capture |
| P2 | Lane 1 taste and defaults | finding (M3, M13, L2) | board-d-full-home-light.png, board-d-clear-home-light.png |
| P2 | Lane 2 information and data truth | finding (H2, M1, M2, M9, L1); five numbers re-derived, see P4 | board-d-full-home-light.png, board-d-menu-light.png |
| P2 | Lane 3 states | finding (M12, L6, L8); state machine below | board-d-norecord-home-light.png |
| P2 | Lane 4 interaction | finding (H1, M7, M8) | board-d-full-home-light.png, board-d-full-repos-light.png |
| P2 | Lane 5 motion and delight | pass: one spinner, stopped under reduced motion (measured animation none) | board-d-running-home-light.png |
| P2 | Lane 6 design-system drift | finding (L2, L7): spacer has no rule in Board, tabs change width | board-d-full-home-light.png vs board-d-full-repos-light.png |
| P2 | Lane 7 copy | finding (L4) | board-d-empty-home-light.png, board-d-norecord-home-light.png |
| P2 | Lane 8 landing narrative | does not fit: not a landing page | n/a |
| P2 | Lane 9 3D and canvas | does not fit: no canvas | n/a |
| P2 | Lane 10 access and performance | finding (M11, M10); contrast pass (all 20 text pairs 5.1 to 16.8 in light, 5.4 to 12.9 in dark); focus ring visible on every stop; zoom 200 percent at 320 has no sideways scroll | run capture |
| P2 | Lane 11 workflow | finding (M11, M8); answers A24 | board-d-full-home-light.png |
| P2 | Lane 12 responsive (practice defaults) | finding (M4, M5, L9) | board-m-full-home-light.png, board-m-full-rules-light.png |
| P2 | Lane 13 | merged into A1 to A30 below | n/a |
| P2 | Lane 14 product, outcome, workflow (read only) | finding (M8, M12, M13); answers A21; write steps not run: write | this report, Lane 14 |
| P3 | Judge | pass: findings merged by fix, each with rule, evidence, probe | Findings |
| P4 | Skeptic | pass: every HIGH and probe-backed MEDIUM re-run on two fresh loads; two findings demoted (log below); five numbers re-derived | P4 log |
| P5 | Improve | not run: reviewer is read only by the brief; three directions in text given in Opinion | n/a |
| P6 | Verify | not run: nothing was changed | n/a |
| P7 | Report | pass | this file |
| Native | Native Mac window lane | not run: the design battery has no runbook lane for it. Checked by eye against the Apple Human Interface Guidelines, see the native section | board-d-full-home-light.png, board-d-menu-light.png |
| A1 | Five-second test | pass: verdict, pill and three figures in the top third | board-d-full-home-light.png |
| A2 | Can I rest | pass: verdict colour, words and menu bar mark agree in all 9 states | board-d-clear-home-light.png, board-d-unread-home-dark.png |
| A3 | Is anything red | finding: the Leaking column omits a leaking repository (M1) | board-d-full-home-light.png |
| A4 | Distant read, then click in | finding (M7, M8) | board-d-full-repos-light.png |
| A5 | Reconcile | finding (H2, M1, M9, L1); answered in lane 2 | board-d-menu-light.png, board-d-clear-home-light.png |
| A6 | Lying signal | finding: the chart legend draws Checking with a spinner, the column draws an open circle (L5); the column title "Leaking now" misses an open leak (M1) | board-d-running-home-light.png |
| A7 | Stranger explainer | pass: plain words in the figures, columns and next steps | board-d-full-home-light.png |
| A8 | Trace the logic | does not fit: the page shows no decision logic | n/a |
| A9 | First-time visitor (read only) | finding: the fix text of the first leak is cut (H1) | board-d-full-home-light.png, run capture howto-1280-full |
| A10 | Expert in a hurry | pass: every control is reached by Tab in reading order; Enter opens and Escape closes the how-to and the menu panel. No bulk path, none needed for 5 repositories | run capture focus walk |
| A11 | Hostile network | pass: engine off shows one sentence, the next step and Try again; Repositories and Rules stay reachable. Note L10 | run capture d-offline |
| A12 | 10x and 0x | finding (M2, M3, M13, M12); a 160 character accented name wraps at hyphens with no overflow | run capture d-10x, d-60runs, d-two-leaks |
| A13 | Tab away and back | not run: the sample page has a fixed clock and no polling; nothing can age | n/a |
| A14 | Refresh | pass: state, theme, view and selected repository live in the address and survive a reload | run capture reload-view |
| A15 | Double click, back, deep link | pass (read only part): a deep link restores view and repository; Check all now and Stop only switch sample states. Write part not run: write | run capture card-click |
| A16 | Wrong order | not run: write (Stop before Check needs a running check the samples cannot start) | n/a |
| A17 | Pre-mortem | finding: a month later the owner fixes only the first leak of a repository because the card shows one (M2), or misses the leak filed under Needs a look (M1) | run capture d-two-leaks |
| A18 | Remove one | finding (L3): "Rules" heading under the Rules tab, "None in the repositories read" five times, the report line repeats the board | board-d-full-rules-dark.png |
| A19 | Cheap or expensive | pass: native-like controls, system font, modest radii; nothing reads cheap | board-d-full-home-dark.png |
| A20 | Error-looking layout | finding (M3, M6, M13) | board-d-full-repos-light.png, board-d-thin-home-light.png |
| A21 | Different concept | pass with note: the Home is a new idea (state columns); answered in lane 14 (d) | Resemblance section |
| A22 | Who calls whom | does not fit: not a system diagram | n/a |
| A23 | Code or AI | does not fit: no model-made parts | n/a |
| A24 | Self-diagnosis | finding: answered in lane 11; an unreadable repository asks the owner to look but does not say why or offer "Give read access" on the card (part of M1) | board-d-unread-home-dark.png |
| A25 | Honest to what is built | pass: every figure on the page is a sample field or a format of one; the button only switches samples, as the README says | `docs/look/README.md` |
| A26 | Two layers, one language | does not fit: one layout only | n/a |
| A27 | Adversarial text | pass (read only part): every name and text goes through the escape function; the 160 character name rendered as text | `shared/data.mjs`, run capture d-10x |
| A28 | Reduced everything | finding (M10, L6): reduced motion pass; forced colours lose the bars; print pass (one page, all text); scripts off shows "Reading the contract samples..." forever | run capture d-forced, d-print, d-jsoff |
| A29 | Bar page test | does not fit: not a tool page of the bar family | n/a |
| A30 | Old way | pass: native details and summary for the how-to, CSS grid, no library | `board/view.mjs` |

Census ledger. Controls found: 9 sample chips and 3 theme chips (outside the app), menu bar item, 3 tabs, status pill (not a control), Check all now or Try again or Stop, repository name buttons (5), how-to disclosures (2), Check again inside each how-to, menu panel rows (3) and its Check all now. Surfaces opened: menu bar panel, how-to on each of the 2 leak cards, Repositories after a card click, the checking and stopped states after Check all now and Stop. Surfaces not reachable: a repository page (none exists), a list of checks (none exists), a rule detail (none exists).

## Earlier run (run 2): each finding checked

| Run 2 finding | Now | Seen in |
|---|---|---|
| F1 HIGH chart range and totals do not reconcile | partly fixed. The full state now says "The latest 5 of 12 checks. The figures above count all of them." The title still says "Dec 13 to Dec 20" over columns from Dec 16, and the note is false in three other states. Carried as H2 | board-d-full-home-light.png, board-d-menu-light.png |
| F2 HIGH table gaps, phone word breaks | desktop fixed: columns have 16 px gaps, the rule text no longer runs into the result. Phone not fixed and worse: words now break inside a letter run ("Privat e word", "sampl e-lib"). Carried as M5 (phone rules cap at MEDIUM) | board-d-full-rules-dark.png, board-m-full-rules-light.png |
| F3 MEDIUM chart leaves the right side empty | not fixed: 648 of 1028 px used with 5 checks; one or two columns in a 1028 px plot in thin, clear, unread, leak. Carried as M3 | board-d-thin-home-light.png |
| F4 MEDIUM window height jumps between tabs | partly fixed: a 560 px floor; Home is 770 px and Repositories and Rules are 560 px at 1280x880. Carried as M6 | board-d-full-repos-light.png |
| F5 MEDIUM "Not checked yet" three times in one row | fixed: the two data cells show an en dash | board-d-full-repos-light.png |
| F6 MEDIUM phone header wraps, figures wrap 2 plus 1 | partly fixed: the figures are a three column grid. The header still wraps and now spills past its own border. Carried as M4 | board-m-full-home-light.png |
| F7 MEDIUM last line 10 px from the window edge | fixed: 21 to 22 px in full, thin, unread and leak (measured). In the clear state the line is below the fold (22 px hidden, needs a scroll) | board-d-clear-home-light.png |
| Earlier-round note: Repositories and Rules are the ledger tables | not fixed: still plain tables, see Resemblance | board-d-full-repos-light.png |

## Findings

Each finding: Current, Result, Expected (rule), Probe and expected value, class.

H1 HIGH, UI, measured. How-to of the first leak card is cut by the window edge.
- Current: open "Replace the secret" on sample-api (full state). The how-to box spans x 78 to 348 while the window starts at x 100: 23 px of every line is cut at 1280 and 1440 wide, 45 px at 1024 (the box starts at x -28). The text reads "lake the old secret invalid ... ot enough" and the Check again button is cut. Reproduced on two fresh loads at each width. Picture: board-d-full-home-light.png (the card); run capture howto-1280-full.
- Result: the fix step for the most urgent leak cannot be read in the default state. This is the main task of the page.
- Expected: clipped text by measured box is a deterministic fault (severity table, confidence cap); a panel opens ready (lane 4). The rule `.bcard .howto-box { left: auto; right: 0 }` right-aligns a 270 px box to a 126 px summary.
- Probe: open each `.bcard summary`, compare the how-to box left with the window left; expect box left at or right of window left. Class A.

H2 HIGH, UI, measured. The chart note and title disagree with the figure above them.
- Current: Leak open: figure "3 checks run", chart note "All 1 checks." (board-d-menu-light.png). All clear: "9 checks run", "All 2 checks." (board-d-clear-home-light.png). One not read: "9 checks run", "All 2 checks." (board-d-unread-home-dark.png). Every state titles the chart "Dec 13 to Dec 20" while the columns start Dec 16 (full), Dec 19 (clear) or Dec 20 (leak). The note counts `runs.page.total`, the figure counts `status.totals.runs`: two sources for one fact. "All 1 checks" is also wrong grammar.
- Result: the owner reads two different numbers of checks on one screen and cannot tell which is true. Run 2 F1 in a new form.
- Expected: one source per number, every number reconciles (lane 2, A5). Use the status count for the note ("1 of 3 checks drawn") and title the chart with the drawn range.
- Probe: for each state, compare the number in `.rc-note` with the first `.fig b`; expect equal when the note says "All". Class A.

M1 MEDIUM (demoted from HIGH, see P4), UX, measured. "Leaking now 1" under "2 leaks are open".
- Current: full state. Verdict and pill say 2 open; the column "Leaking now" counts 1 repository; sample-site carries an open leak card ("File to keep private, open 2 h") under "Needs a look". The menu panel under "2 leaks are open" lists one "Leak open" row. The column counts repositories, the verdict counts leaks, and no label says so. Picture: board-d-full-home-light.png, board-d-menu-light.png is the leak state for comparison.
- Result: the place that should list every fault (A3) misses one.
- Expected: one place for every open fault; a count names what it counts (lane 2, A3, A6). Put any repository with an open leak in Leaking now whatever its read state, and mark it "cannot read now" on the card; or title the column "Repositories leaking".
- Probe: compare the number in the first `.bcol h2` with the count of `.bcard` that hold an open-leak line; expect equal. Class B.

M2 MEDIUM (forced state, capped), UX, measured. A card shows only the first open leak of a repository.
- Current: `card()` takes `openLeaksOf(d, r.name)[0]`. With a second open leak added to sample-api in the browser, the verdict says "3 leaks are open" while the card shows only "Contact detail" and the key leak is gone. The full sample already hints at it: sample-api has 2 finds (key and file) in repositories/full. Run capture d-two-leaks.
- Result: the owner fixes one leak and believes the repository is done.
- Expected: no lost state (lane 3); a list shows every item or says "and 1 more".
- Probe: count the open-leak lines in the sample-api card; expect the count of `open_leaks` for sample-api. Class A.

M3 MEDIUM, VISUAL, measured. The chart does not fit its plot.
- Current: 5 columns use 648 of 1028 px (full); one or two 52 px columns in 1028 px (thin, leak, clear, unread). With 60 checks the plot is 3828 px wide in a 1028 px box: 43 of 60 columns lie past the window edge and are cut, and the cut ones are the newest. The contract allows pages of 20 checks (runs/thin page size 20), and 20 columns already need 1268 px. Pictures: board-d-full-home-light.png, board-d-thin-home-light.png; run capture d-60runs.
- Result: an empty band that looks like a fault at small counts; at normal counts the latest check is hidden.
- Expected: no unfilled space that reads as a mistake (A20); no lost data (A12). Size columns to the plot width, newest always on the right and visible.
- Probe: compare `.rc-plot` scrollWidth with clientWidth; expect equal. Class A.

M4 MEDIUM, practice default, UI, measured. Phone header spills past its border.
- Current: at 390 wide on Home the title bar is 61.6 px tall but its children reach 18.8 px below its bottom edge; at 320 wide 41.9 px. The border line runs through the "2 open" pill and Check all now, and the verdict sits right under them. The title bar shrinks because the window is a flex column with a max height. Pictures: board-m-full-home-light.png, board-m-menu-dark.png.
- Result: controls overlap the header rule and crowd the answer.
- Expected: no overlap at 390 (responsive defaults). Keep the title bar from shrinking (flex none).
- Probe: max bottom of `.titlebar > *` minus `.titlebar` bottom; expect 0 or less. Class A.

M5 MEDIUM, practice default, UI, measured. Phone tables break words inside a letter run.
- Current: Rules at 390: "Older commi ts", "Privat e word", "Private reposi tory name", "Conta ct detail", "File to keep private" cut by the window. Repositories: "sampl e-lib", "sampl e-docs" on two or three lines; "1 h 30 min ago" on three lines. `overflow-wrap: anywhere` on the first cell causes it. Pictures: board-m-full-rules-light.png, board-m-full-repos-light.png.
- Result: names cannot be read; worse than run 2.
- Expected: tables become stacked rows or cards on a phone; wrap names only at hyphens (responsive defaults).
- Probe: at 390, count first-column cells whose text wraps inside a word; expect 0. Class A.

M6 MEDIUM, VISUAL, measured. The window changes height between tabs and states.
- Current: at 1280x880 Home is 770 px, Repositories and Rules 560 px; across states 560 to 770 px. The tables fill the left half; the right 55 percent of Repositories is empty. Pictures: board-d-full-repos-light.png, board-d-unread-home-dark.png.
- Result: the window jumps on every tab change; a Mac window keeps its size.
- Expected: no error-looking empty space (A20); a stable window (Apple guidelines on window size).
- Probe: window height on Home, Repositories, Rules; expect equal. Class A.

M7 MEDIUM, UI, measured. A card click lands on a table with no row marked.
- Current: clicking sample-api sets `repo=sample-api` and `data-sel` on its row, but no style uses `data-sel` (computed background transparent). Picture: run capture d-card-click, compare board-d-full-repos-light.png.
- Result: the click seems to do nothing but change tab.
- Expected: one click reaches proof (A4); a selection shows.
- Probe: computed background of `[data-sel]`; expect a fill different from the table. Class A.

M8 MEDIUM, PRODUCT, measured. No path from a figure or a chart column to its proof.
- Current: "12 checks run", "5 leaks found in all checks" and each chart column are not controls; the only detail is a hover title on a column. No screen lists the checks or the finds of a check. Picture: board-d-full-home-light.png.
- Result: the owner cannot see which checks found the 5 leaks or why Dec 18 failed; hover is the only way to the time of a column.
- Expected: click-through from every metric to proof (lane 4, A4); hover is never the only way to a fact (responsive defaults).
- Probe: count focusable elements inside `.figs` and `.rc-plot`; expect at least one each. Class C (adds a view).

M9 MEDIUM, UI, measured. Two "last check" times on one screen.
- Current: clear cards say "Checked 1 h 30 min ago" (repository `last_check`, the start 08:00Z); the report line and menu panel say "Last check 1 h 27 min ago" (report finish 08:03Z). The comment in `shared/parts.mjs` sets the finish time as the one source. Picture: board-d-full-home-light.png.
- Result: one event, two ages.
- Expected: one source per fact (lane 2).
- Probe: compare the age text in `.bcard .quiet` with `.report time`; expect equal for repositories read by the last check. Class B (the contract field differs).

M10 MEDIUM, UI, measured. Forced colours erase the bars.
- Current: with forced colours the leak bar of Dec 20 and the clear bars vanish; "2" floats over an empty plot. Run capture d-forced.
- Result: the chart says nothing in high contrast mode.
- Expected: A28; give bars a border or `forced-color-adjust` with system colours.
- Probe: in forced colours, the box of `.rc-bar.leak` must have a visible border or fill; expect a non-transparent computed colour. Class A.

M11 MEDIUM, UX, measured. The fix action is the smallest control on the leak card.
- Current: "Replace the secret" is an 18 px tall text disclosure; "Check again" sits hidden inside it; the repository name buttons are 22 px tall. Measured at 1280 and 390. Picture: board-d-full-home-light.png.
- Result: the one thing to do about a leak is the weakest-looking element of the card.
- Expected: loop actions stay visible big buttons; target at least 24 px (controls rules; WCAG 2.2 target size).
- Probe: height of `.bcard summary`; expect at least 24 (44 on touch). Class B.

M12 MEDIUM, UX, measured. No record hides the watched repositories.
- Current: repositories/no-record lists sample-lib and sample-api (not checked); Home shows only "Nothing recorded yet." over an empty window. Picture: board-d-norecord-home-light.png.
- Result: the owner cannot see what will be checked before the first check.
- Expected: states show what is known (lane 3, A12). Show the two cards in Not checked yet.
- Probe: in state norecord, count `.bcard`; expect 2. Class A.

M13 MEDIUM, VISUAL, judged then measured. The board does not scale either way.
- Current: one column (clear, thin) stretches cards to 1004 px wide, so the board is a list (board-d-clear-home-light.png). With 50 repositories, Clear holds 20 cards and pushes the chart and report line below many screens, though clear repositories need no action (run capture d-10x).
- Result: the idea of the page (columns of work) breaks at both ends; the clear column, which needs nothing, takes the most room.
- Expected: A12, A20, lane 14 (f). Collapse Clear to a count with a list on click; cap card width.
- Probe: in state clear, width of `.bcard`; expect at most 360. Class B.

LOW and POLISH (one polish line each, practice defaults and copy):
- L1 Report line "5 of 5 repositories checked" while the board shows sample-kit Not checked yet: report/full lists sample-kit as clear. A sample fault not in the README list of known faults (demoted from MEDIUM: fixture). board-d-full-home-light.png.
- L2 Pill and Check all now sit at the left next to the tabs; the right of the title bar is empty. Board has no rule for `.spacer`; Ledger puts them on the right as Mac toolbars do. board-d-full-home-light.png.
- L3 Rules: "3 found" and "2 found" have no window (all checks, Dec 13 to Dec 20) and the table has no headings; "None in the repositories read" repeats on 5 of 7 rows; "Rules" repeats the tab. board-d-full-rules-dark.png.
- L4 Copy: "Nothing recorded yet." heading with a period, pill without; "Nothing is watched yet." against pill "Nothing watched"; times never name the zone (Ledger and Gauge say "Times in EST"). board-d-empty-home-light.png, board-d-norecord-home-light.png.
- L5 Running: the legend draws Checking with a spinner, the column with an open circle. board-d-running-home-light.png.
- L6 Scripts off: "Reading the contract samples..." stays forever with no fallback text. Run capture d-jsoff.
- L7 The selected tab is bold and 2 to 3 px wider, so the pill and button move between tabs (x 547 to 549). board-d-full-home-light.png vs board-d-full-repos-light.png.
- L8 Engine off shows no last known state; the window is one line over 560 px. Run capture d-offline.
- L9 Phone menu: a 90 px empty band between the panel and the window (fixed 230 px top margin). board-m-menu-dark.png.

## P4 log (skeptic)

- Re-run on two fresh loads: H1 (1280, 1440, 1024, two loads each, same boxes), H2 (leak, clear, unread), M4 (390, 320), M3, M6, M7, M9, M12. All reproduced.
- Demoted: M1 from HIGH to MEDIUM (the leaking repository under Needs a look comes from a sample fault the README lists; the unit mismatch stays). L1 from MEDIUM to LOW (fixture, not listed). M2 and M3 capped at MEDIUM (seen only with data changed in the browser, the forced state cap), though both states are legal under the contract.
- Numbers re-derived from the samples: 12 checks (status/full totals.runs 12), 5 leaks found (by_kind key 3 plus file 2), 5 repositories (repositories/full totals 5), "1 h 30 min ago" (09:30Z minus 08:00Z), "1 h 27 min ago" (09:30Z minus 08:03Z). All five match the page; the disagreements above are between two true fields, not a typo.
- False positives: none logged. Decision-helper hit rate: 0 calls; every call was the reviewer's own judgment (no helpers ran).

## Native Mac window lane (not run, checked by eye)

Not run: the design battery has no runbook lane for a native window. By eye against the Apple Human Interface Guidelines: traffic lights, a segmented control for 3 views, a menu bar extra with a count and a shape that changes with the state, system font, light and dark, and the system blue on the one primary button all follow the guidelines. Gaps: trailing toolbar items belong at the right edge (L2); the window should keep its size across tabs (M6); a menu bar extra panel should not hold a primary-blue button wider than its rows (board-d-menu-light.png, minor); the disabled Check all now at 55 percent opacity gives no reason on the control (board-d-empty-home-light.png).

## Lane 14 (read only)

- (a) Outcome: no private data stays public; for the owner. (b) Measure: open leaks at zero and their age; the page shows age per leak but not how long leaks stayed open over time. (c) Per leak: 1 glance, 1 click to open the how-to, 1 click on Check again; fewer than in Ledger. (d) Outside ideas: a per-repository detail with its finds; snooze or "I fixed it" with a re-check; a notification when a leak opens; a copyable fix command; a weekly digest. (e) The system could re-check by itself after a push and ask for read access on its own; the owner keeps the rotate-secret step. (f) Edge cases: see A12, M2, M3, M12, M13. (g) States: a repository moves Not checked, Clear, Leaking, Cannot read; a card should move columns with a short slide when a check ends; the page never shows that move. (h) Delight: the Leaking column empties to "Nothing leaks" with the clear count, one note only. (i) Every datum has an actor (the owner), none should be cut.

State machine of the page (where it differs, marked x):

    No record --Check--> Checking --done--> Leaking / Clear / Partial
        x hides known repositories        |
    Engine off --Try again--> (reload)    Stop --> Stopped note, last result kept
    Leaking card --open how-to--> how-to  x cut at the window edge (first card)

## Resemblance to the earlier rounds

- Home: no. State columns of repository cards (Leaking now, Needs a look, Not checked yet, Clear) are not Ledger (one chart of checks as the spine), Roster (a sidebar of repositories with a page each) or Gauge (the menu bar item and a line of finds).
- Lower half of Home: partly yes. The three figures and the bar chart of checks are the shared parts also used by Ring and Digest, and the chart is Ledger's idea (one bar for each check, labelled on the bar) in a thinner form.
- Repositories and Rules: yes. Plain tables close to Ledger and Gauge (the repos function differs from Ledger by 13 lines, from Gauge by 18; Rules shows the same rows and words as Ledger's list, set as a table). The title bar and menu panel are the shared frame of every direction.

## Opinion

Keep the state columns: they are the one new idea and they answer "what do I do" in a glance. Fix the cut how-to and the two check counts first. Then let the columns carry the counts the verdict uses (leaks, not repositories), collapse Clear to a count, and fit the chart to its width. Repositories and Rules add nothing Board-shaped: fold Rules into a column footer or a sheet, and make the card click open a repository sheet. That removes one tab and the window jump.

## Coverage

| Finding | Outcome | Reason or where seen |
|---|---|---|
| H1, H2 | NEEDS OWNER | open; class A fixes, not made (read only review) |
| M1, M11, M13 | NEEDS OWNER | class B: changes what a column holds or how the action looks |
| M8 | NEEDS OWNER | class C: adds a view |
| M2 to M7, M9, M10, M12 | NEEDS OWNER | open; reviewer may not edit |
| L1 to L9 | NEEDS OWNER | polish line |

## Kept (what works)

Verdict, pill and menu bar mark agree in all 9 states; states are told by shape and word, not colour only; contrast passes in both themes; keyboard path and Escape work; reduced motion stops the spinner; the escape of every name; the how-to as a native disclosure; the three figures on the phone as one row of three.

Counts: blocker 0, high 2, medium 13, unanswered 0
