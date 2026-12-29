# Ledger, design review round 7 (fresh agent, FULL)

Gate: FAIL. 6 medium open, no blocker or high. The how-to still lies over the second leak's step (N17). The new title-bar pill says "2 open" with no noun, in 13 px at the trailing edge, and Home has no heading of its own (N25). New this round: at 390 the four totals sit off the right edge (N26); at 900 px and narrower the newest check (the leak) is off the chart (N13r); a schema-valid "totals unknown" answer prints "null" on Home (N27); the Dec 19 column reads "0 Clear" on a day a leak was open, because scope and repository count show only on hover or not at all (R7-1).

Page: `docs/look/ledger/` at HEAD 16b6f6f (look last changed in 9685ceb), Spillproof Mac app look, direction Ledger. Run by hand on 2026-12-29: headless Chrome shots, a CDP click test in node with real mouse and key events (`Input.dispatchMouseEvent`, `Input.dispatchKeyEvent`), CDP media emulation, the CDP accessibility tree, and node render probes on the samples and on altered copies in memory. No Playwright. No repository file was changed; every file written is under `.review/`.

Shots: `.review/shots4/r7b-*` (prefix `r7b-` keeps this run apart from older files in the folder):
- the 9 Home states, light, 1280 × 900
- dark with the menu open: full, leak, unread, offline, running, empty; light with the menu: thin, no record
- Repositories and Rules for full, empty, offline, leak, unread; full dark Repositories and Rules; the deep link `repo=sample-api`
- full at 768 (two shots) and 1500; CDP frames at 390 and 320
- phone 390 in an iframe: full Home, full Repositories, leak dark with the menu
- click frames `r7b-click-*.png`, media frames `r7b-media-*.png`

Scripts and output:

| Script | Output |
|---|---|
| `.review/r7b-shot.sh`, `.review/r7b-phone.sh` | shots |
| `.review/r7b-cdp.mjs` (click test, measures, widths, media) | `.review/r7b-cdp.out` |
| `.review/r7b-probe.mjs`, `.review/r7b-probe2.mjs` (render probes) | `.review/r7b-probe.out`, `.review/r7b-probe2.out` |
| `.review/r7b-skeptic.mjs` (fresh-load re-runs) | `.review/r7b-skeptic.out` |
| `.review/r7b-ax.mjs` (accessibility tree) | `.review/r7b-ax.out` |
| `.review/r7-contrast.mjs` (token contrast; tokens re-read from `base.css`, unchanged) | `.review/r7b-contrast.txt` |

HIG was read today by curl: `.review/hig7b/` (popovers, the menu bar, charts, keyboards, toolbars, focus and selection, layout); quotes used are in `.review/r7b-hig-quotes.txt`.

Excluded as sample faults, not design faults (the page prints each field as given and derives no total): the two the brief names (status vs repositories for leak-open and full); status `totals.runs` above runs `page.total` (full 14 vs 12, all-clear 9 vs 2); report/leak-open finds 2 while status/leak-open `leaks_found` is 1; thin's only run is Dec 19 while report/thin finished Dec 20 08:03. Source: `.review/r7b-probe.out` (EXCLUDED), `.review/r7b-probe2.out` (THIN_LAST_RUN).

Levels of the open findings: PRODUCT 4, WORKFLOW 2, UX 9, UI 20, VISUAL 1.

## Round 3 to 6 high and medium findings, re-checked

| id | sev then | Now | Evidence |
|---|---|---|---|
| N11: text-glyph chevron; the how-to pushed the page down (round 3) | medium | FIXED, still fixed. Drawn chevron; chart moved 0 px and the rail did not move when the how-to opened | `.review/r7b-cdp.out` (T1_chartMoved 0, T1_railMoved false), `.review/shots4/r7b-click-howto-open.png` |
| N12: unloaded days drawn as days with no check (round 3) | medium | FIXED, still fixed. One hatched slot with "Older checks are not loaded" (small parts left as low N21, R2-F4) | `.review/shots4/r7b-full-light-home-1280.png`, `.review/r7b-cdp.out` (M_slotWidths, M_coverLine) |
| N17: the how-to covers the next leak's step (rounds 4 to 6) | medium | STILL OPEN, medium. Escape, outside click and one-at-a-time work. In the new right rail the box (754,251 270×113) lies over row 2's repository link and step; two clicks there leave row 2 closed, 3 of 3 fresh loads | `.review/r7b-cdp.out` (T1_*), `.review/r7b-skeptic.out` (N17 load 1 to 3) |
| N19: two ages for "last check" (rounds 4, 5) | medium, low in round 6 | STILL LOW (N19r): Home 1 h 27 min (report 08:03Z), Repositories 1 h 30 min (repo 08:00Z) | `.review/r7b-probe.out` (LASTCHECK), `.review/shots4/r7b-full-light-repos-1280-deeplink.png` |
| R5-1: Home answer smaller than view titles (round 5) | low | CLOSED as written (Home has no h1 now); its cause is now part of N25 | `.review/r7b-skeptic.out` (N25 lines) |

