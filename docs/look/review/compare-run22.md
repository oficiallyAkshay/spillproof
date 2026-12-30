# Compare review, run 22: does Queue take its layout from an earlier round?

Reviewer read the code of Queue (`docs/look/queue`), Ledger, Grid and Roster (commit bba4b4c), and the dropped directions still in git history: Board, Digest, Ring (commit 1ca7217^) and Gauge (commit 17bcfde^). Pages were rendered at 1100 px (menu at 700 px), state full or leak, light theme. Screenshots are in /tmp: `cmp22-<direction>-<home|repos|rules|leak|menu>.png` for queue, ledger, grid, roster.

## Answers

- Home: Layout from an earlier round: yes
- Repositories: Layout from an earlier round: yes
- Rules: Layout from an earlier round: yes
- Menu bar panel: Layout from an earlier round: yes

## Home

Queue order: icon and sentence, one facts line, "Repositories by what they need" (columns of cards), "Checks" (a wrapped sequence of dots on a line, oldest first), last-check sentence. (`queue/view.mjs` lines 75 to 86; shot `cmp22-queue-home.png`.)

| Part | Queue | Same as | Differs |
|---|---|---|---|
| Top of page | Sentence with icon, then a facts line "N repositories watched, N checks, N leaks found, range" | Ledger exactly: `ledger/view.mjs` line 17 (sentence) and line 119 (facts line) give the same words in the same order and the same row of icon plus sentence plus facts (compare `cmp22-ledger-home.png`) | Only class names differ. Grid and Roster put the same three numbers in a stat row or tiles |
| Repositories as columns of cards | `board()`, lines 26 to 47: columns, a leaking column first, a "Clear" column last, each repository a card with a link, kind and age, the step button on the column head | Board (dropped, `board/view.mjs` `board()` and style `.cols`, `.bcol`, `.bcard`): columns of work, leak first, clear last, card with name plus kind plus age plus step. Also Ledger "Open now" for the same data (name, kind and age, step button) and Roster "Repositories" list (every repository with its leak and its step) | Columns are keyed by next step, not by repository state, so two leaks with the same step share a column. This is a regrouping of the Board columns, not a new arrangement |
| Check history chart form | `runs()`, lines 50 to 62: a plain sequence, one entry per check, no bars, with the date, the outcome tag and the find count; oldest first; wraps on a line | Grid `beads()` (lines 45 to 53, `ol` of day, outcome tag, "N finds", scope) and Board `history()` (a row of dots, one per check, `.dots` and `.dot` in `board/style.css`). Gauge drew checks oldest first too | Dots joined by a line, and the date sits on top. The form is still a row of beads. No bar chart, so it is unlike Ledger, Roster and Grid-with-3-checks |
| Last-check sentence | `reportLine()` lines 68 to 74 | Copy of Ledger `reportLine` (same words: "Last check 1 h 27 min ago. It found 2 leaks.") and Grid | none |
| Section order | sentence, facts, work, history, report | Board home: verdict, figures, board, history, report line. Same order of kinds of section | Queue puts the report line last, as Ledger does |
| Page is one column | single column, max 880 px | Ledger, Board, Grid, Gauge | Roster uses two columns (list left, checks right). Queue is not that |

Against each direction:

- Ledger: same top (sentence plus facts line), same "what is open as rows with step" data block turned into cards, history list turned into a sequence. The top and the report line are identical.
- Grid: no matrix; Queue has no coverage grid. But the history beads and the to-do (one item per leak, repository, kind, age, step) are the same content and the same form as Queue's cards and sequence.
- Roster: Roster home was tiles over two columns, repositories left and a chart plus table of checks right. Queue has no tiles and no second column. Different. The repository block with a leak and a step on each is the same.
- Board (dropped, not in the list given, but in history): closest match. Columns of cards, leak first, clear last, then a thin history of dots under it. Queue is Board with a changed key for the columns and dots joined by a line.

Answer: yes. Sections and order match Ledger and Board; the chart form (a row of beads) matches Grid and Board.

## Repositories

Queue (`repos()`, lines 88 to 109; shot `cmp22-queue-repos.png`): a heading, then one section per state in the order leak open, cannot read, not checked, clear. Each repository is a row: name left, a short run of facts (open leak, finds by kind, "In the last check"), the step button at the right.

