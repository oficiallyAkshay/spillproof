Gate: FAIL (two high findings open; no blocker)

# Ring run 3: independent review with the design battery

Reviewer: independent, read only. Only this file was written. Page: `docs/look/ring/index.html`, served at `http://localhost:8123`, judged at commit 1b50045. Numbers were checked against `contract/samples`.

Run kind: all of the battery's phases P0 to P7, every lane that applies, and A1 to A30, done by one reviewer. Helpers were not used, so by the battery's own definition this is a hand run, not the pipelined run. The skeptic step (P4) ran in the same session on fresh page loads. It was not an independent helper.

Evidence:
- The given pictures are `.review/r10/ring-*.png` (52 files). They were taken at 14:16, which is before commit 1b50045 (14:18, "Fix the Ring phone layout"). That means the phone pictures of the home view are out of date: the cut leak rows and the cut ring they show are no longer on the served page. Phone findings below come from new captures of the served page.
- New captures (temporary, on this machine only) are in `/tmp/rev-ring3/s/`. Logs with times are `/tmp/rev-ring3/*.log`. They hold one scripted browser pass, the quick battery probes and a skeptic re-run of every number finding, two times each.
- The "Engine off" state has no picture in `.review/r10`. It was captured new: `d-offline-*.png`, `m-offline-*.png`.

## P0 intake

- Surface: an app prototype (a Mac window with a menu bar item). It is a status page and a tool page together.
- Job, from `docs/look/README.md` (the Ring section): "One ring shows how every watched repository stands; the checks are a plain log under it; an open leak is an action strip across the top." In one sentence: tell me at once whether any leak is open, and what to do about it next. The source is the program docs, not a ruling of the owner, so the job is not confirmed. Both readings were tested (a work page that fixes leaks, a progress page about the watch). The findings hold under both.
- Who: the one developer who owns the repositories. Can I rest: the headline plus the menu bar item.

## Run table

