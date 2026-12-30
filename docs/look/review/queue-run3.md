Gate: FAIL (0 blocker, 0 high, 2 medium open; 15 low)

# Queue, design review run 3

Direction: Queue of the Spillproof look (`docs/look/queue` with `docs/look/shared`). FULL run of the design skill (P0 to P7) by one independent reviewer, December 29, 2026. I did not draw this page and I did not read the earlier Queue or compare verdicts. Read only: the one file I wrote is this report. Scripts and pictures are in `/tmp/q3` (outside the repository).

Build under review: HEAD a7ef295 (round 38). `git status` shows only the untracked `.review/`.

Skill: the design skill (SKILL.md, runbook.md, check-library.md, `references/native-mac-windows.md`). Helpers: none started, so no Jev call; every determination is my own judgment, logged here. Tools: Playwright with system Chrome (the server at port 8765 was up), so 390 is a real 390 viewport. One browser at a time, closed at the end.

## P0 intake

- Surface: native Mac app mock in HTML (menu bar icon and panel, one window with Home, Repositories, Rules). Job in one sentence: show whether a leak is open, what to do about it, and what Spillproof watches, how many checks ran and what they found, so the owner can glance and rest. Source: the owner's brief as given to me. Not UNCONFIRMED.
- Rest in five seconds: yes in every state. Headline, menu bar badge and menu panel agree ("1 leak is open, 1 not confirmed", badge 1).
- Pages: 9 states x 3 views x 4 widths (390, 760, 1100, 1440) x 2 themes = 216 pages, plus the menu panel at 390, 1000, 1440; how-to boxes at 390, 760, 800, 1100, 1440; edge data.
- Safety: local static server, GET only, no write, no sign-in.

## Evidence (P1)

| Check | Result | Evidence |
|---|---|---|
| 216 pages: console and page errors, sideways overflow (page and main), element past the edge, text under 12 px, targets under 24 px, h1 count | 0 errors except one 404 (`favicon.ico`, L11); 0 overflow with how-tos closed; 0 past the edge; 0 text under 12 px; 0 targets under 24 px; 1 h1 each | `/tmp/q3/sweep.log`, `matrix.json` |
| Contrast (4.5, 3 for large text), every text node in the window, 216 pages | 0 failures | `sweep.log` |
| Project tests `node --test test/look.test.mjs` | 14 of 14 pass, including "queue: every number on every screen is read from the contract samples" | run in the repo |
| Numbers from samples (A5), re-derived by hand | see table below | samples, `texts.json` |
| Flow: Check all now, Stop | Check all now becomes "Checking 0 of 5" with Stop, focus kept on the new button; how-to "Check again" buttons disabled while it runs; Stop returns to "Check all now" with "Stopped" and focus kept; works the same from the menu panel and both places stay in step; a double click does not stop the check; Escape closes the panel and returns focus to the menu bar item | `/tmp/q3/flows.log` |
| Keyboard | tab order is logical (switcher, menu bar item, three tabs, Check all now, then board in column order); focus ring 2 px blue, visible on buttons, links, summaries and check steps in both themes | `flows.log`, `s/focus-run.png` |
| Edge data (samples rewritten in the browser route, no file changed) | `<img onerror>` as a repository name: 0 dialogs, 0 images in Home, Repositories and the panel; a 168 character name at 390 and 1100: no overflow; 30 checks: wraps to six rows at 1440, vertical at 390, no overflow; 9 open leaks with the panel open: panel grows to 437 px, no overflow; unknown kind, step, outcome, scope and state: read "Unknown", never clear; zero repositories: "Nothing is watched yet" | `/tmp/q3/edge.log`, `s/edge-*.png` |
| Opened how-to box (`details.step`) at 390, 760, 800, 1100, 1440 on Home and Repositories | clipped and pushes the window sideways at 780 to 1040 wide on Repositories (M1) | `/tmp/q3/howto.log`, `hw2.mjs`, `s/howto-clip-900.png` |

## Run table

