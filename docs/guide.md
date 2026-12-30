# Guide: spillproof on your own repositories

spillproof finds text in a repository that must not become public: secrets, home paths, private hosts and addresses, and the private names of your own work. It reports each finding as `rule file:line` and never prints the matched text. You need no setup beyond the three commands below.

## Set up

Needs Node 20+ and [gitleaks](https://github.com/gitleaks/gitleaks) on your PATH.

1. Install: `npm install --global spillproof`
2. Give it your private list: `export SPILLPROOF_PRIVATE_LIST_COMMAND='cat ~/.spillproof/private.txt'`. The command prints one entry on each line, a word or a pattern, upper and lower case the same. spillproof reads it each time it runs and passes it to gitleaks in memory: it is never written to a file or a log. With no answer from the command, a push stops.
3. Scan: run `spillproof .` inside a repository. It prints each finding as `rule file:line`, then `PASS` or `FAIL`, and exits non-zero on a finding. `--json` prints `{ pass, findings, notes, commit }`.

Settings (all optional) go in one JSON file passed with `--config`, or in `~/.spillproof/config.json` for the pre-push hook. The [reference](reference.md) lists every key. Two that a new user often needs:

- `allowedEmails` and `allowedNames`: the commit identities your history may hold. With neither set, every commit email must hide the person (a GitHub no-reply address, a no-reply mailbox or an example domain); a personal email in your history is an `identity` finding.
- `patternFile`: a file of your own regular expressions, one for each line. A relative path starts at the settings file's folder.

## A fresh report of all your repositories

`spillproof --audit-all` checks every public repository of the GitHub account you are signed in to, 3 at a time, and writes `~/.spillproof/report.json` as it goes. Use `--at-once 2` to read fewer at a time. To run it every hour, give the scheduler of your own this one line (a crontab line):

```
0 * * * * spillproof --audit-all
```

Release files that did not change are not downloaded again. See the [reference](reference.md) for the report and the exit codes.

## Before each commit and each push

Run this once on the machine; it covers every repository (`--install-hook` still installs the pre-push hook in one):

```sh
spillproof --setup --private-list-command '<a command that prints your private list>'
```

It installs pre-commit (the staged changes), commit-msg (the message) and pre-push, and keeps hooks that were already there. Pre-commit and commit-msg warn and let a commit through when the list cannot be read; pre-push stops the push. From then on `git push` screens what the push would publish, and only that: the commits the remote lacks, for any branch or tag you push, not only the one you have checked out. It reads file text, file names, commit messages, authors, annotated tags, and files that a later commit of the same push removes. It stops the push for three things:

- Private content: a word from your private list, a private pattern, a secret, a home path or a private address, a personal email.
- Private notes: a Claude memory folder, a `MEMORY.md`, a note file with its front matter, or `projects/<name>/inbox`.
- Old history: a branch whose first commit is not a first commit of the remote's main. The settings key `ownRootBranches` lists the branches that may start on their own (default `badges` and `footfall`).

Rules about folder layout, file size and packaging never stop a push: they stay in the full scan (`spillproof .`) you run before a release. The hook fails closed: with no answer from the private list command, no gitleaks, or no answer from the remote about its main, it stops the push with one plain line that says what to fix. A push that passed is remembered (in `~/.spillproof/push-cache.json`, or `SPILLPROOF_HOME`), so the same work is not scanned again; the memory is valid only for the same spillproof version and the same private list, patterns and settings. The hook adds no workflow and no ci minutes.

The hook prints each refusal as `spillproof pre-push: refused: <rule> x<count>`, then one line `at <rule> <file>:<line>` for each finding, so the person or the job that pushed knows what to change. It never prints the found text, and a file name or branch name that is itself the finding is not printed. A check that cannot do its work (no private list, no remote answer, a gitleaks that is missing, old or hangs, a shallow clone, a full disk, a scanner folder that is not whole) stops the push with one plain line, in under a minute. The full record of each finding is in the private findings record on your machine. If the remote's main is not in your clone, run `git fetch` and push again. To rewrite a history on purpose, push with `--no-verify`. The hook never replaces a pre-push hook that is already there and is not spillproof's.

## Anonymous numbers

Spillproof can send anonymous numbers, to show how much it is used and where it breaks. **They are off unless you say yes.** `spillproof --setup` asks once, on a terminal, and shows the events as they are sent; no answer is off. Change your answer at any time:

```sh
spillproof --metrics on
spillproof --metrics off
```

With `DO_NOT_TRACK` set, or on a CI machine, nothing is asked and nothing is sent.

There are three events, and these are all their fields:

<!-- metrics:begin -->

| Event | Field | What it holds |
|---|---|---|
| `every event` | `product` | `spillproof`. |
| `every event` | `version` | The version of spillproof. |
| `every event` | `system` | `mac` or `linux`. |
| `every event` | `$process_person_profile` | `false`: PostHog makes no person profile. |
| `every event` | `$geoip_disable` | `true`: PostHog looks up no place from the address. |
| `daily` | `runs` | Checks since the daily event before (or since your yes). |
| `daily` | `finds` | Finds first seen in those checks. |
| `daily` | `fixed` | Finds fixed in those checks. |
| `daily` | `open_leaks` | Finds still open. |
| `daily` | `repos_protected` | How many different repositories were checked in the last 90 days. A number only. |
| `daily` | `diag_schema` | `1`, the version of this list. |
| `fault` | `class` | Why a check could not do its work: `settings`, `private-list`, `remote`, `gitleaks` or `internal`. |
| `fault` | `place` | Where in the code: `push:settings`, `push:list`, `push:remote`, `push:gitleaks`, `push:check` or `cli:crash`. |

`installed` has the shared fields only and is sent once, at your first yes. `daily` is sent at most once a day, after a check. `fault` is sent at most once an hour for each cause.

<!-- metrics:end -->

Each event also has its name, the day (no time of day) and a new random id that is used once and never saved, so two events cannot be joined. What this costs: you get totals only. Nobody can count how many people are active, or follow one install over time. No repository name, rule name, path, word, message, organization, machine id or install id is sent.

The events go to PostHog (`us.i.posthog.com`) with a public, write-only project key, from a background process with a limit of 3 seconds. A send that fails is dropped: it never slows or fails a check. As with any request on the internet, the server sees the network address it comes from. The daily counts come from the [activity record](reference.md#activity-record), so with `SPILLPROOF_NO_ACTIVITY=1` no `daily` event is sent. The code is `src/metrics.mjs`.

## Rule packs

The built-in rules come in packs with plain names. All packs are on. A rule marked **stops** fails a scan and stops a push. A rule marked **warns** prints one line and lets the push pass. Each message says in one line what was found, why it matters and what to do, and never shows the value. `spillproof --packs` prints this list. To turn a pack off for one repository, name it in `.github/spillproof.json` with a reason: `{ "packsOff": [{ "pack": "people", "reason": "a contact page that lists public office numbers" }] }`.

<!-- packs:begin (made from rules/public.toml by scripts/packs-doc.mjs) -->

### keys

Keys and tokens for services, passwords inside connection addresses, and every key rule gitleaks ships.

| Rule | Result | What it says |
|---|---|---|
| `discord-webhook` | stops | Discord webhook address found. Anyone holding it can post in your channel. Remove it and make a new webhook. |
| `supabase-secret-key` | stops | Supabase secret key found. It opens your database past every access rule. Remove it and make a new key. |
| `database-url-password` | stops | Database address with a password found. Anyone who reads it can log in. Move the address to an environment variable and change the password. |
| `dotenv-secret` | warns | A secret-looking setting with a real-looking value found. It may be a live key. Check it, and keep real values in an untracked .env file. |

### crypto

Wallet keys, seed phrases and key stores.

| Rule | Result | What it says |
|---|---|---|
| `crypto-seed-phrase` | stops | Wallet seed phrase found. It gives full control of the wallet and its funds. Remove it, then move the funds to a new wallet. |
| `crypto-private-key` | stops | Wallet private key found. It gives full control of the wallet and its funds. Remove it, then move the funds to a new wallet. |
| `bitcoin-wif` | stops | Bitcoin private key (WIF form) found. It gives full control of the coins. Remove it, then move the coins to a new address. |
| `solana-keypair` | warns | A list of 64 numbers that looks like a Solana key pair found. It may hold a wallet key. Check it, and keep key pairs out of the repository. |
| `crypto-keystore` | warns | Encrypted wallet file content found. A weak password can open it. Remove the file and move the funds. |

### private-network

Addresses, names and tunnel secrets of your own network.

| Rule | Result | What it says |
|---|---|---|
| `ipv6-private` | warns | Private IPv6 address (fc00::/7) found. It shows how your private network is laid out. Use a placeholder. |
| `tailscale-key` | stops | Tailscale key found. It lets a stranger join your private network. Revoke it in the Tailscale admin page. |
| `wireguard-private-key` | stops | WireGuard private key found. It lets a stranger act as your machine on the network. Make a new key pair. |
| `tunnel-token` | stops | Tunnel token found (ngrok or Cloudflare). It lets a stranger open a tunnel into your machine. Revoke it and make a new one. |
| `tunnel-link` | warns | Temporary tunnel address found (ngrok, trycloudflare and the like). It points at a machine you run. Remove it from published text. |
| `private-ip` | stops | private or link-local IPv4 address found. It shows how your private network is laid out. Replace it with a name or an example address. |
| `tailscale-ip` | stops | Tailscale address found. It names a machine on your private network. Remove it or use a placeholder. |
| `tailscale-host` | stops | Tailscale MagicDNS name found. It names a machine on your private network. Remove it or use a placeholder. |
| `hostname` | stops | private host name found (.local, .lan or .internal). It names a machine you run. Use a placeholder host. |
| `hostname-in-code` | stops | private host name found in code (.local, .lan or .internal, quoted, in a comment, in a URL or with a port). It names a machine you run. Use a placeholder host. |

### cloud

Tokens and account details of hosting and cloud services.

| Rule | Result | What it says |
|---|---|---|
| `railway-token` | stops | Railway token found. It lets a stranger deploy to and read your project. Revoke it in Railway. |
| `vercel-token` | stops | Vercel token found. It lets a stranger deploy to your account. Revoke it in Vercel. |
| `supabase-service-role` | stops | Supabase service role key found. It opens your database past every access rule. Revoke it and make a new key. |
| `service-account-key` | stops | Cloud service account key file content found. It lets a stranger act as that account. Delete the key in the cloud console. |
| `cloud-account-id` | warns | Cloud account number inside a resource name found. It names your account to strangers. Use a placeholder number. |
| `deployed-address` | warns | Address of a deployed project found (railway, vercel, fly and the like). It may point at a private deployment. Check that it is meant to be public. |

### private-links

Links to documents, boards and chats that only your team can open.

| Rule | Result | What it says |
|---|---|---|
| `private-link` | warns | Link to a private document, design, board or chat found. Only your team can open it, and its name may leak. Remove it or link a public page. |

### agent-leftovers

What coding agents leave behind: session paths, local settings and pasted prompt text.

| Rule | Result | What it says |
|---|---|---|
| `agent-session-path` | stops | Path of a coding agent's session folder found. It spells out a folder from your machine. Remove it. |
| `agent-local-file` | stops | A coding agent's local file found (local settings, local notes or a chat history). It holds your machine's paths and commands. Delete it and ignore it. |
| `agent-prompt-tag` | warns | Text an agent tool adds around a prompt found (a system-reminder or command tag). It is a paste from a session. Remove the pasted text. |
| `agent-reply-text` | warns | A sentence a chat assistant writes about itself found. It looks like a paste from a chat. Check the text and write it yourself. |

### people

Personal details of real people: home paths, mailboxes, social security numbers, cards and profile links (phone numbers have their own older check).

| Rule | Result | What it says |
|---|---|---|
| `us-ssn` | warns | A number in the form of a US social security number found. It may identify a real person. Use a clearly fake number. |
| `payment-card` | warns | Card number found. It may belong to a real person. Use a published test card number. |
| `linkedin-profile` | warns | Link to a personal LinkedIn profile found. It names a real person. Remove it unless the person asked for it. |
| `private-path` | stops | home folder path found. It holds a user name from your machine. Use a relative path or a placeholder user. |
| `personal-email` | stops | personal mailbox address found. It names a real person. Use a no-reply or example address. |

### shipped-files

Files that should not ship: key stores, state files, dumps and captures.

| Rule | Result | What it says |
|---|---|---|
| `kube-client-key` | stops | Kubernetes client key found in a config file. It lets a stranger act on your cluster. Remove the file and make new credentials. |
| `docker-login` | stops | Container registry login found in a Docker config file. It lets a stranger push and pull as you. Remove the file and log out. |
| `terraform-state` | warns | Terraform state content found. State files hold secrets in plain text. Remove the file and keep state in a private store. |
| `browser-capture` | warns | Browser network capture (HAR) content found. It holds cookies and tokens from a real session. Remove the file. |
| `database-dump` | warns | Database dump content found. It holds real rows from a real database. Remove the file. |

<!-- packs:end -->

## In ci: GitHub Actions

Your private list stays on your machine: never put it, its path or its settings in a workflow, a secret, an artifact or a cache. So ci runs the built-in rules only (`--allow-no-wordlist`), and the pre-push hook checks the private words before the push. Save this as `.github/workflows/spillproof.yml`. It scans the pull request's tree and its full history. Every action is pinned to a commit, and gitleaks is checked against its published sha256.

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

It refuses to start when it is given a private list, hashes or a settings file. The log holds the repository's rule ids and counts only. The full checks stay in ci, and a release waits for them.

## In ci: the moment a repository goes public

GitHub cannot stop or ask before a repository goes public, but it starts a workflow just after (the `public` event). The action has a mode for that event: it reads the whole repository (files, all history, issue and pull request text, releases and tags) by the general rules, then gives one result. A find fails the run, and GitHub sends the owner its usual message about a failed run; no issue is opened.

```yaml
on: { public: }
permissions: { contents: read }
jobs:
  spillproof:
    runs-on: ubuntu-latest
    environment: spillproof-admin   # a protected environment that holds the admin token
    steps:
      - uses: actions/checkout@<full commit id>
        with: { persist-credentials: false, fetch-depth: 0 }
      - uses: oficiallyAkshay/spillproof@<full commit id of a release>
        with:
          admin-token: ${{ secrets.SPILLPROOF_ADMIN_TOKEN }}   # leave this line out to only report
```

- **Report only is the default.** Without `admin-token` the run only reports: it fails and names each rule and count. The token GitHub gives a workflow cannot change visibility, so the repository stays public until the owner acts.
- **Back to private is the owner's choice.** With an admin token the owner set for it, a sure find (a key, or a private address, path or name rule that is not a doubtful one) makes the repository private at once, reads it back, and writes the time it was public in the run's summary. A doubtful find only reports. The way back has a cost: GitHub removes stars and watchers and splits off forks.
- **A found key must be changed.** Text may have been copied in the time the repository was public. Making it private again does not take the key back: change every key found.
- **Limit the token.** The token must reach that one repository only (a fine-grained token with the Administration permission, on that repository), and it must live in a protected environment that no pull request can read, never a plain repository secret. A workflow run from a pull request must not be able to reach it.

The same scan runs by hand: `spillproof --on-public <owner/name>` (exit 0 clean, 1 finds, 2 a part could not be read). It takes the admin token from `SPILLPROOF_ADMIN_TOKEN`, reads the repository with your own `gh`, and refuses a private list, hashes or a settings file.

The turn-private step is tested against stand-ins only (a fake `gh` and a fake GitHub). No test turns a real repository private, so run it once on a test repository of your own before you rely on it.

## Limits

- **A name in none of the folders you named is not on the list.** The list knows only the names it was built from: your git settings, your account and home path, and the folders you named. A client or project name that is in none of them is not caught. Add the folder, or put the names one per line in a file and pass it with `--extra-file`, then build the list again. Encoded forms (base64, reversed text) are not checked.
- **What the built-in rules cover without any list:** secrets (gitleaks rules over the tree and the full history), home paths (`/Users/<name>`, `/home/<name>`, `C:\Users\<name>`), private host names (`.local`, `.lan`, `.internal`), private and Tailscale addresses, personal email addresses, commit identities, file types that should not ship (keys, `.env` files, dumps, other binaries), image metadata, and the files an npm package would ship. These run in ci and on every scan, with or without a list.
- **It reports and never rewrites.** spillproof changes no file, no commit and no history. You remove the leak yourself; a leak in an older commit stays in the history until you rewrite that history.

## Where the private list can live

Name each source once at setup; the choice is saved in this machine's settings file only. Give `--private-source` more than once and the entries are joined.

| Source | The one setup line |
|---|---|
| Text file, one entry on each line | `spillproof --setup --private-source 'file:/path/to/list.txt'` |
| Env file, one variable, entries split by commas or lines | `spillproof --setup --private-source 'env:/path/to/.env#PRIVATE_LIST'` |
| One file of a private GitHub repository, read with your `gh` login | `spillproof --setup --private-source 'repo:<owner>/<repository>:words.txt'` |
| One field of one 1Password item, read with `op` | `spillproof --setup --private-source 'op:op://<vault>/<item>/<field>'` |

A list read over the network is held in memory and never written to disk. A source that cannot be read, or has no entry, stops a push to a public repository with one line that names the source and never an entry. A list file that is tracked inside the repository being pushed is refused. A public repository is never read as a list.

## The default private list: a private config repository

With no list set, Spillproof reads `<owner>/<owner>-spillproof-config` on GitHub, where `<owner>` is the user or organization that owns the repository you check. Run `spillproof --setup [owner]` once: it shows what it will make, asks once, makes the repository private with Actions, issues and wiki off, and checks that GitHub reports it as private before it writes. It fills in `words.txt`, `exceptions.txt` (a term, a tab, then the reason) and a short README. It offers first entries found on the machine (private repository names, machine names, the tailnet name, the home folder name), shows each one on your terminal and writes only what you accept. On every check and push, the names of your private repositories are added to the list from the same one call to GitHub that reads the two files (a name of fewer than 3 letters, and the config repository itself, are left out); a name that is an ordinary word goes in `exceptions.txt` with its reason and is then not a word. Run setup again on a second machine, it changes nothing and never overwrites a file. A public config repository stops setup and every check. If you may not make repositories in an organization, setup prints the command an administrator runs. It reaches GitHub only through your own `gh` program.


## Releases

No release waits for a schedule or for a person to raise a version. Each pull request decides if it is a release, and its merge cuts it.

- A pull request shows a job named `release due` when it changes a file users run since the newest release tag: `bin/`, `src/`, `hooks/`, `rules/`, `policy.json`, `action.yml` or `action/`. The job is skipped when only words, tests or CI changed. It needs no write access and is not a required check.
- A push to main runs the release workflow, which uses the same code (`scripts/release-due.mjs`). When a release is due it publishes the version on npm and one GitHub release at that commit. It publishes only code that the required `ci` job passed (`scripts/ci-passed.mjs`): at once when the pull request tested exactly the merged code, else after the ci run of the commit passes. It runs no test a second time. Shipsheet picks the version (a merged feature raises the middle number, a fix the last), the release holds `shipsheet.json` with its notes, and the release text names the commit to pin. The required `ci` job has a `shipsheet` job that checks the change file of a pull request: a change to a file users run needs one Markdown file under `.shipsheet/changes/`.
- The next version is the newest release tag with its patch number raised by one. Releases run one at a time; a later run compares with the newest release tag, so it covers what an earlier one missed and never repeats a version.
- You can start the release workflow by hand. Nothing starts or holds a release on a schedule.
- Pin the action in other repositories to the full commit id the release names.
