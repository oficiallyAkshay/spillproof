# Changelog

## Unreleased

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