| Part | Queue | Same as | Differs |
|---|---|---|---|
| Rows with name, finds, last check, action | row with name, finds text, last-check text, step button | Ledger `repos()` (lines 126 to 143): the same four fields per repository, the same words ("In the last check", "Key or token 1, File to keep private 1", "Not confirmed"), the same step button under or beside the finds (compare `cmp22-ledger-repos.png`). Roster list (`repoList`) has the same fields in a table | Queue has no header row and no State column |
| State | state tag as a section heading, groups in the order leak open, unreadable, not checked, clear | Board columns order (`COLS`: leak_open, unreadable, not_checked, clear) and Ledger row tags. Grid `repos()` is a list of rows too, each opening to its detail | The State column became a group heading. Same data order as Board |
| Count and summary | none | Ledger has count and one summary line; Roster has count in the header | Queue is simpler here |
| Inspector pane | none | Roster had a list plus an inspector at the right | Queue is not that |
| Cards per repository | none | Ring and Grid used cards or accordions | Queue is not that |

Answer: yes. A list of rows (name, finds, last check, action) in the order of Ledger and Roster, grouped by the state order of Board. The table became grouped rows, which is the same arrangement with a different frame.

## Rules

Queue (`rules()`, lines 111 to 125; shot `cmp22-queue-rules.png`): a heading, an auto-fit grid of bordered cards (name left, count tag right, description under), then one line on the private list.

| Part | Queue | Same as | Differs |
|---|---|---|---|
| Grid of bordered cards, name plus text plus found count | `.q-looks`, `.q-look` in `queue/style.css`: `repeat(auto-fit, minmax(260px, 1fr))`, gap 12, radius 10, border, raised fill | Ring `.rulesgrid` (`ring/style.css`): `repeat(auto-fill, minmax(280px, 1fr))`, gap 12, radius 10, border; each item has name, text and a "N found" tag. Matches form, size, gap and radius | Ring put the tag below, Queue puts it at the right of the name |
| Same content in the same order | name, description, count or "None found" | Ledger rules: name, description, count at right on one row (`cmp22-ledger-rules.png`). Same words, same order of the seven rules | Rows against cards |
| Private list note | one line under the cards | Ledger puts it above (a lede line), Grid puts it above, Ring above | Queue puts it below |
| Table form | none | Roster, Board, Digest | not used by Queue |
| Per-repository tags | none | Grid shows the repository names under each rule | Queue shows only the count |

Answer: yes. The card grid is Ring's `rulesgrid`; the content and order are Ledger's.

## Menu bar panel

Queue (`menuPanel()`, line 132; shot `cmp22-queue-menu.png`): headline with icon, then a tinted block "Do next" with the step name, the first open repository with kind and age, and the rest as a short list, then "Last check", then two buttons: Check all now and Open Spillproof.

| Part | Queue | Same as | Differs |
|---|---|---|---|
| Skeleton | headline, newest open leak (repository, kind, age), "and more", last check, Check all now plus Open Spillproof | Grid `menuPanel` (line 106) and Ring `menuPanel`: headline with icon, the first leak with kind and age, the rest as a count or list, "Last check", the same two buttons in the same order (compare `cmp22-grid-menu.png`) | Queue adds the step name in a tinted block above the repository and lists the other leaks instead of counting them |
| Open leaks as a list | the rest listed in small type | Ledger and Digest list every leak in the panel (`cmp22-ledger-menu.png`) | Ledger has a Close button |
| Repository cells or ring | none | Gauge cells, Ring ring, Roster rows | not used by Queue |

Answer: yes. Same arrangement as Grid and Ring, with one tinted block added.

## Notes for the builder

- `queue/style.css` still holds rules that Queue no longer uses: `.q-group`, `.q-items`, `.q-days`, `.q-day`, `.q-marks`, `.q-mark`, `.q-repos`, `.q-repo`, `.q-rules`, `.q-rule`, `.mp-list`, `.mp-row`. They come from the earlier Queue draft, which had a day-by-day strip, grouped steps and card lists. They are not drawn today.
- What would be new: an arrangement none of the earlier rounds drew, for example Home organised around one next step with the rest folded away, or Repositories drawn as something other than a list, a table, a card grid or columns.
- Only shared tokens, tags, the check button and the how-to control are common to all directions, as allowed. The facts line, the report line and the headline sentence are shared in wording with Ledger by copy, which is not allowed to count as a new layout.

Layout from an earlier round: yes (Home, Repositories, Rules, menu bar panel).