## Click test (real CDP mouse and key events, fresh load each)

| Path | Result | Evidence |
|---|---|---|
| Leak step opens | PASS. A click on "Replace the secret" opens the how-to with its reason and "Check again"; nothing moves (chart 0 px, rail unchanged). Enter on the focused step opens it. FAIL for the second step while the first is open (N17). Escape from inside the box drops focus to `<body>` (R6-1) | `.review/r7b-cdp.out` (T1_open 1, T1_text, T1_row2Hit, T1_afterRow2Click [true,false], T1k_enterOpens 1, T1k_focusAfterEsc BODY), `.review/shots4/r7b-click-howto-open.png` |
| Check all now starts | PASS. Title bar goes from "Check all now" to "Checking 0 of 5" and Stop; the icon label reads "Spillproof, 2 leaks open, checking now"; both "Check again" buttons are turned off. Stop shows "Stopped" and "Check all now" | `.review/r7b-cdp.out` (T2_*), `.review/shots4/r7b-click-checking.png` |
| Tab change | PASS. Repositories then Rules: `aria-current` moves, `view=` follows in the URL, focus stays on the tab. ⌘1 does nothing (F22) | `.review/r7b-cdp.out` (T3_view1, T3_url1, T3_focus1, T3_view2, T3_url2, T3_cmd1_view) |
| State chip | PASS. "Leak open" redraws to pill "1 open" with one Open now row, URL `state=leak`, chip pressed; the Dark chip sets `data-theme=dark`; a blank click changes nothing | `.review/r7b-cdp.out` (T4_*), `.review/shots4/r7b-click-chip-leak-dark.png` |
| Escape closes the panel | PASS. The menu icon opens the panel; Escape closes it; focus returns to the icon. A panel row opens Repositories with the row marked. Focus does not enter the panel on open (N23); an outside click does not close it (R5-2) | `.review/r7b-cdp.out` (T5_*), `.review/shots4/r7b-click-menu-open.png` |

## Verdict on the four reasons he rejected earlier looks

| Reason | Ledger, round 7 | Why (finding ids) |
|---|---|---|
| [removed] craft | Fair, slipped this round | Calm: one accent, shapes and words on every tag, hairlines, a drawn chevron, nothing moves on open. Slips: the answer became a 13 px pill with no noun at the trailing edge (N25); the how-to still covers the next step (N17); 7 radii (F24); 4 targets at 18 px (N8) |
| Information design | Fair | Chart and rail read in one pass, and totals sit beside the range they count. But the one answer is the smallest bold thing on the page and says "2 open" (N25); a schema-valid unknown total prints "null" (N27); two "last check" ages (N19r) |
| Data visualization | Fair | Honest marks: Unknown has no height, hatched unloaded days, folded idle days, outcome tag and time on each column. Breaks: a one-repository check reads "0 Clear" on a day a leak was open (R7-1); the newest check is off the chart at 900 px and narrower (N13r); bars vanish in forced colours (N24); six idle days in 70 px (N20) |
| Actionability | Good, one blocking popover | Each leak has its step, a how-to and "Check again", turned off while a check runs. Open: the open how-to blocks the next step (N17); "Check again" checks everything (N14); the marked repository row has no action (N10) |

OPINION: Chart-first with a rail works at 1024 and up, and the chart is honest about what it holds. The pill swap cost the page its answer: put "2 leaks open" back at the leading edge as the page's h1. Then fix the rail's popover placement, the phone grid, and the newest-check scroll, and print scope under each column.

## RUN TABLE

