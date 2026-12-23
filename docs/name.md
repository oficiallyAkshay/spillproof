# Public name

The public name of the leak scanner is **spillproof**. The owner picked it on 2026-12-22.

`leakgate` is taken on npm, so the scanner cannot be published under that name. An earlier name, `leakwise` (2026-10-29), was set aside before it was built.

The package, the command and the environment variable prefix carry the new name: `spillproof`, `bin/spillproof.mjs` and `SPILLPROOF_`. The old command, the `LEAKGATE_` variables and the old word list header are removed (see `CHANGELOG.md`).

Three parts of the rename are separate changes, not made here:

- **The repository** is renamed on GitHub to `spillproof`.
- **The npm package** is not published yet. `package.json` stays `private` until the release.
- **The calling repositories** still run the old command or set `LEAKGATE_` variables. Each one moves to the new names in its own change, before the release that removes the old names.

## Checks

The first check ran on 2026-12-19. A second check ran on 2026-12-22, after the pick.

- **"Free" means:** the npm registry returns 404, the PyPI JSON API returns 404, and no repository exists at `github.com/oficiallyAkshay/<name>`.
- **Hyphen form:** npm refuses names that differ only by punctuation, so the hyphen form (such as `spill-proof`) was checked too.
- **Nearest product:** found with a GitHub repository search, an npm search, and a web search for each name with "secret scanner".

| Name | npm | PyPI | GitHub | Nearest existing thing |
|---|---|---|---|---|
| **spillproof** (picked) | free (also `spill-proof`) | free | free | 2 empty GitHub profile repositories, no product |
| tightlipped | free | free | free | a GitHub project with 0 stars that stops a coding agent from leaking details (same field) |
| leaktight | free | free | free | 3 small unrelated GitHub repositories |
| dripless | free | free | free | a car wash repository and an unrelated payments repository |
| closemouthed | free | free | free | nothing found |
| weatherstrip | free | free | free | 2 weather screen projects (2 stars and 1 star) |
| hushed | free | free | free | the `hush` shell (690 stars) |
| unspilled | free | free | free | 2 unrelated GitHub repositories |

No security tool uses any of these names.

## Names set aside

- **Taken on npm:** drydock, seaworthy, watertight, airtight, shipshape, bulkhead, gasket, sluice, spillway, caulk, airlock, sieve, strainer, colander, levee, wringer, plimsoll, cofferdam, grommet, floodgate, sealant, galley, prepress, redline, blueline, imprimatur, tightlip, tarpaulin, sandbag, bung, discreet, stopcock, puddle.
- **Taken on PyPI:** leakproof (it is free on npm).
- **Too niche or too harsh:** oakum, chinking, keelhaul, bilge, nondisclosure.
- **Not picked:** tightlipped, leaktight, dripless, closemouthed, weatherstrip, hushed, unspilled (all free on 2026-12-19).
