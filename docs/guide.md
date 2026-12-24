# Guide: spillproof on your own repositories

spillproof finds text in a repository that must not become public: secrets, home paths, private hosts and addresses, and the private names of your own work. It reports each finding as `rule file:line` and never prints the matched text. You need no setup beyond the three commands below.

## Set up

Needs Node 20+ and [gitleaks](https://github.com/gitleaks/gitleaks) on your PATH.

1. Install: `npm install --global spillproof`
2. Build your word list from the folders you name, usually your private clones: `spillproof-wordlist ~/code/private-app ~/code/client-site`. From each folder it takes the folder name, its `package.json` name, and for a git clone the author names and emails of its history and the host and repository names of its remotes. It writes salted hashes only, to `~/.spillproof/wordlist.hashes` (mode 600), and prints only `wordlist written: count=N files=M`: how many words it took and from how many files. Build it again when you add a folder; a list older than its settings file is refused (see the [reference](reference.md)).
3. Scan: run `spillproof .` inside a repository. It prints each finding as `rule file:line`, then `PASS` or `FAIL`, and exits non-zero on a finding. `--json` prints `{ pass, findings, notes, commit }`.

Settings (all optional) go in one JSON file passed with `--config`, or in `~/.spillproof/config.json` for the pre-push hook. The [reference](reference.md) lists every key. Two that a new user often needs:

- `allowedEmails` and `allowedNames`: the commit identities your history may hold. With neither set, every commit email must hide the person (a GitHub no-reply address, a no-reply mailbox or an example domain); a personal email in your history is an `identity` finding.
- `patternFile`: a file of your own regular expressions, one for each line. A relative path starts at the settings file's folder.

## Before each push: the pre-push hook

Run this once inside each repository:

```sh
spillproof --install-hook
```

It writes `.git/hooks/pre-push`. From then on `git push` screens what the push would publish, and only that: the commits the remote lacks, for any branch or tag you push, not only the one you have checked out. It reads file text, file names, commit messages, authors, annotated tags, and files that a later commit of the same push removes. It stops the push for three things:

- Private content: a word from your private list, a private pattern, a secret, a home path or a private address, a personal email.
- Private notes: a Claude memory folder, a `MEMORY.md`, a note file with its front matter, or `projects/<name>/inbox`.
- Old history: a branch whose first commit is not a first commit of the remote's main. The settings key `ownRootBranches` lists the branches that may start on their own (default `badges` and `footfall`).

Rules about folder layout, file size and packaging never stop a push: they stay in the full scan (`spillproof .`) you run before a release. The hook fails closed: with no readable word list, no gitleaks, or no answer from the remote about its main, it stops the push with one plain line that says what to fix. A push that passed is remembered (in `~/.spillproof/push-cache.json`, or `SPILLPROOF_HOME`), so the same work is not scanned again; the memory is valid only for the same spillproof version and the same word list, patterns and settings. The hook adds no workflow and no ci minutes.

The hook prints each refusal as `spillproof pre-push: refused: <rule> x<count>`: the rule and a count, never a file name or text. The file and line of each finding go to the private findings record on your machine. If the remote's main is not in your clone, run `git fetch` and push again. To rewrite a history on purpose, push with `--no-verify`. The hook never replaces a pre-push hook that is already there and is not spillproof's.

## In ci: GitHub Actions

Your word list stays on your machine: never put it, its path or its settings in a workflow, a secret, an artifact or a cache. So ci runs the built-in rules only (`--allow-no-wordlist`), and the pre-push hook checks the private words before the push. Save this as `.github/workflows/spillproof.yml`. It scans the pull request's tree and its full history. Every action is pinned to a commit, and gitleaks is checked against its published sha256.

```yaml
name: spillproof
on: pull_request
permissions: {}
jobs:
  scan:
    runs-on: ubuntu-latest
    timeout-minutes: 15
    permissions:
      contents: read
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1
        with:
          fetch-depth: 0
          persist-credentials: false
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7.2.0
        with:
          node-version: "22"
      - name: install gitleaks
        run: |
          curl -fsSL -o "${RUNNER_TEMP}/gitleaks.tar.gz" \
            https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_x64.tar.gz
          echo "551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb  ${RUNNER_TEMP}/gitleaks.tar.gz" | sha256sum -c -
          tar -xzf "${RUNNER_TEMP}/gitleaks.tar.gz" -C "${RUNNER_TEMP}" gitleaks
          sudo install -m 0755 "${RUNNER_TEMP}/gitleaks" /usr/local/bin/gitleaks
      - run: npm install --global spillproof
      - run: spillproof . --allow-no-wordlist
```

This repository's own ci runs the same steps on its test fixture (`fixtures/stranger/repo`), with the package packed from the checkout in place of the published one.

## In ci: the action

One step, no secret, no private list. It screens only the commits a pull request or a push adds. Pin it to the full commit id of a release.

```yaml
on: [pull_request, push]
permissions: { contents: read }
jobs:
  spillproof:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@<full commit id>
        with: { persist-credentials: false, fetch-depth: 0 }
      - uses: oficiallyAkshay/spillproof@<full commit id of a release>
```

It refuses to start when it is given a private list, hashes or a settings file. The log holds the repository's rule ids and counts only. The full checks stay in the release step.

## Anonymous totals (optional)

Spillproof can send anonymous totals to a PostHog project of its own, so the author can see how many installs, runs, finds, fixed finds and open leaks there are. It is off until you say yes: `spillproof --install-hook` asks once on a terminal, or run `spillproof --metrics ask`. With no answer it stays off.

Two events only, and the exact text is shown by `spillproof --metrics show`:

- `installed`, once, when you say yes.
- `daily`, at most once a day: the numbers of runs, finds, fixed finds and open leaks, read from your local record (`~/.spillproof/activity.jsonl`).

Each holds the Spillproof version, the system (mac or linux) and the day. It holds no install id, user id or machine id: every event gets a new random id that is not kept, and person profiles are off, so two events can never be joined. **What this costs: totals only. There is no count of active people or of repeat users.** No address, place, repository, rule name, path, word, organization or exact time is sent, and the project is set to discard the internet address.

`spillproof --metrics off` turns it off, and `DO_NOT_TRACK=1` does too; off sends nothing at all. CI never sends. Sending runs in the background with a 3 second limit, never slows a check, and a failure is silent. `spillproof --metrics status` says what is on. The tests `metrics-fields` and `metrics-off` fail on any extra field or any send while off.

## Limits

- **A name in none of the folders you named is not on the list.** The list knows only the names it was built from: your git settings, your account and home path, and the folders you named. A client or project name that is in none of them is not caught. Add the folder, or put the names one per line in a file and pass it with `--extra-file`, then build the list again. Encoded forms (base64, reversed text) are not checked.
- **What the built-in rules cover without any list:** secrets (gitleaks rules over the tree and the full history), home paths (`/Users/<name>`, `/home/<name>`, `C:\Users\<name>`), private host names (`.local`, `.lan`, `.internal`), private and Tailscale addresses, personal email addresses, commit identities, file types that should not ship (keys, `.env` files, dumps, other binaries), image metadata, and the files an npm package would ship. These run in ci and on every scan, with or without a list.
- **It reports and never rewrites.** spillproof changes no file, no commit and no history. You remove the leak yourself; a leak in an older commit stays in the history until you rewrite that history.