| Phase / lane / question | Result | Evidence |
|---|---|---|
| P0 intake, job in one sentence, safety | pass | above |
| P1 capture, 216 pages | pass | `matrix.json` |
| P2 layout and overflow | finding M1 (opened how-to), otherwise pass | `howto.log` |
| P2 tap targets (24 px) | pass | `sweep.log` |
| P2 contrast, both themes | pass | `sweep.log` |
| P2 keyboard and focus | pass; L9 (five non-interactive tab stops) | `flows.log` |
| P2 themes (light, dark, system) | pass; dark pictures read like light | `s/full-home-390-dark.png`, `full-home-1100-dark.png`, `full-rules-1440-dark.png` |
| P2 states (9) x views (3) | pass with findings M2, L1 to L3, L5, L10, L13, L14 | `texts.json` |
| P2 network and console | pass; one favicon 404 (L11) | `sweep.log` |
| P2 responsive 390, 760, 1100, 1440 | pass for layout; M1 between 780 and 1040; L12 | pictures |
| P2 edge data (A-rows on long, hostile, many, unknown, zero data) | pass | `edge.log` |
| P2 work loop (lane 14, read only walk): every action opened, every repository link followed | pass; the four steps each open a short how-to and a "Check again"; a repository link opens Repositories with the row selected | `flows.log` |
| P2 lane 9 (3D and canvas) | skipped, not applicable | no canvas |
| P2 phone-device lane | not run: no device; 390 was checked as a viewport only | runbook says no device lane |
| P2 native Mac window lane (NW01 to NW13) | not run: the runbook has no lane for it; the scripts need Swift source and a built app, and this is an HTML mock. Checked by hand against Apple's guidelines instead, see the section below | `references/native-mac-windows.md` |
| A5 every number has one source | pass (table below) | `test/look.test.mjs`, hand check |
| A-rows on honesty (what a screen does not show) | findings M2, L2, L3, L8 | below |
| A26 (two views of one thing) | the board, the Repositories view and the panel show the same repositories and steps; they agree, except L6 (the panel gives the second leak no step) | pictures |
| A29 (bar page) | does not fit: the check sequence is a timeline of status dots, not a bar chart | `view.mjs:runs` |
| Other A1 to A30 | pass or do not fit; none gave a finding beyond those listed | |
| P3 judge | below | |
| P4 skeptic | below | |
| P5, P6, P7 report | this file | |

## Numbers re-derived from the samples (A5)

| Number on screen | Source | Result |
|---|---|---|
| Full: 5 repositories watched, 12 checks, 5 leaks found | `repositories/full` totals 5; `status/full` runs 12, leaks_found 5 | match |
| Full: "1 leak is open, 1 not confirmed" | `status/full` open_now 2; `sample-site` is "unreadable" in `repositories/full` | match |
| Full: checks 0, ?, ?, 0, 2 finds, "1 not read" | `runs/full` rows (running row dropped because `report/full` says finished); `report/full` unreadable 1 | match |
| Full: "Newest 5 of 12 checks" | `runs/full` page total 12, five finished rows | match (the 12 counts the running row, L3) |
| Full: "Last check 1 h 27 min ago. It found 2 leaks." | `report/full` finished 08:03Z, status generated 09:30Z, total 2 | match |
| Leak: 2 repositories, 3 checks, 1 leak found, "Newest 1 of 3" | `repositories/leak-open`, `status/leak-open` runs 3, `runs/leak-open` one row | match |
| Leak: "Private address, open 10 min" with "Last check 1 h 27 min ago. It found 1 leak." | `status/leak-open` age 600000 ms; `report/leak-open` 08:03Z | each matches its sample; the samples disagree with each other (L1) |
| Unread: 9 checks, "Newest 2 of 9", "0 finds 1 not read" | `status/all-clear` runs 9; `runs/all-clear` 2 rows; `report/unreadable-repo` unreadable 1 | match |
| Thin: 1 repository, 1 check, 0 leaks | `status/thin`, `runs/thin` | match; no "Last check" line is printed because the report check is not in the list (correct, no second time for one check) |
| Rules, Full: Key 3, File 2 | `status/full` by_kind | match, and 3 + 2 = the tile "5 leaks found" |

Does any screen print one thing twice or count one thing two ways? No time is printed twice for one check (the report line is dropped when the list does not hold that check). The counts "5 leaks found" (all checks), "2 finds" (the newest shown check) and "It found 2 leaks" (same check) are three different things, each labelled and each matching its sample; the words differ though (L4).

## Native Mac window and menu bar panel, by hand against Apple's Human Interface Guidelines (lane not run, see table)

