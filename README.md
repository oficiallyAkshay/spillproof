<h1 align="center">🥤 spillproof</h1>

<p align="center">
  <b>Stops a push that would make your private names, paths or keys public.</b>
</p>

<p align="center"><picture><source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg"><img alt="spillproof: a tipped cup with its cap on, the liquid inside still level" src="assets/logo.svg" width="900"></picture></p>

<p align="center">
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/badge/license-MIT-2f6f4e?logo=opensourceinitiative&logoColor=white"></a>
  <a href="https://github.com/oficiallyAkshay/clonometer"><img alt="clones of this repository, last seven days and all time" src="https://img.shields.io/badge/dynamic/json?url=https://raw.githubusercontent.com/oficiallyAkshay/spillproof/badges/clones.json&query=$.badge&label=clones&logo=github&logoColor=white"></a>
</p>

<p align="center">Works with<br>
  <a href="https://github.com/anthropics/claude-code"><img alt="Claude Code" src="https://img.shields.io/badge/Claude%20Code-1e1b4b?logo=claude&logoColor=white"></a>
</p>

## Features

spillproof reads the files, the full git history and what npm would ship, and names each leak by rule, file and line.

<p align="center">⏱️<br><b>Caught before the push</b><br>Its pre-push hook refuses a push with a leak and names the file and line (<a href="test/stranger.test.mjs">test</a>).</p>

<p align="center">🧭<br><b>Your own names</b><br>It catches the names of your private folders, packages and remotes, not only key-shaped strings (<a href="test/push.test.mjs">test</a>).</p>

<p align="center">🔒<br><b>Private stays private</b><br>Your private list is read by a command you set, held in memory and never written to disk, and no finding prints the text it matched (<a href="test/stranger.test.mjs">test</a>).</p>

## In action

Three steps, in the repository you are about to make public:

1. Install the spillproof package from npm, globally.
2. Point it at your private list, one word or pattern on each line: `export SPILLPROOF_PRIVATE_LIST_COMMAND='cat ~/.spillproof/private.txt'`
3. Scan: `spillproof .`

A made-up repository with three planted leaks, scanned that way ([test/stranger.test.mjs](test/stranger.test.mjs)):

```text
private-ip history:406765d9:src/mirrors.js:3  private or link-local IPv4 address found. It shows how your private network is laid out. Replace it with a name or an example address.
private-ip src/mirrors.js:3  private or link-local IPv4 address found. It shows how your private network is laid out. Replace it with a name or an example address.
private-path history:406765d9:src/index.js:4  home folder path found. It holds a user name from your machine. Use a relative path or a placeholder user.
private-path src/index.js:4  home folder path found. It holds a user name from your machine. Use a relative path or a placeholder user.
private-word history:406765d9:README.md:5
private-word README.md:5
FAIL (6 findings)
```

## Hooks, CI and audits

`spillproof --setup --private-list-command '<a command that prints your private list, one word or pattern on each line>'` installs pre-commit, commit-msg and pre-push hooks for every repository of the machine and keeps hooks that were there. `spillproof --audit <folder | owner/name>` reads a whole repository at any time (files, all history and, on GitHub, issue and pull request text, releases and images), and `spillproof --before-public .` is the same audit that stops when no private list is set. `spillproof --ci` checks a pull request with the public rules only ([guide](docs/guide.md), [reference](docs/reference.md)).

## Fit

Use it when:

- you publish repositories from the machine that holds your private work
- you want the push refused, not a report to read after it is public

Look elsewhere when:

- you need to scan a repository you cannot run Node on
- you need a leak removed from history: spillproof reports and never rewrites ([guide](docs/guide.md))

It needs Node 20 or newer and [gitleaks](https://github.com/gitleaks/gitleaks) on your PATH; without gitleaks the scan fails ([test](test/hardening.test.mjs)). The [guide](docs/guide.md) sets up the pre-push hook and a GitHub Actions job, and the [reference](docs/reference.md) lists every rule.

## Changes to this repository

The `replay` status on a pull request is posted from the maintainer's own machine, because the replay reads a private list that never leaves it. The `main` ruleset requires `replay` beside `ci` and `repo-checks`, so a pull request merges only after the watcher has read its head commit and the replay passed. A pull request from a fork waits for the maintainer's machine to read it. See [Replaying past pushes](docs/guide.md#replaying-past-pushes).

## Security and limits

No credential. It runs on your own machine and in your own CI, and it calls no model.

- ❌ sends a file anywhere: no module of it opens a network connection ([test](test/no-network.test.mjs))
- ❌ updates itself: the package has no install script ([package.json](package.json))
- ❌ prints a private word: findings carry rule, file and line only ([test](test/stranger.test.mjs))
- ❌ sends telemetry ([test](test/no-network.test.mjs))

By default the word check reads plain text only: a private name in none of the folders you named, and encoded text (base64, reversed, escaped), are not caught. A leak in an older commit stays in history until you rewrite it ([guide](docs/guide.md)).

## Every way a leak can travel

A test plants 56 kinds of leak in each of 23 ways git can carry them, with made-up values built while it runs, and prints the table ([test](test/planted-matrix.test.mjs)). The kinds are one for each rule of [`rules/public.toml`](rules/public.toml), one for each rule of the code that refuses a file or a person (`disallowed-file`, `disallowed-dir`, `identity` and `identity-trailer`), and the older checks for words, phone numbers, addresses and files. A second test reads every rule id of the rules file and of the code and fails when a rule has no planted kind and no exception with its reason ([test](test/planted-coverage.test.mjs)), so a new rule cannot be added without a plant. A rule that only warns is planted too: its cell is caught when the warning names the rule at the place of the way. The two file-list rules (`disallowed-file`, `disallowed-dir`) are judged by the gate and the scan on a tree, not on a push, so the table marks their cells as not carried. Each kind has at least one look-alike that must pass. A push is refused only when the refusal names the kind at the place of that way, and the same push without the plant passes. The ways: a new line, a changed line, a new file, a file name, a branch name, a tag name, a tag message, a commit message, the name and email of an author and of a committer, a line added in a merge, a line added while a conflict is settled, a leak added in one commit and removed in the next, a renamed file (its name and a line added with it), a picture's metadata, a file or a file name inside a zip, tar or gzip archive (also nested), a submodule address and a symbolic link's target. The same plants go into real past pushes ([replay test](test/planted-replay.test.mjs)), and a copy of the source with any one reader of the push check or of the commit check turned off makes a test fail.

What the table says it cannot carry:

- A ref name, an email or a file name cannot hold a space, a newline or `~^:?*[\`: a phone number or a street address cannot be a branch name, and git refuses it before spillproof sees it.
- The pre-commit check reads the lines a commit adds and the commit-msg check reads the message. A file name, a branch, a tag, an author, a picture and an archive do not exist as lines at commit time: the pre-push check reads them.
- A bzip2, xz, 7-zip or rar file, an encrypted zip, and an archive nested deeper than three levels or larger than 64 MiB are not opened. A push that adds one is refused as unreadable, never passed as clean.
