# New directions against the earlier round: what is shared

Date: 2026-12-29. Reviewer: independent, read-only. No repository file changed.

## Sources

- Earlier round: `.of-attachments/pasted-2026-12-24-18-32-48.png`. It has four pictures of one look: the radar. It shows Verdict, Tape and Seal only as text.
  - Radar picture: dark navy window, cyan accent, a half-circle radar with one amber diamond for each leak, a big amber count at the centre, uppercase monospace labels, a "Today / 7 days / 30 days" control at top right, an "OPEN LEAKS" panel on the right with rows, and a "LAST 7 DAYS" strip (Checks, Finds, Fixed, Fixed by an agent).
  - Verdict (text): "one big sentence says how many leaks to fix". Option A: "a serif headline and one rust number are the only colour".
  - Tape (text): "each leak is a bar from found to fixed", on graph paper with thick black boxes in pink and blue; open leaks shown as cards and again as rows.
  - Seal (text): "each repository has a lock in a sidebar", with a table of leaks beside it; "privacy shows as a shape".
- New work: `docs/look/{ledger,roster,gauge}` at commit e4fb9b7. Shots taken fresh at 1280 px into `/tmp/cmpshots/` for the full, empty, all-clear, no-record, one-not-read, engine-off, dark and menu-panel states. The stored shots in `.shots/` were made before the last commit and are out of date: `.shots/roster-running-dark-home-1280.png` still shows a repository sidebar and open leaks as tinted cards, which the current code no longer draws.
- Code: `docs/look/shared/base.css` (tokens), `docs/look/shared/parts.mjs` (`sayHeadline`), and each `view.mjs`.

## Data the contract requires (set aside, not counted as layout)

All three new directions and the radar show the same contract facts: the open-leak count, the open leaks with repository, kind, age and next step, the totals for the range, and the menu bar item with five states. The earlier round's own brief said to keep these ("keep the data, all five states and the menu bar item"). They are not counted below.

## Element-by-element table

