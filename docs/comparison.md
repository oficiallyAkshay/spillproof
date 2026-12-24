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
| Private word or pattern, in a file | hashed list | missed | caught, from a list a command gives, held in memory | plain-list test |
| Private word in a commit message, a branch name, a tag | own scan | missed (gitleaks git mode does not read messages) | caught: the hook passes them as text | plain-list test |
| Private word in a pull request title and description | `spillproof-screen` | missed | caught: `spillproof-screen screen pr-text` | plain-list test |

## What is lost with gitleaks and the public rules, if the own code goes

1. A line waived by its hash (the policy line allowance).
2. The allowed-users setting and the policy placeholder users.
3. The policy's ignored host names (the rules file holds two: the dotenv and the settings file name).
4. A code property named local, lan or internal in a code file: the public rules read it as a host.
5. Contacts, owner remarks, ticket ids, board titles, private repository names, picture hashes and the identity check have no gitleaks
   equivalent: they stay as they are.

## Not measured

LeftBlock and TruffleHog were not on the machine that ran this and it had no network, so they have no column. Neither reads a private
list from memory or a commit message in git mode, per their own documentation as far as the ticket knew; this is not a measurement.

## Lines of own code

| | Before | After |
|---|---|---|
| `src/` and `bin/` | 2860 | 2911 |

The scanner does not yet have less code. This change adds the rules file and the plain-list path (about 60 lines); the own scan of the six
public kinds is kept, and the gitleaks findings of those kinds are dropped in the gate and the push, because the own scan carries the
allowances above. Deleting it, with those allowances moved into the rules file, is the next step.