| Step | Lane or question | Result | File that shows it |
|---|---|---|---|
| P0 | Intake | pass | README Ring section; this file |
| P1 | Capture | pass. 52 given pictures plus new captures: offline at both widths and both themes, phone scroll frames, 10x data, failed and slow loads, forced colours, print, zoom 200 percent, keyboard. Phone home pictures in r10 are out of date (see above) | `.review/r10/`, `/tmp/rev-ring3/s/` |
| P2 | Lanes (rows below) | run | below |
| P3 | Judge | pass: findings scored with severity, evidence and rule id; caps applied (phone is a practice default, capped at medium; a forced state is capped at medium; taste is capped at medium) | Findings |
| P4 | Skeptic | pass (same session). Each number finding was re-run on two fresh loads and reproduced both times. Dropped: QB01 "3:00 AM at 11 px" (an axis label, and 11 px is the label floor); QB14 repeated dates (a chart and a log share dates by design); QB16 chart columns off the left edge (columns are spread on purpose). The five-number re-derivation is in lane 2 | `/tmp/rev-ring3/skeptic.log`, `quick.log` |
| P5 | Improve | three directions in text, at the end of this file. Prototype not run: review only, no file may change | this file |
| P6 | Verify | not run: nothing was changed | |
| P7 | Report | pass | this file |
| Mac window | Native window and menu bar item against Apple's Human Interface Guidelines | not run: the battery has no runbook lane for a native window. Checked by eye only: the traffic lights, the segmented control used as the view switcher in the toolbar, the menu bar item as a monochrome template-style icon with a count, a popover from the menu bar, a 2 px focus ring, dark mode and the system font all follow the guidelines. Gaps: no Edit menu among the standard menus (L5); the window moves 84 px to the left when the menu bar panel opens (L4); leak names are underlined blue web links, where a Mac window uses buttons (L6); "Check all now" is a filled accent button in the toolbar, where toolbar items are usually plain | `ring-d-menu-light.png`, run3.log `menu` |
| QB01 | Layout at 390, 768, 1500 | pass after the skeptic (the only hit was the 11 px axis label) | `quick.log` |
| QB02, QB03 to QB05 | Data truth probe, hygiene, failed load, links | QB02 not run as a probe (no source flag); the five numbers were re-derived by hand in lane 2. QB03 to QB05 not run: the battery has no script for them. A11 covers the failed load by hand | `quick.log` |
| QB06 | Phantom hover | not run: the page has no pick hook, so no check could fail | `quick.log` |
| QB13 to QB16 | Title, fact once, equal heights, left edge | QB13 pass. QB14, QB15 and QB16 were dropped by the skeptic (see P4), except that "Failed" and "Stopped" show three times each, which is L2 | `quick.log` |
| QB17 | Design match | not run: no exemplar page is named for this direction | |
| Lane 1 | Taste and defaults, controls (F1, F16, F19, F23) | finding: M10, M12, L2, L6 | `ring-d-full-home-light.png` |
| Lane 2 | Information and data truth (F2) | finding: H1, H2, M1, M2. Five numbers re-derived from the samples, all equal: 12 checks (`status/full` totals.runs), 5 leaks (leaks_found), 5 repositories, "open 1 d" (93,600,000 ms), "3 min 4 s" (184,000 ms), "1 h 27 min ago" (09:30 minus 08:03 UTC), ring 2, 1, 1, 1 (`repositories/full` by_state), Rules "3 found" and "2 found" (by_kind), "Dec 20 3:00 AM EST" (08:00 UTC) | `skeptic.log` |
| Lane 3 | States and state machines (F3) | finding: M3, M9, L8. All nine states seen; offline captured new | `d-offline-light.png`, `d-runs-aborted.png` |
| Lane 4 | Interaction and transitions (F4) | finding: M11 (no click from the ring, legend or figures to proof). Pass: leak name goes to the repository card, how-to popover, Escape closes | `d-repo-link.png`, `d-full-howto.png` |
| Lane 5 | Motion and delight (F5) | pass: the spinner is the only motion, and it stops under reduced motion (measured: animation none). No motion marks a finished check (note, not a finding) | `run2.log` `reduced motion` |
| Lane 6 | Design-system drift (F7) | finding: L7 (tag height drift). Pass: one token file, one focus ring, one tag system | `ring-d-full-repos-light.png` |
| Lane 7 | Copy, voice, brand (F8) | finding: L1. Pass: sentence case, no long dashes, 12-hour clock with the zone named (EST) | `ring-d-leak-home-light`, `ring-d-leak-repos-dark.png` |
| Lane 8 | Landing narrative | not applicable (not a landing page) | |
| Lane 9 | 3D and canvas | not applicable (no canvas) | |
| Lane 10 | Access and performance (F10) | finding: M5, M6, M8, M12. Pass: text contrast in light and dark, full and one-not-read states, every text item 4.5:1 or better (measured); primary button 5.63:1 light, 5.36:1 dark; keyboard reaches 21 stops with a visible 2 px ring and no trap; zoom 200 percent reflows with no sideways scroll. Accessibility-tree check run; limits: it does not cover live-region announcements or how VoiceOver speaks a role | `run2.log`, `run5.log` |
| Lane 11 | Workflow UX (F12) | finding: M11. Main path to fix a leak: 2 clicks (next step, then Check again), 1 decision. Pass | `d-full-howto.png` |
| Lane 12 | Responsive (F6, F13), practice defaults | finding: M7 (phone), M4. Phone rules are practice defaults | `m-full-light-scroll1.png`, `m-running-dark-scroll2.png` |
| Lane 13 | Merged into A1 to A30 | see the A rows | |
| Lane 14 | Product, outcome, workflow (F18), read-only walk | finding: M11, M10. (a) outcome: no leak stays open; for the repository owner. (b) success measure: time from leak found to leak fixed. The page shows the age of each open leak, so the measure can be read. (c) 2 clicks and 1 decision per leak, 0 waits. (d) outside ideas: snooze or accept a known false finding with a reason; open the file at the line; a new-leak notice from the menu bar item; a per-repository Check now on the Repositories view; a "fixed by you" history. (e) the system could choose by itself: retry the engine by itself (limit: no loop without a cap); give the read-access step for an unreadable repository (the contract has `grant_read_access`). (f) edge cases: see A12. (g) machine: idle, checking, stopped, idle; no move explains a change. (h) delight: a calm "all clear since Dec 16" line would reward a clean week. (i) every datum on the page is one the owner acts on. Write steps (a real check): not run: write | this file |
| A1 | Five-second test | pass: "2 leaks are open" in leak colour at the top | `ring-d-full-home-light.png` |
| A2 | Can I rest | pass in full, clear and leak states. In the one-not-read state the headline is honest, but a log row says Clear (M3) | `ring-d-unread-home-light.png` |
| A3 | Is anything red | pass: the leak strip plus the menu bar count. The unreadable repository is not in the strip, and that is by design | `ring-d-full-home-light.png` |
| A4 | Distant read, then click in | finding: M11 (ring, legend and figures do not click through) | `ring-d-full-home-light.png` |
| A5 | Reconcile | finding: H1, H2, M1 (answered in lane 2) | `skeptic.log` |
| A6 | Lying signal | finding: M3 (green Clear for a check that could not read a repository) | `ring-d-unread-home-light.png` |
| A7 | Stranger explainer | pass: words on every mark, a legend, a log | `ring-d-full-home-light.png` |
| A8 | Trace the logic | does not fit: the page shows no decision logic | |
| A9 | First-time visitor (read only) | pass with L3: empty state says "Put the pre-push hook in a repository" but gives no way to learn how | `ring-d-empty-home-light.png` |
| A10 | Expert in a hurry | pass: full keyboard path. L5: Escape from the menu panel puts focus on "Check all now", not back on the menu bar item | `run2.log` `after esc focus` |
| A11 | Hostile network | finding: M9 (a failed or slow sample read blanks the app). Pass: the engine-off state is plain, with Try again in the window and in the panel | `d-runs-aborted.png`, `d-slow.png`, `d-offline-menu.png` |
| A12 | 10x and 0x | finding: M4 (a long name breaks the cards and the strip; 20 checks overflow the chart). Pass: an accented name draws correctly; 0 data (empty, no record) is plain | `d-10x-home.png`, `d-10x-repos.png` |
| A13 | Tab away and back | not run: the samples are static, and ages are computed from the snapshot time, so a wait cannot change what is drawn | |
| A14 | Refresh | pass: view and selected repository come back after a reload; the in-page check state is lost, as expected for a sample | `run2.log` `after reload` |
| A15 | Double click, back, deep link | pass: a deep link restores the view and the selection; a second click on Check all now lands on the status text. L5: an unknown `view` value draws Home with no tab marked; Back leaves the app (the address is replaced, not pushed), which is acceptable for a Mac window | `run2.log` `bogus view` |
| A16 | Wrong order | pass: Stop shows only while a check runs | `ring-d-running-home-light.png` |
| A17 | Pre-mortem | finding: H1, H2. A month later the owner trusted "1 with a leak" or "All 2 checks" and missed what the other part of the screen said | |
| A18 | Remove one | finding: M10 (the ring repeats its legend), L2 (the chart legend repeats the words already on each column) | `ring-d-full-home-light.png` |
| A19 | Cheap or expensive | pass: edges, type and spacing look finished in both themes. L6: underlined web links | `ring-d-full-home-dark.png` |
| A20 | Error-looking layout | finding: M2 (empty chart plot in the thin, clear and leak states; window cut mid-log) | `ring-d-thin-home-light.png`, `ring-d-full-home-light.png` |
| A21 | Different concept | finding: M10 (answered in lane 14 (d) and the earlier-round section) | `cmp-*.png` |
| A22 | Who calls whom | does not fit: no system diagram | |
| A23 | Code or AI | does not fit: no model output on the page | |
| A24 | Self-diagnosis | finding: M11 (answered in lane 11) | |
| A25 | Honest to what is built | pass: every mark is drawn from a sample; Check all now and Stop say they act only inside the page (README) | |
| A26 | Two layers, one language | does not fit: no 3D view | |
| A27 | Adversarial text | pass: a repository named `<img src=x onerror=alert(1)>` shows as text; no image element, no dialog (measured) | `d-10x-home.png`, `run2.log` `alert false` |
| A28 | Reduced everything | finding: M5 (forced colours). Pass: reduced motion. Print: L9. Script off: the page stays on "Reading the contract samples…", which is expected for an app | `d-forced.png`, `d-print.png`, `d-jsoff.png` |
| A29 | Bar page test | does not fit: this is not one of the owner's tool pages with a bar page | |
| A30 | Old way | pass: the how-to uses the platform disclosure (`details`). Note: the menu panel is a hand-made dialog; the platform popover attribute would add light dismiss and focus return for free (see L5) | `parts.mjs` |

