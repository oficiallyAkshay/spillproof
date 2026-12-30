# Spillproof app, three drawn directions

Drawn from an empty page. No file, picture or layout of an earlier look round was opened or used.
Every number on every screen comes from a contract sample through a contract field (`kit/model.mjs`),
and `test/spillproof-look.test.mjs` checks that for each screen and state.

| Direction | Idea | Window |
|---|---|---|
| `beacon/` | One question first: does anything leak right now. Then what to do next, evidence below. | Toolbar with a segmented control, one column |
| `lattice/` | A matrix of cells (ink, red, hatched) read across and down; open leaks beside it. | Sidebar and toolbar |
| `dispatch/` | A triage queue: open leaks, not read, not checked, clear; one primary action per item. | Sidebar, queue and detail pane |

Each direction draws Home, Repositories, Rules, a menu bar item with its menu, and Check all now, as one running page:
open `<direction>/index.html` from a server that serves the repository root, with `?screen=home|repositories|rules|menu-bar|check-all`
and `&state=<state>`. The states are listed in `kit/model.mjs` (`STATES`): full, thin, empty, all-clear, leak-open, no-record,
unreadable-repo, check-running, light, dark, and for Rules and Check all now their own names.

Unknown is a hatched mark with its reason in words, never 0 and never clean. Red is for an open leak only.

## Pictures

Pictures are not committed. Take them again with the capture command of the factory:

    node docs/look/spillproof/build-capture.mjs <direction> <direction>

then feed the capture script a spec with those screen ids, root `.report/design`, widths 390 and 1500.
`build-capture.mjs` copies the page code and `contract/samples` under `.report/design` and writes one small page per screen.

## Not done yet

The full review battery per direction by a reviewer who did not draw it, the Apple window guideline check of the native Mac lane
(listed as not run), the run table file and the reviewer confirmation that no layout comes from an earlier round.
