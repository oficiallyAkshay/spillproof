# Guide: spillproof on your own repositories

spillproof finds text in a repository that must not become public: secrets, home paths, private hosts and addresses, and the private names of your own work. It reports each finding as `rule file:line` and never prints the matched text. You need no setup beyond the three commands below.

## Set up

Needs Node 20+ and [gitleaks](https://github.com/gitleaks/gitleaks) on your PATH.

1. Install: `npm install --global spillproof`
2. Build your word list from the folders you name, usually your private clones: `spillproof-wordlist ~/code/private-app ~/code/client-site`. From each folder it takes the folder name, its `package.json` name, and for a git clone the author names and emails of its history and the host and repository names of its remotes. It writes salted hashes only, to `~/.spillproof/wordlist.hashes` (mode 600), and prints only `wordlist written: count=N files=M`: how many words it took and from how many files. Build it again when you add a folder; a list older than its settings file is refused (see the README).
3. Scan: run `spillproof .` inside a repository. It prints each finding as `rule file:line`, then `PASS` or `FAIL`, and exits non-zero on a finding. `--json` prints `{ pass, findings, notes, commit }`.

Settings (all optional) go in one JSON file passed with `--config`, or in `~/.spillproof/config.json` for the pre-push hook. The README lists every key. Two that a new user often needs:

- `allowedEmails` and `allowedNames`: the commit identities your history may hold. With neither set, every commit email must hide the person (a GitHub no-reply address, a no-reply mailbox or an example domain); a personal email in your history is an `identity` finding.
- `patternFile`: a file of your own regular expressions, one for each line.

## Before each push: the pre-push hook

Run this once inside each repository:

```sh
spillproof --install-hook
```

It writes `.git/hooks/pre-push`. From then on `git push` runs the scan on the commit you push, and a finding refuses the push. Each finding is printed as `spillproof pre-push: <rule> <file>:<line>`. Fix the file, amend or add a commit, and push again. The hook needs the pushed commit to be the one you have checked out. It never replaces a pre-push hook that is already there and is not spillproof's.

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

## Limits

- **A name in none of the folders you named is not on the list.** The list knows only the names it was built from: your git settings, your account and home path, and the folders you named. A client or project name that is in none of them is not caught. Add the folder, or put the names one per line in a file and pass it with `--extra-file`, then build the list again. Encoded forms (base64, reversed text) are not checked.
- **What the built-in rules cover without any list:** secrets (gitleaks rules over the tree and the full history), home paths (`/Users/<name>`, `/home/<name>`, `C:\Users\<name>`), private host names (`.local`, `.lan`, `.internal`), private and Tailscale addresses, personal email addresses, commit identities, file types that should not ship (keys, `.env` files, dumps, other binaries), image metadata, and the files an npm package would ship. These run in ci and on every scan, with or without a list.
- **It reports and never rewrites.** spillproof changes no file, no commit and no history. You remove the leak yourself; a leak in an older commit stays in the history until you rewrite that history.