| Point | Result |
|---|---|
| Window controls (NW01, NW02) | the mock draws its own traffic lights. Does not fit a mock; the real app must use the system frame and controls. Noted, not a finding. |
| Toolbar homes (NW11) | segmented Home / Repositories / Rules at the leading edge and one action at the trailing edge. Few items, grouped by use. Pass. |
| Tinted controls (NW06) | one filled blue primary action; the rest are plain. Pass. |
| Sidebar (NW07, NW12) | none; three views in a segmented control is within the guidance for few sections. Pass. |
| Bottom bar (NW04) | none. Pass. |
| Window title | no title is shown in the frame; a window should carry a name for the Window menu and Mission Control. Low, covered in L6. |
| Narrow widths (NW10) | 390 is not a Mac window width; at 760 and 1100 the toolbar keeps all three tabs and the action, nothing overlaps the controls. Pass. |
| Menu bar item | shape differs by state (shield, triangle, question mark, dashed), badge number shows open leaks, label for assistive tech says the state. Pass. |
| Menu bar panel | one thing to do next, one action, one way into the window; Escape closes it and returns focus; keeps within 320 px and fits at 390. The pointer tip sits under the clock, 55 px from the icon (L6). |
| Key and inactive window looks (NW09) | not run: a mock has one look. |

## Findings, ranked

### Medium

**M1. Repositories (Full and Leak states, 780 to 1040 px wide; also 1150 to 1400 with the menu panel open): the how-to of a step is cut off.** The step button sits at the right end of the row, but its box (270 px) opens to the right from the button's left edge (`.howto-box`, `base.css:96`; the right-aligned rule at `base.css:98` and `:124` has no entry for `.q-ra`). At 900 wide the sentence "Make the old secret invalid and issue a new one ..." is cut mid-word by the window, the main area gets a sideways scroll (849 against 768 at 800 wide), and the "Check again" button next to it is half out. The how-to is the answer to "what do I do about this leak", so this is the most important text on the screen when it is open. Evidence: `/tmp/q3/howto.log`, `s/howto-clip-900.png`. Home is not affected (checked at five widths). Fix: right-align the box for `.q-ra`.

**M2. Home, Full and Check runs states: the check sequence draws a one-repository check and a push-screen check as the same green "Clear" as a full check, and keeps the scope only in a hover title.** `runs/full` holds Dec 19 as `one_repository` (1 repository checked), Dec 18 as `push_screen` (failed) and Dec 16 as `full_check` (5 checked). The page prints all of them with the same dot, tag and "0 finds". The scope and the duration are only in `title` and `aria-label` of the step (`view.mjs:55`). A keyboard user who focuses the step sees no tooltip (`s/focus-run.png`), and a touch user has no hover. So "Clear, 0 finds" on Dec 19 reads as "everything was clear that day" when it covered one repository of five. That is the thing the sequence must say honestly it does not show. Fix: print the scope word on the step when it is not "All repositories" ("One repository", "Before a push"), as the unread count already is.

### Low

