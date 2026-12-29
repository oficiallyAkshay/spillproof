Gate: FAIL (0 blocker, 0 high, 5 medium open)

# Ledger direction, design review run 13

Report: the Ledger direction of the Spillproof look (`docs/look/ledger` with `docs/look/shared`), REVIEW, FULL run P0 to P7 of the design runbook on commit 3396abc (round 15). The reviewer did not draw the page. The judge and the skeptic were separate steps of one session, each with its own probe. Phone rules are practice defaults. No helper agents were used.

Method: one headless Chromium, one page at a time, closed at the end; read-only (the sample actions change no data). Served at port 8841 from the repository root, time zone fixed to America/New_York. Pictures and probe output: `.review/run13-ledger/` (not committed). `node --test test/look.test.mjs`: 14 of 14 pass.

Job (P0, source `docs/look/README.md` and the ticket idea): show whether a leak is open and what to do next, with time as the spine. Persona: the owner glancing at the app. Can I rest: yes, the heading, the title-bar mark and the menu bar icon answer in the first view on every state.

Coverage: 9 states (full, thin, empty, clear, leak, norecord, unread, offline, running) x 3 views x 2 widths (1280, 390) x 2 themes = 108 pages, all reached (`sweep.json`). Console errors 0. Sideways page scroll 0. Targets under 24 px 0. Text under contrast (4.5, or 3 for large text) 0. Text under 12 px 0 (the 11 px scope labels of round 14 are gone with the chart). Flows (`flows.json`): Check all now, Stop, double click, how-to open and Check again, menu bar panel for 6 states, Escape, repository click from the panel, tab order at 1280 and 390 on 3 pages, reduced motion with forced colours, 172-character repository name with markup at 390, 320 wide at 200 percent font.

## Round 15 against the run 12 finding

| Run 12 finding | Result | Evidence |
|---|---|---|
| F1 focus order differs from visual order at 390 | fixed: the page is one column, tab order equals visual order at 1280 and 390 (Check all now, sample-api, Replace the secret, sample-site, Give read access, log rows) | `flows.json` tab_full_home_1280, tab_full_home_390 |
| L1 11 px labels, L2 thin chart, L3 dropped column | gone with the chart; L3 remains in another form (F4) | `sweep.json` small = 0 |

## Findings

