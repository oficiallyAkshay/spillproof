# Leak kinds: the old scan, gitleaks with the public rules, and two other tools

Measured on 2026-12-24 with gitleaks 8.30.1. Every address, host, path, email and key in the tests is put together while the tests run
([test/public-rules.test.mjs](../test/public-rules.test.mjs), [test/plain-list.test.mjs](../test/plain-list.test.mjs)).
"Public rules" is [rules/public.toml](../rules/public.toml) added to gitleaks' own rules.

| Leak kind | Old scan (own code) | gitleaks alone | gitleaks + public rules | Evidence |
|---|---|---|---|---|
| Keys, tokens, private key blocks | gitleaks, plus 10 key shapes of its own in `src/screen.mjs` | caught | caught | built in |
| Private IPv4 ranges (three ranges and link-local) | own regex | missed | caught; a version number and a range name pass | public-rules test |
| Tailscale addresses (second octet 64 to 127) | own regex | missed | caught; both edges pass | public-rules test |
| MagicDNS names | own regex | missed | caught | public-rules test |
| Railway internal, local, lan and internal hosts | own regex and a code-property reader | missed | caught | public-rules test |
| Home folder paths (mac, linux, windows) | own regex | missed | caught; placeholder users pass | public-rules test |
| Personal emails | own regex | missed | caught; no-reply names pass | public-rules test |
| Private word or pattern, in a file or its name | hashed list | missed | caught, from a list a command gives, held in memory | plain-list test, push test |
| Private word in a commit message, a branch name, a tag | own scan | missed (gitleaks git mode does not read messages) | caught: the hook passes them as text | plain-list test |
| Private word added only by a merge's conflict resolution | own history read | missed by default | caught: gitleaks runs with `-m` | history-scan test |
| Private word in a pull request title and description | `spillproof-screen` | missed | caught: `spillproof-screen screen pr-text` | plain-list test |

## What is lost with gitleaks and the public rules

1. A line waived by its hash and a file waived for one rule (the policy `lineAllow` and `fileRuleAllow`).
2. The allowed-users setting and the policy placeholder users and ignored host names (the rules file holds the placeholder users and two host names: the dotenv and the settings file name).
3. A code property named local, lan or internal in a code file: the public rules read it as a host.
4. The ten key shapes of the screen, among them a bare `sk-` key: gitleaks has no rule for a generic `sk-` shape; the keys it has are caught.
5. The reading step (an optional reader command, its post-commit hook, `tools/eval-reader.mjs` and the reviewer prompts): the ticket's list of checks to keep does not hold it.
6. The hashed word list, its builders (`spillproof-wordlist`, the plain-list writer, the title-list writer), the ordinary-word filter, the `wordlistSettings` and `titleList` settings and the `board-title` class. A private word, a board title or any phrase now goes in the plain list the command gives. The list is no longer a file with an age, so the two-day staleness stop is gone; a command that gives no answer stops the push instead.
7. A `fakeAllow` entry no longer loses to the private list inside the contact rule: the `private-word` finding of gitleaks stays, so the value is still refused.
8. Four history edge cases of a private word: a pure rename (the word is found at the commit that added it), and a file that replaces a folder of its name in the same commit (missed).
9. The per-repository `--install-hook` is still there; `--setup` installs the same hook for every repository.

Kept as separate small rules, because gitleaks cannot do them: old history, commit identities, notes files, databases, image metadata,
package contents, contacts, owner remarks, ticket ids and private repository names.

## Other tools

Neither was on the machine that ran this and it had no network, so they have no column and nothing here is measured. LeftBlock and
TruffleHog were not used: gitleaks takes a rules file and a config from memory (`GITLEAKS_CONFIG_TOML`), which is what the private list
needs, and a second scanner would be a second thing to keep. No code, rule file, test or text of LeftBlock is in this repository.

## Lines of own code

| | `src/` and `bin/` |
|---|---|
| The old scanner (before the plain list) | 2860 |
| After the first change (thin wrapper) | 2684 |
| After the hashed list and its builders are deleted | 2186 |

The new hooks, setup, audit and private source add about 140 lines; the own scan of the six public kinds, the allowances, the key shapes
and the reading step go. Count: `cat src/*.mjs bin/*.mjs | wc -l`.
