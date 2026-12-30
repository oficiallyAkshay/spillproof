# The look of the Spillproof app: three directions

Three running pages of the same app, each an idea of its own. They read the contract samples in `../../contract/samples` through the contract fields and nothing else; no figure is typed in a page.

| Direction | Idea | Chart of the checks |
|---|---|---|
| `ledger/` | Time is the spine: one sentence, what is open, then one line for each check, newest first | A bar inside each line, only for a check that counted; a stopped or failed check says why in words |
| `queue/` | What to do is the spine: Home is the work in order (each open leak under the step that clears it), then the checks laid out by day, then what is watched | One column for each day of the range, with one mark for each check; a day with no check is drawn as an idle day, so a thin week reads as thin |
| `grid/` | Coverage is the spine: a grid of checks by repository; each cell says what that check found there, or that it could not read | A chart of the checks under the grid |

Serve the repository root with any static server and open `docs/look/<direction>/index.html`. The bar above the menu bar switches the sample state and the theme; it is not part of the app. Query keys: `state` (full, thin, empty, clear, leak, norecord, unread, running), `theme` (auto, light, dark), `view` (home, repos, rules), `menu=1` opens the menu bar panel.

Check all now and Stop run only inside the page: they show the sample answers of `contract/samples/actions` and change no data.

`node --test test/look.test.mjs` renders every screen of every direction in every state and fails when a number on it is not in the samples or a format of them, and when an unknown value is drawn as zero or clear.

Known fault of the samples, not of the look: `status/leak-open` names `sample-lib` as the repository with the open leak, while `repositories/leak-open` and `report/leak-open` name `sample-api`; `status/full` lists `sample-site` as leaking while `repositories/full` says it cannot be read. The pages show what each sample says.

Two more faults of the samples: `report/full` counts every repository as checked while `repositories/full` says `sample-kit` is not checked yet, and in `runs/all-clear` five repositories are checked while `repositories/all-clear` lists three. Grid says so on the page; the others draw each sample as it is.

Round 15: an open leak in a repository the last check could not read is counted apart ("1 leak is open, 1 not confirmed"), never as open. Ledger was redrawn as one column with one line for each check. Roster rows are a name with its state, one sentence and its actions. Grid tells the unreadable repository once in To do and once in its column, and its chart uses the full width.

Sample fault, not of the look: `status/leak-open` counts 3 checks and `runs/leak-open` holds 1; `status/all-clear` counts 9 and `runs/all-clear` holds 2. Roster says "1 of 3 checks shown" and "2 of 9" from those numbers. No sample has a second page of checks, so no direction can draw older checks.

Rounds 16 to 30 fixed the findings of runs 13 to 17. The last FULL runs, all with no blocker, high or medium open: Grid run 18, Roster run 19, Ledger run 19 (`review/`). Counts: `design-review.json`.

Round 32: Roster Home counts the checks once (under the log), tallies every result above the chart (a stopped or failed check is a count and a word, not an empty box), tells each leak once (no repeated not-confirmed or not-checked sentence, no fourth tile), and puts the chart before the list on a narrow screen.

Sample fault, not of the look: `report/thin` describes a check of Dec 20 while `runs/thin` lists one check, of Dec 19. Roster draws each sample as it is. Round 34: the line "No checks ..." under the Roster chart is cut (the break in the chart says it), so the page no longer states a gap its own report contradicts.

Round 35: at 860 px and narrower the Roster window grows with its content (no clip, no hidden scroll), and the repositories with their actions (Replace the secret, Give read access, Rewrite the history) come before the chart and the log. Not yet re-reviewed.

Round 36: Roster is dropped (three failed reviews: the checks chart was one bar in a mostly empty plot). Its files are removed. Queue is a new idea, drawn on an empty page: it shares only `shared/` and the contract. No FULL run of Queue is on record yet; `design-review.json` says so.

## Round 3: Sentry, Atlas, Journal

Three more directions, each a different idea of what the first thing on the screen is. They read the same contract samples through `docs/look/data/load.js` and draw no window controls; the real window supplies them.

| Direction | Idea | Information design | Data visualization | Actionability |
|---|---|---|---|---|
| `sentry/` | The answer comes first: a tinted band says what to do, the page below is the proof | One verdict, then the steps, then the figures | Figures and a list of checks, no chart | The next step of each open leak is the largest line under the verdict |
| `atlas/` | The portfolio is a map: one tile for each repository, wider with more finds | Key on the rail, tiles worst first | Tile width, column height of finds per run, bars by kind, one segment for each repository while a check runs | The next step sits under the tiles, the check button is on the rail |
| `journal/` | The record is told in dated sentences, newest first | Reads like a notebook, one entry for each check or repository | A thin bar for check progress, otherwise words | The open leak is the first entry, with its next step in bold |

Capture a direction with `node docs/look/sync-design.mjs <name>` and then the capture command on `.report/design/<name>`.