| Id | Severity | Where | Observation | Rule | Evidence |
|---|---|---|---|---|---|
| F1 | medium | Repositories, full state (1280 and 390) against Home | The unreadable row sample-site carries the step "Remove it from the files". Home gives the same repository "Give read access" and says "Not confirmed". On Repositories the row has a leak step but its Finds cell is empty: no kind, no age, no word that the leak is unconfirmed. Two views give two different next steps for one repository. | A5 reconcile, F13 one source for one fact | `full-repos-1280-light.png`, `full-repos-390-light.png`, `full-home-1280-light.png` |
| F2 | medium | Home log, full state, row "Dec 17 Stopped" | The row says "Not checked yet" while the same row says "All 2" repositories checked and a duration is on record. The word is the contract reason text for an unknown count, not a reason for the stop. `view.mjs` defines `REASON` ("Stopped before it counted") and never uses it, so the stated design (a stopped or failed check says why in words) is not drawn. | A6 lying signal, F24 text truth | `full-home-1280-light.png`, `.review/run13-ledger/flows.json` before, `view.mjs` line 60 |
| F3 | medium | Home log, "One not read" state | The check of Dec 20 is tagged green "Clear", 0 finds, "All 5". The heading above it is amber: "Nothing open, but not every repository was read", and the report of the same check (same start time) says 1 repository unreadable. The row of the check that could not read a repository reads as a full all-clear. Round 14 drew "Clear, 1 not read" for this; round 15 dropped it. | A6 lying signal, A5 reconcile | `unread-home-1280-light.png`, report sample `unreadable-repo` (started 08:00Z, 1 unreadable) against `runs/all-clear` (same start, clear) |
| F4 | medium | Home log at 390 (all states with a log) | The scope ("All 5", "1 repo", "Push") and the kinds are hidden under 720 px (`.ls` and `.lk` set to none). A check of one repository, or of one push, reads as "Clear, 0" exactly like an all-repository clear day. The scope column was added in round 7 for this reason and is the only place a one-repository check is told apart. The row has the room: the time and the tag share one line with free space. | A6 lying signal, A12 | `full-log-390.png`, `p390.cjs` output (rows hold no scope) |
| F5 | medium | Home, every state with more than the shown checks (full: "5 of 12") | The owner asked for a history of runs. The page shows the newest 5 and says "5 of 12 checks on record are shown", with no control to see the other 7, although the sample carries a next page. The sentence names a thing the person cannot reach. A leak found 6 checks ago is not findable. | A10 slow path stays visible, A15, the owner's history of runs | `full-home-1280-light.png`, `runs/full` page.next_cursor |
| L1 | low | Check all now in leak state | Title bar says "Checking 0 of 5" while the page says 2 repositories watched (the count comes from the one running sample). After the click no "Checking" line is added to the log, while the "Check runs" state has one. The two paths to one state differ. | A5 | `flow-leak-checking.png`, `flows.json` leakRunning |
| L2 | low | Forced colours | The bars of the log disappear (the forced-colours rule of round 7 still names the old `.bar`, not `.lbar i`). The number beside each bar stays, so no fact is lost. | A28 | `forced-running-1280.png` |
| L3 | low | Home, keyboard | Each log row has `tabindex="0"` and no action: five or more tab stops that do nothing, the time and place in the tooltip only. | F4 keyboard | `flows.json` tab lists |
| L4 | low | Menu bar panel, full state | The heading says "1 leak is open, 1 not confirmed" and lists both repositories alike; the unconfirmed one carries no mark in the panel. | A5 | `menu-full-1280.png` |
| L5 | low | Source | Dead code of the earlier chart layouts remains: about 60 lines of `style.css` (`.bars`, `.slot`, `.col`, `.stats`, `.grid`), a second `reportLine` in `parts.mjs`, and Ledger no longer uses `runChart`, `figures`. A builder would ship them. | A30 | `style.css`, `view.mjs` imports |
| L6 | low | Home | The title-bar mark repeats the heading on the same screen (A18); the 0-find rows draw an empty grey track that adds nothing beside the "0". | A18 | `full-home-1280-light.png` |
| L7 | low | Clear and thin states | Clear shows "All 5" under "3 repositories watched" (sample fault named in the README; drawn as is, not told on the page). | A5 | `clear-home-1280-light.png` |

Low items are not counted in the gate.

## Information design, data visualization, actionability, the owner's words

Information design: strong. One column in the order the owner reads: answer, four facts, what is open with its action, then the log. Time is the spine and one line is one check. The unconfirmed leak is counted apart ("1 leak is open, 1 not confirmed") and never as open, on Home, title bar, panel and test. Defects: F2, F3 and F4 are where a row says less than the data or something other than the data.

Data visualization: weak but honest. The only drawn data is the find count in a bar inside each row, scaled to the largest of the shown checks, with the number beside it. It is a good small multiple for five rows. It has no scale for the reader, a one-find leak fills the whole width in the leak state, and with a handful of mostly zero rows the strip is mostly empty tracks. It does not show frequency over time (how often invoked, how often it found something): the facts line gives 12 checks and 5 leaks found for a week, and nothing shows how many of the 12 checks found something. The history is five rows (F5). Forced colours lose the bar (L2).

Actionability: good for an open leak (the step is a button with a how-to and Check again inside it, and an unreadable repository offers read access). The two views disagree on the step for sample-site (F1). A stopped or failed check offers no step.

The owner's words (README and ticket idea):