| New direction × earlier look | Shared elements | Not shared | Evidence |
|---|---|---|---|
| **Ledger × Radar** | None. | No radar or dial, no angle encoding, no amber diamonds, no cyan, no monospace caps, no range control (the segmented control at top left is the page tabs Home / Repositories / Rules, a standard Mac control with a different job). Light mode is a white window. Dark mode is a neutral grey window (#1f1f23) on a blue-grey desktop backdrop (#1a1d29–#272b3d); the backdrop is the desktop behind the window, not the app surface, and there is no cyan. | `/tmp/cmpshots/ledger-full.png`, `ledger-dark.png`; `base.css:4-23` |
| **Ledger × Verdict** | **Yes: the headline.** One sentence at the top states the open count ("2 leaks are open"), in rust (#b13d17 light, #ff9166 dark), and rust is the only warm colour on the page. That is Verdict's idea ("one big sentence says how many leaks to fix", "one rust number the only colour"). The size is smaller (about 22 px, not "big") and the face is sans (SF), not serif. `docs/look/README.md:7` describes Ledger as "one sentence, a chart of the checks, then what is open". | Serif face, big-type scale. | `parts.mjs:39-47` `sayHeadline`; `base.css:6,16`; `ledger-full.png` |
| **Ledger × Tape** | Partial, weak: vertical bars carry the history. | The bars are not durations "from found to fixed": each bar is the number of finds in one check, by day. No graph paper (the hatched band is "no data for these days"), no thick black boxes, no pink and blue. Open leaks are table rows only, not cards and rows. | `ledger-full.png`, `ledger-clear.png` |
| **Ledger × Seal** | None. | No sidebar, no locks. Repositories appear as link text in the table. The menu bar glyph is a shield, not a lock. | `ledger-full.png`, `ledger-norecord.png` |
| **Roster × Radar** | None. | As for Ledger × Radar. | `roster-full.png`, `roster-dark.png` |
| **Roster × Verdict** | **Yes: the same rust sentence headline** from the shared `sayHeadline`, sans, about 22 px. | Serif face, big-type scale. | `roster-full.png`; `parts.mjs:39-47` |
| **Roster × Tape** | Partial, weak: a strip of per-check bars and inline bars for finds by kind. | Not found-to-fixed durations, no graph paper, no black boxes, no pink and blue. Open leaks are a table (the function is still named `openCards`, but it renders `<table>`). The tinted `.leak-card` CSS is still in `roster/style.css:32` but is no longer rendered. | `roster-full.png`, `roster-full-light-repos.png`; `roster/view.mjs:59-63` |
| **Roster × Seal** | **Partial: the arrangement idea.** The Repositories view is a list of repositories, each with a state mark, with a detail pane beside it, so "repositories are the spine" is Seal's structure. `README.md:8` and `roster/view.mjs:1` still say "a sidebar lists them". | No sidebar on Home now (top tabs instead), no lock shapes (state marks are check / triangle / ring / diamond in tags), and the leak table is on Home, not beside a sidebar. | `roster-full-light-repos.png`; `roster/view.mjs:1`; `docs/look/README.md:8` |
| **Gauge × Radar** | Weak: very large numerals (5 / 14 / 56 / 5) echo the big centre count of the radar. | They are black or white totals, not the amber open count inside a dial. No dial, no angle, no cyan, no monospace. The stems sit on a straight time axis, not on an arc. | `gauge-full.png`, `gauge-dark.png` |
| **Gauge × Verdict** | **Yes: the most direct of the three.** A larger rust sentence headline ("2 leaks are open"), with the open leaks as sentence lines under it. `README.md:9`: "one sentence, one cell for each repository". | Serif face. | `gauge-full.png`, `gauge-menu.png`; `parts.mjs:39-47` |
| **Gauge × Tape** | None. | The chart is a stem (lollipop) line of finds for each check that breaks at an unknown check, not bars. No graph paper, no cards. | `gauge-full.png` |
| **Gauge × Seal** | **Partial: one marker for each repository, with privacy state shown as a shape.** A row of repository chips, each with a state glyph (check, triangle, ring, diamond), in the window and in the menu panel. That is Seal's "each repository has a mark; privacy shows as a shape". | Horizontal chips, not a vertical sidebar; no lock glyph; no table beside them. | `gauge-full.png`, `gauge-menu.png` |

## Wording

- The empty-state and all-clear words are new: "Nothing is watched yet / Put the pre-push hook in a repository and Spillproof starts watching it", "Nothing recorded yet / Check all now writes the first record", "No leaks open". The earlier "Nothing to fix", "Every watched repository passed its last check", "Run a check to make it", "Its first check shows here" and "never as zero" appear nowhere in the new code (grep returns no hits).
- "Open leaks" and "Last 7 days" are replaced by "Open now" and "Checks over time" / "Finds in each check".
- Shared wording that is data: the kind names, the next steps and "Unknown". The rule that an unknown is never shown as zero comes from the contract (`docs/contract.md:21`).

## Colour scheme and type

- Earlier: dark navy with cyan accent and amber marks, monospace uppercase labels (radar); serif plus rust (Verdict); pink and blue on graph paper (Tape).
- New (all three share `base.css`): light neutral window, or a neutral grey window in dark mode; SF sans; system blue for links and the button; **rust as the only alarm colour, which is Verdict's accent**; green and amber for clear and unreadable. There is no cyan and no navy app surface. The blue-grey is only the desktop backdrop.

## Conclusion

The radar look (chart, colours, type, panel layout) and Tape's form (found-to-fixed bars, graph paper, cards) do not come back. Three things do:

1. Verdict's rust sentence headline with the open count, in all three directions, most strongly in Gauge. The earlier brief asked to "keep the sentence", so this was carried over on purpose, but it is still taken from the earlier round.
2. Seal's per-repository state marks, as Gauge's chip row.
3. Seal's repository-list-with-detail arrangement, in Roster's Repositories view.

Side finding: `.shots/` is older than the last commit, and the README plus a comment in `roster/view.mjs` still describe a Roster sidebar that no longer exists.
