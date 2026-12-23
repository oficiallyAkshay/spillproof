# spillproof

<a href="https://github.com/oficiallyAkshay/clonometer"><img alt="clones of this repository, last seven days and all time" src="https://img.shields.io/badge/dynamic/json?url=https://raw.githubusercontent.com/oficiallyAkshay/spillproof/badges/clones.json&query=$.badge&label=clones&logo=github&logoColor=white"></a>

> **Renamed.** This scanner had an earlier name. The old command and the old environment variable prefix still work in this release: each prints one line on standard error that gives the new name. They stop working in the next release.

A leak scanner for your own repositories. Run it before each push and in ci.

## Quick start

Needs Node 20+ and [gitleaks](https://github.com/gitleaks/gitleaks) on your PATH. Name your own private clones in the second command, and run the third inside the repository you want to check.

```sh
npm install --global spillproof
spillproof-wordlist ~/code/private-app ~/code/client-site
spillproof .
```

The second command writes a list of salted hashes to `~/.spillproof/wordlist.hashes` and prints only how many words it took and from how many files. The third prints each finding as `rule file:line` and ends with `PASS` or `FAIL`. To refuse a push with a finding, run `spillproof --install-hook` in the repository. The source repository's guide has a GitHub Actions example and the limits.

## What it is

Point it at a candidate tree (a git repo, or a directory holding the contents of an npm pack) and it answers one question: is anything here that must not become public? The answer is `{ pass, findings: [{ rule, file, line }] }` and exit 1 on any finding. A usage fault (an unknown option, `--json` with `--report`, a `--config` file that cannot be read or holds a key it may not, a target that is not a folder, or a tool fault such as a missing gitleaks with no finding) prints the tool's name and the fault, and for a usage fault the usage line too, and exits 2, so a caller never reads it as a leak or a pass. A tool fault with findings still prints them and exits 1; the fault line goes to standard error and, in `--json` and `--report`, to a `fault` field. It never prints matched text.

"Green" means the scanners passed, the word list was readable, and the frozen fixture hashes still match. A normal run and the pre-push hook do not run the planted-leak self-test: it runs only with `--selfcheck` and in `npm test`. Green does not mean the prose is clean: that is the reviewer's job (a fresh reviewer reads it; its prompt is in the source repository, not in this package).

## Use

```
node bin/spillproof.mjs <path> [--config cfg.json] [--json | --report] [--allow-no-wordlist] [--package]
node bin/spillproof.mjs --diff <file|-> [--config cfg.json] [--json]
node bin/spillproof.mjs --push [repo] [--remote name] [--url url] [--config cfg.json]   (reads a pre-push hook's lines on standard input)
node bin/spillproof.mjs --install-hook [repo]
node bin/spillproof.mjs --selfcheck
node bin/build-wordlist.mjs [FOLDER]... [--config settings.json] [--clones-file FILE] [--clone DIR]... [--repos-root DIR] [--exclude a,b]
node bin/write-privatelist.mjs [--out FILE] [--memory-dir DIR] [--contacts-file FILE] [--marker TOKEN]
npm test
```

The installed commands are `spillproof` (`bin/spillproof.mjs`) and `spillproof-wordlist` (`bin/build-wordlist.mjs`). Every usage fault in all three tools, a missing folder included, prints `<tool>: <fault>` and the usage line and exits 2. `--diff` takes only `--config` and `--json`: `--report`, `--package`, `--allow-no-wordlist` and a path to scan are usage faults there, and `--diff` always screens against the private word list.

The `--config` settings file is one JSON object that may set only `allowNoWordlist`, `patternFile`, `packageMode`, `privateRepos` (read only by the session hook, below), `wordlistSettings` (the path of the list builder's settings file, read from the settings file's own folder; see Private word list), `allowedNames` and `allowedEmails` (the identity check, below), `publicContacts` and `fakeAllow` (contact details, see What it checks) and `packageAllowDirs` (package mode, below); any other key (a misspelling, or an internal option) stops the gate with exit 2 and names the key.

`--diff` screens only the added lines (and new file names) of a unified diff, such as the output of `git diff` or `git log -p`, with the text rules (private word, home path, host, private IP, personal email, Tailscale, your patterns). A finding names the file and its line in the new file. The private word list is always required here: with no readable list the result is `wordlist-missing`.

`--report` prints one line, `{"result":"pass"|"fail","commit":"<HEAD sha or null>","findings":<count>}`, for a release workflow to check; its notes go to standard error. The default output prints each note as a `note:` line before the verdict, and `--json` carries them in a `notes` field. `--selfcheck` works only in a source checkout (the installed package ships no fixtures and prints one line saying so). There it re-hashes the frozen fixtures and then runs the real gate over the nine planted leaks, requiring all nine rule ids to be found and the clean tree to pass. It exits 1 when a planted leak is missed or a fixture changed, and 2 (with a `selfcheck: tool fault:` line) when only the scanner failed to run.

`--json` prints `{ pass, findings, notes, commit }`. `--install-hook` writes the pre-push hook into the repository (below).

Needs Node 20+, `npm` (for the tarball list) and `gitleaks` (the first `gitleaks` on PATH, else `/usr/local/bin`, `/opt/homebrew/bin` or `/usr/bin`; override with `SPILLPROOF_GITLEAKS`). `SPILLPROOF_NO_TOOL_FALLBACK` is for the tests only: it limits the search to PATH. No network is used.

## What it checks

| Rule id(s) | Check |
|---|---|
| gitleaks rule ids | gitleaks `detect --redact` over the working tree and the full history. The candidate's own gitleaks config, `.gitleaksignore` and `gitleaks:allow` comments are ignored on purpose. |
| `disallowed-file`, `disallowed-dir`, `secret-file`, `other-lockfile`, `binary-file`, `symlink`, `file-too-large` | Allowlist: code, tests, README, LICENSE, CONTRIBUTING, AGENTS.md, docs, CI config, listed images. Dotfiles other than `.gitignore` and `.npmignore`, `.env*`, keys, certs, data dumps, other binaries and other ecosystems' lockfiles are findings. A path that only history holds (added, then deleted) gets the same path, binary and image-metadata checks, reported as `history:<sha8>:<path>`. |
| `identity`, `identity-trailer` | Every author, committer and `Co-Authored-By` identity in history, and the tagger of every annotated tag, must hide the person: with no allowed set, its email must be a GitHub no-reply address, a no-reply mailbox or a reserved example domain (`example.com`, `.example`, `.invalid`, `.test`); with `allowedNames` or `allowedEmails` set in the settings file, every name or email must be in that list. Text added only by a merge commit and the message of every annotated tag go through the text rules (tag findings are `tag:<sha8>`). |
| `personal-email`, `tailscale-ip`, `tailscale-host` | Addresses at personal mailbox providers (placeholders such as `you@...`, `noreply@...`, `example.*` and `.invalid` domains pass), Tailscale CGNAT addresses (100.64.0.0/10) and `*.ts.net` names. Never waivable by policy. |
| `wordlist-missing`, `wordlist-empty`, `wordlist-stale` | The private word list is missing, unreadable or unset; holds no words; or is older than one of its sources, or a source cannot be read. Each fails the gate, `--diff` and the session hook, and the notes give the reason. `--allow-no-wordlist` (or `allowNoWordlist` in the config) skips the word check only for a missing list, and says so in the notes. With `wordlist-missing`, one note names the fix: set `SPILLPROOF_WORDLIST` or `SPILLPROOF_HOME`, or pass `--allow-no-wordlist`. |
| `private-path`, `hostname`, `private-ip`, `private-pattern` | Absolute home paths (`/Users/<name>`, `/home/<name>`, `C:\Users\<name>`; placeholders such as `you` pass), `.local`/`.lan`/`.internal` hosts, private IPs (10.0.0.0/8, 169.254.0.0/16, 172.16.0.0/12, 192.168.0.0/16), and your own regexes from a pattern file (`patternFile`, one per line). Applied to file names, file text, history and commit messages. |
| `pattern-file-unreadable`, `pattern-invalid` | A configured pattern file that cannot be read, or a line of it that does not compile as a regex. The finding's file is `pattern-file` and its line is the pattern's line number (0 for the whole file), never the path or the pattern. |
| `image-metadata` | PNG text/EXIF chunks, JPEG APP1/APP3-13/COM segments, SVG metadata/creator/editor markers, GIF comments/XMP, WebP EXIF/XMP chunks anywhere in the file. The file's first bytes, not its name, pick the reader; a `.png`, `.jpg`, `.gif` or `.webp` whose bytes are none of these is a `binary-file` finding. If `exiftool` is installed (on PATH) it is used as well; if not, only the built-in header scanner runs and the result notes say so. |
| `tarball-no-files-field`, `tarball-untracked` | The list of files that would ship is read from `npm pack --dry-run --json --ignore-scripts` (throwaway cache, no scripts, no network; `tarball-pack-error` if npm cannot produce it). Shipping without a `files` field, or shipping a file git does not track, is a finding. Shipped files go through every other check. |
| `worktree-differs`, `git-status-failed` | For a git target, a tracked file that is changed, staged or deleted on disk without a commit is a finding (the verdict must hold for HEAD, which a push publishes). Untracked files are not counted here: the tree pass already reads them. A failed `git status` call is a finding, never a pass. |
| `history-unreadable` | For a git target, a history read that fails (the commit log, the identity log, a commit's file list, a file only history holds, the tag list or a tag) is a finding, never a skip. The finding's file names the read: `history-log`, `identity-log`, `commit:<sha8>`, `history:<sha8>:<path>`, `tags` or `tag:<sha8>`. A repository with no commits yet passes. Local commit replacements (`git replace`) are turned off, so every check reads the commits a push sends. |
| `unknown-phone`, `unknown-email`, `unknown-address` | A phone number, an email address or a street address that is not a standard fake: `example.com`, `example.org`, `example.net` (and subdomains), `.invalid`, `.test`, `.example` and `.localhost` addresses, the reserved numbers 555-0100 to 555-0199, and no-reply mailboxes of hosts. Settings outside the repository may add `publicContacts` (public addresses) and `fakeAllow` (`{ value, file, reason }`: one exact value in one exact file; a pattern or a folder is a settings fault). An entry for a value on the private list is ignored. |
| `message-export`, `private-notes`, `database-file` | Chat, mail and contact-card exports, notes (a memory folder, a note with its front matter) and databases (SQLite by its first bytes, SQL dumps, many `INSERT` lines), by file name and by content, in the tree and in history. |
| `private-word` | Private word list (below). |
| `fixture-hash` | Self-check: `fixtures.sha256` is recomputed on every run; any changed, missing or extra file under `fixtures/`, `fixtures-a2/`, `fixtures-j2b/` or `reviewer/calibration/` fails the gate. An installed package ships no fixtures, so there the check is skipped and the notes say so. |

## Repository settings file

A repository may carry its own settings file, `.github/spillproof.json`, that the gate reads from the scanned repository (for a git target, from `HEAD`: an uncommitted file grants nothing). It holds two lists and nothing else; any other key, a malformed entry or a missing reason is a `repo-settings-invalid` finding and no allowance applies.

- `pathAllow`: `{ "glob", "rules", "reason" }`. For paths the allowlist does not know (a service folder, a schema file). `rules` may hold only `disallowed-dir`, `disallowed-file` and `binary-file`. The glob must name something (`**` alone is refused). It applies to the tree and to paths only history holds.
- `commitAllow`: `{ "sha", "reason" }`. The full 40-character id of a public commit whose author identity may stay in history (`identity` and `identity-trailer` for that commit only). Its text, files and secrets are still checked.

Never waivable here: secrets, private paths, hosts, the word list, your patterns, image metadata, symlinks, secret-file names and lockfiles of other ecosystems. The notes give the counts only. Review a change to this file like a change to code: it is the one place a repository vouches for its own layout.

## Private word list

Lives only as salted SHA-256 hashes in a file the operator names (mode 600, outside every repo): set `SPILLPROOF_WORDLIST=<file>`, or `SPILLPROOF_HOME=<private dir>` (the list is then `<dir>/secret/wordlist.hashes`). With neither set, the list is `~/.spillproof/wordlist.hashes`, where the list builder writes by default. A list that is not there is `wordlist-missing`. Better: set `wordlistSettings` in the gate's settings file to the list builder's settings file. The list is then that file's `out`, and its sources are that file, its `extraFiles`, `clonesFile`, `dict` and `reposRoot`. A source changed after the list was built (a later file time), or a source that cannot be read, makes the list stale: the gate, `--diff` and the session hook refuse to pass (`wordlist-stale`) until the list is built again. The history of listed `clones` is not checked for age. A list that holds no words is refused too (`wordlist-empty`). `SPILLPROOF_FINDINGS_DIR` (default `<SPILLPROOF_HOME>/findings`, else a per-user directory under the OS temp dir) holds the mode-600 finding records. Format (v2): a `# spillproof wordlist v2` line, a salt line, a count line, then one hash per line. A list in the old v1 format, or one whose hashes differ in number from its count line (cut short), is refused with a note (and `wordlist-missing`): rebuild it with `bin/build-wordlist.mjs`. Before tokenising, the gate and the list builder both run the same step (`normalizeText` in `src/wordlist.mjs`): remove zero-width and other format characters (Unicode category Cf), apply NFKC, lowercase, and fold a small table of look-alike Cyrillic and Greek letters (and dotless i) to their Latin form. Words are runs of Unicode letters, combining marks and digits, so non-ASCII names are kept whole. The gate then tokenises words and n-grams of 1 to `MAX_TERM_WORDS` (6) words plus whitespace-delimited pieces (emails, domains, paths), hashes each with the salt and reports only `private-word`, file and line.

Out of scope for the word check: encoded forms (base64, reversed text, other ciphers or escapes) and look-alikes outside the fold table are not checked.

`bin/build-wordlist.mjs` (`spillproof-wordlist` when installed; it writes to `--out FILE`, `out` in its settings file, or the default path above; `--repos-root` has no default) derives candidates from the global git config, the OS account and home path, the repo directory names under `--repos-root` (names only), and each folder you name (as arguments or with `--clone`): its folder name, its `package.json` name, and for a git clone the author/committer identities of its history and the host and repository names of its remotes (a shared host such as `github.com` is left out; so are bot names such as `dependabot[bot]` and emails that hide the person, such as no-reply addresses). It writes only hashes and prints only `wordlist written: count=N files=M` (`N` is the number of hashed terms, `M` the number of files it read). Never cat the output. It reads no other file contents. To drop names that are already public, pass `--exclude`.

Its settings file (`--config FILE`, one JSON object) names the sources: `out`, `reposRoot`, `clones`, `clonesFile`, `extraFiles` (lists of paths), `exclude` (a list of words) and `dict`. Relative paths are read from the settings file's folder, and a flag on the command line wins over the same key. Any other key stops the build with exit 2. The builder is the one writer of the list. The list is written whole or not at all: a named source that cannot be read (a missing dictionary, extra file or clones file, an unreadable repos root, a clone that is not a git repository) stops the build with the usage error and exit 2 before anything is written, and the new list goes to a temporary file beside the target that a rename puts in place, so a reader sees the old list or the new one, never a part. A multi-word term of up to `MAX_TERM_WORDS` words is stored as a spaced phrase; a list built before this limit rose from three to six words holds no longer phrases, so rebuild it once for longer terms (a street address, a long project name) to match.

`bin/write-privatelist.mjs` writes your PLAIN list: one term per line, mode 600, at `--out FILE` or `SPILLPROOF_PRIVATE_LIST`. It refuses a path inside any git repository and prints only a count. It reads `--memory-dir DIR` (`*.md` lines such as `email:`, `phone:`, `address:`, `family:`, `friend:`, `astrology:`, `project:`), `--contacts-file FILE` (a vCard export: name, email, phone, address; grouped lines such as `item1.ADR` and folded lines are read whole), the global git config, and one exact token given with `--marker TOKEN`. It holds personal data, so run it on your own machine and confirm the content. With `build-wordlist.mjs --extra-file FILE`, the same file becomes part of the hashed list. Tests use made-up sources only.

A separate TEST list (`fixtures/test-wordlist.hashes`) holds the hash of one synthetic token and is used by the tests.

## Planted leaks

`fixtures/leaks/` holds exactly nine synthetic leaks, all labelled FAKE: an AWS-style key, a token in a config, a private-key block, a home path, a commit identity, a `.env` file, an image with author/software text, a word-list hit (against the TEST list), and a file in a disallowed directory. `fixtures.sha256` freezes every fixture (and the reviewer calibration files). `npm test` and `--selfcheck` show the gate catches all nine and passes the clean tree. `fixtures-a2/` and `fixtures-j2b/` (policy false-positive and plant fixtures) are frozen the same way. `fixtures/stranger/` is a made-up user's setup (two private folders and a public repository with three planted leaks) that `test/stranger.test.mjs` sets up through the quick start alone, from the packed package. If a fixture must change, run `node -e "import('./src/selfcheck.mjs').then(m=>m.freeze())"` deliberately and record why.

## Output contract

`{ pass: boolean, findings: [{ rule, file, line }], notes: [...] }` (`--json` adds `commit`). `file` is a path in the tree, `history:<sha8>:<path>` for something only in history, or `commit:<sha8>`. `line` is 0 when a finding is about a file as a whole. Full gitleaks reports (themselves redacted) and a copy of the findings go to mode-600 files in the findings directory. `commit` (full HEAD sha, null outside a git repo) is also on the result object, for `--report`.

## Reviewer

The reviewer prompt (`reviewer/REVIEWER-PROMPT.md` in the source repository; the package does not ship it) instructs a fresh read-only AI reviewer that receives only the redacted findings, the file lists and the text of the candidate files it is asked to read, all inline, with a checklist for prose leaks and three frozen synthetic opinion fixtures for calibration.

## Session hook

`hooks/session-hook.mjs` is a Claude Code `PreToolUse` hook. It refuses a tool call that would publish private text, and gives the reason: the rule, and where (a file and line of the pushed change, `commit:<sha8>:<line>` for a commit message or author, `command:<line>` for the command text, the body file's name, or `tool-input`). It never shows the matched text. Install it with the entry in `hooks/claude-hooks.json` (set `SPILLPROOF_DIR` to this folder, or write the path in), and set the word-list setting as for the gate.

- Screened calls: `git push` (the messages, authors and added lines of every commit the named remote does not hold yet; a push to a URL screens the whole pushed history), a `gh` command that writes (`pr`, `issue`, `release`, `gist`, `repo`, `api` with a method or fields, and others, but not `view`, `list` and other reads), with the files it sends (`--body-file`, `-F`, `--notes-file`, `--input`), and a write tool of a GitHub MCP server (a tool name that holds `github` and is not a `get`, `list`, `search` or `read` tool). Every other call passes with no output.
- Fail closed: a screened call is refused when the private word list is missing, unreadable, empty or older than its sources (the reason names which), the settings file named by `SPILLPROOF_CONFIG` cannot be read, the commits to push cannot be read, the text comes from standard input (`--body-file -`), or the hook itself fails.
- The settings file (`SPILLPROOF_CONFIG`, else `<SPILLPROOF_HOME>/config.json`) may name the list with `wordlistSettings`, as for the gate.
- Private repositories: the settings file may list `privateRepos` (`owner/name`, any case). A call whose target is one of them is not screened. The target is the push remote's URL, `--repo` or `GH_REPO`, else the `origin` remote, or the MCP call's `owner` and `repo`. A target that cannot be told is screened.
- Not covered: a script run from a file or from standard input (`bash script.sh`, `echo ... | sh`), other interpreters (`python3 -c`, `fish -c`), and a push or `gh` call run from inside an alias; the pre-push hook covers real pushes. Command substitutions (including inside double quotes), `bash -c`, `eval`, `env -S` and the `timeout`, `setsid`, `stdbuf`, `ionice` and `busybox <shell>` wrappers are read; a folder change before the command (`cd other && git push` reads the session's folder; `git -C other push` is read); text sent by other programs (`curl`); merge commits' own changes.

## Where the private list is used

The private list (plain or hashed) and the settings files that name it stay on the operator's own machine. A pull request to a public repository is screened there: by the session hook before the push or the `gh` call, and by the pre-push hook. Public CI never fetches the list, never prints it and never caches it: the ci workflow runs `npm test`, which reads only the synthetic TEST list. Do not add the list, its path or its settings file to a workflow, a secret, an artifact or a cache of a public repository.

## Screen command (`bin/screen.mjs`)

A command for a caller that wants a yes or no on one payload before it publishes: `node bin/screen.mjs places` prints the 7 places it covers (`contents`, `filename`, `commit-message`, `branch-name`, `author-email`, `pr-text`, `pr-comment`), one per line. `node bin/screen.mjs screen <place>` reads the payload on standard input and exits 1 to refuse, 0 to allow. The payload of a git place is `ref <branch>`, then the commit log (`git log -p --binary --format=fuller --raw`), then each changed file whole; the payload of `pr-text` and `pr-comment` is plain text.

It refuses: a private word (the hashed list, found as the gate finds it with `SPILLPROOF_WORDLIST` or `SPILLPROOF_HOME`), a key-shaped string, a file name or content the file allowlist refuses, and any picture whose SHA-256 is not on the approved list (a picture file, a `data:image` address, or an image file name in a branch name or an author email). The approved list is a file of SHA-256 lines named by `SPILLPROOF_APPROVED_PICTURES` (or `--pictures`); with none, every picture is unapproved. It prints only a rule id, the place and a line number.

It fails closed. A missing, empty, old or unreadable word list, an unknown place or any fault exits 2, never 0. It needs only node, so it runs the same on each Mac and on Railway.

To use it from the app-public check on the engine Mac, set the three variables where the engine starts its checks, with paths to files outside every repository:

```
export OF_PUSH_SCREEN="$HOME/path/to/spillproof/bin/screen.mjs"
export SPILLPROOF_WORDLIST="$HOME/.spillproof/wordlist.hashes"
export SPILLPROOF_APPROVED_PICTURES="$HOME/.spillproof/approved-pictures.txt"
node <checks>/scripts/app-public/check.mjs gets-in
```

`--screen <path>` does the same as `OF_PUSH_SCREEN`. Build the word list with `spillproof-wordlist` and `--extra-file` so it holds every word of the check's own list.

## Reading step (optional)

Rules find known words and shapes; they do not see a real story or a real message. When the settings file names a reader, new prose and test data are read before a push. Spillproof names no provider: `readCommand` is a list (a program and its arguments) that gets one JSON object on standard input, `{"kind","text"}`, and prints one line, `{"verdict":"pass"|"hold","reason":"..."}`. A reader that fails, times out or prints anything else gave no answer. Set `askCommand` (same shape) to get one question for each held push, `{"repository","kind","count"}` on its standard input, and nothing else.

- What is read: commit messages, prose files (`.md`, `.txt`, `.rst`, `.adoc`), the comment lines of code files, and files under `test/`, `tests/` or `fixtures/` that hold data (`.json`, `.csv`, `.yaml`, `.txt` and the like). Code, lock files and generated files are not read. Only added lines are read.
- The rules run first. A line a rule refuses is never sent, and a push a rule refuses reads nothing.
- `spillproof --install-hook` also writes a post-commit hook that starts the reading in the background at each commit, so the answer is ready at the push. A push without an answer waits for it at most 60 seconds, then it is held.
- Each answer is kept by content (and by the reader command) in `<SPILLPROOF_HOME or ~/.spillproof>/reads`, mode 600. A text read once is not read again, so a push of text that was read waits less than 5 seconds.
- A held push prints `held for your read: <kind> x<count> (id ...)` and never the text, the reason or a file name. On your own machine, `spillproof --show-read <id>` prints the kind, the reason and the text, and `spillproof --approve-read <id>` lets exactly that text pass.
- Choose the reader with `node tools/eval-reader.mjs -- <reader program> [args]`: it runs the 40 invented samples of `test/reading-samples.json` (20 private, 20 harmless) and prints the misses, the false alarms and the sample ids. Pick the cheapest model with no miss. Send the text to no other outside service than the one your reader command calls.

## Pre-push hook

Run `spillproof --install-hook` inside a repository (or `spillproof --install-hook <repo>`): it writes `hooks/pre-push` into the repository's hooks folder with the paths of the command and of node filled in. It never replaces a pre-push hook that is not spillproof's. To install it by hand, copy `hooks/pre-push` to `.git/hooks/pre-push` and set `SPILLPROOF_CLI` (path of `bin/spillproof.mjs`). The hook runs `spillproof --push`, which reads the refs git gives a pre-push hook and screens only the commits the remote lacks, for any branch or tag pushed. It reads the word list as the gate does, and your settings file: the file `SPILLPROOF_CONFIG` names (a named file that cannot be read stops the push), else `<SPILLPROOF_HOME>/config.json` (without `SPILLPROOF_HOME`, `~/.spillproof/config.json`) when it exists; with neither it says on standard error that private patterns were not checked.

It stops a push when the private word list is more than 2 days old (rebuild it with `spillproof-wordlist`). It stops a push only for private content (words, patterns, secrets, paths, addresses, identities, in file text, file names, commit messages and tags), for a phone number, an email address or a street address that is not a standard fake, for message exports and databases (by content and by name), for private notes (a Claude memory folder, `MEMORY.md`, a note with its front matter, `projects/<name>/inbox`), and for old history: a branch whose first commit is not a first commit of the remote's main, unless its name is in the settings list `ownRootBranches` (default `badges`, `footfall`). Folder layout, file size and packaging rules never stop a push; the full scan before a release keeps them. It fails closed: no readable word list, no gitleaks, or no answer about the remote's main stops the push with one line that says what to fix. Commits that passed are remembered for the same version and word list. It prints `spillproof pre-push: refused: <rule> x<count>` and never a file name or text.

## Raising the gitleaks pin

The ci workflow installs gitleaks from a version and a sha256 written in its two `install gitleaks` steps (the `test` job and the `example` job). The update bot does not raise them: they are a version string and a checksum inside a workflow step, which the bot does not read. A person raises them by hand, for example when the bot raises an action pin.

1. Pick the new release on the gitleaks releases page.
2. In both `install gitleaks` steps of the ci workflow, change the version (it appears twice in the download URL) and the sha256 together. Read the new sha256 from the checksums file of that release, for the `linux_x64` archive. Do not copy it from any other source.
3. Install the same version on your own machine (on PATH, or at the path in `SPILLPROOF_GITLEAKS`), so the local scan and the ci scan agree. Change the same version and sha256 in the example of the source repository's `docs/guide.md`: a test checks that the two agree. Check it with `gitleaks version`.
4. Run `npm test` and `node bin/spillproof.mjs --selfcheck`, and see both pass.

## Before this is ever published

Fixtures contain synthetic tokens that secret scanners will flag.

## Policy (policy.json)

Reviewed, narrow allowances; every entry carries a reason and a test that fails if it is removed.
- `pathAllow`: public ecosystem files, by glob: `**/.gitignore` and `**/.npmignore`. Only the path rule is waived; every content check still runs on the file.
- `lineAllow`: `entries` in `policy.json` waive `private-path`, `hostname` or `private-ip` for one exact line (file glob plus sha256 of the line text, a written reason), only under `test/`, `tests/` or `docs/`. A `spillproof-allow` comment inside the scanned tree is ignored: only the operator's policy file can allow anything. Get the hash with `node -e "import('./src/policy.mjs').then(m=>console.log(m.lineHash(process.argv[1])))" '<the line>'`. Never honored for the word list, pattern file, secrets or the new email/Tailscale rules.
- `packageAllow` (`--package`, or `packageMode` in the config): extra path allowances used only in package mode, for what a package ships: the `.changeset/` folder, each vendored tools folder named in the settings file's `packageAllowDirs` (folder names at the root, such as `[".tools"]`), and font files (`.woff`, `.woff2`, `.ttf`, `.otf`, by exact extension; also exempt from `binary-file`). Allowed by file path only: secret-file names (`.env`, `.pem`, keys) and every content check still run, so a secret in the text of an allowed file, or a font-adjacent name such as `inter.woff2.env`, is still a finding. Default mode ignores this list.
- `placeholderUsers`: none listed.
- `hostnameIgnore`: file names that look like hosts: `env.local` (from the dotenv file name .env.local) and `settings.local` (from Claude Code's settings.local.json).

The word-list generator drops ordinary English words and their plurals (system dictionary, else a built-in list) and all-letter tokens under 5 characters before hashing, and prints only the new count.