Decision service of the battery: not called, because no helper ran. Every determination is the reviewer's own judgment.

Findings by level: VISUAL 5, UI 9, UX 5, WORKFLOW 1, PRODUCT 1 (high and medium only, counted once each).

## Earlier findings (run 2), checked one by one

| Run 2 | Now | Result |
|---|---|---|
| F1 HIGH: two answers to "which repositories leak" | The strip still names sample-site as a leak. The ring says "1 with a leak". The sample-site card says "Cannot read". A click on the sample-site leak opens a card that shows no leak. The README now calls it a fault of the samples, but nothing on the page marks the conflict | not fixed: H1 |
| F2 HIGH: phone cuts chart, hides ring | Commit 1b50045 fixed the cut leak rows and the cut ring. Still there: the chart cuts the newest column (the leak) at the right with no scroll cue; the log table scrolls sideways and hides Finds and Took; the title bar is squeezed, so its second row covers the heading | partly fixed: M7 (phone cap) |
| F3 MEDIUM: totals do not reconcile | The note "The latest 5 of 12 checks. The figures above count all of them." was added in the full state. In other states the note says "All 2 checks." beside "9 checks run", and the chart title still names the 7-day range over 5 columns | fixed in full, broken elsewhere: H2, M1 |
| F4 MEDIUM: spinner row cramped | "Checking 0 of 5" and Stop now have a clear gap | fixed |
| F5 MEDIUM: menu panel repeats the window | The panel now holds the count, the newest leak, the last check, Check all now and Open Spillproof | fixed |
| F6 MEDIUM: stray spacing and empty space | The gap between the legend and the log heading is fixed. A single bar still sits in an empty 776 px plot (thin, leak). In the full state there is 128 px of empty plot at the right (measured). The ring column ends far above the log | partly fixed: M2 |
| F7 MEDIUM: log cut at the window edge | Worse. At 1280 by 880, 1 of 5 log rows is fully visible (measured: body 722 px tall, 921 px of content), with no fade and no "more" line | not fixed: M2 |

