# The contract between the Spillproof app and the engine

The app knows nothing about how the engine works, and the engine nothing about the app. The folder `contract/` is the one thing they share:

| Part | Schema | What it holds |
|---|---|---|
| status | `status.schema.json` | Totals for a stated time range, whether anything leaks now, and each open leak with its repository, kind, age and next step |
| repositories | `repositories.schema.json` | Each repository with its state, last check and find counts |
| runs | `runs.schema.json` | The history of checks, newest first, in pages |
| rules | `rules.schema.json` | What is checked, in plain words, and whether the private list is in use |
| report | `report.schema.json` | The full check of all public repositories |
| actions | `actions.schema.json` | Start, stop and join a full check |
| error | `error.schema.json` | One shape for every failure |

`common.schema.json` holds the names the parts share. `facts.json` lists every fact each screen shows (Home, Repositories, Rules, the menu bar item and Check all now) and the field it comes from. `samples/` holds made-up samples for each part: full, thin, empty, all clear, a leak open now, no record yet, and one repository that could not be read.

## Rules

- Every answer carries the contract version, major and minor.
- Within one major version, fields are only added. A removed, renamed or retyped field, or a removed state, needs a new major version. `contract/last-release/` holds the schemas of the last released contract; it is replaced by the schemas of a release when that release is cut.
- The app ignores a field it does not know. For a state it does not know it shows unknown, never clean. For a newer major version, or an engine that is missing or older than the app reads, it says in one sentence what to update.
- One name for one thing, the unit in the name (`age_ms`, `duration_ms`), times in UTC ISO 8601, and closed lists for states.
- Unknown is `null` with a reason from a closed list. It is never 0 and never clean.
- The engine does all counting. The app never derives a total, and the parts add up to their whole.
- A read changes nothing. An action carries a key, and the same key sent twice does its work once and gets the same answer. A new key sent while a check runs gets `already_running` with the id of that check.
- No found text, file name, path or private word in any field. The only free text is a repository name, and its pattern has no space, slash or colon. Every other text field is a closed list or has a fixed pattern.
- The log file `activity.jsonl` is private storage of the engine and is not part of the contract.

## Checks

`node scripts/contract.mjs contract-<part>` checks one part: its schema, its samples (each matches the schema, each field has a sample, the totals add up) and its facts (each fact names a field of a schema). CI runs one named step for each of the 7 parts.

`spillproof --engine <part>` is the engine's side: it prints one answer of the contract as JSON on standard output (see [the reference](reference.md#engine-command)), and `node scripts/engine-check.mjs engine-<part>` holds its answers, in every sample state, to the schema. CI runs one named step for each kind of answer: `engine-status`, `engine-repositories`, `engine-runs`, `engine-rules`, `engine-report`, `engine-actions` and `engine-error`. `test/contract.test.mjs` also plants a found text and a path in every text field of every sample and sees each refused.

Every answer of status, repositories and runs also carries `skipped_lines`: how many lines of the record the engine could not read and skipped.

`node scripts/compat.mjs contract-compat` compares the schemas with `contract/last-release/` and fails on a removed, renamed or retyped field with no new major version. `node scripts/compat.mjs old-app-newer-engine` has the client of the last release read every answer of the engine, in every sample state. The app's four cases (`old-app-new-field`, `old-app-new-state`, `old-app-new-major`, `old-app-no-engine`) are tests of `app/Tests`, each one named step of the `app-alone` job. `test/compat.test.mjs` holds the tests.

## The command line

`contract/commands.json` holds the command line of each part, and both sides read it. The program is `spillproof`; each call is `spillproof --engine <word> [flags]`:

| Part | Word | Flags |
| --- | --- | --- |
| status | `status` | `--from`, `--to` |
| repositories | `repositories` | none |
| runs | `runs` | `--page-size`, `--cursor` |
| rules | `rules` | none |
| report | `report` | none |
| actions | `actions` | `--action start\|stop\|join`, `--key` |

The report answers about the newest check only, so the app sends no run flag and the engine takes none. The error part has no command: a failing call prints the error shape and ends with code 1. The app writes none of these words by hand: `node scripts/app-types.mjs` copies them into its types. `node scripts/command-check.mjs` (and `test/command-line.test.mjs`) runs every part with every flag of the file against the real engine and fails when the engine does not answer one; the app's test `CommandLineTests` fails when the app sends something else. The CI job `app-meets-engine` (outside `app-alone`, as it needs the engine) runs the Swift client against `bin/spillproof.mjs --engine` on a record seeded with `scripts/engine-record.mjs`, for every kind of answer.

When `SPILLPROOF_COMMAND` is not set, the app looks for `spillproof` on `PATH`, then in `/opt/homebrew/bin`, `/usr/local/bin`, `~/.npm-global/bin`, `~/.local/bin` and `/usr/bin`.

## The app on the contract

The app in `app/` types its data from these schemas (`node scripts/app-types.mjs`) and reads the samples in its tests, with the engine folders removed. `node scripts/app-boundary.mjs` fails when the app uses `src/` or `bin/` or the engine uses `app/`. See `app/README.md`.
