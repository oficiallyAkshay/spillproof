# The Spillproof Mac app

A native Mac app in its own Swift package. The npm package does not ship it. It stands alone: it reads the contract in `../contract` and uses nothing from `src/` or `bin/`.

| Part | What it is |
|---|---|
| `Sources/SpillproofKit/Contract.swift` | The data types. Generated from the schemas of `contract/` by `node scripts/app-types.mjs`. None is typed by hand, and CI fails when the file is out of date. |
| `Sources/SpillproofKit/Sources.swift` | The two sources of answers: the real command (`CommandSource`) and the contract samples (`SampleSource`). |
| `Sources/SpillproofKit/Client.swift` | The one small client. It is the only code that talks to the engine, and it gives a screen a typed state for each sample state and each error. |
| `Sources/SpillproofApp` | One plain window that lists the typed states. The approved screens are built on the client later. |
| `Tests/SpillproofKitTests` | Tests that run on the contract samples only. |

A screen never starts a process, opens a file of the engine or counts anything: the engine counts, and the client hands the screen the result.

```
swift build --package-path app
swift test --package-path app
SPILLPROOF_SAMPLES=contract/samples swift run --package-path app SpillproofApp
```

`CommandSource` runs `spillproof --engine <part>` with the flags of `contract/commands.json` and reads the answer of the contract from its output. The program is `SPILLPROOF_COMMAND` when set, else the first `spillproof` on `PATH` or in the usual npm folders (`EngineLocator`). `EngineMeetsEngineTests` runs only in the CI job `app-meets-engine`, against the real engine.

## Checks in CI

The job `app-alone` runs on macOS. Its steps, named for the card:

- `app-alone-no-crossing`: `node scripts/app-boundary.mjs` fails when the app uses `src/` or `bin/`, reads the engine's own folder of the home folder, or when the engine uses `app/`.
- `app-alone-types`: `node scripts/app-types.mjs --check` fails when the types are out of date.
- The engine folders are then removed.
- `app-alone-builds`: `swift build`.
- `app-alone-tests`: `swift test`, on the samples.

The job `app-meets-engine` runs on macOS too, with the engine in place: its step `app-meets-engine` runs `EngineMeetsEngineTests` against the real `spillproof --engine` command on a record seeded by `scripts/engine-record.mjs`, and its step `command-line` holds `contract/commands.json` to the engine.