## Findings

### H1 HIGH. Two answers to "which repositories have a leak" (F2.01, A5, A17; UX)
Pictures: `ring-d-full-home-light.png`, `ring-d-full-repos-light.png`, `/tmp/rev-ring3/s/d-repo-link.png`.
Full state: the strip lists sample-api and sample-site as open leaks, and the menu bar says 2. The ring legend says "1 with a leak, 1 not readable". The sample-site card says "Cannot read" three times. A click on the sample-site leak opens that card, so the owner follows a leak to a page that shows none. The report line also says "5 of 5 repositories checked" next to the ring's "1 not checked yet" (sample-kit). The cause is in the samples (`status/full` against `repositories/full` and `report/full`, as the README notes). The page still draws both answers with no sign that they disagree. The skeptic asked "is this a fixture?" Yes, but the engine reads these parts at different times, so the conflict can happen with live data too. It stays HIGH because the main task (fix the open leak) leads to a wrong page.
Fix: fix the samples (a samples change, not a look change). In the look, compare `status.open_leaks` with `repositories` and mark a repository that disagrees ("leak reported; repository not readable since ...") on the strip and on the card.

### H2 HIGH. "All 2 checks." next to "9 checks run" (F2.01, A5; UI)
Pictures: `ring-d-clear-home-light.png`, `ring-d-unread-home-light.png`, `ring-d-leak-home-dark.png`.
In All clear and One not read, the figure says 9 checks run, while the chart note says "All 2 checks." and the log heading says "Log of the 2 newest of 2 checks". In Leak open the numbers are 3 and "All 1 checks.". The page builds "All N checks" from `runs.page.total` and does not compare it with `status.totals.runs`, the same window the figure uses. The samples disagree (`status/all-clear` runs 9, `runs/all-clear` page.total 2), but the word "All" is the page's own claim, and it is false beside the figure. Reproduced on two fresh loads.
Fix: when `runs.page.total` is less than `status.totals.runs`, write "The latest 2 of 9 checks", and never write "All" unless the two agree.

