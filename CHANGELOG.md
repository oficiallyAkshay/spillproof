# Changelog

## Unreleased

- Screen command `bin/screen.mjs`: `places` lists the 7 places, `screen <place>` reads a payload and exits 1 to refuse (private word, key, unapproved picture, disallowed file) or 0 to allow; it exits 2 when the word list is missing. Node only.

## 0.2.0

- GitHub Action (`action.yml`): `uses: oficiallyAkshay/spillproof@<full commit id>` screens only the new commits of a pull request or a push, by the general rules only (keys, contact details, message exports, notes files, databases, old history). It needs no secret, installs only a pinned gitleaks, and runs in a few seconds. It takes no private list, hashes or settings file, and refuses to start when it is given one. Its log holds the rule and a count, never a file name or text. This repository uses it in its own ci. `spillproof --ci [--base sha] [--head sha]` is the command behind it.
- Release: a merge to main with a new version in `package.json` runs the self-check and the whole suite, then publishes a GitHub release at that commit (`.github/workflows/release.yml`).

- Push mode: `spillproof --push` reads the lines git gives a pre-push hook and screens only the commits the remote lacks, for any branch or tag pushed. The pre-push hook now runs it. It refuses private content, private notes (a Claude memory folder, `MEMORY.md`, `projects/<name>/inbox`) and a branch whose first commit is not a first commit of the remote's main (settings list `ownRootBranches`, default `badges` and `footfall`). It fails closed, remembers commits that passed, and prints only each rule with a count. The reviewer verdict file (`SPILLPROOF_VERDICT`) and the checked-out-commit rule of the old hook are gone.
- A new user sets it up in three commands (README, Quick start): install, `spillproof-wordlist <folders>` (a new command; it takes any folders and prints `count=N files=M`), and `spillproof .`. The word list's default place is `~/.spillproof/wordlist.hashes` when neither `SPILLPROOF_WORDLIST` nor `SPILLPROOF_HOME` is set.
- `spillproof --install-hook` writes the pre-push hook. The hook prints each finding as `rule file:line`. It checks a reviewer verdict file only when `SPILLPROOF_VERDICT` is set (before, a verdict at `<git dir>/spillproof-verdict.txt` was always needed): set it to keep that check.
- No setting of the original system is built in. The identity check has no built-in allowed name: with no `allowedNames` or `allowedEmails` (new settings keys), an email that hides the person passes. The vendored tools folder of package mode is no longer in `policy.json`: name it in the new `packageAllowDirs` settings key. `write-privatelist.mjs` adds a marker only with `--marker`. gitleaks and exiftool are looked up on PATH first.
- `--json` also prints `commit`. An installed package (no fixtures) skips the fixture self-check and says so in the notes.
- A missing gitleaks is a tool fault, not a finding: `spillproof` prints one `tool fault:` line on standard error that names how to install gitleaks (or, when `SPILLPROOF_GITLEAKS` is set, the path it names), still reports every finding it found (text, `--json` with a `fault` field, and `--report`), and exits 1 with findings, 2 when the fault is the only problem. `--selfcheck` and the pre-push hook print the fault too. Before, it printed a `gitleaks-unavailable -:0` finding and exit 1.
- A gitleaks that is present but fails (a crash, the wrong architecture, not executable, a folder) is the same tool fault, `gitleaks at <path> failed to run (<reason>)`, not a `gitleaks-error` finding: exit 2 for the fault alone, exit 1 only with real findings.
- `docs/guide.md`: the pre-push hook, a GitHub Actions example (run on the test fixture by this repository's ci), and the limits.

- Renamed from `leakgate` to `spillproof` (`leakgate` is taken on npm; see `docs/name.md`). The package, the command (`bin/spillproof.mjs`), the environment variable prefix (`SPILLPROOF_`), the session hook folder variable (`SPILLPROOF_DIR`), the default verdict file (`spillproof-verdict.txt`), the word list header and the ignored allow marker carry the new name.
- The old names are removed: the `leakgate` command, every `LEAKGATE_<X>` variable and the `# leakgate wordlist v2` header no longer work. Rebuild an old word list with `spillproof-wordlist`.
- The findings shape `{ pass, findings: [{ rule, file, line }] }`, and the rule ids do not change; a tool fault adds exit 2 (see above).