- **L1. Leak, Home and panel:** "Private address, open 10 min" next to "Last check 1 h 27 min ago. It found 1 leak." A leak 10 minutes old was not found 87 minutes ago. Cause: `status/leak-open` (age 600000 ms) and `report/leak-open` (08:03Z) disagree. The page prints each faithfully. Ask the contract owner to fix the sample.
- **L2. Unread, Home:** the newest check is drawn as a green dot and a green "Clear" tag, with "0 finds 1 not read" in grey text. The headline above is amber, so the screen does not mislead, but the sequence on its own marks a check that skipped a repository as plain clear.
- **L3. Full, Home:** "Newest 5 of 12 checks" does not say the figures above ("12 checks", "5 leaks found") count all of them, while the five drawn checks hold 2 finds. Also the 12 includes the running check that Full drops from the list, so "12" and "five finished of 12" do not add up (sample: `status/full` counts the running row).
- **L4. Words:** "finds" (check steps, Repositories rows), "leaks found" (facts, report line) and "found" (Rules) name the same unit; "finds" is never explained.
- **L5. Rules, Full and Unread:** each card says "None found" with no caveat; the one-line caveat "Counts are for the repositories read" is below all cards (the shared `noneWord` helper that says "None in the repositories read" exists and is not used). The counts have no range ("3 found" of Dec 13 to Dec 20 is not said).
- **L6. Menu panel:** the second open leak is a bullet with no step and no "not confirmed" (Full: "sample-site, File to keep private", which is the unconfirmed one). The pointer tip points at the clock, not at the menu bar item. The window has no title. The panel is otherwise sound.
- **L7. Running, Home at 1440 x 900:** the newest check ("Checking now") wraps to a second row of the sequence, below the fold of the window; the only sign at the fold is "Checking 0 of 5" in the toolbar. A check started with the button adds no step to the sequence (mock limit).
- **L8. Sequence honesty about time:** steps are evenly spaced whatever the gap between them; the seven older checks of Full have no marker at the left end; the range "Dec 13 to Dec 20" in the facts row has no label, and the first drawn check is Dec 16.
- **L9. Keyboard:** the five to thirty check steps are tab stops (`tabindex="0"`) with nothing to do, and the focus ring overlaps the next dot.
- **L10. Repositories, Full:** "sample-api: Key or token, open 1 d | Key or token 1, File to keep private 1" repeats the kind and shows a file find that is not open and has no step. The sample puts that file leak in sample-site. No page contradicts a sample, but a reader cannot tell what to do about the file find.
- **L11. All pages:** `favicon.ico` 404 in the console.
- **L12. Layout:** at 1440 the board uses 880 of 1080 px and the Clear column drops under the others, leaving a hole; "Clear" is printed in the column head and again on each card; at 390 the outcome tag stretches to a full-width bar.
- **L13. Engine off, Rules:** "Your private list is in use." is printed while the engine is not running (rules sample still loads).
- **L14. Full, Home:** the stopped check reads "Stopped" with "Not checked yet" under it; "Unknown finds" would be plainer. "Give read access" opens a how-to that does not say how.
- **L15. How-to box:** it covers the card of the repository it explains (Home, Replace the secret).

## The owner's four reasons

1. **The design skill.** One spine (work first), one motif (board by need, then the sequence), a clear hierarchy and shapes with every colour. Layout is original to this direction, not a table of cards. Pass.
2. **Information design.** Home answers at a glance in every state: what is watched ("5 repositories watched"), how many checks ("12"), how many finds ("5 leaks found"), how many repositories, and the state of any leak in the headline, badge and board. Empty, no record and engine off say one sentence and one action. Held back by M1 and L3.
3. **Data visualization (the check sequence).** It reads as a history in every state: one dot with a time for Thin and Leak, five or six for Full, vertical at 760 and below, and the cut is said ("Newest 5 of 12 checks, oldest first", "All 1 check"). Failed, stopped and running are never drawn as zero. It does not say what each check covered (M2) and does not mark time gaps (L8). It carries no magnitude, so it is a status timeline, not a chart.
4. **Actionability.** Each open leak sits under the one step that clears it, the step opens a how-to and a "Check again", and each repository not read or not checked has its own column, row action and sentence. Strong. Held back by M1 (the how-to cut off on Repositories at laptop widths) and L6, L10, L14.

## Judge

The page is accurate to its samples (14 of 14 tests, every number re-derived), has no console errors, no overflow with the boxes closed, no contrast or target failure at four widths in both themes, and answers the Home question at a glance. Two things stop a pass. M1 is a plain layout fault on the one control that carries the "what to do" text. M2 is the sequence hiding the one fact that makes a "Clear" mean less. Both are small fixes. Gate: FAIL until both are fixed; I would expect a pass on the next run if so.

## Skeptic

- Tried to disprove M1: is it a mock-only artefact? The clip happens in the shipped CSS at ordinary laptop window widths (780 to 1040) and with the menu panel open up to 1400; the picture shows the text cut. Confirmed. Home was tested too and is clean, so the scope is Repositories.
- Tried to disprove M2: the scope is in the `title` and `aria-label`, so it is not hidden from a screen reader. True, and that is why it is not high. But a focused step shows no tooltip (picture), touch has no hover, and a sighted keyboard user never sees it. Confirmed at medium.
- Tried to raise L2 to medium: the amber headline and the "1 not read" text mean the screen as a whole does not mislead. Kept at low.
- Tried to raise L1 to medium: the page prints each sample faithfully, and no page change fixes two samples that disagree. Kept at low, with a note for the sample owner.
- Checked that none of my lows hides a real contradiction between two screens: Home, Repositories and the panel agree on repositories, steps and counts in all nine states.
- Not run: native window key and inactive looks (a mock has one look), phone device, real screen reader (I read the accessibility labels only).

Gate: FAIL (0 blocker, 0 high, 2 medium open; 15 low)