### M1 MEDIUM. Two answers to "when was the last check", and a chart title with the wrong range (F2.01; UI)
Pictures: `ring-d-thin-home-light.png`, `ring-d-full-repos-light.png`, `ring-d-full-home-light.png`.
Thin: the only check in the log and the chart is Dec 19, 3:00 AM, scope One repository. The line under it says "Last check 1 h 27 min ago" (Dec 20, 3:03 AM) "1 of 1 repositories checked". Full: the repository cards say "Checked 1 h 30 min ago" (start time) and Home says "1 h 27 min ago" (finish time), so there are two clocks for one check. In every state, the chart title says "Dec 13 to Dec 20" over columns that start Dec 16, Dec 19 or Dec 20. That range belongs to the figures, not to the chart.
Fix: take "last check" from one field everywhere. Title the chart with its own first and last dates, and keep the 7-day range beside the figures.

### M2 MEDIUM. Empty plot and cut log (F6.03, A20; VISUAL)
Pictures: `ring-d-thin-home-light.png`, `ring-d-leak-home-light.png`, `ring-d-clear-home-light.png`, `ring-d-full-home-light.png`, `ring-d-running-home-light.png`.
One or two zero-height bars sit at the left of a 776 px plot, and the rest is blank: this reads as a broken chart. In All clear the chart is two flat 4 px lines. In the full state the log promises "5 newest" and shows 1 full row above the window edge (measured), with no cue. The ring column stops about 300 px above the end of the log.
Fix: size the plot to the column count (about 64 px a column, left aligned, with a short note for 1 or 2 checks). Fit the window to the log, or show "4 more below" with a fade.

### M3 MEDIUM. A green "Clear" for a check that could not read a repository (F3, A6; UI)
Picture: `ring-d-unread-home-light.png`.
In the One not read state, the log and the chart show the Dec 20 check as Clear in green. The line under them says "2 of 2 repositories checked, 1 of them not readable". The look's own state list (`shared/data.mjs`, `unread`) pairs `runs/all-clear` with `report/unreadable-repo`, so the page builds a state where the signal lies.
Fix: pair the state with a run sample whose outcome reflects the unreadable repository, or mark a run "Clear, 1 not read" when the report says so.

### M4 MEDIUM. Long names and many checks break the layout (A12, F6; UI; forced state, capped)
Pictures: `/tmp/rev-ring3/s/d-10x-home.png`, `d-10x-repos.png`, `m-10x-home.png`.
A 200-character repository name does not wrap in a card. It runs 1,291 px across a 248 px card and over its neighbours. The strip makes the window body 1,767 px wide in a 1,080 px window, which pushes the next-step controls out of view. With 20 checks the chart is 1,268 px in a 776 px plot on the desktop, with no scroll cue. Escaping held (A27 pass).
Fix: wrap or truncate names with the full name in a tooltip; let the strip wrap; cap the chart at the latest N checks that fit and say so.