| Asked | Result |
|---|---|
| What is watched | pass: "5 repositories watched", names on Repositories |
| How often invoked | partly: "12 checks" and a range; no rate, and only 5 rows reachable (F5) |
| How often found something | partly: "5 leaks found"; the log shows which checks found, but not all 12 |
| How many repositories | pass |
| Current state of any leak per repository | pass on Repositories, with F1 for the unreadable row |
| Home with history of runs or graph | partly: a log with in-row bars, newest 5 only (F5) |
| A repository view | pass |
| A rules view | pass: each rule with "N found" or "None found"; counts note "for the repositories read" |

## Layout from an earlier round or another direction

Chart-left with totals-right is gone: Home is one column, with no grid, no rail, no column chart. Open-leak rows are shared: Ledger's "Open now" list, Roster's list of open leaks (name, kind and age, one amber sentence, one step button) and Grid's To do cards use the same pieces and nearly the same sentence ("Not confirmed: the last check could not read ..."). Repository chips: Ledger has them only in the Repositories table (a state tag for each name); Roster draws them on its Home. The four-figure facts line is a plain line in Ledger, tiles in Roster, and a column of figures in Grid. Roster Home now carries a "Checks, newest first" table (Checked, Result, Found) that is the same list as the Ledger spine in a smaller size, so the two Homes overlap more than the README admits (A21). The idea that differs is the order: Ledger puts the check log first and the repositories second, Roster the reverse, Grid a matrix. I call that one idea, not a copy, but the open-leak row is a candidate for a shared part and not a per-direction idea. Roster also shows "Last check 1 h 30 min ago" where Ledger and Grid show 1 h 27 min for the same sample (not Ledger; seen on `other-roster-full-home.png`).

## Skeptic (P4)

