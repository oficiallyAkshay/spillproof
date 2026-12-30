# Reference

Everything spillproof checks, every flag and setting, and the output contract. The [README](../README.md) has the short version; the [guide](guide.md) sets it up on your own repositories.

> **Renamed.** This scanner had an earlier name (see [the release notes](https://github.com/oficiallyAkshay/spillproof/releases)). The old command and the old environment variable prefix still work in this release: each prints one line on standard error that gives the new name. They stop working in the next release. The choice of the name is in [name.md](name.md).

## What it is

Point it at a candidate tree (a git repo, or a directory holding the contents of an npm pack) and it answers one question: is anything here that must not become public? The answer is `{ pass, findings: [{ rule, file, line }] }` and exit 1 on any finding. A usage fault (an unknown option, `--json` with `--report`, a `--config` file that cannot be read or holds a key it may not, a target that is not a folder) prints one line and exits 2, so a caller never reads it as a leak or a pass. It never prints matched text.

"Green" means the scanners passed, and the private list command answered. A normal run and the pre-push hook do not run the planted-leak self-test: it runs only with `--selfcheck` and in `npm test`. Green does not mean the prose is clean: a person reads the prose.

## Use

```
node bin/spillproof.mjs <path> [--config cfg.json] [--json | --report] [--allow-no-wordlist] [--package]
node bin/spillproof.mjs --diff <file|-> [--config cfg.json] [--json]
node bin/spillproof.mjs --push [repo] [--remote name] [--url url] [--config cfg.json]   (reads a pre-push hook's lines on standard input)
node bin/spillproof.mjs --push [repo] [--remote name] [--url url] [--config cfg.json]   (reads a pre-push hook's lines on standard input)
node bin/spillproof.mjs --install-hook [repo]
node bin/spillproof.mjs --metrics on|off   (anonymous numbers, off by default: see the guide)
node bin/spillproof.mjs --setup [--private-list-command CMD] [--private-source SPEC]...
node bin/spillproof.mjs --pre-commit [repo]      (the pre-commit hook: the staged changes)
node bin/spillproof.mjs --commit-msg FILE        (the commit-msg hook: the message)
node bin/spillproof.mjs --audit [path|owner/name|url] [--json] [--resume]   (a whole repository, at any time)
node bin/spillproof.mjs --audit-all [owner | names or folders...] [--at-once n] [--forks] [--archived]   (the audit on every public repository, 3 at a time; report in ~/.spillproof/report.json)
node bin/spillproof.mjs --on-public owner/name                                (the audit by the general rules, for the `public` event; SPILLPROOF_ADMIN_TOKEN makes a sure find turn the repository private)
node bin/spillproof.mjs --before-public [path|owner/name|url]               (the same audit; stops without a private list: run it before a repository goes public)
node bin/spillproof.mjs --ci [--rules FILE] [repo]   (public rules only; a repository may give its own rules file)
node bin/spillproof.mjs --selfcheck
npm test
```

The installed commands are `spillproof` (`bin/spillproof.mjs`) and `spillproof-screen` (`bin/screen.mjs`).

The `--config` settings file is one JSON object that may set only `allowNoWordlist`, `patternFile`, `packageMode`, `privateRepos` (read only by the session hook, below), `privateListCommand` (the command that prints your private list), `allowedNames` and `allowedEmails` (the identity check, below), `publicContacts` and `fakeAllow` (contact details, see What it checks) `ticketTeams` and `privateRepoNames` (the classes below) and `packageAllowDirs` (package mode, below); any other key (a misspelling, or an internal option) stops the gate with exit 2 and names the key.

`--diff` screens only the added lines (and new file names) of a unified diff, such as the output of `git diff` or `git log -p`, with the text rules (private word, home path, host, private IP, personal email, Tailscale, your patterns). A finding names the file and its line in the new file. The private word list is always required here: with no readable list the result is `wordlist-missing`.

`--report` prints one line, `{"result":"pass"|"fail","commit":"<HEAD sha or null>","findings":<count>}`, for a release workflow to check; its notes go to standard error. The default output prints each note as a `note:` line before the verdict, and `--json` carries them in a `notes` field. `--selfcheck` puts the nine planted leaks together in a temporary folder and runs the real gate over them, requiring all nine rule ids to be found and the clean tree to pass.

`--json` prints `{ pass, findings, notes, commit }`. `--install-hook` writes the pre-push hook into the repository (below).

Needs Node 20+, `npm` (for the tarball list) and `gitleaks` (the first `gitleaks` on PATH, else `/usr/local/bin`, `/opt/homebrew/bin` or `/usr/bin`; override with `SPILLPROOF_GITLEAKS`). `SPILLPROOF_NO_TOOL_FALLBACK` is for the tests only: it limits the search to PATH. No network is used.

## What it checks

| Rule id(s) | Check |
|---|---|
| gitleaks rule ids, `gitleaks-error` | gitleaks `detect --redact` over the working tree and the full history. The candidate's own gitleaks config, `.gitleaksignore` and `gitleaks:allow` comments are ignored on purpose. |
| `disallowed-file`, `disallowed-dir`, `secret-file`, `other-lockfile`, `binary-file`, `symlink`, `file-too-large` | Allowlist: code, tests, README, LICENSE, CONTRIBUTING, AGENTS.md, docs, CI config, listed images. Dotfiles other than `.gitignore` and `.npmignore`, `.env*`, keys, certs, data dumps, other binaries and other ecosystems' lockfiles are findings. A path that only history holds (added, then deleted) gets the same path, binary and image-metadata checks, reported as `history:<sha8>:<path>`. |
| `identity`, `identity-trailer` | Every author, committer and `Co-Authored-By` identity in history, and the tagger of every annotated tag, must hide the person: with no allowed set, its email must be a GitHub no-reply address, a no-reply mailbox or a reserved example domain (`example.com`, `.example`, `.invalid`, `.test`); with `allowedNames` or `allowedEmails` set in the settings file, every name or email must be in that list. Text added only by a merge commit and the message of every annotated tag go through the text rules (tag findings are `tag:<sha8>`). |
| `personal-email`, `tailscale-ip`, `tailscale-host` | Addresses at personal mailbox providers (placeholders such as `you@...`, `noreply@...`, `example.*` and `.invalid` domains pass), Tailscale CGNAT addresses and Tailscale host names. Never waivable by policy. |
| `private-list-missing`, `private-list-unreadable` | `--before-public` was run with no private list command set, or the command did not answer, gave no entry or gave an entry that is not a pattern. Each fails the gate. With no command set, a plain scan runs the public rules and says in the notes that the private word check was skipped. `--allow-no-wordlist` (or `allowNoWordlist` in the config) is still accepted and changes nothing. |
| `private-path`, `hostname`, `private-ip`, `private-pattern` | Absolute home paths (`/Users/<name>`, `/home/<name>`, `C:\Users\<name>`; placeholders such as `you` pass), `.local`/`.lan`/`.internal` hosts, private IPs (the three RFC 1918 ranges and the link-local range), and your own regexes from a pattern file (`patternFile`, one per line). Applied to file names, file text, history and commit messages. |
| `pattern-file-unreadable`, `pattern-invalid` | A configured pattern file that cannot be read, or a line of it that does not compile as a regex. The finding's file is `pattern-file` and its line is the pattern's line number (0 for the whole file), never the path or the pattern. |
| `image-metadata` | PNG text/EXIF chunks, JPEG APP1/APP3-13/COM segments, SVG metadata/creator/editor markers, GIF comments/XMP, WebP EXIF/XMP chunks anywhere in the file. The file's first bytes, not its name, pick the reader; a `.png`, `.jpg`, `.gif` or `.webp` whose bytes are none of these is a `binary-file` finding. If `exiftool` is installed (on PATH) it is used as well; if not, only the built-in header scanner runs and the result notes say so. |
| `tarball-no-files-field`, `tarball-untracked` | The list of files that would ship is read from `npm pack --dry-run --json --ignore-scripts` (throwaway cache, no scripts, no network; `tarball-pack-error` if npm cannot produce it). Shipping without a `files` field, or shipping a file git does not track, is a finding. Shipped files go through every other check. |
| `worktree-differs`, `git-status-failed` | For a git target, a tracked file that is changed, staged or deleted on disk without a commit is a finding (the verdict must hold for HEAD, which a push publishes). Untracked files are not counted here: the tree pass already reads them. A failed `git status` call is a finding, never a pass. |
| `history-unreadable` | For a git target, a history read that fails (the commit log, the identity log, a commit's file list, a file only history holds, the tag list or a tag) is a finding, never a skip. The finding's file names the read: `history-log`, `identity-log`, `commit:<sha8>`, `history:<sha8>:<path>`, `tags` or `tag:<sha8>`. A repository with no commits yet passes. Local commit replacements (`git replace`) are turned off, so every check reads the commits a push sends. |
| `unknown-phone`, `unknown-email`, `unknown-address` | A phone number, an email address or a street address that is not a standard fake: `example.com`, `example.org`, `example.net` (and subdomains), `.invalid`, `.test`, `.example` and `.localhost` addresses, the reserved numbers 555-0100 to 555-0199, and no-reply mailboxes of hosts. Settings outside the repository may add `publicContacts` (public addresses) and `fakeAllow` (`{ value, file, reason }`: one exact value in one exact file; a pattern or a folder is a settings fault). An entry for a value on the private list is ignored. |
| `message-export`, `private-notes`, `database-file` | Chat, mail and contact-card exports, notes (a memory folder, a note with its front matter) and databases (SQLite by its first bytes, SQL dumps, many `INSERT` lines), by file name and by content, in the tree and in history. |
| `owner-remark`, `ticket-id`, `private-repo-name` | A dated remark by the owner or a named person, or a quote of them; an id of a team in the settings key `ticketTeams` with 3 or more digits; a whole-name match of `privateRepoNames`. Only the first is on without settings. |
| `private-word` | An entry of your private list (below), matched by gitleaks. |

## Repository settings file

A repository may carry its own settings file, `.github/spillproof.json`, that the gate reads from the scanned repository (for a git target, from `HEAD`: an uncommitted file grants nothing). It holds two lists and nothing else; any other key, a malformed entry or a missing reason is a `repo-settings-invalid` finding and no allowance applies.

- `pathAllow`: `{ "glob", "rules", "reason" }`. For paths the allowlist does not know (a service folder, a schema file). `rules` may hold only `disallowed-dir`, `disallowed-file` and `binary-file`. The glob must name something (`**` alone is refused). It applies to the tree and to paths only history holds.
- `commitAllow`: `{ "sha", "reason" }`. The full 40-character id of a public commit whose author identity may stay in history (`identity` and `identity-trailer` for that commit only). Its text, files and secrets are still checked.

Never waivable here: secrets, private paths, hosts, the word list, your patterns, image metadata, symlinks, secret-file names and lockfiles of other ecosystems. The notes give the counts only. Review a change to this file like a change to code: it is the one place a repository vouches for its own layout.

## Private list

One entry on each line: a word or a pattern, upper and lower case the same. You set a command that prints it (`privateListCommand` in the settings file, or `SPILLPROOF_PRIVATE_LIST_COMMAND`). spillproof runs it each time, turns the entries into one gitleaks rule, and hands gitleaks the rule in `GITLEAKS_CONFIG_TOML`: the list stays in memory and is never written to a file or a log. gitleaks reads files and history; spillproof also hands it the commit messages, branch names, file names and pull request text as plain text, because gitleaks does not read them. No answer from the command stops a push.

Out of scope for the word check: encoded forms (base64, reversed text, other ciphers or escapes) are not checked.

A separate TEST list holds one synthetic token and is used by the tests. It is written into a temporary folder while the tests run, never stored.

## Planted leaks

`test/plants.mjs` puts nine synthetic leaks together while the tests run, in a temporary folder that is removed afterwards, and no sample is stored in the repository. They are all labelled FAKE: an AWS-style key, a token in a config, a private-key block, a home path, a commit identity, a `.env` file, an image with author/software text, a word-list hit (against the TEST list), and a file in a disallowed directory. Every value is joined from parts that no rule matches, so a scan of this repository's own tree finds nothing, with no exception for a sample. `npm test` and `--selfcheck` show the gate catches all nine and passes the clean tree. The policy plants (a home path hidden behind an allow marker, a word-list hit in code, a Windows path in the former waiver files) are built the same way. `fixtures/stranger/` is a made-up user's setup (two private folders and a clean public repository) that `test/stranger.test.mjs` sets up through the quick start alone, from the packed package, laying three planted leaks over the repository while the test runs.

## Output contract

`{ pass: boolean, findings: [{ rule, file, line }], notes: [...] }` (`--json` adds `commit`). `file` is a path in the tree, `history:<sha8>:<path>` for something only in history, or `commit:<sha8>`. `line` is 0 when a finding is about a file as a whole. Full gitleaks reports (themselves redacted) and a copy of the findings go to mode-600 files in the findings directory. `commit` (full HEAD sha, null outside a git repo) is also on the result object, for `--report`.

## Session hook

`hooks/session-hook.mjs` is a Claude Code `PreToolUse` hook. It refuses a tool call that would publish private text, and gives the reason: the rule, and where (a file and line of the pushed change, `commit:<sha8>:<line>` for a commit message or author, `command:<line>` for the command text, the body file's name, or `tool-input`). It never shows the matched text. Install it with the entry in `hooks/claude-hooks.json` (set `SPILLPROOF_DIR` to this folder, or write the path in), and set the word-list setting as for the gate.

- Screened calls: `git push` (the messages, authors and added lines of every commit the named remote does not hold yet; a push to a URL screens the whole pushed history), a `gh` command that writes (`pr`, `issue`, `release`, `gist`, `repo`, `api` with a method or fields, and others, but not `view`, `list` and other reads), with the files it sends (`--body-file`, `-F`, `--notes-file`, `--input`), and a write tool of a GitHub MCP server (a tool name that holds `github` and is not a `get`, `list`, `search` or `read` tool). Every other call passes with no output.
- Fail closed: a screened call is refused when the private list command is not set or gives no answer, the settings file named by `SPILLPROOF_CONFIG` cannot be read, the commits to push cannot be read, the text comes from standard input (`--body-file -`), or the hook itself fails.
- `--config env:<NAME>` (or `SPILLPROOF_CONFIG=env:<NAME>`) on a push reads the settings and the files they name from one variable, in memory: JSON of file name to text (`push.json`, `push-patterns.txt`). Nothing is written to disk, the variable is removed from the environment before any program starts, and a missing, empty or invalid variable refuses the push with one line.
- Private repositories: the settings file may list `privateRepos` (`owner/name`, any case). A call whose target is one of them is not screened. The target is the push remote's URL, `--repo` or `GH_REPO`, else the `origin` remote, or the MCP call's `owner` and `repo`. A target that cannot be told is screened.
- Not covered: a script run from a file or from standard input (`bash script.sh`, `echo ... | sh`), other interpreters (`python3 -c`, `fish -c`), and a push or `gh` call run from inside an alias; the pre-push hook covers real pushes. Command substitutions (including inside double quotes), `bash -c`, `eval`, `env -S` and the `timeout`, `setsid`, `stdbuf`, `ionice` and `busybox <shell>` wrappers are read; a folder change before the command (`cd other && git push` reads the session's folder; `git -C other push` is read); text sent by other programs (`curl`); merge commits' own changes.

## Where the private list is used

The private list and the settings files that name it stay on the operator's own machine. A pull request to a public repository is screened there: by the session hook before the push or the `gh` call, and by the pre-push hook. Public CI never fetches the list, never prints it and never caches it: the ci workflow runs `npm test`, which reads only the synthetic TEST list. Do not add the list, its path or its settings file to a workflow, a secret, an artifact or a cache of a public repository.

## Screen command (`bin/screen.mjs`)

A command for a caller that wants a yes or no on one payload before it publishes: `node bin/screen.mjs places` prints the 7 places it covers (`contents`, `filename`, `commit-message`, `branch-name`, `author-email`, `pr-text`, `pr-comment`), one per line. `node bin/screen.mjs screen <place>` reads the payload on standard input and exits 1 to refuse, 0 to allow. The payload of a git place is `ref <branch>`, then the commit log (`git log -p --binary --format=fuller --raw`), then each changed file whole; the payload of `pr-text` and `pr-comment` is plain text.

It refuses: a private word (your private list, matched by gitleaks from `SPILLPROOF_PRIVATE_LIST_COMMAND`), a key-shaped string, a file name or content the file allowlist refuses, and any picture whose SHA-256 is not on the approved list (a picture file, a `data:image` address, or an image file name in a branch name or an author email). The approved list is a file of SHA-256 lines named by `SPILLPROOF_APPROVED_PICTURES` (or `--pictures`); with none, every picture is unapproved. It prints only a rule id, the place and a line number.

It fails closed. A missing or silent private list command, an unknown place or any fault exits 2, never 0. It needs only node, so it runs the same on each Mac and on Railway.

To use it from the app-public check on the engine Mac, set the three variables where the engine starts its checks, with paths to files outside every repository:

```
export OF_PUSH_SCREEN="$HOME/path/to/spillproof/bin/screen.mjs"
export SPILLPROOF_PRIVATE_LIST_COMMAND="cat $HOME/.spillproof/private.txt"
export SPILLPROOF_APPROVED_PICTURES="$HOME/.spillproof/approved-pictures.txt"
node <checks>/scripts/app-public/check.mjs gets-in
```

`--screen <path>` does the same as `OF_PUSH_SCREEN`.

## The four ways it runs

1. **Before each commit and each push.** `spillproof --setup --private-list-command '<command>'` installs the pre-commit, commit-msg and pre-push hooks for every repository of this machine (git's global `core.hooksPath`), keeps a hook that was there (it runs after ours), and saves the command in this machine's settings file, mode 600. Pre-commit reads the staged changes and commit-msg the message, with gitleaks, the public rules and the private list read from the command at that moment (held in memory, never on disk): under 1 second in the middle of 10 commits. When the list cannot be read in time they warn and let the commit through, because pre-push still stops it. In a repository named in `privateRepoNames` pre-commit looks for keys only. Pre-push is the one that must pass: it reads every commit the push adds, so a commit made without the hook is still caught.
2. **In CI**, with `spillproof --ci`: the default public rules ([rules/public.toml](../rules/public.toml)), or `--rules <file>` for a rules file of the repository's own (a gitleaks rules file; start it with `[extend]` and `path` to extend the default). Never a private list.
3. **An audit** of a whole repository at any time: `spillproof --audit <folder | owner/name | GitHub address>`. It reads every file, every commit of every branch, tag and pull request head (messages and identities), and for a GitHub repository also the text of issues and pull requests (closed ones too) with their comments, review comments, reviews and commit comments, releases with their text and files (a zip or tar archive is opened; another packed file is named as not read), and the hidden data of the images the text shows. It uses the default rules and the private list when one is set. It changes nothing in the repository and prints no found text. It reaches GitHub only through your own `gh` (and `curl` for an image the text links); it does not read discussions or the wiki, and says so in a note.
   - **Output:** one line, `CLEAN` or `FAIL (<n> finds)`, then a table of rule, where and how many (tab separated); `--json` gives the same as `{ pass, finds, findings: [{ rule, where, count }], unreadable: [{ part, why }], notes, parts }`.
   - **All your repositories:** `spillproof --audit-all [owner]` runs this audit on every public repository of the owner (the GitHub sign-in of the machine with no owner; a list of names or folders works too). Forks and archived repositories are left out unless you give `--forks` or `--archived`. It reads 3 at a time; `--at-once n` changes that. `~/.spillproof/report.json` is written again after each repository: `{ at, endedAt, repositories: [{ name, state, finds, ms, at, reason }] }` with the state waiting, checking, clean, leaking or not-read. It holds counts and rule names, never found text. A repository that fails or cannot be read in full is `not-read` with its reason, never clean, and the rest go on. Exit code: 0 when every repository was read, 1 when any was not, 2 for a wrong option. A stopped run goes on from the repositories that are left; a second run at the same time joins the first. When GitHub's limit is reached the queue waits for the reset time and says so. Release files are downloaded once: the next report reads only new or changed files, and all again when the rules or the private list change. Each audit is also recorded in the activity record.
   - **Cost:** history is read once. Each distinct change is diffed once (`git diff-pairs`, git 2.49 or newer; with an older git the audit fails and says so) and each distinct added line is read once, so a file kept in two places and changed many times is not read again for each change. A file version over 1 MiB that is no image is read by its changes, and a note says how many. gitleaks runs on at most 2 cores at the lowest priority, and progress goes to standard error. Each release file is read once: GitHub names the content of a file, and the same content under the same name is not downloaded again, in this run or a later one. Its finds still count for each release. The record is `read-<hash>.jsonl` beside the activity record (mode 600, rule names and places only). New rules, another gitleaks or a changed private list make every file be read again, and a file that could not be read is never kept.
   - **Exit code:** 0 clean, 1 finds, 2 a part could not be read, or a usage fault. A part that cannot be read (a failed GitHub call, a clone, a release file, an image, an archive, the private list, gitleaks) is named on a line `not read<TAB><part><TAB><why>` and fails the audit; it never counts as clean.
   - **Progress and going on:** each part prints a progress line on standard error. A part that was read is saved (rule, place and count only, mode 600, in the findings folder); `--resume` goes on from those parts after a stop.
4. **Before a repository goes public**: `spillproof --before-public <path>` is the same audit and stops when no private list command is set. GitHub has no hook for the visibility switch, so the owner or the factory runs this command first.

The private list is read through one small source interface (`PRIVATE_SOURCES` in `src/privaterules.mjs`); the command source is the one built so far.

## Pre-push hook

Run `spillproof --install-hook` inside a repository (or `spillproof --install-hook <repo>`): it writes `hooks/pre-push` into the repository's hooks folder with the paths of the command and of node filled in. It never replaces a pre-push hook that is not spillproof's. To install it by hand, copy `hooks/pre-push` to `.git/hooks/pre-push` and set `SPILLPROOF_CLI` (path of `bin/spillproof.mjs`). The hook runs `spillproof --push`, which reads the refs git gives a pre-push hook and screens only the commits the remote lacks, for any branch or tag pushed. It reads the word list as the gate does, and your settings file: the file `SPILLPROOF_CONFIG` names (a named file that cannot be read stops the push), else `<SPILLPROOF_HOME>/config.json` (without `SPILLPROOF_HOME`, `~/.spillproof/config.json`) when it exists; with neither it says on standard error that private patterns were not checked.

It stops a push only for private content (words, patterns, secrets, paths, addresses, identities, in file text, file names, commit messages and tags), for a phone number, an email address or a street address that is not a standard fake, for message exports and databases (by content and by name), for private notes (a Claude memory folder, `MEMORY.md`, a note with its front matter, `projects/<name>/inbox`), and for old history: a branch whose first commit is not a first commit of the remote's main, unless its name is in the settings list `ownRootBranches` (default `badges`, `footfall`). Folder layout, file size and packaging rules never stop a push; the full scan before a release keeps them. It fails closed: no answer from the private list command, no gitleaks, or no answer about the remote's main stops the push with one line that says what to fix. Commits that passed are remembered for the same version and word list. It prints `spillproof pre-push: refused: <rule> x<count>` and then `  at <rule> <file>:<line>` for each finding (at most 200), and never the found text: a finding at line 0 whose subject is a file, branch or tag name prints `(file name)` or `(name)` in its place. Each wait is bounded (list 15 s, remote 15 s, gitleaks 40 s, whole run 55 s; `SPILLPROOF_LIST_TIMEOUT_MS`, `SPILLPROOF_REMOTE_TIMEOUT_MS` and `SPILLPROOF_GITLEAKS_TIMEOUT_MS` set shorter ones), a shallow clone is refused with `git fetch --unshallow` as the fix, and the commit check waits up to 8 s for the list (`SPILLPROOF_COMMIT_LIST_WAIT_MS`) before it lets the commit through with a warning.

## Activity record

Each check adds one JSON line to `<SPILLPROOF_HOME>/activity.jsonl` (without `SPILLPROOF_HOME`, `~/.spillproof/activity.jsonl`). The file is for this user only (mode 600) and keeps 90 days. A background process writes it after the check has ended, so a record that cannot be written never stops or slows a push. `SPILLPROOF_NO_ACTIVITY=1` turns it off.

| Field | Meaning |
|---|---|
| `v` | Format version, `1`. |
| `at` | Time of the check, ISO 8601 (UTC). |
| `machine` | The host name of this machine. |
| `repository` | `owner/name` from the origin address, else the folder name. |
| `public` | `true`, `false`, or `null` when not known: the check makes no network call to find out. |
| `step` | `commit` (pre-commit and commit-msg), `push`, or `audit` (`--audit` and `--before-public`). |
| `agent` | The coding agent that runs the command (`claude-code`, `codex`, `cursor`, `gemini-cli`, `opencode`, or the name in `SPILLPROOF_AGENT`), else `null`. |
| `result` | `passed`, `refused` (a find stopped it) or `failed` (the check could not run). |
| `ms` | How long the check took, in milliseconds. |
| `finds` | One entry for each find: `id`, `rule`, `state` and `fixedBy`. |

`id` is a keyed hash (HMAC-SHA-256, cut to 32 hex characters) of the repository, the rule and the place of the find (the file, without its commit). The random key is in `activity.key` next to the record (mode 600) and never leaves the machine, so the same find is known again without its text. The found text, the file name and the private word are never in the record.

`state` is `new` the first time a repository shows the find, `open` while a later check shows it again, and `fixed` once. A find is `fixed` when a later check of the same repository reads the same place in the change and the find is gone. `fixedBy` is `agent` when that later check ran inside an agent, `person` when it ran in none, and `null` for every state but `fixed` and when it cannot be known (an audit does not say who fixed what). When a later check did not read the place (the file is not in the change it scanned, or was deleted) the find stays open: it is never guessed. An audit adds its open finds in the same way and reads every tracked file.

## Engine command

`spillproof --engine <part>` prints one answer of the contract (`contract/`, `docs/contract.md`) as one line of JSON on standard output and nothing else there. Words for people go to standard error. It reads the local activity record only: no network call, nothing written, no repository read.

| Part | Answer | Flags |
|---|---|---|
| `status` | Totals for a time range, whether anything leaks now, each open leak | `--from <time>` and `--to <time>` (UTC, `2026-12-20T09:30:00Z`; default: the last 7 days) |
| `repositories` | Each repository seen in the record, with its state and find counts | none |
| `runs` | The checks, newest first | `--page-size <1 to 100>` (default 20), `--cursor <c and 8 hex>` from the page before |
| `rules` | What is checked, and whether the private list is in use (`SPILLPROOF_PRIVATE_LIST_COMMAND` is set) | none |
| `report` | "No report yet": state `none` with a null `run_id` and totals unknown with the reason `no_record`, until a full check of all public repositories runs from this command | none |
| `actions` | `--action stop` answers `already_stopped` and `--action join` answers `nothing_to_join`; `start` answers `engine_unavailable`, as no full check starts from this command yet | `--action start|stop|join --key <16 hex>` |

A failure prints the `error` shape of the contract on standard output, its sentence on standard error and ends with code 1. It never prints a stack trace or half an answer. The totals and the open leaks are read from the `new`, `open` and `fixed` states the writer records (`src/activity.mjs`, `openFinds`): the engine never decides a state again. A line of the record it cannot read is skipped and counted in `skipped_lines`. A repository is named by the part of its address after the slash. A run is one line of the record; its scope is `push_screen` for a commit or push and `one_repository` for an audit. A record with no readable line answers `status` with the reason `no_record`.

## Raising the gitleaks pin

The ci workflow installs gitleaks from a version and a sha256 written in the `install gitleaks` step. The update bot does not raise them: they are a version string and a checksum inside a workflow step, which the bot does not read. A person raises them by hand, for example when the bot raises an action pin.

1. Pick the new release on the gitleaks releases page.
2. In the `install gitleaks` step of the ci workflow, change the version (it appears twice in the download URL) and the sha256 together. Read the new sha256 from the checksums file of that release, for the `linux_x64` archive. Do not copy it from any other source.
3. Install the same version on your own machine (on PATH, or at the path in `SPILLPROOF_GITLEAKS`), so the local scan and the ci scan agree. Change the same version and sha256 in the example of `docs/guide.md`: a test checks that the two agree. Check it with `gitleaks version`.
4. Run `npm test` and `node bin/spillproof.mjs --selfcheck`, and see both pass.

## Policy (policy.json)

Reviewed, narrow allowances; every entry carries a reason and a test that fails if it is removed.
- `pathAllow`: public ecosystem files, by glob: `**/.gitignore`, `**/.npmignore`, `.pre-commit-config.yaml` (at the root only), and the dotfiles ossemble ships on purpose: `.ossemble/state.json`, `templates/*/.pre-commit-config.yaml`, `examples/*/.pre-commit-config.yaml` and `templates/coderabbit/.coderabbit.yaml` (each by exact path), and the folder a product using Shipsheet commits: `.shipsheet/changes/*.md`, `.shipsheet/feed.json`, `.shipsheet/not-shipped` and `.shipsheet/settings.json` (the directory rule only). Only the path rule is waived; every content check still runs on the file.
- `packageAllow` (`--package`, or `packageMode` in the config): extra path allowances used only in package mode, for what a package ships: the `.changeset/` folder, each vendored tools folder named in the settings file's `packageAllowDirs` (folder names at the root, such as `[".tools"]`), and font files (`.woff`, `.woff2`, `.ttf`, `.otf`, by exact extension; also exempt from `binary-file`). Allowed by file path only: secret-file names (`.env`, `.pem`, keys) and every content check still run, so a secret in the text of an allowed file, or a font-adjacent name such as `inter.woff2.env`, is still a finding. Default mode ignores this list.

- `lockfileAllow` (J2b): waives `other-lockfile` for one exact path (`rust/Cargo.lock`, the lockfile of the shipped Rust port).