### M5 MEDIUM. Ring and legend rely on colour alone (F1.17, A28; VISUAL)
Pictures: `ring-d-full-home-light.png`, `/tmp/rev-ring3/s/d-forced.png`.
Light theme, measured grey levels: clear 80, leak 91, not readable 85. Three of the four ring segments become the same grey, and the legend dots all have the same shape, while the tags elsewhere use a shape for each state. With forced colours, the legend dots and the chart bars disappear, including the Dec 20 leak bar, but the ring keeps its colours, so the ring has no key.
Fix: put the tag shapes (triangle, check, diamond, ring) in the legend and on the arcs, and draw bars with a border that survives forced colours.

### M6 MEDIUM. "Not checked yet" arc and dot under 3:1 (F10, WCAG 1.4.11; VISUAL)
Picture: `ring-d-full-home-light.png`. Measured: the arc and dot at 50 percent opacity on the light window give 2.45:1 (3.39:1 in dark, which passes).
Fix: use a solid mid grey of 3:1 or more instead of opacity.

### M7 MEDIUM. Phone: squeezed title bar, cut newest column, hidden columns (F13; practice default, capped)
Pictures: `/tmp/rev-ring3/s/m-full.png`, `m-full-light-scroll1.png`, `m-running-dark-scroll2.png`.
At 390 px the title bar needs 80 px but gets 54 px. It shrinks inside the window, so the row with "2 open" and Check all now hangs over the heading (measured: pill bottom 244.6 against heading top 239.3), and while the window scrolls the legend slides under the pill. The chart cuts its newest column, the leak, at the right edge (368 px of content in 342 px; 447 in 342 while checking) with no cue. The log scrolls sideways and hides Finds and Took. The ring now sits at the left, with half the width empty.
Fix: stop the title bar from shrinking (a fixed flex size); start the chart scrolled to the newest column, or show only the last 4; on a phone, use rows of two lines instead of the table.

### M8 MEDIUM. The whole window has role "application" (F10; UI)
Source: `shared/shell.mjs`; accessibility-tree check in `run2.log`.
The window wraps headings, a table and a figure in `role="application"`, which tells a screen reader to turn off its reading keys for a page that is a document to read. The status pill also has `role="status"` and is redrawn on every click, so an announcement can repeat.
Fix: remove the role (a plain region with a label), and keep one live region for the check progress.

### M9 MEDIUM. A failed or slow sample read blanks the whole app (F3.27, A11; UX; forced state, capped)
Pictures: `/tmp/rev-ring3/s/d-runs-aborted.png`, `d-slow.png`.
When one sample read fails (the runs file), the menu bar, the window and the controls all go, and a developer line is left: "Could not read the contract samples: Failed to fetch". While the read is slow, the page shows only "Reading the contract samples…" with no window frame, so loading looks different from loaded.
Fix: draw the window at once with a loading state in each part. If one part fails, show it in that part with Try again and keep the rest.

### M10 MEDIUM. The idea now rests on a donut that repeats its legend (A18, A21; PRODUCT; taste, capped)
Pictures: `ring-d-full-home-light.png` and the comparison captures `/tmp/rev-ring3/s/cmp-ledger.png`, `cmp-roster.png`, `cmp-gauge.png`.
Once the shared run chart, the shared log and the three figures were added, most of Ring's Home is the same parts as the earlier directions (see the next section). The one part of its own is the ring. The ring gives the share of 5 repositories, and the legend under it gives every count again. A cover test: hide the ring and nothing is lost. Hide the legend and the counts are gone.
Fix (a choice of direction, so the owner decides): make the ring do work the legend cannot, for example one segment per repository, clickable, ordered by state, with the leak segment pulled out. Otherwise drop it and admit that the direction has merged with the others.