F1: re-read the code: `openList` gives an unconfirmed row `grant_read_access`; `repos` `step()` takes `next_step` from the status sample (`remove_from_tree`) with no unreadable case for the button. Seen on both widths. Kept.
F2: `REASON` appears once in the file (grep), so the planned words are not drawn. Samples: the stopped run has `repositories_checked` 2 and `unknown_reason` "not_checked". Kept.
F3: the report sample `unreadable-repo` and the run sample `all-clear` have the same `started_at`; the Repositories view of the same state uses that match for "In the last check", so the join is possible in the code. Kept.
F4: `style.css` last media block sets `.ls` and `.lk` to none; probe lists rows without scope at 390. Kept.
F5: no code path reads `next_cursor` or draws a control. Kept as medium; if the owner rules that five rows is the Home and history lives elsewhere, it drops to low.
Numbers re-derived on Full Home: 5 repositories = 5 rows on Repositories; 12 checks and 5 leaks found equal `status/full` totals; "Last check 1 h 27 min ago" = finished 08:03Z against generated 09:30Z; "2 leaks" = report total; Dec 20 row 2 = key 1 + file 1; Rules key 3 and file 2 sum to 5. Thin, clear and leak states match their samples. Dropped as false positives: the full-page picture at 390 is cut at the window edge because the window scrolls inside itself (the log was read after scrolling it into view); "Checking 0 of 5" never counts up (the sample is fixed, so it is a sample limit and only the count mismatch is L1).

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake, job, run plan | pass | this file |
| P1 capture, 108 pages | pass | `sweep.json`, `*-light.png` |
| P2 lanes | see lanes below | |
| P3 judge | finding: 5 medium, 0 high | table above |
| P4 skeptic | pass | section above |
| P5 improve | pass: fixes named in each finding | table above |
| P6 verify | pass: every finding seen on the served page | `.review/run13-ledger/` |
| P7 report | pass | this file |
| Lane 1 taste | pass; L6 low | `full-home-1280-light.png` |
| Lane 2 data truth | finding F2, F3 | skeptic numbers |
| Lane 3 states | finding F3; empty, norecord, offline, running, thin, clear pass | `sweep.json` |
| Lane 4 interaction | finding F1; Check all now, double click, Stop, how-to, Escape, panel pass; L1, L3 | `flows.json` |
| Lane 5 motion | pass: reduced motion leaves 0 running animations | `flows.json` anims |
| Lane 6 design-system drift | finding L5 (dead rules); no token drift seen | `style.css` |
| Lane 7 copy | finding F2 | pictures |
| Lane 8 landing narrative | does not fit: not a landing page | |
| Lane 9 3D and canvas | does not fit: none | |
| Lane 10 access and performance | pass: contrast 0, targets 0, console errors 0; L2 low in forced colours | `sweep.json`, `forced-running-1280.png` |
| Lane 11 workflow UX | finding F1, F5 | `full-repos-1280-light.png` |
| Lane 12 responsive | finding F4; 320 wide at 200 percent font and 172-character name pass (0 past the edge) | `flows.json`, `long-home-390.png` |
| Lane 13 attack questions | in the rows A1 to A30 below | |
| Lane 14 read-only walk | pass: all views reached by clicks and by address; no write made | `flows.json` |
| Native Mac window (menu bar extra, window) | not run: the runbook has no lane for it and this is a web mock; Apple's Human Interface Guidelines for a menu bar extra and a window were read as a bar only: the drawn traffic lights (NW02) are legal in a mock and must be the system frame in the build; the panel closes on Escape and on Close; no critical item sits in a bottom bar | `references/native-mac-windows.md`, `menu-full-1280.png` |
| A1 five-second test | pass: first third says leak or no leak and the count | `full-home-1280-light.png` |
| A2 can I rest | pass | same |
| A3 is anything red | pass: pill, heading and menu bar badge | `leak-home-1280-light.png` |
| A4 distant read, click in | pass | same |
| A5 reconcile | finding F1, L1, L4, L7 | probes above |
| A6 lying signal | finding F2, F3, F4 | pictures |
| A7 stranger explainer | pass | pictures |
| A8 trace the logic | pass: counted apart rule is told in words | `full-home-1280-light.png` |
| A9 first-time visitor | pass: norecord and empty tell the first step | `sweep.json` text |
| A10 expert in a hurry | finding F5; the keyboard path is short | `flows.json` |
| A11 hostile network | pass: offline says what to do and offers Try again; a missing sample file draws the read-failed frame in code | `offline-home-1280-light.png` |
| A12 10x and 0x | finding F4; 0 data and the long name pass | `long-home-390.png` |
| A13 tab away and back | does not fit: static samples, no clock; ages are fixed text | |
| A14 refresh | pass: state, view and repo are in the address | `flows.json` menuRepoClick |
| A15 double click, back, deep link | finding F5 (no way to older checks); double click and deep link pass | `flows.json` dbl |
| A16 wrong order | pass: Stop before the first 500 ms is ignored, Check again during a run is disabled | `flows.json` |
| A17 pre-mortem | finding F3 (a partial check read as clear) | pictures |
| A18 remove one | low L6 | |
| A19 cheap or expensive | pass | pictures |
| A20 error-looking layout | pass: the thin and leak states leave empty window height, not a drawn gap | `thin-home-1280-light.png` |
| A21 different concept | pass with a note: see "Layout from an earlier round" | |
| A22 who calls whom | does not fit: no system diagram | |
| A23 code or AI | does not fit: no model output on the page | |
| A24 self-diagnosis | does not fit: the page shows steps only the owner can do | |
| A25 honest to what is built | pass: Check all now and Stop are marked sample answers in the README | `docs/look/README.md` |
| A26 two layers, one language | does not fit: one view type | |
| A27 adversarial text | pass: markup in a repository name shows as text, 0 images made | `flows.json` long_home |
| A28 reduced everything | pass with L2: reduced motion 0 animations; forced colours lose the bar; print and no-script not run: not part of the app idea | `forced-running-1280.png` |
| A29 bar page test | does not fit: not a tool page of another product | |
| A30 old way | finding L5: dead code of old rounds | `style.css` |

Gate: FAIL (0 blocker, 0 high, 5 medium open)