| step | result | evidence file |
|---|---|---|
| P0 Intake | pass. Surface: native Mac app look (menu bar item, panel, window; dashboard and status profile) drawn as a static page. Job (from the brief, his words): show in one glance whether any watched repository leaks now and how watching went over time, then act on each leak. Persona: the owner, menu bar first, then the window. "Can I rest": the menu icon plus the title-bar pill. System in force: tokens in `shared/base.css`. Pages: one page, 9 states × 3 views, plus the menu panel. Safety: local static server, read only | `.review/brief7-ledger.md`, `docs/look/shared/base.css` |
| P1 Capture | pass (by hand). 38 state shots, 6 click and media frames, CDP measures at 320, 390, 768, 800, 900, 1024, 1100, 1280, 1500; media emulation; AX tree; render probes | `.review/shots4/` (r7b-*), `.review/r7b-cdp.out`, `.review/r7b-skeptic.out` |
| P2 Lanes | pass: every lane has a row below | `.review/ledger-report.md` |
| P3 Judge | pass. 36 open findings, each with lane, evidence and fix; severities per runbook 9.4 and DECISIONS 3 (taste rows and layout checks capped at medium; forced state capped at medium; mobile capped at medium). Level counts at top | `.review/ledger-report.md` |
| P4 Skeptic | pass. All 6 mediums re-run on fresh loads or by a second path (see each finding's Skeptic line). None dropped; none raised above medium (caps) | `.review/r7b-skeptic.out`, `.review/r7b-probe2.out` |
| P5 Improve | pass in text (directions below). Prototype not run: write (the brief forbids changing repository files) | `.review/ledger-report.md` |
| P6 Verify | not run: write (review-only run applies no fix) | `.review/ledger-report.md` |
| P7 Report | pass | `.review/ledger-report.md` |
| Lane 1 taste and defaults | fail:N25, N17, F24, N4, N5, N22 | `.review/shots4/r7b-full-light-home-1280.png`, `.review/shots4/r7b-click-howto-open.png`, `.review/shots4/r7b-offline-dark-home-1280-menu.png` |
| Lane 2 information, data truth | fail:N27, R7-1, N19r, R6-2, R2-F4. Five numbers re-derived from the samples and matched on the page: 5 watched (`repositories/full totals.repositories`); Checks 14, Repository checks 56, Leaks found 5 (`status/full totals`); "5 of 5 repositories checked, 1 of them not readable, 2 leaks found" (`report/full`). Chart faces 0, Unknown, Unknown, 0, 2 match `runs/full finds.total`. No derived total; no found text (kinds and counts only). A5 answered here | `.review/r7b-probe.out` (NUMBERS, CHART, HOME_HAS), `.review/r7b-probe2.out` |
| Lane 3 states, state machines | fail:N27, N9, N16, N18. Machine: no record → Check all now → running → {clear, leaks found, partial}; any → engine off → Try again → reload; running → Stop → "Stopped". Stale running row dropped when the report is over (`data.mjs` loadState). Breaks: totals unknown prints "null" (N27); unknown leaking state says "writes the first record" (N9); Try again shows nothing (N16); empty panel shows a last-check age (N18) | `.review/r7b-probe2.out`, `.review/r7b-probe.out` (NEW_LEAK_STATE), `.review/r7b-cdp.out` (T2b_same, M_emptyPanel) |
| Lane 4 interaction, transitions | fail:N17, R6-1, R5-2, N15, N10. Tabs, chips, menu rows, deep-link mark, Escape on panel and how-to, outside click on how-to, Stop all work | `.review/r7b-cdp.out`, `.review/r7b-skeptic.out` |
| Lane 5 motion and delight | pass. One spinner in the title bar and a ring on the menu icon during a check; reduced motion stops it (A28). Delight note: an Open now row that fades out after a clean recheck | `.review/r7b-cdp.out` (A28_reducedAnim none), `.review/shots4/r7b-running-dark-home-1280-menu.png` |
| Lane 6 design-system drift | fail:F24 (text 11, 12, 13, 16, 20, 24 px; radii 5, 6, 7, 8, 10 px, 50%, 999 px). State matrix: unknown total state not drawn (N27, cited); forced colours (N24, cited from A28) | `.review/r7b-cdp.out` (M_fontSizes, M_radii) |
| Lane 7 copy, voice, brand | fail:N25 ("2 open"), N7, N14, F20. Empty and no-record words plain and in his voice: pass | `.review/r7b-cdp.out` (T4_pillBefore), `.review/r7b-probe2.out` (THIN_WORDS), `.review/shots4/r7b-norecord-light-home-1280-menu.png` |
| Lane 8 landing narrative | does not fit: an app window, not a landing page | `docs/look/ledger/index.html` |
| Lane 9 3D and canvas | does not fit: no canvas or 3D scene | `docs/look/ledger/view.mjs` |
| Lane 10 access and performance | fail:R7-2, R7-6, R6-1, N8, N23, N21. Contrast passes: light ink2 6.66, leak text 5.77, pills 5.14 to 6.09; dark 6.29 to 8.16; light clear bar 3.68 (non-text, passes 3). Every control has a focus ring; chart columns are focusable with full labels. Accessibility-tree check (CDP `Accessibility.getFullAXTree`, standing in for `browser_snapshot`): no h1 on Home, the window is `role=application`, slots expose as untitled list items. Limits: live-region announcements and how VoiceOver speaks a role are not covered. Lab, not field | `.review/r7b-contrast.txt`, `.review/r7b-ax.out`, `.review/r7b-cdp.out` (M_under24, T1k_focusAfterEsc) |
| Lane 11 workflow UX | fail:N17, N14, N10. Loop: see leak → open how-to → act outside the app → Check again → leak leaves Open now on a clean answer. 1 decision, 2 clicks per leak; the second leak costs a dead click (N17). A24 answered here: the engine could re-run failed and stopped checks by itself and close a leak on a clean recheck, so he only reads the result (limit: it never rewrites history or replaces a secret for him) | `.review/r7b-cdp.out` (T1_*), `.review/shots4/r7b-click-howto-open.png` |
| Lane 12 responsive | fail:N26, N13r, F23 (practice defaults). Page overflow 0 at 390 and 320, but the body scrolls sideways (536 in 374) | `.review/r7b-cdp.out` (R390_*, R320_*, R768_*), `.review/r7b-skeptic.out` (N13r, N26), `.review/shots4/r7b-phone-full-light-home.png` |
| Lane 13 | merged into rows A1 to A30 (runbook 7.1) | `.review/ledger-report.md` |
| Lane 14 product, outcome, workflow | fail:R7-1, N27, N20, N19r, N10. (a) Outcome: he knows no watched repository leaks, and closes any that does. (b) Success: zero open and a short time to close; age shows, time to close does not. (c) Per leak: read step, open how-to, act outside, 1 click Check again. (d) Outside ideas: check one repository from its leak row; a notification on a new leak; per-repository timeline in Repositories; ⌘1 to ⌘3 for views; "what changed since you last looked". (e) Engine could re-run failed or stopped checks and close leaks on a clean recheck; limit as in lane 11. (f) Edge cases: A12. (g) States: lane 3; the Open now row should animate out on close. (h) Delight: lane 5. (i) Every datum is his to act on | `.review/shots4/r7b-full-light-home-1280.png`, `.review/r7b-skeptic.out` (F6b lines) |
| Native Mac window | not run: the look is a web page, not a native window. Checked instead against Apple HIG text read by curl. Results: N17 (popovers: "Ideally, a popover doesn't cover the element that revealed it or any essential content"; "let people close one popover and open another with a single click"); R5-2 (popovers close "when people click or tap outside its bounds"; the menu panel does not); N25 (layout: "place the most important items near the top and leading side of the window"); F22 (menu bar: "Support the keyboard shortcuts defined for the standard menu items"); N13r (layout: apps "need to adapt to ... window sizes"). Charts: axis-free columns with labelled values and accessibility labels meet the chart page | `.review/hig7b/*.json`, `.review/r7b-hig-quotes.txt` |
| A1 Five-second test | fail:N25. Top third: a chart titled "Checks over time" and a 13 px pill "2 open" at the trailing edge; a stranger cannot say 2 open what | `.review/shots4/r7b-full-light-home-1280.png`, `.review/r7b-skeptic.out` (N25 full) |
| A2 Can I rest | pass: menu icon (triangle and count) and the pill carry the state in every state; the menu keeps the leak mark while a check runs | `.review/shots4/r7b-running-dark-home-1280-menu.png` |
| A3 Is anything red | pass: the menu bar icon with its count is the one place; engine off has its own "?" shield | `.review/shots4/r7b-offline-dark-home-1280-menu.png` |
| A4 Distant read, then click in | fail:N10 (a leak's repository link reaches a row with no step and no action) | `.review/r7b-cdp.out` (T5_selHasAction false), `.review/shots4/r7b-full-light-repos-1280-deeplink.png` |
| A5 Reconcile | fail:N19r, answered in lane 2 (five numbers match; two last-check ages for one check) | `.review/r7b-probe.out` (LASTCHECK) |
| A6 Lying signal | fail:R7-1, N21, R7-5 | `.review/r7b-skeptic.out` (F6b), `.review/shots4/r7b-running-dark-home-1280-menu.png` |
| A7 Stranger explainer | pass: each column shows its count or Unknown, outcome tag and time; hover and focus add scope, kinds and duration | `.review/r7b-cdp.out` (M_colLabels) |
| A8 Trace the logic | pass: outcome, day and time per check, in order; zone named once | `.review/shots4/r7b-full-light-home-1500.png` |
| A9 First-time visitor | pass (read-only walk): pill → Open now → how-to → repository link → marked row. "Check again" pressed on the mock only | `.review/r7b-cdp.out` |
| A10 Expert in a hurry | fail:F22 (⌘1 does nothing; File and View menus are inert) | `.review/r7b-cdp.out` (T3_cmd1_view Rules) |
| A11 Hostile network | fail:N16 (Try again redraws the same text, no status) | `.review/r7b-cdp.out` (T2b_same true) |
| A12 10x and 0x | fail:F21 (a 100-character name is not cut). 0x passes (empty is one line). 10x passes (50 columns scroll) | `.review/r7b-probe.out` (LONG_RENDERED_IN_FULL, 10x cols 50), `.review/shots4/r7b-empty-light-home-1280.png` |
| A13 Tab away and back | not run: static samples with a fixed clock, nothing ages | `docs/look/shared/shell.mjs` |
| A14 Refresh | pass: state, view, menu and repo survive in the URL; an open how-to is lost (N15) | `.review/r7b-cdp.out` (T3_url1), `docs/look/shared/shell.mjs` |
| A15 Double click, back, deep link | pass: `repo=` restores the marked row; a second Check press sets the same flag | `.review/shots4/r7b-full-light-repos-1280-deeplink.png` |
| A16 Wrong order | pass: Check again is off during a check; engine off has no check control; Check all now is off with no repository | `.review/r7b-cdp.out` (T2_stepAgainDisabled, M_emptyCheckDisabled) |
| A17 Pre-mortem | fail:R7-1 (a month on he reads "Clear" on a day a leak was open and trusts the history) and N20 | `.review/r7b-skeptic.out` (F6b), `.review/r7b-cdp.out` (M_thinSlots) |
| A18 Remove one | fail:N22, N5, N4 | `.review/shots4/r7b-full-light-rules-1280.png`, `.review/shots4/r7b-unread-light-home-1280.png` |
| A19 Cheap or expensive | pass: hairlines, system font, one accent, quiet tags, shadowed how-to | `.review/shots4/r7b-full-dark-home-1280-menu.png` |
| A20 Error-looking layout | fail:R7-4 (343 px, 39%, of the window empty below the content at 1280×900) | `.review/r7b-cdp.out` (M_contentBottom 538, M_windowBottom 881), `.review/shots4/r7b-full-light-home-1280.png` |
| A21 Different concept | pass, answered in lane 14 (d) | `.review/ledger-report.md` |
| A22 Who calls whom | does not fit: the page has no system diagram | `docs/look/ledger/view.mjs` |
| A23 Code or AI | does not fit: the product has no model; every value is engine code | `docs/contract.md` |
| A24 Self-diagnosis | pass, answered in lane 11 | `.review/ledger-report.md` |
| A25 Honest to what is built | pass: every number comes from a sample through a contract field; actions show sample answers | `docs/look/shared/data.mjs` |
| A26 Two layers, one language | does not fit: no 3D view | `docs/look/ledger/view.mjs` |
| A27 Adversarial text | pass: a planted `<img onerror>` repository name renders escaped | `.review/r7b-probe.out` (ESC true) |
| A28 Reduced everything | fail:N24 (forced colours: chart bars vanish). Reduced motion passes (spinner off). Print passes. Scripts off shows "Reading the contract samples…" (static mock; pass) | `.review/r7b-cdp.out` (A28_*), `.review/shots4/r7b-media-forced.png`, `.review/shots4/r7b-media-print.png`, `docs/look/ledger/index.html` |
| A29 Bar page test | does not fit: not a [removed] tool page | `docs/look/ledger/index.html` |
| A30 Old way | fail:N17. A hand-made `details` box with hand-made dismiss rules and fixed offsets; the platform `popover="auto"` with CSS anchor positioning (or NSPopover natively) gives light dismiss, focus return and placement that avoids neighbours | `docs/look/shared/base.css` (`.howto-box`), `docs/look/shared/shell.mjs` (closeSteps) |

## Findings

Severity: blocker 0, high 0, medium 6, low 30. Lows are not skeptic-checked (runbook 10); each was re-measured this round.

**N17 — medium — lane 1, 4, 11, A30, TP9, TP23, HIG popovers — UX.** The leak how-to opens below its step in the right rail (x 754 to 1024, y 251 to 364 at 1280) and lies over row 2's repository link and step. A click on "Remove it from the files" lands in the box, so row 2 stays closed; a second click too.
Evidence: `.review/shots4/r7b-click-howto-open.png`; `.review/r7b-cdp.out` (T1_box, T1_row2Hit, T1_row2RepoHit "covered by the open how-to", T1_afterRow2Click [true,false] twice); `docs/look/shared/base.css` `.howto-box { top: calc(100% + 4px) }`; `docs/look/shared/shell.mjs` `if (!e.target.closest(".step")) closeSteps(null)`.
Fix: in the rail, put the box to the leading side of its step, level with its row: `.rail .howto-box { top: -10px; left: auto; right: calc(100% + 12px); }` (it then covers chart whitespace, never another row). Close an open step on `pointerdown` on any other `.step summary` and let that click open it. Native: NSPopover `.transient`, `preferredEdge: .minX`.
Skeptic: reproduced 3 of 3 fresh loads at 1280, 1500, 1280 (`.review/r7b-skeptic.out` N17). Not a fixture (full has 2 open leaks). No ruling makes it intended; HIG says a popover should not cover essential content and should let one close and another open in one click. Overlap is a layout check: medium.

**N25 — medium — lane 1, 7, A1, MA04, TP2, CS31, HIG layout — UI.** The Home answer is now only the title-bar pill: 13 px, at the trailing edge, reading "2 open" with no noun. Home has no heading for the answer (0 h1); the largest text in the window is a 16 px chart value "0". The panel says "2 leaks are open"; the window does not.
Evidence: `.review/r7b-skeptic.out` (N25 in all 9 states: pillPx 13px, h1 0, largest [16,"0"] in full); `.review/shots4/r7b-full-light-home-1280.png`; `docs/look/shared/parts.mjs` statusPill `leak: [..., \`${h.open} open\`]`; `docs/look/ledger/view.mjs` (`sentence()` is defined but never called).
Fix: pill text `${h.open} ${h.open === 1 ? "leak" : "leaks"} open`; move `${statusPill(d)}` right after `.lights`, before the tabs (leading edge); on Home draw `sentence(d)` as the h1 at the top of the rail (above Open now) at 20 px, so the answer is the first and largest text.
Skeptic: same on fresh loads in all 9 states. The pill itself is the round-7 change the brief names, but no ruling fixes its words or place; MA04 (firm) says a count names its kind; HIG layout puts the most important item top and leading. Taste row: medium cap.

**N26 — medium (practice default) — lane 12, DN04, F13 — UI.** At 390 and 320 the grid's one column is as wide as the chart's content (522 px) inside a 374 px body. The four totals ("5, 14, 56, 5") start at x 527, past the window edge at 382, and the report line is cut mid-sentence. The body scrolls sideways (536 in 374).
Evidence: `.review/shots4/r7b-phone-full-light-home.png`, `.review/shots4/r7b-ledger-cdp-390.png`; `.review/r7b-cdp.out` (R390_ddVisible "cut at 527 of 382", R390_bodyOverflow [536,374], R320 same); `docs/look/ledger/style.css` last line `@media (max-width: 720px) { .grid { grid-template-columns: 1fr; } }`.
Fix: `@media (max-width: 720px) { .grid { grid-template-columns: minmax(0, 1fr); } }` so the chart scrolls inside its own `.bars` and the rail fits the width.
Skeptic: fresh load at 390 (`.review/r7b-skeptic.out` N26: grid "521.859px", dd at 527, bodyRight 382). Measured clipped text by box. Mobile cap: medium.

**N13r — medium (practice default; was low N13) — lane 12, data visualization, HIG layout — UI.** At window widths 900, 800 and 768 the chart opens on its oldest slot and the newest check, the Dec 20 leak, is off the right edge with no visible cue. At 390 the same.
Evidence: `.review/r7b-skeptic.out` (N13r: newestVisible false at 900, 800, 768; true at 1024 and up); `.review/r7b-cdp.out` (R768_leakColVisible false, R390_leakColVisible false); `.review/shots4/r7b-ledger-full-light-home-768-cdp.png`.
Fix: after each draw, `const b = root.querySelector(".bars"); if (b) b.scrollLeft = b.scrollWidth;` and a 24 px fade on the leading edge (`mask-image: linear-gradient(to right, transparent, #000 24px)`) when `scrollLeft > 0`.
Skeptic: fresh loads at six widths, one path per width. Not phone only: a 900 px Mac window loses today's leak from the chart. Responsive rule: medium cap.

**N27 — medium (forced state) — lane 2, 3, TR04, contract "unknown is never 0 or clean" — PRODUCT.** The status schema allows totals to be unknown (every count `null`, a reason) while `leaking_now` is known. Home then prints "Checks null", "Repository checks null", "Leaks found null". Rules handles the same state ("Found counts: cannot read").
Evidence: `.review/r7b-probe2.out` (TOTALS_UNKNOWN_VALID … HAS_NULL true; RULES_VIEW handles it); `contract/status.schema.json` (`totals.oneOf` second branch); `docs/look/ledger/view.mjs` home: `<dd class="num">${t.runs}</dd>` with no null guard.
Fix: when `t.unknown_reason != null`, print each dd as `<span class="quiet">${esc(unknownText(t.unknown_reason))}</span>` (or one line "Totals: cannot read" in place of the list), and hide the kinds line.
Skeptic: second path is the source line plus the schema branch; the altered copy is schema-valid. Seen only in a forced state: medium cap.

**R7-1 — medium (was low F6b) — lane 2, 14, A6, A17, DN20, facts.json — PRODUCT.** The Dec 19 column reads "0 · Clear" though sample-api's leak opened Dec 19 07:30Z and is still open. That check covered one repository (`scope one_repository`, `repositories_checked 1`); the scope shows only in the hover label, and the repository count shows nowhere, though `contract/facts.json` lists `home.runs.runs.scope` and `home.runs.runs.repositories_checked` as Home facts.
Evidence: `.review/r7b-skeptic.out` (F6b: sample-api open since 2026-12-19T07:30Z; clear checks after: 08:00Z one_repository finds 0; face "0 Clear 3:00 AM"); `.review/r7b-probe2.out` (RUN_REPOS_CHECKED_SHOWN false); `.review/shots4/r7b-full-light-home-1280.png`.
Fix: under each column's time print the scope and count from `runs[].scope` and `runs[].repositories_checked`: "All 5", "1 repo", "Push"; draw a one-repository or push check's bar at half width, so a narrow check never reads as an all-clear day.
Skeptic: re-derived by a plain GET of `status/full.json` and `runs/full.json` (second path). The samples agree with each other here (not a sample fault). No ruling hides scope. Medium.

**N19r — low — lane 2, A5, TP5 — PRODUCT.** Home and panel say "Last check 1 h 27 min ago" (report 08:03Z); Repositories says "1 h 30 min ago" (repo 08:00Z). Evidence: `.review/r7b-probe.out` (LASTCHECK); `.review/shots4/r7b-full-light-repos-1280-deeplink.png`. Fix: in Repositories print "In the last check" for rows inside the last report's run; an age only for older rows.

**R6-1 — low — lane 10, 4 — UX.** Escape with focus on the how-to's "Check again" closes it and focus falls to `<body>`. Evidence: `.review/r7b-cdp.out` (T1k_focusInBox, T1k_focusAfterEsc BODY). Fix: in the keydown handler, if `document.activeElement` is inside the closing `details`, focus its `summary`.

**R6-2 — low — lane 2, DN11 — UI.** `fmtAge` floors at a day: 26 h reads "open 1 d"; 47 h 54 min reads "1 d". Evidence: `.review/r7b-probe.out` (OPEN_AGES sample-api 93600000 "1 d"; AGES 2874min "1 d"). Fix: under 7 days "<d> d <h> h".

**R5-2 — low — lane 4, HIG popovers — UX.** The menu panel stays open on a click outside it. Evidence: `.review/r7b-cdp.out` (T5_outsideClickCloses false). Fix: close on `pointerdown` outside `.popover` and `.mb-item`.

**N20 — low — lane 14, A17, DN24 — PRODUCT.** Six idle days fold into 70 px beside a 450 px check day. Evidence: `.review/r7b-cdp.out` (M_thinSlots "Dec 13 to Dec 18:70", "Dec 19:450"); `.review/shots4/r7b-thin-light-home-1280-menu.png`. Fix: 24 px per folded day, capped at one check slot, with "6 days, no check" printed in it.

**N21 — low — A6, DN20, lane 10 — UI.** The hatched slot explains itself only in a title, takes no focus, and nothing loads older checks though `runs.page.next_cursor` is set. Evidence: `.review/r7b-cdp.out` (M_olderFocusable null); `.review/r7b-probe2.out` (NEXT_CURSOR c0a1b2c34, LOAD_OLDER_CONTROL false). Fix: print "not loaded" in the slot, `tabindex="0"`, and make the slot a "Show older" button that reads the next page.

**R2-F4 — low — DN24 — UI.** "12 checks on record, the latest are shown." does not say how many. Evidence: `.review/r7b-cdp.out` (M_coverLine). Fix: "5 of 12 checks on record are shown".

**N14 — low — lane 7, 11 — WORKFLOW.** "Check again" in one leak's how-to checks every repository. Evidence: `.review/r7b-cdp.out` (T1_againTitle "Checking 0 of 5"). Fix: label it "Check all again" until the engine can start `one_repository`.

**N15 — low — lane 4, TP23 — UX.** Any redraw closes an open how-to. Evidence: `.review/r7b-cdp.out` (T1_afterAgain_open 0); `docs/look/shared/shell.mjs` (`root.innerHTML =`). Fix: keep the open step in `ui` and draw it open again.

**N16 — low — lane 3, A11 — UX.** Engine off "Try again" redraws the same text. Evidence: `.review/r7b-cdp.out` (T2b_same true). Fix: "Asking the engine…" with `role=status` in place of the button while the reload runs.

**N18 — low — lane 3 — UX.** With nothing watched the panel says "Last check 1 h 27 min ago" and shows a turned-off "Check all now" with no reason. Evidence: `.review/r7b-cdp.out` (M_emptyPanel, M_emptyCheckDisabled true); `.review/shots4/r7b-empty-dark-home-1280-menu.png`. Fix: in `lastCheckAgo` return "" when `report.repositories_total === 0`; show "Put the pre-push hook in a repository" in place of the button.

**N22 — low — MA03, DN17, A18 — UI.** Rules prints "None in the repositories read" on 5 of 7 rows. Evidence: `.review/r7b-cdp.out` (M_noneCount 5); `.review/shots4/r7b-full-light-rules-1280.png`. Fix: say once in the lede "Counts are for the repositories read"; leave a zero row's count empty.

**N23 — low — lane 10 — UX.** The menu panel (`role=dialog`) opens without moving focus into it. Evidence: `.review/r7b-cdp.out` (T5_focusInPanel false). Fix: focus the panel's first control on open.

**N24 — low — A28 — UI.** In forced colours the chart bars vanish. Evidence: `.review/shots4/r7b-media-forced.png`; `.review/r7b-cdp.out` (A28_forcedBar). Fix: `@media (forced-colors: active) { .bar { forced-color-adjust: none; background: CanvasText; } }`.

**N4 — low — lane 1, MA03 — UI.** Engine off says it four ways: pill "Engine not running", banner "The check engine does not answer.", and the same pair in the panel. Evidence: `.review/shots4/r7b-offline-dark-home-1280-menu.png`. Fix: keep the pill; under it print only "Try again in a minute."

**N5 — low — MA03 — UI.** "Not clear yet." restates the pill "Not every repository read". Evidence: `.review/shots4/r7b-unread-light-home-1280.png`. Fix: drop "Not clear yet."

**N10 — low — lane 4, A4 — WORKFLOW.** The marked repository row has finds but no step, age or "Check again". Evidence: `.review/r7b-cdp.out` (T5_selHasAction false). Fix: under the marked row list its open leaks with step and "Check again" (`openLeaksOf`).

**F16 — low — DN17 — UI.** A not-checked or unreadable row says its state three times (tag, Last check, Finds). Evidence: `.review/shots4/r7b-full-light-repos-1280-deeplink.png`. Fix: leave Last check and Finds empty on those rows.

**F20 — low — DN24 — UI.** Rules ("3 found") and Repositories ("Finds") name no period. Evidence: `.review/shots4/r7b-full-light-rules-1280.png`. Fix: "Dec 13 to Dec 20" under each title.

**F21 — low — A12 — UI.** A 100-character repository name is not cut. Evidence: `.review/r7b-probe.out` (LONG_RENDERED_IN_FULL true). Fix: `max-width` with ellipsis on `.link` and the name cell, full name on hover and focus.

**F22 — low — HIG menu bar — UI.** Only Escape is bound; ⌘1 does nothing. Evidence: `.review/r7b-cdp.out` (T3_cmd1_view "Rules"); `.review/r7b-hig-quotes.txt`. Fix: View > Home, Repositories, Rules on ⌘1 to ⌘3; Check All Now on ⌘R.

**F23 — low (practice default) — lane 12, DN04 — UI.** At 390 Repositories hides Last check, wraps names ("sample-/api") and cuts Finds at the edge. Evidence: `.review/shots4/r7b-phone-full-light-repos.png`. Fix: `white-space: nowrap` on the name cell; under 720 px stack State and Finds under the name.

**F24 — low — lane 6 — UI.** Text 11, 12, 13, 16, 20, 24 px; radii 5, 6, 7, 8, 10 px, 50%, 999 px. Evidence: `.review/r7b-cdp.out` (M_fontSizes, M_radii). Fix: 4 sizes (20, 15, 13, 11) and 2 radii (6, 12) plus 999 for tags.

**N7 — low — lane 7 — UI.** Thin reads "1 of 1 repositories checked". Evidence: `.review/r7b-probe2.out` (THIN_WORDS). Fix: singular when the value is 1.

**N8 — low — lane 10 — UI.** Repository links and step summaries are 18 px tall. Evidence: `.review/r7b-cdp.out` (M_under24, 4 controls). Fix: `min-height: 24px; display: inline-flex; align-items: center` on `.link` and `.step summary`.

**N9 — low (forced data) — lane 3 — UX.** An unknown `leaking_now.state` shows pill "Checking now" and "Check all now writes the first record." Evidence: `.review/r7b-probe.out` (NEW_LEAK_STATE). Fix: print that line only for `no_record`.

**R7-2 — low (new) — lane 10 — UI.** Home has no h1; its headings start at h2 ("Checks over time"). Evidence: `.review/r7b-ax.out`; `.review/r7b-cdp.out` (T3_homeH1 []). Fix: the h1 of N25.

**R7-4 — low (new) — A20 — VISUAL.** At 1280×900 the content ends at y 538 in a window that ends at 881: 39% of the window is empty below a 190 px chart. Evidence: `.review/r7b-cdp.out` (M_contentBottom 538, M_windowBottom 881); `.review/shots4/r7b-full-light-home-1280.png`. Fix: `.col-track { height: clamp(190px, 40vh, 320px) }`, so the chart takes the free height.

**R7-5 — low (new) — A6 — UI.** The running check's column shows a large "Unknown" beside a "Checking" tag; its reason ("Checking now") is only in the hover label. Evidence: `.review/shots4/r7b-running-dark-home-1280-menu.png`; `docs/look/ledger/view.mjs` (`val` for `finds.total == null`). Fix: for `outcome === "running"` print "…" (quiet) in place of "Unknown".

**R7-6 — low (new) — lane 10 — UX.** The whole window is `role="application"`, which turns off a screen reader's reading mode for a page that is mostly text and tables. Evidence: `docs/look/shared/shell.mjs` (`<div class="window" role="application" …>`); `.review/r7b-ax.out` (application: Spillproof). Fix: drop the role; keep `aria-label` on a `<section>`.

## Directions (P5, text only)

1. **Answer, inbox, then history** (recommended): the leading edge of the title bar carries "2 leaks open" as the page's h1; the rail's Open now uses popovers beside each step; the chart opens on today, with scope and repository count under each column.
2. **Time spine done right**: keep the chart first, but give it the window's free height, label folded and unloaded days on their face, and let the hatched slot load older checks.
3. **Let the engine decide**: the engine re-runs failed and stopped checks and closes leaks on a clean recheck; the menu panel is the page; the window is for history.

KEEP:
- full state idle; the leak triangle and count in the menu bar during a check
- honest Unknown with no height; the outcome tag on each column face
- one "Try again" in engine off
- "Check again" turned off while a check runs
- a drawn chevron; a how-to that moves nothing; Escape and outside click close it; one at a time
- exact ages under 3 h; kinds as one quiet tag line; hatched unloaded days
- tags with a shape and a word; menu panel rows that open the repository
- the plain empty-state words; totals beside the range they count

COUNTS blocker=0 high=0 medium=6 low=30 unanswered=0