### M11 MEDIUM. Unread and unchecked repositories have no next step; the ring and figures lead nowhere (F12, F18, A4, A24; WORKFLOW)
Pictures: `ring-d-full-home-light.png`, `ring-d-full-repos-light.png`.
sample-site "Cannot read" and sample-kit "Not checked yet" show no action anywhere in Ring. The contract has `grant_read_access`, and the earlier Roster direction shows "Give read access" for it. The ring, the legend rows and the three figures are not clickable, so "1 not readable" cannot be followed to the repository.
Fix: make each legend row a link to the Repositories view filtered to that state; put the next step (Give read access, Check now) on the card.

### M12 MEDIUM. The fix-a-leak control is an 18 px line of text (F19, F10 target size; UI)
Picture: `/tmp/rev-ring3/s/d-full-howto.png`. Measured: "Replace the secret" is 126 by 18 px and "Remove it from the files" is 156 by 18 px, under the 24 px floor.
This is the one loop action on the page, and it looks like a caption with a chevron.
Fix: make it a real button of at least 28 px, kept beside the leak.

### Low (one line each)
- L1 Copy: "All 1 checks.", "Log of the 1 newest of 1 checks", "1 finds" on a card; "Cannot read" three times on the sample-site card (`ring-d-leak-repos-dark.png`, `ring-d-full-repos-light.png`).
- L2 The chart legend repeats the word already on each column; "Failed" and "Stopped" show three times on Home (QB14).
- L3 The empty state names the pre-push hook but gives no link or how-to (`ring-d-empty-home-light.png`).
- L4 The window jumps 84 px to the left when the menu bar panel opens (measured: left 100 to 16).
- L5 Focus after Escape from the panel goes to Check all now, not to the menu bar item; an unknown `view` value marks no tab.
- L6 Leak names are underlined blue links, which look like the web in a Mac window.
- L7 The "Not checked yet" tag is 23 px tall, while the other tags are 19 px (measured), so the cards do not line up.
- L8 Check all now and Stop change only the toolbar: no Checking or Stopped column is added to the chart or the log, while the sample "Check runs" state shows one.
- L9 Print keeps the window's scroll box, so a printout shows one log row; the Rules "3 found" does not say over which period; the menu bar clock disappears when the engine is off.

## Does the layout resemble ledger, roster or gauge?

Yes, more than at run 2. New captures of all three earlier directions were set side by side with Ring (full state, 1280 px):
- The window frame, the Home, Repositories and Rules tabs, the "2 open" pill and Check all now are the same as in ledger and roster. Gauge puts the button in a footer.
- The run chart is ledger's idea: one column per check, rust bar labelled on top, dashed boxes for Stopped and Failed, date and time under each column. Ring draws it with the shared `runChart` part.
- The log table is roster's: the "Checked (EST)" column, the Result tags, the Scope words.
- The three figures with words under them are gauge's figure row.
- The "Last check 1 h 27 min ago: 5 of 5 repositories checked…" line is in all four.

What is Ring's own: the donut with its legend in a right column, and the leak strip at full width above everything (ledger and roster put "Open now" in a right column, gauge in text rows). The owner asked for the chart and the figures in every direction (commit 23ce631), so the likeness is partly by request. The result is that Ring is now ledger's chart plus roster's log plus gauge's figures plus a donut (M10).

## Three directions for the after page (text only; no prototype, review only)

1. Ring as the navigator: one arc segment per repository, in state order, clickable. The leak strip and the log filter to the segment that is picked. The figures move into the ring centre. This keeps the idea and gives the ring work the legend cannot do.
2. Strip first, history second: drop the donut. The leak strip becomes the full first screen, with large next-step buttons and the unreadable repositories as a second kind of row ("needs a look"). The chart and the log go below the fold. This is closest to the job sentence.
3. Menu bar first: the panel becomes the product (count, leaks with next steps, unreadable repositories). The window becomes a history view only. This is the most Mac-like, but it is close to gauge.

Recommended: 1, because it is the only one that keeps Ring different from the earlier rounds and also fixes M10 and M11.

Counts: blocker 0, high 2, medium 12, unanswered 0
