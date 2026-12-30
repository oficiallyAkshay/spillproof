# Compare run 21: does Queue take its layout from an earlier round?

Scope: `docs/look/queue` against Ledger (`docs/look/ledger`), Grid (`docs/look/grid`) and the dropped Roster (`docs/look/roster` at commit bba4b4c). Only `docs/look/shared` may be common.
Method: read the three view files and style sheets, rendered every page at 1100 px (state=full, theme=light) in headless Chrome. Screenshots in /tmp: `cmp-<queue|ledger|grid|roster>-<home|repos|rules|menu>.png`.

## Answers

- Home: Layout from an earlier round: yes
- Repositories: Layout from an earlier round: yes
- Rules: Layout from an earlier round: yes
- Menu panel: Layout from an earlier round: yes

## Home: yes (a mix of three earlier pages)

Queue Home order: lead sentence, one facts line, "To do" (open leaks grouped under the step that clears them), "Checks by day" (one column per day, marks inside), the last-check sentence, "Watched" (repository names with state tags). `queue/view.mjs:86-97`.

- Lead sentence plus one facts line is the Ledger opening, line for line. `queue/view.mjs:75-77` against `ledger/view.mjs:113-116` (same three counts in the same order: repositories watched, checks, leaks found, then the date range). Screenshots `cmp-queue-home.png` and `cmp-ledger-home.png` show the same row.
- "To do" list of open leaks with their step is Grid's "To do" block (`grid/view.mjs:33-43`: open leaks first, then unread repositories added with "grant read access", the same merge Queue does at `queue/view.mjs:25-43`), and Ledger's "Open now" list (`ledger/view.mjs:98-107`, same row content: repository, kind, "open <age>", "Not confirmed" note, step button). Queue only regroups the same rows by step.
- "Checks by day": a row of one slot per day, empty days shown as narrow idle slots, the current numbers per check inside the slot. This is Roster's day-slot chart (`roster/view.mjs:38-69`: `dayList` over the range plus all runs, one slot per day, oldest first, idle days narrow, a check mark per run, count under or above it). Queue swaps the bar for a text mark but keeps the structure: day slots oldest first, idle slots narrow and dashed (`queue/style.css:25-28`, `roster/style.css` strip `.ds`, `.ds.idle`). Both also add the "Newest N of M checks" line. Same shape, drawn as cards.
- "Watched" list of repositories with state tags is Roster's "Repositories" column (`roster/view.mjs:83-98`, a name plus tag per row) with the sentences removed, moved to the bottom.
- Defect seen: the last day column is cut off at the right edge ("Leaks foun") at 1100 px, because `.q-days` scrolls sideways inside an 880 px page (`queue/style.css:24`).

| | Ledger | Grid | Roster |
|---|---|---|---|
| Section order | Same: sentence, facts line, open list, checks, last-check line (`ledger/view.mjs:121`). Queue puts the last-check line after the checks, as Ledger does | Close: To do before everything else, then checks, last-check line before it, not after | Different: tiles first, two columns |
| Columns | One column, same as Ledger | One column, but the grid table is wide | Two columns (3fr/2fr) |
| Open leaks | Same rows as Ledger "Open now"; Queue groups by step | Same as Grid "To do": same merge of unread repositories | Roster "Open now" and "Needs a look" are the same content, in a column |
| Chart form | Different: Ledger is a newest-first line per check with a bar | Different: Grid is a repository-by-rule matrix plus bars or beads | Same form: one slot per day, oldest first, idle days narrow; marks instead of bars |
| List form | Same: tag and name rows, no table | Different | Same: repository name with state tag in a row |
| Tiles | None (Ledger also has none) | A counts row | Three tiles; Queue has none |

## Repositories: yes (Ledger content in cards)

- Page head "Repositories" plus the one-line state summary ("2 clear · 1 with a leak · 1 not checked yet · 1 not readable") is the Ledger head with the same code: `queue/view.mjs:112-113` against `ledger/view.mjs:139-141` (same map of states to words). Only the count badge is dropped.
- Per repository the fields are the same ones in the same order as Ledger's table: name, state tag, last check ("In the last check" rule, `inLast`), finds by kind, the open leak with age and "Not confirmed", the step button. The `inLast`, `said` and `openBy` helpers are copied (`queue/view.mjs:102-104` against `ledger/view.mjs:128-131`).
- Form: a vertical list of bordered cards, one per repository, in one column. Ledger is a table of the same fields, Grid is a list of expandable rows (`grid/view.mjs:74-86`), Roster is a table with an inspector on the right. Cards are a new container but a stack of one-per-repository rows is the Grid row list opened, and the data layout inside is Ledger's.

| | Ledger | Grid | Roster |
|---|---|---|---|
| Head and summary | Same (`ledger/view.mjs:139-141`) | Head only, no state summary | None |
| Fields and order | Same: name, state, last check, finds, step | Same fields, folded in a summary row | Fewer in the list, rest in the inspector |
| Form | Differs: table against cards | Close: stacked rows, one per repository | Differs: table plus inspector, two columns |
| Not-readable wording | Same text moved: "Give Spillproof read access, then check again." | Similar | Different |

## Rules: yes (Ledger, same page)

- `queue/view.mjs:118-136` against `ledger/view.mjs:145-165`: same title "Rules", same intro sentence built from the private-list state, the same "Counts are for the repositories read." note, the same list items (bold name, quiet sentence under, count on the right with "None found" / "Not checked yet" / "N found"), the same separator lines. Only class names change (`rule` to `q-rule`, `rules` to `q-rules`) and the list is capped at 880 px. Screenshots `cmp-queue-rules.png` and `cmp-ledger-rules.png` are the same page apart from the width and the status pill.

| | Ledger | Grid | Roster |
|---|---|---|---|
| Rules | Same | Different (list with repository tags per rule) | Different (table) |

## Menu panel: yes (Ledger, verbatim)

`diff` of `menuPanel` in `queue/view.mjs` and `ledger/view.mjs` from the function line to the end of the file prints no difference: the function is byte for byte the same (head with icon and sentence, list of open leaks with kind and age, "Last check ... ago", Check all now and Close). Queue's only own addition for it is the CSS copy (`queue/style.css:44-50` against Ledger's menu rules). Screenshots `cmp-queue-menu.png` and `cmp-ledger-menu.png` are the same popover; the only gap is a few pixels of row padding.

| | Ledger | Grid | Roster |
|---|---|---|---|
| Menu panel | Identical code | Different (newest leak card, "Open Spillproof") | Different (repository list with tags, next step per leak) |

## What is genuinely new in Queue

- Grouping open leaks under the step that clears them (one step button per group) rather than one button per row.
- Day columns as cards with text marks rather than bars.
- Repository cards as a container.
- Chrome: no status pill in the title bar (Ledger, Grid and Roster all have one).

These are new pieces. The page order, the chart form, the list form, Rules and the menu panel are not.

Layout from an earlier round: yes. Home mixes Ledger's opening and Grid's To do with Roster's one-slot-per-day chart, Repositories and Rules are Ledger's content and Rules and the menu panel are Ledger's code.
